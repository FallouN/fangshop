import { notFound } from "next/navigation";
import type { Metadata } from "next";
import { INFO_PAGES, getInfoPage } from "@/content/pages";
import { REPERES } from "@/lib/tailles";
import styles from "./info.module.css";

type Params = Promise<{ slug: string }>;

export function generateStaticParams() {
  return INFO_PAGES.map((p) => ({ slug: p.slug }));
}

export async function generateMetadata({ params }: { params: Params }): Promise<Metadata> {
  const p = getInfoPage((await params).slug);
  return p ? { title: p.title, description: p.intro } : {};
}

const de = ([a, b]: [number, number]) => `${a} à ${b}`;

export default async function PageInfo({ params }: { params: Params }) {
  const p = getInfoPage((await params).slug);
  if (!p) notFound();
  return (
    <article className={styles.page}>
      <h1 className="titre">{p.title}</h1>
      <p className="chapeau">{p.intro}</p>
      {p.slug === "guide-tailles" ? (
        <table>
          <caption className="cache">Mesures du corps en centimètres pour chaque taille</caption>
          <thead><tr><th scope="col">Pièce</th><th scope="col">Poitrine</th><th scope="col">Taille</th><th scope="col">Hanches</th></tr></thead>
          <tbody>{REPERES.map((r) => <tr key={r.nom}><th scope="row">{r.nom}</th><td>{de(r.poitrine)}</td><td>{de(r.taille)}</td><td>{de(r.hanches)}</td></tr>)}</tbody>
        </table>
      ) : null}
      {p.body.split("\n\n").map((bloc) => {
        const [titre, ...lignes] = bloc.split("\n");
        return <section key={titre}><h2>{titre.replace(/^## /, "")}</h2>{lignes.map((l) => <p key={l}>{l}</p>)}</section>;
      })}
    </article>
  );
}
