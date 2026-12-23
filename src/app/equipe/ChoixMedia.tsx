"use client";
import { useRef, useState } from "react";
import { useAtelier } from "./atelier";
import { envoyerMedia, type Sorte } from "./media";
import styles from "./equipe.module.css";

const ACCEPTE: Record<Sorte, string> = { video: "video/mp4,video/webm", audio: "audio/*", modele: ".glb" };

export function ChoixMedia({ sorte, label, onChange }: { sorte: Sorte; label: string; onChange: (url: string, nom: string) => void }) {
  const { db, dire } = useAtelier();
  const ref = useRef<HTMLInputElement>(null);
  const [envoi, setEnvoi] = useState(false);
  async function choisir(f: File) {
    setEnvoi(true);
    try { onChange(await envoyerMedia(db, sorte, f), f.name.replace(/\.[^.]+$/, "").slice(0, 60)); } catch (e) { dire(e instanceof Error ? e.message : "L'envoi n'a pas marché."); }
    setEnvoi(false);
  }
  return (
    <span className={styles.media}>
      <button type="button" className="bouton bouton--sombre" disabled={envoi} onClick={() => ref.current?.click()}>{envoi ? "Envoi en cours" : label}</button>
      <input ref={ref} type="file" accept={ACCEPTE[sorte]} className="cache" tabIndex={-1} aria-hidden="true" onChange={(e) => { const f = e.target.files?.[0]; if (f) void choisir(f); e.target.value = ""; }} />
    </span>
  );
}
