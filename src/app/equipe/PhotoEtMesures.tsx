"use client";
import { useEffect, useState } from "react";
import { useAtelier } from "./atelier";
import { entier } from "./types";
import styles from "./equipe.module.css";

/** Ces réglages ont leur page : ils ne s'affichent pas dans la liste générale. */
export const REGLAGES_PHOTO = /^(essayage|mesures_photo)_/;
const SERVICES = [
  { cle: "essayage", compte: "essayage", nom: "Essayer une pièce sur sa photo", dit: "Un essai coûte 1 crédit FASHN. Le bouton est sur la page de chaque pièce. Une pièce se retire de l'essayage dans Pièces et stock." },
  { cle: "mesures_photo", compte: "mesures", nom: "Estimer ses mesures avec deux photos", dit: "Le client y a droit une fois l'acompte de sa pièce sur mesure enregistré. Un calcul utilise 1 scan Bodygram. Le compte gratuit en donne 5. Les mesures arrivent dans la fiche du client avec le mot « estimée », à vérifier avant de couper." },
] as const;

export function PhotoEtMesures() {
  const { db, a } = useAtelier();
  const [mois, setMois] = useState<Record<string, number> | null>(null);
  useEffect(() => { void db.rpc("boutique_photo_etat").then(({ data }) => setMois(data as Record<string, number> | null)); }, [db]);
  const v = (cle: string) => a.reglages.find((x) => x.cle === cle)?.valeur ?? 0;
  return (
    <>
      <h1>Photo et mesures</h1>
      <p className={styles.dit}>Fermé, seuls l&apos;admin et la vente voient ces boutons sur le site, pour essayer. N&apos;ouvre aux clients qu&apos;après la réponse de l&apos;avocat et la déclaration à la CDP.</p>
      {SERVICES.map((s) => <Service key={s.cle} s={s} ouvert={v(`${s.cle}_ouvert`) === 1} jour={v(`${s.cle}_par_jour`)} max={v(`${s.cle}_par_mois`)} fait={mois?.[s.compte]} />)}
    </>
  );
}

function Service({ s, ouvert, jour, max, fait }: { s: (typeof SERVICES)[number]; ouvert: boolean; jour: number; max: number; fait?: number }) {
  const { enregistrer } = useAtelier();
  const [j, setJ] = useState(String(jour));
  const [m, setM] = useState(String(max));
  const changer = (suite: string, valeur: number | null) => ({ cle: `${s.cle}_${suite}`, valeur });
  return (
    <form className={styles.question} onSubmit={(e) => { e.preventDefault(); void enregistrer((db) => Promise.all([changer("par_jour", entier(j)), changer("par_mois", entier(m))].map((x) => db.from("boutique_reglages").update({ valeur: x.valeur }).eq("cle", x.cle))), "Limites enregistrées."); }}>
      <h2 className={styles.nompays}>{s.nom}</h2>
      <p className={styles.dit}>{s.dit}</p>
      <p><b>{ouvert ? "Ouvert aux clients" : "Fermé aux clients"}</b>{fait === undefined ? "" : `. ${fait} sur ${max} ce mois ci.`}</p>
      <div className={styles.rang}>
        <label className="champ"><span>Par personne et par jour</span><input inputMode="numeric" value={j} maxLength={3} onChange={(e) => setJ(e.target.value)} /></label>
        <label className="champ"><span>Par mois, pour tout le site</span><input inputMode="numeric" value={m} maxLength={5} onChange={(e) => setM(e.target.value)} /></label>
      </div>
      <div className={styles.enligne}>
        <button type="submit" className="bouton" disabled={entier(j) === null || entier(m) === null}>Enregistrer</button>
        <button type="button" className="bouton bouton--sombre" onClick={() => void enregistrer((db) => db.from("boutique_reglages").update({ valeur: ouvert ? 0 : 1 }).eq("cle", `${s.cle}_ouvert`), ouvert ? "Fermé aux clients." : "Ouvert aux clients.")}>{ouvert ? "Fermer aux clients" : "Ouvrir aux clients"}</button>
      </div>
    </form>
  );
}
