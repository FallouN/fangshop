import type { Metadata } from "next";
import Link from "next/link";
import { archetypesSortis, getCatalogue } from "@/lib/catalogue";
import { variantePrincipale } from "@/lib/types";
import { PieceCarte } from "@/components/PieceCarte";
import { Filtres } from "./Filtres";
import styles from "./catalogue.module.css";

type Search = Promise<{ chapitre?: string; archetype?: string; tri?: string }>;

export async function generateMetadata({ searchParams }: { searchParams: Search }): Promise<Metadata> {
  const { archetype, chapitre } = await searchParams;
  const { archetypes, chapters } = await getCatalogue();
  const nom = archetypes.find((a) => a.slug === archetype)?.name ?? chapters.find((c) => c.id === chapitre)?.name;
  return { title: nom ? `Les pièces de ${nom}` : "Toutes les pièces", alternates: { canonical: "/boutique/catalogue" } };
}

export default async function CataloguePage({ searchParams }: { searchParams: Search }) {
  const { chapitre = "", archetype = "", tri = "" } = await searchParams;
  const { chapters, products, archetypes } = await getCatalogue();
  const rang = new Map(chapters.map((c) => [c.id, c.position]));
  const montant = (p: (typeof products)[number]) => variantePrincipale(p).priceXof;

  const liste = products
    .filter((p) => (!chapitre || p.chapterId === chapitre) && (!archetype || p.archetypeSlug === archetype))
    .sort((a, b) => (tri === "prix" ? montant(a) - montant(b) : tri === "prix-haut" ? montant(b) - montant(a) : (rang.get(b.chapterId) ?? 0) - (rang.get(a.chapterId) ?? 0)));
  const perso = archetypes.find((a) => a.slug === archetype);
  const chap = chapters.find((c) => c.id === chapitre);
  const avecPieces = chapters.filter((c) => products.some((p) => p.chapterId === c.id));

  return (
    <div className={styles.page}>
      <header className={styles.haut}>
        <h1>{perso ? `Les pièces de ${perso.name}` : chap ? chap.name : "Toutes les pièces"}</h1>
        <Filtres
          valeurs={{ chapitre, archetype, tri }}
          chapitres={avecPieces.map((c) => [c.id, c.name])}
          archetypes={archetypesSortis(archetypes).filter((a) => products.some((p) => p.archetypeSlug === a.slug)).map((a) => [a.slug, a.name])}
        />
      </header>
      {liste.length === 0 ? (
        <p className={styles.vide}>Aucune pièce de {perso?.name ?? "cet archétype"} dans {chap?.name ?? "ce chapitre"}. <Link href={perso ? `/boutique/catalogue?archetype=${perso.slug}` : "/boutique/catalogue"}>Voir ses pièces dans les autres chapitres</Link></p>
      ) : (
        <div className={styles.grille}>
          {liste.map((p, i) => <PieceCarte key={p.slug} piece={p} sousTitre={chap ? undefined : chapters.find((c) => c.id === p.chapterId)?.name} priorite={i < 4} />)}
        </div>
      )}
    </div>
  );
}
