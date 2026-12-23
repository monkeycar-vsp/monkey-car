
"use client";

import { Suspense, useEffect, useState } from "react";
import { useSearchParams } from "next/navigation";
import { supabase } from "@/lib/supabase";

type Order = {
  nom: string;
  suivi: string;
  total: number;
  total_vehicules: number;
  frais_livraison: number;
  montant_a_payer: number;
  montant_a_payer_livraison: number;
  mode_paiement: string;
  pays_livraison: string | null;
  adresse_livraison: string | null;
  statut: string;
  statut_paiement: string;
  justificatif: string | null;
};

type BankSettings = {
  titulaire: string;
  banque: string;
  iban: string;
  bic: string;
  instructions: string;
};

const emptyBankSettings: BankSettings = {
  titulaire: "",
  banque: "",
  iban: "",
  bic: "",
  instructions: "",
};

const MAX_FILE_SIZE = 10 * 1024 * 1024;

const ALLOWED_FILE_TYPES = [
  "image/jpeg",
  "image/png",
  "image/webp",
  "application/pdf",
];

const etapes = [
  {
    id: 1,
    label: "Commande reçue",
    description: "Votre commande a été enregistrée.",
    key: "en_attente",
  },
  {
    id: 2,
    label: "Paiement vérifié",
    description: "Votre paiement a été confirmé.",
    key: "paiement_recu",
  },
  {
    id: 3,
    label: "En cours de livraison",
    description: "Votre véhicule est en route.",
    key: "en_cours",
  },
  {
    id: 4,
    label: "Véhicule livré",
    description: "Votre véhicule vous a été remis.",
    key: "livre",
  },
];

const progressionParStatut: Record<string, number> = {
  en_attente: 0,
  justificatif_envoye: 0,
  paiement_recu: 33,
  en_cours: 66,
  livre: 100,
};

