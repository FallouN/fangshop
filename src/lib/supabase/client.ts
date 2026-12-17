"use client";
import { createBrowserClient } from "@supabase/ssr";
import type { SupabaseClient } from "@supabase/supabase-js";

let client: SupabaseClient | null = null;

/** Client Supabase du navigateur. Il ne voit que ce que la sécurité par ligne autorise. */
export function supabaseNavigateur(): SupabaseClient {
  client ??= createBrowserClient(process.env.NEXT_PUBLIC_SUPABASE_URL!, process.env.NEXT_PUBLIC_SUPABASE_ANON_KEY!);
  return client;
}

/** Message d'erreur lisible : ceux de la base (P0001) sont déjà écrits pour le client. */
export function messageErreur(e: { code?: string; message?: string } | null | undefined, defaut = "Ça n'a pas marché. Réessaie dans un instant."): string {
  if (!e) return defaut;
  if (e.code === "P0001" && e.message) return e.message;
  const m = e.message ?? "";
  if (/Invalid login credentials/i.test(m)) return "Email ou mot de passe incorrect.";
  if (/Email not confirmed/i.test(m)) return "Confirme d'abord ton adresse avec le lien reçu par mail.";
  if (/User already registered/i.test(m)) return "Un compte existe déjà avec cet email. Connecte toi.";
  if (/Password should be/i.test(m)) return "Le mot de passe doit faire au moins 8 caractères.";
  if (/rate limit/i.test(m)) return "Trop d'essais. Attends quelques minutes.";
  if (/Invalid TOTP|invalid.*code/i.test(m)) return "Code incorrect. Vérifie l'heure de ton téléphone et réessaie.";
  return defaut;
}
