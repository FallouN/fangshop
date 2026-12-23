/**
 * Vérifie les envois sur un site lancé en local avec la base de test (voir tests/local/LISEZMOI.md).
 * Usage : BASE=http://localhost:3100 node --test tests/api.mjs
 */
import test from "node:test";
import assert from "node:assert/strict";

const BASE = process.env.BASE ?? "http://localhost:3100";
const SITE = new URL(BASE).origin;
const poster = (chemin, corps, entetes = {}) => fetch(BASE + chemin, { method: "POST", headers: { "Content-Type": "application/json", Origin: SITE, ...entetes }, body: typeof corps === "string" ? corps : JSON.stringify(corps) });
const piece = { slug: "mbougir-gue-am-produit-22", variant: "Pièce", size: "M", qty: 1 };
const client = { nom: "Awa Diop", telephone: `77${Math.floor(1e6 + Math.random() * 8e6)}`, ville: "Dakar" };
const commande = { lines: [piece], client, conditions: true, zone: "retrait" };

test("un prix envoyé par le navigateur est ignoré", async () => {
  const r = await poster("/api/devis", { lines: [{ ...piece, priceXof: 1, unitPriceXof: 1 }] });
  assert.equal((await r.json()).totalXof, 160000);
});
test("une commande passe, avec le message WhatsApp", async () => {
  const r = await poster("/api/commande", commande);
  const d = await r.json();
  assert.equal(r.status, 200, d.error);
  assert.match(d.number, /^FANG-\d+$/);
  assert.match(decodeURIComponent(d.whatsappUrl), /Total : 160.000.FCFA/);
});
for (const [nom, corps] of [
  ["sans conditions", { ...commande, conditions: false }], ["sans livraison", { ...commande, zone: undefined }], ["quantité négative", { ...commande, lines: [{ ...piece, qty: -1 }] }],
  ["panier vide", { ...commande, lines: [] }], ["pièce inconnue", { ...commande, lines: [{ ...piece, slug: "inconnue" }] }], ["points sans compte", { ...commande, points: 500 }],
  ["injection", { ...commande, lines: [{ ...piece, slug: "x'; drop table boutique_orders;--" }] }], ["corps illisible", "{"], ["corps énorme", "x".repeat(30000)],
]) test(`refusé : ${nom}`, async () => assert.equal((await poster("/api/commande", corps)).status, 400));
test("refusé : envoi depuis un autre site", async () => assert.equal((await poster("/api/commande", commande, { Origin: "https://mechant.com" })).status, 400));
test("refusé : mettre le site à jour sans être de l'équipe", async () => assert.equal((await poster("/api/rafraichir", {})).status, 403));
test("les entêtes de sécurité sont là", async () => {
  for (const p of ["/", "/equipe", "/boutique"]) {
    const h = (await fetch(BASE + p)).headers;
    assert.match(h.get("content-security-policy"), /frame-ancestors 'none'/);
    assert.equal(h.get("x-content-type-options"), "nosniff");
  }
  const h = (await fetch(`${BASE}/equipe`)).headers;
  assert.match(h.get("content-security-policy"), /'nonce-/);
  assert.doesNotMatch(h.get("content-security-policy").match(/script-src[^;]*/)[0], /unsafe-inline/);
  assert.match(h.get("cache-control"), /no-store/);
});
test("les anciennes adresses mènent quelque part", async () => {
  for (const p of ["/collection", "/collection/tambali", "/collection/tambali/jant", "/personnages/jant", "/archetype", "/pages/about", "/pages/mentions-legales", "/boutique/tambali-jant", "/compte/commandes"]) assert.equal((await fetch(BASE + p)).status, 200, p);
});
