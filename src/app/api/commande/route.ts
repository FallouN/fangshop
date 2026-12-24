import { NextResponse } from "next/server";
import { commandeSchema, type Devis } from "@/lib/commande";
import { lireJson, reponseErreur } from "@/lib/api";
import { getCatalogue } from "@/lib/catalogue";
import { prix } from "@/lib/format";
import { SITE } from "@/lib/site";
import { supabaseServeur } from "@/lib/supabase/server";

/** Enregistre la commande dans la base, puis prépare le message WhatsApp avec les montants de la base. */
export async function POST(req: Request) {
  const r = commandeSchema.safeParse(await lireJson(req));
  if (!r.success) return NextResponse.json({ error: r.error.issues[0].message }, { status: 400 });
  const { lines, client, conditions, zone, code, points, source } = r.data;

  // Avec la session de la personne : la base sait si elle est connectée et peut utiliser ses points.
  const { data, error } = await (await supabaseServeur()).rpc("boutique_passer_commande", {
    p_lines: lines, p_client: client, p_conditions: conditions, p_points: points, p_zone: zone, p_code: code || null, p_source: source || null,
  });
  if (error) return reponseErreur(error);

  const d = data as Devis & { number: string; suivi: string };
  const { whatsapp } = await getCatalogue();
  const message = [
    `Bonjour FANG, voici ma commande ${d.number} :`,
    ...d.lines.map((l) => `${l.qty} x ${l.name}${l.variant !== "Pièce" ? `, ${l.variant}` : ""}, ${l.surMesure ? "à mes mesures" : `taille ${l.size}`}${l.tissu ? `, en ${l.tissu}` : ""}${l.prenom ? `, prénom en Ohaso : ${l.prenom}` : ""} : ${prix(l.lineTotalXof)}`),
    d.codeXof ? `Code ${d.code} : moins ${prix(d.codeXof)}` : "",
    d.pointsXof ? `Mes points : moins ${prix(d.pointsXof)}` : "",
    `${d.zoneNom} : ${d.livraisonXof === null ? "prix à confirmer" : d.livraisonXof === 0 ? "gratuit" : prix(d.livraisonXof)}`,
    `Total : ${prix(d.totalXof)}${d.livraisonXof === null ? " sans la livraison" : ""}`,
    `${client.nom}, ${client.telephone}, ${[client.adresse, client.ville].filter(Boolean).join(", ")}`,
    client.note,
    `Suivi : ${SITE}/suivi/${d.suivi}`,
  ].filter(Boolean).join("\n");

  return NextResponse.json({ ...d, whatsappUrl: `https://wa.me/${whatsapp}?text=${encodeURIComponent(message)}` }, { headers: { "Cache-Control": "no-store" } });
}
