
export default function CookiesPage() {
  return (
    <main className="max-w-4xl mx-auto px-4 py-12 text-gray-800">
      <h1 className="text-3xl font-bold mb-6 text-black">
        Politique de cookies et traceurs
      </h1>

      <p className="text-sm text-gray-500 mb-8">
        Dernière mise à jour : 12 décembre 2026
      </p>

      <p className="mb-6">
        La présente politique explique comment MONKEY CAR utilise les
        cookies et les technologies similaires lors de votre visite sur
        son site internet.
      </p>

      <h2 className="text-xl font-bold mt-8 mb-3">
        1. Qu'est-ce qu'un cookie ou un traceur ?
      </h2>
      <p className="mb-4">
        Un cookie est un petit fichier enregistré sur votre appareil
        lorsque vous consultez un site internet. Les technologies
        similaires peuvent également enregistrer des informations
        ou accéder à des informations déjà présentes sur votre appareil.
      </p>
      <p className="mb-4">
        Ces technologies peuvent notamment servir à assurer le
        fonctionnement du site, mémoriser certaines préférences ou
        mesurer la fréquentation.
      </p>

      <h2 className="text-xl font-bold mt-8 mb-3">
        2. Utilisation du stockage local
      </h2>
      <p className="mb-4">
        MONKEY CAR utilise le stockage local de votre navigateur
        (localStorage) pour certaines fonctionnalités demandées
        lors de votre navigation, notamment :
      </p>
      <ul className="list-disc pl-6 space-y-2 mb-4">
        <li>Mémoriser les véhicules ajoutés au panier.</li>
        <li>Conserver temporairement les informations nécessaires à la commande.</li>
        <li>Faciliter le passage du panier à la commande.</li>
      </ul>
      <p className="mb-4">
        Le localStorage est un mécanisme de stockage du navigateur.
        Il ne s'agit pas nécessairement d'un cookie au sens technique,
        mais son utilisation reste soumise aux règles applicables
        aux opérations de stockage sur le terminal.
      </p>

      <h2 className="text-xl font-bold mt-8 mb-3">
        3. Technologies nécessaires au fonctionnement du site
      </h2>
      <p className="mb-4">
        Certaines opérations de stockage peuvent être utilisées
        lorsqu'elles sont strictement nécessaires à la fourniture
        d'un service expressément demandé par le visiteur.
      </p>
      <p className="mb-4">
        Cela peut notamment concerner les mécanismes nécessaires
        au fonctionnement du panier et à la préparation d'une commande.
        Leur utilisation doit rester limitée à ces finalités.
      </p>

      <h2 className="text-xl font-bold mt-8 mb-3">
        4. Mesure d'audience et publicité
      </h2>
      <p className="mb-4">
        Les cookies ou traceurs utilisés pour mesurer l'audience,
        personnaliser la publicité ou suivre la navigation ne sont
        pas automatiquement nécessaires au fonctionnement du site.
      </p>
      <p className="mb-4">
        Lorsqu'un consentement préalable est requis, ces traceurs
        ne doivent être déposés ou lus qu'après votre accord.
        Vous devez pouvoir refuser aussi facilement que vous pouvez
        accepter et retirer votre consentement à tout moment.
      </p>
      <p className="mb-4">
        Si de nouveaux outils de mesure d'audience ou de publicité
        sont intégrés au site, cette politique sera actualisée
        afin de décrire leur utilisation.
      </p>

      <h2 className="text-xl font-bold mt-8 mb-3">
        5. Gestion de vos choix
      </h2>
      <p className="mb-4">
        Vous pouvez consulter les paramètres de votre navigateur
        pour supprimer les cookies et les données de navigation
        ou bloquer certains mécanismes de stockage.
      </p>
      <p className="mb-4">
        La suppression ou le blocage du stockage local peut entraîner
        la perte du contenu de votre panier ou perturber certaines
        étapes de commande.
      </p>
      <p className="mb-4">
        Les paramètres du navigateur ne remplacent pas un mécanisme
        de recueil du consentement lorsqu'un tel consentement est
        légalement nécessaire.
      </p>

      <h2 className="text-xl font-bold mt-8 mb-3">
        6. Durée de conservation
      </h2>
      <p className="mb-4">
        Les informations enregistrées dans le localStorage, notamment
        celles relatives au panier, restent sur votre appareil
        jusqu'à leur suppression ou leur remplacement.
      </p>
      <p className="mb-4">
        La durée de conservation des éventuels cookies ou traceurs
        dépend de leur finalité et des règles applicables.
        Elle doit être définie et limitée en fonction de chaque outil
        effectivement utilisé.
      </p>

      <h2 className="text-xl font-bold mt-8 mb-3">
        7. Services tiers
      </h2>
      <p className="mb-4">
        Certains services techniques utilisés pour faire fonctionner
        le site peuvent intervenir dans le chargement des pages,
        le stockage des données ou la sécurité.
      </p>
      <p className="mb-4">
        Les éventuels traceurs déposés par des services tiers doivent
        être examinés selon leur finalité et soumis au consentement
        préalable lorsque la réglementation l'exige.
      </p>

      <h2 className="text-xl font-bold mt-8 mb-3">
        8. Modification de la politique
      </h2>
      <p className="mb-4">
        MONKEY CAR peut modifier cette politique afin de tenir compte
        des évolutions du site, de ses services ou de la réglementation.
        La version actualisée sera publiée sur cette page.
      </p>

      <h2 className="text-xl font-bold mt-8 mb-3">
        9. Contact
      </h2>
      <p className="mb-4">
        Pour toute question concernant les cookies et les technologies
        similaires, vous pouvez contacter MONKEY CAR à l'adresse :
      </p>
      <p className="mb-4">
        <a
          href="mailto:Prestigeautovsp@gmail.com"
          className="text-red-600 underline"
        >
          Prestigeautovsp@gmail.com
        </a>
      </p>
    </main>
  );
}
