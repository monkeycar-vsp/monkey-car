
"use client";

import { useState, useEffect, useMemo } from "react";
import VehicleCard from "@/components/VehicleCard";
import { supabase } from "@/lib/supabase";
import { vehicles as localVehicles } from "@/data/vehicles";

const normalize = (value: any) =>
  String(value ?? "").trim().toLowerCase();

const getImages = (value: any): string[] => {
  if (!value) return [];

  if (Array.isArray(value)) {
    return value.flatMap((item) => getImages(item));
  }

  if (typeof value === "object") {
    return getImages(
      value.url || value.src || value.publicUrl || value.public_url
    );
  }

  if (typeof value !== "string") return [];

  let cleaned = value.trim();
  if (!cleaned) return [];

  try {
    if (cleaned.startsWith("%5B") || cleaned.startsWith("%5b")) {
      cleaned = decodeURIComponent(cleaned);
    }
  } catch {}

  try {
    const parsed = JSON.parse(cleaned);
    if (parsed !== cleaned) return getImages(parsed);
  } catch {}

  cleaned = cleaned.replace(/^https:\/(?!\/)/i, "https://");
  cleaned = cleaned.replace(/^http:\/(?!\/)/i, "http://");

  if (cleaned.includes(",") && !cleaned.startsWith("http")) {
    return cleaned.split(",").flatMap((item) => getImages(item));
  }

  return [cleaned];
};

const sameVehicle = (a: any, b: any) =>
  normalize(a.brand) === normalize(b.brand) &&
  normalize(a.model) === normalize(b.model) &&
  Number(a.year) === Number(b.year) &&
  Number(a.mileage) === Number(b.mileage) &&
  Number(a.price) === Number(b.price);

const isSameTruck = (a: any, b: any) => {
  const modelA = normalize(a.model);
  const modelB = normalize(b.model);

  return (
    modelA.includes("camion électrique") &&
    modelA.includes("4 roues") &&
    modelB.includes("camion électrique") &&
    modelB.includes("4 roues")
  );
};

const mergeVehicles = (existing: any, incoming: any) => ({
  ...existing,
  ...incoming,
  id: existing.id ?? incoming.id,
  images: [
    ...new Set([
      ...getImages(incoming.images),
      ...getImages(existing.images),
    ]),
  ],
});

const emptyFilters = {
  search: "",
  brand: "",
  fuel: "",
  transmission: "",
  condition: "",
  minPrice: "",
  maxPrice: "",
  minYear: "",
  maxYear: "",
  minMileage: "",
  maxMileage: "",
};

