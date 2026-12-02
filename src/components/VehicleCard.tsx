"use client";

import Link from "next/link";
import { Vehicle } from "@/lib/vehicles";

export default function VehicleCard({ vehicle }: { vehicle: Vehicle }) {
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

const imageUrl = Array.isArray(vehicle.images) ? vehicle.images[0] : vehicle.images;

return (
<div className="group block bg-white rounded-xl shadow-lg overflow-hidden hover:shadow-2xl transition duration-500">
<Link href={`/vehicules/${vehicle.id}`}>
<div className="relative h-56 overflow-hidden">
<img
src={imageUrl || "/images/car1.jpg"}
alt={`${vehicle.brand} ${vehicle.model}`}
className="w-full h-full object-cover group-hover:scale-105 transition-transform duration-500"
/>
<span
className={`absolute top-4 left-4 px-3 py-1 rounded-full text-sm font-bold ${
vehicle.condition === "Neuf" ? "bg-green-500" : "bg-blue-500"
} text-white`}
>
{vehicle.condition}
</span>
</div>
</Link>
<div className="p-6">
<h3 className="text-xl font-bold">
{vehicle.brand} {vehicle.model}
</h3>
<p className="text-gray-600 mt-1">
{vehicle.year} • {vehicle.mileage.toLocaleString()} km
</p>
<p className="text-2xl font-bold text-red-600 mt-4">
{vehicle.price.toLocaleString()} €
</p>
<span className="inline-block mt-3 text-sm text-green-600 font-semibold">
{vehicle.availability}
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