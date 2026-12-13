
"use client";

import Link from "next/link";

const FALLBACK_IMAGE = "/images/car1.jpg";

// Récupère correctement une photo, quel que soit son format.
function getImageUrl(images: any): string {
  if (!images) return FALLBACK_IMAGE;

  // Si les photos sont enregistrées sous forme de tableau.
  if (Array.isArray(images)) {
    for (const image of images) {
      const url = getImageUrl(image);
      if (url !== FALLBACK_IMAGE) return url;
    }
    return FALLBACK_IMAGE;
  }

  // Si Supabase renvoie un texte.
  if (typeof images === "string") {
    const value = images.trim();

    if (!value) return FALLBACK_IMAGE;

    // Vérifie si le texte contient du JSON.
    if (value.startsWith("[") || value.startsWith("{")) {
      try {
        return getImageUrl(JSON.parse(value));
      } catch {
        return FALLBACK_IMAGE;
      }
    }

    // Adresse directe d'une image.
    if (value.startsWith("http://") || value.startsWith("https://") || value.startsWith("/")) {
      return value;
    }

    return FALLBACK_IMAGE;
  }

  // Si la photo est enregistrée dans un objet.
  if (typeof images === "object") {
    return getImageUrl(
      images.url || images.src || images.publicUrl || images.public_url
    );
  }

  return FALLBACK_IMAGE;
}

export default function VehicleCard({ vehicle }: { vehicle: any }) {
  const addToCart = () => {
    const cart = JSON.parse(localStorage.getItem("cart") || "[]");

    const existing = cart.find((item: any) => item.id === vehicle.id);

    if (existing) {
      existing.quantity += 1;
    } else {
      cart.push({ ...vehicle, quantity: 1 });
    }

    localStorage.setItem("cart", JSON.stringify(cart));

    alert("Véhicule ajouté au panier !");
  };

  // Photo principale.
  const imageUrl = getImageUrl(vehicle.images);

  // Compatibilité avec les noms anglais et français de Supabase.
  const brand = vehicle.brand || vehicle.marque || "Marque";
  const model = vehicle.model || vehicle["modèle"] || "";
  const year = vehicle.year || vehicle["année"] || "-";
  const mileage = vehicle.mileage ?? vehicle["kilométrage"];
  const price = vehicle.price ?? vehicle.prix;
  const condition = vehicle.condition || vehicle["condition"] || "Occasion";
  const availability =
    vehicle.availability || vehicle["disponibilité"] || "Disponible";

  const formattedMileage =
    mileage !== undefined && mileage !== null && mileage !== ""
      ? Number(mileage).toLocaleString("fr-FR")
      : "0";

  const formattedPrice =
    price !== undefined && price !== null && price !== ""
      ? Number(price).toLocaleString("fr-FR")
      : null;

  return (
    <div className="group block bg-white rounded-xl shadow-lg overflow-hidden hover:shadow-2xl transition duration-500">
      <Link href={`/vehicules/${vehicle.id}`}>
        <div className="relative h-56 overflow-hidden">
          <img
            src={imageUrl}
            alt={`${brand} ${model}`}
            onError={(event) => {
              event.currentTarget.onerror = null;
              event.currentTarget.src = FALLBACK_IMAGE;
            }}
            className="w-full h-full object-cover group-hover:scale-105 transition-transform duration-500"
          />

          <span
            className={`absolute top-4 left-4 px-3 py-1 rounded-full text-sm font-bold ${
              condition === "Neuf"
                ? "bg-green-500"
                : "bg-blue-500"
            } text-white`}
          >
            {condition}
          </span>
        </div>
      </Link>

      <div className="p-6">
        <h3 className="text-xl font-bold">
          {brand} {model}
        </h3>

        <p className="text-gray-600 mt-1">
          {year} • {formattedMileage} km
        </p>

        <p className="text-2xl font-bold text-red-600 mt-4">
          {formattedPrice !== null ? `${formattedPrice} €` : "Sur demande"}
        </p>

        <span className="inline-block mt-3 text-sm text-green-600 font-semibold">
          {availability}
        </span>

        <button
          onClick={addToCart}
          className="mt-4 w-full bg-red-600 text-white py-2 rounded-lg hover:bg-red-700 transition"
        >
          Ajouter au panier
        </button>
      </div>
    </div>
  );
}
