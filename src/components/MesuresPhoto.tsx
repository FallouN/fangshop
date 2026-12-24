"use client";
import { useState } from "react";
import Link from "next/link";
import { envoyer, preparerPhoto } from "@/lib/photoPerso";
import { ChoixPhoto } from "./ChoixPhoto";
import styles from "./Cabine.module.css";

const nombre = (t: string) => (/^\d+([.,]\d+)?$/.test(t.trim()) ? Number(t.trim().replace(",", ".")) : undefined);

/** Deux photos et quatre réponses donnent une fiche estimée. Le poids et l'âge servent au calcul, ils ne sont pas enregistrés. */
export function MesuresPhoto({ ouvert, fini }: { ouvert: boolean; fini: (texte: string) => void }) {
  const [montre, setMontre] = useState(false);
  const [f, setF] = useState({ sexe: "", age: "", taille: "", poids: "" });
  const [face, setFace] = useState<File | null>(null);
  const [cote, setCote] = useState<File | null>(null);
  const [accord, setAccord] = useState(false);
  const [envoi, setEnvoi] = useState(false);
  const [erreur, setErreur] = useState<string | null>(null);

  async function mesurer(e: React.FormEvent) {
    e.preventDefault();
    if (!face || !cote) { setErreur("Il faut les deux photos, de face et de côté."); return; }
    if (!accord) { setErreur("Donne ton accord pour utiliser tes photos."); return; }
    setErreur(null);
    setEnvoi(true);
    try {
      const [a, b] = [await preparerPhoto(face, "debout"), await preparerPhoto(cote, "debout")];
      const { nombre: n } = await envoyer<{ nombre: number }>("/api/mesures-photo", { sexe: f.sexe, age: nombre(f.age), taille: nombre(f.taille), poids: nombre(f.poids), face: a, cote: b, accord });
      fini(`${n} mesures ajoutées à ta fiche. Elles sont estimées : l'atelier les vérifie avant de couper.`);
      setMontre(false); setFace(null); setCote(null);
    } catch (x) {
      setErreur((x as Error).message);
    }
    setEnvoi(false);
    setAccord(false);
  }

  if (!montre) return <p><button type="button" className="bouton bouton--creme" onClick={() => setMontre(true)}>Estimer mes mesures avec deux photos{ouvert ? "" : ", équipe seulement"}</button></p>;
  const champ = (cle: "age" | "taille" | "poids", nom: string) => <label className="champ"><span>{nom}</span><input inputMode="decimal" value={f[cle]} maxLength={5} required disabled={envoi} onChange={(e) => setF({ ...f, [cle]: e.target.value })} /></label>;
  return (
    <form className={styles.scan} onSubmit={(e) => void mesurer(e)}>
      <h3>Mes mesures avec deux photos</h3>
      <p>Demande à quelqu&apos;un de te prendre en photo, téléphone debout, à hauteur de taille. Mets des vêtements près du corps. On doit te voir seul, de la tête aux pieds.</p>
      <div className={styles.quatre}>
        <label className="champ"><span>Corps</span><select value={f.sexe} required disabled={envoi} onChange={(e) => setF({ ...f, sexe: e.target.value })}><option value="">Choisir</option><option value="femme">Femme</option><option value="homme">Homme</option></select></label>
        {champ("age", "Âge")}{champ("taille", "Taille debout, cm")}{champ("poids", "Poids, kg")}
      </div>
      <div className={styles.paire}>
        <ChoixPhoto nom="De face" aide="Pieds écartés comme les épaules, bras un peu décollés du corps." fichier={face} choisir={setFace} bloque={envoi}><svg viewBox="0 0 60 120"><circle cx="30" cy="14" r="9" /><path d="M30 23v42M30 32 12 66M30 32l18 34M30 65 18 114M30 65l12 49" /></svg></ChoixPhoto>
        <ChoixPhoto nom="De côté" aide="Tourné vers la droite de la photo, pieds joints, bras le long du corps." fichier={cote} choisir={setCote} bloque={envoi}><svg viewBox="0 0 60 120"><circle cx="30" cy="14" r="9" /><path d="M39 13h4M30 23v42M30 32l1 34M30 65l-1 49h8" /></svg></ChoixPhoto>
      </div>
      <label className="case"><input type="checkbox" checked={accord} disabled={envoi} onChange={(e) => setAccord(e.target.checked)} /><span>Ce sont mes photos et j&apos;ai 18 ans ou plus. J&apos;accepte qu&apos;elles partent avec ma taille, mon poids, mon âge et mon sexe chez Bodygram, à l&apos;étranger, pour calculer mes mesures. FANG ne garde que les mesures. <Link href="/pages/confidentialite" target="_blank">En savoir plus</Link></span></label>
      {erreur ? <p className="message message--erreur" role="alert">{erreur}</p> : null}
      <div className="rangee"><button type="submit" className="bouton" disabled={envoi}>{envoi ? "Calcul en cours, environ 30 secondes" : "Calculer mes mesures"}</button><button type="button" className="bouton bouton--sombre" disabled={envoi} onClick={() => setMontre(false)}>Fermer</button></div>
    </form>
  );
}
