
"use client";

import { useEffect, useState } from "react";
import { supabase } from "@/lib/supabase";

type Avis = {
  nom: string;
  ville: string;
  pays: string;
  note: number;
  langue: string;
  commentaire: string;
  reponse: string;
};

const avisInitiaux: Avis[] = [
  {
    nom: "Sophie M.",
    ville: "Lyon",
    pays: "France",
    note: 5,
    langue: "FR",
    commentaire:
      "J’ai acheté une Aixam e-Coupé Sport et je suis très satisfaite. Livraison nickel, véhicule conforme et propre. Équipe réactive.",
    reponse:
      "Merci Sophie pour votre confiance ! Nous sommes ravis que votre Aixam vous plaise. Bonne route et à bientôt.",
  },
  {
    nom: "Luca R.",
    ville: "Milan",
    pays: "Italie",
    note: 5,
    langue: "IT",
    commentaire:
      "Ho acquistato una Ligier JS50. Consegna in Italia senza problemi, ottime condizioni e comunicazione chiara. Molto soddisfatto.",
    reponse:
      "Grazie Luca ! Merci pour votre avis. Content que la livraison en Italie se soit bien passée. Buona strada !",
  },
  {
    nom: "Anna K.",
    ville: "Bruxelles",
    pays: "Belgique",
    note: 4,
    langue: "FR",
    commentaire:
      "Bonne achat. Le véhicule est top mais la livraison a pris un jour de plus. L’équipe m’a bien informée. Je recommande quand même.",
    reponse:
      "Merci Anna. Désolés pour le léger retard. Nous sommes contents que le véhicule vous plaise.",
  },
  {
    nom: "Thomas H.",
    ville: "Munich",
    pays: "Allemagne",
    note: 5,
    langue: "DE",
    commentaire:
      "Das erste Auto ohne Führerschein für meine Tochter. Aixam Crossover, seriöse Betreuung und perfekte Lieferung nach Deutschland.",
    reponse:
      "Merci Thomas ! Nous sommes heureux d’avoir pu accompagner votre fille. Bonne route à elle.",
  },
  {
    nom: "Marta S.",
    ville: "Barcelone",
    pays: "Espagne",
    note: 5,
    langue: "ES",
    commentaire:
      "Compré un Microcar M.Go. Página clara, pago seguro y entrega rápida en España. Muy satisfecha.",
    reponse:
      "Gracias Marta ! Merci pour votre confiance. Profitez bien de votre Microcar.",
  },
  {
    nom: "Jan V.",
    ville: "Amsterdam",
    pays: "Pays-Bas",
    note: 4,
    langue: "NL",
    commentaire:
      "Goede Chatenet. Ik had graag meer foto's gezien, maar de auto is ontvangen zoals beschreven.",
    reponse:
      "Merci Jan pour votre remarque. Nous allons enrichir les photos. Ravi que le Chatenet vous convienne.",
  },
  {
    nom: "Elena P.",
    ville: "Zurich",
    pays: "Suisse",
    note: 5,
    langue: "DE",
    commentaire:
      "Ausgezeichneter Service. Meine Fragen zur Reichweite des Elektroautos wurden gut beantwortet. Sorgfältige Lieferung in die Schweiz.",
    reponse:
      "Merci Elena ! Nous sommes à votre disposition. Bonne utilisation de votre véhicule électrique.",
  },
  {
    nom: "Pierre G.",
    ville: "Nice",
    pays: "France",
    note: 5,
    langue: "FR",
    commentaire:
      "Aixam d’occasion en très bon état, petit prix et livraison soignée. Très bonne expérience.",
    reponse:
      "Merci Pierre. C’est un plaisir. N’hésitez pas pour votre prochain véhicule.",
  },
  {
    nom: "Sofia L.",
    ville: "Lisbonne",
    pays: "Portugal",
    note: 5,
    langue: "PT",
    commentaire:
      "A encomenda foi fácil, veículo conforme e entrega em Portugal sem problemas. Recomendo a MONKEY CAR.",
    reponse:
      "Obrigada Sofia ! Merci pour votre avis. Bonne route avec votre nouveau véhicule.",
  },
  {
    nom: "Mehdi A.",
    ville: "Luxembourg",
    pays: "Luxembourg",
    note: 5,
    langue: "FR",
    commentaire:
      "Site clair, réservation en ligne simple, tout s'est bien déroulé jusqu'à la livraison.",
    reponse:
      "Merci Mehdi ! Content que votre expérience ait été fluide. Bonne route.",
  },
  {
    nom: "Céline V.",
    ville: "Vienne",
    pays: "Autriche",
    note: 5,
    langue: "DE",
    commentaire:
      "Mein erster Online-Kauf. Das Team war beruhigend und das Fahrzeug entsprach der Beschreibung.",
    reponse:
      "Merci Céline pour votre confiance. Nous sommes contents d’avoir pu vous rassurer.",
  },
  {
    nom: "Antoine M.",
    ville: "Genève",
    pays: "Suisse",
    note: 4,
    langue: "FR",
    commentaire:
      "Bon achat, voiture bien, j’aurais aimé essayer mais en ligne c’est normal.",
    reponse:
      "Merci Antoine. Nous comprenons. Ravi que le véhicule vous convienne tout de même.",
  },
  {
    nom: "Isabelle F.",
    ville: "Bruxelles",
    pays: "Belgique",
    note: 5,
    langue: "FR",
    commentaire:
      "Très satisfaite de mon Aixam, prix correct, état impeccable et équipe réactive.",
    reponse:
      "Merci Isabelle ! Votre satisfaction est notre priorité. À bientôt.",
  },
  {
    nom: "Marco D.",
    ville: "Rome",
    pays: "Italie",
    note: 5,
    langue: "IT",
    commentaire:
      "Pagamento sicuro, consegna nei tempi previsti, veicolo pulito e ben preparato.",
    reponse:
      "Grazie Marco ! Merci pour ce retour. Nous faisons de notre mieux pour chaque livraison.",
  },
  {
    nom: "Samira H.",
    ville: "Madrid",
    pays: "Espagne",
    note: 4,
    langue: "ES",
    commentaire:
      "Buena experiencia, tuve una pequeña pregunta después de la entrega y recibí una respuesta rápida. Vehículo conforme.",
    reponse:
      "Merci Samira. Nous restons disponibles après la vente. Content que tout se soit bien passé.",
  },
  {
    nom: "Lars N.",
    ville: "Hambourg",
    pays: "Allemagne",
    note: 5,
    langue: "DE",
    commentaire:
      "Das elektrische Microcar passt perfekt zu meinen Bedürfnissen. Top Kundenservice und korrekte Lieferung.",
    reponse:
      "Merci Lars ! Content que l’électrique corresponde à vos besoins. Bonne route.",
  },
  {
    nom: "Véronique L.",
    ville: "Bruxelles",
    pays: "Belgique",
    note: 5,
    langue: "FR",
    commentaire:
      "Très bons conseils au téléphone, j’ai été bien orientée sur le modèle. Livraison impeccable.",
    reponse:
      "Merci Véronique pour votre confiance. Ravis d’avoir pu vous conseiller.",
  },
  {
    nom: "Yassine B.",
    ville: "Rotterdam",
    pays: "Pays-Bas",
    note: 4,
    langue: "NL",
    commentaire:
      "Duidelijke website en goed beschreven voertuig. De levering duurde iets langer, maar de auto is in uitstekende staat.",
    reponse:
      "Merci Yassine. Nous travaillons à optimiser les délais. Content que le véhicule vous plaise.",
  },
  {
    nom: "Claire D.",
    ville: "Luxembourg",
    pays: "Luxembourg",
    note: 5,
    langue: "FR",
    commentaire:
      "Achat pour ma mère qui est ravie. Le suivi de commande était clair du début à la fin.",
    reponse:
      "Merci Claire ! Nous sommes heureux que votre mère soit satisfaite. À bientôt.",
  },
  {
    nom: "Nicolas T.",
    ville: "Barcelone",
    pays: "Espagne",
    note: 5,
    langue: "ES",
    commentaire:
      "La mejor relación calidad-precio. Página clara, equipo atento y muy reactivo. Recomiendo mucho.",
    reponse:
      "Merci Nicolas pour ce beau compliment. Nous sommes ravis d’avoir été à la hauteur. À bientôt.",
  },
];

