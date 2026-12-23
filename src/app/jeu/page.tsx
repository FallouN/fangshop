import type { Metadata } from "next";
import { archetypesSortis, getCatalogue } from "@/lib/catalogue";
import { SorsDeTaCase } from "./SorsDeTaCase";

export const metadata: Metadata = {
  title: "Sors de ta case, le jeu",
  description: "Tenku enferme les archétypes un par un. Libère les avant que la case se referme. Une partie dure 45 secondes.",
};

export default async function Jeu() {
  const { archetypes } = await getCatalogue();
  const joueurs = archetypesSortis(archetypes)
    .flatMap((a) => (a.coverPath ? [{ slug: a.slug, name: a.name, meaning: a.meaning ?? "", cover: a.coverPath }] : []));
  return <SorsDeTaCase joueurs={joueurs} />;
}
