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
      <CartButton />
      <a href="https://fangunivers.com" className={styles.seal} aria-label="FANG Univers" title="FANG Univers">
        <span className="ohaso" aria-hidden="true">fang</span>
      </a>
      </div>
    </header>
  );
}
