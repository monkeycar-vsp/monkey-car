"use client";

import { useEffect, useState } from "react";
import { useRouter } from "next/navigation";
import { supabase } from "@/lib/supabase";
import { loadStripe } from "@stripe/stripe-js";

const stripePromise = loadStripe(process.env.NEXT_PUBLIC_STRIPE_PUBLISHABLE_KEY!);

export default function CommandePage() {
 const [cart, setCart] = useState<any[]>([]);
 const [form, setForm] = useState({ name: "", email: "", phone: "", address: "" });
 const [loading, setLoading] = useState(false);
 const router = useRouter();

 useEffect(() => {
 const saved = localStorage.getItem("cart");
 if (saved) setCart(JSON.parse(saved));
 }, []);

 const total = cart.reduce((sum, item) => sum + (item.price || item.prix || 0) * (item.quantity || 1), 0);

 const handleSubmit = async (e: any) => {
 e.preventDefault();
 setLoading(true);

 try {
 // Enregistre la commande dans Supabase d'abord
 const suivi = "MC-" + Date.now().toString().slice(-6);
 
 const { error: dbError } = await supabase.from("commandes").insert({
 nom: form.name,
 email: form.email,
 telephone: form.phone,
 adresse: form.address,
 total: total,
 vehicules: JSON.stringify(cart),
 suivi: suivi,
 });

 if (dbError) {
 alert("Erreur base de données : " + dbError.message);
 setLoading(false);
 return;
 }

 // Crée la session Stripe
 const res = await fetch("/api/checkout", {
 method: "POST",
 headers: { "Content-Type": "application/json" },
 body: JSON.stringify({ items: cart }),
 });

 const data = await res.json();

 if (data.url) {
 localStorage.removeItem("cart");
 window.location.href = data.url;
 } else {
 alert("Erreur paiement : " + (data.error || "Inconnue"));
 }
 } catch (err) {
 alert("Erreur : " + err);
 }

 setLoading(false);
 };

 return (
 <div className="min-h-screen bg-gray-50 py-12">
 <div className="max-w-2xl mx-auto px-4">
 <h1 className="text-3xl font-bold mb-8">Finaliser la commande</h1>
 <form onSubmit={handleSubmit} className="space-y-4">
 <input required placeholder="Nom complet" className="w-full p-3 border rounded" value={form.name} onChange={(e) => setForm({ ...form, name: e.target.value })} />
 <input required type="email" placeholder="Email" className="w-full p-3 border rounded" value={form.email} onChange={(e) => setForm({ ...form, email: e.target.value })} />
 <input required placeholder="Téléphone" className="w-full p-3 border rounded" value={form.phone} onChange={(e) => setForm({ ...form, phone: e.target.value })} />
 <textarea required placeholder="Adresse de livraison" className="w-full p-3 border rounded" value={form.address} onChange={(e) => setForm({ ...form, address: e.target.value })} />
 <div className="text-xl font-bold">Total : {total.toLocaleString()} €</div>
 <button type="submit" disabled={loading} className="w-full bg-red-600 text-white py-3 rounded-lg disabled:opacity-50">
 {loading ? "Chargement..." : "Payer maintenant"}
 </button>
 </form>
 </div>
 </div>
 );
}