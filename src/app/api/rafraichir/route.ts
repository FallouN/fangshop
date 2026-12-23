import { NextResponse } from "next/server";
import { revalidateTag } from "next/cache";
import { ETIQUETTE } from "@/lib/catalogue";
import { lireJson } from "@/lib/api";
import { supabaseServeur } from "@/lib/supabase/server";

/** Après un enregistrement de l'équipe, le site montre la nouvelle version tout de suite. */
export async function POST(req: Request) {
  if ((await lireJson(req)) === null) return NextResponse.json({ error: "Demande refusée." }, { status: 400 });
  const { data } = await (await supabaseServeur()).rpc("boutique_mon_role");
  const moi = data as { role: string | null; aal: string } | null;
  if (!moi?.role || moi.aal !== "aal2") return NextResponse.json({ error: "Réservé à l'équipe." }, { status: 403 });
  revalidateTag(ETIQUETTE);
  return NextResponse.json({ ok: true });
}
