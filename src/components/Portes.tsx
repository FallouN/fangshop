"use client";
import { useCallback, useEffect, useRef, useState } from "react";
import Image from "next/image";
import Link from "next/link";
import { encreSur, photo } from "@/lib/format";
import type { Chapitre } from "@/lib/types";
import { Ohaso } from "./Ohaso";
import { usePassage } from "./Passage";
import styles from "./Portes.module.css";

type Props = { chapitres: Chapitre[]; ferme: Record<string, string> };

/**
 * Les chapitres sont des portes. Chaque couverture tient tout l'écran ; en faisant défiler, elle s'ouvre en deux battants
 * sur le chapitre suivant. Sans JavaScript ou avec les animations réduites, les couvertures se suivent simplement.
 */
export function Portes({ chapitres, ferme }: Props) {
  const boite = useRef<HTMLDivElement>(null);
  const portes = useRef<(HTMLElement | null)[]>([]);
  const [anime, setAnime] = useState(false);
  const [actif, setActif] = useState(0);
  const entrer = usePassage();
  const n = chapitres.length;

  useEffect(() => {
    const mq = window.matchMedia("(prefers-reduced-motion: reduce)");
    const maj = () => setAnime(!mq.matches);
    maj();
    mq.addEventListener("change", maj);
    return () => mq.removeEventListener("change", maj);
  }, []);

  useEffect(() => {
    if (!anime) return;
    const el = boite.current;
    if (!el) return;
    let raf = 0;
    let p = -1;
    const cible = () => {
      const h = el.offsetHeight / n;
      return Math.max(0, Math.min(n - 1, (-el.getBoundingClientRect().top + tete()) / h));
    };
    const tete = () => parseFloat(getComputedStyle(document.documentElement).getPropertyValue("--tete")) * 16;
    const poser = (v: number) => {
      portes.current.forEach((porte, i) => {
        if (!porte) return;
        const t = Math.max(0, Math.min(1, v - i));       // 0 : fermée, 1 : ouverte
        const vient = Math.max(0, Math.min(1, v - i + 1)); // la suivante s'approche pendant que celle ci s'ouvre
        porte.style.visibility = t >= 1 && i < n - 1 ? "hidden" : v < i - 1 ? "hidden" : "visible";
        porte.style.setProperty("--t", t.toFixed(4));
        porte.style.setProperty("--vient", vient.toFixed(4));
      });
      setActif(Math.round(v));
    };
    const pas = () => {
      const c = cible();
      p = p < 0 ? c : p + (c - p) * 0.16;
      if (Math.abs(c - p) < 0.0008) p = c;
      poser(p);
      raf = p === c ? 0 : requestAnimationFrame(pas);
    };
    const lancer = () => { if (!raf) raf = requestAnimationFrame(pas); };
    poser(cible());
    window.addEventListener("scroll", lancer, { passive: true });
    window.addEventListener("resize", lancer);
    document.documentElement.dataset.portes = "";
    return () => {
      cancelAnimationFrame(raf);
      window.removeEventListener("scroll", lancer);
      window.removeEventListener("resize", lancer);
      delete document.documentElement.dataset.portes;
    };
  }, [anime, n]);

  const aller = useCallback((i: number) => {
    const el = boite.current;
    if (!el) return;
    const haut = el.getBoundingClientRect().top + window.scrollY - 64 + (el.offsetHeight / n) * i;
    window.scrollTo({ top: haut, behavior: "smooth" });
  }, [n]);

  function ouvrir(e: React.MouseEvent<HTMLElement>, c: Chapitre) {
    if (e.metaKey || e.ctrlKey || e.shiftKey || e.altKey || e.button) return;
    const img = e.currentTarget.closest("article")?.querySelector<HTMLImageElement>("img");
    if (!img?.currentSrc) return;
    e.preventDefault();
    entrer({ image: img.currentSrc, vers: `/chapitres/${c.slug}` });
  }

  return (
    <div ref={boite} className={styles.boite} data-anime={anime || undefined} style={{ "--n": n } as React.CSSProperties}>
      <div className={styles.scene}>
        {chapitres.map((c, i) => {
          const large = c.cover ?? c.coverPortrait;
          const haut = c.coverPortrait ?? c.cover;
          return (
            <article key={c.id} ref={(el) => { portes.current[i] = el; }} className={styles.porte} style={{ zIndex: n - i, "--couleur": c.couleur, "--encre": encreSur(c.couleur) } as React.CSSProperties}>
              <Link href={`/chapitres/${c.slug}`} className={styles.vue} onClick={(e) => ouvrir(e, c)} tabIndex={-1} aria-hidden="true" prefetch>
                {(["gauche", "droite"] as const).map((cote) => (
                  <span key={cote} className={`${styles.battant} ${styles[cote]}`}>
                    {large ? <Image src={photo(large)} alt="" fill sizes="100vw" priority={i === 0} loading={i === 0 ? undefined : i < 2 ? "eager" : "lazy"} className={styles.paysage} /> : null}
                    {haut ? <Image src={photo(haut)} alt="" fill sizes="(max-width: 860px) 100vw, 1px" priority={i === 0} loading={i === 0 ? undefined : "lazy"} className={styles.portrait} /> : null}
                  </span>
                ))}
              </Link>
              <div className={styles.cartel}>
                <Ohaso mot={c.name} className={styles.ohaso} pause={anime && actif !== i} />
                <h2>{c.name}</h2>
                {c.meaning ? <p className={styles.sens}>{c.meaning}</p> : null}
                {c.accroche ? <p className={styles.accroche}>{c.accroche}</p> : null}
                <Link href={`/chapitres/${c.slug}`} className={styles.entrer} onClick={(e) => ouvrir(e, c)}>{ferme[c.id] ?? "Entrer"}<span className="cache"> dans le chapitre {c.name}</span></Link>
              </div>
            </article>
          );
        })}
        <nav className={styles.index} aria-label="Aller à un chapitre">
          {chapitres.map((c, i) => (
            <button key={c.id} type="button" aria-current={actif === i ? "true" : undefined} onClick={() => aller(i)}>{c.name}</button>
          ))}
          <Link href="/boutique/catalogue">Toutes les pièces</Link>
        </nav>
      </div>
    </div>
  );
}
