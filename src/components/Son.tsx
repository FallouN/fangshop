"use client";
import { useEffect, useRef, useState } from "react";
import styles from "./Son.module.css";

/** Bande son, coupée par défaut. Un morceau par jour, à tour de rôle. Rien n'est téléchargé tant qu'on n'appuie pas. */
export function Son({ morceaux }: { morceaux: { nom: string; url: string }[] }) {
  const audio = useRef<HTMLAudioElement | null>(null);
  const [actif, setActif] = useState(false);
  useEffect(() => () => audio.current?.pause(), []);

  async function basculer() {
    const duJour = morceaux[Math.floor(Date.now() / 86_400_000) % morceaux.length];
    const el = (audio.current ??= Object.assign(new Audio(duJour.url), { loop: true, volume: 0.5 }));
    if (actif) { el.pause(); setActif(false); return; }
    try { await el.play(); setActif(true); } catch { setActif(false); }
  }
  if (!morceaux.length) return null;
  return <button type="button" className={styles.son} onClick={basculer} aria-pressed={actif}>{actif ? "Couper le son" : "Mettre le son"}</button>;
}
