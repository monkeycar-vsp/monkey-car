 
"use client";

import { useState, useEffect, useMemo } from "react";
import VehicleCard from "@/components/VehicleCard";
import { supabase } from "@/lib/supabase";
import { vehicles as localVehicles } from "@/data/vehicles";

const normalize = (value: any) =>
  String(value ?? "").trim().toLowerCase();

// Convertit les photos en tableau, quel que soit leur format.
const getImages = (value: any): string[] => {
  if (!value) return [];

  if (Array.isArray(value)) {
    return value.flatMap((item) => {
      if (typeof item === "string") return [item];

      if (item && typeof item === "object") {
        const url = item.url || item.src || item.publicUrl;
        return url ? [url] : [];
      }

      return [];
    });
  }

  if (typeof value === "object") {
    const url = value.url || value.src || value.publicUrl;
    return url ? [url] : [];
  }

  if (typeof value === "string") {
    const trimmed = value.trim();

    if (!trimmed) return [];

    try {
      const parsed = JSON.parse(trimmed);
      if (parsed !== value) return getImages(parsed);
    } catch {
      // Le contenu n'est pas du JSON : on le traite comme une URL.
    }

    return trimmed.includes(",")
      ? trimmed.split(",").map((url) => url.trim()).filter(Boolean)
      : [trimmed];
  }

  return [];
};

const sameVehicle = (a: any, b: any) =>
  normalize(a.brand) === normalize(b.brand) &&
  normalize(a.model) === normalize(b.model) &&
  Number(a.year) === Number(b.year) &&
  Number(a.mileage) === Number(b.mileage) &&
  Number(a.price) === Number(b.price);

// Reconnaît les deux fiches du camion électrique 4 roues.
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

// Fusionne deux fiches et rassemble toutes leurs photos sans répétition.
const mergeVehicles = (existing: any, incoming: any) => {
  const images = [
    ...getImages(incoming.images),
    ...getImages(existing.images),
  ];

  const uniqueImages = [...new Set(images)];

  return {
    ...existing,
    ...incoming,
    id: existing.id ?? incoming.id,
    images: uniqueImages,
  };
};

export default function VehiculesPage() {
  const [vehicles, setVehicles] = useState<any[]>([]);
  const [loading, setLoading] = useState(true);

  const [filters, setFilters] = useState({
    brand: "",
    minPrice: "",
    maxPrice: "",
    fuel: "",
    condition: "",
  });

  useEffect(() => {
    const fetchVehicles = async () => {
      try {
        const { data, error } = await supabase
          .from("Véhicules")
          .select("*");

        if (error) {
          console.error("Erreur Supabase :", error);
          setVehicles(localVehicles);
          return;
        }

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
          category: v.category || "Citadine",
        }));

        // Première étape : supprimer les doublons venant de Supabase.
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
            combined.push({
              ...vehicle,
              images: getImages(vehicle.images),
            });
          }
        });

        // Deuxième étape : fusionner les véhicules locaux avec Supabase.
        localVehicles.forEach((local) => {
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

        setVehicles(combined);
      } catch (error) {
        console.error("Erreur de chargement :", error);
        setVehicles(localVehicles);
      } finally {
        setLoading(false);
      }
    };

    fetchVehicles();
  }, []);

  const filteredVehicles = useMemo(() => {
    return vehicles.filter((vehicle) => {
      const matchesBrand =
        !filters.brand || vehicle.brand === filters.brand;

      const price = Number(vehicle.price) || 0;

      const matchesMinPrice =
        !filters.minPrice || price >= Number(filters.minPrice);

      const matchesMaxPrice =
        !filters.maxPrice || price <= Number(filters.maxPrice);

      const matchesFuel =
        !filters.fuel || vehicle.fuel === filters.fuel;

      const matchesCondition =
        !filters.condition ||
        vehicle.condition === filters.condition;

      return (
        matchesBrand &&
        matchesMinPrice &&
        matchesMaxPrice &&
        matchesFuel &&
        matchesCondition
      );
    });
  }, [vehicles, filters]);

  const brands = useMemo(() => {
    return [...new Set(vehicles.map((v) => v.brand).filter(Boolean))];
  }, [vehicles]);

  const handleFilterChange = (name: string, value: string) => {
    setFilters((previous) => ({
      ...previous,
      [name]: value,
    }));
  };

  if (loading) {
    return (
      <div className="p-10 text-center">
        Chargement des véhicules...
      </div>
    );
  }

  return (
    <div className="max-w-7xl mx-auto px-4 py-10">
      <h1 className="text-3xl font-bold text-center mb-8">
        Nos véhicules
      </h1>

      <div className="bg-white shadow-md rounded-xl p-6 mb-8">
        <h2 className="text-xl font-bold mb-4">
          Filtrer les véhicules
        </h2>

        <div className="grid grid-cols-1 md:grid-cols-5 gap-4">
          <select
            value={filters.brand}
            onChange={(e) =>
              handleFilterChange("brand", e.target.value)
            }
            className="border rounded-lg p-3 w-full"
          >
            <option value="">Toutes les marques</option>
            {brands.map((brand) => (
              <option key={brand} value={brand}>
                {brand}
              </option>
            ))}
          </select>

          <input
            type="number"
            placeholder="Prix min (€)"
            value={filters.minPrice}
            onChange={(e) =>
              handleFilterChange("minPrice", e.target.value)
            }
            className="border rounded-lg p-3 w-full"
          />

          <input
            type="number"
            placeholder="Prix max (€)"
            value={filters.maxPrice}
            onChange={(e) =>
              handleFilterChange("maxPrice", e.target.value)
            }
            className="border rounded-lg p-3 w-full"
          />

          <select
            value={filters.fuel}
            onChange={(e) =>
              handleFilterChange("fuel", e.target.value)
            }
            className="border rounded-lg p-3 w-full"
          >
            <option value="">Tous les carburants</option>
            <option value="Diesel">Diesel</option>
            <option value="Essence">Essence</option>
            <option value="Électrique">Électrique</option>
          </select>

          <select
            value={filters.condition}
            onChange={(e) =>
              handleFilterChange("condition", e.target.value)
            }
            className="border rounded-lg p-3 w-full"
          >
            <option value="">Tous les états</option>
            <option value="Occasion">Occasion</option>
            <option value="Neuf">Neuf</option>
          </select>
        </div>
      </div>

      <p className="text-gray-600 mb-6">
        {filteredVehicles.length} véhicule(s) trouvé(s)
      </p>

      {filteredVehicles.length > 0 ? (
        <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-3 gap-8">
          {filteredVehicles.map((vehicle, index) => (
            <VehicleCard
              key={`${vehicle.id}-${vehicle.price}-${index}`}
              vehicle={vehicle}
            />
          ))}
        </div>
      ) : (
        <div className="text-center py-12">
          <p className="text-gray-500 text-lg">
            Aucun véhicule ne correspond à votre recherche.
          </p>
        </div>
      )}
    </div>
  );
}
