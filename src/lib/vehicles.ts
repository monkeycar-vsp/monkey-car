export type Vehicle = {
  id: string;
  brand: string;
  model: string;
  year: number;
  mileage: number;
  fuel: string;
  transmission: string;
  price: number;
  condition: "Neuf" | "Occasion";
  availability: "Disponible" | "Réservé" | "Vendu";
  description: string;
  images: string[];
  category: string;
};

export const vehicles: Vehicle[] = [
  {
    id: "aixam-city-sport-2023",
    brand: "Aixam",
    model: "City Sport",
    year: 2023,
    mileage: 12500,
    fuel: "Diesel",
    transmission: "Automatique",
    price: 10990,
    condition: "Occasion",
    availability: "Disponible",
    description: "Aixam City Sport en excellent état. Idéale pour la ville et les trajets quotidiens. Équipements modernes, faible consommation. Démonstration – véhicule fictif pour présentation.",
    images: ["/images/car1.jpg", "/images/car2.jpg"],
    category: "Occasion",
  },
  {
    id: "ligier-js50-2024",
    brand: "Ligier",
    model: "JS50",
    year: 2024,
    mileage: 0,
    fuel: "Électrique",
    transmission: "Automatique",
    price: 14990,
    condition: "Neuf",
    availability: "Disponible",
    description: "Ligier JS50 neuve, version électrique. Autonomie optimale, design moderne et confort premium. Démonstration – véhicule fictif.",
    images: ["/images/car2.jpg", "/images/car1.jpg"],
    category: "Nouveauté",
  },
  {
    id: "microcar-due-2022",
    brand: "Microcar",
    model: "Dué",
    year: 2022,
    mileage: 28000,
    fuel: "Diesel",
    transmission: "Manuelle",
    price: 7990,
    condition: "Occasion",
    availability: "Disponible",
    description: "Microcar Dué spacieuse et économique. Parfaite pour les familles ou les professionnels. Démonstration – véhicule fictif.",
    images: ["/images/car1.jpg"],
    category: "Petit prix",
  },
  {
    id: "aixam-easy-chic-2025",
    brand: "Aixam",
    model: "Easy Chic",
    year: 2025,
    mileage: 0,
    fuel: "Électrique",
    transmission: "Automatique",
    price: 12699,
    condition: "Neuf",
    availability: "Disponible",
    description: "Nouvelle Aixam Easy Chic électrique. La référence des voitures sans permis. Démonstration – véhicule fictif.",
    images: ["/images/car2.jpg"],
    category: "Nouveauté",
  },
];

export const brands = ["Aixam", "Ligier", "Microcar", "Casalini", "Chatenet", "Bellier"];
