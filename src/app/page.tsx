
import Link from "next/link";
import { supabase } from "@/lib/supabase";
import PrizeWheel from "@/components/PrizeWheel";

export const dynamic = "force-dynamic";

type HomepageCampaign = {
  name: string;
  title: string;
  subtitle: string | null;
  description: string | null;
  image_url: string | null;
  button_text: string | null;
  button_link: string | null;
};

export default async function HomePage() {
  let campaign: HomepageCampaign | null = null;

  try {
    const { data, error } = await supabase
      .from("homepage_campaigns")
      .select(
        "name, title, subtitle, description, image_url, button_text, button_link"
      )
      .eq("is_active", true)
      .order("created_at", { ascending: false })
      .limit(1)
      .maybeSingle();

    if (error) {
      console.error("Erreur campagne accueil :", error.message);
    } else if (data) {
      campaign = data as HomepageCampaign;
    }
  } catch (error) {
    console.error("Erreur chargement accueil :", error);
  }

  const campaignLink =
    campaign?.button_link?.startsWith("/") &&
    !campaign.button_link.startsWith("//")
      ? campaign.button_link
      : "/vehicules";

  const heroImage = campaign?.image_url || "/images/voiture-bleue.jpg";

  return (
    <main className="min-h-screen overflow-hidden bg-[#050914] text-white">
      {/* ACCUEIL PROMOTIONNEL */}
      {campaign ? (
        <section
          className="relative flex min-h-[680px] items-center overflow-hidden border-b border-red-500/40 bg-[#050914] bg-[length:100%_auto] bg-top bg-no-repeat sm:bg-cover sm:bg-center lg:min-h-[760px]"
          style={{
            backgroundImage: 'url("' + heroImage + '")',
          }}
        >
          {/* VOILE DE LISIBILITÉ */}
          <div className="absolute inset-0 bg-gradient-to-r from-[#030712]/90 via-[#030712]/55 to-[#030712]/20" />
          <div className="absolute inset-0 bg-gradient-to-t from-[#030712]/75 via-transparent to-[#030712]/20" />

          {/* LUEURS */}
          <div className="pointer-events-none absolute -left-32 top-10 h-96 w-96 rounded-full bg-red-600/20 blur-[110px]" />
          <div className="pointer-events-none absolute right-[20%] top-10 h-64 w-64 rounded-full bg-orange-400/10 blur-[100px]" />

          {/* CONTENU */}
          <div className="relative z-10 mx-auto grid w-full max-w-7xl items-center gap-8 px-5 py-10 sm:px-8 sm:py-20 lg:grid-cols-1 lg:gap-10 lg:py-24">
            <div className="max-w-3xl">
              {/* BADGE */}
              <div className="mb-5 inline-flex items-center gap-2 rounded-full border border-yellow-400/70 bg-gradient-to-r from-red-950/90 to-black/75 px-4 py-2 text-[10px] font-black uppercase tracking-wider text-white shadow-[0_0_25px_rgba(239,68,68,0.35)] sm:mb-7 sm:gap-3 sm:px-6 sm:py-3 sm:text-sm sm:tracking-widest">
                <span className="animate-pulse text-lg sm:text-2xl">🎁</span>
                Édition spéciale MONKEY CAR
                <span className="text-yellow-400">✦</span>
              </div>

              {/* NOM DE CAMPAGNE */}
              <p className="mb-4 text-xs font-black uppercase tracking-[0.22em] text-red-400 drop-shadow-[0_0_12px_rgba(239,68,68,0.7)] sm:mb-5 sm:text-base sm:tracking-[0.3em]">
                {campaign.name}
              </p>

              {/* TITRE */}
              <h1 className="max-w-3xl text-[clamp(2rem,8vw,3rem)] font-black leading-[1.06] tracking-tight text-white drop-shadow-[0_4px_15px_rgba(0,0,0,0.9)] sm:text-6xl lg:text-7xl">
                {campaign.title}
              </h1>

              {/* SOULIGNEMENT */}
              <div className="my-6 flex items-center gap-2 sm:my-8">
                <div className="h-1.5 w-20 rounded-full bg-red-500 shadow-[0_0_15px_rgba(239,68,68,0.9)]" />
                <div className="h-1.5 w-10 rounded-full bg-orange-400" />
                <div className="h-1.5 w-4 rounded-full bg-yellow-400" />
              </div>

              {/* SOUS-TITRE */}
              {campaign.subtitle && (
                <h2 className="mb-4 max-w-2xl text-lg font-black leading-snug text-white drop-shadow-[0_3px_10px_rgba(0,0,0,0.9)] sm:mb-5 sm:text-3xl">
                  {campaign.subtitle}
                </h2>
              )}

              {/* DESCRIPTION */}
              {campaign.description && (
                <p className="max-w-xl text-sm font-medium leading-7 text-white drop-shadow-[0_2px_8px_rgba(0,0,0,0.95)] sm:text-base sm:leading-8">
                  {campaign.description}
                </p>
              )}

              {/* BOUTONS */}
              <div className="mt-7 flex flex-col gap-3 sm:mt-9 sm:flex-row sm:flex-wrap sm:gap-4">
                <Link
                  href={campaignLink}
                  className="group inline-flex min-h-[62px] w-full items-center justify-center gap-3 rounded-xl border border-red-300 bg-gradient-to-r from-red-600 via-red-600 to-red-800 px-5 py-4 text-sm font-black shadow-[0_0_30px_rgba(220,38,38,0.5)] transition duration-300 hover:-translate-y-1 hover:scale-[1.03] hover:shadow-[0_0_45px_rgba(220,38,38,0.75)] sm:min-h-0 sm:w-auto sm:px-8"
                >
                  <span className="text-xl">🎁</span>
                  {campaign.button_text || "Découvrir les offres"}
                  <span className="text-xl transition-transform group-hover:translate-x-2">
                    →
                  </span>
                </Link>

                <Link
                  href="/vehicules"
                  className="inline-flex min-h-[62px] w-full items-center justify-center gap-3 rounded-xl border border-white/70 bg-black/65 px-5 py-4 text-sm font-black shadow-lg backdrop-blur-sm transition duration-300 hover:-translate-y-1 hover:border-red-400 hover:bg-red-950/70 sm:min-h-0 sm:w-auto sm:px-8"
                >
                  <span className="text-xl">🚘</span>
                  Voir nos véhicules
                </Link>
              </div>

              {/* AVANTAGES */}
              <div className="mt-7 grid grid-cols-1 gap-3 text-xs font-bold text-white drop-shadow-[0_2px_5px_rgba(0,0,0,0.95)] sm:mt-9 sm:grid-cols-2 sm:gap-x-7 sm:gap-y-4 sm:text-sm lg:flex lg:flex-wrap">
                <span>✓ Voitures sans permis</span>
                <span>✓ Catalogue en ligne</span>
                <span>✓ Livraison France et Europe</span>
              </div>
            </div>

            {/* ROUE : POSITION NORMALE SUR MOBILE, COIN DROIT SUR PC */}
            <div className="mx-auto w-full max-w-[210px] pt-5 sm:max-w-[230px] lg:absolute lg:right-5 lg:top-5 lg:mx-0 lg:w-[310px] lg:max-w-none lg:pt-0 xl:right-0">
              <PrizeWheel />
            </div>
          </div>

          {/* LIGNE LUMINEUSE */}
          <div className="pointer-events-none absolute bottom-0 left-0 h-1 w-full bg-gradient-to-r from-red-700 via-orange-400 to-red-700 shadow-[0_0_20px_rgba(239,68,68,0.8)]" />
        </section>
      ) : (
        /* ACCUEIL CLASSIQUE - BLEU NUIT */
        <section className="relative isolate min-h-[760px] overflow-hidden border-b border-blue-400/20 bg-[#07152F] lg:min-h-[780px]">
          {/* PHOTO DE FOND */}
          <div
            className="absolute inset-x-0 top-0 h-[480px] bg-cover bg-center bg-no-repeat sm:h-[580px] lg:inset-0 lg:h-full"
            style={{
              backgroundImage: "url('/images/voiture-bleue.jpg')",
              backgroundPosition: "center",
            }}
          />

          {/* DÉGRADÉ BLEU NUIT */}
          <div className="absolute inset-0 bg-gradient-to-b from-[#07152F]/15 via-[#07152F]/55 to-[#07152F] lg:bg-gradient-to-r lg:from-[#07152F]/95 lg:via-[#07152F]/75 lg:to-[#07152F]/15" />

          {/* FONDU PROGRESSIF EN BAS */}
          <div className="absolute inset-x-0 bottom-0 h-[65%] bg-gradient-to-t from-[#07152F] via-[#07152F]/85 to-transparent lg:h-[55%]" />

          {/* LUEURS BLEU NUIT */}
          <div className="pointer-events-none absolute -left-40 top-20 h-96 w-96 rounded-full bg-blue-500/20 blur-[120px]" />
          <div className="pointer-events-none absolute right-0 top-10 h-80 w-80 rounded-full bg-cyan-500/10 blur-[120px]" />
          <div className="pointer-events-none absolute bottom-0 right-0 h-96 w-96 rounded-full bg-red-600/10 blur-[130px]" />

          {/* CONTENU PRINCIPAL */}
          <div className="relative z-10 mx-auto grid min-h-[760px] max-w-7xl items-center gap-10 px-5 py-16 sm:px-8 sm:py-20 lg:min-h-[780px] lg:grid-cols-1 lg:gap-12 lg:py-20">
            {/* TEXTE */}
            <div className="max-w-3xl">
              <p className="mb-5 text-xs font-black uppercase tracking-[0.25em] text-red-400 sm:text-sm sm:tracking-[0.3em]">
                Liberté. Style. Simplicité.
              </p>

              <h1 className="text-4xl font-black uppercase leading-[1.05] tracking-tight text-white drop-shadow-[0_4px_18px_rgba(0,0,0,0.55)] sm:text-6xl lg:text-7xl">
                Votre liberté
                <span className="mt-2 block text-red-500">
                  commence ici.
                </span>
              </h1>

              <h2 className="mt-7 text-xl font-black text-white sm:text-3xl">
                Découvrez l'univers MONKEY CAR
              </h2>

              <p className="mt-5 max-w-2xl text-sm leading-7 text-blue-100 sm:text-base sm:leading-8">
                Découvrez notre sélection de voitures sans permis,
                leurs caractéristiques et les modèles disponibles.
                Trouvez le véhicule qui correspond à vos envies.
              </p>

              {/* SOULIGNEMENT */}
              <div className="my-7 flex items-center gap-2 sm:my-8">
                <div className="h-2 w-24 rounded-full bg-red-500 shadow-[0_0_18px_rgba(239,68,68,0.8)]" />
                <div className="h-2 w-14 rounded-full bg-orange-400" />
                <div className="h-2 w-7 rounded-full bg-yellow-400" />
              </div>

              {/* BOUTONS */}
              <div className="flex flex-col gap-4 sm:flex-row sm:flex-wrap">
                <Link
                  href="/vehicules"
                  className="inline-flex min-h-[58px] items-center justify-center gap-3 rounded-xl border border-red-400 bg-gradient-to-r from-red-600 to-red-700 px-7 py-4 text-sm font-black text-white shadow-[0_0_25px_rgba(220,38,38,0.35)] transition duration-300 hover:-translate-y-1 hover:shadow-[0_0_35px_rgba(220,38,38,0.55)] sm:min-h-0 sm:px-9 sm:text-base"
                >
                  🚘 Voir nos véhicules
                  <span className="text-xl">→</span>
                </Link>

                <Link
                  href="/vehicules"
                  className="inline-flex min-h-[58px] items-center justify-center gap-3 rounded-xl border border-white/60 bg-[#07152F]/70 px-7 py-4 text-sm font-black text-white shadow-lg backdrop-blur-sm transition duration-300 hover:-translate-y-1 hover:border-red-400 hover:bg-blue-950/80 sm:min-h-0 sm:px-9 sm:text-base"
                >
                  <span>▦</span>
                  Voir le catalogue
                </Link>
              </div>

              {/* AVANTAGES */}
              <div className="mt-9 flex flex-col gap-4 text-sm font-bold text-white sm:flex-row sm:flex-wrap sm:gap-x-7">
                <span className="flex items-center gap-2">
                  <span className="text-red-500">✓</span>
                  Voitures sans permis
                </span>
                <span className="flex items-center gap-2">
                  <span className="text-red-500">✓</span>
                  Catalogue en ligne
                </span>
                <span className="flex items-center gap-2">
                  <span className="text-red-500">✓</span>
                  Livraison France et Europe
                </span>
              </div>
            </div>

            {/* ROUE : POSITION NORMALE SUR MOBILE, COIN DROIT SUR PC */}
            <div className="mx-auto w-full max-w-[250px] pt-5 sm:max-w-[290px] lg:absolute lg:right-5 lg:top-5 lg:mx-0 lg:w-[310px] lg:max-w-none lg:pt-0 xl:right-0">
              <PrizeWheel />
            </div>
          </div>

          {/* FONDU FINAL BLEU NUIT */}
          <div className="pointer-events-none absolute bottom-0 left-0 h-2 w-full bg-gradient-to-r from-blue-950 via-blue-500/50 to-blue-950" />
        </section>
      )}

      {/* BANDEAU SERVICES */}
      <section className="border-b border-red-500/25 bg-[#090F1D]">
        <div className="mx-auto grid max-w-7xl grid-cols-2 gap-5 px-4 py-7 sm:gap-7 sm:px-8 sm:py-9 lg:grid-cols-4">
          <div className="flex items-center justify-center gap-3">
            <span className="text-3xl text-red-500">🚚</span>
            <div>
              <p className="text-sm font-bold sm:text-base">Livraison rapide</p>
              <p className="text-xs text-white/50">France et Europe</p>
            </div>
          </div>

          <div className="flex items-center justify-center gap-3">
            <span className="text-3xl text-red-500">🛡️</span>
            <div>
              <p className="text-sm font-bold sm:text-base">Nos véhicules</p>
              <p className="text-xs text-white/50">Sans permis</p>
            </div>
          </div>

          <div className="flex items-center justify-center gap-3">
            <span className="text-3xl text-red-500">💳</span>
            <div>
              <p className="text-sm font-bold sm:text-base">Paiement</p>
              <p className="text-xs text-white/50">Informations sécurisées</p>
            </div>
          </div>

          <div className="flex items-center justify-center gap-3">
            <span className="text-3xl text-red-500">🎧</span>
            <div>
              <p className="text-sm font-bold sm:text-base">Assistance client</p>
              <p className="text-xs text-white/50">À votre écoute</p>
            </div>
          </div>
        </div>
      </section>

      {/* ACCÈS AUX OFFRES ET AU CATALOGUE */}
      <section className="bg-gradient-to-b from-[#080E1B] to-[#030712] px-5 py-20 sm:px-8 sm:py-24">
        <div className="mx-auto max-w-7xl">
          <div className="mb-12 text-center">
            <p className="mb-4 text-sm font-black uppercase tracking-[0.3em] text-red-500">
              L'univers MONKEY CAR
            </p>

            <h2 className="text-3xl font-black sm:text-5xl">
              Découvrez nos véhicules
              <span className="block text-red-500">et nos offres.</span>
            </h2>

            <p className="mx-auto mt-5 max-w-2xl text-sm leading-7 text-white/60 sm:text-base">
              Retrouvez notre sélection de voitures sans permis,
              consultez les caractéristiques et découvrez les
              offres disponibles sur notre catalogue.
            </p>
          </div>

          <div className="grid gap-6 md:grid-cols-3">
            <Link
              href="/vehicules"
              className="group rounded-2xl border border-white/10 bg-gradient-to-br from-[#111D32] to-[#080E1B] p-8 transition hover:-translate-y-2 hover:border-red-500/60"
            >
              <div className="mb-6 text-5xl">🚘</div>
              <h3 className="text-xl font-black">Nos véhicules</h3>
              <p className="mt-3 text-sm leading-7 text-white/55">
                Parcourez notre catalogue et découvrez les modèles disponibles.
              </p>
              <p className="mt-6 font-bold text-red-400">
                Explorer les véhicules →
              </p>
            </Link>

            <Link
              href="/vehicules"
              className="group rounded-2xl border border-white/10 bg-gradient-to-br from-[#111D32] to-[#080E1B] p-8 transition hover:-translate-y-2 hover:border-red-500/60"
            >
              <div className="mb-6 text-5xl">🎁</div>
              <h3 className="text-xl font-black">Nos promotions</h3>
              <p className="mt-3 text-sm leading-7 text-white/55">
                Consultez les offres et les réductions réellement disponibles.
              </p>
              <p className="mt-6 font-bold text-red-400">
                Découvrir les offres →
              </p>
            </Link>

            <Link
              href="/livraison"
              className="group rounded-2xl border border-white/10 bg-gradient-to-br from-[#111D32] to-[#080E1B] p-8 transition hover:-translate-y-2 hover:border-red-500/60"
            >
              <div className="mb-6 text-5xl">🚚</div>
              <h3 className="text-xl font-black">Livraison</h3>
              <p className="mt-3 text-sm leading-7 text-white/55">
                Retrouvez les informations concernant la livraison de votre véhicule.
              </p>
              <p className="mt-6 font-bold text-red-400">
                En savoir plus →
              </p>
            </Link>
          </div>

          <div className="mt-12 text-center">
            <Link
              href="/vehicules"
              className="inline-flex items-center justify-center gap-4 rounded-xl border border-red-500 bg-gradient-to-r from-red-600 to-red-800 px-10 py-5 font-black shadow-lg shadow-red-950/40 transition hover:-translate-y-1 hover:shadow-red-600/30"
            >
              🚘 VOIR TOUT LE CATALOGUE
              <span className="text-xl">→</span>
            </Link>
          </div>
        </div>
      </section>

      {/* ENGAGEMENTS */}
      <section className="border-t border-white/10 bg-[#070C17] px-5 py-16 sm:px-8">
        <div className="mx-auto max-w-7xl text-center">
          <p className="text-xs font-black uppercase tracking-[0.3em] text-red-400">
            L'esprit MONKEY CAR
          </p>

          <h2 className="mt-4 text-3xl font-black sm:text-4xl">
            Prenez la route autrement.
          </h2>

          <p className="mx-auto mt-5 max-w-2xl text-sm leading-7 text-white/55">
            Retrouvez les informations de votre commande,
            préparez votre achat et contactez notre équipe
            depuis votre espace MONKEY CAR.
          </p>

          <div className="mt-8 flex flex-wrap justify-center gap-4">
            <Link
              href="/panier"
              className="rounded-xl border border-white/20 px-7 py-3 font-bold transition hover:border-red-500 hover:bg-red-950/30"
            >
              Mon panier
            </Link>

            <Link
              href="/suivi"
              className="rounded-xl border border-white/20 px-7 py-3 font-bold transition hover:border-red-500 hover:bg-red-950/30"
            >
              Suivre ma commande
            </Link>

            <Link
              href="/contact"
              className="rounded-xl border border-white/20 px-7 py-3 font-bold transition hover:border-red-500 hover:bg-red-950/30"
            >
              Nous contacter
            </Link>
          </div>
        </div>
      </section>

      {/* PIED DE PAGE */}
      <footer className="border-t border-red-500/20 bg-[#030711]">
        <div className="mx-auto flex max-w-7xl flex-col items-center justify-between gap-7 px-5 py-10 text-center sm:flex-row sm:px-8 sm:text-left">
          <div>
            <p className="text-2xl font-black tracking-wider">
              MONKEY <span className="text-red-500">CAR</span>
            </p>
            <p className="mt-2 text-xs font-semibold uppercase tracking-[0.25em] text-white/40">
              Liberté. Style. Simplicité.
            </p>
          </div>

          <div className="flex flex-wrap justify-center gap-6 text-sm text-white/55">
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

          <p className="text-xs text-white/35">
            © {new Date().getFullYear()} MONKEY CAR. Tous droits réservés.
          </p>
        </div>
      </footer>
    </main>
  );
}
