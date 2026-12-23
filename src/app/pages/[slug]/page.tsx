import { notFound } from "next/navigation";
import type { Metadata } from "next";
import { getCatalogue } from "@/lib/catalogue";
import { REPERES } from "@/lib/tailles";
import { Corps } from "@/components/Corps";
import styles from "./info.module.css";

type Params = Promise<{ slug: string }>;
const lire = async (params: Params) => {
  const { slug } = await params;
  return (await getCatalogue()).pages.find((p) => p.slug === slug && p.genre === "page");
};

export async function generateStaticParams() {
  return (await getCatalogue()).pages.filter((p) => p.genre === "page").map((p) => ({ slug: p.slug }));
}
export async function generateMetadata({ params }: { params: Params }): Promise<Metadata> {
  const p = await lire(params);
  return p ? { title: p.titre, description: p.intro || undefined } : {};
}

const de = ([a, b]: [number, number]) => `${a} à ${b}`;

export default async function PageInfo({ params }: { params: Params }) {
  const p = await lire(params);
  if (!p) notFound();
  return (
    <article className={styles.page}>
      <h1 className="titre">{p.titre}</h1>
      {p.intro ? <p className="chapeau">{p.intro}</p> : null}
      {p.slug === "guide-tailles" ? (
        <table>
          <caption className="cache">Mesures du corps en centimètres pour chaque taille</caption>
          <thead><tr><th scope="col">Pièce</th><th scope="col">Poitrine</th><th scope="col">Taille</th><th scope="col">Hanches</th></tr></thead>
          <tbody>{REPERES.map((r) => <tr key={r.nom}><th scope="row">{r.nom}</th><td>{de(r.poitrine)}</td><td>{de(r.taille)}</td><td>{de(r.hanches)}</td></tr>)}</tbody>
        </table>
      ) : null}
      <Corps texte={p.corps} />
    </article>
  );
}
