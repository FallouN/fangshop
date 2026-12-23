"use client";
import { useEffect, useState } from "react";
import { Ohaso } from "./Ohaso";
import { Logo } from "./Logo";
import styles from "./Entree.module.css";

const CLE = "fang.entree.vue";

/**
 * L'entrée, à la première visite seulement : FANG se trace en Ohaso, le sceau se pose, les deux battants s'ouvrent sur la vidéo.
 * Deux secondes, qu'on peut passer. Jamais sur un lien direct vers une pièce.
 */
export function Entree() {
  const [etat, setEtat] = useState<"non" | "trace" | "ouvre">("non");

  useEffect(() => {
    let vue = true;
    try {
      vue = window.localStorage.getItem(CLE) === "1";
      window.localStorage.setItem(CLE, "1");
    } catch { /* stockage refusé : on entre directement */ }
    if (vue || window.matchMedia("(prefers-reduced-motion: reduce)").matches) return;
    setEtat("trace");
    const a = window.setTimeout(() => setEtat("ouvre"), 1750);
    const b = window.setTimeout(() => setEtat("non"), 2700);
    return () => { window.clearTimeout(a); window.clearTimeout(b); };
  }, []);

  if (etat === "non") return null;
  return (
    <div className={styles.entree} data-ouvre={etat === "ouvre" || undefined}>
      <span className={styles.gauche} /><span className={styles.droite} />
      <div className={styles.centre} aria-hidden="true">
        <Ohaso mot="fang" className={styles.mot} />
        <Logo className={styles.sceau} />
      </div>
      <button type="button" onClick={() => setEtat("non")}>Passer</button>
    </div>
  );
}
