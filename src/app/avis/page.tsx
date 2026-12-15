
"use client";

import { useEffect, useState, FormEvent } from "react";
import Link from "next/link";
import { supabase } from "@/lib/supabase";

type Avis = {
  id: string;
  nom_affiche: string;
  note: number;
  commentaire: string;
  reponse_monkey_car: string | null;
  created_at: string;
};

const engagements = [
  {
    icon: "🏅",
    title: "Véhicules contrôlés",
    text: "Informations détaillées sur nos véhicules.",
  },
  {
    icon: "🛡️",
    title: "Paiement encadré",
    text: "Des modalités de paiement clairement expliquées.",
  },
  {
    icon: "🚚",
    title: "Livraison",
    text: "Livraison en France et en Europe.",
  },
  {
    icon: "€",
    title: "Financement",
    text: "Solutions selon les possibilités proposées.",
  },
  {
    icon: "🎧",
    title: "Service client",
    text: "Une équipe à votre écoute.",
  },
];

function Etoiles({ note }: { note: number }) {
  return (
    <span className="tracking-widest text-yellow-400" aria-label={`${note} sur 5`}>
      {"★".repeat(note)}
      <span className="text-gray-600">{"★".repeat(5 - note)}</span>
    </span>
  );
}

function dateLisible(date: string) {
  return new Date(date).toLocaleDateString("fr-FR", {
    day: "numeric",
    month: "long",
    year: "numeric",
  });
}

