import type { Metadata } from "next";
import { getCatalogue } from "@/lib/catalogue";
import { Quiz, type QuizArchetype } from "./Quiz";
import { getOhaso } from "@/components/OhasoTrace";

export const metadata: Metadata = {
  title: "Trouve ton archétype",
  description: "Deux questions pour trouver l'archétype FANG qui te ressemble, et ses pièces.",
};

export default async function QuizPage() {
  const { archetypes, products } = await getCatalogue();
  const list: QuizArchetype[] = archetypes
    .filter((a) => a.released)
    .map((a) => ({
      slug: a.slug, name: a.name, meaning: a.meaning, story: a.story, coverPath: a.coverPath,
      pieces: products.filter((p) => p.archetypeSlug === a.slug).length,
      ohaso: getOhaso(a.name),
    }));
  return <Quiz archetypes={list} />;
}
