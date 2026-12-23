import Image from "next/image";
import Link from "next/link";
import { notFound } from "next/navigation";
import type { Metadata } from "next";
import { getCatalogue } from "@/lib/catalogue";
import { encreSur, photo } from "@/lib/format";
import { apercu } from "@/lib/site";
import { estOuvert } from "@/lib/types";
import { Ohaso } from "@/components/Ohaso";
import { PieceCarte } from "@/components/PieceCarte";
import { PorteChapitre } from "@/components/PorteChapitre";
import { Bientot } from "./Bientot";
import styles from "./chapitre.module.css";

type Params = Promise<{ slug: string }>;

export async function generateStaticParams() {
  return (await getCatalogue()).chapters.map((c) => ({ slug: c.slug }));
}

export async function generateMetadata({ params }: { params: Params }): Promise<Metadata> {
  const { slug } = await params;
  const c = (await getCatalogue()).chapters.find((x) => x.slug === slug);
  if (!c) return {};
  return { title: `${c.name}, chapitre ${c.position}`, description: c.accroche ?? c.story ?? undefined, openGraph: c.cover ? { images: [apercu(c.cover)] } : undefined };
}

export default async function PageChapitre({ params }: { params: Params }) {
  const { slug } = await params;
  const { chapters, products, archetypeDe } = await getCatalogue();
  const i = chapters.findIndex((x) => x.slug === slug);
  if (i < 0) notFound();
  const c = chapters[i];
  const pieces = products.filter((p) => p.chapterId === c.id);
  const suivant = chapters[(i + 1) % chapters.length];
  const ouvert = estOuvert(c);
  const [grande, ...autres] = c.gallery;
  const couleurs = { "--couleur": c.couleur, "--encre": encreSur(c.couleur) } as React.CSSProperties;
  const premieres = pieces.slice(0, 4);
  const ensuite = pieces.slice(4);

  return (
    <div className={styles.chapitre} style={couleurs}>
      <header className={styles.haut}>
        <div>
          <h1>{c.name}</h1>
          {c.meaning ? <p className={styles.sens}>{c.meaning}</p> : null}
        </div>
        <Ohaso mot={c.name} className={styles.ohaso} />
        {c.accroche ? <p className={styles.accroche}>{c.accroche}</p> : null}
      </header>

      {ouvert ? null : c.precommande && pieces.length ? <p className={styles.vide}>Précommande ouverte. Les pièces partent après le {new Date(c.opensAt!).toLocaleDateString("fr-FR", { day: "numeric", month: "long", timeZone: "Africa/Dakar" })}.</p> : <Bientot date={c.opensAt!} chapitre={c.id} />}
      {premieres.length ? (
        <div className={styles.grille}>
          {premieres.map((p, k) => <PieceCarte key={p.slug} piece={p} sousTitre={archetypeDe(p)?.name} priorite={k < 2} />)}
        </div>
      ) : ouvert ? <p className={styles.vide}>Les pièces de ce chapitre arrivent. <Link href="/boutique/catalogue">Voir les autres pièces</Link></p> : null}

      {c.story || grande ? (
        <section className={styles.histoire}>
          {grande ? <div className={styles.grande}><Image src={photo(grande)} alt="" fill sizes="(max-width: 860px) 100vw, 60vw" /></div> : null}
          {c.story ? <p className={styles.recit}>{c.story}</p> : null}
        </section>
      ) : null}

      {ensuite.length ? (
        <div className={styles.grille}>
          {ensuite.map((p) => <PieceCarte key={p.slug} piece={p} sousTitre={archetypeDe(p)?.name} />)}
        </div>
      ) : null}

      {autres.length ? (
        <div className={styles.planche} data-n={Math.min(autres.length, 4)}>
          {autres.slice(0, 4).map((g) => <div key={g}><Image src={photo(g)} alt="" fill sizes="(max-width: 860px) 50vw, 40vw" /></div>)}
        </div>
      ) : null}

      {suivant && suivant.id !== c.id ? <PorteChapitre chapitre={suivant} invite={i === chapters.length - 1 ? "Revenir au premier chapitre" : "Chapitre suivant"} /> : null}
    </div>
  );
}