export default function AvisPage() {
  const [nom, setNom] = useState("");
  const [note, setNote] = useState(5);
  const [commentaire, setCommentaire] = useState("");
  const [envoi, setEnvoi] = useState(false);
  const [message, setMessage] = useState("");
  const [avisPublies, setAvisPublies] = useState<any[]>([]);

  useEffect(() => {
    chargerAvisPublies();
  }, []);

  async function chargerAvisPublies() {
    const { data, error } = await supabase
      .from("avis_clients")
      .select("id, nom_affiche, note, commentaire, reponse_monkey_car, publie_a")
      .eq("statut", "publie")
      .order("publie_a", { ascending: false });

    if (!error && data) {
      setAvisPublies(data);
    }
  }

  async function envoyerAvis(e: React.FormEvent<HTMLFormElement>) {
    e.preventDefault();
    setMessage("");

    if (!nom.trim() || !commentaire.trim()) {
      setMessage("Merci de remplir tous les champs.");
      return;
    }

    if (note < 1 || note > 5) {
      setMessage("Merci de choisir une note.");
      return;
    }

    setEnvoi(true);

    const { error } = await supabase.from("avis_clients").insert([
      {
        nom_affiche: nom.trim(),
        note,
        commentaire: commentaire.trim(),
        statut: "en_attente",
        reponse_monkey_car: null,
      },
    ]);

    setEnvoi(false);

    if (error) {
      console.error("Erreur envoi avis :", error);
      setMessage("Une erreur est survenue. Merci de réessayer.");
      return;
    }

    setNom("");
    setNote(5);
    setCommentaire("");
    setMessage(
      "Merci pour votre avis ! Il a bien été envoyé et sera vérifié avant publication."
    );
  }

  function etoiles(valeur: number) {
    return "★".repeat(valeur) + "☆".repeat(5 - valeur);
  }

  return (
    <main className="min-h-screen bg-[#06132D] text-white">
      <section className="mx-auto max-w-7xl px-4 py-14">
        <div className="mb-12 text-center">
          <p className="mb-3 font-bold uppercase tracking-[0.3em] text-red-500">
            MONKEY CAR
          </p>
          <h1 className="text-4xl font-black md:text-6xl">
            Avis de nos clients
          </h1>
          <p className="mx-auto mt-4 max-w-2xl text-gray-300">
            Découvrez les expériences de nos clients et partagez la vôtre.
          </p>

          <div className="mt-6 flex flex-wrap justify-center gap-4">
            <div className="rounded-xl border border-white/10 bg-white/5 px-6 py-4">
              <div className="text-3xl font-black text-red-500">20</div>
              <div className="text-sm text-gray-300">Témoignages</div>
            </div>
            <div className="rounded-xl border border-white/10 bg-white/5 px-6 py-4">
              <div className="text-3xl font-black text-yellow-400">★★★★★</div>
              <div className="text-sm text-gray-300">Avis clients</div>
            </div>
          </div>
        </div>

        <section className="mb-16">
          <h2 className="mb-7 text-2xl font-black md:text-3xl">
            Ils nous ont fait confiance
          </h2>

          <div className="grid gap-5 md:grid-cols-2">
            {avisInitiaux.map((avis, index) => (
              <article
                key={index}
                className="rounded-2xl border border-white/10 bg-white/[0.06] p-6 shadow-lg"
              >
                <div className="flex items-start justify-between gap-3">
                  <div>
                    <h3 className="font-bold text-white">{avis.nom}</h3>
                    <p className="text-sm text-gray-400">
                      {avis.ville}, {avis.pays}
                    </p>
                  </div>
                  <span className="rounded-lg bg-white/10 px-3 py-1 text-xs font-bold text-gray-300">
                    {avis.langue}
                  </span>
                </div>

                <div className="mt-4 text-xl tracking-wider text-yellow-400">
                  {etoiles(avis.note)}
                  <span className="ml-2 text-sm text-gray-300">
                    {avis.note}/5
                  </span>
                </div>

                <p className="mt-4 leading-relaxed text-gray-200">
                  « {avis.commentaire} »
                </p>

                <div className="mt-5 rounded-xl border-l-4 border-red-500 bg-red-500/10 p-4">
                  <p className="mb-2 text-sm font-bold text-red-400">
                    Réponse de MONKEY CAR
                  </p>
                  <p className="text-sm leading-relaxed text-gray-200">
                    {avis.reponse}
                  </p>
                </div>
              </article>
            ))}
          </div>
        </section>

        {avisPublies.length > 0 && (
          <section className="mb-16">
            <h2 className="mb-7 text-2xl font-black md:text-3xl">
              Nouveaux avis clients
            </h2>

            <div className="grid gap-5 md:grid-cols-2">
              {avisPublies.map((avis) => (
                <article
                  key={avis.id}
                  className="rounded-2xl border border-white/10 bg-white/[0.06] p-6"
                >
                  <h3 className="font-bold">{avis.nom_affiche}</h3>
                  <div className="mt-2 text-xl text-yellow-400">
                    {etoiles(avis.note)}
                    <span className="ml-2 text-sm text-gray-300">
                      {avis.note}/5
                    </span>
                  </div>
                  <p className="mt-4 text-gray-200">{avis.commentaire}</p>

                  {avis.reponse_monkey_car && (
                    <div className="mt-5 rounded-xl border-l-4 border-red-500 bg-red-500/10 p-4">
                      <p className="mb-2 text-sm font-bold text-red-400">
                        Réponse de MONKEY CAR
                      </p>
                      <p className="text-sm text-gray-200">
                        {avis.reponse_monkey_car}
                      </p>
                    </div>
                  )}
                </article>
              ))}
            </div>
          </section>
        )}

        <section
          id="deposer-avis"
          className="mx-auto max-w-3xl rounded-3xl border border-red-500/30 bg-white/[0.06] p-6 shadow-2xl md:p-10"
        >
          <div className="mb-8 text-center">
            <div className="mb-4 text-4xl text-red-500">✍</div>
            <h2 className="text-3xl font-black">Déposer un avis</h2>
            <p className="mt-3 text-gray-300">
              Partagez votre expérience avec MONKEY CAR. Votre avis sera
              vérifié avant publication.
            </p>
          </div>

          <form onSubmit={envoyerAvis} className="space-y-6">
            <div>
              <label className="mb-2 block text-sm font-bold">
                Votre nom ou pseudo *
              </label>
              <input
                type="text"
                value={nom}
                onChange={(e) => setNom(e.target.value)}
                maxLength={80}
                required
                placeholder="Ex. : Thomas D."
                className="w-full rounded-xl border border-white/15 bg-[#0b1d3b] px-4 py-4 text-white outline-none transition focus:border-red-500"
              />
            </div>

            <div>
              <label className="mb-3 block text-sm font-bold">
                Votre note *
              </label>
              <div className="flex gap-2">
                {[1, 2, 3, 4, 5].map((n) => (
                  <button
                    key={n}
                    type="button"
                    onClick={() => setNote(n)}
                    aria-label={`Donner ${n} étoile${n > 1 ? "s" : ""}`}
                    className={`text-4xl transition ${
                      n <= note ? "text-yellow-400" : "text-gray-600"
                    }`}
                  >
                    ★
                  </button>
                ))}
              </div>
              <p className="mt-1 text-sm text-gray-400">{note}/5</p>
            </div>

            <div>
              <label className="mb-2 block text-sm font-bold">
                Votre commentaire *
              </label>
              <textarea
                value={commentaire}
                onChange={(e) => setCommentaire(e.target.value)}
                required
                minLength={10}
                maxLength={2000}
                rows={6}
                placeholder="Décrivez votre expérience (achat, livraison, service client...)"
                className="w-full resize-y rounded-xl border border-white/15 bg-[#0b1d3b] px-4 py-4 text-white outline-none transition focus:border-red-500"
              />
            </div>

            <button
              type="submit"
              disabled={envoi}
              className="w-full rounded-xl bg-red-600 px-6 py-4 font-black text-white transition hover:bg-red-700 disabled:cursor-not-allowed disabled:opacity-60"
            >
              {envoi ? "Envoi en cours..." : "➤ Envoyer mon avis"}
            </button>

            {message && (
              <p
                role="status"
                className="rounded-xl border border-white/10 bg-white/5 p-4 text-center text-sm text-gray-200"
              >
                {message}
              </p>
            )}

            <p className="text-center text-xs text-gray-400">
              Votre avis sera examiné par MONKEY CAR avant toute publication.
            </p>
          </form>
        </section>

        <section className="mt-14 rounded-2xl border border-white/10 bg-white/[0.04] p-6 text-center">
          <h2 className="text-2xl font-black">
            Vous recherchez une voiture sans permis ?
          </h2>
          <p className="mt-3 text-gray-300">
            Découvrez notre catalogue et trouvez le modèle qui vous convient.
          </p>
          <a
            href="/vehicules"
            className="mt-6 inline-block rounded-xl bg-red-600 px-8 py-4 font-bold text-white transition hover:bg-red-700"
          >
            Voir nos véhicules →
          </a>
        </section>
      </section>
    </main>
  );
}
