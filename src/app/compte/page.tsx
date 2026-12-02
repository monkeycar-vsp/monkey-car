"use client";

import { useEffect, useState } from "react";
import Link from "next/link";

export default function ComptePage() {
  const [loggedIn, setLoggedIn] = useState(false);

  useEffect(() => {
    const user = localStorage.getItem("monkeycar-user");
    if (user) setLoggedIn(true);
  }, []);

  if (!loggedIn) {
    return (
      <div className="max-w-md mx-auto px-4 py-20 text-center">
        <h1 className="text-3xl font-bold mb-6">Espace Client</h1>
        <p className="text-gray-600 mb-8">Connectez-vous pour consulter vos commandes et factures.</p>
        <button 
          onClick={() => { localStorage.setItem("monkeycar-user", "demo"); setLoggedIn(true); }}
          className="btn-primary w-full"
        >
          Connexion démo
        </button>
        <p className="text-sm text-gray-500 mt-4">L’authentification réelle sera gérée par Supabase.</p>
      </div>
    );
  }

  return (
    <div className="max-w-4xl mx-auto px-4 py-12">
      <h1 className="text-3xl font-bold mb-8">Mon compte</h1>
      <div className="grid md:grid-cols-2 gap-6">
        <div className="border rounded-xl p-6">
          <h2 className="font-bold text-xl mb-4">Mes commandes</h2>
          <p className="text-gray-500">Aucune commande pour le moment.</p>
        </div>
        <div className="border rounded-xl p-6">
          <h2 className="font-bold text-xl mb-4">Mes informations</h2>
          <p>Client Démonstration</p>
          <button className="text-red-600 text-sm mt-4" onClick={() => { localStorage.removeItem("monkeycar-user"); setLoggedIn(false); }}>
            Se déconnecter
          </button>
        </div>
      </div>
      <Link href="/vehicules" className="btn-secondary inline-block mt-8">Continuer mes achats</Link>
    </div>
  );
}
