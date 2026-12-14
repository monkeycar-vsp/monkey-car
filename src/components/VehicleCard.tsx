
"use client";

import { useEffect, useState } from "react";
import Link from "next/link";
import { supabase } from "@/lib/supabase";

const FALLBACK_IMAGE = "/images/car1.jpg";
const FAVORITES_KEY = "monkeycar-favoris";

function getImageUrl(images: any): string {
  if (!images) return FALLBACK_IMAGE;

  if (Array.isArray(images)) {
    for (const image of images) {
      const url = getImageUrl(image);
      if (url !== FALLBACK_IMAGE) return url;
    }
    return FALLBACK_IMAGE;
  }

  if (typeof images === "string") {
    const value = images.trim();

    if (!value) return FALLBACK_IMAGE;

    if (value.startsWith("[") || value.startsWith("{")) {
      try {
        return getImageUrl(JSON.parse(value));
      } catch {
        return FALLBACK_IMAGE;
      }
    }

    if (
      value.startsWith("http://") ||
      value.startsWith("https://") ||
      value.startsWith("/")
    ) {
      return value;
    }

    return FALLBACK_IMAGE;
  }

  if (typeof images === "object") {
    return getImageUrl(
      images.url ||
      images.src ||
      images.publicUrl ||
      images.public_url
    );
  }

  return FALLBACK_IMAGE;
}

function getLocalFavorites(): string[] {
  try {
    const saved = JSON.parse(
      localStorage.getItem(FAVORITES_KEY) || "[]"
    );

    return Array.isArray(saved) ? saved.map(String) : [];
  } catch {
    return [];
  }
}

function saveLocalFavorites(ids: string[]) {
  localStorage.setItem(FAVORITES_KEY, JSON.stringify(ids));
}

function notifyFavoritesUpdated() {
  window.dispatchEvent(
    new Event("monkeycar-favorites-updated")
  );
}

