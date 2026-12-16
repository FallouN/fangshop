import { useCallback, useEffect, useState } from "react";

/**
 * La 3D ne se charge que si la personne la demande (bouton « 3D »).
 * Le choix est gardé pour ce navigateur seulement.
 */
const KEY = "fang.3d";
const EVENT = "fang:3d-change";

function read(): boolean {
  try {
    return window.localStorage.getItem(KEY) === "on";
  } catch {
    return false;
  }
}

export function use3DOptIn() {
  const [enabled, setEnabled] = useState<boolean>(() => (typeof window === "undefined" ? false : read()));

  useEffect(() => {
    const sync = () => setEnabled(read());
    window.addEventListener(EVENT, sync);
    return () => window.removeEventListener(EVENT, sync);
  }, []);

  const toggle = useCallback(() => {
    const next = !read();
    try {
      window.localStorage.setItem(KEY, next ? "on" : "off");
    } catch {
      /* stockage indisponible : le choix vaut pour cette page */
    }
    setEnabled(next);
    window.dispatchEvent(new Event(EVENT));
  }, []);

  return { enabled, toggle };
}
