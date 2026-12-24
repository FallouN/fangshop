import { prix } from "./format.ts";

/** Une règle de prix écrite par l'admin. `pays` vide : tous les pays qui n'ont pas la leur. */
export type RegleDePrix = { id: string; nom: string; pays: string[]; devise: string; taux: number; mode: "montant" | "pourcent"; valeur: number; arrondi: number };
export type Monnaie = Pick<RegleDePrix, "devise" | "taux">;
export const COOKIE_PAYS = "fang.pays";
export const DEVISES: Record<string, { nom: string; taux: number }> = {
  EUR: { nom: "Euro", taux: 655.957 }, XOF: { nom: "FCFA", taux: 1 }, USD: { nom: "Dollar américain", taux: 600 }, GBP: { nom: "Livre sterling", taux: 780 }, CAD: { nom: "Dollar canadien", taux: 430 }, CHF: { nom: "Franc suisse", taux: 700 },
};

export const regleDu = (regles: RegleDePrix[], pays: string | null | undefined): RegleDePrix | null =>
  !pays || pays === "SN" ? null : (regles.find((r) => r.pays.includes(pays)) ?? regles.find((r) => !r.pays.length) ?? null);

/** Le même calcul que `boutique_prix_pour` dans la base. Ici il sert à afficher ; à la commande, seul celui de la base compte. */
export function prixDuPays(xof: number, r: Omit<RegleDePrix, "id" | "nom" | "pays"> | null): number {
  if (!r) return xof;
  const dansLaMonnaie = r.mode === "pourcent" ? (xof / r.taux) * (1 + r.valeur / 100) : xof / r.taux + r.valeur;
  return Math.round(Math.ceil(Math.round(dansLaMonnaie * 1e6) / 1e6 / r.arrondi) * r.arrondi * r.taux);
}
/** Un montant en FCFA, écrit dans la monnaie du client. */
export function dansLaMonnaie(xof: number, m: Monnaie | null | undefined): string {
  if (!m || m.devise === "XOF") return prix(xof);
  const n = Math.round((xof / m.taux) * 100) / 100;
  return new Intl.NumberFormat("fr-FR", { style: "currency", currency: m.devise, minimumFractionDigits: Number.isInteger(n) ? 0 : 2 }).format(n).replace(/\u202f/g, "\u00a0");
}
const NOMS = new Intl.DisplayNames(["fr"], { type: "region" });
export const nomDuPays = (code: string) => { try { return NOMS.of(code) ?? code; } catch { return code; } };
/** Tous les pays, sauf le Sénégal, rangés par nom. */
export const PAYS: [code: string, nom: string][] = "AD AE AF AG AL AM AO AR AT AU AZ BA BB BD BE BF BG BH BI BJ BN BO BR BS BT BW BY BZ CA CD CF CG CH CI CL CM CN CO CR CU CV CY CZ DE DJ DK DM DO DZ EC EE EG ER ES ET FI FJ FR GA GB GD GE GF GH GM GN GP GQ GR GT GW GY HK HN HR HT HU ID IE IL IN IQ IR IS IT JM JO JP KE KG KH KM KR KW KZ LA LB LC LK LR LS LT LU LV LY MA MC MD ME MG MK ML MM MN MO MQ MR MT MU MV MW MX MY MZ NA NC NE NG NI NL NO NP NZ OM PA PE PF PG PH PK PL PM PR PS PT PY QA RE RO RS RU RW SA SC SD SE SG SI SK SL SM SO SR SS ST SV SY SZ TD TG TH TJ TL TM TN TO TR TT TW TZ UA UG US UY UZ VA VC VE VN VU WF WS YE YT ZA ZM ZW"
  .split(" ").map((c): [string, string] => [c, nomDuPays(c)]).sort((a, b) => a[1].localeCompare(b[1], "fr"));
export const UNION_EUROPEENNE = "AT BE BG CY CZ DE DK EE ES FI FR GR HR HU IE IT LT LU LV MT NL PL PT RO SE SI SK".split(" ");
