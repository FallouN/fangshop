import Image from "next/image";
import Link from "next/link";
import { archetypesSortis, getCatalogue } from "@/lib/catalogue";
import { encreSur, photo } from "@/lib/format";
import { estOuvert } from "@/lib/types";
import { Entree } from "@/components/Entree";
import { Film } from "@/components/Film";
import { Ohaso } from "@/components/Ohaso";
import { PieceCarte } from "@/components/PieceCarte";
import { PorteChapitre } from "@/components/PorteChapitre";
import { Son } from "@/components/Son";
import styles from "./accueil.module.css";

export default async function Accueil() {
  const { chapters, products, archetypes, medias, t } = await getCatalogue();
  const enCours = chapters.find((c) => c.isCurrent) ?? chapters.at(-1);
  // Une pièce par archétype, pour montrer des tenues différentes
  const duChapitre = products.filter((p) => p.chapterId === enCours?.id);
  const pieces = duChapitre.filter((p, i) => duChapitre.findIndex((x) => x.archetypeSlug === p.archetypeSlug) === i).slice(0, 4);
  const debout = archetypesSortis(archetypes).filter((a) => a.coverPath);
  const atelier = medias.atelier ?? chapters[0]?.gallery[1];
  const bientot = chapters.find((c) => !estOuvert(c) && c.id !== enCours?.id);

  return (
    <>
      <Entree />
      <section className={styles.film}>
        <Film className={styles.video} large={photo(medias.film)} leger={photo(medias.filmLeger)} affiche={photo(medias.affiche)} />
        <div className={styles.cartel}>
          <Ohaso mot={t("accueil.signe")} className={styles.signe} />
          <h1>{t("accueil.titre")}</h1>
          <p>{t("accueil.phrase")}</p>
          <div className={styles.suite}>
            <Link href="/boutique" className="bouton bouton--nuit">{t("accueil.bouton")}</Link>
            <Son morceaux={medias.sons.map((s) => ({ nom: s.nom, url: photo(s.url) }))} />
          </div>
        </div>
      </section>

      <section className={styles.lignee} aria-labelledby="lignee">
        <div className={styles.dire}>
          <h2 id="lignee">{t("lignee.titre")}</h2>
          <p>{t("lignee.phrase")}</p>
          <Link href="/trouve-ton-archetype" className="bouton bouton--nuit">{t("lignee.bouton")}</Link>
        </div>
        <ul className={styles.debout}>
          {debout.map((a) => (
            <li key={a.slug}>
              <Link href={`/archetypes/${a.slug}`}>
                <Image src={photo(a.coverPath!)} alt="" width={360} height={1060} sizes="(max-width: 860px) 38vw, 11vw" />
                <span>{a.name}</span>
              </Link>
            </li>
          ))}
        </ul>
      </section>

      {enCours ? (
        <section className={styles.encours} style={{ background: enCours.couleur, color: encreSur(enCours.couleur) }} aria-labelledby="encours">
          <PorteChapitre chapitre={enCours} titreId="encours" />
          {pieces.length ? (
            <div className={styles.pieces}>{pieces.map((p) => <PieceCarte key={p.slug} piece={p} />)}</div>
          ) : null}
        </section>
      ) : null}

      {bientot ? <PorteChapitre chapitre={bientot} invite={bientot.precommande ? "Précommander" : `Ouvre le ${new Date(bientot.opensAt!).toLocaleDateString("fr-FR", { day: "numeric", month: "long", timeZone: "Africa/Dakar" })}`} /> : null}

      <section className={styles.main}>
        {atelier ? <div className={styles.mainPhoto}><Image src={photo(atelier)} alt="" fill sizes="(max-width: 860px) 100vw, 50vw" /></div> : null}
        <div className={styles.mainTexte}>
          <h2>{t("atelier.titre")}</h2>
          <p>{t("atelier.phrase")}</p>
          <div className="rangee">
            <Link href="/boutique/catalogue" className="bouton">{t("atelier.bouton")}</Link>
            <Link href="/jeu" className="bouton bouton--sombre">{t("atelier.jeu")}</Link>
          </div>
        </div>
      </section>
    </>
  );
}
