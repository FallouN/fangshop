import Link from "next/link";
import Image from "next/image";
import { defaultVariant, formatXof, type Product } from "@/lib/catalogue";
import styles from "./ProductCard.module.css";

export function ProductCard({ product, archetypeName, chapterName }: { product: Product; archetypeName?: string; chapterName?: string }) {
  const v = defaultVariant(product);
  return (
    <article className={styles.card}>
      <Link href={`/boutique/${product.slug}`} className={styles.media}>
        <Image src={`/${product.images[0]}`} alt={product.name} fill sizes="(max-width: 720px) 50vw, 25vw" />
      </Link>
      <div className={styles.body}>
        <p className={styles.meta}>
          {archetypeName}
          {chapterName ? `, ${chapterName}` : ""}
        </p>
        <h3 className={styles.name}>
          <Link href={`/boutique/${product.slug}`}>{product.name}</Link>
        </h3>
        <p className={styles.price}>{product.variants.length > 1 ? `À partir de ${formatXof(Math.min(...product.variants.map((x) => x.priceXof)))}` : formatXof(v.priceXof)}</p>
      </div>
    </article>
  );
}
