import { notFound, redirect } from "next/navigation";
import type { Metadata } from "next";
import { getCatalogue } from "@/lib/catalogue";
import { supabaseServeur } from "@/lib/supabase/server";
import type { Catalogue } from "@/lib/types";
import { FichePiece } from "@/components/FichePiece";

export const metadata: Metadata = { title: "En avance", robots: { index: false } };

/** Une pièce d'un chapitre pas encore ouvert : la base ne la donne qu'à un compte qui a l'accès en avance. */
export default async function PieceEnAvance({ params }: { params: Promise<{ slug: string }> }) {
  const { slug } = await params;
  const { products, whatsapp, reglages, t } = await getCatalogue();
  if (products.some((p) => p.slug === slug)) redirect(`/boutique/${slug}`);
  const { data } = await (await supabaseServeur()).rpc("boutique_catalogue");
  const c = data as Catalogue | null;
  const piece = c?.products.find((p) => p.slug === slug && p.images.length && p.variants.length);
  if (!c || !piece) notFound();
  return <FichePiece piece={piece} archetype={c.archetypes.find((a) => a.slug === piece.archetypeSlug)} chapitre={c.chapters.find((x) => x.id === piece.chapterId)} voisines={[]} whatsapp={whatsapp} acompte={reglages.acompte_pourcent ?? 0} rdv={reglages.rdv_ouverts === 1} essayage={reglages.essayage_ouvert === 1} mots={{ commande: t("piece.commande"), mesure: t("piece.mesure"), tissu: t("piece.tissu") }} />;
}
