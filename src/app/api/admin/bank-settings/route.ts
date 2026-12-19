import { NextResponse } from "next/server";
import { createClient } from "@supabase/supabase-js";
import { timingSafeEqual } from "crypto";

export const runtime = "nodejs";
export const dynamic = "force-dynamic";

const supabaseUrl =
  "https://qwvxusioefaxxdngnukg.supabase.co";

function getSupabaseAdmin() {
  const serviceKey = process.env.SUPABASE_SERVICE_ROLE_KEY;

  if (!serviceKey) {
    throw new Error("La clé secrète Supabase est manquante.");
  }

  return createClient(supabaseUrl, serviceKey, {
    auth: {
      autoRefreshToken: false,
      persistSession: false,
    },
  });
}

function verifyPassword(
  submittedPassword: string,
  adminPassword: string
) {
  const submitted = Buffer.from(submittedPassword);
  const expected = Buffer.from(adminPassword);

  if (submitted.length !== expected.length) {
    return false;
  }

  return timingSafeEqual(submitted, expected);
}

function readText(
  value: unknown,
  fieldName: string,
  maxLength: number
): string {
  if (value === undefined || value === null) {
    return "";
  }

  if (typeof value !== "string") {
    throw new Error(`Le champ ${fieldName} est invalide.`);
  }

  const result = value.trim();

  if (result.length > maxLength) {
    throw new Error(
      `Le champ ${fieldName} dépasse la longueur autorisée.`
    );
  }

  return result;
}

export async function POST(request: Request) {
  try {
    const body = await request.json();

    if (
      !body ||
      typeof body !== "object" ||
      Array.isArray(body)
    ) {
      return NextResponse.json(
        { error: "Données invalides." },
        { status: 400 }
      );
    }

    const password =
      typeof body.password === "string"
        ? body.password
        : "";

    const action =
      typeof body.action === "string"
        ? body.action
        : "";

    const adminPassword = process.env.ADMIN_PASSWORD;

    if (!adminPassword) {
      console.error("ADMIN_PASSWORD non configuré.");

      return NextResponse.json(
        {
          error:
            "Le mot de passe administrateur n'est pas configuré.",
        },
        { status: 500 }
      );
    }

    if (
      !password ||
      password.length > 512 ||
      !verifyPassword(password, adminPassword)
    ) {
      return NextResponse.json(
        { error: "Mot de passe incorrect." },
        { status: 401 }
      );
    }

    // CONNEXION ADMINISTRATEUR
    if (action === "login") {
      return NextResponse.json(
        { success: true },
        {
          headers: {
            "Cache-Control": "no-store",
          },
        }
      );
    }

    const supabase = getSupabaseAdmin();

    // CONSULTER LES AVIS
    if (action === "avis_list") {
      const { data, error } = await supabase
        .from("avis_clients")
        .select(
          "id, nom_affiche, note, commentaire, statut"
        )
        .order("id", { ascending: false });

      if (error) {
        console.error(
          "Erreur lecture avis :",
          error.message
        );

        return NextResponse.json(
          { error: "Impossible de charger les avis." },
          { status: 500 }
        );
      }

      return NextResponse.json(
        {
          success: true,
          avis: data || [],
        },
        {
          headers: {
            "Cache-Control": "no-store",
          },
        }
      );
    }

    // PUBLIER OU REFUSER UN AVIS
    if (action === "avis_update") {
      const id = readText(body.id, "id", 80);
      const statut = readText(body.statut, "statut", 20);

      if (
        !id ||
        !["publie", "refuse"].includes(statut)
      ) {
        return NextResponse.json(
          { error: "Identifiant ou statut invalide." },
          { status: 400 }
        );
      }

      const { data, error } = await supabase
        .from("avis_clients")
        .update({ statut })
        .eq("id", id)
        .select(
          "id, nom_affiche, note, commentaire, statut"
        )
        .maybeSingle();

      if (error) {
        console.error(
          "Erreur modification avis :",
          error.message
        );

        return NextResponse.json(
          { error: "Impossible de modifier cet avis." },
          { status: 500 }
        );
      }

      if (!data) {
        return NextResponse.json(
          { error: "Avis introuvable." },
          { status: 404 }
        );
      }

      return NextResponse.json(
        {
          success: true,
          avis: data,
        },
        {
          headers: {
            "Cache-Control": "no-store",
          },
        }
      );
    }

    // ENREGISTRER LES COORDONNÉES BANCAIRES
    if (action !== "save") {
      return NextResponse.json(
        { error: "Action non autorisée." },
        { status: 400 }
      );
    }

    const titulaire = readText(
      body.titulaire,
      "titulaire",
      150
    );

    const banque = readText(
      body.banque,
      "banque",
      150
    );

    const iban = readText(
      body.iban,
      "IBAN",
      50
    );

    const bic = readText(
      body.bic,
      "BIC",
      20
    );

    const instructions = readText(
      body.instructions,
      "instructions",
      2000
    );

    if (!titulaire || !banque || !iban) {
      return NextResponse.json(
        {
          error:
            "Le titulaire, le nom de la banque et l'IBAN sont obligatoires.",
        },
        { status: 400 }
      );
    }

    const normalizedIban = iban.replace(/\s/g, "");

    if (
      normalizedIban.length < 15 ||
      normalizedIban.length > 34 ||
      !/^[A-Z]{2}[0-9]{2}[A-Z0-9]+$/i.test(
        normalizedIban
      )
    ) {
      return NextResponse.json(
        { error: "Le format de l'IBAN est invalide." },
        { status: 400 }
      );
    }

    if (
      bic &&
      !/^[A-Z]{6}[A-Z0-9]{2}([A-Z0-9]{3})?$/i.test(bic)
    ) {
      return NextResponse.json(
        { error: "Le format du BIC est invalide." },
        { status: 400 }
      );
    }

    const { data: existing, error: readError } =
      await supabase
        .from("parametres_bancaires")
        .select("id")
        .order("id", { ascending: true })
        .limit(1)
        .maybeSingle();

    if (readError) {
      console.error(
        "Erreur lecture coordonnées bancaires :",
        readError.message
      );

      throw new Error(
        "Impossible de lire les coordonnées bancaires."
      );
    }

    const bankData = {
      titulaire,
      banque,
      iban,
      bic,
      instructions,
      updated_at: new Date().toISOString(),
    };

    let result;

    if (existing) {
      result = await supabase
        .from("parametres_bancaires")
        .update(bankData)
        .eq("id", existing.id);
    } else {
      result = await supabase
        .from("parametres_bancaires")
        .insert({
          titulaire,
          banque,
          iban,
          bic,
          instructions,
        });
    }

    if (result.error) {
      console.error(
        "Erreur enregistrement bancaire :",
        result.error.message
      );

      throw new Error("Échec de l'enregistrement.");
    }

    return NextResponse.json(
      {
        success: true,
        message:
          "Coordonnées bancaires mises à jour avec succès.",
      },
      {
        headers: {
          "Cache-Control": "no-store",
        },
      }
    );
  } catch (error) {
    console.error("Erreur API administration :", error);

    return NextResponse.json(
      {
        error:
          error instanceof Error &&
          error.message !== "Échec de l'enregistrement." &&
          error.message !==
            "Impossible de lire les coordonnées bancaires."
            ? error.message
            : "Une erreur est survenue. Vérifie la configuration.",
      },
      { status: 500 }
    );
  }
}