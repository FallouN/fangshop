import type { Metadata } from "next";
import { archetypesSortis, getCatalogue } from "@/lib/catalogue";
import { EspaceCompte } from "./EspaceCompte";

export const metadata: Metadata = { title: "Mon compte", robots: { index: false } };

export default async function Compte() {
  const { archetypes, chapters } = await getCatalogue();
  const image = (chapters.find((c) => c.isCurrent) ?? chapters.at(-1))?.coverPortrait ?? null;
  return <EspaceCompte image={image} archetypes={archetypesSortis(archetypes).map((a) => ({ slug: a.slug, name: a.name }))} />;
}
