
"use client";

import Link from "next/link";
import { useEffect, useState } from "react";
import { supabase } from "@/lib/supabase";

const FAVORITES_KEY = "monkeycar-favoris";

export default function Header() {
  const [open, setOpen] = useState(false);
  const [cartCount, setCartCount] = useState(0);
  const [favoriteCount, setFavoriteCount] = useState(0);

  useEffect(() => {
    let active = true;

    const updateCartCount = () => {
      try {
        const savedCart = localStorage.getItem("cart");
        const cart = savedCart ? JSON.parse(savedCart) : [];

        const count = Array.isArray(cart)
          ? cart.reduce(
              (total: number, item: any) =>
                total + Number(item.quantity || 1),
              0
            )
          : 0;

        setCartCount(count);
      } catch (error) {
        console.error("Erreur panier :", error);
        setCartCount(0);
      }
    };

    const updateFavoriteCount = async () => {
      try {
        const { data } = await supabase.auth.getSession();
        const userId = data.session?.user.id;

        if (userId) {
          const { count, error } = await supabase
            .from("favoris")
            .select("*", { count: "exact", head: true })
            .eq("user_id", userId);

          if (error) throw error;

          if (active) setFavoriteCount(count || 0);
        } else {
          const saved = JSON.parse(
            localStorage.getItem(FAVORITES_KEY) || "[]"
          );

          if (active) {
            setFavoriteCount(
              Array.isArray(saved) ? new Set(saved.map(String)).size : 0
            );
          }
        }
      } catch (error) {
        console.error("Erreur compteur favoris :", error);
      }
    };

    updateCartCount();
    updateFavoriteCount();

    const handleStorage = () => {
      updateCartCount();
      updateFavoriteCount();
    };

    window.addEventListener("storage", handleStorage);
    window.addEventListener("monkeycar-cart-updated", updateCartCount);
    window.addEventListener(
      "monkeycar-favorites-updated",
      updateFavoriteCount
    );

    const {
      data: { subscription },
    } = supabase.auth.onAuthStateChange(() => {
      Promise.resolve().then(updateFavoriteCount);
    });

    return () => {
      active = false;
      subscription.unsubscribe();
      window.removeEventListener("storage", handleStorage);
      window.removeEventListener("monkeycar-cart-updated", updateCartCount);
      window.removeEventListener(
        "monkeycar-favorites-updated",
        updateFavoriteCount
      );
    };
  }, []);

  const cartButton = (
    <span className="inline-flex items-center gap-2">
      Panier
      {cartCount > 0 && (
        <span className="bg-white text-red-600 text-xs font-bold rounded-full min-w-6 h-6 px-1 flex items-center justify-center">
          {cartCount}
        </span>
      )}
    </span>
  );

  const favoritesButton = (
    <span className="inline-flex items-center gap-2">
      <span className="text-red-500 text-lg">♥</span>
      Favoris
      {favoriteCount > 0 && (
        <span className="bg-red-600 text-white text-xs font-bold rounded-full min-w-6 h-6 px-1 flex items-center justify-center">
          {favoriteCount}
        </span>
      )}
    </span>
  );

  return (
    <header className="bg-black text-white sticky top-0 z-50 shadow-lg">
      <div className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8">
        <div className="flex justify-between items-center h-20">
          <Link href="/" className="flex items-center space-x-3">
            <div className="w-12 h-12 bg-red-600 rounded-full flex items-center justify-center font-bold text-xl">
              MC
            </div>
            <span className="text-2xl font-bold tracking-wider">
              MONKEY CAR
            </span>
          </Link>

          {/* MENU ORDINATEUR */}
          <nav className="hidden md:flex space-x-8 items-center">
            <Link href="/" className="hover:text-red-500 transition">
              Accueil
            </Link>

            <Link href="/vehicules" className="hover:text-red-500 transition">
              Véhicules
            </Link>

            <Link
              href="/favoris"
              className="hover:text-red-500 transition"
            >
              {favoritesButton}
            </Link>

            <Link href="/livraison" className="hover:text-red-500 transition">
              Livraison
            </Link>

            <Link href="/avis" className="hover:text-red-500 transition">
              Avis clients
            </Link>

            <Link href="/compte" className="hover:text-red-500 transition">
              Mon compte
            </Link>

            <Link href="/contact" className="hover:text-red-500 transition">
              Contact
            </Link>

            <Link href="/admin" className="hover:text-red-500 transition text-sm">
              Admin
            </Link>

            <Link
              href="/panier"
              className="bg-red-600 hover:bg-red-700 px-4 py-3 rounded-lg font-semibold transition"
            >
              {cartButton}
            </Link>
          </nav>

          {/* BOUTON MENU MOBILE */}
          <button
            type="button"
            className="md:hidden"
            onClick={() => setOpen(!open)}
            aria-label="Ouvrir le menu"
          >
            <svg
              className="w-8 h-8"
              fill="none"
              stroke="currentColor"
              viewBox="0 0 24 24"
            >
              <path
                strokeLinecap="round"
                strokeLinejoin="round"
                strokeWidth={2}
                d="M4 6h16M4 12h16M4 18h16"
              />
            </svg>
          </button>
        </div>
      </div>

      {/* MENU MOBILE */}
      {open && (
        <div className="md:hidden bg-black border-t border-gray-800 px-4 py-4 space-y-3">
          <Link href="/" onClick={() => setOpen(false)} className="block hover:text-red-500">
            Accueil
          </Link>

          <Link href="/vehicules" onClick={() => setOpen(false)} className="block hover:text-red-500">
            Véhicules
          </Link>

          <Link href="/favoris" onClick={() => setOpen(false)} className="block hover:text-red-500">
            {favoritesButton}
          </Link>

          <Link href="/livraison" onClick={() => setOpen(false)} className="block hover:text-red-500">
            Livraison
          </Link>

          <Link href="/avis" onClick={() => setOpen(false)} className="block hover:text-red-500">
            Avis clients
          </Link>

          <Link href="/compte" onClick={() => setOpen(false)} className="block hover:text-red-500">
            Mon compte
          </Link>

          <Link href="/contact" onClick={() => setOpen(false)} className="block hover:text-red-500">
            Contact
          </Link>

          <Link href="/admin" onClick={() => setOpen(false)} className="block hover:text-red-500">
            Admin
          </Link>

          <Link
            href="/panier"
            onClick={() => setOpen(false)}
            className="block bg-red-600 hover:bg-red-700 text-center py-3 rounded-lg font-semibold"
          >
            {cartButton}
          </Link>
        </div>
      )}
    </header>
  );
}
