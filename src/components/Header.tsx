"use client";

import Link from "next/link";
import { useState } from "react";

export default function Header() {
  const [open, setOpen] = useState(false);

  return (
    <header className="bg-black text-white sticky top-0 z-50 shadow-lg">
      <div className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8">
        <div className="flex justify-between items-center h-20">
          <Link href="/" className="flex items-center space-x-3">
            <div className="w-12 h-12 bg-red-600 rounded-full flex items-center justify-center font-bold text-xl">
              MC
            </div>
            <span className="text-2xl font-bold tracking-wider">MONKEY CAR</span>
          </Link>

          <nav className="hidden md:flex space-x-8 items-center">
            <Link href="/" className="hover:text-red-500 transition">Accueil</Link>
            <Link href="/vehicules" className="hover:text-red-500 transition">Véhicules</Link>
            <Link href="/livraison" className="hover:text-red-500 transition">Livraison</Link>
            <Link href="/compte" className="hover:text-red-500 transition">Mon compte</Link>
            <Link href="/contact" className="hover:text-red-500 transition">Contact</Link>
            <Link href="/admin" className="hover:text-red-500 transition text-sm">Admin</Link>
            <Link href="/panier" className="bg-red-600 hover:bg-red-700 px-4 py-2 rounded-lg font-semibold transition">
              Panier
            </Link>
          </nav>

          <button className="md:hidden" onClick={() => setOpen(!open)}>
            <svg className="w-8 h-8" fill="none" stroke="currentColor" viewBox="0 0 24 24">
              <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M4 6h16M4 12h16M4 18h16" />
            </svg>
          </button>
        </div>
      </div>

      {open && (
        <div className="md:hidden bg-black border-t border-gray-800 px-4 py-4 space-y-3">
          <Link href="/" onClick={() => setOpen(false)} className="block hover:text-red-500">Accueil</Link>
          <Link href="/vehicules" onClick={() => setOpen(false)} className="block hover:text-red-500">Véhicules</Link>
          <Link href="/livraison" onClick={() => setOpen(false)} className="block hover:text-red-500">Livraison</Link>
          <Link href="/contact" onClick={() => setOpen(false)} className="block hover:text-red-500">Contact</Link>
          <Link href="/panier" onClick={() => setOpen(false)} className="block bg-red-600 text-center py-2 rounded">Panier</Link>
        </div>
      )}
    </header>
  );
}
