
import { NextResponse } from "next/server";
import { createClient } from "@supabase/supabase-js";

export const runtime = "nodejs";
export const dynamic = "force-dynamic";

const SUPABASE_URL = "https://qwvxusioefaxxdngnukg.supabase.co";

export async function GET() {
  try {
    const supabaseKey = process.env.SUPABASE_SERVICE_ROLE_KEY;

    if (!supabaseKey) {
      console.error("SUPABASE_SERVICE_ROLE_KEY est manquante.");

      return NextResponse.json(
        {
          success: false,
          error: "Configuration Supabase manquante.",
        },
        { status: 500 }
      );
    }

    const supabase = createClient(SUPABASE_URL, supabaseKey, {
      auth: {
        autoRefreshToken: false,
        persistSession: false,
      },
    });

    const { data, error } = await supabase
      .from("promotions")
      .select("*")
      .order("id", { ascending: false });

    if (error) {
      console.error("Erreur lecture promotions Supabase :", error);

      return NextResponse.json(
        {
          success: false,
          error: "Impossible de récupérer les promotions.",
          details: error.message,
          code: error.code,
        },
        { status: 500 }
      );
    }

    const now = Date.now();

    const promotions = (data ?? [])
      .filter((item) => {
        const active =
          item.est_actif === true ||
          item.est_actif === "true" ||
          item.est_actif === 1;

        if (!active) return false;

        const startValue = item["commence_à"];
        const endValue = item.ends_at;

        const start = startValue
          ? new Date(startValue).getTime()
          : null;

        const end = endValue
          ? new Date(endValue).getTime()
          : null;

        const hasStarted =
          start === null ||
          !Number.isFinite(start) ||
          start <= now;

        const hasNotEnded =
          end === null ||
          !Number.isFinite(end) ||
          end > now;

        return hasStarted && hasNotEnded;
      })
      .map((item) => {
        const rawType = String(
          item["type_de_remise"] ?? ""
        ).toLowerCase();

        let discountType = rawType;

        if (
          rawType.includes("pourcentage") ||
          rawType.includes("%")
        ) {
          discountType = "pourcentage";
        } else if (
          rawType.includes("euro") ||
          rawType.includes("montant")
        ) {
          discountType = "euros";
        }

        return {
          id: item.id,
          vehicle_id: item["id_véhicule"],
          campaign_name: item["nom_de_la_campagne"],
          discount_type: discountType,
          discount_value: Number(item["valeur_de_remise"]),
          starts_at: item["commence_à"],
          ends_at: item.ends_at,
          is_active: true,
        };
      });

    return NextResponse.json(
      {
        success: true,
        promotions,
      },
      {
        headers: {
          "Cache-Control": "no-store, max-age=0",
        },
      }
    );
  } catch (error) {
    console.error("Erreur API promotions :", error);

    return NextResponse.json(
      {
        success: false,
        error: "Erreur serveur lors de la récupération des promotions.",
      },
      { status: 500 }
    );
  }
}
