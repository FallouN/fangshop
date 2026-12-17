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
          <Link href="/jeu">Le jeu, sors de ta case</Link>
          <Link href="/compte">Mon compte et mes points</Link>
        </nav>
        <nav aria-label="Aide">
          <p className={styles.label}>Aide</p>
          <Link href="/pages/guide-tailles">Guide des tailles</Link>
          <Link href="/pages/faq">Questions fréquentes</Link>
          <Link href="/pages/retours">Retours et échanges</Link>
          <Link href="/pages/cgv">Conditions de vente</Link>
          <Link href="/pages/confidentialite">Confidentialité</Link>
          <Link href="/mentions-legales">Mentions légales</Link>
          <Link href="/contact">Contact</Link>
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
