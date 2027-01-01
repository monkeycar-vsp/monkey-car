
"use client";

import { useEffect, useState } from "react";
import { supabase } from "@/lib/supabase";
import { vehicles as localVehicles } from "@/data/vehicles";

export default function AdminPage() {
  const [orders, setOrders] = useState<any[]>([]);
  const [files, setFiles] = useState<any[]>([]);
  const [vehicles, setVehicles] = useState<any[]>([]);
  const [reviews, setReviews] = useState<any[]>([]);
  const [promotions, setPromotions] = useState<any[]>([]);

  // ACHATS DE TOURS DE LA ROUE
  const [wheelPurchases, setWheelPurchases] = useState<any[]>([]);
  const [wheelPurchaseLoading, setWheelPurchaseLoading] = useState(false);
  const [wheelAdminNote, setWheelAdminNote] = useState("");

  // CAMPAGNES SAISONNIÈRES
  const [campaigns, setCampaigns] = useState<any[]>([]);
  const [campaignLoading, setCampaignLoading] = useState(false);
  const [campaignEditingId, setCampaignEditingId] = useState<number | null>(null);
  const [campaignName, setCampaignName] = useState("");
  const [campaignTheme, setCampaignTheme] = useState("noel");
  const [campaignTitle, setCampaignTitle] = useState("");
  const [campaignSubtitle, setCampaignSubtitle] = useState("");
  const [campaignDescription, setCampaignDescription] = useState("");
  const [campaignImage, setCampaignImage] = useState("");
  const [campaignButtonText, setCampaignButtonText] = useState("Découvrir les offres");
  const [campaignButtonLink, setCampaignButtonLink] = useState("/vehicules");
  const [campaignStart, setCampaignStart] = useState("");
  const [campaignEnd, setCampaignEnd] = useState("");

  const [promotionVehicleId, setPromotionVehicleId] = useState("");
  const [promotionName, setPromotionName] = useState("Promotion MONKEY CAR");
  const [promotionType, setPromotionType] = useState("pourcentage");
  const [promotionValue, setPromotionValue] = useState("");
  const [promotionEnd, setPromotionEnd] = useState("");
  const [promotionLoading, setPromotionLoading] = useState(false);

  const [password, setPassword] = useState("");
  const [authenticated, setAuthenticated] = useState(false);

  // Coordonnées bancaires
  const [titulaire, setTitulaire] = useState("");
  const [banque, setBanque] = useState("");
  const [iban, setIban] = useState("");
  const [bic, setBic] = useState("");
  const [instructions, setInstructions] = useState("");
  const [bankLoading, setBankLoading] = useState(false);

  // COORDONNÉES BANCAIRES ET VISIBILITÉ PROPRES À LA ROUE
  const [wheelBankHolder, setWheelBankHolder] = useState("");
  const [wheelBankName, setWheelBankName] = useState("");
  const [wheelBankIban, setWheelBankIban] = useState("");
  const [wheelBankBic, setWheelBankBic] = useState("");
  const [wheelBankInstructions, setWheelBankInstructions] = useState("");
  const [wheelActive, setWheelActive] = useState(true);
  const [wheelSettingsLoading, setWheelSettingsLoading] = useState(false);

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

  // CHARGER LES DEMANDES D'ACHAT DE TOURS
  const loadWheelPurchases = async () => {
    setWheelPurchaseLoading(true);
    try {
      const response = await fetch("/api/admin/bank-settings", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        cache: "no-store",
        body: JSON.stringify({ action: "roue_achats_list", password }),
      });
      const result = await response.json().catch(() => null);
      if (!response.ok || !result?.success) {
        throw new Error(result?.error || `Impossible de charger les achats (HTTP ${response.status}).`);
      }
      setWheelPurchases(Array.isArray(result.achats) ? result.achats : []);
    } catch (error: any) {
      setMessage(error?.message || "Erreur lors du chargement des achats de tours.");
    } finally {
      setWheelPurchaseLoading(false);
    }
  };

  // VALIDER OU REFUSER UNE DEMANDE DE TOURS
  const updateWheelPurchase = async (purchase: any, decision: "validate" | "refuse") => {
    const isValidation = decision === "validate";
    const prompt = isValidation
      ? `Confirmer la réception réelle de ${formatPrice(purchase.montant)} pour l'achat de ${purchase.nombre_tours} tours ?\n\nLes tours seront crédités immédiatement au client.`
      : `Refuser la demande d'achat de ${purchase.nombre_tours} tours ? Aucun tour ne sera crédité.`;
    if (!window.confirm(prompt)) return;

    setWheelPurchaseLoading(true);
    setMessage("");
    try {
      const response = await fetch("/api/admin/bank-settings", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({
          action: isValidation ? "roue_achat_validate" : "roue_achat_refuse",
          password,
          id: purchase.id,
          noteAdmin: wheelAdminNote.trim(),
        }),
      });
      const result = await response.json().catch(() => null);
      if (!response.ok || !result?.success) {
        throw new Error(result?.error || "Impossible de traiter cette demande.");
      }
      setMessage(isValidation
        ? `Virement confirmé : ${purchase.nombre_tours} tours crédités au client.`
        : "Demande refusée. Aucun tour n'a été crédité.");
      setWheelAdminNote("");
      await loadWheelPurchases();
    } catch (error: any) {
      setMessage(error?.message || "Erreur lors du traitement de l'achat de tours.");
    } finally {
      setWheelPurchaseLoading(false);
    }
  };

  // CHARGER LES AVIS CLIENTS
  const loadReviews = async () => {
    const response = await fetch("/api/admin/bank-settings", {
      method: "POST",
      headers: { "Content-Type": "application/json" },
      cache: "no-store",
      body: JSON.stringify({ action: "avis_list", password }),
    });

    const result = await response.json();

    if (!response.ok || !result.success) {
      throw new Error(
        result.error || "Impossible de charger les avis."
      );
    }

    setReviews(result.avis || []);
  };

  // PUBLIER OU REFUSER UN AVIS
  const updateReviewStatus = async (
    review: any,
    statut: "publie" | "refuse"
  ) => {
    const actionLabel = statut === "publie" ? "publier" : "refuser";

    if (
      !window.confirm(
        `Confirmer que tu veux ${actionLabel} l’avis de ${review.nom_affiche} ?`
      )
    ) {
      return;
    }

    setLoading(true);
    setMessage("");

    try {
      const response = await fetch("/api/admin/bank-settings", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({
          action: "avis_update",
          password,
          id: review.id,
          statut,
        }),
      });

      const result = await response.json();

      if (!response.ok || !result.success) {
        throw new Error(
          result.error || "Impossible de modifier cet avis."
        );
      }

      setMessage(
        statut === "publie"
          ? "Avis publié sur le site."
          : "Avis refusé."
      );

      await Promise.all([loadReviews(), loadPromotions()]);
    } catch (error: any) {
      setMessage(
        error.message || "Erreur lors de la modification de l’avis."
      );
    } finally {
      setLoading(false);
    }
  };

  // CHARGER / ACTUALISER LES PROMOTIONS
  const loadPromotions = async () => {
    setPromotionLoading(true);
    setMessage("");

    try {
      const response = await fetch("/api/admin/bank-settings", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        cache: "no-store",
        body: JSON.stringify({
          action: "promotions_list",
          password,
        }),
      });

      const result = await response.json().catch(() => null);

      if (!response.ok || !result?.success) {
        throw new Error(
          result?.error ||
            `Impossible de charger les promotions (HTTP ${response.status}).`
        );
      }

      setPromotions(Array.isArray(result.promotions) ? result.promotions : []);
      setMessage("Liste des promotions actualisée.");
    } catch (error: any) {
      console.error("Erreur chargement promotions :", error);
      setMessage(
        error?.message || "Erreur lors de l'actualisation des promotions."
      );
    } finally {
      setPromotionLoading(false);
    }
  };

  // CRÉER UNE PROMOTION
  const createPromotion = async () => {
    if (
      !promotionVehicleId ||
      !promotionName.trim() ||
      !promotionValue ||
      !promotionEnd
    ) {
      setMessage("Complète tous les champs de la promotion.");
      return;
    }

    const numericValue = Number(promotionValue);
    const endDate = new Date(promotionEnd);
    const startDate = new Date();

    if (!Number.isFinite(numericValue) || numericValue <= 0) {
      setMessage("La valeur de la remise doit être supérieure à zéro.");
      return;
    }

    if (promotionType === "pourcentage" && numericValue > 100) {
      setMessage("Une remise en pourcentage ne peut pas dépasser 100 %. ");
      return;
    }

    if (
      Number.isNaN(startDate.getTime()) ||
      Number.isNaN(endDate.getTime()) ||
      endDate <= startDate
    ) {
      setMessage("La date de fin doit être postérieure à la date de début.");
      return;
    }

    setPromotionLoading(true);
    setMessage("");

    try {
      const response = await fetch("/api/admin/bank-settings", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({
          action: "promotion_create",
          password,
          vehicleId: Number(promotionVehicleId),
          campaignName: promotionName.trim(),
          discountType: promotionType,
          discountValue: numericValue,
          endsAt: endDate.toISOString(),
        }),
      });

      const responseText = await response.text();
      let result: any;
      try {
        result = responseText ? JSON.parse(responseText) : null;
      } catch {
        throw new Error(
          `Réponse invalide du serveur (HTTP ${response.status}). ${responseText.slice(0, 300)}`
        );
      }

      if (!response.ok || !result?.success) {
        throw new Error(
          result?.error || `Échec de création (HTTP ${response.status}).`
        );
      }

      setMessage("Promotion créée avec succès.");
      setPromotionValue("");
      await loadPromotions();
    } catch (error: any) {
      setMessage(error.message || "Erreur lors de la création.");
    } finally {
      setPromotionLoading(false);
    }
  };

  // ACTIVER OU DÉSACTIVER UNE PROMOTION
  const togglePromotion = async (promotion: any) => {
    setPromotionLoading(true);

    try {
      const response = await fetch("/api/admin/bank-settings", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({
          action: "promotion_toggle",
          password,
          id: promotion.id,
          isActive: !promotion.est_actif,
        }),
      });

      const result = await response.json();

      if (!response.ok || !result.success) {
        throw new Error(
          result.error || "Impossible de modifier la promotion."
        );
      }

      await loadPromotions();
    } catch (error: any) {
      setMessage(error.message || "Erreur de modification.");
    } finally {
      setPromotionLoading(false);
    }
  };

  // SUPPRIMER UNE PROMOTION
  const deletePromotion = async (promotion: any) => {
    if (
      !window.confirm(
        "Supprimer définitivement cette promotion ?"
      )
    ) {
      return;
    }

    setPromotionLoading(true);

    try {
      const response = await fetch("/api/admin/bank-settings", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({
          action: "promotion_delete",
          password,
          id: promotion.id,
        }),
      });

      const result = await response.json();

      if (!response.ok || !result.success) {
        throw new Error(
          result.error || "Impossible de supprimer la promotion."
        );
      }

      await loadPromotions();
      setMessage("Promotion supprimée.");
    } catch (error: any) {
      setMessage(error.message || "Erreur de suppression.");
    } finally {
      setPromotionLoading(false);
    }
  };

  // ==========================================
  // GESTION DES CAMPAGNES SAISONNIÈRES
  // ==========================================
  const resetCampaignForm = () => {
    setCampaignEditingId(null); setCampaignName(""); setCampaignTheme("noel");
    setCampaignTitle(""); setCampaignSubtitle(""); setCampaignDescription("");
    setCampaignImage(""); setCampaignButtonText("Découvrir les offres");
    setCampaignButtonLink("/vehicules"); setCampaignStart(""); setCampaignEnd("");
  };

  const campaignRequest = async (action: string, extra: any = {}) => {
    const response = await fetch("/api/admin/bank-settings", {
      method: "POST", headers: { "Content-Type": "application/json" }, cache: "no-store",
      body: JSON.stringify({ action, password, ...extra }),
    });
    const result = await response.json().catch(() => null);
    if (!response.ok || !result?.success) throw new Error(result?.error || `Erreur serveur HTTP ${response.status}`);
    return result;
  };

  const loadCampaigns = async () => {
    setCampaignLoading(true);
    try {
      const result = await campaignRequest("homepage_campaigns_list");
      setCampaigns(Array.isArray(result.campaigns) ? result.campaigns : []);
    } catch (error: any) {
      setMessage(error.message || "Impossible de charger les campagnes.");
    } finally { setCampaignLoading(false); }
  };

  const saveCampaign = async () => {
    if (!campaignName.trim() || !campaignTitle.trim() || !campaignButtonText.trim() || !campaignButtonLink.trim()) {
      setMessage("Le nom, le titre et le bouton de la campagne sont obligatoires."); return;
    }
    if (campaignStart && campaignEnd && new Date(campaignStart) >= new Date(campaignEnd)) {
      setMessage("La date de fin doit être postérieure à la date de début."); return;
    }
    const slug = campaignName.normalize("NFD").replace(/[\u0300-\u036f]/g, "").toLowerCase().replace(/[^a-z0-9]+/g, "-").replace(/^-|-$/g, "");
    const campaignData = {
      name: campaignName.trim(), slug, theme: campaignTheme, title: campaignTitle.trim(),
      subtitle: campaignSubtitle.trim(), description: campaignDescription.trim(),
      imageUrl: campaignImage.trim(), buttonText: campaignButtonText.trim(), buttonLink: campaignButtonLink.trim(),
      startsAt: campaignStart ? new Date(campaignStart).toISOString() : null,
      endsAt: campaignEnd ? new Date(campaignEnd).toISOString() : null,
    };
    setCampaignLoading(true); setMessage("");
    try {
      if (campaignEditingId !== null) {
        await campaignRequest("homepage_campaign_update", { id: campaignEditingId, ...campaignData });
        setMessage("Campagne modifiée avec succès.");
      } else {
        await campaignRequest("homepage_campaign_create", campaignData);
        setMessage("Campagne créée avec succès. Elle est enregistrée mais reste désactivée.");
      }
      resetCampaignForm(); await loadCampaigns();
    } catch (error: any) {
      setMessage(error.message || "Erreur lors de l'enregistrement de la campagne.");
    } finally { setCampaignLoading(false); }
  };

  const editCampaign = (campaign: any) => {
    setCampaignEditingId(Number(campaign.id)); setCampaignName(campaign.name || "");
    setCampaignTheme(campaign.theme || "custom"); setCampaignTitle(campaign.title || "");
    setCampaignSubtitle(campaign.subtitle || ""); setCampaignDescription(campaign.description || "");
    setCampaignImage(campaign.image_url || ""); setCampaignButtonText(campaign.button_text || "Découvrir les offres");
    setCampaignButtonLink(campaign.button_link || "/vehicules");
    setCampaignStart(campaign.starts_at ? new Date(campaign.starts_at).toISOString().slice(0, 16) : "");
    setCampaignEnd(campaign.ends_at ? new Date(campaign.ends_at).toISOString().slice(0, 16) : "");
    window.scrollTo({ top: 0, behavior: "smooth" }); setMessage("Modification de la campagne sélectionnée.");
  };

  const toggleCampaign = async (campaign: any) => {
    const activate = !campaign.is_active;
    if (activate && !window.confirm("Activer cette campagne sur la page d'accueil ? Les autres campagnes seront désactivées.")) return;
    setCampaignLoading(true);
    try {
      await campaignRequest("homepage_campaign_toggle", { id: campaign.id, isActive: activate });
      setMessage(activate ? "Campagne activée sur la page d'accueil." : "Campagne désactivée.");
      await loadCampaigns();
    } catch (error: any) { setMessage(error.message || "Impossible de modifier cette campagne."); }
    finally { setCampaignLoading(false); }
  };

  const deleteCampaign = async (campaign: any) => {
    if (!window.confirm(`Supprimer définitivement la campagne « ${campaign.name} » ?`)) return;
    setCampaignLoading(true);
    try {
      await campaignRequest("homepage_campaign_delete", { id: campaign.id });
      if (campaignEditingId === Number(campaign.id)) resetCampaignForm();
      setMessage("Campagne supprimée."); await loadCampaigns();
    } catch (error: any) { setMessage(error.message || "Impossible de supprimer cette campagne."); }
    finally { setCampaignLoading(false); }
  };

  // CHARGER LES PARAMÈTRES BANCAIRES PROPRES À LA ROUE
  const loadWheelSettings = async () => {
    const response = await fetch("/api/admin/bank-settings", {
      method: "POST",
      headers: { "Content-Type": "application/json" },
      cache: "no-store",
      body: JSON.stringify({
        action: "roue_settings_get",
        password,
      }),
    });

    const result = await response.json().catch(() => null);

    if (!response.ok || !result?.success) {
      throw new Error(
        result?.error || "Impossible de charger les paramètres de la roue."
      );
    }

    const settings = result.settings || {};
    setWheelBankHolder(settings.titulaire || "");
    setWheelBankName(settings.banque || "");
    setWheelBankIban(settings.iban || "");
    setWheelBankBic(settings.bic || "");
    setWheelBankInstructions(settings.instructions || "");
    setWheelActive(settings.roue_active !== false);
  };

  // ENREGISTRER LES PARAMÈTRES BANCAIRES DE LA ROUE
  const saveWheelSettings = async () => {
    if (
      (wheelBankHolder.trim() || wheelBankName.trim() || wheelBankIban.trim()) &&
      (!wheelBankHolder.trim() || !wheelBankName.trim() || !wheelBankIban.trim())
    ) {
      setMessage(
        "Pour le compte bancaire de la roue, le titulaire, la banque et l'IBAN sont obligatoires."
      );
      return;
    }

    if (!password) {
      setMessage("Reconnecte-toi pour enregistrer les paramètres de la roue.");
      setAuthenticated(false);
      return;
    }

    setWheelSettingsLoading(true);
    setMessage("");

    try {
      const response = await fetch("/api/admin/bank-settings", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({
          action: "roue_settings_save",
          password,
          titulaire: wheelBankHolder,
          banque: wheelBankName,
          iban: wheelBankIban,
          bic: wheelBankBic,
          instructions: wheelBankInstructions,
          roue_active: wheelActive,
        }),
      });

      const result = await response.json().catch(() => null);

      if (!response.ok || !result?.success) {
        if (response.status === 401) setAuthenticated(false);
        throw new Error(
          result?.error || "Impossible d'enregistrer les paramètres de la roue."
        );
      }

      setWheelActive(result.settings?.roue_active !== false);
      setMessage("Les paramètres bancaires de la roue ont été enregistrés.");
    } catch (error: any) {
      setMessage(error?.message || "Erreur lors de l'enregistrement de la roue.");
    } finally {
      setWheelSettingsLoading(false);
    }
  };

  // AFFICHER OU MASQUER LA ROUE SUR LE SITE
  const toggleWheelVisibility = async () => {
    if (!password) {
      setMessage("Reconnecte-toi pour modifier la visibilité de la roue.");
      setAuthenticated(false);
      return;
    }

    const nextActive = !wheelActive;
    setWheelSettingsLoading(true);
    setMessage("");

    try {
      const response = await fetch("/api/admin/bank-settings", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({
          action: "roue_settings_toggle",
          password,
          roue_active: nextActive,
        }),
      });

      const result = await response.json().catch(() => null);

      if (!response.ok || !result?.success) {
        if (response.status === 401) setAuthenticated(false);
        throw new Error(
          result?.error || "Impossible de modifier la visibilité de la roue."
        );
      }

      setWheelActive(result.settings?.roue_active === true);
      setMessage(
        result.message ||
          (nextActive ? "La roue est maintenant visible." : "La roue est masquée.")
      );
    } catch (error: any) {
      setMessage(error?.message || "Erreur lors du changement de visibilité.");
    } finally {
      setWheelSettingsLoading(false);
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

      await Promise.all([
        loadReviews(),
        loadPromotions(),
        loadCampaigns(),
        loadWheelPurchases(),
        loadWheelSettings(),
      ]);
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

  // CHANGER LA DISPONIBILITÉ D'UN VÉHICULE
  const setVehicleAvailability = async (
    vehicle: any,
    newAvailability: "Disponible" | "Réservé" | "Vendu"
  ) => {
    if (loading) return;

    const confirmed = window.confirm(
      `Confirmer le changement du statut de ${vehicle.marque || "ce véhicule"} ${vehicle.modèle || ""} vers « ${newAvailability} » ?`
    );
    if (!confirmed) return;

    setLoading(true);
    setMessage("");

    try {
      const { data, error } = await supabase
        .from("Véhicules")
        .update({ disponibilité: newAvailability })
        .eq("id", vehicle.id)
        .select("id, disponibilité")
        .maybeSingle();

      if (error) throw error;

      if (!data) {
        throw new Error(
          "Aucune ligne n'a été modifiée. Vérifie l'identifiant du véhicule et les règles RLS/policies de la table « Véhicules » dans Supabase."
        );
      }

      setVehicles((previous) =>
        previous.map((item) =>
          item.id === vehicle.id
            ? { ...item, disponibilité: data.disponibilité || newAvailability }
            : item
        )
      );

      setMessage(
        `${vehicle.marque || "Véhicule"} ${vehicle.modèle || ""} : statut enregistré comme « ${newAvailability} ».`
      );
    } catch (error: any) {
      console.error("Erreur changement disponibilité véhicule :", error);
      setMessage(
        "Impossible de modifier le statut : " +
          (error?.message || "Erreur inconnue.")
      );
    } finally {
      setLoading(false);
    }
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

      {/* ACHATS DE TOURS DE LA ROUE */}
      <div className="mb-8 bg-white p-6 rounded border shadow-sm">
        <div className="flex flex-wrap items-center justify-between gap-3 mb-5">
          <div>
            <h2 className="text-xl font-semibold">Achats de tours de la roue ({wheelPurchases.length})</h2>
            <p className="text-sm text-gray-600 mt-1">Vérifie l'arrivée effective du virement avant de valider. La validation crédite automatiquement les tours.</p>
          </div>
          <button
            type="button"
            onClick={loadWheelPurchases}
            disabled={wheelPurchaseLoading}
            className="bg-gray-800 text-white px-4 py-2 rounded text-sm disabled:opacity-50"
          >
            {wheelPurchaseLoading ? "Actualisation..." : "Actualiser les achats"}
          </button>
        </div>

        <div className="mb-5">
          <label className="block text-sm font-medium mb-1">Note administrateur (facultative)</label>
          <input
            className={inputClass}
            value={wheelAdminNote}
            onChange={(e) => setWheelAdminNote(e.target.value)}
            maxLength={1000}
            placeholder="Ex. Virement reçu et vérifié"
          />
          <p className="text-xs text-gray-500 mt-1">Cette note sera associée à la prochaine demande traitée.</p>
        </div>

        {wheelPurchases.length === 0 ? (
          <p className="text-sm text-gray-600">Aucune demande d'achat de tours pour le moment.</p>
        ) : (
          <div className="space-y-4">
            {wheelPurchases.map((purchase) => {
              // Le lien temporaire est généré côté serveur pour le bucket privé roue-preuves.
              const proofUrl = purchase.preuve_url || "";
              const pending = purchase.statut === "en_attente";
              return (
                <div key={purchase.id} className="border rounded-lg p-4">
                  <div className="flex flex-wrap justify-between gap-3">
                    <div>
                      <p className="font-semibold">Demande #{purchase.id} — Pack {purchase.pack_code}</p>
                      <p className="text-sm text-gray-700">{purchase.nombre_tours} tours · <strong>{formatPrice(purchase.montant)}</strong></p>
                      <p className="text-sm text-gray-600">WhatsApp : {purchase.telephone_whatsapp || "Non renseigné"}</p>
                      <p className="text-sm text-gray-600">E-mail : {purchase.email || "Non renseigné"}</p>
                      <p className="text-xs text-gray-500 mt-1">Participant : {purchase.participant_id || "Non renseigné"}</p>
                      <p className="text-xs text-gray-500">Demande : {purchase.created_at ? new Date(purchase.created_at).toLocaleString("fr-FR") : "Date inconnue"}</p>
                    </div>
                    <div className="text-right">
                      <span className={`inline-block text-xs font-semibold px-3 py-1 rounded-full ${purchase.statut === "valide" ? "bg-green-100 text-green-800" : purchase.statut === "refuse" ? "bg-red-100 text-red-800" : "bg-amber-100 text-amber-800"}`}>
                        {purchase.statut === "valide" ? "Validé" : purchase.statut === "refuse" ? "Refusé" : "En attente"}
                      </span>
                      {purchase.validated_at && <p className="text-xs text-gray-500 mt-2">Traité le {new Date(purchase.validated_at).toLocaleString("fr-FR")}</p>}
                    </div>
                  </div>
                  {proofUrl && (
                    <p className="mt-3"><a href={proofUrl} target="_blank" rel="noreferrer" className="text-blue-700 underline text-sm">Voir le justificatif de virement</a></p>
                  )}
                  {purchase.note_admin && <p className="text-sm text-gray-600 mt-2">Note : {purchase.note_admin}</p>}
                  {pending && (
                    <div className="flex flex-wrap gap-2 mt-4">
                      <button type="button" onClick={() => updateWheelPurchase(purchase, "validate")} disabled={wheelPurchaseLoading} className="bg-green-700 text-white px-4 py-2 rounded text-sm disabled:opacity-50">Valider le virement et créditer</button>
                      <button type="button" onClick={() => updateWheelPurchase(purchase, "refuse")} disabled={wheelPurchaseLoading} className="bg-red-600 text-white px-4 py-2 rounded text-sm disabled:opacity-50">Refuser la demande</button>
                    </div>
                  )}
                </div>
              );
            })}
          </div>
        )}
      </div>

      {/* GESTION DES AVIS CLIENTS */}
      <div className="mb-8 bg-white p-6 rounded border shadow-sm">
        <div className="flex flex-wrap items-center justify-between gap-3 mb-5">
          <h2 className="text-xl font-semibold">
            Avis clients ({reviews.length})
          </h2>

          <button
            onClick={loadReviews}
            disabled={loading}
            className="bg-gray-800 text-white px-4 py-2 rounded text-sm disabled:opacity-50"
          >
            Actualiser les avis
          </button>
        </div>

        {reviews.length === 0 ? (
          <p className="text-sm text-gray-600">
            Aucun avis à afficher.
          </p>
        ) : (
          <div className="space-y-4">
            {reviews.map((review) => (
              <div key={review.id} className="border rounded-lg p-4">
                <div className="flex flex-wrap justify-between gap-2">
                  <div>
                    <p className="font-semibold">
                      {review.nom_affiche || "Client"}
                    </p>
                    <p className="text-amber-500">
                      {"★".repeat(
                        Math.max(
                          0,
                          Math.min(5, Number(review.note) || 0)
                        )
                      )}
                      {"☆".repeat(
                        5 -
                          Math.max(
                            0,
                            Math.min(5, Number(review.note) || 0)
                          )
                      )}
                    </p>
                  </div>

                  <span
                    className={`text-xs font-semibold px-3 py-1 rounded-full ${
                      review.statut === "publie"
                        ? "bg-green-100 text-green-800"
                        : review.statut === "refuse"
                          ? "bg-red-100 text-red-800"
                          : "bg-amber-100 text-amber-800"
                    }`}
                  >
                    {review.statut === "publie"
                      ? "Publié"
                      : review.statut === "refuse"
                        ? "Refusé"
                        : "En attente"}
                  </span>
                </div>

                <p className="text-sm text-gray-700 mt-3 whitespace-pre-wrap">
                  {review.commentaire}
                </p>

                <div className="flex flex-wrap gap-2 mt-4">
                  {review.statut !== "publie" && (
                    <button
                      onClick={() =>
                        updateReviewStatus(review, "publie")
                      }
                      disabled={loading}
                      className="bg-green-700 text-white px-4 py-2 rounded text-sm disabled:opacity-50"
                    >
                      Publier
                    </button>
                  )}

                  {review.statut !== "refuse" && (
                    <button
                      onClick={() =>
                        updateReviewStatus(review, "refuse")
                      }
                      disabled={loading}
                      className="bg-red-600 text-white px-4 py-2 rounded text-sm disabled:opacity-50"
                    >
                      Refuser
                    </button>
                  )}
                </div>
              </div>
            ))}
          </div>
        )}
      </div>

      {/* GESTION DES PROMOTIONS */}
      <div className="mb-8 bg-white p-6 rounded border shadow-sm">
        <div className="flex flex-wrap items-center justify-between gap-3 mb-5">
          <div>
            <h2 className="text-xl font-semibold">
              Gestion des promotions ({promotions.length})
            </h2>
            <p className="text-sm text-gray-600 mt-1">
              Choisis un véhicule, définis sa remise et sa période de validité.
            </p>
          </div>

          <button
            type="button"
            onClick={loadPromotions}
            disabled={promotionLoading}
            className="bg-gray-800 text-white px-4 py-2 rounded text-sm disabled:opacity-50"
          >
            Actualiser les promotions
          </button>
        </div>

        <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
          <div className="md:col-span-2">
            <label className="block text-sm font-medium mb-1">
              Véhicule à promouvoir
            </label>
            <select
              className={inputClass}
              value={promotionVehicleId}
              onChange={(e) => setPromotionVehicleId(e.target.value)}
            >
              <option value="">Sélectionner un véhicule</option>
              {vehicles.map((vehicle) => (
                <option key={vehicle.id} value={vehicle.id}>
                  {vehicle.marque} {vehicle.modèle} — {formatPrice(vehicle.prix)}
                </option>
              ))}
            </select>
          </div>

          <div className="md:col-span-2">
            <label className="block text-sm font-medium mb-1">
              Nom de la campagne
            </label>
            <input
              className={inputClass}
              value={promotionName}
              onChange={(e) => setPromotionName(e.target.value)}
              placeholder="Ex. Noël, Black Friday, Offre spéciale"
            />
          </div>

          <div>
            <label className="block text-sm font-medium mb-1">
              Type de remise
            </label>
            <select
              className={inputClass}
              value={promotionType}
              onChange={(e) => setPromotionType(e.target.value)}
            >
              <option value="pourcentage">Pourcentage (%)</option>
              <option value="euros">Montant fixe (€)</option>
            </select>
          </div>

          <div>
            <label className="block text-sm font-medium mb-1">
              Valeur de la remise
            </label>
            <input
              className={inputClass}
              type="number"
              min="0.01"
              max={promotionType === "pourcentage" ? "100" : undefined}
              step="0.01"
              value={promotionValue}
              onChange={(e) => setPromotionValue(e.target.value)}
              placeholder={
                promotionType === "pourcentage" ? "Ex. 10" : "Ex. 500"
              }
            />
          </div>

          <div>
            <p className="text-sm font-medium mb-1">
              Début de la promotion
            </p>
            <p className="text-sm text-gray-600 rounded border p-3">
              Dès la création de la promotion
            </p>
          </div>

          <div>
            <label className="block text-sm font-medium mb-1">
              Fin de la promotion
            </label>
            <input
              className={inputClass}
              type="datetime-local"
              value={promotionEnd}
              onChange={(e) => setPromotionEnd(e.target.value)}
            />
          </div>
        </div>

        <button
          type="button"
          onClick={createPromotion}
          disabled={promotionLoading}
          className="mt-4 bg-red-600 text-white px-6 py-3 rounded font-semibold disabled:opacity-50"
        >
          {promotionLoading ? "Enregistrement..." : "Créer la promotion"}
        </button>

        {message && (
          <p
            role="status"
            aria-live="polite"
            className="mt-3 rounded border border-gray-300 bg-gray-50 p-3 text-sm font-medium break-words"
          >
            {message}
          </p>
        )}

        <div className="mt-7 space-y-3">
          <h3 className="font-semibold">
            Promotions enregistrées
          </h3>

          {promotions.length === 0 ? (
            <p className="text-sm text-gray-600">
              Aucune promotion enregistrée.
            </p>
          ) : (
            promotions.map((promotion) => {
              const vehicle = vehicles.find(
                (item) =>
                  Number(item.id) === Number(promotion.id_véhicule)
              );

              const dateStart = "Dès sa création";

              const dateEnd = promotion.ends_at
                ? new Date(promotion.ends_at).toLocaleString("fr-FR")
                : "—";

              return (
                <div
                  key={promotion.id}
                  className="border rounded-lg p-4 flex flex-wrap items-center justify-between gap-3"
                >
                  <div>
                    <p className="font-semibold">
                      {promotion.nom_de_la_campagne || "Promotion"}
                    </p>

                    <p className="text-sm text-gray-700">
                      {vehicle
                        ? `${vehicle.marque} ${vehicle.modèle}`
                        : `Véhicule #${promotion.id_véhicule}`}
                    </p>

                    <p className="text-sm text-red-600 font-semibold">
                      -{promotion.valeur_de_remise}
                      {promotion.type_de_remise === "pourcentage"
                        ? "%"
                        : " €"}
                    </p>

                    <p className="text-xs text-gray-500">
                      Du {dateStart} au {dateEnd}
                    </p>

                    <span
                      className={`inline-block mt-2 text-xs px-2 py-1 rounded ${
                        promotion.est_actif
                          ? "bg-green-100 text-green-800"
                          : "bg-gray-100 text-gray-700"
                      }`}
                    >
                      {promotion.est_actif ? "Activée" : "Désactivée"}
                    </span>
                  </div>

                  <div className="flex gap-2">
                    <button
                      onClick={() => togglePromotion(promotion)}
                      disabled={promotionLoading}
                      className="bg-blue-600 text-white px-3 py-2 rounded text-sm disabled:opacity-50"
                    >
                      {promotion.est_actif ? "Désactiver" : "Activer"}
                    </button>

                    <button
                      onClick={() => deletePromotion(promotion)}
                      disabled={promotionLoading}
                      className="bg-red-600 text-white px-3 py-2 rounded text-sm disabled:opacity-50"
                    >
                      Supprimer
                    </button>
                  </div>
                </div>
              );
            })
          )}
        </div>
      </div>

      {/* CAMPAGNES SAISONNIÈRES */}
      <div className="mb-8 bg-white p-6 rounded border shadow-sm">
        <div className="flex flex-wrap justify-between items-center gap-3 mb-5">
          <div><h2 className="text-xl font-semibold">Campagnes saisonnières ({campaigns.length})</h2><p className="text-sm text-gray-600 mt-1">Prépare les visuels et les messages des événements commerciaux.</p></div>
          <button type="button" onClick={loadCampaigns} disabled={campaignLoading} className="bg-gray-800 text-white px-4 py-2 rounded text-sm disabled:opacity-50">Actualiser les campagnes</button>
        </div>
        <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
          <div><label className="block text-sm font-medium mb-1">Nom de la campagne *</label><input className={inputClass} value={campaignName} onChange={(e) => setCampaignName(e.target.value)} placeholder="Ex. Noël MONKEY CAR" /></div>
          <div><label className="block text-sm font-medium mb-1">Thème</label><select className={inputClass} value={campaignTheme} onChange={(e) => setCampaignTheme(e.target.value)}><option value="noel">Noël</option><option value="saint-valentin">Saint-Valentin</option><option value="paques">Pâques</option><option value="ete">Été</option><option value="black-friday">Black Friday</option><option value="custom">Personnalisé</option></select></div>
          <div className="md:col-span-2"><label className="block text-sm font-medium mb-1">Grand titre *</label><input className={inputClass} value={campaignTitle} onChange={(e) => setCampaignTitle(e.target.value)} placeholder="Ex. Les offres de Noël arrivent chez MONKEY CAR !" /></div>
          <div className="md:col-span-2"><label className="block text-sm font-medium mb-1">Sous-titre</label><input className={inputClass} value={campaignSubtitle} onChange={(e) => setCampaignSubtitle(e.target.value)} placeholder="Une nouvelle saison, une nouvelle liberté." /></div>
          <div className="md:col-span-2"><label className="block text-sm font-medium mb-1">Description</label><textarea className={inputClass} rows={3} value={campaignDescription} onChange={(e) => setCampaignDescription(e.target.value)} placeholder="Présente ici les avantages de la campagne." /></div>
          <div className="md:col-span-2"><label className="block text-sm font-medium mb-1">Adresse de l'image</label><input className={inputClass} value={campaignImage} onChange={(e) => setCampaignImage(e.target.value)} placeholder="/images/campagnes/noel.jpg ou https://..." /><p className="text-xs text-gray-500 mt-1">Tu peux utiliser une image déjà présente dans le dossier public.</p></div>
          <div><label className="block text-sm font-medium mb-1">Texte du bouton</label><input className={inputClass} value={campaignButtonText} onChange={(e) => setCampaignButtonText(e.target.value)} /></div>
          <div><label className="block text-sm font-medium mb-1">Lien du bouton</label><input className={inputClass} value={campaignButtonLink} onChange={(e) => setCampaignButtonLink(e.target.value)} placeholder="/vehicules ou /promotions" /></div>
          <div><label className="block text-sm font-medium mb-1">Début de la campagne</label><input className={inputClass} type="datetime-local" value={campaignStart} onChange={(e) => setCampaignStart(e.target.value)} /></div>
          <div><label className="block text-sm font-medium mb-1">Fin de la campagne</label><input className={inputClass} type="datetime-local" value={campaignEnd} onChange={(e) => setCampaignEnd(e.target.value)} /></div>
        </div>
        <div className="flex flex-wrap gap-3 mt-5">
          <button type="button" onClick={saveCampaign} disabled={campaignLoading} className="bg-red-600 text-white px-6 py-3 rounded font-semibold disabled:opacity-50">{campaignLoading ? "Enregistrement..." : campaignEditingId !== null ? "Enregistrer les modifications" : "Créer la campagne"}</button>
          {campaignEditingId !== null && <button type="button" onClick={resetCampaignForm} className="bg-gray-200 text-gray-800 px-5 py-3 rounded">Annuler la modification</button>}
        </div>
        <div className="mt-8 space-y-3">
          <h3 className="font-semibold">Campagnes enregistrées</h3>
          {campaigns.length === 0 ? <p className="text-sm text-gray-600">Aucune campagne enregistrée pour le moment.</p> : campaigns.map((campaign) => (
            <div key={campaign.id} className="border rounded-lg p-4 flex flex-wrap items-center justify-between gap-4">
              <div className="min-w-0"><p className="font-semibold">{campaign.name}</p><p className="text-sm text-gray-700">{campaign.title}</p><p className="text-xs text-gray-500">Thème : {campaign.theme || "Personnalisé"}</p><span className={`inline-block mt-2 text-xs px-2 py-1 rounded ${campaign.is_active ? "bg-green-100 text-green-800" : "bg-gray-100 text-gray-700"}`}>{campaign.is_active ? "Activée" : "Désactivée"}</span></div>
              <div className="flex flex-wrap gap-2"><button type="button" onClick={() => editCampaign(campaign)} disabled={campaignLoading} className="bg-blue-600 text-white px-3 py-2 rounded text-sm disabled:opacity-50">Modifier</button><button type="button" onClick={() => toggleCampaign(campaign)} disabled={campaignLoading} className="bg-gray-800 text-white px-3 py-2 rounded text-sm disabled:opacity-50">{campaign.is_active ? "Désactiver" : "Activer"}</button><button type="button" onClick={() => deleteCampaign(campaign)} disabled={campaignLoading} className="bg-red-600 text-white px-3 py-2 rounded text-sm disabled:opacity-50">Supprimer</button></div>
            </div>
          ))}
        </div>
      </div>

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

      {/* PARAMÈTRES BANCAIRES ET VISIBILITÉ DE LA ROUE */}
      <div className="mb-8 bg-white p-6 rounded border shadow-sm">
        <div className="flex flex-wrap items-center justify-between gap-4 mb-3">
          <div>
            <h2 className="text-xl font-semibold">
              Paramètres de la roue – Banque et visibilité
            </h2>
            <p className="text-sm text-gray-600 mt-1">
              Ces coordonnées sont réservées aux achats de tours. Elles ne modifient pas le compte bancaire utilisé pour les voitures.
            </p>
          </div>
          <span
            className={`inline-flex items-center px-3 py-1 rounded-full text-sm font-semibold ${
              wheelActive
                ? "bg-green-100 text-green-800"
                : "bg-gray-100 text-gray-700"
            }`}
          >
            {wheelActive ? "Roue visible" : "Roue masquée"}
          </span>
        </div>

        <div className="mb-5 rounded-lg border p-4 flex flex-wrap items-center justify-between gap-3">
          <div>
            <p className="font-semibold">Visibilité de la roue sur le site</p>
            <p className="text-sm text-gray-600">
              Masquer la roue ne supprime ni les achats, ni les crédits, ni les données des clients.
            </p>
          </div>
          <button
            type="button"
            onClick={toggleWheelVisibility}
            disabled={wheelSettingsLoading || loading}
            className={`px-5 py-2 rounded font-semibold text-white disabled:opacity-50 ${
              wheelActive
                ? "bg-gray-700 hover:bg-gray-800"
                : "bg-green-700 hover:bg-green-800"
            }`}
          >
            {wheelSettingsLoading
              ? "Modification..."
              : wheelActive
                ? "Masquer la roue"
                : "Afficher la roue"}
          </button>
        </div>

        <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
          <div>
            <label className="block text-sm font-medium mb-1">
              Titulaire du compte de la roue
            </label>
            <input
              className={inputClass}
              placeholder="Nom du titulaire"
              value={wheelBankHolder}
              onChange={(e) => setWheelBankHolder(e.target.value)}
            />
          </div>

          <div>
            <label className="block text-sm font-medium mb-1">
              Banque de la roue
            </label>
            <input
              className={inputClass}
              placeholder="Nom de la banque"
              value={wheelBankName}
              onChange={(e) => setWheelBankName(e.target.value)}
            />
          </div>

          <div>
            <label className="block text-sm font-medium mb-1">
              IBAN de la roue
            </label>
            <input
              className={inputClass}
              placeholder="IBAN du compte réservé à la roue"
              value={wheelBankIban}
              onChange={(e) => setWheelBankIban(e.target.value)}
            />
          </div>

          <div>
            <label className="block text-sm font-medium mb-1">
              BIC / SWIFT de la roue
            </label>
            <input
              className={inputClass}
              placeholder="Code BIC ou SWIFT"
              value={wheelBankBic}
              onChange={(e) => setWheelBankBic(e.target.value)}
            />
          </div>

          <div className="md:col-span-2">
            <label className="block text-sm font-medium mb-1">
              Instructions de virement pour les achats de tours
            </label>
            <textarea
              className={inputClass}
              rows={4}
              placeholder="Instructions affichées aux clients lors de l'achat de tours..."
              value={wheelBankInstructions}
              onChange={(e) => setWheelBankInstructions(e.target.value)}
            />
          </div>
        </div>

        <button
          type="button"
          onClick={saveWheelSettings}
          disabled={wheelSettingsLoading || loading}
          className="mt-5 bg-red-600 text-white px-6 py-3 rounded hover:bg-red-700 disabled:opacity-50"
        >
          {wheelSettingsLoading
            ? "Enregistrement..."
            : "Enregistrer les paramètres de la roue"}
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
      <div className="mb-8 bg-white p-6 rounded border shadow-sm">
        <h2 className="text-xl font-semibold mb-5">
          {editingId ? "Modifier un véhicule" : "Ajouter un véhicule"}
        </h2>

        <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
          <div>
            <label className="block text-sm font-medium mb-1">
              Marque *
            </label>
            <input
              className={inputClass}
              placeholder="Ex : Aixam"
              value={marque}
              onChange={(e) => setMarque(e.target.value)}
            />
          </div>

          <div>
            <label className="block text-sm font-medium mb-1">
              Modèle *
            </label>
            <input
              className={inputClass}
              placeholder="Ex : City"
              value={modele}
              onChange={(e) => setModele(e.target.value)}
            />
          </div>

          <div>
            <label className="block text-sm font-medium mb-1">
              Année
            </label>
            <input
              type="number"
              className={inputClass}
              placeholder="2024"
              value={annee}
              onChange={(e) => setAnnee(e.target.value)}
            />
          </div>

          <div>
            <label className="block text-sm font-medium mb-1">
              Kilométrage
            </label>
            <input
              type="number"
              className={inputClass}
              placeholder="Ex : 15000"
              value={kilometrage}
              onChange={(e) => setKilometrage(e.target.value)}
            />
          </div>

          <div>
            <label className="block text-sm font-medium mb-1">
              Carburant
            </label>
            <input
              className={inputClass}
              placeholder="Diesel, électrique..."
              value={carburant}
              onChange={(e) => setCarburant(e.target.value)}
            />
          </div>

          <div>
            <label className="block text-sm font-medium mb-1">
              Transmission
            </label>
            <input
              className={inputClass}
              placeholder="Automatique"
              value={transmission}
              onChange={(e) => setTransmission(e.target.value)}
            />
          </div>

          <div>
            <label className="block text-sm font-medium mb-1">
              Prix (€) *
            </label>
            <input
              type="number"
              className={inputClass}
              placeholder="Ex : 8500"
              value={prix}
              onChange={(e) => setPrix(e.target.value)}
            />
          </div>

          <div>
            <label className="block text-sm font-medium mb-1">
              État
            </label>
            <select
              className={inputClass}
              value={condition}
              onChange={(e) => setCondition(e.target.value)}
            >
              <option value="Neuf">Neuf</option>
              <option value="Occasion">Occasion</option>
            </select>
          </div>

          <div>
            <label className="block text-sm font-medium mb-1">
              Disponibilité
            </label>
            <select
              className={inputClass}
              value={disponibilite}
              onChange={(e) => setDisponibilite(e.target.value)}
            >
              <option value="Disponible">Disponible</option>
              <option value="Réservé">Réservé</option>
              <option value="Vendu">Vendu</option>
            </select>
          </div>

          <div>
            <label className="block text-sm font-medium mb-1">
              Catégorie
            </label>
            <select
              className={inputClass}
              value={categorie}
              onChange={(e) => setCategorie(e.target.value)}
            >
              <option value="Citadine">Citadine</option>
              <option value="Coupé">Coupé</option>
              <option value="SUV">SUV</option>
              <option value="Utilitaire">Utilitaire</option>
              <option value="Autre">Autre</option>
            </select>
          </div>

          <div className="md:col-span-2">
            <label className="block text-sm font-medium mb-1">
              Description
            </label>
            <textarea
              className={inputClass}
              rows={4}
              placeholder="Description du véhicule..."
              value={description}
              onChange={(e) => setDescription(e.target.value)}
            />
          </div>

          <div className="md:col-span-2">
            <label className="block text-sm font-medium mb-1">
              Images (URLs séparées par des virgules)
            </label>
            <textarea
              className={inputClass}
              rows={3}
              placeholder="https://... , https://..."
              value={images}
              onChange={(e) => setImages(e.target.value)}
            />
          </div>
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

      {/* LISTE DES VÉHICULES */}
      <div className="mb-12">
        <h2 className="text-2xl font-semibold mb-4">
          Véhicules ({vehicles.length})
        </h2>

        {vehicles.length === 0 ? (
          <div className="bg-white p-5 rounded border">
            Aucun véhicule trouvé.
          </div>
        ) : (
          <div className="grid grid-cols-1 md:grid-cols-2 xl:grid-cols-3 gap-4">
            {vehicles.map((vehicle) => {
              const vehicleImages = parseImages(vehicle.images);

              return (
                <div
                  key={vehicle.id}
                  className="bg-white p-5 rounded border shadow-sm"
                >
                  {vehicleImages.length > 0 && (
                    <img
                      src={vehicleImages[0]}
                      alt={`${vehicle.marque} ${vehicle.modèle}`}
                      className="w-full h-48 object-cover rounded mb-4"
                    />
                  )}

                  <h3 className="font-bold text-lg">
                    {vehicle.marque} {vehicle.modèle}
                  </h3>

                  <p className="text-red-600 font-bold text-xl mt-2">
                    {formatPrice(vehicle.prix)}
                  </p>

                  <p className="text-sm text-gray-600 mt-2">
                    Année : {vehicle.année || "Non renseignée"}
                  </p>

                  <p className="text-sm text-gray-600">
                    Kilométrage : {vehicle.kilométrage || "Non renseigné"} km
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
                    Photos : {vehicleImages.length}
                  </p>

                  <div className="flex flex-wrap gap-2 mt-4">
                    {vehicle.disponibilité === "Disponible" && (
                      <button
                        type="button"
                        onClick={() =>
                          setVehicleAvailability(vehicle, "Réservé")
                        }
                        disabled={loading}
                        className="bg-orange-600 text-white px-4 py-2 rounded text-sm disabled:opacity-50"
                      >
                        Marquer réservé
                      </button>
                    )}

                    {vehicle.disponibilité === "Réservé" && (
                      <button
                        type="button"
                        onClick={() =>
                          setVehicleAvailability(vehicle, "Disponible")
                        }
                        disabled={loading}
                        className="bg-green-700 text-white px-4 py-2 rounded text-sm disabled:opacity-50"
                      >
                        Remettre disponible
                      </button>
                    )}

                    {vehicle.disponibilité !== "Vendu" && (
                      <button
                        type="button"
                        onClick={() =>
                          setVehicleAvailability(vehicle, "Vendu")
                        }
                        disabled={loading}
                        className="bg-gray-700 text-white px-4 py-2 rounded text-sm disabled:opacity-50"
                      >
                        Marquer vendu
                      </button>
                    )}

                    <button
                      onClick={() => editVehicle(vehicle)}
                      disabled={loading}
                      className="bg-blue-600 text-white px-4 py-2 rounded text-sm disabled:opacity-50"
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
              );
            })}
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
                  <div className="flex flex-wrap justify-between gap-3">
                    <div>
                      <h3 className="font-bold text-lg">
                        Commande {order.suivi || order.id}
                      </h3>
                      <p className="text-sm text-gray-600">
                        {order.nom || order.prenom || "Client"}
                      </p>
                      <p className="text-sm text-gray-600">
                        {order.email || ""}
                      </p>
                      <p className="text-sm text-gray-600">
                        {order.telephone || ""}
                      </p>
                    </div>

                    <div className="text-right">
                      <p className="font-bold text-xl">
                        {formatPrice(order.total)}
                      </p>
                      <p className="text-sm text-gray-600">
                        {getStatusLabel(order.statut)}
                      </p>
                    </div>
                  </div>

                  <div className="grid grid-cols-1 md:grid-cols-2 gap-3 mt-4 text-sm">
                    <p>
                      Montant à payer :{" "}
                      <strong>
                        {formatPrice(order.montant_a_payer)}
                      </strong>
                    </p>
                    <p>
                      Livraison :{" "}
                      <strong>
                        {formatPrice(order.frais_livraison)}
                      </strong>
                    </p>
                    <p>
                      Paiement :{" "}
                      <strong>
                        {getStatusLabel(order.statut_paiement)}
                      </strong>
                    </p>
                    <p>
                      Date :{" "}
                      <strong>
                        {order.created_at
                          ? new Date(order.created_at).toLocaleString("fr-FR")
                          : "Non renseignée"}
                      </strong>
                    </p>
                  </div>

                  {order.adresse_livraison && (
                    <p className="text-sm mt-3">
                      Adresse de livraison : {order.adresse_livraison}
                    </p>
                  )}

                  {order.date_livraison && (
                    <p className="text-sm mt-2">
                      Date souhaitée de livraison :{" "}
                      <strong>
                        {new Date(
                          order.date_livraison + "T12:00:00"
                        ).toLocaleDateString("fr-FR")}
                      </strong>
                    </p>
                  )}

                  {order.heure_livraison && (
                    <p className="text-sm">
                      Heure souhaitée de livraison :{" "}
                      <strong>{String(order.heure_livraison).slice(0, 5)}</strong>
                    </p>
                  )}

                  {order.pays && (
                    <p className="text-sm">
                      Pays : {order.pays}
                    </p>
                  )}

                  {order.articles && (
                    <div className="mt-4">
                      <p className="font-semibold mb-2">
                        Véhicules commandés
                      </p>
                      <pre className="text-xs bg-gray-50 p-3 rounded overflow-x-auto whitespace-pre-wrap">
                        {typeof order.articles === "string"
                          ? order.articles
                          : JSON.stringify(order.articles, null, 2)}
                      </pre>
                    </div>
                  )}

                  <div className="flex flex-wrap gap-2 mt-5">
                    {!paymentReceived &&
                      Number(order.montant_a_payer || 0) > 0 && (
                        <button
                          onClick={() => confirmPayment(order)}
                          disabled={loading}
                          className="bg-green-700 text-white px-4 py-2 rounded text-sm disabled:opacity-50"
                        >
                          Confirmer le virement
                        </button>
                      )}

                    {!orderInDelivery &&
                      !orderDelivered &&
                      (paymentReceived ||
                        Number(order.montant_a_payer || 0) <= 0) && (
                        <button
                          onClick={() =>
                            updateOrderStatus(order, "en_cours")
                          }
                          disabled={loading}
                          className="bg-blue-700 text-white px-4 py-2 rounded text-sm disabled:opacity-50"
                        >
                          Mettre en livraison
                        </button>
                      )}

                    {orderInDelivery && (
                      <button
                        onClick={() => updateOrderStatus(order, "livre")}
                        disabled={loading}
                        className="bg-green-700 text-white px-4 py-2 rounded text-sm disabled:opacity-50"
                      >
                        Marquer comme livré
                      </button>
                    )}
                  </div>

                  {order.statut_paiement === "justificatif_envoye" && (
                    <div className="mt-4">
                      <p className="font-semibold mb-2">
                        Justificatif de paiement
                      </p>

                      {files
                        .filter((file) =>
                          file.name.includes(String(order.suivi))
                        )
                        .map((file) => (
                          <a
                            key={file.id || file.name}
                            href={getPublicUrl(file.name)}
                            target="_blank"
                            rel="noreferrer"
                            className="text-blue-700 underline text-sm block"
                          >
                            Voir le justificatif
                          </a>
                        ))}
                    </div>
                  )}
                </div>
              );
            })}
          </div>
        )}
      </div>
    </div>
  );
}
