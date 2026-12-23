"use client";
import { useMemo, useRef, useState } from "react";
import { PieceCarte } from "@/components/PieceCarte";
import { photo } from "@/lib/format";
import { empreinte, fenetres, ressemblance, type Empreinte, type Pixels } from "@/lib/reconnaitre";
import type { Piece } from "@/lib/types";
import styles from "./recherche.module.css";

type Entree = { piece: Piece; archetype: string; chapitre: string };
const simple = (s: string) => s.normalize("NFD").replace(/[\u0300-\u036f]/g, "").toLowerCase();
const empreintes = new Map<string, Empreinte>();

async function charger(src: string): Promise<HTMLImageElement> {
  const img = new Image();
  if (src.startsWith("http")) img.crossOrigin = "anonymous";
  img.src = src;
  await img.decode();
  return img;
}

/** Les points de l'image, à une largeur donnée. */
function pixels(img: HTMLImageElement, w: number): Pixels {
  const h = Math.max(1, Math.round((w * img.naturalHeight) / img.naturalWidth));
  const c = document.createElement("canvas");
  c.width = w; c.height = h;
  const g = c.getContext("2d", { willReadFrequently: true })!;
  g.imageSmoothingQuality = "high";
  g.drawImage(img, 0, 0, w, h);
  return { w, h, data: g.getImageData(0, 0, w, h).data };
}

export function Recherche({ pieces }: { pieces: Entree[] }) {
  const [mot, setMot] = useState("");
  const [trouve, setTrouve] = useState<Entree[] | null>(null);
  const [etat, setEtat] = useState<string | null>(null);
  const [avance, setAvance] = useState<number | null>(null);
  const fichier = useRef<HTMLInputElement>(null);

  const liste = useMemo(() => {
    const q = simple(mot.trim()).split(/\s+/).filter(Boolean);
    if (!q.length) return [];
    return pieces.filter((e) => {
      const t = simple(`${e.piece.name} ${e.archetype} ${e.chapitre} ${e.piece.material ?? ""}`);
      return q.every((m) => t.includes(m));
    });
  }, [mot, pieces]);

  async function parPhoto(f: File) {
    setMot(""); setTrouve(null); setEtat(null); setAvance(0);
    try {
      const url = URL.createObjectURL(f);
      const img = await charger(url);
      URL.revokeObjectURL(url);
      const capture = fenetres(pixels(img, 288));
      const cibles = pieces.flatMap((e) => e.piece.images.map((src) => ({ e, src })));
      const notes = new Map<Entree, number>();
      let faits = 0;
      for (let i = 0; i < cibles.length; i += 8) {
        await Promise.all(cibles.slice(i, i + 8).map(async ({ e, src }) => {
          try {
            let m = empreintes.get(src);
            if (!m) { m = empreinte(pixels(await charger(`/_next/image?url=${encodeURIComponent(photo(src))}&w=64&q=75`), 64)); empreintes.set(src, m); }
            notes.set(e, Math.max(notes.get(e) ?? -1, ressemblance(capture, m)));
          } catch { /* une photo qui ne charge pas ne bloque pas les autres */ }
          faits++;
        }));
        setAvance(Math.round((faits / cibles.length) * 100));
        await new Promise((r) => window.setTimeout(r)); // laisse l'écran respirer
      }
      const tri = [...notes].sort((a, b) => b[1] - a[1]);
      const [premiere, deuxieme] = [tri[0]?.[1] ?? 0, tri[1]?.[1] ?? 0];
      const sure = premiere > 0.93 || (premiere > 0.8 && premiere - deuxieme > 0.08);
      setEtat(sure ? null : premiere > 0.72 ? "Pas de photo identique. Voilà ce qui s'en rapproche le plus." : "Aucune photo de la boutique ne ressemble à cette image. Essaie avec le nom de la pièce, ou envoie la capture à l'atelier sur WhatsApp.");
      setTrouve(tri.filter(([, n]) => n > 0.72).slice(0, sure ? 1 : 4).map(([e]) => e));
    } catch {
      setEtat("Cette image ne s'ouvre pas. Essaie avec une capture d'écran ou une photo JPEG.");
    } finally {
      setAvance(null);
      if (fichier.current) fichier.current.value = "";
    }
  }

  // Rien de tapé : on montre le chapitre en cours plutôt qu'une page vide
  const resultats = trouve ?? (mot.trim() ? liste : pieces.slice(0, 8));
  return (
    <div className={styles.page}>
      <h1>Chercher une pièce</h1>
      <div className={styles.outils}>
        <label className="champ"><span>Un nom, un archétype, un chapitre</span>
          <input type="search" value={mot} onChange={(e) => { setMot(e.target.value); setTrouve(null); setEtat(null); }} placeholder="Mossane" enterKeyHint="search" />
        </label>
        <label className={`bouton ${styles.fichier}`}>
          {avance === null ? "Chercher avec une capture d'écran" : `Je regarde les photos, ${avance} %`}
          <input ref={fichier} type="file" accept="image/*" className="cache" disabled={avance !== null} onChange={(e) => { const f = e.target.files?.[0]; if (f) void parPhoto(f); }} />
        </label>
      </div>
      <p className={styles.note}>Tu as vu une pièce sur Instagram ou dans un statut ? Donne la capture. L&apos;image reste sur ton téléphone.</p>
      {etat ? <p className="message" role="status">{etat}</p> : null}
      {mot && !trouve && liste.length === 0 ? <p className="message" role="status">Rien pour « {mot} ». Essaie le nom d&apos;un archétype, comme Jant ou Racine.</p> : null}
      {resultats.length ? (
        <div className={styles.grille}>{resultats.map((e) => <PieceCarte key={e.piece.slug} piece={e.piece} sousTitre={e.chapitre} />)}</div>
      ) : null}
    </div>
  );
}
