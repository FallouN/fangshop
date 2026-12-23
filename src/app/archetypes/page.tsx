import { Suspense } from "react";
import type { Metadata } from "next";
import { archetypesSortis, getCatalogue } from "@/lib/catalogue";
import { ArchetypeShowcase, type RosterEntry } from "@/components/ArchetypeShowcase";

export const metadata: Metadata = {
  title: "Les archétypes",
  description: "Chaque archétype FANG vient de gens qui ont vécu la même chose. Trouve celui qui te ressemble.",
};

export default async function ArchetypesPage() {
  const { archetypes, products } = await getCatalogue();
  const roster: RosterEntry[] = archetypesSortis(archetypes)
    .filter((a) => a.modelPath && a.coverPath)
    .map((a) => ({
      slug: a.slug, name: a.name, meaning: a.meaning, story: a.story, wears: a.wears, forWhom: a.forWhom,
      modelPath: a.modelPath as string, coverPath: a.coverPath as string,
      pieces: products.filter((p) => p.archetypeSlug === a.slug).length,
    }));
  return (
    <Suspense>
      <ArchetypeShowcase roster={roster} />
    </Suspense>
  );
}
