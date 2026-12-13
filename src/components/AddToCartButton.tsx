
"use client";

import { Vehicle } from "@/lib/vehicles";
import { useState } from "react";

export default function AddToCartButton({
  vehicle,
}: {
  vehicle: Vehicle;
}) {
  const [added, setAdded] = useState(false);
  const [error, setError] = useState("");

  const handleAdd = () => {
    setError("");

    try {
      // Vérifier la disponibilité du véhicule.
      const availability = String(
        (vehicle as any).availability ??
        (vehicle as any)["disponibilité"] ??
        "Disponible"
      ).trim().toLowerCase();

      if (
        availability !== "disponible" &&
        availability !== "en stock"
      ) {
        setError("Ce véhicule n'est plus disponible.");
        return;
      }

      // Récupérer le panier.
      const savedCart = localStorage.getItem("cart");
      const cart = savedCart ? JSON.parse(savedCart) : [];

      if (!Array.isArray(cart)) {
        throw new Error("Le panier est invalide.");
      }

      // Vérifier si le véhicule existe déjà.
      const existingIndex = cart.findIndex(
        (item: any) => String(item.id) === String(vehicle.id)
      );

      if (existingIndex !== -1) {
        cart[existingIndex] = {
          ...cart[existingIndex],
          ...vehicle,
          quantity:
            Math.max(1, Number(cart[existingIndex].quantity) || 1) + 1,
        };
      } else {
        cart.push({
          ...vehicle,
          quantity: 1,
        });
      }

      // Enregistrer le panier.
      localStorage.setItem("cart", JSON.stringify(cart));

      // Informer les autres composants.
      window.dispatchEvent(new Event("monkeycar-cart-updated"));

      setAdded(true);

      window.setTimeout(() => {
        setAdded(false);
      }, 2000);
    } catch (error) {
      console.error("Erreur panier :", error);
      setError("Impossible d'ajouter ce véhicule au panier.");
    }
  };

  return (
    <div className="w-full">
      <button
        type="button"
        onClick={handleAdd}
        className="w-full bg-red-600 hover:bg-red-700 active:bg-red-800 text-white font-bold text-lg px-6 py-4 rounded-lg shadow-md transition-all duration-200"
      >
        {added ? "✓ Ajouté au panier" : "Ajouter au panier"}
      </button>

      {error && (
        <p className="text-red-600 text-sm font-medium mt-2 text-center">
          {error}
        </p>
      )}

      {added && (
        <p className="text-green-600 text-sm font-medium mt-2 text-center">
          Le véhicule a bien été ajouté à votre panier.
        </p>
      )}
    </div>
  );
}
