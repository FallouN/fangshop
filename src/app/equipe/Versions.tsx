"use client";
import { useState } from "react";
import { messageErreur } from "@/lib/erreurs";
import { useAtelier } from "./atelier";
import { jour } from "./types";
import styles from "./equipe.module.css";

type Version = { id: number; at: string; qui: string | null; avant: Record<string, unknown> };

/** Les 30 dernières versions d'un texte, d'une page, d'une pièce, d'un chapitre ou d'un archétype. On relit, on remet. */
export function Versions({ objet, cle, resume, apres }: { objet: "contenu" | "pages" | "products" | "chapters" | "archetypes"; cle: string; resume: (avant: Record<string, unknown>) => string; apres?: () => void }) {
  const { db, enregistrer, dire } = useAtelier();
  const [liste, setListe] = useState<Version[] | null>(null);
  async function ouvrir() {
    if (liste) { setListe(null); return; }
    const { data, error } = await db.rpc("boutique_versions_de", { p_objet: objet, p_cle: cle });
    if (error) dire(messageErreur(error)); else setListe(data as Version[]);
  }
  return (
    <div className={styles.versions}>
      <button type="button" className={styles.retour} onClick={() => void ouvrir()}>{liste ? "Fermer les versions" : "Versions d'avant"}</button>
      {liste?.length === 0 ? <p className={styles.dit}>Rien n&apos;a encore été changé.</p> : null}
      {liste?.length ? (
        <ul className={styles.liste}>
          {liste.map((v) => (
            <li key={v.id}><span><b>Jusqu&apos;au {jour(v.at, true)}{v.qui ? `, changé par ${v.qui}` : ""}</b>{resume(v.avant).slice(0, 220)}</span>
              <button type="button" className="bouton bouton--sombre" onClick={() => void enregistrer((d) => d.rpc("boutique_remettre", { p_id: v.id }), "Version remise.").then((ok) => { if (ok) { setListe(null); apres?.(); } })}>Remettre</button></li>
          ))}
        </ul>
      ) : null}
    </div>
  );
}
