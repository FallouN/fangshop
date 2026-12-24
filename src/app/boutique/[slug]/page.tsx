import { notFound } from "next/navigation";
import type { Metadata } from "next";
import { getCatalogue } from "@/lib/catalogue";
import { nomPiece, photo } from "@/lib/format";
import { apercu, SITE } from "@/lib/site";
import { variantePrincipale } from "@/lib/types";
import { FichePiece } from "@/components/FichePiece";

type Params = Promise<{ slug: string }>;

export async function generateStaticParams() {
  return (await getCatalogue()).products.map((p) => ({ slug: p.slug }));
}

export async function generateMetadata({ params }: { params: Params }): Promise<Metadata> {
  const { slug } = await params;
  const p = (await getCatalogue()).products.find((x) => x.slug === slug);
  if (!p) return {};
  const { nom } = nomPiece(p.name);
  const description = [p.description, "Pièce FANG faite à la main à Dakar."].filter(Boolean).join(" ");
  return { title: nom, description, alternates: { canonical: `/boutique/${p.slug}` }, openGraph: { title: `${nom}, FANG`, description, images: [apercu(p.images[0])] } };
}

export default async function PagePiece({ params }: { params: Params }) {
  const { slug } = await params;
  const { products, chapters, archetypeDe, whatsapp, reglages, t } = await getCatalogue();
  const piece = products.find((x) => x.slug === slug);
  if (!piece) notFound();
  const v = variantePrincipale(piece);
  const epuisee = !piece.madeToOrder && piece.sizes.every((t) => v.stock[t] === "epuise");
  const donnees = {
    "@context": "https://schema.org", "@type": "Product", name: nomPiece(piece.name).nom, description: piece.description ?? undefined, sku: piece.slug,
    image: piece.images.map((i) => new URL(photo(i), SITE).href), brand: { "@type": "Brand", name: "FANG" },
    offers: { "@type": "Offer", url: `${SITE}/boutique/${piece.slug}`, priceCurrency: "XOF", price: v.priceXof, availability: `https://schema.org/${epuisee ? "OutOfStock" : Object.keys(v.stock).length ? "InStock" : "MadeToOrder"}` },
  };
  const proches = products.filter((p) => p.slug !== piece.slug && p.archetypeSlug === piece.archetypeSlug).slice(-4);
  return (
    <>
      <script type="application/ld+json" dangerouslySetInnerHTML={{ __html: JSON.stringify(donnees).replace(/</g, "\\u003c") }} />
      <FichePiece piece={piece} archetype={archetypeDe(piece)} chapitre={chapters.find((c) => c.id === piece.chapterId)} voisines={proches} whatsapp={whatsapp} acompte={reglages.acompte_pourcent ?? 0} rdv={reglages.rdv_ouverts === 1} essayage={reglages.essayage_ouvert === 1} mots={{ commande: t("piece.commande"), mesure: t("piece.mesure"), tissu: t("piece.tissu") }} />
    </>
  );
}
