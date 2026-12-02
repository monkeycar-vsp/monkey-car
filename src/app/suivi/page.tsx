"use client";

import { useState } from "react";
import { supabase } from "@/lib/supabase";

export default function SuiviPage() {
 const [numero, setNumero] = useState("");
 const [order, setOrder] = useState<any>(null);
 const [error, setError] = useState("");

 const search = async () => {
 setError("");
 const { data, error } = await supabase
 .from("commandes")
 .select("*")
 .eq("suivi", numero)
 .single();

 if (error || !data) {
 setError("Numéro de suivi introuvable");
 setOrder(null);
 } else {
 setOrder(data);
 }
 };

 return (
 <div className="min-h-screen bg-gray-50 py-12">
 <div className="max-w-2xl mx-auto px-4">
 <h1 className="text-3xl font-bold mb-8">Suivi de commande</h1>
 
 <div className="bg-white p-6 rounded-lg shadow mb-6">
 <input
 type="text"
 placeholder="Entrez votre numéro de suivi"
 className="w-full p-3 border rounded mb-4"
 value={numero}
 onChange={(e) => setNumero(e.target.value)}
 />
 <button onClick={search} className="bg-red-600 text-white px-6 py-2 rounded">
 Suivre
 </button>
 {error && <p className="text-red-600 mt-2">{error}</p>}
 </div>

 {order && (
 <div className="bg-white p-6 rounded-lg shadow">
 <h2 className="text-xl font-bold mb-4">Commande #{order.suivi}</h2>
 <p><strong>Client :</strong> {order.nom}</p>
 <p><strong>Total :</strong> {order.total} €</p>
 <p><strong>Adresse :</strong> {order.adresse}</p>
 <p className="mt-4 text-green-600 font-semibold">Statut : En préparation</p>
 </div>
 )}
 </div>
 </div>
 );
}