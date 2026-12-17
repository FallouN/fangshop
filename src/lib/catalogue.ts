import "server-only";
import snapshot from "@/data/catalogue.json";
import { createClient } from "@supabase/supabase-js";
import { unstable_cache } from "next/cache";

export type Variant = { label: string; priceXof: number; isDefault: boolean };
export type Product = {
  legacyKey: string;
  slug: string;
  chapterId: string;
  archetypeSlug: string | null;
  name: string;
  description: string | null;
  material: string | null;
  images: string[];
  sizes: string[];
  variants: Variant[];
};
export type Chapter = { id: string; slug: string; position: number; name: string; meaning: string | null; story?: string | null };
export type Archetype = {
  slug: string;
  name: string;
  meaning: string | null;
  story: string | null;
  wears: string | null;
  forWhom: string | null;
  released: boolean;
  modelPath: string | null;
  coverPath: string | null;
};
type Catalogue = { chapters: Chapter[]; archetypes: Archetype[]; products: Product[] };

/**
 * Le catalogue vient de Supabase quand le projet est branché,
 * sinon de l'export local de l'ancien site (src/data/catalogue.json).
 */
async function load(): Promise<Catalogue> {
  const url = process.env.NEXT_PUBLIC_SUPABASE_URL;
  const key = process.env.NEXT_PUBLIC_SUPABASE_ANON_KEY;
  if (!url || !key) return snapshot as Catalogue;

  const db = createClient(url, key, { auth: { persistSession: false } });
  const [ch, ar, pr] = await Promise.all([
    db.from("boutique_chapters").select("id,slug,position,name,meaning,story").order("position"),
    db.from("boutique_archetypes").select("slug,name,meaning,story,wears,for_whom,released,model_path,cover_path"),
    db
      .from("boutique_products")
      .select("legacy_key,slug,chapter_id,archetype_slug,name,description,material,images,sizes,boutique_variants(label,price_xof,is_default,position)")
      .eq("published", true),
  ]);
  if (ch.error || ar.error || pr.error) {
    // Base injoignable : on affiche l'export local plutôt qu'une page cassée. Les prix d'une commande restent calculés par la base.
    console.warn("Catalogue : base injoignable, export local utilisé");
    return snapshot as Catalogue;
  }
  return {
    chapters: ch.data,
    archetypes: ar.data.map((a) => ({
      slug: a.slug, name: a.name, meaning: a.meaning, story: a.story, wears: a.wears,
      forWhom: a.for_whom, released: a.released, modelPath: a.model_path, coverPath: a.cover_path,
    })),
    products: pr.data.map((p) => ({
      legacyKey: p.legacy_key, slug: p.slug, chapterId: p.chapter_id, archetypeSlug: p.archetype_slug,
      name: p.name, description: p.description, material: p.material, images: p.images, sizes: p.sizes,
      variants: [...(p.boutique_variants ?? [])]
        .sort((a, b) => a.position - b.position)
        .map((v) => ({ label: v.label, priceXof: v.price_xof, isDefault: v.is_default })),
    })),
  };
}

// Le catalogue est relu dans la base au plus toutes les 60 secondes.
const loadCached = unstable_cache(load, ["catalogue"], { revalidate: 60, tags: ["catalogue"] });

export async function getCatalogue() {
  const c = await loadCached();
  const archetypeBySlug = new Map(c.archetypes.map((a) => [a.slug, a]));
  return { ...c, archetypeBySlug };
}

export function defaultVariant(p: Product): Variant {
  return p.variants.find((v) => v.isDefault) ?? p.variants[0];
}

export { formatXof } from "./format";

/** Ordre des archétypes dans le parcours */
export const ARCHETYPE_ORDER = ["gue-am", "jant", "miik", "djalann", "panda", "diaak", "yaranka", "racine", "mossane", "fod", "sukox"];
