import type { Metadata } from "next";
import { ArchetypeShowcase } from "@/components/ArchetypeShowcase";
import { lireRoster } from "./roster";

export const metadata: Metadata = {
  title: "Les archétypes",
  description: "Chaque archétype FANG vient de gens qui ont vécu la même chose. Trouve celui qui te ressemble.",
};

export default async function ArchetypesPage() {
  return <ArchetypeShowcase {...await lireRoster()} />;
}
