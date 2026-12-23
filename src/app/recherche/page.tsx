import type { Metadata } from "next";
import { getCatalogue } from "@/lib/catalogue";
import { Recherche } from "./Recherche";

export const metadata: Metadata = { title: "Chercher une pièce", description: "Cherche par nom, par archétype, ou avec une capture d'écran vue sur Instagram ou WhatsApp." };

export default async function PageRecherche() {
  const { products, chapters, archetypeDe, t } = await getCatalogue();
  const rang = new Map(chapters.map((c) => [c.id, c.position]));
  const recentes = [...products].sort((a, b) => (rang.get(b.chapterId) ?? 0) - (rang.get(a.chapterId) ?? 0));
  return <Recherche note={t("recherche.note")} pieces={recentes.map((p) => ({ piece: p, archetype: archetypeDe(p)?.name ?? "", chapitre: chapters.find((c) => c.id === p.chapterId)?.name ?? "" }))} />;
}
