"use client";
import { useState } from "react";
import { COUPE, manquantes, MESURES, TAILLE, type Mesure } from "@/lib/mesures";
import styles from "./FicheMesures.module.css";

type Props = { valeurs: Record<string, number> | null; enregistrer: (v: Record<string, number>) => Promise<boolean>; ouverte?: boolean; estimees?: string[] };

/** La fiche courte pour choisir une taille, et la fiche complète pour une pièce coupée à ses mesures. */
export function FicheMesures({ valeurs, enregistrer, ouverte = false, estimees = [] }: Props) {
  const [v, setV] = useState<Record<string, string>>(() => Object.fromEntries(MESURES.map(({ cle }) => [cle, valeurs?.[cle]?.toString().replace(".", ",") ?? ""])));
  const [tout, setTout] = useState(ouverte);
  const [envoi, setEnvoi] = useState(false);
  const lire = (t: string) => Number(t.trim().replace(",", "."));
  const fausses = MESURES.filter(({ cle }) => v[cle].trim() && !(lire(v[cle]) >= 5 && lire(v[cle]) <= 250));
  const champ = ({ cle, nom, aide }: Mesure) => (
    <label key={cle} className="champ"><span>{nom}</span>
      <input inputMode="decimal" value={v[cle]} maxLength={5} aria-describedby={`aide-${cle}`} aria-invalid={fausses.some((f) => f.cle === cle) || undefined} onChange={(e) => setV({ ...v, [cle]: e.target.value })} />
      <small id={`aide-${cle}`}>{estimees.includes(cle) ? <b>Estimée. </b> : null}{aide}</small>
    </label>
  );
  const reste = manquantes(valeurs);
  return (
    <form className={styles.fiche} onSubmit={async (e) => {
      e.preventDefault();
      setEnvoi(true);
      await enregistrer(Object.fromEntries(Object.entries(v).filter(([, x]) => x.trim()).map(([k, x]) => [k, lire(x)])));
      setEnvoi(false);
    }}>
      <div className={styles.champs}>{TAILLE.map(champ)}</div>
      {tout ? COUPE.map((g) => <fieldset key={g.titre}><legend>{g.titre}</legend><div className={styles.champs}>{g.mesures.map(champ)}</div></fieldset>)
        : <p>{reste === 0 ? "Ta fiche est complète." : "Ces trois là suffisent pour ta taille. Pour une pièce coupée à tes mesures, l'atelier a besoin de la fiche complète."} <button type="button" onClick={() => setTout(true)}>Voir la fiche complète</button></p>}
      {fausses.length ? <p className="message message--erreur" role="alert">{fausses[0].nom} : écris un nombre de centimètres, entre 5 et 250.</p> : null}
      <button type="submit" className="bouton" disabled={envoi || fausses.length > 0 || Object.values(v).every((x) => !x.trim())}>Enregistrer les mesures</button>
    </form>
  );
}
