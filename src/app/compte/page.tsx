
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

  async function handleLogout() {
    const { error } = await supabase.auth.signOut();

    if (error) {
      setMessage(error.message);
    } else {
      setMessage("Vous êtes déconnecté.");
      setPassword("");
    }
  }

  if (user) {
    return (
      <main className="max-w-4xl mx-auto px-4 py-12">
        <h1 className="text-3xl font-bold mb-8">Mon compte</h1>

        <div className="grid md:grid-cols-2 gap-6">
          <div className="border rounded-xl p-6">
            <h2 className="font-bold text-xl mb-4">Mes commandes</h2>
            <p className="text-gray-500">
              Consultez ici vos commandes.
            </p>
          </div>

          <div className="border rounded-xl p-6">
            <h2 className="font-bold text-xl mb-4">Mes informations</h2>
            <p className="mb-2">
              {user.user_metadata?.full_name || "Client"}
            </p>
            <p className="text-gray-600">{user.email}</p>

            <button
              onClick={handleLogout}
              className="text-red-600 text-sm mt-5"
            >
              Se déconnecter
            </button>
          </div>
        </div>

        {message && (
          <p className="mt-5 text-sm text-gray-600">{message}</p>
        )}

        <Link
          href="/vehicules"
          className="btn-secondary inline-block mt-8"
        >
          Continuer mes achats
        </Link>
      </main>
    );
  }

  return (
    <main className="max-w-md mx-auto px-4 py-16">
      <div className="border rounded-2xl p-7 shadow-sm">
        <h1 className="text-3xl font-bold text-center mb-3">
          Espace Client
        </h1>

        <p className="text-gray-500 text-center mb-7">
          Retrouvez vos informations et vos commandes MONKEY CAR.
        </p>

        <div className="grid grid-cols-2 gap-2 mb-7">
          <button
            type="button"
            onClick={() => {
              setMode("connexion");
              setMessage("");
            }}
            className={`py-3 rounded-lg font-semibold ${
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
            className={`py-3 rounded-lg font-semibold ${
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
              <label className="block text-sm font-medium mb-2">
                Nom complet
              </label>
              <input
                type="text"
                required
                value={nom}
                onChange={(e) => setNom(e.target.value)}
                placeholder="Votre nom"
                className="w-full border rounded-lg px-4 py-3"
              />
            </div>
          )}

          <div>
            <label className="block text-sm font-medium mb-2">
              Adresse e-mail
            </label>
            <input
              type="email"
              required
              value={email}
              onChange={(e) => setEmail(e.target.value)}
              placeholder="votre@email.com"
              className="w-full border rounded-lg px-4 py-3"
            />
          </div>

          <div>
            <label className="block text-sm font-medium mb-2">
              Mot de passe
            </label>
            <input
              type="password"
              required
              minLength={6}
              value={password}
              onChange={(e) => setPassword(e.target.value)}
              placeholder="6 caractères minimum"
              className="w-full border rounded-lg px-4 py-3"
            />
          </div>

          <button
            type="submit"
            disabled={loading}
            className="w-full bg-red-600 hover:bg-red-700 text-white font-semibold py-3 rounded-lg disabled:opacity-50"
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
            className="text-red-600 font-semibold hover:underline"
          >
            Continuer sans compte
          </Link>
        </div>
      </div>
    </main>
  );
}
