"use client";
import { useRouter } from "next/navigation";
import { useTransition } from "react";
import styles from "./catalogue.module.css";

type Valeurs = { chapitre: string; archetype: string; tri: string };

export function Filtres({ valeurs, chapitres, archetypes }: { valeurs: Valeurs; chapitres: string[][]; archetypes: string[][] }) {
  const router = useRouter();
  const [attente, demarrer] = useTransition();
  function changer(cle: keyof Valeurs, v: string) {
    const q = new URLSearchParams(Object.entries({ ...valeurs, [cle]: v }).filter(([, x]) => x));
    demarrer(() => router.replace(`/boutique/catalogue${q.size ? `?${q}` : ""}`, { scroll: false }));
  }
  const choix = (cle: keyof Valeurs, nom: string, options: string[][]) => (
    <label className="champ"><span>{nom}</span>
      <select value={valeurs[cle]} onChange={(e) => changer(cle, e.target.value)}>
        {options.map(([v, l]) => <option key={v} value={v}>{l}</option>)}
      </select>
    </label>
  );
  return (
    <div className={styles.filtres} aria-busy={attente}>
      {choix("archetype", "Archétype", [["", "Tous"], ...archetypes])}
      {choix("chapitre", "Chapitre", [["", "Tous"], ...chapitres])}
      {choix("tri", "Ordre", [["", "Le plus récent d'abord"], ["prix", "Du moins cher au plus cher"], ["prix-haut", "Du plus cher au moins cher"]])}
    </div>
  );
}
