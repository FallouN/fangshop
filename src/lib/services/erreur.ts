import "server-only";
import { NextResponse } from "next/server";

/** `dit` est écrit pour la personne. `note` va dans le journal, sans photo ni nom. */
export class ErreurPhoto extends Error {
  constructor(readonly dit: string | null, readonly note: string) { super(note); }
}
export function reponsePhoto(e: unknown) {
  const p = e instanceof ErreurPhoto ? e : null;
  console.error("Photo :", p?.note ?? (e instanceof Error ? e.name : "inconnue"));
  return NextResponse.json({ error: p?.dit ?? "Ça n'a pas marché cette fois. Réessaie dans quelques minutes." }, { status: p?.dit ? 422 : 502 });
}
