import type { Metadata } from "next";
import { getCatalogue } from "@/lib/catalogue";
import { estOuvert } from "@/lib/types";
import { Portes } from "@/components/Portes";

export const metadata: Metadata = {
  title: "La boutique, chapitre par chapitre",
  description: "Chaque chapitre est une porte. Chaque couverture ouvre sur une collection FANG faite à la main à Dakar.",
};

export default async function Boutique() {
  const { chapters, products } = await getCatalogue();
  const visibles = chapters.filter((c) => c.cover || c.coverPortrait);
  const invite = Object.fromEntries(visibles.map((c) => {
    const n = products.filter((p) => p.chapterId === c.id).length;
    return [c.id, !estOuvert(c) ? (c.precommande && n ? "Précommander" : "Bientôt") : n > 1 ? `Entrer, ${n} pièces` : "Entrer"];
  }));
  return (
    <>
      <h1 className="cache">Les chapitres de FANG</h1>
      <Portes chapitres={visibles} ferme={invite} />
    </>
  );
}
