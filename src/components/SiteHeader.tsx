import Link from "next/link";
import Image from "next/image";
import { HeaderNav } from "./HeaderNav";
import { CartButton } from "./CartButton";
import styles from "./SiteHeader.module.css";

/** Menu : quatre entrées au plus, le sceau de l'Ohaso ouvre FANG Univers */
export function SiteHeader() {
  return (
    <header className={styles.header}>
      <Link href="/" className={styles.logo} aria-label="FANG, accueil">
        <Image src="/logo/fang-logo-1.png" alt="" width={28} height={28} priority />
        <span>FANG</span>
      </Link>
      <HeaderNav />
      <div className={styles.tools}>
        <a href="https://fangunivers.com" className={styles.seal} aria-label="FANG Univers" title="FANG Univers">
          <span className="ohaso" aria-hidden="true">fang</span>
        </a>
        <Link href="/compte" className={styles.pill} aria-label="Mon compte">
          <svg viewBox="0 0 24 24" aria-hidden="true"><circle cx="12" cy="8" r="3.5" /><path d="M5 20c1.2-3.6 4-5.5 7-5.5s5.8 1.9 7 5.5" /></svg>
          <span className={styles.pillLabel}>Compte</span>
        </Link>
        <CartButton />
      </div>
    </header>
  );
}
