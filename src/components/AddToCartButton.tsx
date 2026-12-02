"use client";

import { Vehicle } from "@/lib/vehicles";
import { useState } from "react";

export default function AddToCartButton({ vehicle }: { vehicle: Vehicle }) {
  const [added, setAdded] = useState(false);

  const handleAdd = () => {
    const cart = JSON.parse(localStorage.getItem("monkeycar-cart") || "[]");
    cart.push(vehicle);
    localStorage.setItem("monkeycar-cart", JSON.stringify(cart));
    setAdded(true);
    setTimeout(() => setAdded(false), 2000);
  };

  return (
    <button onClick={handleAdd} className="btn-primary">
      {added ? "Ajouté au panier ✓" : "Ajouter au panier"}
    </button>
  );
}
