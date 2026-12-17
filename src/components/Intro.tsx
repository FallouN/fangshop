"use client";
import { useEffect, useState } from "react";
import Image from "next/image";
import { OhasoSvg, type OhasoEntry } from "./OhasoSvg";
import styles from "./Intro.module.css";

const KEY = "fang.entree.vue";

/** Première visite seulement : « fang » s'écrit en Ohaso, puis le logo. Deux secondes, on peut passer. */
export function Intro({ ohaso }: { ohaso: OhasoEntry | null }) {
  const [show, setShow] = useState(false);
  const [leaving, setLeaving] = useState(false);

  useEffect(() => {
    let seen = true;
    try {
      seen = window.localStorage.getItem(KEY) === "1";
      window.localStorage.setItem(KEY, "1");
    } catch {
      seen = true;
    }
    if (seen || window.matchMedia("(prefers-reduced-motion: reduce)").matches) return;
    setShow(true);
    const t1 = window.setTimeout(() => setLeaving(true), 2000);
    const t2 = window.setTimeout(() => setShow(false), 2500);
    return () => {
      window.clearTimeout(t1);
      window.clearTimeout(t2);
    };
  }, []);

  if (!show) return null;
  return (
    <div className={`${styles.intro}${leaving ? ` ${styles.leave}` : ""}`} role="presentation">
      <div className={styles.mark}>
        {ohaso ? <OhasoSvg entry={ohaso} className={styles.ohaso} /> : null}
        <Image src="/logo/fang-logo-1.png" alt="" width={64} height={64} className={styles.logo} priority />
      </div>
      <button type="button" className={styles.skip} onClick={() => setShow(false)}>Passer</button>
    </div>
  );
}
