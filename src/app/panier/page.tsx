"use client";

import { useEffect, useState } from "react";
import Link from "next/link";

export default function PanierPage() {
const [cart, setCart] = useState<any[]>([]);

useEffect(() => {
const saved = localStorage.getItem("cart");
if (saved) setCart(JSON.parse(saved));
}, []);

const removeItem = (id: number) => {
const newCart = cart.filter((item) => item.id !== id);
setCart(newCart);
localStorage.setItem("cart", JSON.stringify(newCart));
};

const total = cart.reduce((sum, item) => sum + item.price * item.quantity, 0);

return (
<div className="min-h-screen bg-gray-50 py-12">
<div className="max-w-4xl mx-auto px-4">
<h1 className="text-3xl font-bold mb-8">Votre panier</h1>

{cart.length === 0 ? (
<div className="text-center">
<p className="text-gray-600 mb-6">Votre panier est vide</p>
<Link href="/vehicules" className="bg-red-600 text-white px-6 py-3 rounded-lg">
Découvrir nos véhicules
</Link>
</div>
) : (
<>
{cart.map((item) => (
<div key={item.id} className="bg-white p-4 rounded-lg shadow mb-4 flex items-center">
<img src={item.images} alt={item.model} className="w-32 h-24 object-cover rounded" />
<div className="ml-4 flex-1">
<h3 className="font-bold">{item.brand} {item.model}</h3>
<p>{item.price.toLocaleString()} €</p>
</div>
<button onClick={() => removeItem(item.id)} className="text-red-600">
Supprimer
</button>
</div>
))}
<div className="mt-6 text-right">
<p className="text-2xl font-bold">Total : {total.toLocaleString()} €</p>
<Link href="/commande" className="mt-4 bg-red-600 text-white px-8 py-3 rounded-lg inline-block">
Commander
</Link>
</div>
</>
)}
</div>
</div>
);
}
