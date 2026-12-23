import "server-only";
import { unstable_cache } from "next/cache";
import { createClient } from "@supabase/supabase-js";
import copie from "@/data/catalogue.json";
import type { Archetype, Catalogue, Piece } from "./types";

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
const charge = unstable_cache(charger, ["catalogue-v2"], { revalidate: 60, tags: [ETIQUETTE] });

export async function getCatalogue() {
  const c = await charge();
  return {
    ...c,
    products: c.products.filter((p) => p.images.length > 0 && p.variants.length > 0),
    archetypeDe: (p: Piece): Archetype | undefined => c.archetypes.find((a) => a.slug === p.archetypeSlug),
    whatsapp: (c.textes.whatsapp ?? "").replace(/\D/g, "") || "221773063356",
  };
}

/** Ordre des archétypes dans le parcours ; un nouvel archétype se place à la suite. */
const ORDRE = ["gue-am", "jant", "miik", "djalann", "panda", "diaak", "yaranka", "racine", "mossane", "fod", "sukox"];
export function archetypesSortis(liste: Archetype[]): Archetype[] {
  const rang = (a: Archetype) => (ORDRE.includes(a.slug) ? ORDRE.indexOf(a.slug) : ORDRE.length);
  return liste.filter((a) => a.released).sort((a, b) => rang(a) - rang(b));
}
