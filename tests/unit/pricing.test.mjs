import { test, describe } from "node:test";
import assert from "node:assert/strict";
import { buildPriceIndex, priceCartLines, DEFAULT_PRICE_XOF } from "../../server/lib/pricing.mjs";

const catalog = {
  chapters: [
    {
      id: "tambali",
      characters: [
        { slug: "jant", images: ["collection/s01/tambali/personnages/jant/produit-09.jpg"] },
        { slug: "fod", images: ["collection/s01/tambali/personnages/fod/produit-01.jpg"] },
      ],
    },
  ],
};
const overrides = {
  "tambali/jant/produit-09": {
    priceXof: 40000,
    variations: [
      { id: "ens", label: "Ensemble", priceXof: 60000, default: true },
      { id: "haut", label: "Haut", priceXof: 35000 },
    ],
  },
};
const index = buildPriceIndex(catalog, overrides);

describe("Prix calculés par le serveur", () => {
  test("ignore le prix envoyé par le navigateur", () => {
    const r = priceCartLines(
      [{ productKey: "tambali/jant/produit-09", variationId: "haut", priceXof: 1, qty: 2 }],
      index,
    );
    assert.equal(r.error, undefined);
    assert.equal(r.lines[0].priceXof, 35000);
    assert.equal(r.subtotalXof, 70000);
  });

  test("prix par défaut sans réglage", () => {
    const r = priceCartLines([{ productKey: "tambali/fod/produit-01", qty: 1, priceXof: 5 }], index);
    assert.equal(r.subtotalXof, DEFAULT_PRICE_XOF);
  });

  test("refuse une pièce inconnue", () => {
    const r = priceCartLines([{ productKey: "faux/x/y", qty: 1 }], index);
    assert.ok(r.error);
  });

  test("refuse une quantité invalide", () => {
    for (const qty of [0, -1, 1.5, 999, "abc"]) {
      const r = priceCartLines([{ productKey: "tambali/fod/produit-01", qty }], index);
      assert.ok(r.error, `qty ${qty}`);
    }
  });

  test("refuse une variation inconnue quand il y en a plusieurs", () => {
    const r = priceCartLines([{ productKey: "tambali/jant/produit-09", variationId: "zzz", qty: 1 }], index);
    assert.ok(r.error);
  });
});
