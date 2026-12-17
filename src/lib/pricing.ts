import "server-only";
import { z } from "zod";
import { getCatalogue, type Product } from "@/lib/catalogue";

export const MAX_QTY = 20;

export const cartLineSchema = z.object({
  slug: z.string().min(1).max(200),
  variant: z.string().min(1).max(100),
  size: z.string().min(1).max(20),
  qty: z
    .number({ message: "Quantité invalide." })
    .int("Quantité invalide.")
    .min(1, "Quantité invalide.")
    .max(MAX_QTY, `Pas plus de ${MAX_QTY} pièces identiques par commande.`),
});
export type CartLineInput = z.infer<typeof cartLineSchema>;

export type PricedLine = CartLineInput & { name: string; unitPriceXof: number; lineTotalXof: number };

/**
 * Recalcule le panier depuis le catalogue. Le navigateur n'envoie jamais de prix :
 * seulement la pièce, la variante, la taille et la quantité.
 */
export async function priceCart(lines: CartLineInput[]): Promise<{ lines: PricedLine[]; subtotalXof: number } | { error: string }> {
  if (lines.length === 0) return { error: "Ton panier est vide." };
  if (lines.length > 30) return { error: "Le panier contient trop de lignes." };
  const { products } = await getCatalogue();
  const bySlug = new Map<string, Product>(products.map((p) => [p.slug, p]));
  const priced: PricedLine[] = [];
  let subtotalXof = 0;
  for (const line of lines) {
    const p = bySlug.get(line.slug);
    if (!p) return { error: "Une pièce de ton panier n'est plus en vente. Retire la puis réessaie." };
    const v = p.variants.find((x) => x.label === line.variant);
    if (!v) return { error: `La version choisie pour ${p.name} n'existe plus.` };
    if (!p.sizes.includes(line.size)) return { error: `La taille ${line.size} n'existe pas pour ${p.name}.` };
    const lineTotalXof = v.priceXof * line.qty;
    subtotalXof += lineTotalXof;
    priced.push({ ...line, name: p.name, unitPriceXof: v.priceXof, lineTotalXof });
  }
  return { lines: priced, subtotalXof };
}
