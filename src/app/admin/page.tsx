
"use client";

import { useEffect, useState } from "react";
import { supabase } from "@/lib/supabase";
import { vehicles as localVehicles } from "@/data/vehicles";

export default function AdminPage() {
  const [orders, setOrders] = useState<any[]>([]);
  const [files, setFiles] = useState<any[]>([]);
  const [vehicles, setVehicles] = useState<any[]>([]);

  const [password, setPassword] = useState("");
  const [authenticated, setAuthenticated] = useState(false);

  // Coordonnées bancaires
  const [titulaire, setTitulaire] = useState("");
  const [banque, setBanque] = useState("");
  const [iban, setIban] = useState("");
  const [bic, setBic] = useState("");
  const [instructions, setInstructions] = useState("");
  const [bankLoading, setBankLoading] = useState(false);

  const [marque, setMarque] = useState("");
  const [modele, setModele] = useState("");
  const [annee, setAnnee] = useState("");
  const [kilometrage, setKilometrage] = useState("");
  const [carburant, setCarburant] = useState("");
  const [transmission, setTransmission] = useState("");
  const [prix, setPrix] = useState("");
  const [condition, setCondition] = useState("Occasion");
  const [disponibilite, setDisponibilite] = useState("Disponible");
  const [description, setDescription] = useState("");
  const [images, setImages] = useState("");
  const [categorie, setCategorie] = useState("Citadine");

  const [editingId, setEditingId] = useState<number | null>(null);
  const [loading, setLoading] = useState(false);
  const [message, setMessage] = useState("");

  const parseImages = (value: any): string[] => {
    if (!value) return [];

    if (Array.isArray(value)) {
      return value.filter(
        (url) => typeof url === "string" && url.trim()
      );
    }

    if (typeof value === "string") {
      try {
        const parsed = JSON.parse(value);

        if (Array.isArray(parsed)) {
          return parsed.filter(
            (url) => typeof url === "string" && url.trim()
          );
        }
      } catch {
        // Ancien format des images.
      }

      return value
        .split(",")
        .map((url) => url.trim())
        .filter(Boolean);
    }

    return [];
  };

  const normalize = (value: any) =>
    String(value || "")
      .normalize("NFD")
      .replace(/[\u0300-\u036f]/g, "")
      .toLowerCase()
      .replace(/[^a-z0-9]/g, "");

  const normalizeModel = (brand: any, model: any) => {
    const normalizedBrand = normalize(brand);
    const normalizedModel = normalize(model);

    if (
      normalizedBrand === "autre" &&
      normalizedModel.includes("camion")
    ) {
      return "camion4roues";
    }

    return normalizedModel;
  };

  const getVehicleKey = (vehicle: any, local = false) => {
    const brand = local ? vehicle.brand : vehicle.marque;
    const model = local ? vehicle.model : vehicle.modèle;
    const year = local ? vehicle.year : vehicle.année;
    const mileage = local ? vehicle.mileage : vehicle.kilométrage;
    const price = local ? vehicle.price : vehicle.prix;

    return [
      normalize(brand),
      normalizeModel(brand, model),
      Number(year),
      Number(mileage),
      Number(price),
    ].join("|");
  };

  const formatPrice = (value: any) =>
    `${Number(value || 0).toLocaleString("fr-FR")} €`;

  const getStatusLabel = (status: string) => {
    switch (status) {
      case "en_attente":
        return "En attente";
      case "justificatif_envoye":
        return "Justificatif envoyé";
      case "paiement_recu":
        return "Paiement confirmé";
      case "en_cours":
        return "En livraison";
      case "livre":
        return "Livré";
      default:
        return status || "Non renseigné";
    }
  };

  // CONNEXION ADMINISTRATEUR CÔTÉ SERVEUR
  const login = async () => {
    if (!password.trim()) {
      alert("Entre ton mot de passe.");
      return;
    }

    setLoading(true);

    try {
      const response = await fetch("/api/admin/bank-settings", {
        method: "POST",
        headers: {
          "Content-Type": "application/json",
        },
        body: JSON.stringify({
          action: "login",
          password,
        }),
      });

      const result = await response.json();

      if (!response.ok || !result.success) {
        alert(result.error || "Mot de passe incorrect.");
        return;
      }

      setAuthenticated(true);
      await loadData();
    } catch {
      alert("Impossible de contacter le serveur.");
    } finally {
      setLoading(false);
    }
  };

  // CHARGER LES DONNÉES
  const loadData = async () => {
    setLoading(true);
    setMessage("");

    try {
      const [
        ordersResult,
        filesResult,
        vehiclesResult,
        bankResult,
      ] = await Promise.all([
        supabase
          .from("commandes")
          .select("*")
          .order("created_at", { ascending: false }),

        supabase.storage.from("justificatifs").list(),

        supabase
          .from("Véhicules")
          .select("*")
          .order("id", { ascending: false }),

        supabase
          .from("parametres_bancaires")
          .select("*")
          .order("id", { ascending: true })
          .limit(1)
          .maybeSingle(),
      ]);

      if (ordersResult.error) {
        setMessage(
          "Erreur commandes : " + ordersResult.error.message
        );
      } else {
        setOrders(ordersResult.data || []);
      }

      if (filesResult.error) {
        setMessage(
          "Erreur justificatifs : " + filesResult.error.message
        );
      } else {
        setFiles(filesResult.data || []);
      }

      if (vehiclesResult.error) {
        setMessage(
          "Erreur véhicules : " + vehiclesResult.error.message
        );
      } else {
        setVehicles(vehiclesResult.data || []);
      }

      if (bankResult.error) {
        setMessage(
          "Erreur coordonnées bancaires : " +
            bankResult.error.message
        );
      } else if (bankResult.data) {
        setTitulaire(bankResult.data.titulaire || "");
        setBanque(bankResult.data.banque || "");
        setIban(bankResult.data.iban || "");
        setBic(bankResult.data.bic || "");
        setInstructions(bankResult.data.instructions || "");
      }
    } catch (error: any) {
      setMessage("Erreur de chargement : " + error.message);
    } finally {
      setLoading(false);
    }
  };

  // ENREGISTRER LES COORDONNÉES BANCAIRES
  const saveBankSettings = async () => {
    if (!titulaire.trim() || !banque.trim() || !iban.trim()) {
      setMessage(
        "Le titulaire, la banque et l'IBAN sont obligatoires."
      );
      return;
    }

    if (!password) {
      setMessage("Reconnecte-toi pour enregistrer les coordonnées.");
      setAuthenticated(false);
      return;
    }

    setBankLoading(true);
    setMessage("");

    try {
      const response = await fetch("/api/admin/bank-settings", {
        method: "POST",
        headers: {
          "Content-Type": "application/json",
        },
        body: JSON.stringify({
          action: "save",
          password,
          titulaire,
          banque,
          iban,
          bic,
          instructions,
        }),
      });

      const result = await response.json();

      if (!response.ok || !result.success) {
        if (response.status === 401) {
          setAuthenticated(false);
        }

        throw new Error(
          result.error || "Erreur lors de l'enregistrement."
        );
      }

      setMessage(
        "Les coordonnées bancaires ont été mises à jour avec succès."
      );
    } catch (error: any) {
      setMessage(error.message || "Erreur d'enregistrement.");
    } finally {
      setBankLoading(false);
    }
  };

  const getPublicUrl = (name: string) => {
    const { data } = supabase.storage
      .from("justificatifs")
      .getPublicUrl(name);

    return data.publicUrl;
  };

  // CONFIRMER LE VIREMENT
  const confirmPayment = async (order: any) => {
    if (order.statut_paiement === "paiement_recu") {
      alert("Ce virement a déjà été confirmé.");
      return;
    }

    const confirmed = window.confirm(
      `Confirmer la réception du virement de ${formatPrice(
        order.montant_a_payer
      )} pour la commande ${order.suivi} ?\n\n` +
        "Vérifie d'abord que l'argent est bien arrivé sur ton compte bancaire."
    );

    if (!confirmed) return;

    setLoading(true);
    setMessage("");

    const { error } = await supabase
      .from("commandes")
      .update({
        statut_paiement: "paiement_recu",
        statut: "paiement_recu",
      })
      .eq("id", order.id);

    if (error) {
      setMessage(
        "Impossible de confirmer le paiement : " + error.message
      );
      setLoading(false);
      return;
    }

    setOrders((previous) =>
      previous.map((item) =>
        item.id === order.id
          ? {
              ...item,
              statut_paiement: "paiement_recu",
              statut: "paiement_recu",
            }
          : item
      )
    );

    setMessage(
      `Le virement de la commande ${order.suivi} a été confirmé.`
    );

    setLoading(false);
  };

  // CHANGER LE STATUT DE LA COMMANDE
  const updateOrderStatus = async (
    order: any,
    newStatus: "en_cours" | "livre"
  ) => {
    if (newStatus === "en_cours") {
      const paymentReceived =
        order.statut_paiement === "paiement_recu";

      const noPaymentRequired =
        Number(order.montant_a_payer || 0) <= 0;

      if (!paymentReceived && !noPaymentRequired) {
        alert(
          "Tu dois d'abord confirmer le virement reçu avant de mettre cette commande en livraison."
        );
        return;
      }

      if (order.statut === "en_cours") {
        alert("Cette commande est déjà en livraison.");
        return;
      }

      if (order.statut === "livre") {
        alert("Cette commande est déjà livrée.");
        return;
      }
    }

    if (newStatus === "livre" && order.statut !== "en_cours") {
      alert(
        "La commande doit d'abord être marquée « En livraison »."
      );
      return;
    }

    const label =
      newStatus === "en_cours" ? "EN LIVRAISON" : "LIVRÉE";

    const confirmed = window.confirm(
      `Confirmer que la commande ${order.suivi} est maintenant : ${label} ?`
    );

    if (!confirmed) return;

    setLoading(true);
    setMessage("");

    const { error } = await supabase
      .from("commandes")
      .update({
        statut: newStatus,
      })
      .eq("id", order.id);

    if (error) {
      setMessage(
        "Impossible de modifier le statut : " + error.message
      );
      setLoading(false);
      return;
    }

    setOrders((previous) =>
      previous.map((item) =>
        item.id === order.id
          ? { ...item, statut: newStatus }
          : item
      )
    );

    setMessage(
      `La commande ${order.suivi} est maintenant : ${label}.`
    );

    setLoading(false);
  };

  const resetForm = () => {
    setMarque("");
    setModele("");
    setAnnee("");
    setKilometrage("");
    setCarburant("");
    setTransmission("");
    setPrix("");
    setCondition("Occasion");
    setDisponibilite("Disponible");
    setDescription("");
    setImages("");
    setCategorie("Citadine");
    setEditingId(null);
  };

  const toSupabaseVehicle = (vehicle: any) => ({
    identifiant: vehicle.id,
    marque: vehicle.brand,
    modèle: vehicle.model,
    année: vehicle.year,
    kilométrage: vehicle.mileage,
    carburant: vehicle.fuel,
    transmission: vehicle.transmission,
    prix: vehicle.price,
    condition: vehicle.condition,
    disponibilité: vehicle.availability,
    description: vehicle.description,
    images: JSON.stringify(parseImages(vehicle.images)),
    categorie: vehicle.category || "Citadine",
  });

  // SYNCHRONISATION DES VÉHICULES
  const synchronizeVehicles = async () => {
    const confirmed = window.confirm(
      "Lancer la synchronisation du catalogue ?\n\n" +
        `${localVehicles.length} véhicules locaux seront vérifiés. ` +
        "Les annonces correspondantes seront actualisées. " +
        "Les véhicules manquants seront ajoutés. " +
        "Les annonces supplémentaires de Supabase seront conservées. " +
        "Aucune annonce ne sera supprimée."
    );

    if (!confirmed) return;

    setLoading(true);
    setMessage("Vérification du catalogue en cours...");

    try {
      const { data: databaseVehicles, error: fetchError } =
        await supabase.from("Véhicules").select("*");

      if (fetchError) {
        throw new Error(fetchError.message);
      }

      const existingVehicles = databaseVehicles || [];
      const claimedIds = new Set<number>();

      let updatedCount = 0;
      let insertedCount = 0;

      for (const localVehicle of localVehicles) {
        let existing = existingVehicles.find(
          (vehicle) =>
            Number(vehicle.identifiant) === Number(localVehicle.id) &&
            !claimedIds.has(Number(vehicle.id))
        );

        if (!existing) {
          const key = getVehicleKey(localVehicle, true);

          const candidates = existingVehicles.filter(
            (vehicle) =>
              (vehicle.identifiant === null ||
                vehicle.identifiant === undefined) &&
              !claimedIds.has(Number(vehicle.id)) &&
              getVehicleKey(vehicle) === key
          );

          if (candidates.length > 1) {
            throw new Error(
              `Correspondance ambiguë pour ${localVehicle.brand} ${localVehicle.model}. Plusieurs annonces Supabase possèdent les mêmes caractéristiques.`
            );
          }

          if (candidates.length === 1) {
            existing = candidates[0];
          }
        }

        const vehicleData = toSupabaseVehicle(localVehicle);

        if (existing) {
          const { error: updateError } = await supabase
            .from("Véhicules")
            .update(vehicleData)
            .eq("id", existing.id);

          if (updateError) {
            throw new Error(
              `Erreur pour ${localVehicle.brand} ${localVehicle.model} : ${updateError.message}`
            );
          }

          claimedIds.add(Number(existing.id));
          updatedCount++;
        } else {
          const {
            data: insertedVehicle,
            error: insertError,
          } = await supabase
            .from("Véhicules")
            .insert([vehicleData])
            .select()
            .single();

          if (insertError) {
            throw new Error(
              `Erreur lors de l'ajout de ${localVehicle.brand} ${localVehicle.model} : ${insertError.message}`
            );
          }

          if (insertedVehicle) {
            claimedIds.add(Number(insertedVehicle.id));
          }

          insertedCount++;
        }
      }

      await loadData();

      setMessage(
        `Synchronisation terminée ! ${updatedCount} véhicules actualisés et ${insertedCount} nouveaux véhicules ajoutés.`
      );
    } catch (error: any) {
      setMessage("Erreur de synchronisation : " + error.message);
      setLoading(false);
    }
  };

  // AJOUTER UN VÉHICULE
  const addVehicle = async () => {
    if (!marque.trim() || !modele.trim() || !prix) {
      setMessage("Marque, modèle et prix sont obligatoires.");
      return;
    }

    if (Number(prix) < 0) {
      setMessage("Le prix ne peut pas être négatif.");
      return;
    }

    setLoading(true);
    setMessage("");

    const imageArray = images
      .split(",")
      .map((url) => url.trim())
      .filter(Boolean);

    const vehicleData = {
      marque: marque.trim(),
      modèle: modele.trim(),
      année: annee ? Number(annee) : null,
      kilométrage: kilometrage ? Number(kilometrage) : null,
      carburant: carburant.trim(),
      transmission: transmission.trim(),
      prix: Number(prix),
      condition,
      disponibilité: disponibilite,
      description: description.trim(),
      images: JSON.stringify(imageArray),
      categorie,
    };

    const { error } = await supabase
      .from("Véhicules")
      .insert([vehicleData]);

    if (error) {
      setMessage("Erreur : " + error.message);
      setLoading(false);
      return;
    }

    resetForm();
    setMessage("Véhicule ajouté avec succès !");
    await loadData();
  };

  // MODIFIER UN VÉHICULE
  const editVehicle = (vehicle: any) => {
    setEditingId(vehicle.id);
    setMarque(vehicle.marque || "");
    setModele(vehicle.modèle || "");
    setAnnee(vehicle.année?.toString() || "");
    setKilometrage(vehicle.kilométrage?.toString() || "");
    setCarburant(vehicle.carburant || "");
    setTransmission(vehicle.transmission || "");
    setPrix(vehicle.prix?.toString() || "");
    setCondition(vehicle.condition || "Occasion");
    setDisponibilite(vehicle.disponibilité || "Disponible");
    setDescription(vehicle.description || "");
    setImages(parseImages(vehicle.images).join(", "));
    setCategorie(vehicle.categorie || "Citadine");

    window.scrollTo({ top: 0, behavior: "smooth" });
    setMessage("Modification du véhicule sélectionné.");
  };

  const updateVehicle = async () => {
    if (!editingId) return;

    if (!marque.trim() || !modele.trim() || !prix) {
      setMessage("Marque, modèle et prix sont obligatoires.");
      return;
    }

    if (Number(prix) < 0) {
      setMessage("Le prix ne peut pas être négatif.");
      return;
    }

    setLoading(true);
    setMessage("");

    const imageArray = images
      .split(",")
      .map((url) => url.trim())
      .filter(Boolean);

    const vehicleData = {
      marque: marque.trim(),
      modèle: modele.trim(),
      année: annee ? Number(annee) : null,
      kilométrage: kilometrage ? Number(kilometrage) : null,
      carburant: carburant.trim(),
      transmission: transmission.trim(),
      prix: Number(prix),
      condition,
      disponibilité: disponibilite,
      description: description.trim(),
      images: JSON.stringify(imageArray),
      categorie,
    };

    const { error } = await supabase
      .from("Véhicules")
      .update(vehicleData)
      .eq("id", editingId);

    if (error) {
      setMessage("Erreur : " + error.message);
      setLoading(false);
      return;
    }

    resetForm();
    setMessage("Véhicule modifié avec succès !");
    await loadData();
  };

  // SUPPRIMER UN VÉHICULE
  const deleteVehicle = async (id: number) => {
    const confirmed = window.confirm(
      "Voulez-vous vraiment supprimer ce véhicule ?"
    );

    if (!confirmed) return;

    setLoading(true);
    setMessage("");

    const { error } = await supabase
      .from("Véhicules")
      .delete()
      .eq("id", id);

    if (error) {
      setMessage("Erreur de suppression : " + error.message);
      setLoading(false);
      return;
    }

    setMessage("Véhicule supprimé avec succès !");
    await loadData();
  };

  const inputClass = "w-full p-3 border rounded";

  if (!authenticated) {
    return (
      <div className="min-h-screen flex items-center justify-center bg-gray-100">
        <div className="bg-white p-8 rounded shadow-md w-80">
          <h1 className="text-2xl font-bold mb-6 text-center">
            Admin
          </h1>

          <input
            type="password"
            placeholder="Mot de passe"
            className={`${inputClass} mb-4`}
            value={password}
            onChange={(e) => setPassword(e.target.value)}
            onKeyDown={(e) => e.key === "Enter" && login()}
          />

          <button
            onClick={login}
            disabled={loading}
            className="w-full bg-red-600 text-white py-3 rounded disabled:opacity-50"
          >
            {loading ? "Connexion..." : "Se connecter"}
          </button>
        </div>
      </div>
    );
  }

  return (
    <div className="min-h-screen bg-gray-50 p-4 md:p-6">
      <div className="flex flex-wrap justify-between items-center gap-4 mb-8">
        <h1 className="text-2xl md:text-3xl font-bold">
          Tableau de bord - Monkey Car
        </h1>

        <button
          onClick={loadData}
          disabled={loading}
          className="bg-gray-800 text-white px-4 py-2 rounded disabled:opacity-50"
        >
          Actualiser
        </button>
      </div>

      {message && (
        <div className="mb-6 bg-white p-4 rounded border text-sm font-medium break-words">
          {message}
        </div>
      )}

      {/* COORDONNÉES BANCAIRES */}

      <div className="mb-8 bg-white p-6 rounded border shadow-sm">
        <h2 className="text-xl font-semibold mb-2">
          Coordonnées bancaires
        </h2>

        <p className="text-sm text-gray-600 mb-5">
          Modifie ici les coordonnées que les clients verront sur
          la page de paiement. Les nouvelles informations seront
          disponibles après leur enregistrement.
        </p>

        <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
          <div>
            <label className="block text-sm font-medium mb-1">
              Titulaire du compte *
            </label>
            <input
              className={inputClass}
              placeholder="Nom du titulaire"
              value={titulaire}
              onChange={(e) => setTitulaire(e.target.value)}
            />
          </div>

          <div>
            <label className="block text-sm font-medium mb-1">
              Banque *
            </label>
            <input
              className={inputClass}
              placeholder="Nom de la banque"
              value={banque}
              onChange={(e) => setBanque(e.target.value)}
            />
          </div>

          <div>
            <label className="block text-sm font-medium mb-1">
              IBAN *
            </label>
            <input
              className={inputClass}
              placeholder="IBAN du compte"
              value={iban}
              onChange={(e) => setIban(e.target.value)}
            />
          </div>

          <div>
            <label className="block text-sm font-medium mb-1">
              BIC / SWIFT
            </label>
            <input
              className={inputClass}
              placeholder="Code BIC ou SWIFT"
              value={bic}
              onChange={(e) => setBic(e.target.value)}
            />
          </div>

          <div className="md:col-span-2">
            <label className="block text-sm font-medium mb-1">
              Instructions de paiement
            </label>
            <textarea
              className={inputClass}
              rows={4}
              placeholder="Instructions à afficher aux clients..."
              value={instructions}
              onChange={(e) => setInstructions(e.target.value)}
            />
          </div>
        </div>

        <button
          onClick={saveBankSettings}
          disabled={bankLoading || loading}
          className="mt-5 bg-red-600 text-white px-6 py-3 rounded hover:bg-red-700 disabled:opacity-50"
        >
          {bankLoading
            ? "Enregistrement..."
            : "Enregistrer les coordonnées bancaires"}
        </button>
      </div>

      {/* SYNCHRONISATION */}

      <div className="mb-8 bg-white p-6 rounded border shadow-sm">
        <h2 className="text-xl font-semibold mb-2">
          Synchronisation du catalogue
        </h2>

        <p className="text-sm text-gray-600 mb-4">
          Catalogue local : {localVehicles.length} véhicules. Cette
          opération actualise les annonces correspondantes et ajoute
          celles qui manquent dans Supabase. Elle ne supprime aucune annonce.
        </p>

        <button
          onClick={synchronizeVehicles}
          disabled={loading}
          className="bg-green-700 text-white px-6 py-3 rounded hover:bg-green-800 disabled:opacity-50"
        >
          {loading
            ? "Synchronisation en cours..."
            : "Synchroniser avec Supabase"}
        </button>
      </div>

      {/* FORMULAIRE VÉHICULE */}

      <div className="mb-12 bg-white p-6 rounded border shadow-sm">
        <h2 className="text-2xl font-semibold mb-4">
          {editingId ? "Modifier le véhicule" : "Ajouter un véhicule"}
        </h2>

        <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
          <input
            className={inputClass}
            placeholder="Marque (ex : Aixam)"
            value={marque}
            onChange={(e) => setMarque(e.target.value)}
          />

          <input
            className={inputClass}
            placeholder="Modèle (ex : GTI)"
            value={modele}
            onChange={(e) => setModele(e.target.value)}
          />

          <input
            className={inputClass}
            type="number"
            placeholder="Année"
            value={annee}
            onChange={(e) => setAnnee(e.target.value)}
          />

          <input
            className={inputClass}
            type="number"
            placeholder="Kilométrage"
            value={kilometrage}
            onChange={(e) => setKilometrage(e.target.value)}
          />

          <input
            className={inputClass}
            placeholder="Carburant"
            value={carburant}
            onChange={(e) => setCarburant(e.target.value)}
          />

          <input
            className={inputClass}
            placeholder="Transmission"
            value={transmission}
            onChange={(e) => setTransmission(e.target.value)}
          />

          <input
            className={inputClass}
            type="number"
            placeholder="Prix (€)"
            value={prix}
            onChange={(e) => setPrix(e.target.value)}
          />

          <select
            className={inputClass}
            value={condition}
            onChange={(e) => setCondition(e.target.value)}
          >
            <option>Neuf</option>
            <option>Occasion</option>
          </select>

          <select
            className={inputClass}
            value={disponibilite}
            onChange={(e) => setDisponibilite(e.target.value)}
          >
            <option>Disponible</option>
            <option>Réservé</option>
            <option>Vendu</option>
          </select>

          <select
            className={inputClass}
            value={categorie}
            onChange={(e) => setCategorie(e.target.value)}
          >
            <option>Citadine</option>
            <option>Utilitaire</option>
            <option>Électrique</option>
            <option>Autre</option>
          </select>

          <textarea
            className={inputClass}
            placeholder="Description"
            value={description}
            onChange={(e) => setDescription(e.target.value)}
            rows={3}
          />

          <textarea
            className={`${inputClass} md:col-span-2`}
            placeholder="URL des photos (sépare les liens par des virgules)"
            value={images}
            onChange={(e) => setImages(e.target.value)}
            rows={3}
          />
        </div>

        <div className="flex flex-wrap gap-3 mt-5">
          <button
            onClick={editingId ? updateVehicle : addVehicle}
            disabled={loading}
            className="bg-red-600 text-white px-6 py-3 rounded hover:bg-red-700 disabled:opacity-50"
          >
            {loading
              ? "Enregistrement..."
              : editingId
              ? "Enregistrer les modifications"
              : "Ajouter le véhicule"}
          </button>

          {editingId && (
            <button
              onClick={resetForm}
              className="bg-gray-500 text-white px-6 py-3 rounded"
            >
              Annuler
            </button>
          )}
        </div>
      </div>

      {/* CATALOGUE SUPABASE */}

      <div className="mb-12">
        <h2 className="text-2xl font-semibold mb-4">
          Véhicules enregistrés dans Supabase ({vehicles.length})
        </h2>

        {vehicles.length === 0 ? (
          <div className="bg-white p-5 rounded border">
            Aucun véhicule trouvé dans Supabase.
          </div>
        ) : (
          <div className="grid grid-cols-1 md:grid-cols-2 xl:grid-cols-3 gap-4">
            {vehicles.map((vehicle) => (
              <div
                key={vehicle.id}
                className="bg-white p-4 rounded border shadow-sm"
              >
                <p className="text-xs text-gray-500 mb-1">
                  ID Supabase : {vehicle.id}
                </p>

                <p className="text-xs text-gray-500 mb-1">
                  Identifiant catalogue :{" "}
                  {vehicle.identifiant ?? "Non associé"}
                </p>

                <h3 className="font-bold text-lg">
                  {vehicle.marque} {vehicle.modèle}
                </h3>

                <p className="text-red-600 font-bold text-xl mt-2">
                  {vehicle.prix} €
                </p>

                <p className="text-sm text-gray-600 mt-2">
                  Année : {vehicle.année || "Non renseignée"}
                </p>

                <p className="text-sm text-gray-600">
                  Kilométrage : {vehicle.kilométrage ?? "Non renseigné"} km
                </p>

                <p className="text-sm text-gray-600">
                  Carburant : {vehicle.carburant || "Non renseigné"}
                </p>

                <p className="text-sm text-gray-600">
                  Transmission : {vehicle.transmission || "Non renseignée"}
                </p>

                <p className="text-sm text-gray-600">
                  Catégorie : {vehicle.categorie || "Non renseignée"}
                </p>

                <p className="text-sm mt-2">
                  Disponibilité : {vehicle.disponibilité || "Non renseignée"}
                </p>

                <p className="text-xs text-gray-500 mt-2">
                  Photos : {parseImages(vehicle.images).length}
                </p>

                <div className="flex flex-wrap gap-2 mt-4">
                  <button
                    onClick={() => editVehicle(vehicle)}
                    className="bg-blue-600 text-white px-4 py-2 rounded text-sm"
                  >
                    Modifier
                  </button>

                  <button
                    onClick={() => deleteVehicle(vehicle.id)}
                    disabled={loading}
                    className="bg-red-600 text-white px-4 py-2 rounded text-sm disabled:opacity-50"
                  >
                    Supprimer
                  </button>
                </div>
              </div>
            ))}
          </div>
        )}
      </div>

      {/* COMMANDES */}

      <div className="mb-12">
        <h2 className="text-2xl font-semibold mb-4">
          Commandes ({orders.length})
        </h2>

        {orders.length === 0 ? (
          <div className="bg-white p-5 rounded border">
            Aucune commande pour le moment.
          </div>
        ) : (
          <div className="space-y-4">
            {orders.map((order) => {
              const paymentReceived =
                order.statut_paiement === "paiement_recu";

              const orderInDelivery =
                order.statut === "en_cours";

              const orderDelivered =
                order.statut === "livre";

              return (
                <div
                  key={order.id}
                  className="bg-white p-5 rounded border shadow-sm"
                >
                  <div className="flex flex-col md:flex-row justify-between gap-3">
                    <div>
                      <p className="font-bold text-lg">
                        {order.nom || "Client"}
                      </p>

                      <p className="text-sm text-gray-600">
                        {order.mail || order.email || "E-mail non renseigné"}
                      </p>

                      <p className="text-sm text-gray-600">
                        Téléphone : {order.telephone || "Non renseigné"}
                      </p>

                      <p className="text-sm text-gray-600">
                        Adresse :{" "}
                        {order.adresse_livraison ||
                          order.adresse ||
                          "Non renseignée"}
                      </p>

                      <p className="text-sm mt-2">
                        Numéro de suivi :{" "}
                        <span className="font-mono font-bold">
                          {order.suivi || "Non renseigné"}
                        </span>
                      </p>

                      <p className="text-sm text-gray-500 mt-1">
                        {order.created_at
                          ? new Date(order.created_at).toLocaleString("fr-FR")
                          : ""}
                      </p>
                    </div>

                    <div className="md:text-right">
                      <p className="text-xl font-bold">
                        {formatPrice(order.total)}
                      </p>

                      <p className="text-xs text-gray-500">
                        Montant total de la commande
                      </p>
                    </div>
                  </div>

                  {/* DÉTAILS DU PAIEMENT */}

                  <div className="mt-5 p-4 bg-gray-50 rounded">
                    <h3 className="font-semibold mb-3">
                      Détails du paiement
                    </h3>

                    <div className="grid grid-cols-1 md:grid-cols-2 gap-3 text-sm">
                      <p>
                        Prix du véhicule :{" "}
                        <strong>
                          {formatPrice(order.total_vehicules)}
                        </strong>
                      </p>

                      <p>
                        Frais de livraison :{" "}
                        <strong>
                          {formatPrice(order.frais_livraison)}
                        </strong>
                      </p>

                      <p>
                        À payer par virement :{" "}
                        <strong className="text-blue-700">
                          {formatPrice(order.montant_a_payer)}
                        </strong>
                      </p>

                      <p>
                        Solde à payer à la livraison :{" "}
                        <strong className="text-red-700">
                          {formatPrice(order.montant_a_payer_livraison)}
                        </strong>
                      </p>
                    </div>

                    <p className="text-sm mt-3">
                      Mode de paiement :{" "}
                      <strong>
                        {order.mode_paiement === "vehicule_livraison"
                          ? "Véhicule payé à la livraison"
                          : order.mode_paiement === "tout_en_ligne"
                          ? "Paiement intégral par virement"
                          : "Ancienne commande ou non renseigné"}
                      </strong>
                    </p>

                    <p className="text-sm mt-2">
                      Statut du paiement :{" "}
                      {paymentReceived ? (
                        <span className="font-bold text-green-700">
                          Virement confirmé
                        </span>
                      ) : order.statut_paiement === "justificatif_envoye" ||
                        order.justificatif ? (
                        <span className="font-bold text-orange-600">
                          Justificatif envoyé — à vérifier
                        </span>
                      ) : (
                        <span className="font-bold text-gray-600">
                          En attente du paiement
                        </span>
                      )}
                    </p>

                    <p className="text-sm mt-2">
                      Statut de la commande :{" "}
                      <strong
                        className={
                          orderDelivered
                            ? "text-green-700"
                            : orderInDelivery
                            ? "text-blue-700"
                            : ""
                        }
                      >
                        {getStatusLabel(order.statut)}
                      </strong>
                    </p>

                    {order.justificatif && (
                      <div className="mt-4">
                        <p className="text-sm font-semibold mb-1">
                          Justificatif de paiement :
                        </p>

                        <a
                          href={getPublicUrl(order.justificatif)}
                          target="_blank"
                          rel="noreferrer"
                          className="text-blue-600 underline text-sm break-all"
                        >
                          Voir le justificatif envoyé
                        </a>
                      </div>
                    )}

                    {!paymentReceived &&
                      Number(order.montant_a_payer || 0) > 0 && (
                        <button
                          onClick={() => confirmPayment(order)}
                          disabled={loading || orderInDelivery || orderDelivered}
                          className="mt-4 mr-2 bg-green-700 text-white px-5 py-3 rounded hover:bg-green-800 disabled:opacity-50"
                        >
                          Confirmer le virement reçu
                        </button>
                      )}

                    {paymentReceived && (
                      <p className="mt-4 text-green-700 font-semibold">
                        ✓ Virement confirmé manuellement
                      </p>
                    )}

                    {!orderInDelivery && !orderDelivered && (
                      <button
                        onClick={() =>
                          updateOrderStatus(order, "en_cours")
                        }
                        disabled={
                          loading ||
                          (!paymentReceived &&
                            Number(order.montant_a_payer || 0) > 0)
                        }
                        className="mt-4 mr-2 bg-blue-700 text-white px-5 py-3 rounded hover:bg-blue-800 disabled:opacity-50"
                      >
                        Mettre en livraison
                      </button>
                    )}

                    {orderInDelivery && (
                      <div className="mt-4">
                        <p className="text-blue-700 font-semibold mb-3">
                          ✓ Véhicule en livraison
                        </p>

                        <button
                          onClick={() =>
                            updateOrderStatus(order, "livre")
                          }
                          disabled={loading}
                          className="bg-green-700 text-white px-5 py-3 rounded hover:bg-green-800 disabled:opacity-50"
                        >
                          Confirmer que le client est livré
                        </button>
                      </div>
                    )}

                    {orderDelivered && (
                      <p className="mt-4 text-green-700 font-bold">
                        ✓ Commande livrée au client
                      </p>
                    )}
                  </div>
                </div>
              );
            })}
          </div>
        )}
      </div>

      {/* JUSTIFICATIFS */}

      <div>
        <h2 className="text-2xl font-semibold mb-4">
          Justificatifs reçus ({files.length})
        </h2>

        {files.length === 0 ? (
          <div className="bg-white p-5 rounded border">
            Aucun justificatif reçu.
          </div>
        ) : (
          <div className="grid grid-cols-1 md:grid-cols-3 gap-4">
            {files.map((file) => (
              <div
                key={file.name}
                className="bg-white p-4 rounded border"
              >
                <p className="font-medium text-sm break-all">
                  {file.name}
                </p>

                <a
                  href={getPublicUrl(file.name)}
                  target="_blank"
                  rel="noreferrer"
                  className="text-blue-600 text-sm underline"
                >
                  Voir le fichier
                </a>
              </div>
            ))}
          </div>
        )}
      </div>
    </div>
  );
}
