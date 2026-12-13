
"use client";

import { useState, useEffect } from "react";
import { useParams } from "next/navigation";
import { supabase } from "@/lib/supabase";
import { vehicles as localVehicles } from "@/data/vehicles";
import AddToCartButton from "@/components/AddToCartButton";

const normalize = (value: any) =>
  String(value ?? "").trim().toLowerCase();

// Convertit tous les formats de photos en véritable tableau d'URLs.
const getImages = (value: any): string[] => {
  if (!value) return [];

  if (Array.isArray(value)) {
    return value.flatMap((item) => getImages(item));
  }

  if (typeof value === "object") {
    const url =
      value.url ||
      value.src ||
      value.publicUrl ||
      value.public_url;

    return url ? getImages(url) : [];
  }

  if (typeof value !== "string") return [];

  let cleaned = value.trim();

  if (!cleaned) return [];

  // Décode les chaînes JSON éventuellement encodées dans une URL.
  if (
    cleaned.startsWith("%5B") ||
    cleaned.startsWith("%5b") ||
    cleaned.startsWith("%22")
  ) {
    try {
      cleaned = decodeURIComponent(cleaned);
    } catch {
      // On conserve la valeur initiale si le décodage échoue.
    }
  }

  // Si la valeur est un tableau JSON, on le transforme en tableau.
  try {
    const parsed = JSON.parse(cleaned);

    if (parsed !== cleaned) {
      return getImages(parsed);
    }
  } catch {
    // Ce n'est pas du JSON : on continue avec une URL simple.
  }

  // Corrige les URL qui auraient perdu une barre après https:
  cleaned = cleaned.replace(/^https:\/(?!\/)/i, "https://");
  cleaned = cleaned.replace(/^http:\/(?!\/)/i, "http://");

  // Gère également les listes d'URL séparées par des virgules.
  if (cleaned.includes(",") && !cleaned.startsWith("http")) {
    return cleaned
      .split(",")
      .map((img) => img.trim())
      .filter(Boolean)
      .flatMap((img) => getImages(img));
  }

  return [cleaned];
};

const sameVehicle = (a: any, b: any) =>
  normalize(a.brand) === normalize(b.brand) &&
  normalize(a.model) === normalize(b.model) &&
  Number(a.year) === Number(b.year) &&
  Number(a.mileage) === Number(b.mileage) &&
  Number(a.price) === Number(b.price);

