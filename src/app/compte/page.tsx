
"use client";

import { useEffect, useState } from "react";
import Link from "next/link";
import { supabase } from "@/lib/supabase";

type Mode = "connexion" | "inscription";

type Gain = {
  id: number | string;
  resultat: string;
  participe_le: string;
  statut_reclamation: "a_reclamer" | "en_traitement" | "remis";
  reclame_le?: string | null;
  traite_le?: string | null;
};

export default function ComptePage() {
  const [mode, setMode] = useState<Mode>("connexion");
  const [user, setUser] = useState<any>(null);
  const [nom, setNom] = useState("");
  const [email, setEmail] = useState("");
  const [password, setPassword] = useState("");
  const [message, setMessage] = useState("");
  const [loading, setLoading] = useState(false);
  const [favoriteCount, setFavoriteCount] = useState(0);
  const [dashboardLoading, setDashboardLoading] = useState(false);

  const [gains, setGains] = useState<Gain[]>([]);
  const [gainsLoading, setGainsLoading] = useState(false);
  const [claimingId, setClaimingId] = useState<string | number | null>(null);
  const [gainMessage, setGainMessage] = useState("");

  useEffect(() => {
    localStorage.removeItem("monkeycar-user");

    supabase.auth.getSession().then(({ data }) => {
      setUser(data.session?.user ?? null);
    });

    const {
      data: { subscription },
    } = supabase.auth.onAuthStateChange((_event, session) => {
      setUser(session?.user ?? null);
    });

    return () => subscription.unsubscribe();
  }, []);

  // CHARGEMENT DES FAVORIS
  useEffect(() => {
    if (!user) {
      setFavoriteCount(0);
      return;
    }

    let active = true;

    const loadFavorites = async () => {
      setDashboardLoading(true);

      const { count, error } = await supabase
        .from("favoris")
        .select("*", { count: "exact", head: true })
        .eq("user_id", user.id);

      if (error) {
        console.error("Erreur chargement favoris :", error);
      } else if (active) {
        setFavoriteCount(count || 0);
      }

      if (active) setDashboardLoading(false);
    };

    loadFavorites();

    const update = () => loadFavorites();

    window.addEventListener("monkeycar-favorites-updated", update);

    return () => {
      active = false;
      window.removeEventListener("monkeycar-favorites-updated", update);
    };
  }, [user]);

  // CHARGEMENT DES GAINS
  useEffect(() => {
    if (!user) {
      setGains([]);
      return;
    }

    let active = true;

    const loadGains = async () => {
      setGainsLoading(true);
      setGainMessage("");

      try {
        const {
          data: { session },
        } = await supabase.auth.getSession();

        if (!session?.access_token) {
          throw new Error("Votre session a expiré. Reconnectez-vous.");
        }

        const response = await fetch("/api/roue/gains", {
          method: "GET",
          headers: {
            Authorization: `Bearer ${session.access_token}`,
          },
          cache: "no-store",
        });

        const result = await response.json();

        if (!response.ok || !result.success) {
          throw new Error(result.message || "Impossible de charger vos gains.");
        }

        if (active) {
          setGains(result.gains || []);
        }
      } catch (error: any) {
        console.error("Chargement des gains :", error);

        if (active) {
          setGainMessage(error.message || "Erreur de chargement des gains.");
        }
      } finally {
        if (active) setGainsLoading(false);
      }
    };

    loadGains();

    return () => {
      active = false;
    };
  }, [user]);

  // RÉCLAMER UN GAIN
  async function handleClaim(gainId: string | number) {
    setClaimingId(gainId);
    setGainMessage("");

    try {
      const {
        data: { session },
      } = await supabase.auth.getSession();

      if (!session?.access_token) {
        throw new Error("Votre session a expiré. Reconnectez-vous.");
      }

      const response = await fetch("/api/roue/gains", {
        method: "POST",
        headers: {
          "Content-Type": "application/json",
          Authorization: `Bearer ${session.access_token}`,
        },
        body: JSON.stringify({ gainId }),
      });

      const result = await response.json();

      if (!response.ok || !result.success) {
        throw new Error(result.message || "Impossible de réclamer ce gain.");
      }

      setGains((previous) =>
        previous.map((gain) =>
          String(gain.id) === String(gainId)
            ? {
                ...gain,
                statut_reclamation: "en_traitement",
                reclame_le: result.gain?.reclame_le || new Date().toISOString(),
              }
            : gain
        )
      );

      setGainMessage("Votre demande a bien été envoyée à notre équipe.");
    } catch (error: any) {
      setGainMessage(error.message || "Une erreur est survenue.");
    } finally {
      setClaimingId(null);
    }
  }

  // CONNEXION ET INSCRIPTION
  async function handleSubmit(e: React.FormEvent<HTMLFormElement>) {
    e.preventDefault();
    setLoading(true);
    setMessage("");

    try {
      if (mode === "inscription") {
        const { data, error } = await supabase.auth.signUp({
          email,
          password,
          options: {
            emailRedirectTo: "https://monkey-car.vercel.app/compte",
            data: {
              full_name: nom,
            },
          },
        });

        if (error) throw error;

        if (!data.session) {
          setMessage(
            "Votre inscription est enregistrée. Consultez votre boîte e-mail pour confirmer votre adresse."
          );
        } else {
          setMessage("Votre compte a été créé avec succès !");
        }
      } else {
        const { error } = await supabase.auth.signInWithPassword({
          email,
          password,
        });

        if (error) throw error;

        setMessage("Connexion réussie !");
      }
    } catch (error: any) {
      setMessage(error.message || "Une erreur est survenue.");
    } finally {
      setLoading(false);
    }
  }

  // DÉCONNEXION
  async function handleLogout() {
    setLoading(true);

    const { error } = await supabase.auth.signOut();

    if (error) {
      setMessage(error.message);
    } else {
      setMessage("Vous êtes déconnecté.");
      setPassword("");
      setGains([]);
    }

    setLoading(false);
  }

  // TABLEAU DE BORD CLIENT
  if (user) {
    const clientName =
      user.user_metadata?.full_name ||
      user.user_metadata?.name ||
      "Client";

    const dateFormat = (date: string) =>
      new Date(date).toLocaleDateString("fr-FR", {
        day: "2-digit",
        month: "long",
        year: "numeric",
      });

    const statusLabel = (status: Gain["statut_reclamation"]) => {
      if (status === "en_traitement") return "En cours de traitement";
      if (status === "remis") return "Gain remis";
      return "À réclamer";
    };

    const statusStyle = (status: Gain["statut_reclamation"]) => {
      if (status === "en_traitement") {
        return "bg-orange-100 text-orange-700";
      }

      if (status === "remis") {
        return "bg-green-100 text-green-700";
      }

      return "bg-red-100 text-red-700";
    };

    return (
      <main className="min-h-screen bg-gray-100 text-gray-950">
        {/* EN-TÊTE */}
        <section className="bg-gradient-to-r from-black via-gray-900 to-red-950 text-white">
          <div className="max-w-7xl mx-auto px-4 sm:px-6 py-12">
            <div className="flex flex-col sm:flex-row sm:items-center sm:justify-between gap-5">
              <div>
                <p className="text-red-500 font-black tracking-[0.25em] text-sm mb-3">
                  MONKEY CAR
                </p>

                <h1 className="text-3xl sm:text-4xl font-black">
                  Bonjour, {clientName} 👋
                </h1>

                <p className="text-gray-300 mt-3">
                  Bienvenue dans votre espace personnel.
                </p>
              </div>

              <div className="bg-white/10 border border-white/10 rounded-xl px-5 py-4">
                <p className="text-gray-300 text-xs uppercase tracking-wider">
                  Votre compte
                </p>
                <p className="font-bold mt-1">Client MONKEY CAR</p>
                <p className="text-sm text-gray-300 mt-1">{user.email}</p>
              </div>
            </div>
          </div>
        </section>

        {/* CONTENU */}
        <section className="max-w-7xl mx-auto px-4 sm:px-6 py-10">
          <div className="mb-8">
            <h2 className="text-2xl font-black">Mon tableau de bord</h2>
            <p className="text-gray-500 mt-1">
              Gérez vos véhicules, vos commandes et vos informations.
            </p>
          </div>

          {/* CARTES PRINCIPALES */}
          <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-4 gap-5">
            <Link
              href="/livraison"
              className="bg-white rounded-2xl p-6 border border-gray-200 shadow-sm hover:shadow-lg hover:border-red-300 transition group"
            >
              <div className="w-12 h-12 rounded-xl bg-red-50 text-red-600 flex items-center justify-center text-2xl mb-5">
                <span>▣</span>
              </div>

              <h3 className="font-black text-lg group-hover:text-red-600 transition">
                Mes commandes
              </h3>

              <p className="text-gray-500 text-sm mt-2">
                Retrouvez les informations et le suivi de vos achats.
              </p>

              <p className="text-red-600 font-bold text-sm mt-5">
                Consulter →
              </p>
            </Link>

            <Link
              href="/favoris"
              className="bg-white rounded-2xl p-6 border border-gray-200 shadow-sm hover:shadow-lg hover:border-red-300 transition group"
            >
              <div className="w-12 h-12 rounded-xl bg-red-50 text-red-600 flex items-center justify-center text-2xl mb-5">
                ♥
              </div>

              <h3 className="font-black text-lg group-hover:text-red-600 transition">
                Mes favoris
              </h3>

              <p className="text-3xl font-black text-red-600 mt-2">
                {dashboardLoading ? "..." : favoriteCount}
              </p>

              <p className="text-gray-500 text-sm mt-1">
                Véhicule(s) enregistré(s)
              </p>

              <p className="text-red-600 font-bold text-sm mt-4">
                Voir mes favoris →
              </p>
            </Link>

            <Link
              href="/livraison"
              className="bg-white rounded-2xl p-6 border border-gray-200 shadow-sm hover:shadow-lg hover:border-red-300 transition group"
            >
              <div className="w-12 h-12 rounded-xl bg-red-50 text-red-600 flex items-center justify-center text-2xl mb-5">
                <span>➜</span>
              </div>

              <h3 className="font-black text-lg group-hover:text-red-600 transition">
                Mes livraisons
              </h3>

              <p className="text-gray-500 text-sm mt-2">
                Consultez les informations de transport de vos commandes.
              </p>

              <p className="text-red-600 font-bold text-sm mt-5">
                Suivre ma livraison →
              </p>
            </Link>

            <div className="bg-white rounded-2xl p-6 border border-gray-200 shadow-sm">
              <div className="w-12 h-12 rounded-xl bg-red-50 text-red-600 flex items-center justify-center text-2xl mb-5">
                <span>♙</span>
              </div>

              <h3 className="font-black text-lg">Mon profil</h3>

              <p className="text-gray-500 text-sm mt-2">{clientName}</p>

              <p className="text-gray-500 text-sm break-all mt-1">
                {user.email}
              </p>
            </div>
          </div>

          {/* MES GAINS */}
          <section className="mt-8 bg-white rounded-2xl border border-gray-200 shadow-sm overflow-hidden">
            <div className="bg-gradient-to-r from-black to-red-950 text-white p-6 sm:p-8">
              <div className="flex flex-col sm:flex-row sm:items-center sm:justify-between gap-3">
                <div>
                  <p className="text-red-400 text-xs font-black tracking-[0.25em]">
                    MONKEY CAR
                  </p>
                  <h2 className="text-2xl font-black mt-2">🎁 Mes gains</h2>
                  <p className="text-gray-300 text-sm mt-2">
                    Retrouvez les lots remportés avec la roue et réclamez vos
                    récompenses.
                  </p>
                </div>

                <div className="bg-white/10 rounded-xl px-5 py-3">
                  <p className="text-gray-300 text-xs">Nombre de gains</p>
                  <p className="text-3xl font-black">{gains.length}</p>
                </div>
              </div>
            </div>

            <div className="p-6 sm:p-8">
              {gainsLoading ? (
                <p className="text-gray-500 text-center py-8">
                  Chargement de vos gains...
                </p>
              ) : gains.length === 0 ? (
                <div className="text-center py-8">
                  <div className="text-5xl mb-4">🎡</div>
                  <h3 className="font-black text-lg">
                    Aucun gain pour le moment
                  </h3>
                  <p className="text-gray-500 text-sm mt-2">
                    Participez à notre roue pour tenter de remporter des
                    récompenses !
                  </p>
                  <Link
                    href="/roue"
                    className="inline-block mt-5 bg-red-600 hover:bg-red-700 text-white font-bold px-6 py-3 rounded-xl transition"
                  >
                    Jouer à la roue →
                  </Link>
                </div>
              ) : (
                <div className="space-y-4">
                  {gains.map((gain) => (
                    <div
                      key={gain.id}
                      className="border border-gray-200 rounded-xl p-5 flex flex-col md:flex-row md:items-center md:justify-between gap-4"
                    >
                      <div>
                        <p className="text-xs text-gray-500 uppercase tracking-wider">
                          Gain remporté le {dateFormat(gain.participe_le)}
                        </p>

                        <h3 className="text-xl font-black mt-2">
                          🎁 {gain.resultat}
                        </h3>

                        <span
                          className={`inline-flex mt-3 px-3 py-1 rounded-full text-xs font-bold ${statusStyle(
                            gain.statut_reclamation
                          )}`}
                        >
                          {statusLabel(gain.statut_reclamation)}
                        </span>
                      </div>

                      <div className="md:min-w-52">
                        {gain.statut_reclamation === "a_reclamer" ? (
                          <button
                            type="button"
                            onClick={() => handleClaim(gain.id)}
                            disabled={claimingId !== null}
                            className="w-full bg-red-600 hover:bg-red-700 text-white font-bold px-5 py-3 rounded-xl transition disabled:opacity-50"
                          >
                            {claimingId === gain.id
                              ? "Envoi en cours..."
                              : "Réclamer mon gain"}
                          </button>
                        ) : gain.statut_reclamation === "en_traitement" ? (
                          <p className="text-sm text-orange-700 bg-orange-50 rounded-xl p-3 text-center font-semibold">
                            Votre demande est en cours de traitement.
                          </p>
                        ) : (
                          <p className="text-sm text-green-700 bg-green-50 rounded-xl p-3 text-center font-semibold">
                            Votre gain a été remis.
                          </p>
                        )}
                      </div>
                    </div>
                  ))}
                </div>
              )}

              {gainMessage && (
                <p className="mt-5 p-4 rounded-xl bg-gray-50 text-sm text-gray-700">
                  {gainMessage}
                </p>
              )}
            </div>
          </section>

          {/* ACCÈS RAPIDES */}
          <div className="grid lg:grid-cols-3 gap-6 mt-8">
            <div className="lg:col-span-2 bg-white rounded-2xl border border-gray-200 shadow-sm p-6 sm:p-8">
              <h2 className="text-xl font-black mb-2">
                Votre espace MONKEY CAR
              </h2>

              <p className="text-gray-500 text-sm mb-6">
                Découvrez nos véhicules et retrouvez facilement vos sélections.
              </p>

              <div className="grid sm:grid-cols-2 gap-4">
                <Link
                  href="/vehicules"
                  className="bg-black text-white text-center rounded-xl py-4 px-5 font-bold hover:bg-red-600 transition"
                >
                  Découvrir les véhicules →
                </Link>

                <Link
                  href="/favoris"
                  className="border border-gray-300 text-gray-900 text-center rounded-xl py-4 px-5 font-bold hover:border-red-600 hover:text-red-600 transition"
                >
                  ♥ Mes favoris
                </Link>
              </div>
            </div>

            {/* DÉCONNEXION */}
            <div className="bg-white rounded-2xl border border-gray-200 shadow-sm p-6 sm:p-8">
              <h2 className="text-xl font-black mb-2">
                Sécurité du compte
              </h2>

              <p className="text-gray-500 text-sm mb-6">
                Vous pouvez fermer votre session à tout moment.
              </p>

              <button
                type="button"
                onClick={handleLogout}
                disabled={loading}
                className="w-full bg-red-600 hover:bg-red-700 text-white font-bold py-3 rounded-xl transition disabled:opacity-50"
              >
                {loading ? "Déconnexion..." : "Se déconnecter"}
              </button>

              {message && (
                <p className="mt-4 text-sm text-gray-600">{message}</p>
              )}
            </div>
          </div>
        </section>
      </main>
    );
  }

  // CONNEXION ET INSCRIPTION
  return (
    <main className="min-h-screen bg-gray-100 flex items-center justify-center px-4 py-12">
      <div className="w-full max-w-md bg-white border border-gray-200 rounded-2xl shadow-xl overflow-hidden">
        <div className="bg-gradient-to-r from-black to-red-950 text-white px-7 py-9 text-center">
          <div className="w-14 h-14 mx-auto bg-red-600 rounded-full flex items-center justify-center font-black text-xl mb-4">
            MC
          </div>

          <p className="text-red-400 font-black tracking-[0.25em] text-xs mb-2">
            MONKEY CAR
          </p>

          <h1 className="text-3xl font-black">Espace Client</h1>

          <p className="text-gray-300 text-sm mt-3">
            Retrouvez vos informations et vos commandes.
          </p>
        </div>

        <div className="p-7">
          <div className="grid grid-cols-2 gap-2 mb-7">
            <button
              type="button"
              onClick={() => {
                setMode("connexion");
                setMessage("");
              }}
              className={`py-3 rounded-lg font-semibold transition ${
                mode === "connexion"
                  ? "bg-red-600 text-white"
                  : "bg-gray-100 text-gray-700"
              }`}
            >
              Se connecter
            </button>

            <button
              type="button"
              onClick={() => {
                setMode("inscription");
                setMessage("");
              }}
              className={`py-3 rounded-lg font-semibold transition ${
                mode === "inscription"
                  ? "bg-red-600 text-white"
                  : "bg-gray-100 text-gray-700"
              }`}
            >
              Créer un compte
            </button>
          </div>

          <form onSubmit={handleSubmit} className="space-y-4">
            {mode === "inscription" && (
              <div>
                <label className="block text-sm font-bold mb-2">
                  Nom complet
                </label>

                <input
                  type="text"
                  required
                  value={nom}
                  onChange={(e) => setNom(e.target.value)}
                  placeholder="Votre nom"
                  className="w-full border border-gray-300 rounded-xl px-4 py-3 outline-none focus:border-red-600"
                />
              </div>
            )}

            <div>
              <label className="block text-sm font-bold mb-2">
                Adresse e-mail
              </label>

              <input
                type="email"
                required
                value={email}
                onChange={(e) => setEmail(e.target.value)}
                placeholder="votre@email.com"
                className="w-full border border-gray-300 rounded-xl px-4 py-3 outline-none focus:border-red-600"
              />
            </div>

            <div>
              <label className="block text-sm font-bold mb-2">
                Mot de passe
              </label>

              <input
                type="password"
                required
                minLength={6}
                value={password}
                onChange={(e) => setPassword(e.target.value)}
                placeholder="6 caractères minimum"
                className="w-full border border-gray-300 rounded-xl px-4 py-3 outline-none focus:border-red-600"
              />
            </div>

            <button
              type="submit"
              disabled={loading}
              className="w-full bg-red-600 hover:bg-red-700 text-white font-bold py-3 rounded-xl transition disabled:opacity-50"
            >
              {loading
                ? "Veuillez patienter..."
                : mode === "inscription"
                ? "Créer mon compte"
                : "Me connecter"}
            </button>
          </form>

          {message && (
            <p className="mt-5 text-sm text-center text-gray-700">
              {message}
            </p>
          )}

          <div className="border-t mt-7 pt-5 text-center">
            <p className="text-sm text-gray-500 mb-3">
              Vous préférez acheter sans créer de compte ?
            </p>

            <Link
              href="/vehicules"
              className="text-red-600 font-bold hover:underline"
            >
              Continuer sans compte
            </Link>
          </div>
        </div>
      </div>
    </main>
  );
}
