import Link from "next/link";
import type { Metadata } from "next";
import { getCatalogue, defaultVariant } from "@/lib/catalogue";
import { ProductCard } from "@/components/ProductCard";
import styles from "./catalogue.module.css";

export const metadata: Metadata = { title: "Toutes les pièces" };

type Search = Promise<{ chapitre?: string; archetype?: string; tri?: string }>;

const TRIS = [
  { id: "", label: "Ordre des chapitres" },
  { id: "prix-croissant", label: "Prix croissant" },
  { id: "prix-decroissant", label: "Prix décroissant" },
];

export default async function CataloguePage({ searchParams }: { searchParams: Search }) {
  const { chapitre, archetype, tri } = await searchParams;
  const { chapters, products, archetypeBySlug } = await getCatalogue();
  const chapterById = new Map(chapters.map((c) => [c.id, c]));
  const order = new Map(chapters.map((c) => [c.id, c.position]));

  let list = products.filter((p) => (!chapitre || p.chapterId === chapitre) && (!archetype || p.archetypeSlug === archetype));
  list = [...list].sort((a, b) => {
    if (tri === "prix-croissant") return defaultVariant(a).priceXof - defaultVariant(b).priceXof;
    if (tri === "prix-decroissant") return defaultVariant(b).priceXof - defaultVariant(a).priceXof;
    return (order.get(a.chapterId) ?? 0) - (order.get(b.chapterId) ?? 0);
  });

  const activeArchetype = archetype ? archetypeBySlug.get(archetype) : undefined;
  const activeChapter = chapitre ? chapterById.get(chapitre) : undefined;
  const href = (next: Record<string, string | undefined>) => {
    const q = new URLSearchParams();
    const merged = { chapitre, archetype, tri, ...next };
    for (const [k, v] of Object.entries(merged)) if (v) q.set(k, v);
    const s = q.toString();
    return `/boutique/catalogue${s ? `?${s}` : ""}`;
  };

  return (
    <div className={styles.page}>
      <Link href="/boutique" className={styles.back}>La boutique par chapitres</Link>
      <header className={styles.head}>
        <h1 className={styles.title}>{activeArchetype ? `Les pièces de ${activeArchetype.name}` : activeChapter ? activeChapter.name : "Toutes les pièces"}</h1>
        <p className={styles.count}>
          {list.length} pièce{list.length > 1 ? "s" : ""}
          {activeArchetype ? ", dans tous les chapitres" : ""}
        </p>
      </header>

      <nav className={styles.filters} aria-label="Filtrer par chapitre">
        <Link href={href({ chapitre: undefined })} className={!chapitre ? styles.on : undefined}>Tous les chapitres</Link>
        {chapters.filter((c) => products.some((p) => p.chapterId === c.id)).map((c) => (
          <Link key={c.id} href={href({ chapitre: c.id })} className={chapitre === c.id ? styles.on : undefined}>{c.name}</Link>
        ))}
      </nav>
      <div className={styles.bar}>
        {activeArchetype ? <Link href={href({ archetype: undefined })} className={styles.clear}>Retirer le filtre {activeArchetype.name}</Link> : <span />}
        <nav className={styles.tri} aria-label="Trier">
          {TRIS.map((t) => (
            <Link key={t.id} href={href({ tri: t.id || undefined })} className={(tri ?? "") === t.id ? styles.on : undefined}>{t.label}</Link>
          ))}
        </nav>
      </div>

      {list.length === 0 ? (
        <p className={styles.empty}>Aucune pièce pour ce choix. <Link href="/boutique/catalogue">Voir toutes les pièces</Link></p>
      ) : (
        <div className={styles.grid}>
          {list.map((p) => (
            <ProductCard key={p.slug} product={p} archetypeName={p.archetypeSlug ? archetypeBySlug.get(p.archetypeSlug)?.name : undefined} chapterName={chapterById.get(p.chapterId)?.name} />
          ))}
        </div>
      )}
    </div>
  );
}
