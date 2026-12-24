
"use client";

import { useEffect, useState, FormEvent } from "react";
import Link from "next/link";

type Pack = {
  tours: number;
  montant: number;
};

type Banque = {
  titulaire: string;
  banque: string;
  iban: string;
  bic: string;
  instructions: string;
};

type ApiData = {
  success?: boolean;
  banque?: Banque | null;
  packs?: Record<string, Pack>;
  error?: string;
};

const PACK_NAMES: Record<string, string> = {
  pack_5: "5 tours",
  pack_15: "15 tours",
  pack_40: "40 tours",
  pack_100: "100 tours",
};

export default function AchatToursPage() {
  const [packCode, setPackCode] = useState("");
  const [packs, setPacks] = useState<Record<string, Pack>>({});
  const [banque, setBanque] = useState<Banque | null>(null);
  const [telephone, setTelephone] = useState("");
  const [email, setEmail] = useState("");
  const [preuve, setPreuve] = useState<File | null>(null);
  const [loading, setLoading] = useState(true);
  const [sending, setSending] = useState(false);
  const [error, setError] = useState("");
  const [success, setSuccess] = useState("");

  useEffect(() => {
    const params = new URLSearchParams(window.location.search);
    setPackCode(params.get("pack") || "pack_5");

    async function chargerDonnees() {
      try {
        const response = await fetch("/api/roue/achats", {
          method: "GET",
          cache: "no-store",
        });

        const data: ApiData = await response.json();

        if (!response.ok || !data.success) {
          throw new Error(
            data.error || "Impossible de charger les informations."
          );
        }

        setPacks(data.packs || {});
        setBanque(data.banque || null);
      } catch (err) {
        setError(
          err instanceof Error
            ? err.message
            : "Une erreur est survenue."
        );
      } finally {
        setLoading(false);
      }
    }

    chargerDonnees();
  }, []);

  const pack = packs[packCode];

  async function envoyerDemande(event: FormEvent<HTMLFormElement>) {
    event.preventDefault();
    setError("");
    setSuccess("");

    if (!pack) {
      setError("Veuillez sélectionner un pack valide.");
      return;
    }

    if (telephone.trim().length < 6) {
      setError("Veuillez saisir un numéro WhatsApp valide.");
      return;
    }

    if (preuve && preuve.size > 5 * 1024 * 1024) {
      setError("Le justificatif ne doit pas dépasser 5 Mo.");
      return;
    }

    setSending(true);

    try {
      const formData = new FormData();

      formData.append("pack_code", packCode);
      formData.append("telephone_whatsapp", telephone.trim());
      formData.append("email", email.trim());

      if (preuve) {
        formData.append("preuve", preuve);
      }

      const response = await fetch("/api/roue/achats", {
        method: "POST",
        body: formData,
      });

      const data = await response.json();

      if (!response.ok || !data.success) {
        throw new Error(
          data.error || "Impossible d'enregistrer votre demande."
        );
      }

      setSuccess(
        "Votre demande a bien été enregistrée. Vos tours seront crédités après vérification effective de votre virement."
      );

      setTelephone("");
      setEmail("");
      setPreuve(null);

      const input = document.getElementById(
        "justificatif"
      ) as HTMLInputElement | null;

      if (input) input.value = "";
    } catch (err) {
      setError(
        err instanceof Error
          ? err.message
          : "Une erreur est survenue."
      );
    } finally {
      setSending(false);
    }
  }

  function copierTexte(valeur: string) {
    if (valeur && navigator.clipboard) {
      navigator.clipboard.writeText(valeur);
    }
  }

  if (loading) {
    return (
      <main className="min-h-screen bg-[#080b12] text-white flex items-center justify-center px-5">
        <p className="text-lg font-semibold animate-pulse">
          Chargement des informations bancaires...
        </p>
      </main>
    );
  }

  return (
    <main className="min-h-screen bg-[#080b12] text-white px-4 py-10">
      <div className="max-w-2xl mx-auto">
        <Link
          href="/"
          className="inline-flex mb-7 text-sm text-gray-300 hover:text-yellow-300"
        >
          ← Retour au site
        </Link>

        <div className="rounded-2xl border border-yellow-500/50 bg-[#11151e] shadow-2xl overflow-hidden">
          <div className="bg-gradient-to-r from-red-700 to-red-600 px-6 py-7 text-center">
            <h1 className="text-2xl sm:text-3xl font-black text-white">
              FINALISER MON ACHAT
            </h1>
            <p className="mt-2 text-sm text-white/90">
              Paiement par virement bancaire
            </p>
          </div>

          <div className="p-5 sm:p-7 space-y-7">
            <section>
              <h2 className="text-yellow-300 font-bold text-lg mb-3">
                Votre pack sélectionné
              </h2>

              {pack ? (
                <div className="rounded-xl border-2 border-yellow-400 bg-black/40 p-5 flex items-center justify-between gap-4">
                  <div>
                    <p className="text-xl font-black">
                      {PACK_NAMES[packCode] || `${pack.tours} tours`}
                    </p>
                    <p className="text-sm text-gray-400 mt-1">
                      Participations supplémentaires
                    </p>
                  </div>

                  <p className="text-2xl font-black text-yellow-300 whitespace-nowrap">
                    {pack.montant.toFixed(2).replace(".", ",")} €
                  </p>
                </div>
              ) : (
                <div className="text-red-400">
                  Pack invalide. Retournez sur la roue pour choisir un pack.
                </div>
              )}

              <div className="grid grid-cols-2 sm:grid-cols-4 gap-2 mt-4">
                {Object.entries(packs).map(([code, value]) => (
                  <button
                    key={code}
                    type="button"
                    onClick={() => {
                      setPackCode(code);
                      window.history.replaceState(
                        null,
                        "",
                        `/roue/achat?pack=${code}`
                      );
                    }}
                    className={`rounded-lg border p-3 text-sm font-bold transition ${
                      packCode === code
                        ? "bg-red-600 border-yellow-400 text-white"
                        : "bg-black/30 border-gray-600 text-gray-200 hover:border-yellow-400"
                    }`}
                  >
                    {value.tours} tours
                    <span className="block text-yellow-300 mt-1">
                      {value.montant.toFixed(2).replace(".", ",")} €
                    </span>
                  </button>
                ))}
              </div>
            </section>

            <section className="rounded-xl border border-yellow-500/40 bg-black/30 p-5">
              <h2 className="text-yellow-300 font-black text-lg mb-4">
                COORDONNÉES BANCAIRES
              </h2>

              {banque ? (
                <div className="space-y-4">
                  {[
                    ["Titulaire du compte", banque.titulaire],
                    ["Banque", banque.banque],
                    ["IBAN", banque.iban],
                    ["BIC / SWIFT", banque.bic],
                  ].map(([label, value]) => (
                    <div
                      key={label}
                      className="border-b border-white/10 pb-3"
                    >
                      <p className="text-xs text-gray-400 mb-1">
                        {label}
                      </p>
                      <div className="flex items-center justify-between gap-3">
                        <p className="font-semibold break-all text-sm">
                          {value || "Non renseigné"}
                        </p>
                        {value && (
                          <button
                            type="button"
                            onClick={() => copierTexte(value)}
                            className="shrink-0 text-xs text-yellow-300 hover:text-white"
                          >
                            Copier
                          </button>
                        )}
                      </div>
                    </div>
                  ))}

                  {banque.instructions && (
                    <div>
                      <p className="text-xs text-gray-400 mb-1">
                        Instructions de paiement
                      </p>
                      <p className="text-sm whitespace-pre-wrap">
                        {banque.instructions}
                      </p>
                    </div>
                  )}
                </div>
              ) : (
                <p className="text-red-400 text-sm">
                  Les coordonnées bancaires ne sont pas encore disponibles.
                  Veuillez contacter le service client.
                </p>
              )}

              {pack && (
                <div className="mt-5 rounded-lg bg-yellow-400/10 border border-yellow-400/40 p-4 text-center">
                  <p className="text-sm text-gray-300">
                    Montant exact à virer
                  </p>
                  <p className="text-2xl font-black text-yellow-300 mt-1">
                    {pack.montant.toFixed(2).replace(".", ",")} €
                  </p>
                  <p className="text-xs text-gray-400 mt-2">
                    Pensez à indiquer votre numéro WhatsApp dans le motif du virement.
                  </p>
                </div>
              )}
            </section>

            <section>
              <h2 className="text-yellow-300 font-bold text-lg mb-2">
                ENVOYER MON JUSTIFICATIF
              </h2>

              <p className="text-sm text-gray-400 mb-5">
                Après avoir effectué votre virement, remplissez les
                informations ci-dessous et joignez votre justificatif.
              </p>

              <form onSubmit={envoyerDemande} className="space-y-4">
                <div>
                  <label
                    htmlFor="telephone"
                    className="block text-sm font-semibold mb-2"
                  >
                    Numéro WhatsApp *
                  </label>
                  <input
                    id="telephone"
                    type="tel"
                    required
                    value={telephone}
                    onChange={(e) => setTelephone(e.target.value)}
                    placeholder="Votre numéro WhatsApp"
                    className="w-full rounded-lg bg-[#080b12] border border-gray-600 px-4 py-3 text-white outline-none focus:border-yellow-400"
                  />
                </div>

                <div>
                  <label
                    htmlFor="email"
                    className="block text-sm font-semibold mb-2"
                  >
                    Adresse e-mail (facultatif)
                  </label>
                  <input
                    id="email"
                    type="email"
                    value={email}
                    onChange={(e) => setEmail(e.target.value)}
                    placeholder="Votre adresse e-mail"
                    className="w-full rounded-lg bg-[#080b12] border border-gray-600 px-4 py-3 text-white outline-none focus:border-yellow-400"
                  />
                </div>

                <div>
                  <label
                    htmlFor="justificatif"
                    className="block text-sm font-semibold mb-2"
                  >
                    Justificatif de virement (facultatif)
                  </label>
                  <input
                    id="justificatif"
                    type="file"
                    accept="image/jpeg,image/png,image/webp,application/pdf"
                    onChange={(e) =>
                      setPreuve(e.target.files?.[0] || null)
                    }
                    className="w-full rounded-lg bg-[#080b12] border border-gray-600 px-3 py-3 text-sm text-gray-300 file:mr-3 file:rounded-md file:border-0 file:bg-red-600 file:px-3 file:py-2 file:font-bold file:text-white"
                  />
                  <p className="text-xs text-gray-500 mt-2">
                    JPG, PNG, WEBP ou PDF. Maximum 5 Mo.
                  </p>
                </div>

                {error && (
                  <div className="rounded-lg border border-red-500/40 bg-red-500/10 p-3 text-sm text-red-300">
                    {error}
                  </div>
                )}

                {success && (
                  <div className="rounded-lg border border-green-500/40 bg-green-500/10 p-4 text-sm text-green-300">
                    <p className="font-bold mb-1">
                      Demande envoyée !
                    </p>
                    {success}
                  </div>
                )}

                <button
                  type="submit"
                  disabled={sending || !pack || !banque}
                  className="w-full rounded-xl bg-red-600 hover:bg-red-700 disabled:opacity-50 disabled:cursor-not-allowed px-5 py-4 font-black text-white transition"
                >
                  {sending
                    ? "ENVOI EN COURS..."
                    : "ENVOYER MA DEMANDE"}
                </button>

                <p className="text-xs text-center text-gray-500">
                  Aucun tour n'est crédité automatiquement. Votre demande
                  sera vérifiée par notre administration après réception
                  effective du virement.
                </p>
              </form>
            </section>
          </div>
        </div>
      </div>
    </main>
  );
}