export default function VehicleCard({ vehicle }: { vehicle: any }) {
  const vehicleId = String(vehicle.id);

  const [favorites, setFavorites] = useState<string[]>([]);
  const [userId, setUserId] = useState<string | null>(null);
  const [authReady, setAuthReady] = useState(false);
  const [favoriteLoading, setFavoriteLoading] = useState(false);

  // CHARGEMENT ET SYNCHRONISATION DES FAVORIS
  useEffect(() => {
    let active = true;

    const loadFavorites = async (currentUserId: string | null) => {
      if (!active) return;

      if (!currentUserId) {
        setUserId(null);
        setFavorites(getLocalFavorites());
        setAuthReady(true);
        return;
      }

      setUserId(currentUserId);

      const localFavorites = getLocalFavorites();

      const { data, error } = await supabase
        .from("favoris")
        .select("vehicle_id")
        .eq("user_id", currentUserId);

      if (error) {
        console.error("Erreur chargement favoris :", error);

        if (active) {
          setFavorites(localFavorites);
          setAuthReady(true);
        }
        return;
      }

      const cloudFavorites = (data || []).map((item: any) =>
        String(item.vehicle_id)
      );

      const favoritesToAdd = localFavorites.filter(
        (id) => !cloudFavorites.includes(id)
      );

      if (favoritesToAdd.length > 0) {
        const { error: insertError } = await supabase
          .from("favoris")
          .insert(
            favoritesToAdd.map((id) => ({
              user_id: currentUserId,
              vehicle_id: id,
            }))
          );

        if (insertError) {
          console.error(
            "Erreur synchronisation favoris :",
            insertError
          );
        }
      }

      const mergedFavorites = [
        ...new Set([...cloudFavorites, ...favoritesToAdd]),
      ];

      if (active) {
        setFavorites(mergedFavorites);
        saveLocalFavorites([]);
        setAuthReady(true);
        notifyFavoritesUpdated();
      }
    };

    const initialize = async () => {
      const { data } = await supabase.auth.getSession();

      if (active) {
        await loadFavorites(data.session?.user.id || null);
      }
    };

    initialize();

    const {
      data: { subscription },
    } = supabase.auth.onAuthStateChange((_event, session) => {
      const currentUserId = session?.user.id || null;

      Promise.resolve().then(() => {
        if (active) {
          loadFavorites(currentUserId);
        }
      });
    });

    return () => {
      active = false;
      subscription.unsubscribe();
    };
  }, []);

  // AJOUT AU PANIER
  const addToCart = () => {
    try {
      const cart = JSON.parse(
        localStorage.getItem("cart") || "[]"
      );

      const existing = cart.find(
        (item: any) => String(item.id) === vehicleId
      );

      if (existing) {
        existing.quantity += 1;
      } else {
        cart.push({ ...vehicle, quantity: 1 });
      }

      localStorage.setItem("cart", JSON.stringify(cart));

      window.dispatchEvent(
        new Event("monkeycar-cart-updated")
      );

      alert("Véhicule ajouté au panier !");
    } catch (error) {
      console.error("Erreur panier :", error);
      alert("Impossible d'ajouter ce véhicule au panier.");
    }
  };

  // AJOUTER OU RETIRER UN FAVORI
  const toggleFavorite = async () => {
    if (favoriteLoading || !authReady) return;

    setFavoriteLoading(true);

    const isFavorite = favorites.includes(vehicleId);
    const previousFavorites = [...favorites];

    const updatedFavorites = isFavorite
      ? favorites.filter((id) => id !== vehicleId)
      : [...favorites, vehicleId];

    setFavorites(updatedFavorites);

    try {
      if (!userId) {
        saveLocalFavorites(updatedFavorites);
      } else if (isFavorite) {
        const { error } = await supabase
          .from("favoris")
          .delete()
          .eq("user_id", userId)
          .eq("vehicle_id", vehicleId);

        if (error) throw error;
      } else {
        const { error } = await supabase
          .from("favoris")
          .insert({
            user_id: userId,
            vehicle_id: vehicleId,
          });

        if (error) throw error;
      }

      // ACTUALISER LE COMPTEUR DU MENU
      notifyFavoritesUpdated();

    } catch (error) {
      console.error("Erreur favoris :", error);
      setFavorites(previousFavorites);

      alert(
        "Impossible de mettre à jour vos favoris. Réessayez."
      );
    } finally {
      setFavoriteLoading(false);
    }
  };

  const imageUrl = getImageUrl(vehicle.images);

  const brand = vehicle.brand || vehicle.marque || "Marque";
  const model = vehicle.model || vehicle["modèle"] || "";
  const year = vehicle.year || vehicle["année"] || "-";
  const mileage = vehicle.mileage ?? vehicle["kilométrage"];
  const price = vehicle.price ?? vehicle.prix;

  const condition = vehicle.condition || "Occasion";

  const availability =
    vehicle.availability ||
    vehicle["disponibilité"] ||
    "Disponible";

  const isAvailable = String(availability)
    .toLowerCase()
    .includes("disponible");

  const isFavorite = favorites.includes(vehicleId);

  const formattedMileage =
    mileage !== undefined && mileage !== null && mileage !== ""
      ? Number(mileage).toLocaleString("fr-FR")
      : "Non renseigné";

  const formattedPrice =
    price !== undefined && price !== null && price !== ""
      ? Number(price).toLocaleString("fr-FR")
      : "Sur demande";

  return (
    <article className="group bg-white border border-gray-200 rounded-2xl overflow-hidden shadow-sm hover:shadow-xl hover:border-red-200 transition duration-300">

      {/* PHOTO */}
      <div className="relative h-52 sm:h-48 overflow-hidden bg-gray-100">
        <Link
          href={`/vehicules/${vehicle.id}`}
          className="block w-full h-full"
        >
          <img
            src={imageUrl}
            alt={`${brand} ${model}`}
            onError={(event) => {
              event.currentTarget.onerror = null;
              event.currentTarget.src = FALLBACK_IMAGE;
            }}
            className="w-full h-full object-cover group-hover:scale-105 transition duration-500"
          />
        </Link>

        <span className="absolute top-3 left-3 bg-red-600 text-white px-3 py-1 rounded-full text-xs font-bold">
          {condition}
        </span>

        {/* BOUTON FAVORI */}
        <button
          type="button"
          onClick={toggleFavorite}
          disabled={!authReady || favoriteLoading}
          aria-label={
            isFavorite
              ? "Retirer des favoris"
              : "Ajouter aux favoris"
          }
          title={
            isFavorite
              ? "Retirer des favoris"
              : "Ajouter aux favoris"
          }
          className="absolute top-3 right-3 w-10 h-10 rounded-full bg-white shadow-lg flex items-center justify-center hover:scale-110 transition disabled:opacity-60"
        >
          <svg
            viewBox="0 0 24 24"
            className={`w-6 h-6 ${
              isFavorite
                ? "fill-red-600 text-red-600"
                : "fill-none text-gray-700"
            }`}
            stroke="currentColor"
            strokeWidth="2"
          >
            <path
              strokeLinecap="round"
              strokeLinejoin="round"
              d="M20.8 4.6a5.5 5.5 0 0 0-7.8 0L12 5.7l-1.1-1.1a5.5 5.5 0 0 0-7.8 7.8l1.1 1.1L12 21l7.8-7.5 1.1-1.1a5.5 5.5 0 0 0-.1-7.8Z"
            />
          </svg>
        </button>
      </div>

      {/* INFORMATIONS */}
      <div className="p-4">
        <Link href={`/vehicules/${vehicle.id}`}>
          <h3 className="font-black text-lg leading-snug hover:text-red-600 transition">
            {brand} {model}
          </h3>
        </Link>

        <div className="flex flex-wrap items-center gap-x-4 gap-y-2 mt-3 text-sm text-gray-600">
          <span className="flex items-center gap-1">
            <span className="text-gray-900">▦</span>
            {year}
          </span>

          <span className="flex items-center gap-1">
            <span className="text-gray-900">◷</span>
            {formattedMileage} km
          </span>
        </div>

        <div className="flex items-center justify-between gap-2 mt-4">
          <p className="text-2xl font-black text-red-600">
            {formattedPrice === "Sur demande"
              ? formattedPrice
              : `${formattedPrice} €`}
          </p>

          <span
            className={`text-xs font-bold flex items-center gap-1 ${
              isAvailable
                ? "text-green-700"
                : "text-orange-700"
            }`}
          >
            <span
              className={`w-2 h-2 rounded-full ${
                isAvailable
                  ? "bg-green-500"
                  : "bg-orange-500"
              }`}
            />
            {availability}
          </span>
        </div>

        {/* BOUTONS */}
        <div className="mt-4 grid grid-cols-1 gap-2">
          <Link
            href={`/vehicules/${vehicle.id}`}
            className="w-full text-center bg-red-600 hover:bg-red-700 text-white font-bold py-3 rounded-xl transition"
          >
            Voir le véhicule →
          </Link>

          <button
            type="button"
            onClick={addToCart}
            disabled={!isAvailable}
            className="w-full border border-gray-300 text-gray-800 hover:border-red-600 hover:text-red-600 font-semibold py-2.5 rounded-xl transition disabled:opacity-40 disabled:cursor-not-allowed"
          >
            Ajouter au panier
          </button>
        </div>
      </div>
    </article>
  );
}
