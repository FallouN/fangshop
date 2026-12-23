"use client";
import { useState } from "react";
import Image from "next/image";
import { photo } from "@/lib/format";
import { useAtelier, useHaut } from "./atelier";
import { Album } from "./Album";
import { usePhotos } from "./Photos";
import type { ArchetypeA } from "./types";
import styles from "./equipe.module.css";

export function Archetypes() {
  const { a } = useAtelier();
  const [ouvert, setOuvert] = useState<string | null>(null);
  const x = a.archetypes.find((y) => y.slug === ouvert);
  if (x) return <Editeur key={x.slug} x={x} fermer={() => setOuvert(null)} />;
  return (
    <>
      <h1>Archétypes</h1>
      <ul className={styles.pieces}>
        {a.archetypes.map((y) => <li key={y.slug}><button type="button" onClick={() => setOuvert(y.slug)}>{y.cover_path ? <Image src={photo(y.cover_path)} alt="" width={40} height={96} sizes="64px" className={styles.debout} /> : <i />}<span><b>{y.name}</b>{y.released ? "Sorti en collection" : "Pas encore sorti"}</span></button></li>)}
      </ul>
    </>
  );
}

function Editeur({ x, fermer }: { x: ArchetypeA; fermer: () => void }) {
  useHaut();
  const { enregistrer } = useAtelier();
  const { archetype } = usePhotos();
  const [f, setF] = useState({ name: x.name, meaning: x.meaning ?? "", story: x.story ?? "", wears: x.wears ?? "", for_whom: x.for_whom ?? "", released: x.released });
  const texte = (k: "story" | "wears" | "for_whom", l: string) => <label className="champ"><span>{l}</span><textarea rows={3} value={f[k]} maxLength={800} onChange={(e) => setF({ ...f, [k]: e.target.value })} /></label>;
  return (
    <>
      <button type="button" className={styles.retour} onClick={fermer}>Tous les archétypes</button>
      <h1>{x.name}</h1>
      <Album titre="Image en pied" aide="Une photo détourée, en PNG ou en webp." dossier="archetypes" max={1} valeur={x.cover_path ? [x.cover_path] : []} onChange={(l, m) => archetype(x, l[0] ?? null, m)} vide={false} />
      <form className={styles.editeur} onSubmit={(e) => { e.preventDefault(); void enregistrer((db) => db.from("boutique_archetypes").update({ name: f.name.trim(), meaning: f.meaning.trim() || null, story: f.story.trim() || null, wears: f.wears.trim() || null, for_whom: f.for_whom.trim() || null, released: f.released }).eq("slug", x.slug), "Archétype enregistré."); }}>
        <div className={styles.deux}>
          <label className="champ"><span>Nom</span><input value={f.name} onChange={(e) => setF({ ...f, name: e.target.value })} maxLength={40} /></label>
          <label className="champ"><span>Ce que ça veut dire</span><input value={f.meaning} onChange={(e) => setF({ ...f, meaning: e.target.value })} maxLength={120} /></label>
        </div>
        {texte("story", "Qui il est")}{texte("wears", "Ce qu'il porte")}{texte("for_whom", "Pour qui")}
        <label className="case"><input type="checkbox" checked={f.released} onChange={(e) => setF({ ...f, released: e.target.checked })} /><span>Sorti en collection : il apparaît sur le site, dans le questionnaire et dans le jeu</span></label>
        <button type="submit" className="bouton">Enregistrer</button>
      </form>
    </>
  );
}
