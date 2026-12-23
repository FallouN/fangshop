"use client";
import { useEffect, useRef, useState } from "react";
import styles from "./Son.module.css";

/** Bande son, coupée par défaut. Rien n'est téléchargé tant qu'on n'appuie pas. */
export function Son() {
  const audio = useRef<HTMLAudioElement | null>(null);
  const [actif, setActif] = useState(false);
  useEffect(() => () => audio.current?.pause(), []);

  async function basculer() {
    const el = (audio.current ??= Object.assign(new Audio("/audio/santtana.mp3"), { loop: true, volume: 0.5 }));
    if (actif) { el.pause(); setActif(false); return; }
    try { await el.play(); setActif(true); } catch { setActif(false); }
  }
  return <button type="button" className={styles.son} onClick={basculer} aria-pressed={actif}>{actif ? "Couper le son" : "Mettre le son"}</button>;
}
