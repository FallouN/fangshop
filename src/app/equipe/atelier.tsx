"use client";
import { createContext, useCallback, useContext, useEffect, useMemo, useState } from "react";
import type { SupabaseClient } from "@supabase/supabase-js";
import { messageErreur } from "@/lib/erreurs";
import { supabaseNavigateur } from "@/lib/supabase/client";
import type { Atelier, Role } from "./types";
import styles from "./equipe.module.css";

type Reponse = { error: { code?: string; message?: string } | null };
type Valeur = {
  db: SupabaseClient; role: Role; a: Atelier;
  /** Lance un ou plusieurs enregistrements, affiche le résultat, relit la base et met le site à jour. */
  enregistrer: (action: (db: SupabaseClient) => PromiseLike<Reponse> | Promise<Reponse[]>, ok: string, annuler?: () => void) => Promise<boolean>;
  dire: (texte: string, ok?: boolean) => void;
};
const Ctx = createContext<Valeur | null>(null);
export function useAtelier(): Valeur {
  const v = useContext(Ctx);
  if (!v) throw new Error("useAtelier hors de l'espace équipe");
  return v;
}

export function AtelierProvider({ role, children }: { role: Role; children: React.ReactNode }) {
  const db = supabaseNavigateur();
  const [a, setA] = useState<Atelier | null>(null);
  const [mot, setMot] = useState<{ texte: string; ok: boolean; annuler?: () => void; n: number } | null>(null);

  const dire = useCallback((texte: string, ok = false) => setMot({ texte, ok, n: Date.now() }), []);
  const recharger = useCallback(async () => {
    const { data, error } = await db.rpc("boutique_atelier");
    if (error) dire(messageErreur(error, "L'espace équipe ne se charge pas. Vérifie ta connexion."));
    else setA(data as Atelier);
  }, [db, dire]);
  useEffect(() => { void recharger(); }, [recharger]);
  useEffect(() => {
    if (!mot?.ok) return;
    const t = window.setTimeout(() => setMot(null), mot.annuler ? 9000 : 4000);
    return () => window.clearTimeout(t);
  }, [mot]);

  const enregistrer = useCallback<Valeur["enregistrer"]>(async (action, ok, annuler) => {
    const r = await action(db);
    const rate = (Array.isArray(r) ? r : [r]).find((x) => x.error)?.error;
    if (rate) {
      const m = rate.message ?? "";
      dire(/duplicate key/.test(m) ? "Ce nom existe déjà. Choisis en un autre." : /violates check|invalid input/.test(m) ? "Une valeur n'est pas acceptée. Vérifie ce que tu as écrit." : /row-level security|permission denied/.test(m) ? "Ton rôle ne permet pas cette modification." : /foreign key/.test(m) ? "Impossible de supprimer : c'est encore utilisé." : messageErreur(rate));
      await recharger();
      return false;
    }
    setMot({ texte: ok, ok: true, annuler, n: Date.now() });
    await recharger();
    void fetch("/api/rafraichir", { method: "POST", headers: { "Content-Type": "application/json" }, body: "{}" });
    return true;
  }, [db, dire, recharger]);

  const valeur = useMemo(() => (a ? { db, role, a, enregistrer, dire } : null), [a, db, role, enregistrer, dire]);
  return (
    <>
      {valeur ? <Ctx.Provider value={valeur}>{children}</Ctx.Provider> : <p className={styles.attente}>{mot ? "" : "Ouverture de l'atelier"}</p>}
      {mot ? (
        <div key={mot.n} className={`${styles.avis} ${mot.ok ? "message--ok" : "message--erreur"}`} role={mot.ok ? "status" : "alert"}>
          <span>{mot.texte}</span>
          {mot.annuler ? <button type="button" onClick={() => { mot.annuler?.(); setMot(null); }}>Annuler</button> : null}
          {mot.ok ? null : <button type="button" onClick={() => setMot(null)}>Fermer</button>}
        </div>
      ) : null}
    </>
  );
}

/** Un éditeur s'ouvre toujours en haut de l'écran. */
export function useHaut() {
  useEffect(() => { window.scrollTo({ top: 0, behavior: "instant" }); }, []);
}
