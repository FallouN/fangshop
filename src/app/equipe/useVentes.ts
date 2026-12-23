"use client";
import { useCallback, useEffect, useState } from "react";
import { messageErreur } from "@/lib/erreurs";
import { useAtelier } from "./atelier";
import type { Ventes } from "./types";

/** Commandes, paiements et dépenses. Relues après chaque action. */
export function useVentes() {
  const { db, dire, a } = useAtelier();
  const [v, setV] = useState<Ventes | null>(null);
  const relire = useCallback(async () => {
    const { data, error } = await db.rpc("boutique_commandes");
    if (error) dire(messageErreur(error)); else setV(data as Ventes);
  }, [db, dire]);
  useEffect(() => { void relire(); }, [relire, a]); // l'atelier est relu à chaque enregistrement
  return v;
}
