export default function CheckoutPage() {
  return (
    <div className="max-w-3xl mx-auto px-4 py-12">
      <h1 className="text-3xl font-bold mb-8">Finaliser la commande</h1>
      <div className="space-y-6">
        <div className="border rounded-xl p-6">
          <h2 className="font-semibold mb-4">Coordonnées</h2>
          <div className="grid gap-4">
            <input placeholder="Nom complet" className="border p-3 rounded" />
            <input placeholder="Email" type="email" className="border p-3 rounded" />
            <input placeholder="Téléphone" className="border p-3 rounded" />
          </div>
        </div>
        <div className="border rounded-xl p-6">
          <h2 className="font-semibold mb-4">Adresse de livraison</h2>
          <textarea placeholder="Adresse complète" className="border p-3 rounded w-full" rows={3} />
        </div>
        <div className="bg-gray-50 rounded-xl p-6">
          <p className="text-xl font-bold">Total à régler : calculé depuis le panier</p>
          <button className="btn-primary w-full mt-6">
            Payer avec Stripe (à configurer)
          </button>
          <p className="text-sm text-gray-500 mt-3 text-center">
            Le paiement sera traité de manière sécurisée via Stripe. Aucune donnée bancaire n’est stockée sur nos serveurs.
          </p>
        </div>
      </div>
    </div>
  );
}