export default function AvisPage() {
  const [avis, setAvis] = useState<Avis[]>([]);
  const [vehiculesDisponibles, setVehiculesDisponibles] = useState<number | null>(null);
  const [chargement, setChargement] = useState(true);
  const [nom, setNom] = useState("");
  const [note, setNote] = useState(5);
  const [commentaire, setCommentaire] = useState("");
  const [envoi, setEnvoi] = useState(false);
  const [message, setMessage] = useState("");
  const [erreur, setErreur] = useState("");

  useEffect(() => {
    async function chargerDonnees() {
      setChargement(true);

      const [avisResult, vehiculesResult] = await Promise.all([
        supabase
          .from("avis_clients")
          .select(
            "id, nom_affiche, note, commentaire, reponse_monkey_car, created_at"
          )
          .eq("statut", "publie")
          .order("created_at", { ascending: false })
          .limit(30),

        supabase
          .from("Véhicules")
          .select("*", { count: "exact", head: true })
          .eq("disponibilité", "Disponible"),
      ]);

      if (!avisResult.error) {
        setAvis(avisResult.data ?? []);
      }

      if (!vehiculesResult.error) {
        setVehiculesDisponibles(vehiculesResult.count ?? 0);
      }

      setChargement(false);
    }

    chargerDonnees();
  }, []);

  const moyenne =
    avis.length > 0
      ? avis.reduce((total, item) => total + item.note, 0) / avis.length
      : 0;

  async function envoyerAvis(e: FormEvent<HTMLFormElement>) {
    e.preventDefault();
    setErreur("");
    setMessage("");

    if (nom.trim().length < 2) {
      setErreur("Veuillez saisir un nom ou un prénom.");
      return;
    }

    if (commentaire.trim().length < 10) {
      setErreur("Votre commentaire doit contenir au moins 10 caractères.");
      return;
    }

    setEnvoi(true);

    const { error } = await supabase.from("avis_clients").insert({
      nom_affiche: nom.trim(),
      note,
      commentaire: commentaire.trim(),
    });

    setEnvoi(false);

    if (error) {
      setErreur(
        "Impossible d'envoyer votre avis pour le moment. Veuillez réessayer."
      );
      return;
    }

    setMessage(
      "Merci pour votre témoignage ! Il sera publié après vérification."
    );
    setNom("");
    setNote(5);
    setCommentaire("");
  }

  return (
    <main className="min-h-screen bg-[#080808] text-white">
      {/* HERO */}
      <section className="relative overflow-hidden border-b border-red-900/40">
        <div className="absolute inset-0 bg-gradient-to-br from-black via-[#100707] to-red-950/50" />

        <div className="absolute -right-20 top-0 h-80 w-80 rounded-full bg-red-700/10 blur-3xl" />

        <div className="relative mx-auto grid max-w-7xl items-center gap-12 px-5 py-20 md:grid-cols-2 md:px-8 md:py-28">
          <div>
            <span className="inline-flex rounded-md bg-red-700 px-4 py-2 text-xs font-black uppercase tracking-[0.2em]">
              Expériences clients
            </span>

            <h1 className="mt-7 text-4xl font-black leading-tight md:text-6xl">
              Votre confiance,
              <br />
              notre <span className="text-red-600">priorité.</span>
            </h1>

            <p className="mt-6 max-w-xl text-base leading-8 text-gray-300 md:text-lg">
              Découvrez les témoignages de nos clients, nos véhicules
              disponibles et nos engagements chez MONKEY CAR.
            </p>

            <div className="mt-8 flex flex-wrap gap-4">
              <a
                href="#avis"
                className="rounded-xl bg-red-700 px-7 py-4 font-bold transition hover:bg-red-600"
              >
                Lire les avis
              </a>

              <Link
                href="/vehicules"
                className="rounded-xl border border-white/20 px-7 py-4 font-bold transition hover:border-red-600"
              >
                Nos véhicules
              </Link>
            </div>
          </div>

          <div className="relative">
            <div className="rounded-3xl border border-red-900/50 bg-black/70 p-8 text-center shadow-2xl shadow-red-950/30 md:p-12">
              <div className="text-8xl md:text-9xl">🚘</div>
              <p className="mt-6 text-3xl font-black tracking-tight">
                MONKEY <span className="text-red-600">CAR</span>
              </p>
              <p className="mt-3 text-xs uppercase tracking-[0.35em] text-gray-400">
                Voitures sans permis
              </p>
              <div className="mx-auto mt-7 h-1 w-20 rounded-full bg-red-600" />
              <p className="mt-5 text-sm text-gray-400">
                La transparence au cœur de notre engagement.
              </p>
            </div>
          </div>
        </div>
      </section>

      {/* STATISTIQUES */}
      <section className="mx-auto max-w-7xl px-5 py-16 md:px-8">
        <div className="mb-9">
          <p className="text-sm font-bold uppercase tracking-[0.2em] text-red-600">
            Transparence
          </p>
          <h2 className="mt-3 text-3xl font-black md:text-4xl">
            MONKEY CAR en chiffres
          </h2>
          <p className="mt-3 text-gray-400">
            Des informations affichées à partir des données disponibles.
          </p>
        </div>

        <div className="grid gap-5 sm:grid-cols-2 lg:grid-cols-4">
          <div className="rounded-2xl border border-white/10 bg-[#141414] p-6 transition hover:border-red-600">
            <div className="text-3xl">🚗</div>
            <p className="mt-5 text-sm text-gray-400">
              Véhicules disponibles
            </p>
            <p className="mt-2 text-4xl font-black">
              {vehiculesDisponibles === null ? "—" : vehiculesDisponibles}
            </p>
            <p className="mt-3 text-xs text-gray-500">
              Catalogue MONKEY CAR
            </p>
          </div>

          <div className="rounded-2xl border border-white/10 bg-[#141414] p-6 transition hover:border-red-600">
            <div className="text-3xl">⭐</div>
            <p className="mt-5 text-sm text-gray-400">Avis publiés</p>
            <p className="mt-2 text-4xl font-black">{avis.length}</p>
            <p className="mt-3 text-xs text-gray-500">
              Témoignages visibles
            </p>
          </div>

          <div className="rounded-2xl border border-white/10 bg-[#141414] p-6 transition hover:border-red-600">
            <div className="text-3xl">🌟</div>
            <p className="mt-5 text-sm text-gray-400">Note moyenne</p>
            <p className="mt-2 text-4xl font-black">
              {avis.length ? moyenne.toFixed(1).replace(".", ",") : "—"}
              <span className="text-lg text-gray-500"> / 5</span>
            </p>
            <p className="mt-3 text-xs text-gray-500">
              Calculée sur les avis publiés
            </p>
          </div>

          <div className="rounded-2xl border border-white/10 bg-[#141414] p-6 transition hover:border-red-600">
            <div className="text-3xl">🔒</div>
            <p className="mt-5 text-sm text-gray-400">
              Commandes et clients
            </p>
            <p className="mt-2 text-xl font-black">Données protégées</p>
            <p className="mt-3 text-xs text-gray-500">
              Informations privées non exposées
            </p>
          </div>
        </div>
      </section>

      {/* ACTIVITÉ ET LIVRAISONS */}
      <section className="mx-auto grid max-w-7xl gap-6 px-5 pb-16 md:grid-cols-2 md:px-8">
        <div className="rounded-2xl border border-white/10 bg-[#141414] p-7">
          <span className="text-3xl">📊</span>
          <h2 className="mt-5 text-xl font-black">
            Notre activité
          </h2>
          <p className="mt-3 leading-7 text-gray-400">
            Nous souhaitons vous donner une vision claire de notre activité.
            Les indicateurs complémentaires seront affichés lorsqu'ils
            pourront être calculés de manière fiable.
          </p>
          <div className="mt-6 rounded-xl border border-red-900/40 bg-black/50 p-5">
            <p className="text-sm font-bold text-red-500">
              Indicateurs complémentaires
            </p>
            <p className="mt-2 text-sm text-gray-500">
              En cours de préparation.
            </p>
          </div>
        </div>

        <div className="rounded-2xl border border-white/10 bg-[#141414] p-7">
          <span className="text-3xl">🚚</span>
          <h2 className="mt-5 text-xl font-black">
            Nos dernières livraisons
          </h2>
          <p className="mt-3 leading-7 text-gray-400">
            Retrouvez prochainement les livraisons confirmées de MONKEY CAR.
            Les noms, adresses et coordonnées des clients resteront privés.
          </p>
          <div className="mt-6 rounded-xl border border-red-900/40 bg-black/50 p-5">
            <p className="font-bold">Suivi des livraisons</p>
            <p className="mt-2 text-sm text-gray-500">
              Les données seront affichées après mise en place d'une source
              sécurisée.
            </p>
          </div>
        </div>
      </section>

      {/* AVIS */}
      <section id="avis" className="border-y border-white/10 bg-[#101010] py-16">
        <div className="mx-auto max-w-7xl px-5 md:px-8">
          <div className="flex flex-wrap items-end justify-between gap-5">
            <div>
              <p className="text-sm font-bold uppercase tracking-[0.2em] text-red-600">
                Témoignages
              </p>
              <h2 className="mt-3 text-3xl font-black md:text-4xl">
                Les avis de nos clients
              </h2>
            </div>

            <div className="rounded-xl border border-white/10 bg-black px-5 py-4">
              <p className="text-sm text-gray-400">Note moyenne</p>
              <p className="mt-1 text-2xl font-black">
                {avis.length ? moyenne.toFixed(1).replace(".", ",") : "—"}
                <span className="ml-2 text-yellow-400">★</span>
              </p>
            </div>
          </div>

          {chargement ? (
            <div className="py-16 text-center text-gray-400">
              Chargement des avis...
            </div>
          ) : avis.length === 0 ? (
            <div className="mt-9 rounded-2xl border border-dashed border-red-900/60 bg-black/50 px-6 py-14 text-center">
              <div className="text-5xl">⭐</div>
              <h3 className="mt-5 text-2xl font-black">
                Votre expérience compte !
              </h3>
              <p className="mx-auto mt-3 max-w-xl text-gray-400">
                Aucun avis n'est encore publié. Les témoignages seront
                affichés ici après validation.
              </p>
            </div>
          ) : (
            <div className="mt-9 grid gap-5 md:grid-cols-2">
              {avis.map((item) => (
                <article
                  key={item.id}
                  className="rounded-2xl border border-white/10 bg-[#171717] p-6 transition hover:border-red-800"
                >
                  <div className="flex items-start justify-between gap-3">
                    <div>
                      <h3 className="font-bold">{item.nom_affiche}</h3>
                      <p className="mt-1 text-xs text-gray-500">
                        {dateLisible(item.created_at)}
                      </p>
                    </div>
                    <Etoiles note={item.note} />
                  </div>

                  <p className="mt-5 leading-7 text-gray-300">
                    “{item.commentaire}”
                  </p>

                  {item.reponse_monkey_car && (
                    <div className="mt-6 rounded-xl border-l-2 border-red-600 bg-black/50 p-4">
                      <p className="text-xs font-black uppercase tracking-wider text-red-500">
                        Réponse de MONKEY CAR
                      </p>
                      <p className="mt-2 text-sm leading-6 text-gray-300">
                        {item.reponse_monkey_car}
                      </p>
                    </div>
                  )}
                </article>
              ))}
            </div>
          )}
        </div>
      </section>

      {/* FORMULAIRE */}
      <section id="deposer-avis" className="mx-auto grid max-w-7xl gap-10 px-5 py-16 md:grid-cols-2 md:px-8">
        <div>
          <p className="text-sm font-bold uppercase tracking-[0.2em] text-red-600">
            Votre témoignage
          </p>
          <h2 className="mt-3 text-3xl font-black md:text-4xl">
            Partagez votre expérience
          </h2>
          <p className="mt-5 leading-8 text-gray-400">
            Vous avez échangé avec MONKEY CAR ou acheté un véhicule ?
            Votre retour nous aide à améliorer notre service et informe
            les futurs clients.
          </p>

          <div className="mt-8 rounded-2xl border border-white/10 bg-[#141414] p-6">
            <p className="font-bold">Notre engagement</p>
            <p className="mt-2 text-sm leading-6 text-gray-400">
              Les avis positifs comme négatifs sont acceptés. Chaque
              témoignage est examiné avant publication. Un avis négatif
              ne sera pas refusé simplement parce qu'il est négatif.
            </p>
          </div>
        </div>

        <form
          onSubmit={envoyerAvis}
          className="rounded-2xl border border-white/10 bg-[#141414] p-7"
        >
          <h3 className="text-xl font-black">Déposer un avis</h3>

          <label className="mt-6 block text-sm font-semibold">
            Votre nom ou prénom
          </label>
          <input
            value={nom}
            onChange={(e) => setNom(e.target.value)}
            maxLength={60}
            required
            placeholder="Exemple : Jean"
            className="mt-2 w-full rounded-xl border border-white/10 bg-black px-4 py-3 text-white outline-none transition focus:border-red-600"
          />

          <label className="mt-6 block text-sm font-semibold">
            Votre note
          </label>
          <div className="mt-3 flex gap-2">
            {[1, 2, 3, 4, 5].map((value) => (
              <button
                key={value}
                type="button"
                onClick={() => setNote(value)}
                aria-label={`Donner ${value} étoiles`}
                className={`text-3xl transition ${
                  value <= note ? "text-yellow-400" : "text-gray-600"
                }`}
              >
                ★
              </button>
            ))}
          </div>

          <label className="mt-6 block text-sm font-semibold">
            Votre commentaire
          </label>
          <textarea
            value={commentaire}
            onChange={(e) => setCommentaire(e.target.value)}
            minLength={10}
            maxLength={1500}
            required
            rows={5}
            placeholder="Racontez votre expérience avec MONKEY CAR..."
            className="mt-2 w-full resize-y rounded-xl border border-white/10 bg-black px-4 py-3 text-white outline-none transition focus:border-red-600"
          />

          {erreur && (
            <p role="alert" className="mt-4 rounded-lg bg-red-950/50 p-3 text-sm text-red-300">
              {erreur}
            </p>
          )}

          {message && (
            <p role="status" className="mt-4 rounded-lg bg-green-950/40 p-3 text-sm text-green-300">
              {message}
            </p>
          )}

          <button
            type="submit"
            disabled={envoi}
            className="mt-6 w-full rounded-xl bg-red-700 px-6 py-4 font-black transition hover:bg-red-600 disabled:cursor-not-allowed disabled:opacity-50"
          >
            {envoi ? "Envoi en cours..." : "Envoyer mon avis"}
          </button>

          <p className="mt-4 text-xs leading-5 text-gray-500">
            Votre avis sera soumis à validation avant publication.
          </p>
        </form>
      </section>

      {/* ENGAGEMENTS */}
      <section className="border-t border-white/10 bg-[#101010] py-16">
        <div className="mx-auto max-w-7xl px-5 md:px-8">
          <p className="text-sm font-bold uppercase tracking-[0.2em] text-red-600">
            Nos engagements
          </p>
          <h2 className="mt-3 text-3xl font-black md:text-4xl">
            L'engagement MONKEY <span className="text-red-600">CAR</span>
          </h2>

          <div className="mt-9 grid gap-4 sm:grid-cols-2 lg:grid-cols-5">
            {engagements.map((item) => (
              <div
                key={item.title}
                className="rounded-2xl border border-white/10 bg-[#171717] p-6 text-center transition hover:-translate-y-1 hover:border-red-600"
              >
                <div className="text-4xl">{item.icon}</div>
                <h3 className="mt-4 font-bold">{item.title}</h3>
                <p className="mt-3 text-sm leading-6 text-gray-400">
                  {item.text}
                </p>
              </div>
            ))}
          </div>
        </div>
      </section>

      {/* CTA */}
      <section className="border-t border-red-900/50 bg-gradient-to-r from-black via-[#170707] to-red-950/50 px-5 py-16 text-center">
        <p className="text-sm font-bold uppercase tracking-[0.2em] text-red-500">
          MONKEY CAR
        </p>
        <h2 className="mt-4 text-3xl font-black md:text-4xl">
          Votre prochaine voiture vous attend.
        </h2>
        <p className="mt-4 text-gray-300">
          Découvrez les véhicules proposés par MONKEY CAR.
        </p>
        <Link
          href="/vehicules"
          className="mt-8 inline-flex rounded-xl bg-red-700 px-9 py-4 font-black transition hover:bg-red-600"
        >
          Découvrir nos véhicules →
        </Link>
      </section>
    </main>
  );
}
