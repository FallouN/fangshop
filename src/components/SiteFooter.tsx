import Link from "next/link";
import styles from "./SiteFooter.module.css";

export function SiteFooter() {
  return (
    <footer className={styles.footer}>
      <div className={styles.cols}>
        <div>
          <p className={styles.brand}>FANG</p>
          <p className={styles.muted}>Maison de luxe créatif. Dakar.</p>
          <a href="https://www.instagram.com/fanglamarque/" className={styles.muted}>@fanglamarque</a>
        </div>
        <nav aria-label="Boutique">
          <p className={styles.label}>Boutique</p>
          <Link href="/boutique">Les chapitres</Link>
          <Link href="/boutique/catalogue">Toutes les pièces</Link>
          <Link href="/archetypes">Les archétypes</Link>
        </nav>
        <nav aria-label="FANG Univers">
          <p className={styles.label}>FANG Univers</p>
          <a href="https://fangunivers.com">FANG Univers</a>
          <a href="https://ohaso.fangunivers.com">Apprendre l&apos;Ohaso</a>
          <a href="https://fangunivers.com">Am Hoti</a>
        </nav>
      </div>
      <div className={styles.bottom}>
        <span>© {new Date().getFullYear()} FANG</span>
        <span className="ohaso" aria-hidden="true">fait a dakar</span>
        <span>Site réalisé par FangTech</span>
      </div>
    </footer>
  );
}