function LivraisonContent() {
  const searchParams = useSearchParams();
  const numParam = searchParams.get("num");

  const [order, setOrder] = useState<Order | null>(null);
  const [loadingOrder, setLoadingOrder] = useState(false);
  const [orderError, setOrderError] = useState("");

  const [bankSettings, setBankSettings] =
    useState<BankSettings>(emptyBankSettings);
  const [loadingBank, setLoadingBank] = useState(true);

  const [file, setFile] = useState<File | null>(null);
  const [uploading, setUploading] = useState(false);
  const [uploadMessage, setUploadMessage] = useState("");

  const [suiviInput, setSuiviInput] = useState("");
  const [statut, setStatut] = useState<string | null>(null);
  const [loadingSuivi, setLoadingSuivi] = useState(false);

  const bankConfigured = Boolean(
    bankSettings.banque.trim() &&
    bankSettings.titulaire.trim() &&
    bankSettings.iban.trim()
  );

  const formatPrice = (
    value: number | string | null | undefined
  ) =>
    Number(value || 0).toLocaleString("fr-FR") + " €";

  const getStatusLabel = (value: string) => {
    switch (value) {
      case "justificatif_envoye":
        return "Justificatif envoyé";
      case "paiement_recu":
        return "Paiement confirmé";
      case "en_cours":
        return "Véhicule en livraison";
      case "livre":
        return "Véhicule livré";
      default:
        return "Commande enregistrée";
    }
  };

  const getStatusMessage = (value: string) => {
    switch (value) {
      case "justificatif_envoye":
        return "Votre justificatif a été reçu. Votre virement est en attente de vérification.";
      case "paiement_recu":
        return "Votre paiement a été confirmé. Votre commande poursuit son traitement.";
      case "en_cours":
        return "Bonne nouvelle ! Votre véhicule est actuellement en cours de livraison.";
      case "livre":
        return "Votre véhicule a été livré. Merci pour votre confiance !";
      default:
        return "Votre commande a bien été enregistrée. Nous vous tiendrons informé de son évolution.";
    }
  };

  // CHARGEMENT DES COORDONNÉES BANCAIRES
  useEffect(() => {
    let active = true;

    const loadBankSettings = async () => {
      setLoadingBank(true);

      const { data, error } = await supabase
        .from("parametres_bancaires")
        .select("titulaire, banque, iban, bic, instructions")
        .limit(1)
        .maybeSingle();

      if (!active) return;

      if (error) {
        console.error("Erreur coordonnées bancaires :", error.message);
        setBankSettings(emptyBankSettings);
      } else if (data) {
        setBankSettings({
          titulaire: data.titulaire || "",
          banque: data.banque || "",
          iban: data.iban || "",
          bic: data.bic || "",
          instructions: data.instructions || "",
        });
      } else {
        setBankSettings(emptyBankSettings);
      }

      setLoadingBank(false);
    };

    loadBankSettings();

    return () => {
      active = false;
    };
  }, []);

  // CHARGEMENT DE LA COMMANDE
  useEffect(() => {
    let active = true;

    const loadOrder = async () => {
      if (!numParam) {
        setOrder(null);
        setLoadingOrder(false);
        setOrderError("");
        return;
      }

      setLoadingOrder(true);
      setOrderError("");
      setOrder(null);
      setFile(null);
      setUploadMessage("");

      const { data, error } = await supabase
        .from("commandes")
        .select(
          "nom, suivi, total, total_vehicules, frais_livraison, montant_a_payer, montant_a_payer_livraison, mode_paiement, pays_livraison, adresse_livraison, statut, statut_paiement, justificatif"
        )
        .eq("suivi", numParam)
        .maybeSingle();

      if (!active) return;

      if (error) {
        console.error("Erreur commande :", error.message);
        setOrderError(
          "Impossible de récupérer votre commande. Veuillez réessayer."
        );
      } else if (!data) {
        setOrderError("Cette commande est introuvable.");
      } else {
        setOrder(data as Order);
        setSuiviInput(data.suivi || "");
        setStatut(data.statut || "en_attente");
      }

      setLoadingOrder(false);
    };

    loadOrder();

    return () => {
      active = false;
    };
  }, [numParam]);

  // ENVOI DU JUSTIFICATIF
  const envoyerJustificatif = async () => {
    if (!numParam || !order) {
      alert("Commande introuvable.");
      return;
    }

    if (uploading) return;

    if (
      order.statut_paiement === "paiement_recu" ||
      order.justificatif
    ) {
      alert(
        "Un justificatif a déjà été envoyé ou le paiement a déjà été confirmé."
      );
      return;
    }

    if (!file) {
      alert("Veuillez sélectionner votre justificatif de paiement.");
      return;
    }

    if (!bankConfigured) {
      alert("Les coordonnées bancaires ne sont pas encore configurées.");
      return;
    }

    if (file.size <= 0 || file.size > MAX_FILE_SIZE) {
      alert("Le fichier doit peser entre 1 octet et 10 Mo.");
      return;
    }

    if (!ALLOWED_FILE_TYPES.includes(file.type)) {
      alert(
        "Format non accepté. Utilisez une image JPG, PNG, WEBP ou un PDF."
      );
      return;
    }

    setUploading(true);
    setUploadMessage("");

    let uploadedFileName = "";

    try {
      const safeFileName = file.name.replace(
        /[^a-zA-Z0-9._-]/g,
        "_"
      );

      uploadedFileName =
        `${numParam}-${Date.now()}-${safeFileName}`;

      const { error: uploadError } = await supabase.storage
        .from("justificatifs")
        .upload(uploadedFileName, file, {
          contentType: file.type,
          upsert: false,
        });

      if (uploadError) {
        throw new Error(uploadError.message);
      }

      const { data: updatedOrder, error: updateError } =
        await supabase
          .from("commandes")
          .update({
            justificatif: uploadedFileName,
            statut_paiement: "justificatif_envoye",
          })
          .eq("suivi", numParam)
          .eq("statut_paiement", order.statut_paiement)
          .is("justificatif", null)
          .select("suivi")
          .maybeSingle();

      if (updateError) {
        throw new Error(updateError.message);
      }

      if (!updatedOrder) {
        throw new Error(
          "La commande a changé ou un justificatif a déjà été envoyé. Veuillez actualiser la page."
        );
      }

      setOrder({
        ...order,
        justificatif: uploadedFileName,
        statut_paiement: "justificatif_envoye",
      });

      setFile(null);
      setUploadMessage(
        "Votre justificatif a bien été envoyé. Le virement doit maintenant être vérifié par notre administration."
      );

      const fileInput = document.getElementById(
        "justificatif-file"
      ) as HTMLInputElement | null;

      if (fileInput) fileInput.value = "";
    } catch (error: unknown) {
      console.error("Erreur justificatif :", error);

      if (uploadedFileName) {
        const { error: removeError } = await supabase.storage
          .from("justificatifs")
          .remove([uploadedFileName]);

        if (removeError) {
          console.error(
            "Impossible de supprimer le fichier temporaire :",
            removeError.message
          );
        }
      }

      const message =
        error instanceof Error
          ? error.message
          : "Une erreur est survenue.";

      alert("Erreur lors de l'envoi : " + message);
    } finally {
      setUploading(false);
    }
  };

  // RECHERCHE DU SUIVI
  const rechercherSuivi = async () => {
    const numero = suiviInput.trim().toUpperCase();

    if (!numero) {
      alert("Veuillez saisir votre numéro de suivi.");
      return;
    }

    if (!/^MC-\d{8}$/.test(numero)) {
      setStatut("introuvable");
      return;
    }

    setLoadingSuivi(true);
    setStatut(null);

    const { data, error } = await supabase
      .from("commandes")
      .select("statut")
      .eq("suivi", numero)
      .maybeSingle();

    setLoadingSuivi(false);

    if (error || !data) {
      setStatut("introuvable");
      return;
    }

    setStatut(data.statut || "en_attente");
  };

  const progression =
    progressionParStatut[statut || "en_attente"] ?? 0;

  const statutActuel = statut || "en_attente";

  const activeStep =
    statutActuel === "livre"
      ? 4
      : statutActuel === "en_cours"
      ? 3
      : statutActuel === "paiement_recu"
      ? 2
      : 1;

  return (
    <main className="min-h-screen bg-gradient-to-b from-white via-gray-50 to-red-50/40">
      {/* EN-TÊTE */}
      <header className="bg-white border-b border-gray-100">
        <div className="max-w-6xl mx-auto px-4 sm:px-6 py-5 flex items-center justify-between">
          <a href="/" className="flex items-center gap-2">
            <span className="text-2xl font-black tracking-tight text-black">
              MONKEY
              <span className="text-red-600"> CAR</span>
            </span>
          </a>

          <span className="hidden sm:flex items-center gap-2 text-xs font-semibold text-gray-500 uppercase tracking-wider">
            <span className="w-2 h-2 rounded-full bg-green-500" />
            Espace de suivi sécurisé
          </span>
        </div>
      </header>

      <div className="max-w-5xl mx-auto px-4 sm:px-6 py-8 sm:py-12 space-y-8">

        {/* INTRODUCTION */}
        <section className="text-center space-y-3">
          <div className="inline-flex items-center gap-2 bg-red-50 text-red-700 rounded-full px-4 py-2 text-xs font-bold uppercase tracking-wider">
            <span className="w-2 h-2 bg-red-600 rounded-full" />
            Suivi de livraison
          </div>

          <h1 className="text-3xl sm:text-4xl font-black tracking-tight text-gray-950">
            Où est votre <span className="text-red-600">véhicule ?</span>
          </h1>

          <p className="text-gray-500 max-w-xl mx-auto text-sm sm:text-base">
            Retrouvez en quelques secondes les informations
            et l'avancement de votre commande MONKEY CAR.
          </p>
        </section>

        {/* RECHERCHE */}
        <section className="bg-white rounded-2xl shadow-sm border border-gray-100 p-5 sm:p-7">
          <label
            htmlFor="suivi-input"
            className="block font-bold text-gray-900 mb-2"
          >
            Votre numéro de suivi
          </label>

          <div className="flex flex-col sm:flex-row gap-3">
            <input
              id="suivi-input"
              type="text"
              placeholder="Exemple : MC-12345678"
              value={suiviInput}
              onChange={(e) =>
                setSuiviInput(e.target.value.toUpperCase())
              }
              onKeyDown={(e) => {
                if (e.key === "Enter") rechercherSuivi();
              }}
              className="min-w-0 flex-1 border border-gray-200 bg-gray-50 rounded-xl px-4 py-3.5 text-gray-900 font-mono outline-none focus:border-red-500 focus:ring-2 focus:ring-red-100 transition"
            />

            <button
              type="button"
              onClick={rechercherSuivi}
              disabled={loadingSuivi}
              className="bg-red-600 hover:bg-red-700 text-white font-bold px-7 py-3.5 rounded-xl transition disabled:opacity-50 shadow-sm"
            >
              {loadingSuivi ? "Recherche..." : "Suivre ma commande"}
            </button>
          </div>

          <p className="text-xs text-gray-400 mt-3">
            Votre numéro de suivi figure dans la confirmation
            de votre commande.
          </p>
        </section>

        {/* RÉSULTAT DU SUIVI */}
        {statut && statut !== "introuvable" && (
          <section className="bg-white rounded-2xl border border-gray-100 shadow-lg shadow-gray-200/40 overflow-hidden">

            <div className="bg-gray-950 text-white p-5 sm:p-8">
              <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-4">
                <div>
                  <p className="text-gray-400 text-xs font-bold tracking-widest uppercase mb-2">
                    Votre commande
                  </p>

                  <h2 className="text-2xl sm:text-3xl font-black font-mono">
                    {suiviInput.trim().toUpperCase()}
                  </h2>
                </div>

                <div className="inline-flex items-center gap-2 bg-white/10 border border-white/10 rounded-xl px-4 py-3">
                  <span className="w-2.5 h-2.5 bg-red-500 rounded-full animate-pulse" />
                  <span className="text-sm font-bold">
                    {getStatusLabel(statutActuel)}
                  </span>
                </div>
              </div>
            </div>

            <div className="p-5 sm:p-8 space-y-8">

              {/* CARTES D'INFORMATION */}
              <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
                <div className="rounded-2xl bg-red-50 border border-red-100 p-5">
                  <div className="flex items-center gap-2 text-red-600 mb-3">
                    <span className="text-xl">●</span>
                    <span className="text-xs font-bold uppercase tracking-wider">
                      Statut actuel
                    </span>
                  </div>

                  <p className="text-lg sm:text-xl font-black text-gray-950">
                    {getStatusLabel(statutActuel)}
                  </p>
                </div>

                <div className="rounded-2xl bg-gray-50 border border-gray-100 p-5">
                  <div className="flex items-center gap-2 text-gray-500 mb-3">
                    <span className="text-xl">▦</span>
                    <span className="text-xs font-bold uppercase tracking-wider">
                      Livraison estimée
                    </span>
                  </div>

                  <p className="text-lg sm:text-xl font-black text-gray-950">
                    À confirmer
                  </p>
                  <p className="text-xs text-gray-500 mt-1">
                    Date communiquée par notre équipe.
                  </p>
                </div>
              </div>

              {/* BARRE DE PROGRESSION */}
              <div>
                <div className="flex justify-between items-center mb-3">
                  <h3 className="font-black text-gray-950">
                    Progression de votre livraison
                  </h3>

                  <span className="text-red-600 font-black text-sm">
                    {progression} %
                  </span>
                </div>

                <div className="h-2.5 bg-gray-100 rounded-full overflow-hidden">
                  <div
                    className="h-full bg-red-600 rounded-full transition-all duration-700"
                    style={{ width: `${progression}%` }}
                  />
                </div>
              </div>

              {/* CHRONOLOGIE */}
              <div>
                <h3 className="text-lg font-black text-gray-950 mb-6">
                  Détails du suivi
                </h3>

                <div className="space-y-0">
                  {etapes.map((etape, index) => {
                    const completed = activeStep >= etape.id;
                    const current = activeStep === etape.id;

                    return (
                      <div
                        key={etape.id}
                        className="relative flex gap-4 sm:gap-5 pb-8 last:pb-0"
                      >
                        {index !== etapes.length - 1 && (
                          <div
                            className={`absolute left-[17px] top-9 w-0.5 h-[calc(100%-12px)] ${
                              completed && activeStep > etape.id
                                ? "bg-red-600"
                                : "bg-gray-200"
                            }`}
                          />
                        )}

                        <div
                          className={`relative z-10 flex-shrink-0 w-9 h-9 rounded-full flex items-center justify-center font-bold text-sm ${
                            completed
                              ? "bg-red-600 text-white shadow-md shadow-red-200"
                              : "bg-white border-2 border-gray-200 text-gray-400"
                          }`}
                        >
                          {completed ? "✓" : etape.id}
                        </div>

                        <div className="flex-1 min-w-0 pt-1">
                          <div className="flex flex-col sm:flex-row sm:items-center sm:justify-between gap-1">
                            <h4
                              className={`font-bold ${
                                completed
                                  ? "text-gray-950"
                                  : "text-gray-400"
                              }`}
                            >
                              {etape.label}
                            </h4>

                            {current && (
                              <span className="w-fit text-[10px] uppercase font-black tracking-wider text-red-600 bg-red-50 rounded-full px-3 py-1">
                                Étape actuelle
                              </span>
                            )}
                          </div>

                          <p className="text-sm text-gray-500 mt-1">
                            {etape.description}
                          </p>
                        </div>
                      </div>
                    );
                  })}
                </div>
              </div>

              {/* MESSAGE DE STATUT */}
              <div className="bg-gray-50 border border-gray-100 rounded-xl p-4 sm:p-5">
                <p className="font-bold text-gray-900 mb-1">
                  Information sur votre commande
                </p>
                <p className="text-sm text-gray-600 leading-relaxed">
                  {getStatusMessage(statutActuel)}
                </p>
              </div>
            </div>
          </section>
        )}

        {statut === "introuvable" && (
          <div className="bg-white border border-red-100 rounded-2xl p-6 text-center">
            <p className="text-red-600 font-bold">
              Numéro de suivi introuvable.
            </p>
            <p className="text-sm text-gray-500 mt-2">
              Vérifiez votre numéro de commande et réessayez.
            </p>
          </div>
        )}

        {/* DÉTAILS DE LA COMMANDE */}
        {numParam && (
          <section className="bg-white rounded-2xl shadow-lg shadow-gray-200/40 border border-gray-100 overflow-hidden">
            <div className="bg-gray-950 text-white px-5 sm:px-8 py-6">
              <p className="text-red-400 text-xs font-bold uppercase tracking-widest mb-2">
                Espace client
              </p>
              <h2 className="text-2xl font-black">
                Paiement de votre commande
              </h2>
              <p className="text-gray-400 text-sm mt-2">
                Retrouvez ici les informations de votre réservation.
              </p>
            </div>

            <div className="p-5 sm:p-8 space-y-7">
              {loadingOrder && (
                <p className="text-gray-500">
                  Chargement de votre commande...
                </p>
              )}

              {orderError && (
                <p className="text-red-600">{orderError}</p>
              )}

              {order && (
                <>
                  <div className="bg-red-50 border border-red-100 rounded-xl p-5">
                    <p className="font-bold text-gray-950">
                      Bonjour {order.nom},
                    </p>
                    <p className="text-sm text-gray-600 mt-1">
                      Votre commande a bien été enregistrée.
                    </p>
                    <p className="mt-4 text-sm text-gray-600">
                      Numéro de suivi
                    </p>
                    <p className="font-mono text-xl font-black text-red-600">
                      {order.suivi}
                    </p>
                  </div>

                  {/* RÉCAPITULATIF */}
                  <div className="border border-gray-100 rounded-xl p-5 space-y-4">
                    <h3 className="font-black text-lg text-gray-950">
                      Récapitulatif des montants
                    </h3>

                    <div className="flex justify-between gap-3 text-sm">
                      <span className="text-gray-600">
                        Prix du ou des véhicules
                      </span>
                      <strong className="text-gray-950">
                        {formatPrice(order.total_vehicules)}
                      </strong>
                    </div>

                    <div className="flex justify-between gap-3 text-sm">
                      <span className="text-gray-600">
                        Frais de livraison
                      </span>
                      <strong className="text-gray-950">
                        {formatPrice(order.frais_livraison)}
                      </strong>
                    </div>

                    <div className="border-t border-gray-100 pt-4 flex justify-between gap-3">
                      <span className="font-bold text-gray-950">
                        Total de la commande
                      </span>
                      <strong className="text-gray-950">
                        {formatPrice(order.total)}
                      </strong>
                    </div>

                    <div className="bg-red-50 border border-red-100 rounded-xl p-4">
                      <p className="text-red-700 text-sm font-semibold">
                        À payer maintenant par virement
                      </p>
                      <p className="text-2xl font-black text-red-700 mt-1">
                        {formatPrice(order.montant_a_payer)}
                      </p>
                    </div>

                    {Number(order.montant_a_payer_livraison) > 0 && (
                      <div className="bg-orange-50 border border-orange-100 rounded-xl p-4">
                        <p className="text-orange-800 text-sm font-semibold">
                          Reste à payer à la livraison
                        </p>
                        <p className="text-2xl font-black text-orange-800 mt-1">
                          {formatPrice(order.montant_a_payer_livraison)}
                        </p>
                      </div>
                    )}
                  </div>

                  {/* COORDONNÉES BANCAIRES */}
                  <div className="border border-gray-100 rounded-xl p-5 space-y-4">
                    <div>
                      <h3 className="font-black text-lg text-gray-950">
                        Virement bancaire
                      </h3>
                      <p className="text-sm text-gray-500 mt-1">
                        Coordonnées pour effectuer votre paiement.
                      </p>
                    </div>

                    {loadingBank ? (
                      <p className="text-gray-500 text-sm">
                        Chargement des coordonnées bancaires...
                      </p>
                    ) : bankConfigured ? (
                      <>
                        <div className="space-y-3 text-sm">
                          <p className="flex flex-wrap justify-between gap-2">
                            <span className="text-gray-500">Banque</span>
                            <strong>{bankSettings.banque}</strong>
                          </p>

                          <p className="flex flex-wrap justify-between gap-2">
                            <span className="text-gray-500">Titulaire</span>
                            <strong>{bankSettings.titulaire}</strong>
                          </p>

                          <div>
                            <p className="text-gray-500 mb-1">IBAN</p>
                            <p className="font-mono font-bold break-all text-gray-950">
                              {bankSettings.iban}
                            </p>
                          </div>

                          {bankSettings.bic && (
                            <div>
                              <p className="text-gray-500 mb-1">
                                BIC / SWIFT
                              </p>
                              <p className="font-mono font-bold break-all">
                                {bankSettings.bic}
                              </p>
                            </div>
                          )}
                        </div>

                        {bankSettings.instructions && (
                          <div className="bg-gray-50 rounded-xl p-4">
                            <p className="font-bold text-sm mb-2">
                              Instructions de paiement
                            </p>
                            <p className="text-sm text-gray-600 whitespace-pre-wrap">
                              {bankSettings.instructions}
                            </p>
                          </div>
                        )}

                        <div className="bg-red-50 border border-red-100 rounded-xl p-4">
                          <p className="text-red-700 font-bold text-sm">
                            Référence du virement
                          </p>
                          <p className="font-mono font-black text-xl text-gray-950 mt-2">
                            {order.suivi}
                          </p>
                          <p className="text-xs text-gray-600 mt-2">
                            Indiquez impérativement ce numéro dans le motif du virement.
                          </p>
                        </div>

                        <p className="text-sm text-gray-500">
                          Effectuez le virement du montant exact indiqué
                          ci-dessus. Envoyez ensuite votre justificatif.
                        </p>
                      </>
                    ) : (
                      <p className="text-orange-700 text-sm">
                        Les coordonnées bancaires ne sont pas encore
                        configurées. Veuillez réessayer ultérieurement.
                      </p>
                    )}
                  </div>

                  {/* JUSTIFICATIF */}
                  <div className="border border-gray-100 rounded-xl p-5 space-y-4">
                    <div>
                      <h3 className="font-black text-lg text-gray-950">
                        Justificatif de paiement
                      </h3>
                      <p className="text-sm text-gray-500 mt-1">
                        Transmettez la preuve de votre virement à notre équipe.
                      </p>
                    </div>

                    {order.statut_paiement === "justificatif_envoye" && (
                      <p className="bg-yellow-50 border border-yellow-100 text-yellow-800 rounded-xl p-4 text-sm">
                        Votre justificatif a été reçu. Votre virement doit
                        encore être vérifié.
                      </p>
                    )}

                    {order.statut_paiement === "paiement_recu" && (
                      <p className="bg-green-50 border border-green-100 text-green-800 rounded-xl p-4 text-sm">
                        Votre virement a été confirmé par notre administration.
                      </p>
                    )}

                    {order.justificatif && (
                      <p className="text-sm text-gray-600">
                        Un justificatif a déjà été envoyé pour cette commande.
                      </p>
                    )}

                    {!order.justificatif &&
                      order.statut_paiement !== "paiement_recu" &&
                      bankConfigured && (
                        <>
                          <input
                            id="justificatif-file"
                            type="file"
                            accept="image/jpeg,image/png,image/webp,application/pdf"
                            onChange={(e) => {
                              setFile(e.target.files?.[0] || null);
                              setUploadMessage("");
                            }}
                            className="block w-full text-sm text-gray-600 file:mr-3 file:rounded-lg file:border-0 file:bg-red-50 file:px-4 file:py-3 file:font-bold file:text-red-700 hover:file:bg-red-100"
                            disabled={uploading}
                          />

                          <p className="text-xs text-gray-500">
                            Formats acceptés : JPG, PNG, WEBP ou PDF.
                            Taille maximale : 10 Mo.
                          </p>

                          <button
                            type="button"
                            onClick={envoyerJustificatif}
                            disabled={!file || uploading}
                            className="w-full sm:w-auto bg-red-600 hover:bg-red-700 text-white font-bold px-6 py-3 rounded-xl transition disabled:opacity-50"
                          >
                            {uploading
                              ? "Envoi en cours..."
                              : "Envoyer mon justificatif"}
                          </button>
                        </>
                      )}

                    {!bankConfigured &&
                      !loadingBank &&
                      order.statut_paiement !== "paiement_recu" && (
                        <p className="text-sm text-orange-700">
                          L'envoi du justificatif est momentanément indisponible.
                        </p>
                      )}

                    {uploadMessage && (
                      <p className="bg-green-50 border border-green-100 text-green-700 rounded-xl p-4 text-sm">
                        {uploadMessage}
                      </p>
                    )}
                  </div>
                </>
              )}
            </div>
          </section>
        )}

        {/* PIED DE PAGE */}
        <footer className="text-center pt-4 pb-6">
          <p className="font-black text-gray-900 tracking-tight">
            MONKEY <span className="text-red-600">CAR</span>
          </p>
          <p className="text-xs text-gray-400 mt-2">
            Merci de votre confiance.
          </p>
        </footer>
      </div>
    </main>
  );
}

export default function LivraisonPage() {
  return (
    <Suspense
      fallback={
        <div className="min-h-screen bg-gray-50 flex items-center justify-center p-6">
          <div className="bg-white rounded-2xl shadow-sm border border-gray-100 p-8 text-center">
            <p className="font-bold text-gray-900">
              Chargement de votre suivi...
            </p>
            <p className="text-sm text-gray-500 mt-2">
              MONKEY CAR
            </p>
          </div>
        </div>
      }
    >
      <LivraisonContent />
    </Suspense>
  );
}
