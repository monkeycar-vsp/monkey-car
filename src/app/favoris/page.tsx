
"use client";

import { useEffect, useState } from "react";
import Link from "next/link";
import VehicleCard from "@/components/VehicleCard";
import { supabase } from "@/lib/supabase";
import { vehicles as localVehicles } from "@/data/vehicles";

const FAVORITES_KEY = "monkeycar-favoris";

function getImages(value: any): string[] {
  if (!value) return [];

  if (Array.isArray(value)) {
    return value.flatMap((item) => getImages(item));
  }

  if (typeof value === "object") {
    return getImages(
      value.url || value.src || value.publicUrl || value.public_url
    );
  }

  if (typeof value !== "string") return [];

  let cleaned = value.trim();
  if (!cleaned) return [];

  try {
    const parsed = JSON.parse(cleaned);
    if (parsed !== cleaned) return getImages(parsed);
  } catch {}

  if (
    cleaned.startsWith("http://") ||
    cleaned.startsWith("https://") ||
    cleaned.startsWith("/")
  ) {
    return [cleaned];
  }

  return [];
}

export default function FavorisPage() {
  const [vehicles, setVehicles] = useState<any[]>([]);
  const [favoriteIds, setFavoriteIds] = useState<string[]>([]);
  const [loading, setLoading] = useState(true);
  const [userId, setUserId] = useState<string | null>(null);

  useEffect(() => {
    let active = true;

    const loadPage = async (currentUserId: string | null) => {
      setLoading(true);
      setUserId(currentUserId);

      try {
        let ids: string[] = [];

        if (currentUserId) {
          const localIds: string[] = JSON.parse(
            localStorage.getItem(FAVORITES_KEY) || "[]"
          ).map(String);

          const { data, error } = await supabase
            .from("favoris")
            .select("vehicle_id")
            .eq("user_id", currentUserId);

          if (error) throw error;

          const cloudIds = (data || []).map((item: any) =>
            String(item.vehicle_id)
          );

          const missingIds = localIds.filter(
            (id) => !cloudIds.includes(id)
          );

          if (missingIds.length > 0) {
            const { error: insertError } = await supabase
              .from("favoris")
              .insert(
                missingIds.map((id) => ({
                  user_id: currentUserId,
                  vehicle_id: id,
                }))
              );

            if (insertError) throw insertError;
          }

          ids = [...new Set([...cloudIds, ...missingIds])];
          localStorage.removeItem(FAVORITES_KEY);
        } else {
          ids = JSON.parse(
            localStorage.getItem(FAVORITES_KEY) || "[]"
          ).map(String);
        }

        const { data, error } = await supabase
          .from("Véhicules")
          .select("*");

        if (error) throw error;

        const remoteVehicles = (data || []).map((v: any) => ({
          id: String(v.identifiant || v.id),
          brand: v.marque,
          model: v.modèle,
          year: v.année,
          mileage: v.kilométrage,
          fuel: v.carburant,
          transmission: v.transmission,
          price: v.prix,
          condition: v.condition,
          availability: v.disponibilité,
          description: v.description,
          images: getImages(v.images),
          category: v.categorie || v.category || "Citadine",
        }));

        const allVehicles = [...remoteVehicles];

        localVehicles.forEach((local: any) => {
          const localId = String(local.id);

          const existingIndex = allVehicles.findIndex(
            (vehicle) => String(vehicle.id) === localId
          );

          if (existingIndex === -1) {
            allVehicles.push({
              ...local,
              id: localId,
              images: getImages(local.images),
            });
          }
        });

        const favoriteVehicles = allVehicles.filter((vehicle) =>
          ids.includes(String(vehicle.id))
        );

        if (active) {
          setFavoriteIds(ids);
          setVehicles(favoriteVehicles);
        }
      } catch (error) {
        console.error("Erreur chargement favoris :", error);

        if (active) {
          const ids = currentUserId
            ? []
            : JSON.parse(
                localStorage.getItem(FAVORITES_KEY) || "[]"
              ).map(String);

          setFavoriteIds(ids);
          setVehicles(
            localVehicles
              .map((vehicle: any) => ({
                ...vehicle,
                id: String(vehicle.id),
                images: getImages(vehicle.images),
              }))
              .filter((vehicle: any) =>
                ids.includes(String(vehicle.id))
              )
          );
        }
      } finally {
        if (active) setLoading(false);
      }
    };

    const initialize = async () => {
      const { data } = await supabase.auth.getSession();
      await loadPage(data.session?.user.id || null);
    };

    initialize();

    const {
      data: { subscription },
    } = supabase.auth.onAuthStateChange((_event, session) => {
      Promise.resolve().then(() => {
        if (active) {
          loadPage(session?.user.id || null);
        }
      });
    });

    return () => {
      active = false;
      subscription.unsubscribe();
    };
  }, []);

  const removeFavorite = async (vehicleId: string) => {
    const updatedIds = favoriteIds.filter(
      (id) => id !== vehicleId
    );

    setFavoriteIds(updatedIds);
    setVehicles((previous) =>
      previous.filter((vehicle) => String(vehicle.id) !== vehicleId)
    );

    try {
      if (userId) {
        const { error } = await supabase
          .from("favoris")
          .delete()
          .eq("user_id", userId)
          .eq("vehicle_id", vehicleId);

        if (error) throw error;
      } else {
        localStorage.setItem(
          FAVORITES_KEY,
          JSON.stringify(updatedIds)
        );
      }
    } catch (error) {
      console.error("Erreur suppression favori :", error);
      alert("Impossible de retirer ce favori. Actualisez la page.");
    }
  };

  if (loading) {
    return (
      <main className="min-h-screen flex items-center justify-center bg-gray-50">
        <p className="font-bold text-gray-600">
          Chargement de vos favoris...
        </p>
      </main>
    );
  }

  return (
    <main className="min-h-screen bg-gray-50 text-gray-950">

      <section className="bg-gradient-to-r from-black via-gray-900 to-red-950 text-white">
        <div className="max-w-[1500px] mx-auto px-5 py-12 sm:py-16">
          <p className="text-red-500 font-black tracking-[0.25em] mb-3">
            MONKEY CAR
          </p>

          <h1 className="text-4xl sm:text-5xl font-black">
            Mes <span className="text-red-500">favoris</span>
          </h1>

          <p className="mt-4 text-gray-300">
            Retrouvez les véhicules que vous avez sélectionnés.
          </p>
        </div>
      </section>

      <section className="max-w-[1500px] mx-auto px-4 sm:px-6 py-10">

        <div className="flex items-center justify-between mb-7">
          <h2 className="text-2xl font-black">
            {favoriteIds.length} véhicule(s) enregistré(s)
          </h2>

          <Link
            href="/vehicules"
            className="text-red-600 font-bold hover:underline"
          >
            Voir le catalogue →
          </Link>
        </div>

        {vehicles.length > 0 ? (
          <div className="grid grid-cols-1 sm:grid-cols-2 xl:grid-cols-3 gap-5">
            {vehicles.map((vehicle) => (
              <div key={vehicle.id} className="relative">
                <VehicleCard vehicle={vehicle} />

                <button
                  type="button"
                  onClick={() => removeFavorite(String(vehicle.id))}
                  className="mt-3 w-full border border-red-200 bg-white text-red-600 font-bold py-3 rounded-xl hover:bg-red-50 transition"
                >
                  ♥ Retirer de mes favoris
                </button>
              </div>
            ))}
          </div>
        ) : (
          <div className="bg-white border border-gray-200 rounded-2xl text-center py-16 px-5">
            <p className="text-5xl mb-4">♡</p>

            <h3 className="text-xl font-black">
              Aucun favori pour le moment
            </h3>

            <p className="text-gray-500 mt-2">
              Ajoutez des véhicules à vos favoris pour les retrouver ici.
            </p>

            <Link
              href="/vehicules"
              className="inline-block mt-6 bg-red-600 hover:bg-red-700 text-white px-7 py-3 rounded-xl font-bold transition"
            >
              Découvrir les véhicules
            </Link>
          </div>
        )}
      </section>
    </main>
  );
}
