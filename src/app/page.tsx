import Image from "next/image";
import Link from "next/link";
import { archetypesSortis, getCatalogue } from "@/lib/catalogue";
import { encreSur, photo } from "@/lib/format";
import { Entree } from "@/components/Entree";
import { Film } from "@/components/Film";
import { Ohaso } from "@/components/Ohaso";
import { PieceCarte } from "@/components/PieceCarte";
import { PorteChapitre } from "@/components/PorteChapitre";
import { Son } from "@/components/Son";
import styles from "./accueil.module.css";

export default async function Accueil() {
  const { chapters, products, archetypes } = await getCatalogue();
  const enCours = chapters.find((c) => c.isCurrent) ?? chapters.at(-1);
  // Une pièce par archétype, pour montrer des tenues différentes
  const duChapitre = products.filter((p) => p.chapterId === enCours?.id);
  const pieces = duChapitre.filter((p, i) => duChapitre.findIndex((x) => x.archetypeSlug === p.archetypeSlug) === i).slice(0, 4);
  const debout = archetypesSortis(archetypes).filter((a) => a.coverPath);
  const debut = chapters[0];

  return (
    <>
      <Entree />
      <section className={styles.film}>
        <Film className={styles.video} />
        <div className={styles.cartel}>
          <Ohaso mot="nell fang" className={styles.signe} />
          <h1>À chaque chapitre, quelqu&apos;un sort de sa case.</h1>
          <p>FANG est une maison de luxe créatif, à Dakar. Chaque collection est un chapitre de la même histoire.</p>
          <div className={styles.suite}>
            <Link href="/boutique" className="bouton bouton--nuit">Voir les chapitres</Link>
            <Son />
          </div>
        </div>
      </section>

      <section className={styles.lignee} aria-labelledby="lignee">
        <div className={styles.dire}>
          <h2 id="lignee">Ils viennent tous de vraies vies.</h2>
          <p>Cherche celui ou celle qui te ressemble. Ses pièces sont juste derrière.</p>
          <Link href="/trouve-ton-archetype" className="bouton bouton--nuit">Trouver mon archétype</Link>
        </div>
        <ul className={styles.debout}>
          {debout.map((a) => (
            <li key={a.slug}>
              <Link href={`/archetypes?perso=${a.slug}`}>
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

      <section className={styles.main}>
        {debut?.gallery[1] ? <div className={styles.mainPhoto}><Image src={photo(debut.gallery[1])} alt="" fill sizes="(max-width: 860px) 100vw, 50vw" /></div> : null}
        <div className={styles.mainTexte}>
          <h2>Fait à la main, à Dakar.</h2>
          <p>Les tissus sont d&apos;ici, ou chinés sur les marchés de la ville. Une pièce prend entre deux et six semaines, et l&apos;atelier peut la couper à tes mesures.</p>
          <div className="rangee">
            <Link href="/boutique/catalogue" className="bouton">Voir toutes les pièces</Link>
            <Link href="/jeu" className="bouton bouton--sombre">Jouer à Sors de ta case</Link>
          </div>
        </div>
      </section>
    </>
  );
}
