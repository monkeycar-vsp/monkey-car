"use client";

import { useState } from "react";

export default function LivraisonPage() {
const [city, setCity] = useState("");
const [price, setPrice] = useState<number | null>(null);

const calculate = () => {
const lower = city.toLowerCase().trim();

const europe = [
"allemagne", "autriche", "belgique", "bulgarie", "chypre", "croatie",
"danemark", "espagne", "estonie", "finlande", "grèce", "hongrie",
"irlande", "italie", "lettonie", "lituanie", "luxembourg", "malte",
"pays-bas", "pologne", "portugal", "république tchèque", "roumanie",
"slovaquie", "slovénie", "suède", "norvège", "suisse", "royaume-uni",
"uk", "angleterre", "écosse", "pays de galles"
];

const isEurope = europe.some(pays => lower.includes(pays));

if (isEurope) {
setPrice(200);
} else {
setPrice(150);
}
};

return (
<div className="min-h-screen bg-gray-50 py-12">
<div className="max-w-3xl mx-auto px-4">
<h1 className="text-3xl font-bold mb-6">Livraison en France et en Europe</h1>
<p className="mb-8 text-gray-700">
MONKEY CAR propose la livraison de vos voitures sans permis dans toute la France et de nombreux pays européens.
</p>

<div className="bg-white p-6 rounded-lg shadow">
<h2 className="text-xl font-bold mb-4">Calculer les frais de livraison</h2>
<input
type="text"
placeholder="Votre ville ou pays"
className="w-full p-3 border rounded mb-4"
value={city}
onChange={(e) => setCity(e.target.value)}
/>
<button onClick={calculate} className="bg-red-600 text-white px-6 py-2 rounded">
Calculer
</button>
{price !== null && (
<p className="mt-4 text-lg font-bold">Frais estimés : {price} €</p>
)}
</div>
</div>
</div>
);
}
