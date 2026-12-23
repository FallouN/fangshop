import { getCatalogue } from "@/lib/catalogue";
import { nomPiece, photo } from "@/lib/format";
import { SITE } from "@/lib/site";
import { variantePrincipale } from "@/lib/types";

export const revalidate = 3600;
const x = (s: string) => s.replace(/&/g, "&amp;").replace(/</g, "&lt;").replace(/>/g, "&gt;").replace(/"/g, "&quot;");

/** Flux des pièces pour Google Shopping, Instagram, Facebook et TikTok : une pièce épuisée y passe seule en rupture. */
export async function GET() {
  const { products, archetypeDe } = await getCatalogue();
  const items = products.map((p) => {
    const v = variantePrincipale(p);
    const epuisee = !p.madeToOrder && p.sizes.every((t) => v.stock[t] === "epuise");
    const img = p.images.map((i) => x(new URL(photo(i), SITE).href));
    return `<item><g:id>${x(p.slug)}</g:id><g:title>${x(`${nomPiece(p.name).nom}, FANG`)}</g:title><g:description>${x(p.description ?? "Pièce faite à la main à Dakar.")}</g:description><g:link>${SITE}/boutique/${p.slug}</g:link><g:image_link>${img[0]}</g:image_link>${img.slice(1, 10).map((i) => `<g:additional_image_link>${i}</g:additional_image_link>`).join("")}<g:availability>${epuisee ? "out_of_stock" : "in_stock"}</g:availability><g:price>${v.priceXof} XOF</g:price><g:brand>FANG</g:brand><g:condition>new</g:condition><g:google_product_category>1604</g:google_product_category><g:product_type>${x(archetypeDe(p)?.name ?? "FANG")}</g:product_type><g:identifier_exists>no</g:identifier_exists></item>`;
  }).join("");
  return new Response(`<?xml version="1.0" encoding="UTF-8"?><rss version="2.0" xmlns:g="http://base.google.com/ns/1.0"><channel><title>FANG</title><link>${SITE}</link><description>Les pièces FANG</description>${items}</channel></rss>`, { headers: { "Content-Type": "application/xml; charset=utf-8" } });
}
