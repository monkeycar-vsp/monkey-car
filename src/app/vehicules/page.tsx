"use client";

import { useState, useEffect, useMemo } from "react";
import VehicleCard from "@/components/VehicleCard";
import { supabase } from "@/lib/supabase";

export default function VehiculesPage() {
const [vehicles, setVehicles] = useState<any[]>([]);
const [filters, setFilters] = useState({
brand: "",
minPrice: "",
maxPrice: "",
fuel: "",
condition: "",
});

useEffect(() => {
const fetchVehicles = async () => {
const { data } = await supabase.from("Véhicules").select("*");
if (data) {
const mapped = data.map((v: any) => ({
id: v.identifiant || v.id,
brand: v.marque,
model: v.modèle,
year: v.année,
mileage: v.kilométrage,
fuel: v.carburant,
transmission: v.transmission,
price: v.prix,
condition: v.condition,
availability: v.disponibilité,
description: v.description,
images: v.images,
}));
setVehicles(mapped);
}
};
fetchVehicles();
}, []);

const filtered = useMemo(() => {
return vehicles.filter((v) => {
if (filters.brand && v.brand !== filters.brand) return false;
if (filters.minPrice && v.price < Number(filters.minPrice)) return false;
if (filters.maxPrice && v.price > Number(filters.maxPrice)) return false;
if (filters.fuel && v.fuel !== filters.fuel) return false;
if (filters.condition && v.condition !== filters.condition) return false;
return true;
});
}, [vehicles, filters]);

const brands = [...new Set(vehicles.map((v) => v.brand))];

return (
<div className="max-w-7xl mx-auto px-4 py-12">
<h1 className="text-4xl font-bold mb-8">Notre catalogue</h1>

{/* Filtres */}
<div className="bg-gray-50 p-6 rounded-xl mb-10 grid grid-cols-1 md:grid-cols-5 gap-4">
<select
className="border rounded-lg px-4 py-2"
value={filters.brand}
onChange={(e) => setFilters({ ...filters, brand: e.target.value })}
>
<option value="">Toutes les marques</option>
{brands.map((b) => (
<option key={b} value={b}>{b}</option>
))}
</select>
<input
type="number"
placeholder="Prix min"
className="border rounded-lg px-4 py-2"
value={filters.minPrice}
onChange={(e) => setFilters({ ...filters, minPrice: e.target.value })}
/>
<input
type="number"
placeholder="Prix max"
className="border rounded-lg px-4 py-2"
value={filters.maxPrice}
onChange={(e) => setFilters({ ...filters, maxPrice: e.target.value })}
/>
<select
className="border rounded-lg px-4 py-2"
value={filters.fuel}
onChange={(e) => setFilters({ ...filters, fuel: e.target.value })}
>
<option value="">Tous carburants</option>
<option value="Diesel">Diesel</option>
<option value="Électrique">Électrique</option>
<option value="Essence">Essence</option>
</select>
</div>

{/* Liste */}
<div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-8">
{filtered.map((v) => (
<VehicleCard key={v.id} vehicle={v} />
))}
</div>
</div>
);
}
