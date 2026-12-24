
import { NextRequest, NextResponse } from "next/server";
import { createClient } from "@supabase/supabase-js";
import { createHmac, timingSafeEqual } from "crypto";

export const runtime = "nodejs";
export const dynamic = "force-dynamic";

const COOKIE_NAME = "monkeycar_roue_id";

function getSupabaseAdmin() {
  const url = process.env.NEXT_PUBLIC_SUPABASE_URL;
  const serviceKey = process.env.SUPABASE_SERVICE_ROLE_KEY;

  if (!url || !serviceKey) {
    throw new Error("Configuration Supabase manquante.");
  }

  return createClient(url, serviceKey, {
    auth: {
      autoRefreshToken: false,
      persistSession: false,
    },
  });
}

function getParticipantId(request: NextRequest) {
  const secret = process.env.ROUE_COOKIE_SECRET;

  if (!secret || secret.length < 32) {
    throw new Error("ROUE_COOKIE_SECRET est absent ou invalide.");
  }

  const value = request.cookies.get(COOKIE_NAME)?.value;

  if (!value) return null;

  const parts = value.split(".");
  if (parts.length !== 2) return null;

  const [id, signature] = parts;

  if (
    !/^[0-9a-f-]{36}$/i.test(id) ||
    !/^[0-9a-f]{64}$/i.test(signature)
  ) {
    return null;
  }

  const expected = createHmac("sha256", secret)
    .update(id)
    .digest("hex");

  const receivedBuffer = Buffer.from(signature, "hex");
  const expectedBuffer = Buffer.from(expected, "hex");

  if (
    receivedBuffer.length !== expectedBuffer.length ||
    !timingSafeEqual(receivedBuffer, expectedBuffer)
  ) {
    return null;
  }

  return id;
}

async function getAuthenticatedUser(request: NextRequest) {
  const authorization = request.headers.get("authorization");

  if (!authorization?.startsWith("Bearer ")) {
    return null;
  }

  const token = authorization.slice(7);

  if (!token) return null;

  const supabase = getSupabaseAdmin();

  const {
    data: { user },
    error,
  } = await supabase.auth.getUser(token);

  if (error || !user) return null;

  return user;
}

// GET : récupérer les gains du client
export async function GET(request: NextRequest) {
  try {
    const user = await getAuthenticatedUser(request);

    if (!user) {
      return NextResponse.json(
        { success: false, message: "Vous devez être connecté." },
        { status: 401 }
      );
    }

    const supabase = getSupabaseAdmin();
    const participantId = getParticipantId(request);

    // Relier les participations de ce navigateur au compte connecté.
    // Seules les participations qui ne sont pas déjà liées sont concernées.
    if (participantId) {
      const { error: linkError } = await supabase
        .from("roue_participations")
        .update({ user_id: user.id })
        .eq("participant_id", participantId)
        .is("user_id", null);

      if (linkError) {
        console.error("Erreur liaison des gains :", linkError);
        throw new Error("Impossible de relier les gains au compte.");
      }
    }

    const { data, error } = await supabase
      .from("roue_participations")
      .select(
        "id, resultat, participe_le, statut_reclamation, reclame_le, traite_le"
      )
      .eq("user_id", user.id)
      .order("participe_le", { ascending: false });

    if (error) {
      console.error("Erreur chargement des gains :", error);
      throw new Error("Impossible de charger vos gains.");
    }

    return NextResponse.json({
      success: true,
      gains: data || [],
    });
  } catch (error: any) {
    console.error("API gains GET :", error);

    return NextResponse.json(
      {
        success: false,
        message: error.message || "Une erreur est survenue.",
      },
      { status: 500 }
    );
  }
}

// POST : réclamer un gain
export async function POST(request: NextRequest) {
  try {
    const user = await getAuthenticatedUser(request);

    if (!user) {
      return NextResponse.json(
        { success: false, message: "Vous devez être connecté." },
        { status: 401 }
      );
    }

    const body = await request.json();
    const gainId = body?.gainId;

    if (
      gainId === undefined ||
      gainId === null ||
      !/^[0-9]+$/.test(String(gainId))
    ) {
      return NextResponse.json(
        { success: false, message: "Identifiant du gain invalide." },
        { status: 400 }
      );
    }

    const supabase = getSupabaseAdmin();

    // Vérification de propriété : le gain doit appartenir au compte connecté.
    const { data: gain, error: findError } = await supabase
      .from("roue_participations")
      .select("id, statut_reclamation")
      .eq("id", gainId)
      .eq("user_id", user.id)
      .maybeSingle();

    if (findError) {
      console.error("Erreur vérification gain :", findError);
      throw new Error("Impossible de vérifier ce gain.");
    }

    if (!gain) {
      return NextResponse.json(
        {
          success: false,
          message: "Ce gain n'appartient pas à votre compte.",
        },
        { status: 404 }
      );
    }

    if (gain.statut_reclamation !== "a_reclamer") {
      return NextResponse.json(
        {
          success: false,
          message: "Ce gain a déjà fait l'objet d'une réclamation.",
        },
        { status: 409 }
      );
    }

    const { data: updated, error: updateError } = await supabase
      .from("roue_participations")
      .update({
        statut_reclamation: "en_traitement",
        reclame_le: new Date().toISOString(),
      })
      .eq("id", gainId)
      .eq("user_id", user.id)
      .eq("statut_reclamation", "a_reclamer")
      .select("id, statut_reclamation, reclame_le")
      .maybeSingle();

    if (updateError) {
      console.error("Erreur réclamation :", updateError);
      throw new Error("Impossible d'enregistrer votre réclamation.");
    }

    if (!updated) {
      return NextResponse.json(
        {
          success: false,
          message: "Ce gain a déjà été réclamé ou modifié.",
        },
        { status: 409 }
      );
    }

    return NextResponse.json({
      success: true,
      message: "Votre demande de réclamation a été envoyée.",
      gain: updated,
    });
  } catch (error: any) {
    console.error("API gains POST :", error);

    return NextResponse.json(
      {
        success: false,
        message: error.message || "Une erreur est survenue.",
      },
      { status: 500 }
    );
  }
}
