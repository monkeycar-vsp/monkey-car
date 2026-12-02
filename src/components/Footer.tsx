import Link from "next/link";

export default function Footer() {
return (
<footer className="bg-black text-white pt-16 pb-8">
<div className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8 grid grid-cols-1 md:grid-cols-4 gap-10">
<div>
<h3 className="text-2xl font-bold mb-4">MONKEY CAR</h3>
<p className="text-gray-400">Votre liberté de conduire commence ici.</p>
<p className="text-gray-400 mt-2">Spécialiste des voitures sans permis.</p>
<div className="flex gap-4 mt-4">
<a href="https://www.tiktok.com/@aixam.vsp1" target="_blank" className="text-gray-400 hover:text-white">
TikTok
</a>
<a href="https://wa.me/33757750414" target="_blank" className="text-gray-400 hover:text-green-500">
WhatsApp
</a>
</div>
</div>
<div>
<h4 className="font-semibold mb-4">Navigation</h4>
<ul className="space-y-2 text-gray-400">
<li><Link href="/vehicules" className="hover:text-white">Catalogue</Link></li>
<li><Link href="/livraison" className="hover:text-white">Livraison Europe</Link></li>
<li><Link href="/contact" className="hover:text-white">Contact</Link></li>
</ul>
</div>
<div>
<h4 className="font-semibold mb-4">Informations</h4>
<ul className="space-y-2 text-gray-400">
<li><Link href="/cgv" className="hover:text-white">CGV</Link></li>
<li><Link href="/confidentialite" className="hover:text-white">Confidentialité</Link></li>
<li><Link href="/cookies" className="hover:text-white">Cookies</Link></li>
<li><Link href="/mentions-legales" className="hover:text-white">Mentions légales</Link></li>
</ul>
</div>
<div>
<h4 className="font-semibold mb-4">Contact</h4>
<p className="text-gray-400">Prestigeautovsp@gmail.com</p>
<p className="text-gray-400 mt-2">WhatsApp : +33 7 57 75 04 14</p>
</div>
</div>
<div className="border-t border-gray-800 mt-10 pt-6 text-center text-gray-500 text-sm">
© 2026 MONKEY CAR. Tous droits réservés.
</div>
</footer>
);
}

