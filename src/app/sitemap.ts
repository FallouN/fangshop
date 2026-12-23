import type { MetadataRoute } from "next";
import { getCatalogue } from "@/lib/catalogue";
import { INFO_PAGES } from "@/content/pages";
import { SITE } from "@/lib/site";

export default async function sitemap(): Promise<MetadataRoute.Sitemap> {
  const { chapters, products } = await getCatalogue();
  const page = (chemin: string, priority: number) => ({ url: `${SITE}${chemin}`, priority });
  return [
    page("/", 1), page("/boutique", 0.9), page("/boutique/catalogue", 0.9), page("/archetypes", 0.8), page("/trouve-ton-archetype", 0.7), page("/jeu", 0.5),
    ...chapters.map((c) => page(`/chapitres/${c.slug}`, 0.8)),
    ...products.map((p) => page(`/boutique/${p.slug}`, 0.8)),
    ...INFO_PAGES.map((p) => page(`/pages/${p.slug}`, 0.3)),
  ];
}
