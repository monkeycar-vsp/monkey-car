
import Link from "next/link";

export default function HomePage() {
  return (
    <main className="min-h-screen overflow-x-hidden bg-[#06132D] text-white">

      {/* BANDEAU D'INFORMATIONS */}
      <div className="border-b border-white/10 bg-gradient-to-r from-red-700 via-[#091C40] to-[#06132D]">
        <div className="mx-auto flex max-w-7xl flex-wrap items-center justify-center gap-x-8 gap-y-3 px-4 py-3 text-center text-xs font-semibold sm:justify-between sm:text-sm">
          <span>🚚 Livraison en France et en Europe</span>
          <span>🛡️ Découvrez nos véhicules sans permis</span>
          <span>🚘 Catalogue en ligne</span>
          <span>💬 Accompagnement client</span>
        </div>
      </div>

      {/* HERO */}
      <section className="relative overflow-hidden border-b border-blue-400/20">

        {/* EFFETS LUMINEUX */}
        <div className="pointer-events-none absolute -right-40 top-10 h-96 w-96 rounded-full bg-blue-600/20 blur-[120px]" />
        <div className="pointer-events-none absolute -left-40 bottom-0 h-96 w-96 rounded-full bg-red-600/10 blur-[120px]" />

        <div className="relative mx-auto grid max-w-7xl items-center gap-12 px-5 py-16 sm:px-8 sm:py-24 lg:grid-cols-2 lg:gap-10 lg:py-28">

          {/* TEXTE */}
          <div className="relative z-10 min-w-0">

            <div className="mb-6 flex items-center gap-3">
              <span className="h-[2px] w-10 bg-red-500" />
              <p className="text-xs font-bold uppercase tracking-[0.35em] text-blue-200 sm:text-sm">
                Liberté. Style. Simplicité.
              </p>
            </div>

            <h1 className="text-4xl font-black leading-[1.08] tracking-tight sm:text-6xl lg:text-7xl">
              VOTRE LIBERTÉ
              <br />
              <span className="bg-gradient-to-r from-red-400 via-red-500 to-red-600 bg-clip-text text-transparent">
                COMMENCE ICI.
              </span>
            </h1>

            <div className="my-7 h-1.5 w-28 rounded-full bg-gradient-to-r from-red-500 to-blue-500" />

            <h2 className="mb-5 text-xl font-bold sm:text-3xl">
              Découvrez l'univers Monkey Car
            </h2>

            <p className="mb-9 max-w-xl text-sm leading-8 text-blue-100/70 sm:text-base">
              Notre sélection de voitures sans permis, avec un catalogue
              accessible en quelques clics. Découvrez les modèles,
              leurs caractéristiques et trouvez le véhicule qui vous correspond.
            </p>

            {/* BOUTONS */}
            <div className="flex flex-col gap-4 sm:flex-row sm:flex-wrap">
              <Link
                href="/vehicules"
                className="group inline-flex items-center justify-center gap-3 rounded-xl border border-red-400/50 bg-gradient-to-r from-red-600 to-red-700 px-7 py-4 text-sm font-bold shadow-[0_0_30px_rgba(220,38,38,0.22)] transition duration-300 hover:-translate-y-1 hover:shadow-[0_0_40px_rgba(220,38,38,0.4)]"
              >
                🚘 Voir nos véhicules
                <span className="text-xl transition group-hover:translate-x-1">→</span>
              </Link>

              <Link
                href="/vehicules"
                className="inline-flex items-center justify-center gap-3 rounded-xl border border-blue-200/50 bg-white/5 px-7 py-4 text-sm font-bold backdrop-blur transition duration-300 hover:-translate-y-1 hover:border-blue-400 hover:bg-blue-500/10"
              >
                <span className="text-lg">▦</span>
                Voir le catalogue
              </Link>
            </div>

            {/* PETITS AVANTAGES */}
            <div className="mt-10 flex flex-wrap gap-x-7 gap-y-4 text-xs font-medium text-blue-100/75 sm:text-sm">
              <span>✓ Voitures sans permis</span>
              <span>✓ Catalogue en ligne</span>
              <span>✓ Commande en ligne</span>
            </div>
          </div>

          {/* VISUEL VOITURE */}
          <div className="relative min-w-0">

            <div className="absolute inset-0 rounded-full bg-blue-500/20 blur-[90px]" />

            <div className="absolute -inset-3 rounded-[2rem] border border-blue-400/20 bg-gradient-to-br from-blue-500/10 to-transparent" />

            <div className="relative overflow-hidden rounded-[1.5rem] border border-blue-300/20 bg-[#091B39]/80 shadow-[0_20px_80px_rgba(0,0,0,0.45)]">

              <div className="absolute inset-0 bg-gradient-to-br from-blue-400/10 via-transparent to-red-500/10" />

              <img
                src="/images/voiture-bleue.jpg"
                alt="Voiture sans permis présentée par Monkey Car"
                className="relative h-72 w-full object-cover sm:h-[450px] lg:h-[490px]"
              />

              <div className="absolute inset-x-0 bottom-0 bg-gradient-to-t from-[#06132D] via-[#06132D]/70 to-transparent px-6 pb-7 pt-20 sm:px-8">

                <p className="text-xs font-black uppercase tracking-[0.35em] text-red-400">
                  MONKEY CAR
                </p>

                <h2 className="mt-3 text-2xl font-black sm:text-3xl">
                  Prenez la route autrement.
                </h2>

                <p className="mt-2 text-sm text-blue-100/70">
                  Découvrez notre univers automobile.
                </p>
              </div>
            </div>

            <div className="absolute -bottom-4 left-1/2 h-1 w-2/3 -translate-x-1/2 rounded-full bg-blue-400 blur-md" />
          </div>
        </div>
      </section>

      {/* BANDEAU AVANTAGES */}
      <section className="border-y border-blue-400/20 bg-[#091B39]">
        <div className="mx-auto grid max-w-7xl grid-cols-2 gap-7 px-5 py-10 sm:px-8 lg:grid-cols-4 lg:gap-5">

          <div className="flex items-center justify-center gap-3">
            <span className="text-3xl text-red-500">🛡️</span>
            <div>
              <p className="font-bold">Véhicules</p>
              <p className="text-xs text-blue-200/60">Sans permis</p>
            </div>
          </div>

          <div className="flex items-center justify-center gap-3">
            <span className="text-3xl text-red-500">🚘</span>
            <div>
              <p className="font-bold">Catalogue</p>
              <p className="text-xs text-blue-200/60">En ligne</p>
            </div>
          </div>

          <div className="flex items-center justify-center gap-3">
            <span className="text-3xl text-red-500">🚚</span>
            <div>
              <p className="font-bold">Livraison</p>
              <p className="text-xs text-blue-200/60">France et Europe</p>
            </div>
          </div>

          <div className="flex items-center justify-center gap-3">
            <span className="text-3xl text-red-500">🎧</span>
            <div>
              <p className="font-bold">Contact</p>
              <p className="text-xs text-blue-200/60">Accompagnement client</p>
            </div>
          </div>

        </div>
      </section>

      {/* ENGAGEMENTS */}
      <section
        id="engagements"
        className="mx-auto max-w-7xl px-5 py-20 sm:px-8 sm:py-28"
      >

        <div className="mb-14 text-center">
          <p className="mb-4 text-xs font-bold uppercase tracking-[0.35em] text-red-400 sm:text-sm">
            L'esprit Monkey Car
          </p>

          <h2 className="text-3xl font-black sm:text-5xl">
            UNE AUTRE FAÇON DE CHOISIR
            <span className="block mt-2 text-blue-400">
              VOTRE VÉHICULE.
            </span>
          </h2>

          <p className="mx-auto mt-6 max-w-2xl text-sm leading-8 text-blue-100/60 sm:text-base">
            Découvrez une expérience simple pour consulter nos voitures
            sans permis, comparer les modèles et préparer votre commande.
          </p>
        </div>

        <div className="grid gap-6 md:grid-cols-3">

          <div className="group rounded-2xl border border-blue-300/15 bg-gradient-to-br from-[#10294F] to-[#09172F] p-7 transition duration-300 hover:-translate-y-2 hover:border-red-500/50">
            <div className="mb-6 flex h-14 w-14 items-center justify-center rounded-xl bg-red-500/10 text-3xl">
              🚘
            </div>
            <h3 className="mb-4 text-xl font-bold">
              Notre catalogue
            </h3>
            <p className="text-sm leading-7 text-blue-100/60">
              Parcourez nos annonces et découvrez les modèles disponibles,
              leurs photos et leurs caractéristiques.
            </p>
            <Link href="/vehicules" className="mt-6 inline-block text-sm font-bold text-red-400 transition hover:text-red-300">
              Voir les véhicules →
            </Link>
          </div>

          <div className="group rounded-2xl border border-blue-300/15 bg-gradient-to-br from-[#10294F] to-[#09172F] p-7 transition duration-300 hover:-translate-y-2 hover:border-red-500/50">
            <div className="mb-6 flex h-14 w-14 items-center justify-center rounded-xl bg-red-500/10 text-3xl">
              💳
            </div>
            <h3 className="mb-4 text-xl font-bold">
              Commande en ligne
            </h3>
            <p className="text-sm leading-7 text-blue-100/60">
              Retrouvez les informations de votre commande et les
              instructions de paiement directement sur le site.
            </p>
            <Link href="/panier" className="mt-6 inline-block text-sm font-bold text-red-400 transition hover:text-red-300">
              Accéder au panier →
            </Link>
          </div>

          <div className="group rounded-2xl border border-blue-300/15 bg-gradient-to-br from-[#10294F] to-[#09172F] p-7 transition duration-300 hover:-translate-y-2 hover:border-red-500/50">
            <div className="mb-6 flex h-14 w-14 items-center justify-center rounded-xl bg-red-500/10 text-3xl">
              📦
            </div>
            <h3 className="mb-4 text-xl font-bold">
              Suivi de commande
            </h3>
            <p className="text-sm leading-7 text-blue-100/60">
              Consultez les informations de suivi et l'évolution
              de votre commande.
            </p>
            <Link href="/suivi" className="mt-6 inline-block text-sm font-bold text-red-400 transition hover:text-red-300">
              Suivre ma commande →
            </Link>
          </div>

        </div>
      </section>

      {/* APPEL À L'ACTION */}
      <section className="px-5 pb-20 sm:px-8 sm:pb-28">
        <div className="relative mx-auto max-w-7xl overflow-hidden rounded-3xl border border-blue-300/20 bg-gradient-to-r from-[#10294F] via-[#0B1C3A] to-[#10294F] px-6 py-14 text-center shadow-2xl sm:px-16 sm:py-20">

          <div className="pointer-events-none absolute -right-20 -top-20 h-72 w-72 rounded-full bg-blue-500/20 blur-[90px]" />
          <div className="pointer-events-none absolute -bottom-20 -left-20 h-72 w-72 rounded-full bg-red-500/15 blur-[90px]" />

          <div className="relative">
            <p className="mb-5 text-xs font-bold uppercase tracking-[0.3em] text-red-400 sm:text-sm">
              Votre prochaine voiture vous attend
            </p>

            <h2 className="text-3xl font-black sm:text-5xl">
              PRÊT À DÉCOUVRIR
              <span className="block mt-2 text-blue-400">
                NOS MODÈLES ?
              </span>
            </h2>

            <p className="mx-auto mt-6 max-w-xl text-sm leading-8 text-blue-100/70 sm:text-base">
              Explorez notre catalogue et trouvez le véhicule
              qui correspond à vos besoins.
            </p>

            <Link
              href="/vehicules"
              className="mt-9 inline-flex items-center justify-center gap-3 rounded-xl bg-gradient-to-r from-red-600 to-red-700 px-9 py-4 text-sm font-black shadow-lg shadow-red-950/40 transition duration-300 hover:-translate-y-1 hover:shadow-red-600/30"
            >
              EXPLORER LE CATALOGUE
              <span className="text-lg">→</span>
            </Link>
          </div>
        </div>
      </section>

      {/* PIED DE PAGE */}
      <footer className="border-t border-blue-300/15 bg-[#040D20]">
        <div className="mx-auto flex max-w-7xl flex-col items-center justify-between gap-7 px-5 py-10 text-center sm:flex-row sm:px-8 sm:text-left">

          <div>
            <p className="text-2xl font-black tracking-wider">
              MONKEY <span className="text-red-500">CAR</span>
            </p>
            <p className="mt-2 text-xs font-semibold uppercase tracking-[0.25em] text-blue-200/50">
              Liberté. Style. Simplicité.
            </p>
          </div>

          <div className="flex flex-wrap justify-center gap-6 text-sm text-blue-100/60">
            <Link href="/" className="transition hover:text-red-400">
              Accueil
            </Link>
            <Link href="/vehicules" className="transition hover:text-red-400">
              Véhicules
            </Link>
            <Link href="/livraison" className="transition hover:text-red-400">
              Livraison
            </Link>
            <Link href="/contact" className="transition hover:text-red-400">
              Contact
            </Link>
          </div>

          <p className="text-xs text-blue-100/40">
            © {new Date().getFullYear()} MONKEY CAR. Tous droits réservés.
          </p>

        </div>
      </footer>

    </main>
  );
}
