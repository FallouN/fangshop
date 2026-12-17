"use client";
import "./archetypes.css";
import { useCallback, useEffect, useRef, useState } from "react";
import dynamic from "next/dynamic";
import Link from "next/link";
import { usePathname, useRouter, useSearchParams } from "next/navigation";
import { OhasoSvg, type OhasoEntry } from "./OhasoSvg";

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
  ohaso: OhasoEntry | null;
};

export function ArchetypeShowcase({ roster }: { roster: RosterEntry[] }) {
  const params = useSearchParams();
  const router = useRouter();
  const pathname = usePathname();
  const start = Math.max(0, roster.findIndex((r) => r.slug === params.get("perso")));
  const [index, setIndex] = useState(start);
  const listRef = useRef<HTMLDivElement>(null);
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
    <section className="arch" aria-labelledby="arch-title">
      <header className="arch__head">
        <h1 id="arch-title" className="arch__title">Les archétypes</h1>
        <p className="arch__intro">Chaque archétype vient de gens qui ont vécu la même chose. On le reconnaît parce qu&apos;il nous ressemble.</p>
      </header>

      <div className="arch__main">
        <div className="arch__stage">
          <div className="arch__halo" aria-hidden="true" />
          <ArchetypeModel key={active.slug} modelPath={active.modelPath} coverPath={active.coverPath} name={active.name} className="arch__model" />
          <div className="arch__ground" aria-hidden="true" />
          <button type="button" className="arch__nav arch__nav--prev" onClick={() => go(index - 1)} aria-label={`Archétype précédent : ${prev.name}`}>
            <svg viewBox="0 0 24 24" aria-hidden="true"><path d="M15 5l-7 7 7 7" /></svg>
          </button>
          <button type="button" className="arch__nav arch__nav--next" onClick={() => go(index + 1)} aria-label={`Archétype suivant : ${next.name}`}>
            <svg viewBox="0 0 24 24" aria-hidden="true"><path d="M9 5l7 7-7 7" /></svg>
          </button>
          <p className="arch__hint">Fais-le tourner du doigt</p>
        </div>

        <article className="arch__sheet" key={active.slug} aria-live="polite">
          {active.ohaso ? <OhasoSvg entry={active.ohaso} className="arch__ohaso" /> : null}
          {active.meaning ? <p className="arch__meaning">{active.meaning}</p> : null}
          <h2 className="arch__name">{active.name}</h2>
          {active.story ? <p className="arch__story">{active.story}</p> : null}
          <dl className="arch__facts">
            {active.wears ? (<div className="arch__fact"><dt>Ce qu&apos;il porte</dt><dd>{active.wears}</dd></div>) : null}
            {active.forWhom ? (<div className="arch__fact"><dt>Pour qui</dt><dd>{active.forWhom}</dd></div>) : null}
          </dl>
          {active.pieces > 0 ? (
            <Link className="btn btn--plein arch__cta" href={`/boutique/catalogue?archetype=${active.slug}`}>Voir toutes ses pièces, {active.pieces}</Link>
          ) : (
            <p className="arch__soon">Arrive en saison 1</p>
          )}
        </article>
      </div>

      <nav className="arch__index" aria-label="Tous les archétypes">
        <div className="arch__index-track" ref={listRef}>
          {roster.map((r, i) => (
            <button key={r.slug} type="button" data-i={i} className={`arch__index-item${i === index ? " is-active" : ""}`} aria-current={i === index ? "true" : undefined} onClick={() => go(i)}>
              {/* eslint-disable-next-line @next/next/no-img-element */}
              <img src={`/${r.coverPath}`} alt="" loading="lazy" decoding="async" />
              <span>{r.name}</span>
            </button>
          ))}
        </div>
      </nav>
    </section>
  );
}
