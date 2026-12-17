import { NextResponse } from "next/server";
import { z } from "zod";
import { cartLineSchema, priceCart } from "@/lib/pricing";
import { formatXof } from "@/lib/catalogue";

const schema = z.object({
  lines: z.array(cartLineSchema).min(1, "Ton panier est vide.").max(30, "Le panier contient trop de lignes."),
  client: z.object({
    nom: z.string().trim().min(2, "Ton nom est trop court.").max(80),
    telephone: z.string().trim().regex(/^\+?[0-9 ]{8,16}$/, "Numéro de téléphone invalide."),
    ville: z.string().trim().min(2, "Indique ta ville.").max(80),
    note: z.string().trim().max(500).optional().default(""),
  }),
  conditions: z.literal(true, { message: "Accepte les conditions de vente pour continuer." }),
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
  const text = [
    "Bonjour FANG, je voudrais commander :",
    ...priced.lines.map((l) => `• ${l.name}, ${l.variant}, taille ${l.size}, x${l.qty} : ${formatXof(l.lineTotalXof)}`),
    `Sous-total : ${formatXof(priced.subtotalXof)} (livraison à confirmer)`,
    `Nom : ${client.nom}`,
    `Téléphone : ${client.telephone}`,
    `Ville : ${client.ville}`,
    client.note ? `Note : ${client.note}` : "",
  ]
    .filter(Boolean)
    .join("\n");

  return NextResponse.json({
    lines: priced.lines,
    subtotalXof: priced.subtotalXof,
    whatsappUrl: `https://wa.me/${WHATSAPP}?text=${encodeURIComponent(text)}`,
  });
}
