
"use client";

import { useState, useEffect } from "react";
import { useParams } from "next/navigation";
import Link from "next/link";
import { supabase } from "@/lib/supabase";
import { vehicles as localVehicles } from "@/data/vehicles";
import AddToCartButton from "@/components/AddToCartButton";

const normalize = (value: any) =>
  String(value ?? "").trim().toLowerCase();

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

  if (
    cleaned.startsWith("%5B") ||
    cleaned.startsWith("%5b") ||
    cleaned.startsWith("%22")
  ) {
    try {
      cleaned = decodeURIComponent(cleaned);
    } catch {}
  }

  try {
    const parsed = JSON.parse(cleaned);
    if (parsed !== cleaned) return getImages(parsed);
  } catch {}

  cleaned = cleaned.replace(/^https:\/(?!\/)/i, "https://");
  cleaned = cleaned.replace(/^http:\/(?!\/)/i, "http://");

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

const formatPrice = (value: any) =>
  Number(value || 0).toLocaleString("fr-FR") + " €";

const getList = (value: any): string[] => {
  if (!value) return [];

  if (Array.isArray(value)) {
    return value.map((item) => String(item).trim()).filter(Boolean);
  }

  if (typeof value === "string") {
    try {
      const parsed = JSON.parse(value);
      if (Array.isArray(parsed)) return getList(parsed);
    } catch {}

    return value.split(/\n|,/).map((item) => item.trim()).filter(Boolean);
  }

  return [];
};

