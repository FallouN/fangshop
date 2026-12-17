import styles from "./OhasoTrace.module.css";

export type OhasoEntry = { width: number; height: number; glyphs: string[] };

/** Tracé Ohaso déjà préparé (sans charger tout le dictionnaire côté téléphone) */
export function OhasoSvg({ entry, className }: { entry: OhasoEntry; className?: string }) {
  return (
    <svg
      className={`${styles.svg}${className ? ` ${className}` : ""}`}
      viewBox={`0 -8 ${entry.width} ${entry.height + 16}`}
      aria-hidden="true"
      focusable="false"
    >
      {entry.glyphs.map((d, i) => (
        <path key={i} d={d} pathLength={1} style={{ animationDelay: `${i * 0.22}s, ${0.9 + i * 0.22}s` }} />
      ))}
    </svg>
  );
}
