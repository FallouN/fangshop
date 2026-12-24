import { NextResponse } from "next/server";
import { z } from "zod";
import { lireJson, reponseErreur } from "@/lib/api";
import { mesurer, mesuresPretes } from "@/lib/services/bodygram";
import { ErreurPhoto, reponsePhoto } from "@/lib/services/erreur";
import { supabaseServeur } from "@/lib/supabase/server";

export const maxDuration = 60;
const jpeg = z.string().max(2_000_000, "Une photo est trop lourde.").regex(/^\/9j\/[A-Za-z0-9+/]+={0,2}$/, "Une photo ne s'ouvre pas.");
const schema = z.object({
  sexe: z.enum(["femme", "homme"], { message: "Choisis femme ou homme, le calcul en a besoin." }),
  age: z.number({ message: "Écris ton âge." }).int().min(18, "C'est réservé aux adultes.").max(110, "Vérifie ton âge."),
  taille: z.number({ message: "Écris ta taille." }).min(120, "Vérifie ta taille, en centimètres.").max(230, "Vérifie ta taille, en centimètres."),
  poids: z.number({ message: "Écris ton poids." }).min(30, "Vérifie ton poids, en kilos.").max(250, "Vérifie ton poids, en kilos."),
  face: jpeg, cote: jpeg,
  accord: z.literal(true, { message: "Donne ton accord pour utiliser tes photos." }),
});

/** Les photos, le poids et l'âge servent au calcul et ne sont pas gardés. Seules les mesures entrent dans la fiche. */
export async function POST(req: Request) {
  const r = schema.safeParse(await lireJson(req, 4_200_000));
  if (!r.success) return NextResponse.json({ error: r.error.issues[0].message }, { status: 400 });
  if (!mesuresPretes()) return reponsePhoto(new ErreurPhoto("Les mesures par photo ne sont pas encore branchées.", "clé Bodygram absente"));
  const db = await supabaseServeur();
  const { error } = await db.rpc("boutique_photo_demander", { p_genre: "mesures", p_accord: r.data.accord });
  if (error) return reponseErreur(error);
  try {
    const mesures = await mesurer(r.data);
    const { error: refus } = await db.rpc("boutique_mesures_photo", { p_mesures: mesures });
    if (refus) return reponseErreur(refus);
    return NextResponse.json({ nombre: Object.keys(mesures).length }, { headers: { "Cache-Control": "no-store" } });
  } catch (e) {
    return reponsePhoto(e);
  }
}
