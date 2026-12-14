
"use client";

import Link from "next/link";

const FALLBACK_IMAGE = "/images/car1.jpg";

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

    if (
      value.startsWith("[") ||
      value.startsWith("{")
    ) {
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

export default function VehicleCard({ vehicle }: { vehicle: any }) {
  const addToCart = () => {
    try {
      const cart = JSON.parse(localStorage.getItem("cart") || "[]");

      const existing = cart.find(
        (item: any) => item.id === vehicle.id
      );

      if (existing) {
        existing.quantity += 1;
      } else {
        cart.push({ ...vehicle, quantity: 1 });
      }

      localStorage.setItem("cart", JSON.stringify(cart));

      alert("Véhicule ajouté au panier !");
    } catch (error) {
      console.error("Erreur panier :", error);
      alert("Impossible d'ajouter ce véhicule au panier.");
    }
  };

  const imageUrl = getImageUrl(vehicle.images);

  const brand = vehicle.brand || vehicle.marque || "Marque";
  const model = vehicle.model || vehicle["modèle"] || "";
  const year = vehicle.year || vehicle["année"] || "-";
  const mileage = vehicle.mileage ?? vehicle["kilométrage"];
  const price = vehicle.price ?? vehicle.prix;

  const condition =
    vehicle.condition || "Occasion";

  const availability =
    vehicle.availability || vehicle["disponibilité"] || "Disponible";

  const isAvailable =
    String(availability).toLowerCase().includes("disponible");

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
      <Link
        href={`/vehicules/${vehicle.id}`}
        className="block relative h-52 sm:h-48 overflow-hidden bg-gray-100"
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

        <span className="absolute top-3 left-3 bg-red-600 text-white px-3 py-1 rounded-full text-xs font-bold">
          {condition}
        </span>
      </Link>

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

          <span className={`text-xs font-bold flex items-center gap-1 ${
            isAvailable ? "text-green-700" : "text-orange-700"
          }`}>
            <span className={`w-2 h-2 rounded-full ${
              isAvailable ? "bg-green-500" : "bg-orange-500"
            }`} />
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
