
import { NextRequest, NextResponse } from "next/server";
import { createClient } from "@supabase/supabase-js";
import {
  createHmac,
  randomUUID,
  timingSafeEqual,
} from "crypto";

export const runtime = "nodejs";
export const dynamic = "force-dynamic";

const COOKIE_NAME = "monkeycar_roue_id";
const COOKIE_MAX_AGE = 60 * 60 * 24 * 365;
const BUCKET_NAME = "roue-preuves";
const MAX_FILE_SIZE = 5 * 1024 * 1024;

const PACKS: Record<string, { tours: number; montant: number }> = {
  pack_5: { tours: 5, montant: 2.99 },
  pack_15: { tours: 15, montant: 7.99 },
  pack_40: { tours: 40, montant: 17.99 },
  pack_100: { tours: 100, montant: 34.99 },
};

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

function getSecret() {
  const secret = process.env.ROUE_COOKIE_SECRET;

  if (!secret || secret.length < 32) {
    throw new Error("La sécurité de la roue n'est pas configurée.");
  }

  return secret;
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

  return {
    id,
    value: `${id}.${signVisitorId(id, secret)}`,
  };
}

function setVisitorCookie(
  response: NextResponse,
  cookieValue: string
) {
  response.cookies.set(COOKIE_NAME, cookieValue, {
    httpOnly: true,
    secure: process.env.NODE_ENV === "production",
    sameSite: "lax",
    path: "/",
    maxAge: COOKIE_MAX_AGE,
  });
}

/* Récupération des coordonnées bancaires de la roue */
export async function GET() {
  try {
    const supabase = getSupabaseAdmin();

    const { data, error } = await supabase
      .from("roue_parametres")
      .select("titulaire, banque, iban, bic, instructions, roue_active")
      .eq("id", 1)
      .maybeSingle();

    if (error) {
      console.error("Erreur coordonnées bancaires roue :", error);

      return NextResponse.json(
        { error: "Impossible de récupérer les coordonnées bancaires." },
        { status: 500 }
      );
    }

    return NextResponse.json(
      {
        success: true,
        banque: data || null,
        packs: PACKS,
      },
      {
        headers: { "Cache-Control": "no-store" },
      }
    );
  } catch (error) {
    console.error("Erreur GET achats roue :", error);

    return NextResponse.json(
      { error: "Erreur lors du chargement des coordonnées bancaires." },
      { status: 500 }
    );
  }
}

