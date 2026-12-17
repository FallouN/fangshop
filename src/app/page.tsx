import Link from "next/link";
import Image from "next/image";
import { getCatalogue, ARCHETYPE_ORDER } from "@/lib/catalogue";
import { Loader } from "@/components/Loader";
import { HeroVideo } from "@/components/HeroVideo";
import { MusicToggle } from "@/components/MusicToggle";
import styles from "./accueil.module.css";

export default async function Accueil() {
  const { chapters, products, archetypes } = await getCatalogue();
  const withPieces = chapters.filter((c) => products.some((p) => p.chapterId === c.id));
  const names = ARCHETYPE_ORDER.map((s) => archetypes.find((a) => a.slug === s))
    .filter((a) => a?.released)
    .map((a) => a!.name);

  return (
    <>
      <Loader />
      <section className={styles.hero} aria-label="Accueil">
        <HeroVideo className={styles.video} />
        <div className={styles.veil} aria-hidden="true" />
        <div className={styles.top}>
          <p>Maison de luxe sénégalaise, saison 0, Nell Fang</p>
          <p className={`ohaso ${styles.sign}`} aria-hidden="true">nell fang</p>
        </div>
        <div className={styles.content}>
          <p className={styles.season}>Nell Fang</p>
          <h1 className={styles.title}>
            <span>À chaque chapitre,</span>
            <span>quelqu&apos;un sort de sa case.</span>
          </h1>
          <p className={styles.lede}>
            FANG est une maison de luxe créatif de Dakar. Elle raconte un monde imaginaire, Kalta yaal ndap, sur dix saisons.
            Chaque collection est un chapitre de cette histoire.
          </p>
          <div className={styles.actions}>
            <Link href="/boutique" className="cta cta--plein">Entrer dans la collection</Link>
            <Link href="/archetypes" className="cta">Nos archétypes</Link>
          </div>
          <p className={styles.meta}>Chapitres, archétypes, pièces produites à Dakar</p>
        </div>
        <div className={styles.scroll} aria-hidden="true"><span /><em>Défiler</em></div>
      </section>

      <div className={styles.marquee} aria-hidden="true">
        <div className={styles.track}>
          {[0, 1].map((g) => (
            <span key={g} className={styles.group}>
              {names.map((n) => <span key={n}>{n}<i>·</i></span>)}
            </span>
          ))}
        </div>
      </div>

      <section className={styles.chapters} aria-labelledby="chapitres-titre">
        <p className={styles.eyebrow}>Saison 0, Nell Fang</p>
        <h2 id="chapitres-titre" className={styles.h2}>Dix chapitres,<br />une même histoire.</h2>
        <p className={styles.intro}>
          Au début, chaque archétype est seul dans sa case et ne sait pas encore qui il est. Chapitre après chapitre,
          ils se trouvent, se montrent, puis se retrouvent à la même table.
        </p>
        <div className={styles.rail}>
          {withPieces.map((c) => {
            const cover = products.find((p) => p.chapterId === c.id)?.images[0];
            return (
              <Link key={c.id} href={`/chapitres/${c.slug}`} className={styles.chap}>
                {cover ? <Image src={`/${cover}`} alt="" fill sizes="(max-width: 720px) 70vw, 22vw" /> : null}
                <span className={styles.chapText}><em>{String(c.position).padStart(2, "0")}</em>{c.name}</span>
              </Link>
            );
          })}
        </div>
      </section>

      <section className={styles.manifest} aria-labelledby="manifeste-titre">
        <p className={styles.eyebrowDark}>Manifeste</p>
        <h2 id="manifeste-titre" className={styles.manifestTitle}>
          Devant une collection, on cherche celui qui nous ressemble, puis on le porte.
        </h2>
        <p className={styles.manifestBody}>
          Chaque archétype vient de vraies personnes et de ce qu&apos;elles ont vécu. Chaque pièce est faite à la main,
          dans des tissus locaux ou chinés sur les marchés de Dakar.
        </p>
        <div className={styles.actionsCenter}>
          <Link href="/boutique" className="cta cta--plein">Commander la collection</Link>
          <Link href="/trouve-ton-archetype" className="cta cta--sombre">Trouver mon archétype</Link>
        </div>
      </section>

      <section className={styles.finale}>
        <p className={styles.finaleTitle}>Nell Fang</p>
        <p className={styles.finaleSub}>Saison 0</p>
        <div className={styles.actionsCenter}>
          <Link href="/boutique/catalogue" className="cta cta--plein">Commander une pièce</Link>
          <Link href="/contact" className="cta">Écrire à l&apos;atelier</Link>
        </div>
      </section>
      <MusicToggle />
    </>
  );
}
