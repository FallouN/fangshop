"use client";
import { useState } from "react";
import Link from "next/link";
import { useCart } from "./CartProvider";
import styles from "./AddToCart.module.css";

type Props = {
  slug: string;
  name: string;
  image: string;
  sizes: string[];
  variants: { label: string; priceXof: number; isDefault: boolean }[];
};

const fmt = (n: number) => `${new Intl.NumberFormat("fr-FR").format(n).replace(/\u202f/g, " ")} FCFA`;

export function AddToCart({ slug, name, image, sizes, variants }: Props) {
  const { add } = useCart();
  const [variant, setVariant] = useState((variants.find((v) => v.isDefault) ?? variants[0]).label);
  const [size, setSize] = useState<string | null>(null);
  const [added, setAdded] = useState(false);
  const [needSize, setNeedSize] = useState(false);
  const price = variants.find((v) => v.label === variant)?.priceXof ?? variants[0].priceXof;

  function onAdd() {
    if (!size) {
      setNeedSize(true);
      return;
    }
    add({ slug, name, image, variant, size, qty: 1, priceXof: price });
    setAdded(true);
  }

  return (
    <div className={styles.box}>
      <p className={styles.price}>{fmt(price)}</p>
      {variants.length > 1 ? (
        <fieldset className={styles.group}>
          <legend>Version</legend>
          {variants.map((v) => (
            <label key={v.label} className={variant === v.label ? styles.on : undefined}>
              <input type="radio" name="variante" value={v.label} checked={variant === v.label} onChange={() => setVariant(v.label)} />
              {v.label}, {fmt(v.priceXof)}
            </label>
          ))}
        </fieldset>
      ) : null}
      <fieldset className={styles.group} aria-describedby={needSize ? "taille-aide" : undefined}>
        <legend>Taille</legend>
        {sizes.map((s) => (
          <label key={s} className={size === s ? styles.on : undefined}>
            <input type="radio" name="taille" value={s} checked={size === s} onChange={() => { setSize(s); setNeedSize(false); setAdded(false); }} />
            {s}
          </label>
        ))}
      </fieldset>
      {needSize ? <p id="taille-aide" className={styles.help} role="alert">Choisis ta taille.</p> : null}
      {added ? (
        <div className={styles.added} role="status">
          <span>Ajouté au panier.</span>
          <Link href="/panier" className="btn btn--plein">Voir le panier</Link>
        </div>
      ) : (
        <button type="button" className="btn btn--plein" onClick={onAdd}>Ajouter au panier</button>
      )}
    </div>
  );
}
