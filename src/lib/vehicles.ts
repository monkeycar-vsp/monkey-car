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
    id: "1",
    brand: "Aixam",
    model: "GTI Coupé",
    year: 2025,
    mileage: 28179,
    fuel: "Diesel",
    transmission: "Automatique",
    price: 800,
    condition: "Occasion",
    availability: "Disponible",
    description: "Aixam GTI Coupé 2025. Profitez de nos solutions de financement flexibles pour repartir au volant dès aujourd'hui.",
    images: [
      "/images/aixam-gti-1.jpg",
      "/images/aixam-gti-2.jpg",
      "/images/aixam-gti-3.jpg",
      "/images/aixam-gti-4.jpg",
      "/images/aixam-gti-5.jpg",
    ],
    category: "Coupé",
  },
  {
    id: "2",
    brand: "Aixam",
    model: "e-Coupé Sport",
    year: 2024,
    mileage: 7000,
    fuel: "Électrique",
    transmission: "Automatique",
    price: 1500,
    condition: "Occasion",
    availability: "Disponible",
    description: "100 % électrique. Autonomie jusqu'à 113 km. Batterie 7,50 kWh.",
    images: ["/images/aixam-ecoupe-1.jpg"],
    category: "Électrique",
  },
  {
    id: "3",
    brand: "Microcar",
    model: "First",
    year: 2013,
    mileage: 19500,
    fuel: "Essence",
    transmission: "Manuelle",
    price: 1000,
    condition: "Occasion",
    availability: "Disponible",
    description: "Microcar First en bon état.",
    images: ["/images/d-truck.jpg"],
    category: "Occasion",
  },
];

export const brands = ["Aixam", "Ligier", "Microcar", "Casalini", "Chatenet", "Bellier"];