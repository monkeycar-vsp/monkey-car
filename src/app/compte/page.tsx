
"use client";

import { useEffect, useState } from "react";
import Link from "next/link";
import { supabase } from "@/lib/supabase";

type Mode = "connexion" | "inscription";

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

  // CHARGEMENT DU NOMBRE DE FAVORIS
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
    }

    setLoading(false);
  }

  // TABLEAU DE BORD CLIENT
  if (user) {
    const clientName =
      user.user_metadata?.full_name ||
      user.user_metadata?.name ||
      "Client";

    return (
      <main className="min-h-screen bg-gray-100 text-gray-950">

        {/* EN-TÊTE DU TABLEAU DE BORD */}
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
                <p className="font-bold mt-1">
                  Client MONKEY CAR
                </p>
                <p className="text-sm text-gray-300 mt-1">
                  {user.email}
                </p>
              </div>

            </div>
          </div>
        </section>

        {/* CONTENU */}
        <section className="max-w-7xl mx-auto px-4 sm:px-6 py-10">

          <div className="mb-8">
            <h2 className="text-2xl font-black">
              Mon tableau de bord
            </h2>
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

              <h3 className="font-black text-lg">
                Mon profil
              </h3>

              <p className="text-gray-500 text-sm mt-2">
                {clientName}
              </p>

              <p className="text-gray-500 text-sm break-all mt-1">
                {user.email}
              </p>
            </div>

          </div>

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
                <p className="mt-4 text-sm text-gray-600">
                  {message}
                </p>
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

          <h1 className="text-3xl font-black">
            Espace Client
          </h1>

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