/* Enregistrement d'une demande d'achat de tours */
export async function POST(request: NextRequest) {
  let uploadedPath: string | null = null;
  let visitorId: string | null = null;
  let cookieValue: string | null = null;
  let needsCookie = false;

  try {
    const secret = getSecret();

    const existingCookie = request.cookies.get(COOKIE_NAME)?.value;

    visitorId = existingCookie
      ? verifyCookie(existingCookie, secret)
      : null;

    if (!visitorId) {
      const visitor = createVisitorCookie(secret);
      visitorId = visitor.id;
      cookieValue = visitor.value;
      needsCookie = true;
    }

    const formData = await request.formData();

    const packCode = String(formData.get("pack_code") || "").trim();
    const telephone = String(
      formData.get("telephone_whatsapp") || ""
    ).trim();
    const email = String(formData.get("email") || "").trim();

    const pack = PACKS[packCode];

    if (!pack) {
      return NextResponse.json(
        { error: "Le pack sélectionné est invalide." },
        { status: 400 }
      );
    }

    if (telephone.length < 6 || telephone.length > 30) {
      return NextResponse.json(
        { error: "Veuillez saisir un numéro de téléphone valide." },
        { status: 400 }
      );
    }

    if (email && !/^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(email)) {
      return NextResponse.json(
        { error: "L'adresse e-mail est invalide." },
        { status: 400 }
      );
    }

    const supabase = getSupabaseAdmin();

    const preuve = formData.get("preuve");

    if (preuve && preuve instanceof File && preuve.size > 0) {
      const allowedTypes: Record<string, string> = {
        "image/jpeg": "jpg",
        "image/png": "png",
        "image/webp": "webp",
        "application/pdf": "pdf",
      };

      const extension = allowedTypes[preuve.type];

      if (!extension) {
        return NextResponse.json(
          {
            error:
              "Format de justificatif non accepté. Utilisez JPG, PNG, WEBP ou PDF.",
          },
          { status: 400 }
        );
      }

      if (preuve.size > MAX_FILE_SIZE) {
        return NextResponse.json(
          { error: "Le justificatif ne doit pas dépasser 5 Mo." },
          { status: 400 }
        );
      }

      const { data: buckets, error: bucketsError } =
        await supabase.storage.listBuckets();

      if (bucketsError) {
        console.error("Erreur vérification stockage :", bucketsError);

        return NextResponse.json(
          { error: "Impossible de préparer le stockage du justificatif." },
          { status: 500 }
        );
      }

      const bucketExists = buckets?.some(
        (bucket) => bucket.name === BUCKET_NAME
      );

      if (!bucketExists) {
        const { error: createError } =
          await supabase.storage.createBucket(BUCKET_NAME, {
            public: false,
            fileSizeLimit: MAX_FILE_SIZE,
            allowedMimeTypes: [
              "image/jpeg",
              "image/png",
              "image/webp",
              "application/pdf",
            ],
          });

        if (createError) {
          console.error("Erreur création bucket :", createError);

          return NextResponse.json(
            { error: "Impossible de créer le stockage des justificatifs." },
            { status: 500 }
          );
        }
      }

      const filePath =
        `${visitorId}/${randomUUID()}.${extension}`;

      const fileBuffer = await preuve.arrayBuffer();

      const { error: uploadError } = await supabase.storage
        .from(BUCKET_NAME)
        .upload(filePath, fileBuffer, {
          contentType: preuve.type,
          upsert: false,
        });

      if (uploadError) {
        console.error("Erreur upload justificatif :", uploadError);

        return NextResponse.json(
          { error: "Impossible d'enregistrer le justificatif." },
          { status: 500 }
        );
      }

      uploadedPath = filePath;
    }

    const { data: demande, error: insertError } = await supabase
      .from("roue_achats_tours")
      .insert({
        participant_id: visitorId,
        telephone_whatsapp: telephone,
        email: email || null,
        pack_code: packCode,
        nombre_tours: pack.tours,
        montant: pack.montant,
        preuve_path: uploadedPath,
        statut: "en_attente",
      })
      .select("id, pack_code, nombre_tours, montant, statut, created_at")
      .single();

    if (insertError) {
      console.error("Erreur enregistrement achat :", insertError);

      if (uploadedPath) {
        await supabase.storage
          .from(BUCKET_NAME)
          .remove([uploadedPath]);
      }

      return NextResponse.json(
        { error: "Impossible d'enregistrer votre demande d'achat." },
        { status: 500 }
      );
    }

    const response = NextResponse.json(
      {
        success: true,
        message:
          "Votre demande a bien été enregistrée. Vos tours seront crédités après vérification effective du virement.",
        demande,
      },
      {
        status: 201,
        headers: { "Cache-Control": "no-store" },
      }
    );

    if (needsCookie && cookieValue) {
      setVisitorCookie(response, cookieValue);
    }

    return response;
  } catch (error) {
    console.error("Erreur POST achats roue :", error);

    if (uploadedPath) {
      try {
        const supabase = getSupabaseAdmin();

        await supabase.storage
          .from(BUCKET_NAME)
          .remove([uploadedPath]);
      } catch (cleanupError) {
        console.error("Erreur nettoyage justificatif :", cleanupError);
      }
    }

    return NextResponse.json(
      { error: "Une erreur est survenue lors de votre demande." },
      { status: 500 }
    );
  }
}
