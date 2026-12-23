import type { Metadata } from "next";
import { archetypesSortis, getCatalogue } from "@/lib/catalogue";
import { Quiz, type QuizArchetype } from "./Quiz";

export const metadata: Metadata = {
  title: "Trouve ton archétype",
  description: "Deux questions pour trouver l'archétype FANG qui te ressemble, et ses pièces.",
};

export default async function QuizPage() {
  const { archetypes, products, questionnaire } = await getCatalogue();
  const liste: QuizArchetype[] = archetypesSortis(archetypes).map((a) => ({
    slug: a.slug, name: a.name, meaning: a.meaning, story: a.story, coverPath: a.coverPath,
    pieces: products.filter((p) => p.archetypeSlug === a.slug).length,
  }));
  return <Quiz archetypes={liste} questionnaire={questionnaire} />;
}
