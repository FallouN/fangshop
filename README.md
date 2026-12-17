# Boutique FANG, version 2

Next.js 15, Supabase, Vercel. Suit le cahier des charges « Boutique FANG ».

## Démarrer
1. `npm install`
2. Copier `.env.example` en `.env.local` (sans Supabase, le catalogue vient de `src/data/catalogue.json`).
3. `npm run dev`

## Base de données
- Schéma : `supabase/migrations/0001_socle.sql` (sécurité par ligne sur chaque table, argent en FCFA entiers).
- Données de départ : `supabase/seed.sql`, généré par
  `node --experimental-strip-types scripts/export-catalogue.mjs ../fang-site > supabase/seed.sql`
- Clients et commandes de l'ancien site : migration à part, après sauvegarde et accord de Fallou.

## Règles
Voir le cahier des charges : prix calculés sur le serveur, aucune clé dans Git, rien en production sans accord.

## Base de données

La boutique vit dans le projet Supabase FRD, dans des tables préfixées `boutique_` pour ne jamais toucher aux tables de FRD.
Migrations : `supabase/migrations/0001_socle.sql` (tables et sécurité par ligne) et `0002_commande.sql` (fonction `boutique_passer_commande`, qui recalcule les prix dans la base et enregistre la commande).
Variables Vercel (Preview) : `NEXT_PUBLIC_SUPABASE_URL` et `NEXT_PUBLIC_SUPABASE_ANON_KEY`. Aucune clé secrète n'est utilisée ni versionnée.
