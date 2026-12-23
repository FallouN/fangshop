import Link from "next/link";
import type { LienMenu } from "@/lib/liens";
import { Logo } from "./Logo";
import styles from "./Pied.module.css";

const Lien = ({ href, label }: LienMenu) => (href.startsWith("/") ? <Link href={href}>{label}</Link> : <a href={href}>{label}</a>);

export function Pied({ groupes, phrase, legales }: { groupes: { titre: string; liens: LienMenu[] }[]; phrase: string; legales: LienMenu[] }) {
  return (
    <footer className={styles.pied}>
      <div className={styles.marque}>
        <Logo />
        <p>{phrase}</p>
      </div>
      {groupes.map((g) => <nav key={g.titre} aria-label={g.titre}>{g.liens.map((l) => <Lien key={l.label + l.href} {...l} />)}</nav>)}
      <p className={styles.bas}>
        <span>FANG, {new Date().getFullYear()}</span>
        {legales.map((l) => <Lien key={l.href} {...l} />)}
        <span>Site réalisé par FangTech</span>
      </p>
    </footer>
  );
}
