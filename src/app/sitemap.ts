import type { MetadataRoute } from "next";
import { archetypesSortis, getCatalogue } from "@/lib/catalogue";
import { SITE } from "@/lib/site";

export default async function sitemap(): Promise<MetadataRoute.Sitemap> {
  const { chapters, products, archetypes, pages, soutien, reglages } = await getCatalogue();
  const page = (chemin: string, priority: number) => ({ url: `${SITE}${chemin}`, priority });
  return [
    page("/", 1), page("/boutique", 0.9), page("/boutique/catalogue", 0.9), page("/archetypes", 0.8), page("/trouve-ton-archetype", 0.7), page("/jeu", 0.5), ...(reglages.rdv_ouverts === 1 ? [page("/rendez-vous", 0.6)] : []),
    ...chapters.map((c) => page(`/chapitres/${c.slug}`, 0.8)),
    ...products.map((p) => page(`/boutique/${p.slug}`, 0.8)),
    ...archetypesSortis(archetypes).filter((a) => a.coverPath).map((a) => page(`/archetypes/${a.slug}`, 0.7)),
    ...(pages.some((p) => p.genre === "journal") ? [page("/journal", 0.5)] : []),
    ...pages.map((p) => page(`/${p.genre === "journal" ? "journal" : "pages"}/${p.slug}`, p.genre === "journal" ? 0.6 : 0.3)),
    ...(soutien ? [page("/soutien", 0.5)] : []),
  ];
}
