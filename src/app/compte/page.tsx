import type { Metadata } from "next";
import { getCatalogue, ARCHETYPE_ORDER } from "@/lib/catalogue";
import { EspaceCompte } from "./EspaceCompte";

export const metadata: Metadata = { title: "Mon compte", robots: { index: false } };

export default async function Compte() {
  const { archetypes } = await getCatalogue();
  const sortis = ARCHETYPE_ORDER.map((s) => archetypes.find((a) => a.slug === s))
    .filter((a) => a?.released)
    .map((a) => ({ slug: a!.slug, name: a!.name }));
  return <EspaceCompte archetypes={sortis} />;
}
