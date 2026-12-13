
import Link from "next/link";

export default function HomePage() {
  return (
    <main className="min-h-screen overflow-x-hidden bg-[#090909] text-white">

      {/* NAVIGATION */}
      <header className="border-b border-white/10 bg-black">
        <div className="mx-auto flex max-w-7xl flex-col items-center gap-5 px-4 py-5 sm:flex-row sm:justify-between sm:px-6">

          <Link href="/" className="text-2xl font-black tracking-wider">
            MONKEY <span className="text-red-500">CAR</span>
          </Link>

          {/* MENU ADAPTÉ AUX MOBILES */}
          <nav className="flex w-full flex-wrap items-center justify-center gap-x-5 gap-y-3 text-xs font-medium text-gray-300 sm:w-auto sm:gap-7 sm:text-sm">
            <Link href="/" className="transition hover:text-red-500">
              Accueil
            </Link>
            <Link href="/vehicules" className="transition hover:text-red-500">
              Nos véhicules
            </Link>
            <Link href="/#engagements" className="transition hover:text-red-500">
              Nos engagements
            </Link>
          </nav>

          <Link
            href="/vehicules"
            className="w-full rounded-lg bg-red-600 px-5 py-3 text-center text-sm font-bold transition hover:bg-red-700 sm:w-auto"
          >
            Voir les véhicules
          </Link>

        </div>
      </header>

      {/* HERO */}
      <section className="relative overflow-hidden">
        <div className="absolute inset-0 bg-gradient-to-r from-black via-black/90 to-black/30" />

        <div className="relative mx-auto grid max-w-7xl items-center gap-10 px-4 py-14 sm:px-6 sm:py-20 lg:grid-cols-2 lg:gap-12 lg:py-28">

          <div className="min-w-0">
            <p className="mb-5 text-xs font-bold uppercase tracking-[0.25em] text-red-500 sm:text-sm sm:tracking-[0.35em]">
              Liberté. Style. Simplicité.
            </p>

            <h1 className="break-words text-4xl font-black leading-tight sm:text-6xl lg:text-7xl">
              VOTRE LIBERTÉ
              <br />
              <span className="text-red-500">COMMENCE ICI.</span>
            </h1>

            <div className="my-7 h-1 w-24 bg-red-600" />

            <h2 className="mb-5 text-xl font-semibold sm:text-3xl">
              Découvrez l'univers Monkey Car
            </h2>

            <p className="mb-9 max-w-lg text-sm leading-7 text-gray-400 sm:text-base sm:leading-8">
              Découvrez notre sélection de voitures sans permis.
              Des véhicules pour vos déplacements, avec un catalogue
              accessible en quelques clics.
            </p>

            <div className="flex flex-col gap-4 sm:flex-row sm:flex-wrap">
              <Link
                href="/vehicules"
                className="rounded-lg bg-red-600 px-6 py-4 text-center text-sm font-bold transition hover:bg-red-700 sm:px-8"
              >
                DÉCOUVRIR NOS VÉHICULES →
              </Link>

              <Link
                href="/vehicules"
                className="rounded-lg border border-white/30 px-6 py-4 text-center text-sm font-semibold transition hover:border-red-500 hover:text-red-500 sm:px-8"
              >
                Voir le catalogue
              </Link>
            </div>

            <div className="mt-10 flex flex-wrap gap-x-6 gap-y-4 text-xs text-gray-400 sm:mt-12 sm:gap-x-8 sm:text-sm">
              <span>✓ Voitures sans permis</span>
              <span>✓ Catalogue en ligne</span>
              <span>✓ Commande en ligne</span>
            </div>
          </div>

          {/* PHOTO PRINCIPALE */}
          <div className="relative min-w-0">
            <div className="absolute -inset-3 rounded-3xl bg-red-600/10 blur-3xl sm:-inset-4" />

            <div className="relative overflow-hidden rounded-2xl border border-white/10 shadow-2xl">
              <img
                src="/images/voiture-bleue.jpg"
                alt="Voiture sans permis Monkey Car"
                className="h-64 w-full object-cover sm:h-[450px]"
              />

              <div className="absolute inset-0 bg-gradient-to-t from-black/60 to-transparent" />

              <div className="absolute bottom-4 left-4 right-4 sm:bottom-6 sm:left-6">
                <p className="text-xs font-bold uppercase tracking-[0.3em] text-red-400">
                  Monkey Car
                </p>
                <p className="mt-2 text-xl font-bold sm:text-2xl">
                  Prenez la route autrement.
                </p>
              </div>
            </div>
          </div>

        </div>
      </section>

      {/* BANDEAU */}
      <section className="border-y border-white/10 bg-[#111111]">
        <div className="mx-auto grid max-w-7xl gap-8 px-4 py-9 text-center sm:grid-cols-3 sm:px-6">

          <div>
            <p className="text-base font-bold sm:text-lg">NOTRE SÉLECTION</p>
            <p className="mt-2 text-sm text-gray-500">
              Découvrez nos annonces de véhicules.
            </p>
          </div>

          <div>
            <p className="text-base font-bold sm:text-lg">COMMANDE EN LIGNE</p>
            <p className="mt-2 text-sm text-gray-500">
              Consultez les véhicules et passez commande.
            </p>
          </div>

          <div>
            <p className="text-base font-bold sm:text-lg">MONKEY CAR</p>
            <p className="mt-2 text-sm text-gray-500">
              Votre projet automobile commence ici.
            </p>
          </div>

        </div>
      </section>

      {/* ENGAGEMENTS */}
      <section id="engagements" className="mx-auto max-w-7xl px-4 py-16 sm:px-6 sm:py-24">

        <div className="mb-10 text-center sm:mb-14">
          <p className="mb-3 text-xs font-bold uppercase tracking-[0.25em] text-red-500 sm:text-sm sm:tracking-[0.3em]">
            L'esprit Monkey Car
          </p>

          <h2 className="text-2xl font-black sm:text-4xl">
            UNE AUTRE FAÇON DE CHOISIR
            <span className="text-red-500"> VOTRE VÉHICULE.</span>
          </h2>

          <p className="mx-auto mt-5 max-w-2xl text-sm leading-7 text-gray-400 sm:text-base">
            Nous vous proposons une expérience simple pour découvrir
            nos voitures sans permis et consulter leurs caractéristiques
            avant de faire votre choix.
          </p>
        </div>

        <div className="grid gap-5 md:grid-cols-3 sm:gap-6">

          <div className="rounded-2xl border border-white/10 bg-[#111111] p-6 transition hover:border-red-600/60 sm:p-8">
            <div className="mb-6 text-3xl">🚘</div>
            <h3 className="mb-3 text-xl font-bold">
              Notre catalogue
            </h3>
            <p className="text-sm leading-7 text-gray-400 sm:text-base">
              Parcourez nos annonces et découvrez les modèles
              disponibles avec leurs photos et leurs informations.
            </p>
          </div>

          <div className="rounded-2xl border border-white/10 bg-[#111111] p-6 transition hover:border-red-600/60 sm:p-8">
            <div className="mb-6 text-3xl">💳</div>
            <h3 className="mb-3 text-xl font-bold">
              Commande en ligne
            </h3>
            <p className="text-sm leading-7 text-gray-400 sm:text-base">
              Retrouvez les informations de votre commande et
              les instructions de paiement directement sur le site.
            </p>
          </div>

          <div className="rounded-2xl border border-white/10 bg-[#111111] p-6 transition hover:border-red-600/60 sm:p-8">
            <div className="mb-6 text-3xl">📦</div>
            <h3 className="mb-3 text-xl font-bold">
              Suivi de commande
            </h3>
            <p className="text-sm leading-7 text-gray-400 sm:text-base">
              Consultez les informations de suivi et l'évolution
              de votre commande.
            </p>
          </div>

        </div>
      </section>

      {/* APPEL À L'ACTION */}
      <section className="px-4 pb-16 sm:px-6 sm:pb-24">
        <div className="mx-auto max-w-7xl overflow-hidden rounded-3xl bg-red-600 px-5 py-12 text-center sm:px-16 sm:py-16">

          <p className="mb-4 text-xs font-bold uppercase tracking-[0.2em] text-white/80 sm:text-sm sm:tracking-[0.3em]">
            Votre prochaine voiture vous attend
          </p>

          <h2 className="text-2xl font-black sm:text-5xl">
            PRÊT À DÉCOUVRIR NOS MODÈLES ?
          </h2>

          <p className="mx-auto mt-5 max-w-xl text-sm leading-7 text-white/85 sm:text-base">
            Explorez notre catalogue et trouvez le véhicule
            qui correspond à vos besoins.
          </p>

          <Link
            href="/vehicules"
            className="mt-9 inline-flex w-full justify-center rounded-lg bg-white px-6 py-4 text-sm font-bold text-black transition hover:bg-gray-200 sm:w-auto sm:px-9"
          >
            EXPLORER LE CATALOGUE →
          </Link>

        </div>
      </section>

      {/* FOOTER */}
      <footer className="border-t border-white/10 bg-black">
        <div className="mx-auto flex max-w-7xl flex-col items-center justify-between gap-6 px-4 py-9 text-center sm:flex-row sm:px-6 sm:text-left">

          <div>
            <p className="text-xl font-black">
              MONKEY <span className="text-red-500">CAR</span>
            </p>
            <p className="mt-2 text-sm text-gray-500">
              LIBERTÉ. STYLE. SIMPLICITÉ.
            </p>
          </div>

          <div className="flex flex-wrap justify-center gap-6 text-sm text-gray-400">
            <Link href="/" className="hover:text-red-500">
              Accueil
            </Link>
            <Link href="/vehicules" className="hover:text-red-500">
              Véhicules
            </Link>
          </div>

          <p className="text-xs text-gray-600">
            © {new Date().getFullYear()} Monkey Car. Tous droits réservés.
          </p>

        </div>
      </footer>

    </main>
  );
}
