import "server-only";
import { NextResponse } from "next/server";

/** Lit un corps JSON de taille raisonnable ; tout le reste devient `null` et sera refusé par le schéma. */
export async function lireJson(req: Request, max = 20_000): Promise<unknown> {
  // Une page d'un autre site ne peut pas envoyer de commande au nom du visiteur.
  const origine = req.headers.get("origin");
  if (origine && new URL(origine).host !== req.headers.get("host")) return null;
  if (!req.headers.get("content-type")?.includes("application/json")) return null;
  const texte = await req.text();
  if (texte.length > max) return null;
  try { return JSON.parse(texte); } catch { return null; }
}

/** Les erreurs P0001 sont écrites pour le client. Les autres restent dans le journal, sans donnée personnelle. */
export function reponseErreur(e: { code?: string; message: string }) {
  if (e.code === "P0001") return NextResponse.json({ error: e.message }, { status: 400 });
  console.error("Base de données :", e.code ?? "injoignable");
  return NextResponse.json({ error: "La boutique ne répond pas. Réessaie dans un instant, ou écris nous sur WhatsApp." }, { status: 503 });
}
