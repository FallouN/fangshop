import type { SupabaseClient } from "@supabase/supabase-js";

/** La librairie Supabase ne se charge que pour quelqu'un de connecté, ou au moment d'une action. Un visiteur ne la télécharge pas. */
export async function base(): Promise<SupabaseClient> {
  return (await import("./client")).supabaseNavigateur();
}

/** Lit une fonction de la base pour la personne connectée ; `null` si personne ne l'est. */
export async function lireConnecte<T>(fonction: string): Promise<T | null> {
  if (!process.env.NEXT_PUBLIC_SUPABASE_URL || !document.cookie.includes("sb-")) return null;
  const db = await base();
  const { data } = await db.auth.getSession();
  if (!data.session) return null;
  return ((await db.rpc(fonction)).data as T | null) ?? null;
}