export default function VehiclePage() {
  const params = useParams();
  const id = Number(params.id);

  const [vehicle, setVehicle] = useState<any>(null);
  const [loading, setLoading] = useState(true);
  const [currentImage, setCurrentImage] = useState(0);
  const [lightboxOpen, setLightboxOpen] = useState(false);

  useEffect(() => {
    const fetchVehicle = async () => {
      try {
        const { data, error } = await supabase
          .from("Véhicules")
          .select("*");

        if (error) {
          console.error("Erreur Supabase :", error);
          throw error;
        }

        const mapped = (data || []).map((v: any) => ({
          id: v.identifiant || v.id,
          databaseId: v.id,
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

        const combined = [...mapped];

        localVehicles.forEach((local: any) => {
          const index = combined.findIndex((vehicle) =>
            sameVehicle(vehicle, local)
          );

          if (index !== -1) {
            const supabaseVehicle = combined[index];

            combined[index] = {
              ...supabaseVehicle,
              ...local,
              id: supabaseVehicle.id,
              databaseId: supabaseVehicle.databaseId,
              images:
                getImages(local.images).length > 0
                  ? getImages(local.images)
                  : getImages(supabaseVehicle.images),
            };
          } else {
            combined.push({
              ...local,
              images: getImages(local.images),
            });
          }
        });

        // Recherche d'abord avec l'identifiant utilisé dans les liens.
        let found = combined.find(
          (v) => Number(v.id) === id
        );

        // Si nécessaire, recherche aussi avec l'ID réel de Supabase.
        if (!found) {
          found = combined.find(
            (v) => Number(v.databaseId) === id
          );
        }

        setVehicle(found || null);
      } catch (error) {
        console.error("Erreur de chargement :", error);

        const local = localVehicles.find(
          (v: any) => Number(v.id) === id
        );

        setVehicle(
          local
            ? {
                ...local,
                images: getImages(local.images),
              }
            : null
        );
      } finally {
        setLoading(false);
      }
    };

    if (Number.isFinite(id)) {
      fetchVehicle();
    } else {
      setLoading(false);
    }
  }, [id]);

  useEffect(() => {
    setCurrentImage(0);
    setLightboxOpen(false);
  }, [vehicle]);

  const images: string[] = getImages(vehicle?.images);

  const previousImage = () => {
    setCurrentImage((current) =>
      current === 0 ? images.length - 1 : current - 1
    );
  };

  const nextImage = () => {
    setCurrentImage((current) =>
      current === images.length - 1 ? 0 : current + 1
    );
  };

  useEffect(() => {
    if (!lightboxOpen) return;

    const handleKeyDown = (event: KeyboardEvent) => {
      if (event.key === "Escape") {
        setLightboxOpen(false);
      }

      if (event.key === "ArrowLeft" && images.length > 1) {
        previousImage();
      }

      if (event.key === "ArrowRight" && images.length > 1) {
        nextImage();
      }
    };

    window.addEventListener("keydown", handleKeyDown);

    return () => {
      window.removeEventListener("keydown", handleKeyDown);
    };
  }, [lightboxOpen, images.length]);

  if (loading) {
    return (
      <div className="p-10 text-center">
        Chargement du véhicule...
      </div>
    );
  }

  if (!vehicle) {
    return (
      <div className="p-10 text-center">
        Véhicule non trouvé
      </div>
    );
  }

  const whatsappNumber = "33757750414";

  const whatsappMessage = `Bonjour, je suis intéressé(e) par votre ${vehicle.brand} ${vehicle.model} de ${vehicle.year}, affiché à ${Number(vehicle.price).toLocaleString("fr-FR")} €. Pouvez-vous me donner plus d'informations ?`;

  const whatsappLink = `https://wa.me/${whatsappNumber}?text=${encodeURIComponent(
    whatsappMessage
  )}`;

  return (
    <div className="max-w-6xl mx-auto px-4 py-10">
      <div className="grid md:grid-cols-2 gap-10">
        <div>
          {images.length > 0 ? (
            <>
              <button
                type="button"
                onClick={() => setLightboxOpen(true)}
                className="block w-full cursor-zoom-in"
                aria-label="Agrandir la photo"
              >
                <img
                  src={images[currentImage]}
                  alt={`${vehicle.brand} ${vehicle.model}`}
                  className="w-full h-96 object-cover rounded-lg"
                />
              </button>

              <p className="text-sm text-gray-500 mt-2">
                Photo {currentImage + 1} sur {images.length} — Cliquez sur la photo pour l'agrandir
              </p>

              <div className="flex flex-wrap gap-2 mt-4">
                {images.map((img: string, index: number) => (
                  <button
                    key={`${index}-${img}`}
                    type="button"
                    onClick={() => setCurrentImage(index)}
                    className={`rounded border-2 overflow-hidden ${
                      currentImage === index
                        ? "border-red-600"
                        : "border-gray-200"
                    }`}
                    aria-label={`Afficher la photo ${index + 1}`}
                  >
                    <img
                      src={img}
                      alt={`${vehicle.model} photo ${index + 1}`}
                      className="w-20 h-20 object-cover"
                    />
                  </button>
                ))}
              </div>
            </>
          ) : (
            <div className="w-full h-96 bg-gray-100 rounded-lg flex items-center justify-center">
              Aucune photo disponible
            </div>
          )}
        </div>

        <div>
          <h1 className="text-3xl font-bold">
            {vehicle.brand} {vehicle.model}
          </h1>

          <p className="text-3xl font-bold text-red-600 mt-4">
            {Number(vehicle.price).toLocaleString("fr-FR")} €
          </p>

          <div className="mt-6 space-y-2 text-gray-700">
            <p>
              <strong>Année :</strong> {vehicle.year}
            </p>

            <p>
              <strong>Kilométrage :</strong>{" "}
              {Number(vehicle.mileage).toLocaleString("fr-FR")} km
            </p>

            <p>
              <strong>Carburant :</strong> {vehicle.fuel}
            </p>

            <p>
              <strong>Transmission :</strong> {vehicle.transmission}
            </p>

            <p>
              <strong>État :</strong> {vehicle.condition}
            </p>

            <p>
              <strong>Disponibilité :</strong> {vehicle.availability}
            </p>
          </div>

          <p className="mt-6 text-gray-600">
            {vehicle.description}
          </p>

          <div className="mt-8 space-y-4">
            <AddToCartButton vehicle={vehicle} />

            <a
              href={whatsappLink}
              target="_blank"
              rel="noopener noreferrer"
              className="flex items-center justify-center gap-2 w-full bg-green-600 hover:bg-green-700 text-white font-semibold py-3 px-6 rounded-lg transition"
            >
              <span className="text-xl">☏</span>
              Contacter sur WhatsApp
            </a>
          </div>
        </div>
      </div>

      {lightboxOpen && images.length > 0 && (
        <div
          className="fixed inset-0 z-50 bg-black/95 flex items-center justify-center p-4"
          onClick={() => setLightboxOpen(false)}
        >
          <button
            type="button"
            onClick={() => setLightboxOpen(false)}
            className="absolute top-4 right-5 text-white text-4xl hover:text-red-400"
            aria-label="Fermer"
          >
            ×
          </button>

          <div
            className="relative w-full max-w-5xl flex flex-col items-center"
            onClick={(event) => event.stopPropagation()}
          >
            <img
              src={images[currentImage]}
              alt={`${vehicle.brand} ${vehicle.model} - photo ${currentImage + 1}`}
              className="max-h-[80vh] max-w-full object-contain rounded-lg"
            />

            <p className="text-white mt-4">
              Photo {currentImage + 1} sur {images.length}
            </p>

            {images.length > 1 && (
              <>
                <button
                  type="button"
                  onClick={previousImage}
                  className="absolute left-0 top-1/2 -translate-y-1/2 bg-white/20 hover:bg-white/40 text-white text-3xl rounded-full w-12 h-12"
                  aria-label="Photo précédente"
                >
                  ‹
                </button>

                <button
                  type="button"
                  onClick={nextImage}
                  className="absolute right-0 top-1/2 -translate-y-1/2 bg-white/20 hover:bg-white/40 text-white text-3xl rounded-full w-12 h-12"
                  aria-label="Photo suivante"
                >
                  ›
                </button>
              </>
            )}
          </div>
        </div>
      )}
    </div>
  );
}
