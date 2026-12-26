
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

function readCampaignDates(startsAt: string, endsAt: string) {
  const startDate = startsAt ? new Date(startsAt) : null;
  const endDate = endsAt ? new Date(endsAt) : null;

  if (
    (startDate && Number.isNaN(startDate.getTime())) ||
    (endDate && Number.isNaN(endDate.getTime())) ||
    (startDate && endDate && endDate <= startDate)
  ) {
    throw new Error("Les dates de la campagne sont invalides.");
  }

  return {
    starts_at: startDate ? startDate.toISOString() : null,
    ends_at: endDate ? endDate.toISOString() : null,
  };
}

function validateCampaignImage(imageUrl: string) {
  if (!imageUrl) return;

  if (imageUrl.startsWith("/") && !imageUrl.startsWith("//")) {
    return;
  }

  try {
    const parsedUrl = new URL(imageUrl);

    if (!["http:", "https:"].includes(parsedUrl.protocol)) {
      throw new Error("URL invalide");
    }
  } catch {
    throw new Error("L'adresse de l'image est invalide.");
  }
}

function validateCampaignLink(buttonLink: string) {
  if (
    buttonLink &&
    (!buttonLink.startsWith("/") || buttonLink.startsWith("//"))
  ) {
    throw new Error("Le lien du bouton doit être un chemin interne valide.");
  }
}

