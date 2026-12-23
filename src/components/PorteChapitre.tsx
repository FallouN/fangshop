"use client";
import Image from "next/image";
import Link from "next/link";
import { encreSur, photo } from "@/lib/format";
import type { Chapitre } from "@/lib/types";
import { usePassage } from "./Passage";
import styles from "./PorteChapitre.module.css";

/** Une couverture de chapitre dans une page : on touche, les battants s'ouvrent sur sa collection. */
export function PorteChapitre({ chapitre: c, titreId, invite = "Entrer" }: { chapitre: Chapitre; titreId?: string; invite?: string }) {
  const entrer = usePassage();
  function ouvrir(e: React.MouseEvent<HTMLAnchorElement>) {
    if (e.metaKey || e.ctrlKey || e.shiftKey || e.altKey || e.button) return;
    const img = [...e.currentTarget.querySelectorAll("img")].find((x) => x.offsetParent !== null);
    if (!img?.currentSrc) return;
    e.preventDefault();
    entrer({ image: img.currentSrc, vers: `/chapitres/${c.slug}` });
  }
  const large = c.cover ?? c.coverPortrait;
  const haut = c.coverPortrait ?? c.cover;
  return (
    <Link href={`/chapitres/${c.slug}`} className={styles.porte} onClick={ouvrir} style={{ "--couleur": c.couleur, "--encre": encreSur(c.couleur) } as React.CSSProperties}>
      {large ? <Image src={photo(large)} alt="" fill sizes="100vw" className={styles.paysage} /> : null}
      {haut ? <Image src={photo(haut)} alt="" fill sizes="(max-width: 860px) 100vw, 1px" className={styles.portrait} /> : null}
      <span className={styles.cartel}>
        <span className={styles.nom} id={titreId} role="heading" aria-level={2}>{c.name}</span>
        {c.accroche ? <span className={styles.accroche}>{c.accroche}</span> : null}
        <span className={styles.entrer}>{invite}</span>
      </span>
    </Link>
  );
}
