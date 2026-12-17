/**
 * Prix calculés côté serveur.
 * Le navigateur n'envoie que la pièce, la variation, la taille et la quantité :
 * le prix vient toujours du catalogue et des réglages produits.
 * Mêmes règles que src/content/shop.ts et src/content/productVariations.ts.
 */
export const DEFAULT_PRICE_XOF = 125000;
export const MAX_QTY_PER_LINE = 20;

function pieceIdFromImageUrl(imageUrl) {
  const filename = String(imageUrl).split("/").pop() ?? "piece";
  return filename.replace(/\.[^.]+$/, "");
}

function resolveVariations(priceXof, variations) {
  const list = (Array.isArray(variations) ? variations : []).filter(
    (v) => v && typeof v.label === "string" && v.label.trim() && Number.isInteger(v.priceXof) && v.priceXof >= 0,
  );
  if (list.length > 0) return list;
  return [{ id: "default", label: "Pièce", priceXof, default: true }];
}

function defaultVariation(variations) {
  return variations.find((v) => v.default) ?? variations[0];
}

/** Index productKey -> { title, sizes, variations } construit depuis le catalogue */
export function buildPriceIndex(catalog, overrides) {
  const index = new Map();
  for (const chapter of catalog?.chapters ?? []) {
    for (const character of chapter.characters ?? []) {
      for (const imageUrl of character.images ?? []) {
        const pieceId = pieceIdFromImageUrl(imageUrl);
        const charKey = `${chapter.id}/${character.slug}`;
        const key = `${charKey}/${pieceId}`;
        const ov = { ...(overrides?.[charKey] ?? {}), ...(overrides?.[key] ?? {}) };
        const base = Number.isInteger(ov.priceXof) ? ov.priceXof : DEFAULT_PRICE_XOF;
        index.set(key, {
          variations: resolveVariations(base, ov.variations),
          sizes: Array.isArray(ov.sizes) && ov.sizes.length > 0 ? ov.sizes : null,
        });
      }
    }
  }
  return index;
}

/**
 * Recalcule chaque ligne du panier.
 * Retourne { lines, subtotalXof } ou { error }.
 */
export function priceCartLines(rawLines, index) {
  if (!Array.isArray(rawLines) || rawLines.length === 0) return { error: "Panier vide." };
  if (rawLines.length > 50) return { error: "Panier trop grand." };
  const lines = [];
  let subtotalXof = 0;
  for (const raw of rawLines) {
    const productKey = typeof raw?.productKey === "string" ? raw.productKey : "";
    const entry = index.get(productKey);
    if (!entry) return { error: "Une pièce du panier n'existe plus. Retire la du panier puis réessaie." };
    const qty = Number(raw?.qty);
    if (!Number.isInteger(qty) || qty < 1 || qty > MAX_QTY_PER_LINE) {
      return { error: "Quantité invalide." };
    }
    const variation =
      entry.variations.find((v) => v.id && v.id === raw?.variationId) ??
      entry.variations.find((v) => v.label === raw?.variationLabel) ??
      (entry.variations.length === 1 ? defaultVariation(entry.variations) : null);
    if (!variation) return { error: "Variation inconnue pour une pièce du panier." };
    if (entry.sizes && raw?.size && !entry.sizes.includes(raw.size)) {
      return { error: "Taille indisponible pour une pièce du panier." };
    }
    const priceXof = variation.priceXof;
    subtotalXof += priceXof * qty;
    lines.push({
      ...raw,
      qty,
      variationId: variation.id ?? raw?.variationId ?? "default",
      variationLabel: variation.label,
      priceXof,
    });
  }
  return { lines, subtotalXof };
}
