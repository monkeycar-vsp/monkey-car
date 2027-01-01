
"use client";

import { useEffect, useState } from "react";
import Link from "next/link";

export default function PanierPage() {
  const [cart, setCart] = useState<any[]>([]);
  const [delivery, setDelivery] = useState(false);
  const [address, setAddress] = useState("");
  const [country, setCountry] = useState("france");
  const [payOnDelivery, setPayOnDelivery] = useState(false);
  const [deliveryDate, setDeliveryDate] = useState("");
  const [deliveryTime, setDeliveryTime] = useState("");
  const [cartLoaded, setCartLoaded] = useState(false);

  // Date locale au format YYYY-MM-DD.
  const getToday = () => {
    const now = new Date();
    const year = now.getFullYear();
    const month = String(now.getMonth() + 1).padStart(2, "0");
    const day = String(now.getDate()).padStart(2, "0");

    return `${year}-${month}-${day}`;
  };

  // Récupérer le panier enregistré.
  useEffect(() => {
    const loadCart = () => {
      try {
        const saved = localStorage.getItem("cart");
        const parsed = saved ? JSON.parse(saved) : [];

        if (!Array.isArray(parsed)) {
          setCart([]);
          return;
        }

        const validCart = parsed
          .filter((item: any) => item && item.id !== undefined)
          .map((item: any) => ({
            ...item,
            quantity: Math.max(
              1,
              Math.floor(Number(item.quantity) || 1)
            ),
          }));

        setCart(validCart);
      } catch (error) {
        console.error("Erreur de lecture du panier :", error);
        setCart([]);
      } finally {
        setCartLoaded(true);
      }
    };

    loadCart();

    window.addEventListener("storage", loadCart);
    window.addEventListener("monkeycar-cart-updated", loadCart);

    return () => {
      window.removeEventListener("storage", loadCart);
      window.removeEventListener("monkeycar-cart-updated", loadCart);
    };
  }, []);

  // Enregistrer les modifications du panier.
  const saveCart = (newCart: any[]) => {
    try {
      localStorage.setItem("cart", JSON.stringify(newCart));
      setCart(newCart);

      window.dispatchEvent(new Event("monkeycar-cart-updated"));
    } catch (error) {
      console.error("Erreur d'enregistrement du panier :", error);
      alert("Impossible d'enregistrer les modifications du panier.");
    }
  };

  // Supprimer un véhicule.
  const removeItem = (id: number | string) => {
    const newCart = cart.filter(
      (item) => String(item.id) !== String(id)
    );

    saveCart(newCart);
  };

  // Modifier la quantité.
  const updateQuantity = (
    id: number | string,
    change: number
  ) => {
    const newCart = cart.map((item) => {
      if (String(item.id) !== String(id)) {
        return item;
      }

      const currentQuantity = Math.max(
        1,
        Math.floor(Number(item.quantity) || 1)
      );

      return {
        ...item,
        quantity: Math.max(1, currentQuantity + change),
      };
    });

    saveCart(newCart);
  };

  // Récupérer correctement la première photo.
  const getImage = (images: any): string => {
    const fallback = "/images/car1.jpg";

    if (!images) return fallback;

    if (Array.isArray(images)) {
      return images.length > 0
        ? getImage(images[0])
        : fallback;
    }

    if (typeof images === "object") {
      return getImage(
        images.url ||
        images.src ||
        images.publicUrl ||
        images.public_url
      );
    }

    if (typeof images === "string") {
      const value = images.trim();

      if (!value) return fallback;

      if (
        value.startsWith("[") ||
        value.startsWith("{")
      ) {
        try {
          return getImage(JSON.parse(value));
        } catch {
          return fallback;
        }
      }

      if (
        value.startsWith("http://") ||
        value.startsWith("https://") ||
        value.startsWith("/")
      ) {
        return value;
      }

      if (value.includes(",")) {
        return getImage(value.split(",")[0].trim());
      }
    }

    return fallback;
  };

  // Calculer le prix des véhicules.
  const vehicleTotal = cart.reduce((sum, item) => {
    const price = Number(item.price ?? item.prix ?? 0);
    const quantity = Math.max(
      1,
      Math.floor(Number(item.quantity) || 1)
    );

    if (!Number.isFinite(price) || price < 0) {
      return sum;
    }

    return sum + price * quantity;
  }, 0);

  // Calculer les frais de livraison.
  const deliveryFee = delivery
    ? country === "france"
      ? 150
      : 200
    : 0;

  // Paiement à la livraison.
  const effectivePayOnDelivery =
    delivery && payOnDelivery;

  const amountToPayNow = effectivePayOnDelivery
    ? deliveryFee
    : vehicleTotal + deliveryFee;

  const amountOnDelivery = effectivePayOnDelivery
    ? vehicleTotal
    : 0;

  // Vérifier la disponibilité des véhicules.
  const unavailableVehicle = cart.find((item) => {
    const availability = String(
      item.availability ??
      item["disponibilité"] ??
      "Disponible"
    ).trim().toLowerCase();

    return (
      availability !== "disponible" &&
      availability !== "en stock"
    );
  });

  // Continuer vers la commande.
  const continueOrder = () => {
    if (cart.length === 0) {
      alert("Votre panier est vide.");
      return;
    }

    if (unavailableVehicle) {
      alert(
        `Le véhicule ${unavailableVehicle.brand || unavailableVehicle.marque || ""} ${unavailableVehicle.model || unavailableVehicle["modèle"] || ""} n'est plus disponible. Veuillez le retirer du panier.`
      );
      return;
    }

    if (delivery && !address.trim()) {
      alert("Veuillez renseigner votre adresse de livraison.");
      return;
    }

    if (delivery && !deliveryDate) {
      alert("Veuillez choisir une date de livraison.");
      return;
    }

    if (delivery && deliveryDate < getToday()) {
      alert("Veuillez choisir une date de livraison valide.");
      return;
    }

    if (delivery && !deliveryTime) {
      alert("Veuillez choisir une heure de livraison.");
      return;
    }

    if (vehicleTotal <= 0) {
      alert("Le montant de votre panier est invalide.");
      return;
    }

    const checkout = {
      delivery,
      address: delivery ? address.trim() : "",
      country: delivery ? country : "",
      deliveryDate: delivery ? deliveryDate : "",
      deliveryTime: delivery ? deliveryTime : "",
      payOnDelivery: effectivePayOnDelivery,
      vehicleTotal,
      deliveryFee,
      amountToPayNow,
      amountOnDelivery,
      cart,
    };

    try {
      localStorage.setItem(
        "monkeycar_checkout",
        JSON.stringify(checkout)
      );

      window.location.href = "/commande";
    } catch (error) {
      console.error("Erreur de préparation de la commande :", error);
      alert("Impossible de préparer votre commande.");
    }
  };

  if (!cartLoaded) {
    return (
      <div className="min-h-screen flex items-center justify-center bg-gray-50">
        Chargement de votre panier...
      </div>
    );
  }

  return (
    <div className="min-h-screen bg-gray-50 py-12">
      <div className="max-w-4xl mx-auto px-4">
        <h1 className="text-3xl font-bold mb-8">
          Votre panier
        </h1>

        {cart.length === 0 ? (
          <div className="text-center bg-white p-10 rounded-xl shadow">
            <p className="text-gray-600 mb-6">
              Votre panier est vide.
            </p>

            <Link
              href="/vehicules"
              className="bg-red-600 hover:bg-red-700 text-white px-6 py-3 rounded-lg inline-block transition"
            >
              Découvrir nos véhicules
            </Link>
          </div>
        ) : (
          <>
            {/* LISTE DES VÉHICULES */}

            <div className="space-y-4 mb-8">
              {cart.map((item) => {
                const price = Number(
                  item.price ?? item.prix ?? 0
                );

                const quantity = Math.max(
                  1,
                  Math.floor(Number(item.quantity) || 1)
                );

                const brand = item.brand || item.marque || "";
                const model = item.model || item["modèle"] || "";

                return (
                  <div
                    key={item.id}
                    className="bg-white p-4 rounded-xl shadow flex flex-col sm:flex-row sm:items-center gap-4"
                  >
                    <img
                      src={getImage(item.images)}
                      alt={`${brand} ${model}`}
                      onError={(event) => {
                        event.currentTarget.onerror = null;
                        event.currentTarget.src = "/images/car1.jpg";
                      }}
                      className="w-full sm:w-32 h-40 sm:h-24 object-cover rounded-lg"
                    />

                    <div className="flex-1">
                      <h3 className="font-bold text-lg">
                        {brand} {model}
                      </h3>

                      <p className="text-gray-700 mt-1">
                        {price.toLocaleString("fr-FR")} €
                      </p>

                      <div className="flex items-center gap-3 mt-3">
                        <button
                          type="button"
                          onClick={() => updateQuantity(item.id, -1)}
                          disabled={quantity <= 1}
                          className="bg-gray-200 hover:bg-gray-300 disabled:opacity-40 w-9 h-9 rounded font-bold"
                          aria-label="Diminuer la quantité"
                        >
                          −
                        </button>

                        <span className="font-semibold">
                          {quantity}
                        </span>

                        <button
                          type="button"
                          onClick={() => updateQuantity(item.id, 1)}
                          className="bg-gray-200 hover:bg-gray-300 w-9 h-9 rounded font-bold"
                          aria-label="Augmenter la quantité"
                        >
                          +
                        </button>
                      </div>
                    </div>

                    <div className="sm:text-right">
                      <p className="font-bold text-lg mb-3">
                        {(price * quantity).toLocaleString("fr-FR")} €
                      </p>

                      <button
                        type="button"
                        onClick={() => removeItem(item.id)}
                        className="text-red-600 hover:text-red-800 font-medium"
                      >
                        Supprimer
                      </button>
                    </div>
                  </div>
                );
              })}
            </div>

            {/* LIVRAISON */}

            <div className="bg-white p-6 rounded-xl shadow mb-6">
              <h2 className="text-xl font-bold mb-4">
                Livraison
              </h2>

              <p className="mb-4">
                Voulez-vous vous faire livrer ?
              </p>

              <div className="flex gap-4 mb-4">
                <button
                  type="button"
                  onClick={() => setDelivery(true)}
                  className={`px-6 py-2 rounded-lg font-medium transition ${
                    delivery
                      ? "bg-red-600 text-white"
                      : "bg-gray-200 hover:bg-gray-300"
                  }`}
                >
                  Oui
                </button>

                <button
                  type="button"
                  onClick={() => {
                    setDelivery(false);
                    setPayOnDelivery(false);
                    setDeliveryDate("");
                    setDeliveryTime("");
                  }}
                  className={`px-6 py-2 rounded-lg font-medium transition ${
                    !delivery
                      ? "bg-red-600 text-white"
                      : "bg-gray-200 hover:bg-gray-300"
                  }`}
                >
                  Non
                </button>
              </div>

              {delivery && (
                <div className="space-y-5">

                  {/* PAYS */}

                  <div>
                    <label className="block mb-1 font-medium">
                      Pays de livraison
                    </label>

                    <select
                      value={country}
                      onChange={(e) => setCountry(e.target.value)}
                      className="w-full border rounded-lg px-4 py-3"
                    >
                      <option value="france">
                        France (150 €)
                      </option>

                      <option value="europe">
                        Autre pays d'Europe (200 €)
                      </option>
                    </select>
                  </div>

                  {/* ADRESSE */}

                  <div>
                    <label className="block mb-1 font-medium">
                      Adresse complète de livraison *
                    </label>

                    <textarea
                      value={address}
                      onChange={(e) => setAddress(e.target.value)}
                      placeholder="Numéro, rue, code postal, ville, pays..."
                      className="w-full border rounded-lg px-4 py-3 h-24"
                    />
                  </div>

                  {/* DATE ET HEURE DE LIVRAISON */}

                  <div className="border border-red-100 bg-red-50/50 rounded-xl p-5">
                    <div className="flex items-center gap-3 mb-2">
                      <div className="bg-red-100 text-red-600 p-3 rounded-lg">
                        <span className="text-xl">📅</span>
                      </div>

                      <div>
                        <h3 className="font-bold text-lg">
                          Date et heure de livraison
                        </h3>

                        <p className="text-sm text-gray-600">
                          Indiquez vos disponibilités.
                        </p>
                      </div>
                    </div>

                    <div className="grid grid-cols-1 sm:grid-cols-2 gap-4 mt-5">

                      <div>
                        <label className="block mb-2 font-medium">
                          Jour de livraison souhaité *
                        </label>

                        <input
                          type="date"
                          value={deliveryDate}
                          min={getToday()}
                          onChange={(e) => setDeliveryDate(e.target.value)}
                          className="w-full border border-gray-300 bg-white rounded-lg px-4 py-3 focus:outline-none focus:ring-2 focus:ring-red-500"
                          required
                        />
                      </div>

                      <div>
                        <label className="block mb-2 font-medium">
                          Heure de livraison souhaitée *
                        </label>

                        <input
                          type="time"
                          value={deliveryTime}
                          onChange={(e) => setDeliveryTime(e.target.value)}
                          className="w-full border border-gray-300 bg-white rounded-lg px-4 py-3 focus:outline-none focus:ring-2 focus:ring-red-500"
                          required
                        />
                      </div>

                    </div>

                    <p className="text-xs text-gray-500 mt-4">
                      Votre date et votre heure seront transmises à notre
                      service livraison. Le créneau sera confirmé par
                      notre équipe après vérification de la disponibilité.
                    </p>
                  </div>

                </div>
              )}
            </div>

            {/* PAIEMENT */}

            <div className="bg-white p-6 rounded-xl shadow mb-6">
              <h2 className="text-xl font-bold mb-4">
                Paiement du véhicule
              </h2>

              <p className="mb-4">
                Comment souhaitez-vous payer le véhicule ?
              </p>

              <div className="space-y-3">
                <label className="flex items-center gap-3 cursor-pointer">
                  <input
                    type="radio"
                    name="payment"
                    checked={!payOnDelivery}
                    onChange={() => setPayOnDelivery(false)}
                  />

                  <span>
                    Payer le véhicule maintenant par virement
                  </span>
                </label>

                {delivery && (
                  <label className="flex items-center gap-3 cursor-pointer">
                    <input
                      type="radio"
                      name="payment"
                      checked={payOnDelivery}
                      onChange={() => setPayOnDelivery(true)}
                    />

                    <span>
                      Payer le véhicule à la livraison
                    </span>
                  </label>
                )}
              </div>

              {delivery && payOnDelivery && (
                <p className="mt-4 text-sm text-gray-600 bg-orange-50 p-3 rounded-lg">
                  Vous réglerez les frais de livraison maintenant par virement.
                  Le prix du véhicule sera à payer à la livraison.
                </p>
              )}
            </div>

            {/* RÉCAPITULATIF */}

            <div className="bg-white p-6 rounded-xl shadow text-right">
              <p className="mb-2">
                Prix des véhicules :{" "}
                {vehicleTotal.toLocaleString("fr-FR")} €
              </p>

              {delivery && (
                <p className="mb-2">
                  Frais de livraison :{" "}
                  {deliveryFee.toLocaleString("fr-FR")} €
                </p>
              )}

              {delivery && deliveryDate && (
                <p className="mb-2 text-gray-600">
                  Date souhaitée :{" "}
                  {new Date(
                    `${deliveryDate}T12:00:00`
                  ).toLocaleDateString("fr-FR")}
                </p>
              )}

              {delivery && deliveryTime && (
                <p className="mb-2 text-gray-600">
                  Heure souhaitée : {deliveryTime}
                </p>
              )}

              <div className="mt-4 pt-4 border-t space-y-3">
                <p className="text-xl">
                  Total de la commande :{" "}
                  <strong>
                    {(vehicleTotal + deliveryFee).toLocaleString("fr-FR")} €
                  </strong>
                </p>

                <p className="text-lg text-green-700">
                  À payer maintenant :{" "}
                  <strong>
                    {amountToPayNow.toLocaleString("fr-FR")} €
                  </strong>
                </p>

                {amountOnDelivery > 0 && (
                  <p className="text-lg text-orange-600">
                    À payer à la livraison :{" "}
                    <strong>
                      {amountOnDelivery.toLocaleString("fr-FR")} €
                    </strong>
                  </p>
                )}
              </div>

              {unavailableVehicle && (
                <p className="mt-4 text-red-600 text-sm text-left">
                  Un véhicule de votre panier n'est plus disponible.
                  Retirez-le avant de continuer.
                </p>
              )}

              <button
                type="button"
                onClick={continueOrder}
                disabled={cart.length === 0 || !!unavailableVehicle}
                className="mt-6 bg-red-600 hover:bg-red-700 disabled:bg-gray-400 disabled:cursor-not-allowed text-white font-bold px-8 py-3 rounded-lg transition"
              >
                Commander
              </button>
            </div>
          </>
        )}
      </div>
    </div>
  );
}
