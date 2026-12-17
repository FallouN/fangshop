"use client";
import { useEffect, useState } from "react";
import Image from "next/image";
import styles from "./Loader.module.css";

const KEY = "fang.entree.vue";

/** Entrée de la première visite : logo, Nell Fang, barre qui se remplit. Moins de deux secondes, on peut passer. */
export function Loader() {
  const [show, setShow] = useState(false);
  const [leaving, setLeaving] = useState(false);
  const [pct, setPct] = useState(0);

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

    const start = performance.now();
    let raf = 0;
    const tick = (now: number) => {
      const k = Math.min(1, (now - start) / 1400);
      setPct(Math.round((1 - Math.pow(1 - k, 3)) * 100));
      if (k < 1) raf = requestAnimationFrame(tick);
    };
    raf = requestAnimationFrame(tick);
    const t1 = window.setTimeout(() => setLeaving(true), 1600);
    const t2 = window.setTimeout(() => setShow(false), 2300);
    return () => {
      cancelAnimationFrame(raf);
      window.clearTimeout(t1);
      window.clearTimeout(t2);
    };
  }, []);

  if (!show) return null;
  return (
    <div className={`${styles.loader}${leaving ? ` ${styles.leave}` : ""}`} role="status" aria-live="polite">
      <div className={styles.inner}>
        <p className={styles.top}>Maison sénégalaise</p>
        <div className={styles.brand}>
          <Image src="/logo/fang-logo-1.png" alt="" width={40} height={40} priority />
          <p className={styles.title}>FANG</p>
        </div>
        <p className={styles.season}>Nell Fang</p>
        <p className={styles.sub}>Entrée à Kalta yaal ndap</p>
        <div className={styles.bar} aria-hidden="true"><span style={{ transform: `scaleX(${pct / 100})` }} /></div>
        <p className={styles.pct}>{String(pct).padStart(3, "0")}</p>
      </div>
      <button type="button" className={styles.skip} onClick={() => setShow(false)}>Passer</button>
    </div>
  );
}
