"use client";

export default function ConfirmationPage() {
  return (
    <div className="min-h-screen bg-gray-50 flex items-center justify-center px-4">
      <div className="max-w-md w-full bg-white rounded-xl shadow-md p-8 text-center">
        <div className="text-6xl mb-4">✅</div>
        <h1 className="text-2xl font-bold text-green-600 mb-2">Terminé</h1>
        <p className="text-gray-600">
          Votre justificatif a bien été reçu.<br />
          Votre commande est confirmée.
        </p>
      </div>
    </div>
  );
}