export default function VehiculesPage() {
  const [vehicles, setVehicles] = useState<any[]>([]);
  const [loading, setLoading] = useState(true);
  const [filters, setFilters] = useState(emptyFilters);
  const [sort, setSort] = useState("default");
  const [mobileFiltersOpen, setMobileFiltersOpen] = useState(false);

  useEffect(() => {
    let active = true;

    const fetchVehicles = async () => {
      try {
        const { data, error } = await supabase
          .from("Véhicules")
          .select("*");

        if (error) throw error;

        const mapped = (data || []).map((v: any) => ({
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
          images: getImages(v.images),
          category: v.categorie || v.category || "Citadine",
        }));

        const combined: any[] = [];

        mapped.forEach((vehicle) => {
          const index = combined.findIndex(
            (existing) =>
              sameVehicle(existing, vehicle) ||
              isSameTruck(existing, vehicle)
          );

          if (index !== -1) {
            combined[index] = mergeVehicles(
              combined[index],
              vehicle
            );
          } else {
            combined.push(vehicle);
          }
        });

        localVehicles.forEach((local: any) => {
          const index = combined.findIndex(
            (vehicle) =>
              sameVehicle(vehicle, local) ||
              isSameTruck(vehicle, local)
          );

          if (index !== -1) {
            combined[index] = mergeVehicles(
              combined[index],
              local
            );
          } else {
            combined.push({
              ...local,
              images: getImages(local.images),
            });
          }
        });

        if (active) setVehicles(combined);
      } catch (error) {
        console.error("Erreur de chargement :", error);

        if (active) {
          setVehicles(
            localVehicles.map((v: any) => ({
              ...v,
              images: getImages(v.images),
            }))
          );
        }
      } finally {
        if (active) setLoading(false);
      }
    };

    fetchVehicles();

    return () => {
      active = false;
    };
  }, []);

  const brands = useMemo(
    () => [...new Set(vehicles.map((v) => v.brand).filter(Boolean))].sort(),
    [vehicles]
  );

  const fuels = useMemo(
    () => [...new Set(vehicles.map((v) => v.fuel).filter(Boolean))].sort(),
    [vehicles]
  );

  const transmissions = useMemo(
    () => [...new Set(vehicles.map((v) => v.transmission).filter(Boolean))].sort(),
    [vehicles]
  );

  const filteredVehicles = useMemo(() => {
    let result = vehicles.filter((vehicle) => {
      const search = normalize(filters.search);

      const matchesSearch =
        !search ||
        normalize(vehicle.brand).includes(search) ||
        normalize(vehicle.model).includes(search);

      const price = Number(vehicle.price) || 0;
      const year = Number(vehicle.year) || 0;
      const mileage = Number(vehicle.mileage) || 0;

      return (
        matchesSearch &&
        (!filters.brand || normalize(vehicle.brand) === normalize(filters.brand)) &&
        (!filters.fuel || normalize(vehicle.fuel) === normalize(filters.fuel)) &&
        (!filters.transmission || normalize(vehicle.transmission) === normalize(filters.transmission)) &&
        (!filters.condition || normalize(vehicle.condition) === normalize(filters.condition)) &&
        (!filters.minPrice || price >= Number(filters.minPrice)) &&
        (!filters.maxPrice || price <= Number(filters.maxPrice)) &&
        (!filters.minYear || year >= Number(filters.minYear)) &&
        (!filters.maxYear || year <= Number(filters.maxYear)) &&
        (!filters.minMileage || mileage >= Number(filters.minMileage)) &&
        (!filters.maxMileage || mileage <= Number(filters.maxMileage))
      );
    });

    if (sort === "price-asc") {
      result.sort((a, b) => Number(a.price) - Number(b.price));
    } else if (sort === "price-desc") {
      result.sort((a, b) => Number(b.price) - Number(a.price));
    } else if (sort === "year-desc") {
      result.sort((a, b) => Number(b.year) - Number(a.year));
    } else if (sort === "mileage-asc") {
      result.sort((a, b) => Number(a.mileage) - Number(b.mileage));
    }

    return result;
  }, [vehicles, filters, sort]);

  const handleFilterChange = (name: string, value: string) => {
    setFilters((previous) => ({
      ...previous,
      [name]: value,
    }));
  };

  const resetFilters = () => {
    setFilters(emptyFilters);
    setSort("default");
  };

  const FilterFields = () => (
    <div className="space-y-4">
      <div>
        <label className="block text-sm font-bold mb-2">Recherche</label>
        <input
          type="search"
          value={filters.search}
          onChange={(e) => handleFilterChange("search", e.target.value)}
          placeholder="Marque, modèle..."
          className="w-full border border-gray-300 rounded-xl px-3 py-3 outline-none focus:border-red-600"
        />
      </div>

      <div>
        <label className="block text-sm font-bold mb-2">Marque</label>
        <select
          value={filters.brand}
          onChange={(e) => handleFilterChange("brand", e.target.value)}
          className="w-full border border-gray-300 rounded-xl px-3 py-3 bg-white"
        >
          <option value="">Toutes les marques</option>
          {brands.map((brand) => (
            <option key={brand} value={brand}>{brand}</option>
          ))}
        </select>
      </div>

      <div>
        <label className="block text-sm font-bold mb-2">Carburant</label>
        <select
          value={filters.fuel}
          onChange={(e) => handleFilterChange("fuel", e.target.value)}
          className="w-full border border-gray-300 rounded-xl px-3 py-3 bg-white"
        >
          <option value="">Tous les carburants</option>
          {fuels.map((fuel) => (
            <option key={fuel} value={fuel}>{fuel}</option>
          ))}
        </select>
      </div>

      <div>
        <label className="block text-sm font-bold mb-2">Transmission</label>
        <select
          value={filters.transmission}
          onChange={(e) => handleFilterChange("transmission", e.target.value)}
          className="w-full border border-gray-300 rounded-xl px-3 py-3 bg-white"
        >
          <option value="">Toutes les transmissions</option>
          {transmissions.map((item) => (
            <option key={item} value={item}>{item}</option>
          ))}
        </select>
      </div>

      <div>
        <label className="block text-sm font-bold mb-2">État</label>
        <select
          value={filters.condition}
          onChange={(e) => handleFilterChange("condition", e.target.value)}
          className="w-full border border-gray-300 rounded-xl px-3 py-3 bg-white"
        >
          <option value="">Tous les états</option>
          <option value="Occasion">Occasion</option>
          <option value="Neuf">Neuf</option>
        </select>
      </div>

      <div>
        <label className="block text-sm font-bold mb-2">Année</label>
        <div className="grid grid-cols-2 gap-2">
          <input
            type="number"
            placeholder="Min"
            value={filters.minYear}
            onChange={(e) => handleFilterChange("minYear", e.target.value)}
            className="w-full min-w-0 border rounded-xl px-3 py-3"
          />
          <input
            type="number"
            placeholder="Max"
            value={filters.maxYear}
            onChange={(e) => handleFilterChange("maxYear", e.target.value)}
            className="w-full min-w-0 border rounded-xl px-3 py-3"
          />
        </div>
      </div>

      <div>
        <label className="block text-sm font-bold mb-2">Kilométrage</label>
        <div className="grid grid-cols-2 gap-2">
          <input
            type="number"
            placeholder="Min"
            value={filters.minMileage}
            onChange={(e) => handleFilterChange("minMileage", e.target.value)}
            className="w-full min-w-0 border rounded-xl px-3 py-3"
          />
          <input
            type="number"
            placeholder="Max"
            value={filters.maxMileage}
            onChange={(e) => handleFilterChange("maxMileage", e.target.value)}
            className="w-full min-w-0 border rounded-xl px-3 py-3"
          />
        </div>
      </div>

      <div>
        <label className="block text-sm font-bold mb-2">Prix (€)</label>
        <div className="grid grid-cols-2 gap-2">
          <input
            type="number"
            placeholder="Min (€)"
            value={filters.minPrice}
            onChange={(e) => handleFilterChange("minPrice", e.target.value)}
            className="w-full min-w-0 border rounded-xl px-3 py-3"
          />
          <input
            type="number"
            placeholder="Max (€)"
            value={filters.maxPrice}
            onChange={(e) => handleFilterChange("maxPrice", e.target.value)}
            className="w-full min-w-0 border rounded-xl px-3 py-3"
          />
        </div>
      </div>

      <button
        type="button"
        onClick={resetFilters}
        className="w-full border-2 border-red-600 text-red-600 font-bold rounded-xl py-3 hover:bg-red-50 transition"
      >
        ↻ Réinitialiser
      </button>
    </div>
  );

  if (loading) {
    return (
      <div className="min-h-screen flex items-center justify-center">
        <p className="font-bold text-gray-600">
          Chargement des véhicules...
        </p>
      </div>
    );
  }

  return (
    <main className="min-h-screen bg-gray-50 text-gray-950">

      {/* BANNIÈRE */}
      <section className="relative overflow-hidden bg-gradient-to-r from-black via-gray-900 to-red-950 text-white">
        <div className="max-w-[1500px] mx-auto px-5 py-12 sm:py-16">
          <div className="max-w-xl">
            <p className="text-red-500 font-black tracking-[0.25em] mb-3">
              MONKEY CAR
            </p>
            <h1 className="text-4xl sm:text-5xl font-black leading-tight">
              Nos véhicules
              <br />
              <span className="text-red-500">sans permis</span>
            </h1>
            <p className="mt-4 text-gray-300">
              Aixam, Ligier, Chatenet, Microcar et plus encore.
            </p>
            <p className="mt-5 text-sm font-bold text-gray-400">
              Découvrez notre sélection de véhicules.
            </p>
          </div>
          <div className="absolute right-[-50px] top-[-80px] w-72 h-72 rounded-full bg-red-600/20 blur-3xl pointer-events-none" />
        </div>
      </section>

      {/* CATALOGUE */}
      <section className="max-w-[1500px] mx-auto px-4 sm:px-6 py-8">

        <div className="flex items-center justify-between gap-4 mb-6 lg:hidden">
          <p className="font-black text-lg">
            {filteredVehicles.length} véhicule(s)
          </p>

          <button
            type="button"
            onClick={() => setMobileFiltersOpen(!mobileFiltersOpen)}
            className="bg-red-600 text-white px-5 py-3 rounded-xl font-bold"
          >
            ☰ {mobileFiltersOpen ? "Fermer les filtres" : "Filtrer"}
          </button>
        </div>

        <div className="grid grid-cols-1 lg:grid-cols-[290px_minmax(0,1fr)] gap-6 lg:gap-8">

          {/* FILTRES ORDINATEUR */}
          <aside className="hidden lg:block">
            <div className="bg-white border border-gray-200 rounded-2xl shadow-sm p-5 sticky top-6">
              <h2 className="text-xl font-black mb-5">
                <span className="text-red-600">▼</span> Filtrer les véhicules
              </h2>
              <FilterFields />
              <button
                type="button"
                onClick={resetFilters}
                className="mt-3 w-full bg-red-600 text-white font-bold rounded-xl py-3 hover:bg-red-700 transition"
              >
                Appliquer les filtres
              </button>
            </div>
          </aside>

          {/* CONTENU MOBILE FILTRES */}
          {mobileFiltersOpen && (
            <div className="lg:hidden bg-white border rounded-2xl p-5 shadow-sm">
              <h2 className="font-black text-xl mb-5">
                Filtrer les véhicules
              </h2>
              <FilterFields />
              <button
                type="button"
                onClick={() => setMobileFiltersOpen(false)}
                className="mt-4 w-full bg-red-600 text-white font-bold rounded-xl py-3"
              >
                Voir {filteredVehicles.length} résultat(s)
              </button>
            </div>
          )}

          {/* RÉSULTATS */}
          <div className="min-w-0">

            <div className="flex flex-col sm:flex-row sm:items-center sm:justify-between gap-4 mb-6">
              <div>
                <h2 className="text-2xl font-black">
                  <span className="text-red-600">{filteredVehicles.length}</span>
                  {" "}véhicule(s) trouvé(s)
                </h2>
                <p className="text-gray-500 text-sm mt-1">
                  Trouvez le véhicule qui vous correspond.
                </p>
              </div>

              <div className="flex items-center gap-3">
                <label htmlFor="sort" className="text-sm font-semibold whitespace-nowrap">
                  Trier par :
                </label>
                <select
                  id="sort"
                  value={sort}
                  onChange={(e) => setSort(e.target.value)}
                  className="flex-1 sm:flex-none border border-gray-300 bg-white rounded-xl px-3 py-3 text-sm font-semibold"
                >
                  <option value="default">Ordre par défaut</option>
                  <option value="price-asc">Prix croissant</option>
                  <option value="price-desc">Prix décroissant</option>
                  <option value="year-desc">Année récente</option>
                  <option value="mileage-asc">Kilométrage croissant</option>
                </select>
              </div>
            </div>

            {filteredVehicles.length > 0 ? (
              <div className="grid grid-cols-1 sm:grid-cols-2 xl:grid-cols-3 gap-5">
                {filteredVehicles.map((vehicle, index) => (
                  <VehicleCard
                    key={`${vehicle.id}-${vehicle.price}-${index}`}
                    vehicle={vehicle}
                  />
                ))}
              </div>
            ) : (
              <div className="bg-white border rounded-2xl text-center py-16 px-5">
                <p className="text-2xl mb-3">🔎</p>
                <h3 className="text-xl font-black">
                  Aucun véhicule trouvé
                </h3>
                <p className="text-gray-500 mt-2">
                  Modifiez vos critères ou réinitialisez les filtres.
                </p>
                <button
                  type="button"
                  onClick={resetFilters}
                  className="mt-5 bg-red-600 text-white px-6 py-3 rounded-xl font-bold"
                >
                  Réinitialiser les filtres
                </button>
              </div>
            )}
          </div>
        </div>
      </section>
    </main>
  );
}
