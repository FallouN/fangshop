import type { MetadataRoute } from "next";
import { getCatalogue } from "@/lib/catalogue";
import { INFO_PAGES } from "@/content/pages";

export default async function sitemap(): Promise<MetadataRoute.Sitemap> {
  const base = process.env.NEXT_PUBLIC_SITE_URL ?? "https://fanglamarque.com";
  const { chapters, products } = await getCatalogue();
  return [
    { url: `${base}/`, priority: 1 },
    { url: `${base}/boutique`, priority: 0.9 },
    { url: `${base}/boutique/catalogue`, priority: 0.9 },
    { url: `${base}/archetypes`, priority: 0.8 },
    { url: `${base}/jeu`, priority: 0.5 },
    { url: `${base}/trouve-ton-archetype`, priority: 0.7 },
    ...chapters.map((c) => ({ url: `${base}/chapitres/${c.slug}`, priority: 0.7 })),
    ...products.map((p) => ({ url: `${base}/boutique/${p.slug}`, priority: 0.8 })),
    ...INFO_PAGES.map((p) => ({ url: `${base}/pages/${p.slug}`, priority: 0.3 })),
  ];
}
