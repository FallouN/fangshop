"use client";
import { createContext, useCallback, useContext, useSyncExternalStore } from "react";
import { COOKIE_PAYS, dansLaMonnaie, prixDuPays, regleDu, type RegleDePrix } from "@/lib/prix";
import { prix } from "@/lib/format";

const Ctx = createContext<RegleDePrix[]>([]);
export function PrixProvider({ regles, children }: { regles: RegleDePrix[]; children: React.ReactNode }) {
  return <Ctx.Provider value={regles}>{children}</Ctx.Provider>;
}
const lire = () => document.cookie.match(new RegExp(`(?:^|; )${COOKIE_PAYS.replace(".", "\\.")}=([A-Z0-9]{2})`))?.[1] ?? "";
const jamais = () => () => {};

/** Le pays du visiteur, posé par le serveur. `undefined` tant que la page n'est pas prête : la page en cache est la même pour tous. */
export function usePays() {
  const pays = useSyncExternalStore<string | undefined>(jamais, lire, () => undefined);
  const regles = useContext(Ctx);
  const regle = regleDu(regles, pays);
  const ecrire = useCallback((xof: number) => dansLaMonnaie(prixDuPays(xof, regle), regle), [regle]);
  return { pays, regles, regle, pret: pays !== undefined || !regles.length, ecrire };
}

/** Le prix d'une pièce pour ce visiteur. Caché le temps de savoir d'où il vient, pour ne jamais montrer un prix puis un autre. */
export function Prix({ xof }: { xof: number }) {
  const { pret, ecrire } = usePays();
  return <span data-prix={pret ? "pret" : "attente"}>{pret ? ecrire(xof) : prix(xof)}</span>;
}
