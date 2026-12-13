
"use client";

import { useSearchParams } from "next/navigation";
import { useEffect, useState } from "react";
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

export default function LivraisonPage() {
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
  ) => Number(value || 0).toLocaleString("fr-FR") + " €";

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
        console.error(
          "Erreur de récupération des coordonnées bancaires :",
          error.message
        );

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

      if (fileInput) {
        fileInput.value = "";
      }
    } catch (error: unknown) {
      console.error("Erreur justificatif :", error);

      // NETTOYAGE DU FICHIER SI L'ENREGISTREMENT ÉCHOUE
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

  const etapes = [
    { id: 1, label: "Commande reçue", key: "en_attente" },
    { id: 2, label: "Virement vérifié", key: "paiement_recu" },
    { id: 3, label: "En livraison", key: "en_cours" },
    { id: 4, label: "Livré", key: "livre" },
  ];

  const progressionParStatut: Record<string, number> = {
    en_attente: 0,
    justificatif_envoye: 0,
    paiement_recu: 33,
    en_cours: 66,
    livre: 100,
  };

  const progression =
    progressionParStatut[statut || "en_attente"] ?? 0;

  return (
    <div className="min-h-screen bg-gray-50 py-12 px-4">
      <div className="max-w-2xl mx-auto space-y-6">

        {/* SUIVI DE COMMANDE */}

        <div className="bg-white rounded-xl shadow-md p-6">
          <h2 className="text-xl font-bold mb-4">
            Suivre ma commande
          </h2>

          <div className="flex flex-col sm:flex-row gap-2">
            <input
              type="text"
              placeholder="Numéro de suivi (ex : MC-12345678)"
              value={suiviInput}
              onChange={(e) => setSuiviInput(e.target.value)}
              onKeyDown={(e) => {
                if (e.key === "Enter") rechercherSuivi();
              }}
              className="flex-1 border rounded-lg px-3 py-2"
            />

            <button
              type="button"
              onClick={rechercherSuivi}
              disabled={loadingSuivi}
              className="bg-black text-white px-4 py-2 rounded-lg disabled:opacity-50"
            >
              {loadingSuivi ? "Recherche..." : "Suivre"}
            </button>
          </div>

          {statut && statut !== "introuvable" && (
            <div className="mt-6">
              <div className="flex justify-between gap-1 mb-6">
                {etapes.map((etape) => {
                  const seuil =
                    progressionParStatut[etape.key] ?? 0;

                  const actif = progression >= seuil;

                  return (
                    <div
                      key={etape.id}
                      className="flex flex-col items-center flex-1"
                    >
                      <div
                        className={`w-8 h-8 rounded-full flex items-center justify-center text-white text-sm font-bold ${
                          actif ? "bg-red-600" : "bg-gray-300"
                        }`}
                      >
                        {actif ? "✓" : etape.id}
                      </div>

                      <span className="text-xs mt-2 text-center">
                        {etape.label}
                      </span>
                    </div>
                  );
                })}
              </div>

              <div className="h-1 bg-gray-200 rounded">
                <div
                  className="h-1 bg-red-600 rounded transition-all"
                  style={{ width: `${progression}%` }}
                />
              </div>

              {statut === "justificatif_envoye" && (
                <p className="text-orange-700 text-sm mt-4">
                  Votre justificatif a été envoyé. Le virement est en attente de vérification.
                </p>
              )}

              {statut === "paiement_recu" && (
                <p className="text-green-700 text-sm mt-4">
                  Votre paiement a été confirmé.
                </p>
              )}

              {statut === "en_cours" && (
                <p className="text-blue-700 text-sm mt-4">
                  Votre commande est en cours de livraison.
                </p>
              )}

              {statut === "livre" && (
                <p className="text-green-700 text-sm mt-4">
                  Votre commande a été livrée.
                </p>
              )}
            </div>
          )}

          {statut === "introuvable" && (
            <p className="mt-4 text-red-600 text-sm">
              Numéro de suivi introuvable. Vérifiez votre numéro de commande.
            </p>
          )}
        </div>

        {/* DÉTAILS DE LA COMMANDE */}

        {numParam && (
          <div className="bg-white rounded-xl shadow-md p-6">
            <h1 className="text-2xl font-bold mb-6">
              Paiement de votre commande
            </h1>

            {loadingOrder && (
              <p>Chargement de votre commande...</p>
            )}

            {orderError && (
              <p className="text-red-600">{orderError}</p>
            )}

            {order && (
              <>
                <div className="bg-gray-50 rounded-lg p-4 mb-6">
                  <p className="font-semibold mb-2">
                    Bonjour {order.nom},
                  </p>

                  <p className="text-sm text-gray-600">
                    Votre commande a bien été enregistrée.
                  </p>

                  <p className="mt-3">
                    Numéro de suivi :{" "}
                    <strong className="font-mono">
                      {order.suivi}
                    </strong>
                  </p>
                </div>

                {/* RÉCAPITULATIF */}

                <div className="border rounded-lg p-4 mb-6 space-y-3">
                  <h2 className="font-bold text-lg">
                    Récapitulatif des montants
                  </h2>

                  <div className="flex justify-between gap-3">
                    <span>Prix du ou des véhicules</span>
                    <strong>
                      {formatPrice(order.total_vehicules)}
                    </strong>
                  </div>

                  <div className="flex justify-between gap-3">
                    <span>Frais de livraison</span>
                    <strong>
                      {formatPrice(order.frais_livraison)}
                    </strong>
                  </div>

                  <div className="border-t pt-3 flex justify-between gap-3">
                    <span className="font-bold">
                      Total de la commande
                    </span>
                    <strong>{formatPrice(order.total)}</strong>
                  </div>

                  <div className="bg-green-50 rounded-lg p-3">
                    <p className="text-green-800">
                      À payer maintenant par virement
                    </p>

                    <p className="text-2xl font-bold text-green-800">
                      {formatPrice(order.montant_a_payer)}
                    </p>
                  </div>

                  {Number(order.montant_a_payer_livraison) > 0 && (
                    <div className="bg-orange-50 rounded-lg p-3">
                      <p className="text-orange-800">
                        Reste à payer à la livraison
                      </p>

                      <p className="text-2xl font-bold text-orange-800">
                        {formatPrice(order.montant_a_payer_livraison)}
                      </p>
                    </div>
                  )}
                </div>

                {/* COORDONNÉES BANCAIRES */}

                <div className="border rounded-lg p-4 mb-6">
                  <h2 className="font-bold text-lg mb-3">
                    Effectuer votre virement bancaire
                  </h2>

                  {loadingBank ? (
                    <p className="text-gray-600 text-sm">
                      Chargement des coordonnées bancaires...
                    </p>
                  ) : bankConfigured ? (
                    <div className="space-y-3">
                      <p>
                        Banque :{" "}
                        <strong>{bankSettings.banque}</strong>
                      </p>

                      <p>
                        Titulaire :{" "}
                        <strong>{bankSettings.titulaire}</strong>
                      </p>

                      <div>
                        <p className="text-sm text-gray-600">
                          IBAN
                        </p>

                        <p className="font-mono font-semibold break-all">
                          {bankSettings.iban}
                        </p>
                      </div>

                      {bankSettings.bic && (
                        <div>
                          <p className="text-sm text-gray-600">
                            BIC / SWIFT
                          </p>

                          <p className="font-mono font-semibold break-all">
                            {bankSettings.bic}
                          </p>
                        </div>
                      )}

                      {bankSettings.instructions && (
                        <div className="bg-gray-50 rounded-lg p-3">
                          <p className="font-semibold mb-1">
                            Instructions de paiement
                          </p>

                          <p className="text-sm whitespace-pre-wrap">
                            {bankSettings.instructions}
                          </p>
                        </div>
                      )}

                      <div className="bg-yellow-50 p-3 rounded-lg">
                        <p className="font-semibold">
                          Référence du virement :
                        </p>

                        <p className="font-mono text-lg">
                          {order.suivi}
                        </p>

                        <p className="text-sm mt-1">
                          Indiquez impérativement ce numéro dans le motif du virement.
                        </p>
                      </div>

                      <p className="text-sm text-gray-600">
                        Effectuez le virement du montant exact indiqué ci-dessus.
                        Envoyez ensuite votre justificatif.
                      </p>
                    </div>
                  ) : (
                    <p className="text-orange-700 text-sm">
                      Les coordonnées bancaires ne sont pas encore configurées.
                      Veuillez réessayer ultérieurement.
                    </p>
                  )}
                </div>

                {/* JUSTIFICATIF DE PAIEMENT */}

                <div className="border-t pt-6">
                  <h2 className="font-semibold mb-3">
                    Envoyer votre justificatif de paiement
                  </h2>

                  {order.statut_paiement === "justificatif_envoye" && (
                    <p className="bg-yellow-50 text-yellow-800 rounded-lg p-3 mb-4 text-sm">
                      Votre justificatif a été reçu. Votre virement doit encore être vérifié.
                    </p>
                  )}

                  {order.statut_paiement === "paiement_recu" && (
                    <p className="bg-green-50 text-green-800 rounded-lg p-3 mb-4 text-sm">
                      Votre virement a été confirmé par notre administration.
                    </p>
                  )}

                  {order.justificatif && (
                    <p className="text-sm text-gray-600 mb-3">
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
                          className="block mb-4"
                          disabled={uploading}
                        />

                        <p className="text-xs text-gray-500 mb-4">
                          Formats acceptés : JPG, PNG, WEBP ou PDF.
                          Taille maximale : 10 Mo.
                        </p>

                        <button
                          type="button"
                          onClick={envoyerJustificatif}
                          disabled={!file || uploading}
                          className="bg-red-600 hover:bg-red-700 text-white font-medium px-6 py-3 rounded-lg disabled:opacity-50"
                        >
                          {uploading
                            ? "Envoi en cours..."
                            : "Envoyer le justificatif"}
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
                    <p className="mt-4 text-green-700 text-sm">
                      {uploadMessage}
                    </p>
                  )}
                </div>
              </>
            )}
          </div>
        )}
      </div>
    </div>
  );
}
