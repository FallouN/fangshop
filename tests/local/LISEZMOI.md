# Essayer la boutique sans toucher à la vraie base

Il faut Postgres 16 et le paquet `pg` (`npm i --no-save pg`).

1. Lancer un Postgres vide sur le port 5499, utilisateur `postgres`.
2. `npm run test:base` recrée la base depuis les migrations et vérifie les règles : prix, stock, points, rôles, drops, photos, freins.
3. Pour essayer le site : `tests/local/preparer.sh site`, puis `node tests/local/serveur.mjs` (un petit Supabase sur le port 54321).
4. Lancer le site avec `NEXT_PUBLIC_SUPABASE_URL=http://localhost:54321` et `NEXT_PUBLIC_SUPABASE_ANON_KEY=essai`.
5. `BASE=http://localhost:3100 node --test tests/api.mjs` vérifie les envois et les entêtes de sécurité.

Le compte `fallou@test.sn` y est invité comme admin. Les mails ne partent pas : confirmer avec `update auth.users set email_confirmed_at = now()`.
