"use client";
import { useState } from "react";
import { nomPiece } from "@/lib/format";
import { useAtelier } from "./atelier";
import { Album } from "./Album";
import type { ArchetypeA, ChapitreA, PieceA } from "./types";
import styles from "./equipe.module.css";

/** Enregistrer une photo, avec retour en arrière possible pendant quelques secondes. */
export function usePhotos() {
  const { enregistrer } = useAtelier();
  const piece = (p: PieceA, images: string[], message: string) => {
    const poser = (l: string[]) => (db: Parameters<Parameters<typeof enregistrer>[0]>[0]) => db.from("boutique_products").update({ images: l }).eq("id", p.id);
    void enregistrer(poser(images), message, () => void enregistrer(poser(p.images), "Annulé."));
  };
  const chapitre = (c: ChapitreA, champ: "cover" | "cover_portrait" | "gallery", v: string | string[] | null, message: string) => {
    const poser = (x: unknown) => (db: Parameters<Parameters<typeof enregistrer>[0]>[0]) => db.from("boutique_chapters").update({ [champ]: x }).eq("id", c.id);
    void enregistrer(poser(v), message, () => void enregistrer(poser(c[champ]), "Annulé."));
  };
  const archetype = (a: ArchetypeA, v: string | null, message: string) => {
    const poser = (x: string | null) => (db: Parameters<Parameters<typeof enregistrer>[0]>[0]) => db.from("boutique_archetypes").update({ cover_path: x }).eq("slug", a.slug);
    void enregistrer(poser(v), message, () => void enregistrer(poser(a.cover_path), "Annulé."));
  };
  return { piece, chapitre, archetype };
}

export function AlbumsChapitre({ c }: { c: ChapitreA }) {
  const { chapitre } = usePhotos();
  return (
    <>
      <div className={styles.deux}>
        <Album titre="Couverture, sur ordinateur" aide="En largeur. C'est la porte du chapitre." format="paysage" dossier={`chapitres/${c.slug}`} max={1} valeur={c.cover ? [c.cover] : []} onChange={(l, m) => chapitre(c, "cover", l[0] ?? null, m)} />
        <Album titre="Couverture, sur téléphone" aide="En hauteur." dossier={`chapitres/${c.slug}`} max={1} valeur={c.cover_portrait ? [c.cover_portrait] : []} onChange={(l, m) => chapitre(c, "cover_portrait", l[0] ?? null, m)} />
      </div>
      <Album titre="Photos d'ambiance" aide="La première est la grande, à côté de l'histoire. Les quatre suivantes viennent après les pièces." dossier={`chapitres/${c.slug}`} valeur={c.gallery} onChange={(l, m) => chapitre(c, "gallery", l, m)} />
    </>
  );
}

/** Toutes les photos du site au même endroit. Chaque changement s'enregistre et part en ligne tout de suite. */
export function Photos() {
  const { a } = useAtelier();
  const { piece, archetype } = usePhotos();
  const [ou, setOu] = useState((a.chapitres.find((c) => c.is_current) ?? a.chapitres[0])?.id ?? "");
  const c = a.chapitres.find((x) => x.id === ou);
  const pieces = a.pieces.filter((p) => p.chapter_id === ou);
  return (
    <>
      <h1>Photos</h1>
      <p className={styles.dit}>Choisis un endroit du site, touche une photo pour la changer. C&apos;est en ligne tout de suite, et tu peux annuler.</p>
      <nav className={styles.choix} aria-label="Endroit du site">
        {a.chapitres.map((x) => <button key={x.id} type="button" aria-pressed={ou === x.id} onClick={() => setOu(x.id)}>{x.name}</button>)}
        <button type="button" aria-pressed={ou === "archetypes"} onClick={() => setOu("archetypes")}>Archétypes</button>
      </nav>
      {ou === "archetypes" ? (
        <div className={styles.quatre}>
          {a.archetypes.map((x) => <Album key={x.slug} titre={x.name} aide="Détourée, en pied." dossier="archetypes" max={1} valeur={x.cover_path ? [x.cover_path] : []} onChange={(l, m) => archetype(x, l[0] ?? null, m)} vide={false} />)}
        </div>
      ) : c ? (
        <>
          <AlbumsChapitre c={c} />
          <h2>Les pièces</h2>
          {pieces.length ? pieces.map((p) => (
            <Album key={p.id} titre={`${nomPiece(p.name).nom}${p.published ? "" : ", pas encore en ligne"}`} dossier={`pieces/${p.slug}`} valeur={p.images} onChange={(l, m) => piece(p, l, m)} vide={!p.published} />
          )) : <p className={styles.dit}>Aucune pièce dans ce chapitre. Ajoute la dans Pièces et stock.</p>}
        </>
      ) : null}
    </>
  );
}
