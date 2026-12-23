import type { Metadata } from "next";
import Link from "next/link";
import { notFound } from "next/navigation";
import { getCatalogue } from "@/lib/catalogue";
import { prix } from "@/lib/format";
import { enOhaso } from "@/lib/ohaso";
import styles from "./soutien.module.css";

export async function generateMetadata(): Promise<Metadata> {
  const { t } = await getCatalogue();
  return { title: t("soutien.titre"), description: t("soutien.phrase") };
}

/** N'existe que si l'équipe a ouvert la vente des cartes (Réglages). */
export default async function PageSoutien() {
  const { soutien, reglages, pages, t } = await getCatalogue();
  if (!soutien) notFound();
  const but = reglages.soutien_but ?? 0;
  const part = but > 0 ? Math.min(100, Math.round((soutien.total / but) * 100)) : 0;
  return (
    <div className="page">
      <h1 className="titre">{t("soutien.titre")}</h1>
      <p className="chapeau">{t("soutien.phrase")}</p>
      {but > 0 ? (
        <div className={styles.jauge}>
          <p><b>{prix(soutien.total)}</b> sur {prix(but)}</p>
          <div role="progressbar" aria-valuemin={0} aria-valuemax={100} aria-valuenow={part} aria-label="Avancée du soutien"><span style={{ transform: `scaleX(${part / 100})` }} /></div>
        </div>
      ) : null}
      <div className={styles.cartes}>
        {([["soutien.2000", 2000, ""], ["soutien.5000", 5000, ""], ["soutien.10000", 10000, " et plus"]] as const).map(([cle, montant, suite]) => (
          <section key={cle}><h2>{prix(montant)}{suite}</h2><ul>{t(cle).split("\n").filter(Boolean).map((l) => <li key={l}>{l}</li>)}</ul></section>
        ))}
      </div>
      <div className="rangee">
        <Link href="/compte" className="bouton">Prendre ma carte</Link>
        {pages.some((p) => p.slug === "conditions-cartes") ? <Link href="/pages/conditions-cartes" className="bouton bouton--sombre">Lire les conditions</Link> : null}
      </div>
      {soutien.mur.length ? (
        <section className={styles.mur}><h2>Le mur des soutiens</h2><p>{soutien.mur.map((m, i) => <span key={i}><i className="ohaso" aria-hidden="true">{enOhaso(m)}</i><small>{m}</small></span>)}</p></section>
      ) : null}
    </div>
  );
}
