"use client";
import { createContext, useCallback, useContext, useEffect, useMemo, useState } from "react";

export type Ligne = {
  slug: string; name: string; image: string; variant: string; size: string; qty: number;
  surMesure?: boolean; prenom?: string; tissu?: { id: string; nom: string };
  /** Affiché en attendant le calcul de la base, qui fait seule foi */
  priceXof: number;
};
type Panier = {
  lines: Ligne[]; count: number; ready: boolean;
  add: (l: Ligne) => void; setQty: (cle: string, qty: number) => void; remove: (cle: string) => void; clear: () => void;
};

const CLE = "fang.panier.v2";
export const cleLigne = (l: Pick<Ligne, "slug" | "variant" | "size" | "surMesure" | "prenom" | "tissu">) => [l.slug, l.variant, l.surMesure ? "mesure" : l.size, l.prenom ?? "", l.tissu?.id ?? ""].join("|");
const Ctx = createContext<Panier | null>(null);

function lire(): Ligne[] {
  try {
    const x: unknown = JSON.parse(window.localStorage.getItem(CLE) ?? "[]");
    return Array.isArray(x) ? (x as Ligne[]).filter((l) => typeof l?.slug === "string" && Number.isInteger(l.qty)) : [];
  } catch {
    return [];
  }
}

export function CartProvider({ children }: { children: React.ReactNode }) {
  const [lines, setLines] = useState<Ligne[]>([]);
  const [ready, setReady] = useState(false);

  useEffect(() => {
    setLines(lire());
    setReady(true);
    const autreOnglet = (e: StorageEvent) => { if (e.key === CLE) setLines(lire()); };
    window.addEventListener("storage", autreOnglet);
    return () => window.removeEventListener("storage", autreOnglet);
  }, []);
  useEffect(() => {
    if (!ready) return;
    try { window.localStorage.setItem(CLE, JSON.stringify(lines)); } catch { /* le panier reste en mémoire */ }
  }, [lines, ready]);

  const add = useCallback((l: Ligne) => setLines((avant) => {
    const cle = cleLigne(l);
    return avant.some((x) => cleLigne(x) === cle)
      ? avant.map((x) => (cleLigne(x) === cle ? { ...x, qty: Math.min(20, x.qty + l.qty) } : x))
      : [...avant, l];
  }), []);
  const setQty = useCallback((cle: string, qty: number) => setLines((a) => a.map((x) => (cleLigne(x) === cle ? { ...x, qty: Math.max(1, Math.min(20, qty)) } : x))), []);
  const remove = useCallback((cle: string) => setLines((a) => a.filter((x) => cleLigne(x) !== cle)), []);
  const clear = useCallback(() => setLines([]), []);

  const valeur = useMemo(() => ({ lines, count: lines.reduce((n, l) => n + l.qty, 0), ready, add, setQty, remove, clear }), [lines, ready, add, setQty, remove, clear]);
  return <Ctx.Provider value={valeur}>{children}</Ctx.Provider>;
}

export function useCart(): Panier {
  const c = useContext(Ctx);
  if (!c) throw new Error("useCart hors du CartProvider");
  return c;
}
