import "server-only";
import { ErreurPhoto } from "./erreur";

const API = process.env.BODYGRAM_URL ?? "https://platform.bodygram.com";
export const mesuresPretes = () => Boolean(process.env.BODYGRAM_API_KEY && process.env.BODYGRAM_ORG_ID);

/** Les noms de Bodygram (en millimètres) et les nôtres. Ce qui manque se prend au mètre. */
const NOMS: Record<string, string> = {
  bustGirth: "poitrine", waistGirth: "taille", hipGirth: "hanches", neckBaseGirth: "cou", acrossBackShoulderWidth: "epaules", underBustGirth: "sous_poitrine",
  backNeckPointToWaist: "taille_dos", outerArmLengthR: "bras", upperArmGirthR: "tour_bras", wristGirthR: "poignet",
  outsideLegLengthR: "cote", insideLegHeight: "entrejambe", thighGirthR: "cuisse", kneeGirthR: "genou",
};
export type Corps = { sexe: "femme" | "homme"; age: number; taille: number; poids: number; face: string; cote: string };

export async function mesurer(c: Corps): Promise<Record<string, number>> {
  const base = `${API}/api/orgs/${encodeURIComponent(process.env.BODYGRAM_ORG_ID!)}/scans`;
  const entetes = { Authorization: process.env.BODYGRAM_API_KEY!, "Content-Type": "application/json" };
  const r = await fetch(base, {
    method: "POST", headers: entetes, cache: "no-store", signal: AbortSignal.timeout(45_000),
    body: JSON.stringify({ photoScan: { age: c.age, gender: c.sexe === "femme" ? "female" : "male", height: Math.round(c.taille * 10), weight: Math.round(c.poids * 1000), frontPhoto: c.face, rightPhoto: c.cote } }),
  });
  if (!r.ok) throw new ErreurPhoto(null, `Bodygram ${r.status}`);
  const { entry } = (await r.json()) as { entry?: { id?: string; status?: string; error?: { code?: string }; measurements?: { name: string; unit: string; value: number }[] } };
  if (entry?.id) await effacer(`${base}/${encodeURIComponent(entry.id)}`, entetes);
  if (entry?.status !== "success" || !entry.measurements?.length) {
    const code = entry?.error?.code ?? "";
    const quelle = /^front/i.test(code) ? "de face" : /^right/i.test(code) ? "de côté" : null;
    throw new ErreurPhoto(`${quelle ? `La photo ${quelle} n'est pas lisible.` : "Les photos ne sont pas lisibles."} Tout ton corps doit se voir, de la tête aux pieds, dans la position montrée, seul sur la photo.`, `Bodygram ${code || "sans mesure"}`);
  }
  const v = Object.fromEntries(entry.measurements.filter((m) => NOMS[m.name] && m.unit === "mm").map((m) => [NOMS[m.name], Math.round(m.value / 5) / 2]).filter(([, n]) => (n as number) >= 5 && (n as number) <= 250)) as Record<string, number>;
  if (!Object.keys(v).length) throw new ErreurPhoto(null, "Bodygram sans mesure connue");
  return { hauteur: c.taille, ...v };
}

/** On demande l'effacement tout de suite, avant même de lire le résultat. Si ça rate deux fois, le journal garde le numéro du scan pour l'effacer à la main. */
async function effacer(url: string, headers: Record<string, string>) {
  for (let i = 0; i < 2; i++) {
    const r = await fetch(url, { method: "DELETE", headers, cache: "no-store", signal: AbortSignal.timeout(5000) }).catch(() => null);
    if (r?.ok || r?.status === 404) return;
  }
  console.error("Bodygram : scan à effacer à la main,", url.split("/").pop());
}
