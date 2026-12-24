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
- `src/content` : les textes et le questionnaire tels qu'ils sont livrés. L'équipe les change sans toucher au code : ce qu'elle écrit va dans `boutique_contenu` et passe devant (`src/lib/contenu.ts` vérifie chaque valeur).
- Menu, couleurs, vidéo et musique suivent la même règle : l'original est dans `LIVRE`, la version de l'équipe dans la base.
- `supabase/migrations` : la base, dans l'ordre. `supabase/seed.sql` : le catalogue de départ.

## La base

Projet Supabase Ohaso, partagé avec FANG Univers pour n'avoir qu'un compte. Toutes les tables de la boutique commencent par `boutique_`.

- Sécurité par ligne sur chaque table. L'API n'a que les droits donnés un par un à la fin de `0004_atelier.sql`.
- Prix, stock, codes promo, points et livraison sont calculés par `boutique_calcul`, jamais par le navigateur.
- L'équipe n'a ses droits qu'après la double vérification (`boutique_has_role`).
- Chaque modification de l'équipe laisse une ligne dans `boutique_audit_log`.
- Aucune clé secrète n'est utilisée, ni dans le code, ni sur Vercel.

- Chaque texte, page, pièce, chapitre et archétype garde ses 30 dernières versions (`boutique_versions`).
- Une vente au comptoir (`boutique_vendre`) porte une clé : envoyée deux fois, elle ne compte qu'une fois.
- Le lien de suivi (`/suivi/…`) s'ouvre sans compte et ne montre ni nom, ni numéro, ni adresse.
- Rendez vous et retouches sont fermés tant que l'équipe n'a pas mis les horaires et les jours (Réglages).
- La fiche de mesures est dans `src/lib/mesures.ts` ; la base refuse toute autre clé (`boutique_mesures_valables`).
- Une migration s'applique avant la mise en ligne du code qui s'en sert.

## Photos

Les photos de départ sont dans `public/photos`, tirées des originaux. Celles changées par l'équipe vont dans l'espace `boutique` de Supabase, allégées par le navigateur avant l'envoi. Vidéos, sons et modèles 3D vont dans `boutique-medias`.
Modèles 3D : `public/models`, un par archétype, environ 1,5 Mo.

## Vérifier

- `npm run lint`, `npm run types`, `npm test`
- `npm run test:base` et `tests/api.mjs` : voir `tests/local/LISEZMOI.md`

## Mettre en ligne

Vercel déploie chaque branche en préversion et `main` en production. Signer les commits avec le compte GitHub FallouN, sinon Vercel bloque.
