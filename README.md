# Boutique FANG

Next.js 15, Supabase, Vercel. Suit le cahier des charges « Boutique FANG ».

## Démarrer

1. `npm install`
2. Copier `.env.example` en `.env.local` et remplir les deux valeurs.
3. `npm run dev`

Sans base, le site affiche la copie du catalogue livrée dans `src/data/catalogue.json`. Les commandes, elles, passent toujours par la base.

## Où sont les choses

- `src/app` : les pages. `src/app/equipe` : l'espace équipe. `src/app/api` : les envois (devis, commande, mise à jour du site).
- `src/components` : ce qui sert à plusieurs pages. `Portes` et `Passage` sont les portes des chapitres, `Ohaso` écrit un mot en Ohaso.
- `src/styles/theme.css` : couleurs, polices, espacements. Rien en dur ailleurs, sauf la couleur de chaque chapitre qui vient de la base.
- `src/content` : textes légaux et questionnaire. Les autres textes se changent dans l'espace équipe.
- `supabase/migrations` : la base, dans l'ordre. `supabase/seed.sql` : le catalogue de départ.

## La base

Projet Supabase Ohaso, partagé avec FANG Univers pour n'avoir qu'un compte. Toutes les tables de la boutique commencent par `boutique_`.

- Sécurité par ligne sur chaque table. L'API n'a que les droits donnés un par un à la fin de `0004_atelier.sql`.
- Prix, stock, codes promo, points et livraison sont calculés par `boutique_calcul`, jamais par le navigateur.
- L'équipe n'a ses droits qu'après la double vérification (`boutique_has_role`).
- Chaque modification de l'équipe laisse une ligne dans `boutique_audit_log`.
- Aucune clé secrète n'est utilisée, ni dans le code, ni sur Vercel.

`0005_photos_et_chapitres.sql` ne contient que des données : à appliquer après la mise en ligne des photos qu'il cite.

## Photos

Les photos de départ sont dans `public/photos`, tirées des originaux. Celles changées par l'équipe vont dans l'espace `boutique` de Supabase, allégées par le navigateur avant l'envoi.
Modèles 3D : `public/models`, un par archétype, environ 1,5 Mo.

## Vérifier

- `npm run lint`, `npm run types`, `npm test`
- `npm run test:base` et `tests/api.mjs` : voir `tests/local/LISEZMOI.md`

## Mettre en ligne

Vercel déploie chaque branche en préversion et `main` en production. Signer les commits avec le compte GitHub FallouN, sinon Vercel bloque.
