"use client";
import Link from "next/link";
import { usePathname } from "next/navigation";
import styles from "./SiteHeader.module.css";

const NAV = [
  { href: "/boutique", label: "Boutique" },
  { href: "/archetypes", label: "Archétypes" },
  { href: "/chapitres/mbougir", label: "Chapitre en cours" },
];

export function HeaderNav() {
  const path = usePathname();
  return (
    <nav className={styles.nav} aria-label="Menu principal">
      {NAV.map((item) => {
        const active = path === item.href || path.startsWith(item.href + "/");
        return (
          <Link key={item.href} href={item.href} className={active ? styles.active : undefined} aria-current={active ? "page" : undefined}>
            {item.label}
          </Link>
        );
      })}
    </nav>
  );
}
