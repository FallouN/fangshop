"use client";
import { useRef, useState } from "react";
import Image from "next/image";
import { photo } from "@/lib/format";
import { useAtelier } from "./atelier";
import { envoyerPhotos } from "./photo";
import styles from "./equipe.module.css";

type Props = {
  titre: string; aide?: string; dossier: string; valeur: string[];
  /** Enregistre la nouvelle liste. Rien d'autre à valider : la photo est changée. */
  onChange: (liste: string[], message: string) => void;
  max?: number; format?: "portrait" | "paysage"; vide?: boolean;
};

/** Un album : on ajoute, on remplace, on déplace, on retire. Marche au doigt comme à la souris, et accepte des fichiers glissés dessus. */
export function Album({ titre, aide, dossier, valeur, onChange, max = 12, format = "portrait", vide = true }: Props) {
  const { db, dire } = useAtelier();
  const [envoi, setEnvoi] = useState<string | null>(null);
  const [survol, setSurvol] = useState(false);
  const [prise, setPrise] = useState<number | null>(null);
  const entree = useRef<HTMLInputElement>(null);
  const cible = useRef<number | null>(null);

  async function ajouter(liste: FileList | File[], remplace: number | null) {
    const fichiers = [...liste].filter((f) => f.type.startsWith("image/") || /\.hei[cf]$/i.test(f.name)).slice(0, remplace === null ? max - valeur.length : 1);
    if (!fichiers.length) { dire(valeur.length >= max ? `Pas plus de ${max} photos ici.` : "Choisis une image."); return; }
    setEnvoi(`0 sur ${fichiers.length}`);
    try {
      const nouvelles = await envoyerPhotos(db, dossier, fichiers, (n) => setEnvoi(`${n} sur ${fichiers.length}`));
      onChange(remplace === null ? [...valeur, ...nouvelles] : valeur.map((v, i) => (i === remplace ? nouvelles[0] : v)), remplace === null ? (nouvelles.length > 1 ? `${nouvelles.length} photos ajoutées.` : "Photo ajoutée.") : "Photo changée.");
    } catch (e) {
      dire(e instanceof Error ? e.message : "L'envoi n'a pas marché.");
    }
    setEnvoi(null);
  }
  function choisir(remplace: number | null) {
    cible.current = remplace;
    if (!entree.current) return;
    entree.current.multiple = remplace === null && max - valeur.length > 1;
    entree.current.click();
  }
  function deplacer(de: number, vers: number) {
    if (vers < 0 || vers >= valeur.length || de === vers) return;
    const l = [...valeur];
    l.splice(vers, 0, l.splice(de, 1)[0]);
    onChange(l, vers === 0 ? "Elle est maintenant la première photo." : "Ordre changé.");
  }

  return (
    <section className={styles.album} data-format={format} data-survol={survol || undefined}
      onDragOver={(e) => { if (e.dataTransfer.types.includes("Files")) { e.preventDefault(); setSurvol(true); } }}
      onDragLeave={(e) => { if (!e.currentTarget.contains(e.relatedTarget as Node | null)) setSurvol(false); }}
      onDrop={(e) => { if (!e.dataTransfer.files.length) return; e.preventDefault(); setSurvol(false); void ajouter(e.dataTransfer.files, max === 1 && valeur.length ? 0 : null); }}>
      <h3>{titre}</h3>
      {aide ? <p>{aide}</p> : null}
      <ul>
        {valeur.map((src, i) => (
          <li key={src} draggable={valeur.length > 1} data-prise={prise === i || undefined}
            onDragStart={(e) => { setPrise(i); e.dataTransfer.effectAllowed = "move"; }} onDragEnd={() => setPrise(null)}
            onDragOver={(e) => { if (prise !== null) e.preventDefault(); }} onDrop={(e) => { if (prise !== null) { e.preventDefault(); e.stopPropagation(); deplacer(prise, i); setPrise(null); } }}>
            <Image src={photo(src)} alt={`${titre}, photo ${i + 1}`} fill sizes="240px" />
            <div>
              <button type="button" onClick={() => choisir(i)} disabled={envoi !== null}>Changer</button>
              {valeur.length > 1 ? <>
                <button type="button" onClick={() => deplacer(i, i - 1)} disabled={i === 0} aria-label={`Avancer la photo ${i + 1}`}>{"<"}</button>
                <button type="button" onClick={() => deplacer(i, i + 1)} disabled={i === valeur.length - 1} aria-label={`Reculer la photo ${i + 1}`}>{">"}</button>
              </> : null}
              {vide || valeur.length > 1 ? <button type="button" onClick={() => onChange(valeur.filter((_, k) => k !== i), "Photo retirée.")}>Retirer</button> : null}
            </div>
          </li>
        ))}
        {valeur.length < max ? (
          <li className={styles.plus}><button type="button" onClick={() => choisir(null)} disabled={envoi !== null}>{envoi ? `Envoi, ${envoi}` : valeur.length ? "Ajouter des photos" : max === 1 ? "Mettre une photo" : "Mettre des photos"}</button></li>
        ) : envoi ? <li className={styles.plus}><p>Envoi, {envoi}</p></li> : null}
      </ul>
      <input ref={entree} type="file" accept="image/*" className="cache" tabIndex={-1} aria-hidden="true" onChange={(e) => { if (e.target.files?.length) void ajouter([...e.target.files], cible.current); e.target.value = ""; }} />
    </section>
  );
}
