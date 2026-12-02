
import Link from "next/link";

export default function HomePage() {
return (
<div className="bg-slate-900 text-white min-h-screen">
<section className="relative overflow-hidden">
<div className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8 py-20 lg:py-28 grid lg:grid-cols-2 gap-12 items-center">
<div className="animate-fade-in-up">
<p className="text-red-400 font-semibold tracking-widest text-sm mb-4">LIBERTÉ. STYLE. SIMPLICITÉ.</p>
<h1 className="text-5xl lg:text-7xl font-bold leading-tight">
MONKEY CAR
</h1>
<div className="w-24 h-1 bg-red-500 my-6"></div>
<h2 className="text-2xl font-semibold mb-4">
Découvrez nos voitures sans permis
</h2>
<p className="text-gray-400 mb-8 max-w-md">
Des véhicules malins, modernes et accessibles,<br />
pour rouler librement sans compromis.
</p>
<Link
href="/vehicules"
className="inline-flex items-center bg-red-600 text-white px-8 py-4 rounded-lg font-semibold hover:bg-red-700 transition"
>
→ DÉCOUVRIR NOS MODÈLES
</Link>

<div className="flex flex-wrap gap-8 mt-12 text-sm text-gray-400">
<div className="flex items-center gap-2">
<span className="text-red-400">🛡️</span> SANS PERMIS
</div>
<div className="flex items-center gap-2">
<span className="text-red-400">⛽</span> ÉCONOMIQUE
</div>
<div className="flex items-center gap-2">
<span className="text-red-400">🍃</span> RESPECTUEUX
</div>
</div>
</div>

<div className="relative animate-slide-in-right">
<img

src="/images/voiture-bleue.jpg"
alt="Monkey Car"
className="w-full rounded-2xl shadow-2xl object-cover"
/>
</div>
</div>
</section>
</div>
);
}
