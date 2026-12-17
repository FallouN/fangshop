import Link from "next/link";
import Image from "next/image";
import { notFound, permanentRedirect } from "next/navigation";
import type { Metadata } from "next";
import { getCatalogue, defaultVariant, formatXof } from "@/lib/catalogue";
import { AddToCart } from "@/components/AddToCart";
import styles from "./produit.module.css";

type Params = Promise<{ slug: string }>;

export const dynamicParams = true;

export async function generateStaticParams() {
  const { products } = await getCatalogue();
  return products.map((p) => ({ slug: p.slug }));
}

export async function generateMetadata({ params }: { params: Params }): Promise<Metadata> {
  const { slug } = await params;
  const { products } = await getCatalogue();
  const p = products.find((x) => x.slug === slug);
  if (!p) return {};
  return { title: p.name, description: p.description ?? `${p.name}, pièce FANG faite à la main à Dakar.`, openGraph: { images: [`/${p.images[0]}`] } };
}

const WHATSAPP = process.env.NEXT_PUBLIC_WHATSAPP_NUMBER ?? "221773063356";

export default async function ProduitPage({ params }: { params: Params }) {
  const { slug } = await params;
  const { products, chapters, archetypeBySlug } = await getCatalogue();
  const p = products.find((x) => x.slug === slug);
  if (!p) {
    /* ancien lien du type chapitre-archetype : première pièce correspondante */
    const legacy = products.find((x) => {
      const c = chapters.find((ch) => ch.id === x.chapterId);
      return c && `${c.slug}-${x.archetypeSlug}` === slug;
    });
    if (legacy) permanentRedirect(`/boutique/${legacy.slug}`);
    notFound();
  }
  const a = p.archetypeSlug ? archetypeBySlug.get(p.archetypeSlug) : undefined;
  const ch = chapters.find((c) => c.id === p.chapterId);
  const v = defaultVariant(p);
  const message = encodeURIComponent(`Bonjour FANG, je voudrais commander ${p.name} (${formatXof(v.priceXof)}). Ma taille : `);

  const jsonLd = {
    "@context": "https://schema.org",
    "@type": "Product",
    name: p.name,
    image: p.images.map((i) => `/${i}`),
    brand: { "@type": "Brand", name: "FANG" },
    offers: { "@type": "Offer", priceCurrency: "XOF", price: v.priceXof, availability: "https://schema.org/InStock" },
  };

  return (
    <div className={styles.page}>
      <script type="application/ld+json" dangerouslySetInnerHTML={{ __html: JSON.stringify(jsonLd) }} />
      <div className={styles.gallery}>
        {p.images.map((img, i) => (
          <div key={img} className={styles.shot}>
            <Image src={`/${img}`} alt={i === 0 ? p.name : ""} fill sizes="(max-width: 860px) 100vw, 55vw" priority={i === 0} />
          </div>
        ))}
      </div>
      <aside className={styles.info}>
        <p className={styles.line}>
          {a ? <Link href={`/archetypes?perso=${a.slug}`}>{a.name}</Link> : null}
          {a && ch ? ", " : null}
          {ch ? <Link href={`/chapitres/${ch.slug}`}>chapitre {ch.name}</Link> : null}
        </p>
        <h1 className={styles.name}>{p.name}</h1>
        <AddToCart slug={p.slug} name={p.name} image={p.images[0]} sizes={p.sizes} variants={p.variants} />
        <a className={styles.wa} href={`https://wa.me/${WHATSAPP}?text=${message}`}>Une question sur cette pièce ? Écris nous sur WhatsApp</a>
        {a?.story ? <p className={styles.story}>{a.story}</p> : null}
        {p.material ? <p className={styles.material}>{p.material}</p> : null}
      </aside>
    </div>
  );
}
