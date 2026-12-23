"use client";
import { useEffect, useState } from "react";
import Link from "next/link";
import { usePathname } from "next/navigation";
import { useCart } from "./CartProvider";
import { Logo } from "./Logo";
import styles from "./Tete.module.css";

/** Quatre entrées au plus. Le sceau de l'Ohaso, à part, ouvre FANG Univers. */
export function Tete({ chapitre }: { chapitre: { slug: string } | null }) {
  const chemin = usePathname();
  const { count, ready } = useCart();
  const [ouvert, setOuvert] = useState(false);

  useEffect(() => setOuvert(false), [chemin]);
  useEffect(() => {
    if (!ouvert) return;
    const fermer = (e: KeyboardEvent) => e.key === "Escape" && setOuvert(false);
    document.body.style.overflow = "hidden";
    window.addEventListener("keydown", fermer);
    return () => { document.body.style.overflow = ""; window.removeEventListener("keydown", fermer); };
  }, [ouvert]);

  const entrees = [
    { href: "/boutique", label: "Boutique" },
    { href: "/archetypes", label: "Archétypes" },
    ...(chapitre ? [{ href: `/chapitres/${chapitre.slug}`, label: "Chapitre en cours" }] : []),
    { href: "/compte", label: "Compte" },
  ];
  const actif = (href: string) => chemin === href || (chemin.startsWith(`${href}/`) && !entrees.some((x) => x.href !== href && x.href.length > href.length && chemin.startsWith(x.href)));
  const liens = entrees.map((e) => (
    <Link key={e.href} href={e.href} aria-current={actif(e.href) ? "page" : undefined}>{e.label}</Link>
  ));

  return (
    <header className={styles.tete}>
      <Link href="/" className={styles.logo} aria-label="FANG, accueil"><Logo /><span>FANG</span></Link>
      <nav className={styles.nav} aria-label="Menu principal">{liens}</nav>
      <div className={styles.outils}>
        <Link href="/recherche" className={styles.outil}>Chercher</Link>
        <a href="https://fangunivers.com" className={styles.sceau} aria-label="Entrer dans FANG Univers"><span className="ohaso" aria-hidden="true">fang</span></a>
        <Link href="/panier" className={styles.outil} data-panier="">Panier{ready && count > 0 ? <b key={count}>{count}</b> : null}<span className="cache">{count > 1 ? " pièces" : count === 1 ? " pièce" : ""}</span></Link>
        <button type="button" className={styles.menu} aria-expanded={ouvert} aria-controls="menu-telephone" onClick={() => setOuvert((v) => !v)}>{ouvert ? "Fermer" : "Menu"}</button>
      </div>
      <nav id="menu-telephone" className={styles.volet} data-ouvert={ouvert || undefined} aria-label="Menu" inert={!ouvert}>
        {liens}
        <Link href="/boutique/catalogue">Toutes les pièces</Link>
        <Link href="/trouve-ton-archetype">Trouver mon archétype</Link>
        <a href="https://fangunivers.com">FANG Univers</a>
      </nav>
    </header>
  );
}
