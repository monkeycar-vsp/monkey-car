
import { NextRequest, NextResponse } from "next/server";
import { createClient } from "@supabase/supabase-js";
import { createHmac, randomUUID, timingSafeEqual } from "crypto";

export const runtime = "nodejs";
export const dynamic = "force-dynamic";

const COOKIE_NAME = "monkeycar_roue_id";
const COOKIE_MAX_AGE = 60 * 60 * 24 * 365;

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

async function isWheelActive(
  supabase: ReturnType<typeof getSupabaseAdmin>
) {
  const { data, error } = await supabase
    .from("roue_parametres")
    .select("roue_active")
    .eq("id", 1)
    .maybeSingle();

  if (error) {
    console.error("Erreur vérification activation roue :", error);
    throw new Error("Impossible de vérifier la disponibilité de la roue.");
  }

  return data?.roue_active === true;
}

function signVisitorId(id: string, secret: string) {
  return createHmac("sha256", secret).update(id).digest("hex");
}

function verifyCookie(value: string, secret: string) {
  const parts = value.split(".");

  if (parts.length !== 2) return null;

  const [id, signature] = parts;

  if (
    !/^[0-9a-f-]{36}$/i.test(id) ||
    !/^[0-9a-f]{64}$/i.test(signature)
  ) {
    return null;
  }

  const expected = signVisitorId(id, secret);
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

function createVisitorCookie(secret: string) {
  const id = randomUUID();
  const signature = signVisitorId(id, secret);

  return {
    id,
    value: `${id}.${signature}`,
  };
}

/* Récupération des lots actifs pour construire la roue */
export async function GET() {
  try {
    const supabase = getSupabaseAdmin();

    const active = await isWheelActive(supabase);

    if (!active) {
      return NextResponse.json(
        {
          success: true,
          active: false,
          lots: [],
          message: "La roue est temporairement indisponible.",
        },
        { headers: { "Cache-Control": "no-store" } }
      );
    }

    const { data, error } = await supabase
      .from("roue_lots")
      .select("id, nom, type, valeur, probabilite, ordre")
      .eq("actif", true)
      .gt("probabilite", 0)
      .order("ordre", { ascending: true })
      .order("id", { ascending: true });

    if (error) {
      console.error("Erreur chargement lots :", error);
      return NextResponse.json(
        { error: "Impossible de charger les lots." },
        { status: 500 }
      );
    }

    return NextResponse.json(
      {
        success: true,
        active: true,
        lots: data || [],
      },
      { headers: { "Cache-Control": "no-store" } }
    );
  } catch (error) {
    console.error("Erreur GET roue :", error);

    return NextResponse.json(
      { error: "Erreur lors du chargement de la roue." },
      { status: 500 }
    );
  }
}

/* Tirage réel : la fonction Supabase reste la seule autorité */
export async function POST(request: NextRequest) {
  try {
    const secret = process.env.ROUE_COOKIE_SECRET;

    if (!secret || secret.length < 32) {
      return NextResponse.json(
        { error: "La sécurité de la roue n'est pas configurée." },
        { status: 500 }
      );
    }

    const supabase = getSupabaseAdmin();

    const active = await isWheelActive(supabase);

    if (!active) {
      return NextResponse.json(
        {
          success: false,
          active: false,
          error: "La roue est temporairement désactivée.",
        },
        {
          status: 403,
          headers: { "Cache-Control": "no-store" },
        }
      );
    }

    const existingCookie = request.cookies.get(COOKIE_NAME)?.value;

    let visitorId = existingCookie
      ? verifyCookie(existingCookie, secret)
      : null;

    let cookieValue = existingCookie;
    let needsCookie = false;

    if (!visitorId) {
      const visitor = createVisitorCookie(secret);
      visitorId = visitor.id;
      cookieValue = visitor.value;
      needsCookie = true;
    }

    const { data, error } = await supabase.rpc(
      "jouer_roue_monkey_car",
      { p_participant_id: visitorId }
    );

    if (error) {
      console.error("Erreur tirage roue :", error);

      return NextResponse.json(
        { error: "Impossible de lancer la roue pour le moment." },
        { status: 500 }
      );
    }

    if (!data?.success) {
      const response = NextResponse.json(
        {
          success: false,
          message: data?.message || "Participation déjà effectuée.",
          next_spin_at: data?.next_spin_at || null,
        },
        {
          status: 429,
          headers: { "Cache-Control": "no-store" },
        }
      );

      if (needsCookie && cookieValue) {
        response.cookies.set(COOKIE_NAME, cookieValue, {
          httpOnly: true,
          secure: process.env.NODE_ENV === "production",
          sameSite: "lax",
          path: "/",
          maxAge: COOKIE_MAX_AGE,
        });
      }

      return response;
    }

    const response = NextResponse.json(
      {
        success: true,
        lot: data.lot,
        next_spin_at: data.next_spin_at,
        paid_spin: data.paid_spin,
        paid_spins_remaining: data.paid_spins_remaining,
        message: "Participation enregistrée.",
      },
      { headers: { "Cache-Control": "no-store" } }
    );

    if (needsCookie && cookieValue) {
      response.cookies.set(COOKIE_NAME, cookieValue, {
        httpOnly: true,
        secure: process.env.NODE_ENV === "production",
        sameSite: "lax",
        path: "/",
        maxAge: COOKIE_MAX_AGE,
      });
    }

    return response;
  } catch (error) {
    console.error("Erreur API roue :", error);

    return NextResponse.json(
      { error: "Une erreur est survenue pendant le tirage." },
      { status: 500 }
    );
  }
}
