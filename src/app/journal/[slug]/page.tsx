import type { Metadata } from "next";
import Image from "next/image";
import Link from "next/link";
import { notFound } from "next/navigation";
import { getCatalogue } from "@/lib/catalogue";
import { photo } from "@/lib/format";
import { apercu, SITE } from "@/lib/site";
import { Corps } from "@/components/Corps";
import info from "../../pages/[slug]/info.module.css";
import styles from "../journal.module.css";

type Params = Promise<{ slug: string }>;
const lire = async (params: Params) => {
  const { slug } = await params;
  return (await getCatalogue()).pages.find((p) => p.slug === slug && p.genre === "journal");
};

export async function generateStaticParams() {
  return (await getCatalogue()).pages.filter((p) => p.genre === "journal").map((p) => ({ slug: p.slug }));
}
export async function generateMetadata({ params }: { params: Params }): Promise<Metadata> {
  const a = await lire(params);
  return a ? { title: a.titre, description: a.intro || undefined, openGraph: { type: "article", publishedTime: a.date, images: a.image ? [apercu(a.image)] : undefined } } : {};
}

export default async function Article({ params }: { params: Params }) {
  const a = await lire(params);
  if (!a) notFound();
  const donnees = { "@context": "https://schema.org", "@type": "Article", headline: a.titre, description: a.intro || undefined, datePublished: a.date, image: a.image ? [new URL(photo(a.image), SITE).href] : undefined, publisher: { "@type": "Organization", name: "FANG" } };
  return (
    <article className={info.page}>
      <script type="application/ld+json" dangerouslySetInnerHTML={{ __html: JSON.stringify(donnees).replace(/</g, "\\u003c") }} />
      <h1 className="titre">{a.titre}</h1>
      <p className="chapeau">{[a.intro, new Date(a.date).toLocaleDateString("fr-FR", { day: "numeric", month: "long", year: "numeric", timeZone: "Africa/Dakar" })].filter(Boolean).join(" ")}</p>
      {a.image ? <div className={styles.une}><Image src={photo(a.image)} alt="" fill sizes="(max-width: 860px) 100vw, 46rem" priority /></div> : null}
      <Corps texte={a.corps} />
      <p className="rangee"><Link href="/journal" className="bouton bouton--sombre">Tout le journal</Link></p>
    </article>
  );
}
