import "server-only";
import paths from "@/data/ohaso-paths.json";
import { OhasoSvg, type OhasoEntry } from "./OhasoSvg";

const DATA = paths as Record<string, OhasoEntry>;

export const toOhasoKey = (s: string) =>
  s.normalize("NFD").replace(/[\u0300-\u036f]/g, "").toLowerCase().replace(/[^a-z ]/g, "").replace(/\s+/g, " ").trim();

export function getOhaso(text: string): OhasoEntry | null {
  return DATA[toOhasoKey(text)] ?? null;
}

/** Le nom s'écrit en Ohaso trait par trait, puis se remplit. Décoratif. */
export function OhasoTrace({ text, className }: { text: string; className?: string }) {
  const e = getOhaso(text);
  return e ? <OhasoSvg entry={e} className={className} /> : null;
}