export default function VehiclePage() {
  const params = useParams();
  const id = Number(params.id);

  const [vehicle, setVehicle] = useState<any>(null);
  const [allVehicles, setAllVehicles] = useState<any[]>([]);
  const [loading, setLoading] = useState(true);

  const [currentImage, setCurrentImage] = useState(0);
  const [lightboxOpen, setLightboxOpen] = useState(false);
  const [activeTab, setActiveTab] = useState("description");

  // CHARGEMENT DES VÉHICULES
  useEffect(() => {
    let active = true;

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
          puissance: v.puissance,
          moteur: v.moteur,
          equipements: v.equipements || v.equipment,
          entretien: v.entretien,
        }));

        const combined = [...mapped];

        localVehicles.forEach((local: any) => {
          const index = combined.findIndex((item) =>
            sameVehicle(item, local)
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

        if (!active) return;

        setAllVehicles(combined);

        let found = combined.find(
          (v) => Number(v.id) === id
        );

        if (!found) {
          found = combined.find(
            (v) => Number(v.databaseId) === id
          );
        }

        setVehicle(found || null);
      } catch (error) {
        console.error("Erreur de chargement :", error);

        if (!active) return;

        const local = localVehicles.find(
          (v: any) => Number(v.id) === id
        );

        const fallback = local
          ? {
              ...local,
              images: getImages(local.images),
            }
          : null;

        setVehicle(fallback);
        setAllVehicles(
          localVehicles.map((v: any) => ({
            ...v,
            images: getImages(v.images),
          }))
        );
      } finally {
        if (active) setLoading(false);
      }
    };

    if (Number.isFinite(id)) {
      fetchVehicle();
    } else {
      setLoading(false);
    }

    return () => {
      active = false;
    };
  }, [id]);

  useEffect(() => {
    setCurrentImage(0);
    setLightboxOpen(false);
    setActiveTab("description");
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

  // NAVIGATION DANS LA GALERIE
  useEffect(() => {
    if (!lightboxOpen) return;

    const handleKeyDown = (event: KeyboardEvent) => {
      if (event.key === "Escape") setLightboxOpen(false);
      if (event.key === "ArrowLeft") previousImage();
      if (event.key === "ArrowRight") nextImage();
    };

    window.addEventListener("keydown", handleKeyDown);

    return () => {
      window.removeEventListener("keydown", handleKeyDown);
    };
  }, [lightboxOpen, images.length]);

  if (loading) {
    return (
      <div className="min-h-screen flex items-center justify-center bg-white">
        <p className="font-bold text-gray-600">
          Chargement du véhicule...
        </p>
      </div>
    );
  }

  if (!vehicle) {
    return (
      <div className="min-h-screen flex flex-col items-center justify-center gap-4">
        <h1 className="text-2xl font-bold">Véhicule non trouvé</h1>
        <Link href="/vehicules" className="text-red-600 font-bold">
          Retour aux véhicules
        </Link>
      </div>
    );
  }

  const whatsappNumber = "33757750414";

  const whatsappMessage =
    `Bonjour, je suis intéressé(e) par votre ${vehicle.brand} ${vehicle.model} de ${vehicle.year}, affiché à ${formatPrice(vehicle.price)}. Pouvez-vous me donner plus d'informations ?`;

  const whatsappLink =
    `https://wa.me/${whatsappNumber}?text=${encodeURIComponent(whatsappMessage)}`;

  const available =
    normalize(vehicle.availability).includes("disponible");

  const equipment = getList(
    vehicle.equipements || vehicle.equipment
  );

  const maintenance = getList(vehicle.entretien);

  const similarVehicles = allVehicles
    .filter((v) => !sameVehicle(v, vehicle))
    .filter((v) => {
      return (
        normalize(v.category) === normalize(vehicle.category) ||
        normalize(v.brand) !== normalize(vehicle.brand)
      );
    })
    .slice(0, 4);

  return (
    <main className="min-h-screen bg-white text-gray-950">

      {/* FIL D'ARIANE */}
      <div className="max-w-[1450px] mx-auto px-4 sm:px-6 pt-6 pb-4">
        <nav className="flex flex-wrap items-center gap-2 text-sm text-gray-500">
          <Link href="/" className="hover:text-red-600">Accueil</Link>
          <span>/</span>
          <Link href="/vehicules" className="hover:text-red-600">
            Véhicules
          </Link>
          <span>/</span>
          <span className="font-semibold text-gray-900">
            {vehicle.brand} {vehicle.model}
          </span>
        </nav>
      </div>

      {/* FICHE PRINCIPALE */}
      <section className="max-w-[1450px] mx-auto px-4 sm:px-6 pb-12">
        <div className="grid grid-cols-1 lg:grid-cols-2 gap-8 lg:gap-12">

          {/* GALERIE PHOTOS */}
          <div className="min-w-0">

            <div className="relative bg-gray-100 rounded-2xl overflow-hidden group">
              {images.length > 0 ? (
                <>
                  <button
                    type="button"
                    onClick={() => setLightboxOpen(true)}
                    className="block w-full"
                    aria-label="Agrandir la photo"
                  >
                    <img
                      src={images[currentImage]}
                      alt={`${vehicle.brand} ${vehicle.model}`}
                      className="w-full h-[300px] sm:h-[440px] lg:h-[490px] object-cover"
                    />
                  </button>

                  <button
                    type="button"
                    onClick={() => setLightboxOpen(true)}
                    className="absolute top-4 right-4 bg-white text-gray-900 px-4 py-2 rounded-full shadow font-bold text-sm hover:bg-red-600 hover:text-white transition"
                  >
                    ⌕ Zoom
                  </button>

                  {images.length > 1 && (
                    <>
                      <button
                        type="button"
                        onClick={previousImage}
                        className="absolute left-4 top-1/2 -translate-y-1/2 bg-white w-11 h-11 rounded-full shadow-lg text-red-600 text-2xl hover:bg-red-600 hover:text-white transition"
                        aria-label="Photo précédente"
                      >
                        ‹
                      </button>

                      <button
                        type="button"
                        onClick={nextImage}
                        className="absolute right-4 top-1/2 -translate-y-1/2 bg-white w-11 h-11 rounded-full shadow-lg text-red-600 text-2xl hover:bg-red-600 hover:text-white transition"
                        aria-label="Photo suivante"
                      >
                        ›
                      </button>
                    </>
                  )}
                </>
              ) : (
                <div className="h-[300px] sm:h-[440px] flex items-center justify-center text-gray-500">
                  Aucune photo disponible
                </div>
              )}
            </div>

            {/* MINIATURES */}
            {images.length > 0 && (
              <div className="flex gap-3 mt-4 overflow-x-auto pb-2">
                {images.map((img, index) => (
                  <button
                    key={`${index}-${img}`}
                    type="button"
                    onClick={() => setCurrentImage(index)}
                    className={`flex-shrink-0 rounded-xl overflow-hidden border-[3px] transition ${
                      currentImage === index
                        ? "border-red-600"
                        : "border-transparent"
                    }`}
                    aria-label={`Afficher la photo ${index + 1}`}
                  >
                    <img
                      src={img}
                      alt={`Photo ${index + 1}`}
                      className="w-24 h-20 sm:w-28 sm:h-24 object-cover"
                    />
                  </button>
                ))}
              </div>
            )}

            {/* ONGLETS */}
            <div className="mt-6 border border-gray-200 rounded-xl overflow-hidden">
              <div className="grid grid-cols-2 sm:grid-cols-4 bg-gray-50">
                {[
                  { id: "description", label: "Description" },
                  { id: "technique", label: "Détails techniques" },
                  { id: "equipements", label: "Équipements" },
                  { id: "entretien", label: "Entretien" },
                ].map((tab) => (
                  <button
                    key={tab.id}
                    type="button"
                    onClick={() => setActiveTab(tab.id)}
                    className={`px-3 py-4 text-xs sm:text-sm font-bold transition ${
                      activeTab === tab.id
                        ? "bg-red-600 text-white"
                        : "text-gray-700 hover:bg-red-50"
                    }`}
                  >
                    {tab.label}
                  </button>
                ))}
              </div>

              <div className="p-5 sm:p-6 min-h-[110px]">
                {activeTab === "description" && (
                  <p className="text-gray-700 leading-relaxed whitespace-pre-wrap">
                    {vehicle.description || "Aucune description disponible."}
                  </p>
                )}

                {activeTab === "technique" && (
                  <div className="grid grid-cols-1 sm:grid-cols-2 gap-4 text-sm">
                    <p><strong>Marque :</strong> {vehicle.brand}</p>
                    <p><strong>Modèle :</strong> {vehicle.model}</p>
                    <p><strong>Année :</strong> {vehicle.year || "Non renseignée"}</p>
                    <p><strong>Kilométrage :</strong> {Number(vehicle.mileage || 0).toLocaleString("fr-FR")} km</p>
                    <p><strong>Carburant :</strong> {vehicle.fuel || "Non renseigné"}</p>
                    <p><strong>Transmission :</strong> {vehicle.transmission || "Non renseignée"}</p>
                    <p><strong>Catégorie :</strong> {vehicle.category || "Non renseignée"}</p>
                    {vehicle.puissance && (
                      <p><strong>Puissance :</strong> {vehicle.puissance}</p>
                    )}
                    {vehicle.moteur && (
                      <p><strong>Moteur :</strong> {vehicle.moteur}</p>
                    )}
                  </div>
                )}

                {activeTab === "equipements" && (
                  equipment.length > 0 ? (
                    <ul className="grid grid-cols-1 sm:grid-cols-2 gap-3">
                      {equipment.map((item, index) => (
                        <li key={index} className="flex gap-2 text-sm text-gray-700">
                          <span className="text-red-600 font-black">✓</span>
                          {item}
                        </li>
                      ))}
                    </ul>
                  ) : (
                    <p className="text-sm text-gray-500">
                      Les équipements ne sont pas renseignés pour ce véhicule.
                    </p>
                  )
                )}

                {activeTab === "entretien" && (
                  maintenance.length > 0 ? (
                    <ul className="space-y-3">
                      {maintenance.map((item, index) => (
                        <li key={index} className="text-sm text-gray-700">
                          ✓ {item}
                        </li>
                      ))}
                    </ul>
                  ) : (
                    <p className="text-sm text-gray-500">
                      Aucune information d'entretien supplémentaire disponible.
                    </p>
                  )
                )}
              </div>
            </div>
          </div>

          {/* INFORMATIONS DU VÉHICULE */}
          <div className="min-w-0">

            <div className="flex items-center justify-between gap-3 mb-3">
              <span className="text-sm font-black tracking-widest text-gray-500 uppercase">
                {vehicle.brand}
              </span>

              <span className={`flex items-center gap-2 text-sm font-bold ${
                available ? "text-green-700" : "text-red-600"
              }`}>
                <span className={`w-3 h-3 rounded-full ${
                  available ? "bg-green-500" : "bg-red-500"
                }`} />
                {vehicle.availability || "Disponibilité à confirmer"}
              </span>
            </div>

            <h1 className="text-3xl sm:text-4xl font-black tracking-tight">
              {vehicle.brand} {vehicle.model}
            </h1>

            <div className="flex flex-wrap gap-2 mt-5">
              <span className="border border-red-600 text-red-600 rounded-lg px-3 py-2 font-bold text-sm">
                ▦ {vehicle.year}
              </span>

              <span className="border border-red-600 text-red-600 rounded-lg px-3 py-2 font-bold text-sm">
                ◷ {Number(vehicle.mileage || 0).toLocaleString("fr-FR")} km
              </span>

              <span className="border border-red-600 text-red-600 rounded-lg px-3 py-2 font-bold text-sm">
                {vehicle.condition || "Occasion"}
              </span>
            </div>

            <p className="text-4xl sm:text-5xl font-black text-red-600 mt-5">
              {formatPrice(vehicle.price)}
            </p>

            {/* ACHAT */}
            <div className="mt-6 space-y-3">
              <div className={available ? "" : "opacity-50 pointer-events-none"}>
                <AddToCartButton vehicle={vehicle} />
              </div>

              {!available && (
                <p className="text-sm text-red-600 font-semibold">
                  Ce véhicule n'est actuellement pas disponible à l'achat.
                </p>
              )}

              <a
                href={whatsappLink}
                target="_blank"
                rel="noopener noreferrer"
                className="flex items-center justify-center gap-3 w-full border-2 border-green-700 text-green-800 hover:bg-green-50 rounded-xl py-3 px-5 font-bold text-base transition"
              >
                <span className="text-2xl">☏</span>
                Contacter sur WhatsApp
              </a>
            </div>

            {/* CARACTÉRISTIQUES */}
            <div className="mt-8">
              <h2 className="text-xl font-black mb-4 border-l-4 border-red-600 pl-3">
                Caractéristiques
              </h2>

              <div className="grid grid-cols-1 sm:grid-cols-3 gap-3">
                <div className="border border-gray-200 rounded-xl p-4 flex sm:flex-col items-center sm:items-start gap-3">
                  <span className="text-red-600 text-2xl">⚙</span>
                  <div>
                    <p className="text-xs text-gray-500">Moteur</p>
                    <p className="font-bold text-sm">
                      {vehicle.moteur || vehicle.puissance || "Non renseigné"}
                    </p>
                  </div>
                </div>

                <div className="border border-gray-200 rounded-xl p-4 flex sm:flex-col items-center sm:items-start gap-3">
                  <span className="text-red-600 text-2xl">⛽</span>
                  <div>
                    <p className="text-xs text-gray-500">Carburant</p>
                    <p className="font-bold text-sm">
                      {vehicle.fuel || "Non renseigné"}
                    </p>
                  </div>
                </div>

                <div className="border border-gray-200 rounded-xl p-4 flex sm:flex-col items-center sm:items-start gap-3">
                  <span className="text-red-600 text-2xl">⚙</span>
                  <div>
                    <p className="text-xs text-gray-500">Transmission</p>
                    <p className="font-bold text-sm">
                      {vehicle.transmission || "Non renseignée"}
                    </p>
                  </div>
                </div>
              </div>
            </div>

            {/* ÉQUIPEMENTS */}
            <div className="mt-7">
              <h2 className="text-xl font-black mb-4 border-l-4 border-red-600 pl-3">
                Équipements
              </h2>

              {equipment.length > 0 ? (
                <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
                  {equipment.map((item, index) => (
                    <div key={index} className="flex items-center gap-2 text-sm text-gray-700">
                      <span className="text-red-600 font-black text-lg">✓</span>
                      {item}
                    </div>
                  ))}
                </div>
              ) : (
                <p className="text-sm text-gray-500">
                  Consultez notre équipe pour connaître les équipements de ce véhicule.
                </p>
              )}
            </div>

            {/* DISPONIBILITÉ */}
            <div className="mt-8 rounded-xl bg-gray-50 border border-gray-100 p-5">
              <p className="font-bold text-gray-900">
                Vous avez une question sur ce véhicule ?
              </p>
              <p className="text-sm text-gray-500 mt-2">
                Notre équipe MONKEY CAR est disponible pour vous accompagner
                dans votre achat.
              </p>
            </div>
          </div>
        </div>
      </section>

      {/* VÉHICULES SIMILAIRES */}
      {similarVehicles.length > 0 && (
        <section className="max-w-[1450px] mx-auto px-4 sm:px-6 pb-16">
          <div className="flex items-center justify-between gap-4 mb-6">
            <h2 className="text-2xl sm:text-3xl font-black border-l-4 border-red-600 pl-3">
              Véhicules similaires
            </h2>

            <Link
              href="/vehicules"
              className="text-red-600 font-bold text-sm hover:underline"
            >
              Voir tous les véhicules →
            </Link>
          </div>

          <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-4 gap-5">
            {similarVehicles.map((item) => {
              const itemImages = getImages(item.images);

              return (
                <Link
                  key={`${item.id}-${item.databaseId || ""}`}
                  href={`/vehicules/${item.id}`}
                  className="group border border-gray-200 rounded-2xl overflow-hidden hover:shadow-xl hover:border-red-200 transition"
                >
                  <div className="h-48 bg-gray-100 overflow-hidden">
                    {itemImages.length > 0 ? (
                      <img
                        src={itemImages[0]}
                        alt={`${item.brand} ${item.model}`}
                        className="w-full h-full object-cover group-hover:scale-105 transition duration-300"
                      />
                    ) : (
                      <div className="w-full h-full flex items-center justify-center text-gray-400">
                        Photo indisponible
                      </div>
                    )}
                  </div>

                  <div className="p-4">
                    <h3 className="font-black text-gray-950">
                      {item.brand} {item.model}
                    </h3>

                    <p className="text-sm text-gray-500 mt-2">
                      {item.year} · {Number(item.mileage || 0).toLocaleString("fr-FR")} km
                    </p>

                    <div className="flex items-center justify-between gap-2 mt-4">
                      <span className="text-xl font-black text-red-600">
                        {formatPrice(item.price)}
                      </span>

                      <span className={`text-xs font-bold ${
                        normalize(item.availability).includes("disponible")
                          ? "text-green-700"
                          : "text-gray-500"
                      }`}>
                        {item.availability || ""}
                      </span>
                    </div>
                  </div>
                </Link>
              );
            })}
          </div>
        </section>
      )}

      {/* AGRANDISSEMENT DES PHOTOS */}
      {lightboxOpen && images.length > 0 && (
        <div
          className="fixed inset-0 z-[100] bg-black/95 flex items-center justify-center p-4"
          onClick={() => setLightboxOpen(false)}
        >
          <button
            type="button"
            onClick={() => setLightboxOpen(false)}
            className="absolute top-5 right-6 text-white text-5xl"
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
              alt={`${vehicle.brand} ${vehicle.model}`}
              className="max-h-[80vh] max-w-full object-contain rounded-xl"
            />

            <p className="text-white mt-4 text-sm">
              Photo {currentImage + 1} sur {images.length}
            </p>

            {images.length > 1 && (
              <>
                <button
                  type="button"
                  onClick={previousImage}
                  className="absolute left-0 top-1/2 -translate-y-1/2 bg-white/20 hover:bg-white/40 text-white text-3xl rounded-full w-12 h-12"
                >
                  ‹
                </button>

                <button
                  type="button"
                  onClick={nextImage}
                  className="absolute right-0 top-1/2 -translate-y-1/2 bg-white/20 hover:bg-white/40 text-white text-3xl rounded-full w-12 h-12"
                >
                  ›
                </button>
              </>
            )}
          </div>
        </div>
      )}
    </main>
  );
}
