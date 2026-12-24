import "server-only";
import { unstable_cache } from "next/cache";
import { createClient } from "@supabase/supabase-js";
import copie from "@/data/catalogue.json";
import { lireContenu, lireTexte } from "./contenu";
import { enOhaso } from "./ohaso";
import type { Archetype, Catalogue, Piece } from "./types";
export { archetypesSortis } from "./ordre";

/**
 * Le catalogue vient de la base en un seul appel. Si elle ne répond pas, on affiche la dernière copie livrée avec le site
 * plutôt qu'une page cassée ; une commande, elle, passe toujours par la base.
 */
async function charger(): Promise<Catalogue> {
  const url = process.env.NEXT_PUBLIC_SUPABASE_URL;
  const cle = process.env.NEXT_PUBLIC_SUPABASE_ANON_KEY;
  if (!url || !cle) return copie as unknown as Catalogue;
  const { data, error } = await createClient(url, cle, { auth: { persistSession: false } }).rpc("boutique_catalogue");
  if (error || !data) {
    console.warn("Catalogue : base injoignable, copie du site utilisée", error?.code);
    return copie as unknown as Catalogue;
  }
  return data as Catalogue;
}

export const ETIQUETTE = "catalogue";
const charge = unstable_cache(charger, ["catalogue-v4"], { revalidate: 60, tags: [ETIQUETTE] });

export async function getCatalogue() {
  const c = await charge();
  const nomDe = new Map([...c.archetypes.map((a) => [a.slug, a.name] as const), ...c.chapters.map((x) => [`c:${x.id}`, x.name] as const)]);
  const products = c.products.filter((p) => p.images.length > 0 && p.variants.length > 0)
    .map((p) => (p.decoupe ? { ...p, fond: enOhaso([nomDe.get(p.archetypeSlug ?? ""), nomDe.get(`c:${p.chapterId}`)].filter(Boolean).join(" ")) } : p));
  return {
    ...c,
    ...lireContenu(c.contenu),
    products,
    prixPays: c.prixPays ?? [],
    t: (cle: string) => lireTexte(c.contenu, cle),
    archetypeDe: (p: Piece): Archetype | undefined => c.archetypes.find((a) => a.slug === p.archetypeSlug),
    whatsapp: (c.textes.whatsapp ?? "").replace(/\D/g, "") || "221773063356",
  };
}
