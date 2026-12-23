"use client";

import { useState } from "react";
import { supabase } from "@/lib/supabase";

export default function SuiviPage() {
  const [numero, setNumero] = useState("");
  const [commande, setCommande] = useState<any>(null);
  const [loading, setLoading] = useState(false);
  const [erreur, setErreur] = useState("");

  const rechercher = async () => {
    if (!numero.trim()) return;
    setLoading(true);
    setErreur("");
    setCommande(null);

    const { data, error } = await supabase
      .from("commandes")
      .select("*")
      .eq("suivi", numero.trim())
      .single();

    setLoading(false);

    if (error || !data) {
      setErreur("Numéro de suivi introuvable");
      return;
    }

    setCommande(data);
  };

  const getEtape = (statut: string) => {
    const etapes: Record<string, number> = {
      en_attente: 1,
      paiement_recu: 2,
      en_cours: 3,
      livre: 4,
    };
    return etapes[statut] || 1;
  };

  return (
    <div className="min-h-screen bg-gray-50 py-12 px-4">
      <div className="max-w-2xl mx-auto">
        <h1 className="text-3xl font-bold text-center mb-2">Suivi de commande</h1>
        <p className="text-center text-gray-600 mb-8">Entrez votre numéro de suivi</p>

        <div className="bg-white rounded-xl shadow p-4 mb-6 flex gap-2">
          <input
            type="text"
            placeholder="MC-XXXXXXXX"
            value={numero}
            onChange={(e) => setNumero(e.target.value)}
            className="flex-1 border rounded-lg px-4 py-3"
          />
          <button
            onClick={rechercher}
            disabled={loading}
            className="bg-red-600 hover:bg-red-700 text-white font-medium px-6 rounded-lg disabled:opacity-50"
          >
            {loading ? "..." : "Rechercher"}
          </button>
        </div>

        {erreur && (
          <div className="bg-red-50 text-red-700 p-4 rounded-lg mb-6">{erreur}</div>
        )}

        {commande && (
          <div className="bg-white rounded-xl shadow p-6 space-y-6">
            <div className="space-y-1 text-sm">
              <p><strong>Client :</strong> {commande.nom || "—"}</p>
              <p><strong>Email :</strong> {commande.mail || "—"}</p>
              <p><strong>Téléphone :</strong> {commande.telephone || "—"}</p>
              <p><strong>Adresse :</strong> {commande.adresse || "—"}</p>
              <p><strong>Total :</strong> {commande.total || "—"} €</p>
            </div>

            {/* Barre de progression */}
            <div className="relative pt-6">
              <div className="flex justify-between mb-2">
                {[1, 2, 3, 4].map((etape) => {
                  const actif = getEtape(commande.statut) >= etape;
                  return (
                    <div key={etape} className="flex flex-col items-center">
                      <div
                        className={`w-8 h-8 rounded-full flex items-center justify-center text-white text-sm font-bold ${
                          actif ? "bg-red-600" : "bg-gray-300"
                        }`}
                      >
                        {actif && etape === getEtape(commande.statut) ? "✓" : etape}
                      </div>
                      <span className="text-xs mt-2 text-center w-20">
                        {etape === 1 && "En attente"}
                        {etape === 2 && "Paiement reçu"}
                        {etape === 3 && "En cours de livraison"}
                        {etape === 4 && "Livré"}
                      </span>
                    </div>
                  );
                })}
              </div>
              <div className="absolute top-10 left-4 right-4 h-0.5 bg-gray-200 -z-10">
                <div
                  className="h-full bg-red-600 transition-all"
                  style={{
                    width: `${((getEtape(commande.statut) - 1) / 3) * 100}%`,
                  }}
                />
              </div>
            </div>
          </div>
        )}
      </div>
    </div>
  );
}