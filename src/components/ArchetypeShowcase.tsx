"use client";
import { useCallback, useEffect, useRef, useState } from "react";
import dynamic from "next/dynamic";
import Image from "next/image";
import Link from "next/link";
import { usePathname, useRouter, useSearchParams } from "next/navigation";
import { photo } from "@/lib/format";
import { Ohaso } from "./Ohaso";
import styles from "./ArchetypeShowcase.module.css";

/* three.js ne se charge que sur cette page, après l'affichage */
const ArchetypeModel = dynamic(() => import("./ArchetypeModel").then((m) => m.ArchetypeModel), { ssr: false });

export type RosterEntry = {
  slug: string;
  name: string;
  meaning: string | null;
  story: string | null;
  wears: string | null;
  forWhom: string | null;
  modelPath: string;
  coverPath: string;
  pieces: number;
};

export function ArchetypeShowcase({ roster }: { roster: RosterEntry[] }) {
  const params = useSearchParams();
  const router = useRouter();
  const pathname = usePathname();
  const start = Math.max(0, roster.findIndex((r) => r.slug === params.get("perso")));
  const [index, setIndex] = useState(start);
  const listRef = useRef<HTMLElement>(null);
  const active = roster[index];

  const go = useCallback(
    (next: number) => {
      const i = (next + roster.length) % roster.length;
      setIndex(i);
      router.replace(`${pathname}?perso=${roster[i].slug}`, { scroll: false });
    },
    [roster, router, pathname],
  );

  useEffect(() => {
    const onKey = (e: KeyboardEvent) => {
      const t = e.target as HTMLElement | null;
      if (t && /input|textarea|select/i.test(t.tagName)) return;
      if (e.key === "ArrowRight") go(index + 1);
      if (e.key === "ArrowLeft") go(index - 1);
    };
    window.addEventListener("keydown", onKey);
    return () => window.removeEventListener("keydown", onKey);
  }, [go, index]);

  useEffect(() => {
    const track = listRef.current;
    const el = track?.querySelector<HTMLElement>(`[data-i="${index}"]`);
    if (!track || !el || track.scrollWidth <= track.clientWidth) return;
    track.scrollTo({ left: el.offsetLeft - track.clientWidth / 2 + el.clientWidth / 2, behavior: "smooth" });
  }, [index]);

  if (!active) return null;
  const prev = roster[(index - 1 + roster.length) % roster.length];
  const next = roster[(index + 1) % roster.length];

  return (
    <section className={styles.page} aria-labelledby="archetypes">
      <h1 id="archetypes" className="cache">Les archétypes</h1>
      <div className={styles.scene}>
        <ArchetypeModel key={active.slug} modelPath={active.modelPath} coverPath={active.coverPath} name={active.name} />
        <p className={styles.aide}>Fais tourner {active.name}</p>
      </div>

      <article className={styles.fiche} key={active.slug} aria-live="polite">
        <Ohaso mot={active.name} className={styles.ohaso} />
        <h2>{active.name}</h2>
        {active.meaning ? <p className={styles.sens}>{active.meaning}</p> : null}
        {active.story ? <p>{active.story}</p> : null}
        {active.wears ? <p>{active.wears}</p> : null}
        {active.forWhom ? <p>{active.forWhom}</p> : null}
        <div className="rangee">
          {active.pieces > 0 ? (
            <Link className="bouton bouton--nuit" href={`/boutique/catalogue?archetype=${active.slug}`}>{active.pieces > 1 ? `Voir ses ${active.pieces} pièces` : "Voir sa pièce"}</Link>
          ) : <p className={styles.bientot}>Ses pièces arrivent en saison 1.</p>}
          <a className="bouton bouton--creme" href="https://fangunivers.com">Son histoire dans FANG Univers</a>
        </div>
        <div className={styles.fleches}>
          <button type="button" onClick={() => go(index - 1)}>{prev.name}</button>
          <button type="button" onClick={() => go(index + 1)}>{next.name}</button>
        </div>
      </article>

      <nav className={styles.tous} aria-label="Tous les archétypes" ref={listRef}>
        {roster.map((r, i) => (
          <button key={r.slug} type="button" data-i={i} aria-current={i === index ? "true" : undefined} onClick={() => go(i)}>
            <Image src={photo(r.coverPath)} alt="" width={90} height={265} sizes="90px" />
            <span>{r.name}</span>
          </button>
        ))}
      </nav>
    </section>
  );
}
