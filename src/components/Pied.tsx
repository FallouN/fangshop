import Link from "next/link";
import { Logo } from "./Logo";
import styles from "./Pied.module.css";

export function Pied({ whatsapp }: { whatsapp: string }) {
  return (
    <footer className={styles.pied}>
      <div className={styles.marque}>
        <Logo />
        <p>Maison de luxe créatif, à Dakar.</p>
      </div>
      <nav aria-label="Acheter">
        <Link href="/boutique">Les chapitres</Link>
        <Link href="/boutique/catalogue">Toutes les pièces</Link>
        <Link href="/archetypes">Les archétypes</Link>
        <Link href="/trouve-ton-archetype">Trouver mon archétype</Link>
        <Link href="/jeu">Le jeu</Link>
        <Link href="/compte">Mon compte</Link>
      </nav>
      <nav aria-label="Aide">
        <Link href="/pages/guide-tailles">Guide des tailles</Link>
        <Link href="/pages/faq">Questions fréquentes</Link>
        <Link href="/pages/retours">Retours et échanges</Link>
        <a href={`https://wa.me/${whatsapp}`}>Écrire à l&apos;atelier</a>
        <a href="https://www.instagram.com/fanglamarque/">Instagram</a>
      </nav>
      <nav aria-label="L'univers">
        <a href="https://fangunivers.com">FANG Univers</a>
        <a href="https://ohaso.fangunivers.com">Apprendre l&apos;Ohaso</a>
        <a href="https://fangunivers.com">Am Hoti</a>
      </nav>
      <p className={styles.bas}>
        <span>FANG, {new Date().getFullYear()}</span>
        <Link href="/pages/cgv">Conditions de vente</Link>
        <Link href="/pages/confidentialite">Confidentialité</Link>
        <Link href="/mentions-legales">Mentions légales</Link>
        <span>Site réalisé par FangTech</span>
      </p>
    </footer>
  );
}
