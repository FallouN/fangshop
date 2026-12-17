/**
 * Vérifie la route de commande sur un serveur lancé (npm run build && npm start).
 * Usage : BASE=http://localhost:3000 node --test tests/commande.test.mjs
 */
import { test } from "node:test";
import assert from "node:assert/strict";
import catalogue from "../src/data/catalogue.json" with { type: "json" };

const BASE = process.env.BASE ?? "http://localhost:3000";
const piece = catalogue.products[0];
const variant = piece.variants.find((v) => v.isDefault) ?? piece.variants[0];
const client = { nom: "Awa Diop", telephone: "+221 77 000 00 00", ville: "Dakar" };
const post = (body) =>
  fetch(`${BASE}/api/commande`, { method: "POST", headers: { "content-type": "application/json" }, body: JSON.stringify(body) });

test("le prix vient du catalogue, pas du navigateur", async () => {
  const res = await post({ lines: [{ slug: piece.slug, variant: variant.label, size: piece.sizes[0], qty: 2, priceXof: 1 }], client, conditions: true });
  assert.equal(res.status, 200);
  const data = await res.json();
  assert.equal(data.subtotalXof, variant.priceXof * 2);
  assert.match(data.whatsappUrl, /^https:\/\/wa\.me\/221773063356\?text=/);
});

test("refuse sans accord des conditions", async () => {
  const res = await post({ lines: [{ slug: piece.slug, variant: variant.label, size: piece.sizes[0], qty: 1 }], client, conditions: false });
  assert.equal(res.status, 400);
});

test("refuse une pièce inconnue, une taille inconnue, une quantité folle", async () => {
  for (const line of [
    { slug: "faux", variant: variant.label, size: "M", qty: 1 },
    { slug: piece.slug, variant: variant.label, size: "XXXL", qty: 1 },
    { slug: piece.slug, variant: variant.label, size: piece.sizes[0], qty: 99 },
    { slug: piece.slug, variant: "inconnue", size: piece.sizes[0], qty: 1 },
  ]) {
    const res = await post({ lines: [line], client, conditions: true });
    assert.equal(res.status, 400, JSON.stringify(line));
  }
});

test("refuse un téléphone invalide", async () => {
  const res = await post({ lines: [{ slug: piece.slug, variant: variant.label, size: piece.sizes[0], qty: 1 }], client: { ...client, telephone: "abc" }, conditions: true });
  assert.equal(res.status, 400);
});
