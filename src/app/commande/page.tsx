
"use client";

import { useEffect, useState } from "react";
import { useRouter } from "next/navigation";
import { supabase } from "@/lib/supabase";

type Checkout = {
  delivery: boolean;
  address: string;
  country: string;
  payOnDelivery: boolean;
  vehicleTotal: number;
  deliveryFee: number;
  amountToPayNow: number;
  amountOnDelivery: number;
  deliveryDate?: string;
  deliveryTime?: string;
  cart: any[];
};

export default function CommandePage() {
  const router = useRouter();

  const [loading, setLoading] = useState(false);
  const [checkout, setCheckout] = useState<Checkout | null>(null);
  const [erreurs, setErreurs] = useState<Record<string, string>>({});

  const [nom, setNom] = useState("");
  const [mail, setMail] = useState("");
  const [telephone, setTelephone] = useState("");
  const [adresse, setAdresse] = useState("");

  useEffect(() => {
    try {
      const saved = localStorage.getItem("monkeycar_checkout");

      if (!saved) {
        router.replace("/panier");
        return;
      }

      const parsed = JSON.parse(saved);

      if (
        !parsed ||
        !Array.isArray(parsed.cart) ||
        parsed.cart.length === 0
      ) {
        router.replace("/panier");
        return;
      }

      setCheckout(parsed);
      setAdresse(parsed.delivery ? parsed.address || "" : "");
    } catch (error) {
      console.error("Erreur de lecture de la commande :", error);
      router.replace("/panier");
    }
  }, [router]);

  const formatPrice = (value: number) =>
    Number(value || 0).toLocaleString("fr-FR", {
      maximumFractionDigits: 2,
    }) + " €";

  const formatDate = (value?: string) => {
    if (!value) return "Non renseignée";

    const date = new Date(value + "T12:00:00");

    return date.toLocaleDateString("fr-FR");
  };

  const valider = () => {
    const newErreurs: Record<string, string> = {};

    if (!nom.trim()) {
      newErreurs.nom = "Le nom est obligatoire.";
    }

    if (!mail.trim()) {
      newErreurs.mail = "L'adresse e-mail est obligatoire.";
    } else if (!/^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(mail.trim())) {
      newErreurs.mail = "Adresse e-mail invalide.";
    }

    if (!telephone.trim()) {
      newErreurs.telephone = "Le téléphone est obligatoire.";
    }

    if (checkout?.delivery && !adresse.trim()) {
      newErreurs.adresse = "L'adresse de livraison est obligatoire.";
    }

    if (checkout?.delivery && !checkout.deliveryDate) {
      newErreurs.deliveryDate = "La date de livraison est obligatoire.";
    }

    if (checkout?.delivery && !checkout.deliveryTime) {
      newErreurs.deliveryTime = "L'heure de livraison est obligatoire.";
    }

    setErreurs(newErreurs);
    return Object.keys(newErreurs).length === 0;
  };

  const confirmerCommande = async () => {
    if (loading || !checkout || !valider()) return;

    setLoading(true);

    try {
      if (!Array.isArray(checkout.cart) || checkout.cart.length === 0) {
        throw new Error("Votre panier est vide.");
      }

      const cart = checkout.cart.map((item: any) => {
        if (!item || item.id === undefined) {
          throw new Error("Un véhicule du panier est invalide.");
        }

        const price = Number(item.price ?? item.prix);
        const quantity = Number(item.quantity || 1);

        if (
          !Number.isFinite(price) ||
          price <= 0 ||
          !Number.isInteger(quantity) ||
          quantity < 1
        ) {
          throw new Error("Le prix ou la quantité d'un véhicule est invalide.");
        }

        const availability = String(
          item.availability ??
          item["disponibilité"] ??
          "Disponible"
        ).trim().toLowerCase();

        if (
          availability !== "disponible" &&
          availability !== "en stock"
        ) {
          throw new Error(
            `Le véhicule ${item.brand || item.marque || ""} ${
              item.model || item["modèle"] || ""
            } n'est plus disponible.`
          );
        }

        return {
          ...item,
          price,
          quantity,
        };
      });

      const vehicleTotal = Number(
        cart.reduce(
          (sum, item) => sum + item.price * item.quantity,
          0
        ).toFixed(2)
      );

      const delivery = Boolean(checkout.delivery);
      const country = delivery ? checkout.country : "";

      if (delivery && !["france", "europe"].includes(country)) {
        throw new Error("Le pays de livraison est invalide.");
      }

      const deliveryFee = delivery
        ? country === "france"
          ? 150
          : 200
        : 0;

      const payOnDelivery =
        delivery && Boolean(checkout.payOnDelivery);

      const amountToPayNow = payOnDelivery
        ? deliveryFee
        : vehicleTotal + deliveryFee;

      const amountOnDelivery = payOnDelivery
        ? vehicleTotal
        : 0;

      const total = vehicleTotal + deliveryFee;

      if (
        !Number.isFinite(total) ||
        total <= 0 ||
        !Number.isFinite(amountToPayNow)
      ) {
        throw new Error("Le montant de la commande est invalide.");
      }

      if (delivery && !adresse.trim()) {
        throw new Error("L'adresse de livraison est obligatoire.");
      }

      // Date et heure de livraison souhaitées.
      const dateLivraison = delivery
        ? checkout.deliveryDate || null
        : null;

      const heureLivraison = delivery
        ? checkout.deliveryTime || null
        : null;

      if (delivery && (!dateLivraison || !heureLivraison)) {
        throw new Error(
          "Veuillez sélectionner une date et une heure de livraison dans votre panier."
        );
      }

      const suivi =
        "MC-" +
        Math.floor(10000000 + Math.random() * 90000000);

      const orderData = {
        nom: nom.trim(),
        telephone: telephone.trim(),
        adresse: adresse.trim(),

        total: Math.round(total),

        "véhicules": JSON.stringify(cart),

        suivi,
        statut: "en_attente",

        courriel: mail.trim(),

        total_vehicules: vehicleTotal,
        frais_livraison: deliveryFee,
        montant_a_payer: amountToPayNow,
        montant_a_payer_livraison: amountOnDelivery,

        mode_paiement: payOnDelivery
          ? "vehicule_livraison"
          : "tout_en_ligne",

        pays_livraison: delivery ? country : null,
        adresse_livraison: delivery ? adresse.trim() : null,

        // Nouvelles colonnes Supabase.
        date_livraison: dateLivraison,
        heure_livraison: heureLivraison,

        statut_paiement: "en_attente",
      };

      const { error } = await supabase
        .from("commandes")
        .insert([orderData]);

      if (error) {
        console.error("Erreur Supabase :", error);
        throw new Error(error.message);
      }

      localStorage.removeItem("cart");
      localStorage.removeItem("monkeycar_checkout");

      window.dispatchEvent(new Event("monkeycar-cart-updated"));

      router.push("/livraison?num=" + encodeURIComponent(suivi));
    } catch (error: any) {
      console.error("Erreur de commande :", error);

      alert(
        "Erreur lors de la commande : " +
        (error?.message || "Une erreur est survenue.")
      );

      setLoading(false);
    }
  };

  if (!checkout) {
    return (
      <div className="min-h-screen flex items-center justify-center bg-gray-50">
        Chargement de votre commande...
      </div>
    );
  }

  const vehicleTotal = checkout.cart.reduce(
    (sum, item) =>
      sum +
      Number(item.price ?? item.prix ?? 0) *
      Math.max(1, Number(item.quantity || 1)),
    0
  );

  const deliveryFee = checkout.delivery
    ? checkout.country === "france"
      ? 150
      : 200
    : 0;

  const payOnDelivery =
    checkout.delivery && checkout.payOnDelivery;

  const amountToPayNow = payOnDelivery
    ? deliveryFee
    : vehicleTotal + deliveryFee;

  const amountOnDelivery = payOnDelivery
    ? vehicleTotal
    : 0;

  return (
    <div className="min-h-screen bg-gray-50 py-12 px-4">
      <div className="max-w-2xl mx-auto bg-white rounded-xl shadow-md p-6">
        <h1 className="text-2xl font-bold mb-6">
          Finaliser la commande
        </h1>

        {/* RÉCAPITULATIF */}

        <div className="bg-gray-50 rounded-lg p-4 mb-6">
          <h2 className="font-bold mb-3">
            Récapitulatif de votre commande
          </h2>

          {checkout.cart.map((item, index) => (
            <div
              key={`${item.id}-${index}`}
              className="flex justify-between gap-3 text-sm mb-2"
            >
              <span>
                {item.brand || item.marque}{" "}
                {item.model || item["modèle"]} ×{" "}
                {item.quantity || 1}
              </span>

              <span>
                {formatPrice(
                  Number(item.price ?? item.prix ?? 0) *
                  Number(item.quantity || 1)
                )}
              </span>
            </div>
          ))}

          {checkout.delivery && (
            <div className="border-t mt-3 pt-3 space-y-1 text-sm">
              <p>
                **Date souhaitée :**{" "}
                {formatDate(checkout.deliveryDate)}
              </p>
              <p>
                **Heure souhaitée :**{" "}
                {checkout.deliveryTime || "Non renseignée"}
              </p>
            </div>
          )}

          <div className="border-t mt-3 pt-3 space-y-2">
            <p>
              Véhicule(s) : {formatPrice(vehicleTotal)}
            </p>

            <p>
              Livraison : {formatPrice(deliveryFee)}
            </p>

            <p className="font-bold">
              Total : {formatPrice(vehicleTotal + deliveryFee)}
            </p>

            <p className="text-green-700 font-bold">
              À payer maintenant par virement :{" "}
              {formatPrice(amountToPayNow)}
            </p>

            {amountOnDelivery > 0 && (
              <p className="text-orange-600 font-bold">
                À payer à la livraison :{" "}
                {formatPrice(amountOnDelivery)}
              </p>
            )}
          </div>
        </div>

        {/* INFORMATIONS CLIENT */}

        <div className="space-y-4 mb-6">
          <div>
            <label className="block font-medium mb-1">
              Nom complet *
            </label>

            <input
              type="text"
              placeholder="Votre nom"
              value={nom}
              onChange={(e) => setNom(e.target.value)}
              className="w-full border rounded-lg px-3 py-3"
            />

            {erreurs.nom && (
              <p className="text-red-600 text-sm mt-1">
                {erreurs.nom}
              </p>
            )}
          </div>

          <div>
            <label className="block font-medium mb-1">
              Adresse e-mail *
            </label>

            <input
              type="email"
              placeholder="exemple@email.com"
              value={mail}
              onChange={(e) => setMail(e.target.value)}
              className="w-full border rounded-lg px-3 py-3"
            />

            {erreurs.mail && (
              <p className="text-red-600 text-sm mt-1">
                {erreurs.mail}
              </p>
            )}
          </div>

          <div>
            <label className="block font-medium mb-1">
              Téléphone *
            </label>

            <input
              type="tel"
              placeholder="Votre numéro de téléphone"
              value={telephone}
              onChange={(e) => setTelephone(e.target.value)}
              className="w-full border rounded-lg px-3 py-3"
            />

            {erreurs.telephone && (
              <p className="text-red-600 text-sm mt-1">
                {erreurs.telephone}
              </p>
            )}
          </div>

          <div>
            <label className="block font-medium mb-1">
              {checkout.delivery
                ? "Adresse de livraison *"
                : "Adresse de résidence"}
            </label>

            <textarea
              placeholder="Numéro, rue, code postal, ville, pays..."
              value={adresse}
              onChange={(e) => setAdresse(e.target.value)}
              className="w-full border rounded-lg px-3 py-3 h-24"
            />

            {erreurs.adresse && (
              <p className="text-red-600 text-sm mt-1">
                {erreurs.adresse}
              </p>
            )}
          </div>
        </div>

        {/* INFORMATION PAIEMENT */}

        <div className="bg-yellow-50 rounded-lg p-4 mb-6">
          <p className="text-sm text-yellow-900">
            Votre commande sera enregistrée en attente de paiement.
            Le virement sera vérifié par notre administration avant
            la confirmation du paiement.
          </p>
        </div>

        <button
          type="button"
          onClick={confirmerCommande}
          disabled={loading}
          className="w-full bg-red-600 hover:bg-red-700 text-white font-bold py-4 rounded-lg disabled:opacity-50 transition"
        >
          {loading
            ? "Enregistrement en cours..."
            : "Confirmer la commande"}
        </button>
      </div>
    </div>
  );
}
