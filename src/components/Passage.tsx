"use client";
import { createContext, useCallback, useContext, useEffect, useRef, useState } from "react";
import { usePathname, useRouter } from "next/navigation";
import styles from "./Passage.module.css";

type Porte = { image: string; vers: string };
const Ctx = createContext<(p: Porte) => void>(() => {});
export const usePassage = () => useContext(Ctx);

/**
 * Entrer dans un chapitre : la photo de couverture reste à l'écran, coupée en deux battants fermés,
 * pendant que la page de la collection se met en place derrière. Puis les battants s'ouvrent dessus.
 */
export function Passage({ children }: { children: React.ReactNode }) {
  const router = useRouter();
  const chemin = usePathname();
  const [porte, setPorte] = useState<Porte | null>(null);
  const [ouverte, setOuverte] = useState(false);
  const fin = useRef<number>(0);

  const entrer = useCallback((p: Porte) => {
    if (!window.matchMedia("(prefers-reduced-motion: reduce)").matches) {
      setOuverte(false);
      setPorte(p);
      window.clearTimeout(fin.current);
      fin.current = window.setTimeout(() => setPorte(null), 6000); // jamais bloqué si la page ne répond pas
    }
    router.push(p.vers);
  }, [router]);

  useEffect(() => {
    if (!porte || chemin !== porte.vers) return;
    const depart = window.setTimeout(() => setOuverte(true), 60);
    window.clearTimeout(fin.current);
    fin.current = window.setTimeout(() => setPorte(null), 1150);
    return () => window.clearTimeout(depart);
  }, [porte, chemin]);

  return (
    <Ctx.Provider value={entrer}>
      {children}
      {porte ? (
        <div className={`${styles.cadre}${ouverte ? ` ${styles.ouverte}` : ""}`} aria-hidden="true">
          <div className={styles.gauche}><div style={{ backgroundImage: `url("${porte.image}")` }} /></div>
          <div className={styles.droite}><div style={{ backgroundImage: `url("${porte.image}")` }} /></div>
        </div>
      ) : null}
    </Ctx.Provider>
  );
}
