import glyphes from "@/data/ohaso-glyphes.json";

const LETTRES = glyphes as Record<string, { a: number; d: string }>;
export type Trace = { largeur: number; lettres: { x: number; d: string }[] };

/** Les lettres de l'Ohaso n'existent qu'en minuscules, sans accent. */
export const enOhaso = (texte: string) =>
  texte.normalize("NFD").replace(/[\u0300-\u036f]/g, "").toLowerCase().replace(/[^a-z ]/g, "").replace(/\s+/g, " ").trim();

/** Compose un mot à partir des 26 lettres : un nouveau chapitre s'écrit donc tout seul. */
export function tracer(texte: string): Trace {
  let x = 0;
  const lettres: Trace["lettres"] = [];
  for (const c of enOhaso(texte)) {
    const g = LETTRES[c];
    if (g.d) lettres.push({ x, d: g.d });
    x += g.a;
  }
  return { largeur: Math.ceil(x), lettres };
}
