import { NextResponse } from "next/server";
import { devisSchema, paysDuPrix } from "@/lib/commande";
import { lireJson, reponseErreur } from "@/lib/api";
import { supabaseServeur } from "@/lib/supabase/server";

/** Le montant exact du panier, calculé par la base : stock, code promo, points et livraison compris. */
export async function POST(req: Request) {
  const r = devisSchema.safeParse(await lireJson(req));
  if (!r.success) return NextResponse.json({ error: r.error.issues[0].message }, { status: 400 });
  const { lines, zone, code, points, destination } = r.data;
  const { data, error } = await (await supabaseServeur()).rpc("boutique_devis", { p_lines: lines, p_zone: zone || null, p_code: code || null, p_points: points, p_pays: paysDuPrix(req, zone, destination) });
  return error ? reponseErreur(error) : NextResponse.json(data, { headers: { "Cache-Control": "no-store" } });
}
