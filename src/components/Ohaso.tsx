import { tracer } from "@/lib/ohaso";
import styles from "./Ohaso.module.css";

/** Un mot en Ohaso, tracé lettre par lettre comme à la main. Décoratif : le nom en français est toujours écrit à côté. */
export function Ohaso({ mot, className, pause = false }: { mot: string; className?: string; pause?: boolean }) {
  const t = tracer(mot);
  if (!t.lettres.length) return null;
  return (
    <svg className={`${styles.mot}${pause ? ` ${styles.pause}` : ""}${className ? ` ${className}` : ""}`} viewBox={`0 -6 ${t.largeur} 116`} aria-hidden="true" focusable="false">
      {t.lettres.map((l, i) => (
        <path key={i} d={l.d} transform={`translate(${l.x} 0)`} pathLength={1} style={{ animationDelay: `${i * 0.09}s, ${0.55 + i * 0.09}s` }} />
      ))}
    </svg>
  );
}
