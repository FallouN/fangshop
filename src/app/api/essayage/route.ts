import { NextResponse } from "next/server";
import { z } from "zod";
import { lireJson, reponseErreur } from "@/lib/api";
import { getCatalogue } from "@/lib/catalogue";
import { photo } from "@/lib/format";
import { ErreurPhoto, reponsePhoto } from "@/lib/services/erreur";
import { essayagePret, essayer } from "@/lib/services/fashn";
import { SITE } from "@/lib/site";
import { supabaseServeur } from "@/lib/supabase/server";

export const maxDuration = 60;
const jpeg = z.string().max(2_800_000, "Cette photo est trop lourde.").regex(/^\/9j\/[A-Za-z0-9+/]+={0,2}$/, "Cette photo ne s'ouvre pas.");
const schema = z.object({ slug: z.string().regex(/^[a-z0-9-]{3,80}$/), photo: jpeg, accord: z.literal(true, { message: "Donne ton accord pour utiliser ta photo." }) });

/** La photo traverse le serveur sans être écrite nulle part, ni dans la base ni dans le journal. */
export async function POST(req: Request) {
  const r = schema.safeParse(await lireJson(req, 3_000_000));
  if (!r.success) return NextResponse.json({ error: r.error.issues[0].message }, { status: 400 });
  const piece = (await getCatalogue()).products.find((p) => p.slug === r.data.slug);
  if (!piece) return NextResponse.json({ error: "Cette pièce n'est plus en ligne." }, { status: 404 });
  if (!essayagePret()) return reponsePhoto(new ErreurPhoto("L'essayage n'est pas encore branché.", "clé FASHN absente"));
  const { error } = await (await supabaseServeur()).rpc("boutique_photo_demander", { p_genre: "essayage", p_accord: r.data.accord, p_slug: piece.slug });
  if (error) return reponseErreur(error);
  try {
    return NextResponse.json({ image: await essayer(r.data.photo, new URL(photo(piece.images[0]), SITE).href) }, { headers: { "Cache-Control": "no-store" } });
  } catch (e) {
    return reponsePhoto(e);
  }
}
