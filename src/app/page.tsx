import Link from "next/link";
import Image from "next/image";
import { getCatalogue } from "@/lib/catalogue";
import { Intro } from "@/components/Intro";
import { getOhaso } from "@/components/OhasoTrace";
import styles from "./accueil.module.css";

export default async function Accueil() {
  const { chapters, products } = await getCatalogue();
  const withPieces = chapters.filter((c) => products.some((p) => p.chapterId === c.id));
  return (
    <>
      <Intro ohaso={getOhaso("fang")} />
      <section className={styles.hero}>
        <p className={styles.kicker}>Saison 0, Nell Fang</p>
        <h1 className={styles.title}>À chaque chapitre,<br />quelqu&apos;un sort de sa case.</h1>
        <p className={styles.lede}>FANG est une maison de luxe créatif de Dakar. Elle raconte un monde imaginaire, Kalta yaal ndap, sur dix saisons. Chaque collection est un chapitre de cette histoire.</p>
        <div className={styles.cta}>
          <Link href="/trouve-ton-archetype" className="btn btn--plein">Trouver mon archétype</Link>
          <Link href="/boutique" className="btn">La boutique</Link>
        </div>
      </section>
      <section className={styles.rail} aria-label="Les chapitres">
        {withPieces.map((c) => {
          const cover = products.find((p) => p.chapterId === c.id)?.images[0];
          return (
            <Link key={c.id} href={`/chapitres/${c.slug}`} className={styles.chap}>
              {cover ? <Image src={`/${cover}`} alt="" fill sizes="(max-width: 720px) 70vw, 22vw" /> : null}
              <span className={styles.chapText}><em>Chapitre {c.position}</em>{c.name}</span>
            </Link>
          );
        })}
      </section>
    </>
  );
}
