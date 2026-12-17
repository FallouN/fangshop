import Link from "next/link";
import { notFound } from "next/navigation";
import type { Metadata } from "next";
import { getCatalogue } from "@/lib/catalogue";
import { ProductCard } from "@/components/ProductCard";
import { OhasoTrace } from "@/components/OhasoTrace";
import styles from "./chapitre.module.css";

type Params = Promise<{ slug: string }>;

export async function generateStaticParams() {
  const { chapters } = await getCatalogue();
  return chapters.map((c) => ({ slug: c.slug }));
}

export async function generateMetadata({ params }: { params: Params }): Promise<Metadata> {
  const { slug } = await params;
  const { chapters } = await getCatalogue();
  const c = chapters.find((x) => x.slug === slug);
  return c ? { title: `Chapitre ${c.position}, ${c.name}`, description: c.story ?? undefined } : {};
}

export default async function ChapitrePage({ params }: { params: Params }) {
  const { slug } = await params;
  const { chapters, products, archetypeBySlug } = await getCatalogue();
  const c = chapters.find((x) => x.slug === slug);
  if (!c) notFound();
  const pieces = products.filter((p) => p.chapterId === c.id);

  return (
    <div className={styles.page}>
      <header className={styles.head}>
        <p className={styles.index}>Chapitre {c.position}, saison 0</p>
        <OhasoTrace text={c.name} className={styles.ohaso} />
        <h1 className={styles.title}>{c.name}</h1>
        {c.meaning ? <p className={styles.meaning}>{c.meaning}</p> : null}
        {c.story ? <p className={styles.story}>{c.story}</p> : null}
        <a href="https://fangunivers.com" className={styles.lore}>Le lore du chapitre dans FANG Univers</a>
      </header>
      <h2 className={styles.sub}>Les pièces du chapitre</h2>
      <div className={styles.grid}>
        {pieces.map((p) => (
          <ProductCard key={p.slug} product={p} archetypeName={p.archetypeSlug ? archetypeBySlug.get(p.archetypeSlug)?.name : undefined} />
        ))}
      </div>
      <p className={styles.more}><Link href="/boutique">Les autres chapitres</Link></p>
    </div>
  );
}
