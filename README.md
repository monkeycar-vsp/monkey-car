# MONKEY CAR – Site E-commerce Complet

Site professionnel pour la vente de voitures sans permis (Aixam, Ligier, Microcar, etc.).

## Fonctionnalités incluses

### Front-office
- Page d’accueil premium
- Catalogue avec filtres
- Fiches véhicules
- Panier (localStorage)
- Page checkout
- Espace client (démo)
- Contact + WhatsApp flottant
- Pages légales (CGV, Confidentialité, Cookies, Mentions légales, Livraison)

### Back-office
- Tableau de bord administrateur
- Ajout / suppression de véhicules
- Statistiques de base

### Technique
- Next.js + TypeScript + Tailwind
- Structure prête pour Supabase (auth + base de données)
- Structure prête pour Stripe (paiement sécurisé)
- Fichier `.env.example` fourni

## Installation

```bash
npm install
cp .env.example .env.local
# Remplir les variables Supabase et Stripe
npm run dev
```

## Déploiement

1. Poussez le code sur GitHub
2. Connectez le dépôt à Vercel
3. Ajoutez les variables d’environnement dans Vercel
4. Configurez le webhook Stripe

## Prochaines étapes pour mise en production

1. Créer le projet Supabase et les tables `vehicles`, `orders`, `order_items`
2. Remplacer les données locales par des requêtes Supabase
3. Activer l’authentification Supabase
4. Créer les routes API Stripe (`/api/checkout` et `/api/webhook`)
5. Renseigner les vraies informations légales de MONKEY CAR
6. Ajouter les vraies photos des véhicules

Le site est pleinement fonctionnel en mode démonstration et prêt à être connecté aux services réels.
