import { useMemo } from "react";
import { lireContenu, SCHEMAS, type Contenu } from "@/lib/contenu";
import { useAtelier } from "./atelier";

/** Lire et enregistrer le contenu du site. Remettre l'original, c'est effacer la ligne : le site reprend ce qui est livré avec le code. */
export function useContenu() {
  const { a, enregistrer, dire } = useAtelier();
  const contenu = useMemo(() => lireContenu(a.contenu), [a.contenu]);
  const ecrire = (cle: string, valeur: unknown) => (valeur === null
    ? enregistrer((db) => db.from("boutique_contenu").delete().eq("cle", cle), "L'original est remis.")
    : enregistrer((db) => db.from("boutique_contenu").upsert({ cle, valeur, maj_le: new Date().toISOString() }), "Enregistré, c'est en ligne."));
  async function poser<K extends keyof Contenu>(cle: K, valeur: Contenu[K] | null): Promise<boolean> {
    if (valeur !== null) {
      const r = SCHEMAS[cle].safeParse(valeur);
      if (!r.success) { dire(`Vérifie ce que tu as écrit : ${r.error.issues[0].path.join(", ")}.`); return false; }
      return ecrire(cle, r.data);
    }
    return ecrire(cle, null);
  }
  return { contenu, change: (cle: string) => a.contenu[cle] !== undefined, poser, ecrire };
}
