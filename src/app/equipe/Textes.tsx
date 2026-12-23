"use client";
import { useState } from "react";
import { TEXTES } from "@/content/textes";
import { useAtelier } from "./atelier";
import { useContenu } from "./contenu";
import { Versions } from "./Versions";
import styles from "./equipe.module.css";

const GROUPES = [...new Set(TEXTES.map((t) => t.groupe))];

/** Tous les textes du site. Ceux des chapitres, des archétypes et des pièces sont dans leurs onglets. */
export function Textes() {
  const { a, enregistrer } = useAtelier();
  const { ecrire } = useContenu();
  const enBase = (cle: string) => { const v = a.contenu[`t.${cle}`]; return typeof v === "string" ? v : null; };
  const [v, setV] = useState<Record<string, string>>({});
  const [groupe, setGroupe] = useState(GROUPES[0]);
  const valeur = (cle: string, defaut: string) => v[cle] ?? enBase(cle) ?? defaut;
  const changes = TEXTES.filter((t) => v[t.cle] !== undefined && v[t.cle].trim() !== (enBase(t.cle) ?? t.defaut));

  async function sauver(e: React.FormEvent) {
    e.preventDefault();
    const poser = changes.filter((t) => v[t.cle].trim() && v[t.cle].trim() !== t.defaut);
    const oter = changes.filter((t) => !poser.includes(t));
    const ok = await enregistrer(async (db) => [
      ...(poser.length ? [await db.from("boutique_contenu").upsert(poser.map((t) => ({ cle: `t.${t.cle}`, valeur: v[t.cle].trim(), maj_le: new Date().toISOString() })))] : []),
      ...(oter.length ? [await db.from("boutique_contenu").delete().in("cle", oter.map((t) => `t.${t.cle}`))] : []),
    ], changes.length > 1 ? `${changes.length} textes en ligne.` : "Texte en ligne.");
    if (ok) setV({});
  }

  return (
    <>
      <h1>Textes</h1>
      <p className={styles.dit}>Les textes des chapitres, des archétypes et des pièces se changent dans leurs onglets. Un champ vidé reprend le texte d&apos;origine.</p>
      <nav className={styles.choix} aria-label="Endroit du site">{GROUPES.map((g) => <button key={g} type="button" aria-pressed={g === groupe} onClick={() => setGroupe(g)}>{g.replace(/ \(.*/, "")}</button>)}</nav>
      <form className={styles.editeur} onSubmit={sauver}>
        <h2>{groupe}</h2>
        {TEXTES.filter((t) => t.groupe === groupe).map((t) => (
          <div key={t.cle}>
            <label className="champ"><span>{t.libelle}</span>{t.long
              ? <textarea rows={t.defaut.includes("\n") ? 5 : 3} value={valeur(t.cle, t.defaut)} maxLength={1200} onChange={(e) => setV({ ...v, [t.cle]: e.target.value })} />
              : <input value={valeur(t.cle, t.defaut)} maxLength={200} onChange={(e) => setV({ ...v, [t.cle]: e.target.value })} />}</label>
            {enBase(t.cle) !== null ? (
              <div className={styles.sous}>
                <button type="button" className={styles.retour} onClick={() => { setV((x) => { const y = { ...x }; delete y[t.cle]; return y; }); void ecrire(`t.${t.cle}`, null); }}>Remettre l&apos;original</button>
                <Versions objet="contenu" cle={`t.${t.cle}`} resume={(x) => String(x.valeur)} apres={() => setV((x) => { const y = { ...x }; delete y[t.cle]; return y; })} />
              </div>
            ) : null}
          </div>
        ))}
        <button type="submit" className="bouton" disabled={!changes.length}>{changes.length > 1 ? `Mettre en ligne ${changes.length} textes` : "Mettre en ligne"}</button>
      </form>
    </>
  );
}
