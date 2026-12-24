"use client";
import { useEffect, useMemo } from "react";
import styles from "./Cabine.module.css";

/** Choisir ou prendre une photo, avec son aperçu. Elle reste dans le navigateur tant que la personne n'envoie pas. */
export function ChoixPhoto({ nom, aide, fichier, choisir, bloque, children }: { nom: string; aide?: string; fichier: File | null; choisir: (f: File) => void; bloque: boolean; children?: React.ReactNode }) {
  const vue = useMemo(() => (fichier ? URL.createObjectURL(fichier) : null), [fichier]);
  useEffect(() => () => { if (vue) URL.revokeObjectURL(vue); }, [vue]);
  return (
    <label className={styles.choix}>
      {/* eslint-disable-next-line @next/next/no-img-element -- aperçu local */}
      {vue ? <img src={vue} alt="" /> : <span className={styles.vide} aria-hidden="true">{children}</span>}
      <span><b>{nom}</b>{aide ? <small>{aide}</small> : null}<i>{fichier ? "Changer" : "Choisir ou prendre une photo"}</i></span>
      <input type="file" accept="image/*" disabled={bloque} aria-label={`${nom}${fichier ? `, choisie : ${fichier.name}` : ""}`} onChange={(e) => { const f = e.target.files?.[0]; if (f) choisir(f); e.target.value = ""; }} />
    </label>
  );
}
