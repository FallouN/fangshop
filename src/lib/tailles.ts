/** Mesures du corps en centimètres pour chaque taille. Bornes : de (compris) à (compris). */
export type Mesures = { poitrine?: number; taille?: number; hanches?: number };
export type Repere = { nom: string; poitrine: [number, number]; taille: [number, number]; hanches: [number, number] };

export const REPERES: Repere[] = [
  { nom: "S", poitrine: [84, 88], taille: [64, 68], hanches: [90, 94] },
  { nom: "M", poitrine: [88, 94], taille: [68, 74], hanches: [94, 100] },
  { nom: "L", poitrine: [94, 100], taille: [74, 80], hanches: [100, 106] },
  { nom: "XL", poitrine: [100, 108], taille: [80, 88], hanches: [106, 114] },
];
const ZONES = [["poitrine", "à la poitrine"], ["taille", "à la taille"], ["hanches", "aux hanches"]] as const;

/** Ce qu'il faut de place entre le corps et la pièce, en centimètres : en dessous elle serre, au dessus elle est ample. */
const AISANCE = { mini: 4, pres: 7, ample: 16 };

export type Conseil = { taille: string | null; phrase: string };

/**
 * La plus petite taille où tout passe : c'est la zone la plus forte qui décide, on n'annonce jamais une taille trop petite.
 * Au delà de la plus grande taille proposée, l'atelier coupe aux mesures.
 */
export function conseiller(m: Mesures, proposees: string[], piece: Record<string, Mesures> = {}): Conseil | null {
  const donnees = ZONES.filter(([z]) => Number.isFinite(m[z]) && (m[z] as number) > 0);
  if (!donnees.length) return null;
  // L'atelier a mesuré la pièce : on compare le corps à ses vraies mesures plutôt qu'au guide général.
  const mesurees = proposees.filter((t) => donnees.some(([z]) => piece[t]?.[z]));
  if (mesurees.length) {
    const marge = (t: string, z: keyof Mesures) => (piece[t][z] ? (piece[t][z] as number) - (m[z] as number) : null);
    const bonne = mesurees.find((t) => donnees.every(([z]) => (marge(t, z) ?? 99) >= AISANCE.mini));
    if (!bonne) return { taille: null, phrase: SUR_MESURE };
    const zone = (test: (x: number) => boolean) => donnees.filter(([z]) => { const x = marge(bonne, z); return x !== null && test(x); }).map(([, l]) => l);
    return { taille: bonne, phrase: dire(zone((x) => x > AISANCE.ample), zone((x) => x < AISANCE.pres)) };
  }
  const reperes = REPERES.filter((r) => proposees.includes(r.nom));
  if (!reperes.length) return null;
  const choix = reperes.find((r) => donnees.every(([z]) => (m[z] as number) <= r[z][1]));
  if (!choix) return { taille: null, phrase: SUR_MESURE };
  const ample = donnees.filter(([z]) => (m[z] as number) < choix[z][0]).map(([, l]) => l);
  const pres = donnees.filter(([z]) => (m[z] as number) >= choix[z][1] - 1).map(([, l]) => l);
  return { taille: choix.nom, phrase: dire(ample, pres) };
}

const SUR_MESURE = "L'atelier la coupe à tes mesures, elle tombera juste.";
const liste = (x: string[]) => (x.length > 1 ? `${x.slice(0, -1).join(", ")} et ${x.at(-1)}` : x[0]);
function dire(ample: string[], pres: string[]): string {
  const details = [ample.length ? `ample ${liste(ample)}` : "", pres.length ? `près du corps ${liste(pres)}` : ""].filter(Boolean);
  return details.length ? `Elle sera ${details.join(", ")}.` : "Elle tombera comme sur les photos.";
}
