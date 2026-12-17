"use client";
import Link from "next/link";
import { useCart } from "./CartProvider";
import styles from "./SiteHeader.module.css";

export function CartButton() {
  const { count, ready } = useCart();
  return (
    <Link href="/panier" className={`${styles.pill}${ready && count > 0 ? ` ${styles.filled}` : ""}`} aria-label={`Panier, ${count} pièce${count > 1 ? "s" : ""}`}>
      <svg viewBox="0 0 24 24" aria-hidden="true"><path d="M6 7h12l-1 13H7L6 7zM9 7a3 3 0 0 1 6 0" /></svg>
      <span className={styles.pillLabel}>Panier</span>
      {ready && count > 0 ? <span className={styles.badge}>{count}</span> : null}
    </Link>
  );
}
