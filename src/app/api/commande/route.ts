import { NextResponse } from "next/server";
import { z } from "zod";
import { cartLineSchema, priceCart } from "@/lib/pricing";
import { formatXof } from "@/lib/catalogue";
import { supabaseServeur, baseBranchee } from "@/lib/supabase/server";

const schema = z.object({
  lines: z.array(cartLineSchema).min(1, "Ton panier est vide.").max(30, "Le panier contient trop de lignes."),
  client: z.object({
    nom: z.string().trim().min(2, "Ton nom est trop court.").max(80),
    telephone: z.string().trim().regex(/^\+?[0-9 ]{8,16}$/, "Numéro de téléphone invalide."),
    ville: z.string().trim().min(2, "Indique ta ville.").max(80),
    note: z.string().trim().max(500).optional().default(""),
  }),
  conditions: z.literal(true, { message: "Accepte les conditions de vente pour continuer." }),
  points: z.number().int().min(0).max(100000).optional().default(0),
});

const WHATSAPP = process.env.NEXT_PUBLIC_WHATSAPP_NUMBER ?? "221773063356";

/** Prépare la commande WhatsApp avec les prix du serveur */
export async function POST(req: Request) {
  let body: unknown;
  try {
    body = await req.json();
  } catch {
    return NextResponse.json({ error: "Requête illisible." }, { status: 400 });
  }
  const parsed = schema.safeParse(body);
  if (!parsed.success) {
    return NextResponse.json({ error: parsed.error.issues[0]?.message ?? "Données invalides." }, { status: 400 });
  }
  const priced = await priceCart(parsed.data.lines);
  if ("error" in priced) return NextResponse.json({ error: priced.error }, { status: 400 });

  const { client } = parsed.data;
  let lines = priced.lines;
  let subtotalXof = priced.subtotalXof;
  let numero: string | null = null;

  // Quand la base est branchée, la commande y est enregistrée et la base refait le calcul des prix.
  let remiseXof = 0;
  if (baseBranchee()) {
    // Client avec la session de la personne : la base sait si elle est connectée et peut utiliser ses points.
    const db = await supabaseServeur();
    const { data, error } = await db.rpc("boutique_passer_commande", {
      p_lines: parsed.data.lines,
      p_client: client,
      p_conditions: parsed.data.conditions,
      p_points: parsed.data.points,
    });
    if (error) {
      const message = error.code === "P0001" ? error.message : "La commande n'a pas pu être enregistrée. Réessaie dans un instant.";
      return NextResponse.json({ error: message }, { status: error.code === "P0001" ? 400 : 503 });
    }
    const saved = data as { number: string; subtotalXof: number; discountXof: number; lines: typeof lines };
    numero = saved.number;
    lines = saved.lines;
    subtotalXof = saved.subtotalXof;
    remiseXof = saved.discountXof;
  }

  const text = [
    numero ? `Bonjour FANG, voici ma commande ${numero} :` : "Bonjour FANG, je voudrais commander :",
    ...lines.map((l) => `• ${l.name}, ${l.variant}, taille ${l.size}, x${l.qty} : ${formatXof(l.lineTotalXof)}`),
    remiseXof > 0 ? `Réduction avec mes points : ${formatXof(remiseXof)}` : "",
    `${remiseXof > 0 ? "Total" : "Sous-total"} : ${formatXof(subtotalXof - remiseXof)} (livraison à confirmer)`,
    `Nom : ${client.nom}`,
    `Téléphone : ${client.telephone}`,
    `Ville : ${client.ville}`,
    client.note ? `Note : ${client.note}` : "",
  ]
    .filter(Boolean)
    .join("\n");

  return NextResponse.json({
    numero,
    lines,
    subtotalXof,
    remiseXof,
    whatsappUrl: `https://wa.me/${WHATSAPP}?text=${encodeURIComponent(text)}`,
  });
}
