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
