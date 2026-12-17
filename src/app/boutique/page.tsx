import Link from "next/link";
import Image from "next/image";
import type { Metadata } from "next";
import { getCatalogue } from "@/lib/catalogue";
import styles from "./boutique.module.css";

export const metadata: Metadata = {
  title: "La boutique",
  description: "Les chapitres de la saison 0, Nell Fang, et toutes les pièces FANG, faites à la main à Dakar.",
};

export default async function BoutiquePage() {
  const { chapters, products, archetypeBySlug } = await getCatalogue();
  const withPieces = chapters.filter((c) => products.some((p) => p.chapterId === c.id));

  return (
    <div className={styles.page}>
      <header className={styles.head}>
        <div>
          <h1 className={styles.title}>La boutique</h1>
          <p className={styles.intro}>{withPieces.length} chapitres sont sortis. Entre par un chapitre, ou ouvre toutes les pièces.</p>
        </div>
        <Link href="/boutique/catalogue" className="btn btn--plein">Toutes les pièces</Link>
      </header>

      <ol className={styles.list}>
        {withPieces.map((ch) => {
          const pieces = products.filter((p) => p.chapterId === ch.id);
          const slugs = [...new Set(pieces.map((p) => p.archetypeSlug).filter((s): s is string => Boolean(s)))];
          return (
            <li key={ch.id}>
              <article className={styles.card}>
                <Link href={`/chapitres/${ch.slug}`} className={styles.media} tabIndex={-1} aria-hidden="true">
                  <Image src={`/${pieces[0].images[0]}`} alt="" fill sizes="(max-width: 760px) 100vw, 300px" />
                </Link>
                <div className={styles.body}>
                  <p className={styles.index}>Chapitre {ch.position}</p>
                  <h2 className={styles.name}><Link href={`/chapitres/${ch.slug}`}>{ch.name}</Link></h2>
                  {ch.meaning ? <p className={styles.meaning}>{ch.meaning}</p> : null}
                  <ul className={styles.cast} aria-label="Archétypes du chapitre">
                    {slugs.map((s) => {
                      const a = archetypeBySlug.get(s);
                      if (!a) return null;
                      return (
                        <li key={s}>
                          <Link href={`/boutique/catalogue?archetype=${s}`} className={styles.face}>
                            {a.coverPath ? <Image src={`/${a.coverPath}`} alt="" width={56} height={56} className={styles.faceImg} /> : <span className={styles.faceImg} />}
                            <span>{a.name}</span>
                          </Link>
                        </li>
                      );
                    })}
                  </ul>
                  <div className={styles.actions}>
                    <Link href={`/chapitres/${ch.slug}`} className="btn">Découvrir le chapitre</Link>
                    <Link href={`/boutique/catalogue?chapitre=${ch.id}`} className="btn btn--plein">
                      Voir les pièces, {pieces.length}
                    </Link>
                  </div>
                </div>
              </article>
            </li>
          );
        })}
      </ol>
    </div>
  );
}
