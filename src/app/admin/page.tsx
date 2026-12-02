"use client";

import { useEffect, useState } from "react";
import { supabase } from "@/lib/supabase";

export default function AdminPage() {
const [orders, setOrders] = useState<any[]>([]);

useEffect(() => {
const fetchOrders = async () => {
const { data } = await supabase.from("commandes").select("*").order("created_at", { ascending: false });
if (data) setOrders(data);
};
fetchOrders();
}, []);

return (
<div className="min-h-screen bg-gray-50 py-12">
<div className="max-w-6xl mx-auto px-4">
<h1 className="text-3xl font-bold mb-8">Administration - Commandes</h1>
{orders.length === 0 ? (
<p>Aucune commande pour le moment.</p>
) : (
<div className="space-y-4">
{orders.map((order) => (
<div key={order.id} className="bg-white p-6 rounded-lg shadow">
<div className="flex justify-between">
<div>
<p className="font-bold">{order.nom}</p>
<p className="text-gray-600">{order.email} • {order.telephone}</p>
<p className="text-sm text-gray-500">{order.adresse}</p>
</div>
<div className="text-right">
<p className="text-2xl font-bold text-red-600">{order.total} €</p>
<p className="text-sm text-gray-500">{new Date(order.created_at).toLocaleString()}</p>
</div>
</div>
</div>
))}
</div>
)}
</div>
</div>
);
}