function readCampaignBody(body: any) {
  const name = readText(body.name, "nom", 150);
  const slug = readText(body.slug, "identifiant", 150);
  const theme = readText(body.theme, "thème", 40);
  const title = readText(body.title, "titre", 200);
  const subtitle = readText(body.subtitle, "sous-titre", 250);
  const description = readText(body.description, "description", 2000);
  const imageUrl = readText(body.imageUrl, "image", 1000);
  const buttonText = readText(body.buttonText, "texte du bouton", 100);
  const buttonLink = readText(body.buttonLink, "lien du bouton", 300);
  const startsAt = readText(body.startsAt, "date de début", 50);
  const endsAt = readText(body.endsAt, "date de fin", 50);

  if (
    !name ||
    !slug ||
    !title ||
    !/^[a-z0-9-]+$/.test(slug)
  ) {
    throw new Error(
      "Le nom, le titre et un identifiant valide sont obligatoires. Utilise uniquement des lettres minuscules, chiffres et tirets pour l'identifiant."
    );
  }

  const dates = readCampaignDates(startsAt, endsAt);

  validateCampaignImage(imageUrl);
  validateCampaignLink(buttonLink);

  return {
    name,
    slug,
    theme: theme || "custom",
    title,
    subtitle,
    description,
    image_url: imageUrl || null,
    button_text: buttonText || "Découvrir les offres",
    button_link: buttonLink || "/vehicules",
    ...dates,
  };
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

    // ==========================================
    // GESTION DES AVIS CLIENTS
    // ==========================================

    // CONSULTER LES AVIS
    if (action === "avis_list") {
      const { data, error } = await supabase
        .from("avis_clients")
        .select(
          "id, nom_affiche, note, commentaire, statut"
        )
        .order("id", { ascending: false });

      if (error) {
        console.error("Erreur lecture avis :", error.message);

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
        console.error("Erreur modification avis :", error.message);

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

    // ==========================================
    // GESTION DES PROMOTIONS MONKEY CAR
    // ==========================================

    // CONSULTER LES PROMOTIONS
    if (action === "promotions_list") {
      const { data, error } = await supabase
        .from("promotions")
        .select("*")
        .order("id", { ascending: false });

      if (error) {
        console.error("Erreur lecture promotions :", error);

        return NextResponse.json(
          {
            error: error.message,
            code: error.code,
          },
          { status: 500 }
        );
      }

      const promotions = (data || []).map((p) => ({
        ...p,
        id_véhicule: p.vehicle_id,
        nom_de_la_campagne: p.campaign_name,
        type_de_remise: p.discount_type,
        valeur_de_remise: p.discount_value,
        "commence_à": p.starts_at,
        ends_at: p.ends_at,
        est_actif: p.is_active,
      }));

      return NextResponse.json(
        {
          success: true,
          promotions,
        },
        {
          headers: {
            "Cache-Control": "no-store",
          },
        }
      );
    }

    // CRÉER UNE PROMOTION
    if (action === "promotion_create") {
      const vehicleId = Number(body.vehicleId);

      const campaignName = readText(
        body.campaignName,
        "nom de campagne",
        150
      );

      const discountType = readText(
        body.discountType,
        "type de remise",
        30
      );

      const discountValue = Number(body.discountValue);

      const startsAt = readText(
        body.startsAt,
        "date de début",
        50
      );

      const endsAt = readText(
        body.endsAt,
        "date de fin",
        50
      );

      const startDate = startsAt
        ? new Date(startsAt)
        : new Date();

      const endDate = new Date(endsAt);

      if (
        !Number.isSafeInteger(vehicleId) ||
        vehicleId <= 0 ||
        !campaignName ||
        !["pourcentage", "euros"].includes(discountType) ||
        !Number.isFinite(discountValue) ||
        discountValue <= 0 ||
        (discountType === "pourcentage" &&
          discountValue > 100) ||
        !endsAt ||
        Number.isNaN(startDate.getTime()) ||
        Number.isNaN(endDate.getTime()) ||
        endDate <= startDate
      ) {
        return NextResponse.json(
          {
            error:
              "Vérifie le véhicule, la remise et les dates de la promotion.",
          },
          { status: 400 }
        );
      }

      const { data: vehicle, error: vehicleError } =
        await supabase
          .from("Véhicules")
          .select("id")
          .eq("id", vehicleId)
          .maybeSingle();

      if (vehicleError) {
        console.error(
          "Erreur vérification véhicule :",
          vehicleError
        );

        return NextResponse.json(
          {
            error: vehicleError.message,
            code: vehicleError.code,
          },
          { status: 500 }
        );
      }

      if (!vehicle) {
        return NextResponse.json(
          {
            error: "Le véhicule sélectionné est introuvable.",
          },
          { status: 404 }
        );
      }

      const { data, error } = await supabase
        .from("promotions")
        .insert({
          vehicle_id: vehicleId,
          campaign_name: campaignName,
          discount_type: discountType,
          discount_value: discountValue,
          starts_at: startDate.toISOString(),
          ends_at: endDate.toISOString(),
          is_active: true,
        })
        .select("*")
        .single();

      if (error) {
        console.error("Erreur création promotion :", error);

        return NextResponse.json(
          {
            success: false,
            error: error.message,
            code: error.code,
            details: error.details,
            hint: error.hint,
          },
          { status: 500 }
        );
      }

      return NextResponse.json(
        {
          success: true,
          promotion: data,
          message: "Promotion créée avec succès.",
        },
        {
          headers: {
            "Cache-Control": "no-store",
          },
        }
      );
    }

    // ACTIVER OU DÉSACTIVER UNE PROMOTION
    if (action === "promotion_toggle") {
      const id = Number(body.id);

      if (
        !Number.isSafeInteger(id) ||
        id <= 0 ||
        typeof body.isActive !== "boolean"
      ) {
        return NextResponse.json(
          {
            error: "Informations de modification invalides.",
          },
          { status: 400 }
        );
      }

      const { data, error } = await supabase
        .from("promotions")
        .update({
          is_active: body.isActive,
        })
        .eq("id", id)
        .select("*")
        .maybeSingle();

      if (error) {
        console.error("Erreur activation promotion :", error);

        return NextResponse.json(
          {
            error: error.message,
            code: error.code,
            details: error.details,
            hint: error.hint,
          },
          { status: 500 }
        );
      }

      if (!data) {
        return NextResponse.json(
          { error: "Promotion introuvable." },
          { status: 404 }
        );
      }

      return NextResponse.json(
        {
          success: true,
          promotion: data,
        },
        {
          headers: {
            "Cache-Control": "no-store",
          },
        }
      );
    }

    // SUPPRIMER UNE PROMOTION
    if (action === "promotion_delete") {
      const id = Number(body.id);

      if (!Number.isSafeInteger(id) || id <= 0) {
        return NextResponse.json(
          {
            error: "Identifiant de promotion invalide.",
          },
          { status: 400 }
        );
      }

      const { data, error } = await supabase
        .from("promotions")
        .delete()
        .eq("id", id)
        .select("id")
        .maybeSingle();

      if (error) {
        console.error("Erreur suppression promotion :", error);

        return NextResponse.json(
          {
            error: error.message,
            code: error.code,
            details: error.details,
            hint: error.hint,
          },
          { status: 500 }
        );
      }

      if (!data) {
        return NextResponse.json(
          { error: "Promotion introuvable." },
          { status: 404 }
        );
      }

      return NextResponse.json(
        {
          success: true,
          message: "Promotion supprimée.",
        },
        {
          headers: {
            "Cache-Control": "no-store",
          },
        }
      );
    }

    // ==========================================
    // CAMPAGNES SAISONNIÈRES DE LA PAGE D'ACCUEIL
    // ==========================================

    // CONSULTER TOUTES LES CAMPAGNES
    if (action === "homepage_campaigns_list") {
      const { data, error } = await supabase
        .from("homepage_campaigns")
        .select("*")
        .order("id", { ascending: false });

      if (error) {
        console.error("Erreur lecture campagnes :", error);

        return NextResponse.json(
          { error: "Impossible de charger les campagnes." },
          { status: 500 }
        );
      }

      return NextResponse.json(
        {
          success: true,
          campaigns: data || [],
        },
        {
          headers: {
            "Cache-Control": "no-store",
          },
        }
      );
    }

    // CRÉER UNE CAMPAGNE
    if (action === "homepage_campaign_create") {
      const campaign = readCampaignBody(body);

      const { data, error } = await supabase
        .from("homepage_campaigns")
        .insert({
          ...campaign,
          is_active: false,
        })
        .select("*")
        .single();

      if (error) {
        console.error("Erreur création campagne :", error);

        return NextResponse.json(
          {
            error:
              error.code === "23505"
                ? "Cet identifiant de campagne existe déjà."
                : "Impossible de créer la campagne.",
            code: error.code,
          },
          { status: 500 }
        );
      }

      return NextResponse.json(
        {
          success: true,
          campaign: data,
          message: "Campagne créée avec succès.",
        },
        {
          headers: {
            "Cache-Control": "no-store",
          },
        }
      );
    }

    // MODIFIER UNE CAMPAGNE
    if (action === "homepage_campaign_update") {
      const id = Number(body.id);

      if (!Number.isSafeInteger(id) || id <= 0) {
        return NextResponse.json(
          { error: "Identifiant de campagne invalide." },
          { status: 400 }
        );
      }

      const campaign = readCampaignBody(body);

      const { data, error } = await supabase
        .from("homepage_campaigns")
        .update({
          ...campaign,
          updated_at: new Date().toISOString(),
        })
        .eq("id", id)
        .select("*")
        .maybeSingle();

      if (error) {
        console.error("Erreur modification campagne :", error);

        return NextResponse.json(
          {
            error:
              error.code === "23505"
                ? "Cet identifiant de campagne existe déjà."
                : "Impossible de modifier la campagne.",
            code: error.code,
          },
          { status: 500 }
        );
      }

      if (!data) {
        return NextResponse.json(
          { error: "Campagne introuvable." },
          { status: 404 }
        );
      }

      return NextResponse.json(
        {
          success: true,
          campaign: data,
          message: "Campagne modifiée avec succès.",
        },
        {
          headers: {
            "Cache-Control": "no-store",
          },
        }
      );
    }

    // ACTIVER OU DÉSACTIVER UNE CAMPAGNE
    if (action === "homepage_campaign_toggle") {
      const id = Number(body.id);

      if (
        !Number.isSafeInteger(id) ||
        id <= 0 ||
        typeof body.isActive !== "boolean"
      ) {
        return NextResponse.json(
          { error: "Informations de modification invalides." },
          { status: 400 }
        );
      }

      // Vérifier que la campagne existe avant de désactiver les autres.
      const { data: existingCampaign, error: findError } =
        await supabase
          .from("homepage_campaigns")
          .select("id")
          .eq("id", id)
          .maybeSingle();

      if (findError) {
        console.error("Erreur recherche campagne :", findError);

        return NextResponse.json(
          { error: "Impossible de vérifier cette campagne." },
          { status: 500 }
        );
      }

      if (!existingCampaign) {
        return NextResponse.json(
          { error: "Campagne introuvable." },
          { status: 404 }
        );
      }

      // Une seule campagne active à la fois.
      if (body.isActive) {
        const { error: deactivateError } = await supabase
          .from("homepage_campaigns")
          .update({
            is_active: false,
            updated_at: new Date().toISOString(),
          })
          .eq("is_active", true)
          .neq("id", id);

        if (deactivateError) {
          console.error(
            "Erreur désactivation autres campagnes :",
            deactivateError
          );

          return NextResponse.json(
            { error: "Impossible de changer la campagne active." },
            { status: 500 }
          );
        }
      }

      const { data, error } = await supabase
        .from("homepage_campaigns")
        .update({
          is_active: body.isActive,
          updated_at: new Date().toISOString(),
        })
        .eq("id", id)
        .select("*")
        .maybeSingle();

      if (error) {
        console.error("Erreur activation campagne :", error);

        return NextResponse.json(
          { error: "Impossible de modifier cette campagne." },
          { status: 500 }
        );
      }

      if (!data) {
        return NextResponse.json(
          { error: "Campagne introuvable." },
          { status: 404 }
        );
      }

      return NextResponse.json(
        {
          success: true,
          campaign: data,
          message: body.isActive
            ? "Campagne activée."
            : "Campagne désactivée.",
        },
        {
          headers: {
            "Cache-Control": "no-store",
          },
        }
      );
    }

    // SUPPRIMER UNE CAMPAGNE
    if (action === "homepage_campaign_delete") {
      const id = Number(body.id);

      if (!Number.isSafeInteger(id) || id <= 0) {
        return NextResponse.json(
          { error: "Identifiant de campagne invalide." },
          { status: 400 }
        );
      }

      const { data, error } = await supabase
        .from("homepage_campaigns")
        .delete()
        .eq("id", id)
        .select("id")
        .maybeSingle();

      if (error) {
        console.error("Erreur suppression campagne :", error);

        return NextResponse.json(
          { error: "Impossible de supprimer cette campagne." },
          { status: 500 }
        );
      }

      if (!data) {
        return NextResponse.json(
          { error: "Campagne introuvable." },
          { status: 404 }
        );
      }

      return NextResponse.json(
        {
          success: true,
          message: "Campagne supprimée.",
        },
        {
          headers: {
            "Cache-Control": "no-store",
          },
        }
      );
    }


    // ==========================================
    // ACHATS DE TOURS DE LA ROUE
    // ==========================================

    // CONSULTER LES DEMANDES D'ACHAT
    if (action === "roue_achats_list") {
      const { data, error } = await supabase
        .from("roue_achats_tours")
        .select(
          "id, participant_id, telephone_whatsapp, email, pack_code, nombre_tours, montant, preuve_path, statut, note_admin, created_at, validated_at"
        )
        .order("created_at", { ascending: false });

      if (error) {
        console.error("Erreur lecture achats de tours :", error);

        return NextResponse.json(
          { error: "Impossible de charger les demandes d'achat de tours." },
          { status: 500 }
        );
      }

      // Le bucket roue-preuves est privé : créer un lien signé temporaire
      // avec la clé service_role, sans rendre les justificatifs publics.
      const achatsAvecLiens = await Promise.all(
        (data || []).map(async (achat) => {
          if (!achat.preuve_path) {
            return { ...achat, preuve_url: null };
          }

          const { data: signedData, error: signedError } = await supabase.storage
            .from("roue-preuves")
            .createSignedUrl(achat.preuve_path, 60 * 60);

          if (signedError) {
            console.error(
              `Erreur lien justificatif achat ${achat.id} :`,
              signedError
            );
            return { ...achat, preuve_url: null };
          }

          return {
            ...achat,
            preuve_url: signedData?.signedUrl || null,
          };
        })
      );

      return NextResponse.json(
        {
          success: true,
          achats: achatsAvecLiens,
        },
        {
          headers: {
            "Cache-Control": "no-store",
          },
        }
      );
    }

    // VALIDER UN VIREMENT ET CRÉDITER LES TOURS
    if (action === "roue_achat_validate") {
      const demandeId = Number(body.id);
      const noteAdmin = readText(body.noteAdmin, "note administrateur", 1000);

      if (!Number.isSafeInteger(demandeId) || demandeId <= 0) {
        return NextResponse.json(
          { error: "Identifiant de demande invalide." },
          { status: 400 }
        );
      }

      const { data, error } = await supabase.rpc(
        "admin_valider_achat_tours",
        {
          p_demande_id: demandeId,
          p_note_admin: noteAdmin || null,
        }
      );

      if (error) {
        console.error("Erreur validation achat de tours :", error);

        return NextResponse.json(
          {
            error:
              error.message ||
              "Impossible de valider cet achat de tours.",
            code: error.code,
          },
          { status: 500 }
        );
      }

      return NextResponse.json(
        {
          success: true,
          resultat: data,
          message: "Virement validé et tours crédités.",
        },
        {
          headers: {
            "Cache-Control": "no-store",
          },
        }
      );
    }

    // REFUSER UNE DEMANDE SANS CRÉDITER DE TOURS
    if (action === "roue_achat_refuse") {
      const demandeId = Number(body.id);
      const noteAdmin = readText(body.noteAdmin, "note administrateur", 1000);

      if (!Number.isSafeInteger(demandeId) || demandeId <= 0) {
        return NextResponse.json(
          { error: "Identifiant de demande invalide." },
          { status: 400 }
        );
      }

      const { data, error } = await supabase.rpc(
        "admin_refuser_achat_tours",
        {
          p_demande_id: demandeId,
          p_note_admin: noteAdmin || null,
        }
      );

      if (error) {
        console.error("Erreur refus achat de tours :", error);

        return NextResponse.json(
          {
            error:
              error.message ||
              "Impossible de refuser cette demande d'achat.",
            code: error.code,
          },
          { status: 500 }
        );
      }

      return NextResponse.json(
        {
          success: true,
          resultat: data,
          message: "Demande refusée. Aucun tour n'a été crédité.",
        },
        {
          headers: {
            "Cache-Control": "no-store",
          },
        }
      );
    }

    // ==========================================
    // PARAMÈTRES BANCAIRES DE LA ROUE
    // ==========================================

    // Charger les paramètres de la roue (ligne unique id = 1).
    if (action === "roue_settings_get") {
      const { data, error } = await supabase
        .from("roue_parametres")
        .select("id, roue_active, titulaire, banque, iban, bic, instructions, updated_at")
        .eq("id", 1)
        .maybeSingle();

      if (error) {
        console.error("Erreur lecture paramètres de la roue :", error);
        return NextResponse.json(
          { error: "Impossible de charger les paramètres de la roue.", code: error.code },
          { status: 500 }
        );
      }

      const settings = data || {
        id: 1,
        roue_active: true,
        titulaire: "",
        banque: "",
        iban: "",
        bic: "",
        instructions: "",
      };

      return NextResponse.json(
        { success: true, settings },
        { headers: { "Cache-Control": "no-store" } }
      );
    }

    // Enregistrer les coordonnées bancaires et l'état de la roue.
    if (action === "roue_settings_save") {
      const titulaire = readText(body.titulaire, "titulaire", 150);
      const banque = readText(body.banque, "banque", 150);
      const iban = readText(body.iban, "IBAN", 50);
      const bic = readText(body.bic, "BIC", 20);
      const instructions = readText(body.instructions, "instructions", 2000);

      if (typeof body.roue_active !== "boolean") {
        return NextResponse.json(
          { error: "L'état de visibilité de la roue est invalide." },
          { status: 400 }
        );
      }

      const hasAnyBankField = Boolean(titulaire || banque || iban || bic || instructions);
      if (hasAnyBankField && (!titulaire || !banque || !iban)) {
        return NextResponse.json(
          { error: "Pour renseigner le compte bancaire, le titulaire, la banque et l'IBAN sont obligatoires." },
          { status: 400 }
        );
      }

      const normalizedIban = iban.replace(/\s/g, "");
      if (iban && (normalizedIban.length < 15 || normalizedIban.length > 34 || !/^[A-Z]{2}[0-9]{2}[A-Z0-9]+$/i.test(normalizedIban))) {
        return NextResponse.json(
          { error: "Le format de l'IBAN est invalide." },
          { status: 400 }
        );
      }

      if (bic && !/^[A-Z]{6}[A-Z0-9]{2}([A-Z0-9]{3})?$/i.test(bic)) {
        return NextResponse.json(
          { error: "Le format du BIC est invalide." },
          { status: 400 }
        );
      }

      const settingsToSave = {
        id: 1,
        roue_active: body.roue_active,
        titulaire,
        banque,
        iban,
        bic,
        instructions,
        updated_at: new Date().toISOString(),
      };

      const { data, error } = await supabase
        .from("roue_parametres")
        .upsert(settingsToSave, { onConflict: "id" })
        .select("id, roue_active, titulaire, banque, iban, bic, instructions, updated_at")
        .single();

      if (error) {
        console.error("Erreur enregistrement paramètres de la roue :", error);
        return NextResponse.json(
          { error: "Impossible d'enregistrer les paramètres de la roue.", code: error.code },
          { status: 500 }
        );
      }

      return NextResponse.json(
        { success: true, settings: data, message: "Les paramètres de la roue ont été enregistrés." },
        { headers: { "Cache-Control": "no-store" } }
      );
    }

    // Activer ou masquer la roue sans modifier les coordonnées bancaires.
    if (action === "roue_settings_toggle") {
      if (typeof body.roue_active !== "boolean") {
        return NextResponse.json(
          { error: "L'état de visibilité de la roue est invalide." },
          { status: 400 }
        );
      }

      const { data, error } = await supabase
        .from("roue_parametres")
        .upsert(
          { id: 1, roue_active: body.roue_active, updated_at: new Date().toISOString() },
          { onConflict: "id" }
        )
        .select("id, roue_active, titulaire, banque, iban, bic, instructions, updated_at")
        .single();

      if (error) {
        console.error("Erreur modification visibilité de la roue :", error);
        return NextResponse.json(
          { error: "Impossible de modifier la visibilité de la roue.", code: error.code },
          { status: 500 }
        );
      }

      return NextResponse.json(
        {
          success: true,
          settings: data,
          message: body.roue_active ? "La roue est maintenant visible." : "La roue est masquée.",
        },
        { headers: { "Cache-Control": "no-store" } }
      );
    }

    // ==========================================
    // COORDONNÉES BANCAIRES GÉNÉRALES (hors roue)
    // ==========================================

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
        readError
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
        result.error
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
