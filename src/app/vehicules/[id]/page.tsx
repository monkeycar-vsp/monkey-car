import { vehicles } from "@/lib/vehicles";
import { notFound } from "next/navigation";
import AddToCartButton from "@/components/AddToCartButton";

export function generateStaticParams() {
  return vehicles.map((v) => ({ id: v.id }));
}

export default function VehiclePage({ params }: { params: { id: string } }) {
  const vehicle = vehicles.find((v) => v.id === params.id);
  if (!vehicle) notFound();

  return (
    <div className="max-w-7xl mx-auto px-4 py-12">
      <div className="grid grid-cols-1 lg:grid-cols-2 gap-12">
        <div>
          <img
            src={vehicle.images[0]}
            alt={`${vehicle.brand} ${vehicle.model}`}
            className="w-full rounded-xl shadow-lg"
          />
        </div>
        <div>
          <h1 className="text-4xl font-bold">{vehicle.brand} {vehicle.model}</h1>
          <p className="text-3xl font-bold text-red-600 mt-4">{vehicle.price.toLocaleString()} €</p>
          <p className="text-green-600 font-semibold mt-2">{vehicle.availability}</p>

          <div className="mt-8 space-y-3 text-lg">
            <p><strong>Année :</strong> {vehicle.year}</p>
            <p><strong>Kilométrage :</strong> {vehicle.mileage.toLocaleString()} km</p>
            <p><strong>Carburant :</strong> {vehicle.fuel}</p>
            <p><strong>Transmission :</strong> {vehicle.transmission}</p>
            <p><strong>État :</strong> {vehicle.condition}</p>
          </div>

          <p className="mt-8 text-gray-700 leading-relaxed">{vehicle.description}</p>

          <div className="mt-10 flex flex-col sm:flex-row gap-4">
            <AddToCartButton vehicle={vehicle} />
            <a href="https://wa.me/33000000000" className="btn-secondary text-center">
              Contacter sur WhatsApp
            </a>
          </div>
        </div>
      </div>
    </div>
  );
}
