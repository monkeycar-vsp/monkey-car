export default function ContactPage() {
  return (
    <div className="max-w-4xl mx-auto px-4 py-12">
      <h1 className="text-4xl font-bold mb-8">Contactez MONKEY CAR</h1>
      <div className="grid md:grid-cols-2 gap-12">
        <div>
          <h2 className="text-2xl font-semibold mb-4">Envoyez-nous un message</h2>
          <form className="space-y-4">
            <input type="text" placeholder="Nom" className="w-full border rounded-lg px-4 py-3" required />
            <input type="email" placeholder="Email" className="w-full border rounded-lg px-4 py-3" required />
            <input type="tel" placeholder="Téléphone" className="w-full border rounded-lg px-4 py-3" />
            <textarea placeholder="Votre message" rows={5} className="w-full border rounded-lg px-4 py-3" required />
            <button type="submit" className="btn-primary w-full">Envoyer</button>
          </form>
        </div>
        <div>
          <h2 className="text-2xl font-semibold mb-4">Nos coordonnées</h2>
          <p className="text-gray-600 mb-4">Les coordonnées réelles seront configurées dans l’administration.</p>
          <p className="mb-2"><strong>Email :</strong> contact@monkeycar.example</p>
          <p className="mb-2"><strong>Téléphone :</strong> À configurer</p>
          <p className="mb-4"><strong>Horaires :</strong> À configurer</p>
          <a href="https://wa.me/33000000000" className="btn-secondary inline-block">WhatsApp</a>
        </div>
      </div>
    </div>
  );
}
