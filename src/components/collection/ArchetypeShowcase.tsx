import "@/styles/archetypes.css";
import { lazy, Suspense, useCallback, useEffect, useMemo, useRef, useState } from "react";
import { Link, useSearchParams } from "react-router-dom";
import { getCharacter3DRoster } from "@/content/character3DAssets";
import { publicUrl } from "@/lib/publicUrl";

/* three.js (environ 290 Ko compressés) ne se charge que sur cette page */
const ArchetypeModel = lazy(() =>
  import("@/components/collection/ArchetypeModel").then((m) => ({ default: m.ArchetypeModel })),
);

/**
 * Les archétypes, un à la fois : le modèle 3D à gauche, sa fiche à droite,
 * la liste des noms en dessous. Sur téléphone, tout s'empile.
 */
export function ArchetypeShowcase() {
  const roster = useMemo(() => getCharacter3DRoster(), []);
  const [params, setParams] = useSearchParams();
  const initial = Math.max(
    0,
    roster.findIndex((r) => r.characterSlug === params.get("perso")),
  );
  const [index, setIndex] = useState(initial);
  const listRef = useRef<HTMLDivElement>(null);
  const active = roster[index];

  const go = useCallback(
    (next: number) => {
      const i = (next + roster.length) % roster.length;
      setIndex(i);
      setParams({ perso: roster[i].characterSlug }, { replace: true, preventScrollReset: true });
    },
    [roster, setParams],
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

  /* garde le nom actif visible dans la liste qui défile sur téléphone */
  useEffect(() => {
    const track = listRef.current;
    const el = track?.querySelector<HTMLElement>(`[data-i="${index}"]`);
    if (!track || !el || track.scrollWidth <= track.clientWidth) return;
    track.scrollTo({ left: el.offsetLeft - track.clientWidth / 2 + el.clientWidth / 2, behavior: "smooth" });
  }, [index]);

  /* précharge l'image du suivant et du précédent */
  useEffect(() => {
    [index + 1, index - 1].forEach((n) => {
      const r = roster[(n + roster.length) % roster.length];
      const img = new Image();
      img.src = publicUrl(r.coverPath);
    });
  }, [index, roster]);

  if (!active) return null;

  return (
    <section className="arch" aria-labelledby="arch-title">
      <header className="arch__head">
        <h1 id="arch-title" className="arch__title">
          Les archétypes
        </h1>
        <p className="arch__intro">
          Chaque archétype vient de gens qui ont vécu la même chose. On le reconnaît parce qu'il nous
          ressemble.
        </p>
      </header>

      <div className="arch__main">
        <div className="arch__stage">
          <div className="arch__halo" aria-hidden="true" />
          <Suspense
            fallback={
              <div className="archetype-model arch__model">
                <img src={publicUrl(active.coverPath)} alt={active.name} className="archetype-model__cover" />
              </div>
            }
          >
            <ArchetypeModel
              key={active.clipId}
              modelPath={active.modelPath}
              coverPath={active.coverPath}
              name={active.name}
              className="arch__model"
            />
          </Suspense>
          <div className="arch__ground" aria-hidden="true" />
          <button
            type="button"
            className="arch__nav arch__nav--prev"
            onClick={() => go(index - 1)}
            aria-label={`Archétype précédent : ${roster[(index - 1 + roster.length) % roster.length].name}`}
          >
            <svg viewBox="0 0 24 24" aria-hidden="true"><path d="M15 5l-7 7 7 7" /></svg>
          </button>
          <button
            type="button"
            className="arch__nav arch__nav--next"
            onClick={() => go(index + 1)}
            aria-label={`Archétype suivant : ${roster[(index + 1) % roster.length].name}`}
          >
            <svg viewBox="0 0 24 24" aria-hidden="true"><path d="M9 5l7 7-7 7" /></svg>
          </button>
          <p className="arch__hint">Fais-le tourner du doigt</p>
        </div>

        <article className="arch__sheet" key={active.characterSlug} aria-live="polite">
          <p className="arch__meaning">{active.meaning}</p>
          <h2 className="arch__name">{active.name}</h2>
          <p className="arch__story">{active.description}</p>

          <dl className="arch__facts">
            {active.style ? (
              <div className="arch__fact">
                <dt>Ce qu'il porte</dt>
                <dd>{active.style}</dd>
              </div>
            ) : null}
            {active.visualContent ? (
              <div className="arch__fact">
                <dt>Pour qui</dt>
                <dd>{active.visualContent}</dd>
              </div>
            ) : null}
          </dl>

          {active.chapterSlug ? (
            <Link
              className="cta cta--solid arch__cta"
              to={`/boutique/catalogue?archetype=${active.characterSlug}`}
            >
              <span>Voir toutes ses pièces</span>
            </Link>
          ) : (
            <p className="arch__soon">Arrive en saison 1</p>
          )}
        </article>
      </div>

      <nav className="arch__index" aria-label="Tous les archétypes">
        <div className="arch__index-track" ref={listRef}>
          {roster.map((r, i) => (
            <button
              key={r.characterSlug}
              type="button"
              data-i={i}
              className={`arch__index-item${i === index ? " is-active" : ""}`}
              aria-current={i === index ? "true" : undefined}
              onClick={() => go(i)}
            >
              <img src={publicUrl(r.coverPath)} alt="" loading="lazy" decoding="async" />
              <span>{r.name}</span>
            </button>
          ))}
        </div>
      </nav>
    </section>
  );
}
