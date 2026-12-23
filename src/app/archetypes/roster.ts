import { archetypesSortis, getCatalogue } from "@/lib/catalogue";
import type { RosterEntry } from "@/components/ArchetypeShowcase";

/** Les archétypes sortis qui ont au moins une image en pied. Sans modèle 3D, l'image suffit. */
export async function lireRoster(): Promise<{ roster: RosterEntry[]; bientot: string }> {
  const { archetypes, products, t } = await getCatalogue();
  return {
    bientot: t("archetypes.bientot"),
    roster: archetypesSortis(archetypes).filter((a) => a.coverPath).map((a) => ({
      slug: a.slug, name: a.name, meaning: a.meaning, story: a.story, wears: a.wears, forWhom: a.forWhom, modelPath: a.modelPath, coverPath: a.coverPath as string,
      pieces: products.filter((p) => p.archetypeSlug === a.slug).length,
    })),
  };
}
