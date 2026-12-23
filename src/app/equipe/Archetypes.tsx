"use client";
import { useState } from "react";
import Image from "next/image";
import { photo } from "@/lib/format";
import { useAtelier, useHaut } from "./atelier";
import { Album } from "./Album";
import { usePhotos } from "./Photos";
import { ChoixMedia } from "./ChoixMedia";
import { Versions } from "./Versions";
import { enSlug, type ArchetypeA } from "./types";
import styles from "./equipe.module.css";

export function Archetypes() {
  const { a, role, enregistrer } = useAtelier();
  const [ouvert, setOuvert] = useState<string | null>(null);
  const [nom, setNom] = useState("");
  const x = a.archetypes.find((y) => y.slug === ouvert);
  if (x) return <Editeur key={x.slug} x={x} fermer={() => setOuvert(null)} />;
  return (
    <>
      <h1>Archétypes</h1>
      <ul className={styles.pieces}>
        {a.archetypes.map((y) => <li key={y.slug}><button type="button" onClick={() => setOuvert(y.slug)}>{y.cover_path ? <Image src={photo(y.cover_path)} alt="" width={40} height={96} sizes="64px" className={styles.debout} /> : <i />}<span><b>{y.name}</b>{y.released ? "Sorti en collection" : "Pas encore sorti"}</span></button></li>)}
      </ul>
      {role === "admin" ? (
        <form className={styles.nouvelle} onSubmit={async (e) => {
          e.preventDefault();
          const slug = enSlug(nom).slice(0, 40);
          if (await enregistrer((db) => db.from("boutique_archetypes").insert({ slug, name: nom.trim(), released: false, position: Math.max(0, ...a.archetypes.map((y) => y.position)) + 10 }), "Archétype créé. Il reste caché tant qu'il n'est pas sorti en collection.")) { setNom(""); setOuvert(slug); }
        }}>
          <h2>Ajouter un archétype</h2>
          <label className="champ"><span>Nom</span><input value={nom} onChange={(e) => setNom(e.target.value)} maxLength={40} /></label>
          <button type="submit" className="bouton" disabled={enSlug(nom).length < 2}>Créer</button>
        </form>
      ) : null}
    </>
  );
}

function Editeur({ x, fermer }: { x: ArchetypeA; fermer: () => void }) {
  useHaut();
  const { a, role, enregistrer } = useAtelier();
  const { archetype } = usePhotos();
  const [sur, setSur] = useState(false);
  const rang = a.archetypes.findIndex((y) => y.slug === x.slug);
  const pieces = a.pieces.filter((p) => p.archetype_slug === x.slug).length;
  /** Échange sa place avec le voisin. Les places sont réécrites de 10 en 10, sans trou ni doublon. */
  const placer = (vers: number) => {
    const l = [...a.archetypes];
    l.splice(vers, 0, l.splice(rang, 1)[0]);
    void enregistrer((db) => Promise.all(l.map((y, i) => [y, (i + 1) * 10] as const).filter(([y, p]) => y.position !== p).map(([y, p]) => db.from("boutique_archetypes").update({ position: p }).eq("slug", y.slug))), "Ordre changé.");
  };
  const [f, setF] = useState({ name: x.name, meaning: x.meaning ?? "", story: x.story ?? "", wears: x.wears ?? "", for_whom: x.for_whom ?? "", released: x.released });
  const texte = (k: "story" | "wears" | "for_whom", l: string) => <label className="champ"><span>{l}</span><textarea rows={3} value={f[k]} maxLength={800} onChange={(e) => setF({ ...f, [k]: e.target.value })} /></label>;
  return (
    <>
      <button type="button" className={styles.retour} onClick={fermer}>Tous les archétypes</button>
      <h1>{x.name}</h1>
      <Album titre="Image en pied" aide="Une photo détourée, en PNG ou en webp." dossier="archetypes" max={1} valeur={x.cover_path ? [x.cover_path] : []} onChange={(l, m) => archetype(x, l[0] ?? null, m)} vide={false} />
      <div className={styles.fiche}>
        <h3>Modèle 3D</h3>
        <p className={styles.dit}>{x.model_path ? "Un modèle est en place. Le visiteur le fait tourner au doigt." : "Pas encore de modèle : le site montre l'image en pied."} Format GLB, 12 Mo au plus, 2 Mo si possible.</p>
        <div className={styles.enligne}>
          <ChoixMedia sorte="modele" label={x.model_path ? "Changer le modèle" : "Mettre un modèle"} onChange={(url) => void enregistrer((db) => db.from("boutique_archetypes").update({ model_path: url }).eq("slug", x.slug), "Modèle en ligne.")} />
          {x.model_path ? <button type="button" className="bouton bouton--sombre" onClick={() => void enregistrer((db) => db.from("boutique_archetypes").update({ model_path: null }).eq("slug", x.slug), "Modèle retiré.")}>Retirer</button> : null}
          {x.released && x.cover_path ? <a className="bouton bouton--sombre" href={`/archetypes/${x.slug}`} target="_blank">Voir la page</a> : null}
        </div>
      </div>
      <div className={styles.enligne}>
        <button type="button" className="bouton bouton--sombre" disabled={rang === 0} onClick={() => placer(rang - 1)}>Avancer d&apos;une place</button>
        <button type="button" className="bouton bouton--sombre" disabled={rang === a.archetypes.length - 1} onClick={() => placer(rang + 1)}>Reculer d&apos;une place</button>
        <p className={styles.dit}>Place {rang + 1} sur {a.archetypes.length}</p>
      </div>
      <form className={styles.editeur} onSubmit={(e) => { e.preventDefault(); void enregistrer((db) => db.from("boutique_archetypes").update({ name: f.name.trim(), meaning: f.meaning.trim() || null, story: f.story.trim() || null, wears: f.wears.trim() || null, for_whom: f.for_whom.trim() || null, released: f.released }).eq("slug", x.slug), "Archétype enregistré."); }}>
        <div className={styles.deux}>
          <label className="champ"><span>Nom</span><input value={f.name} onChange={(e) => setF({ ...f, name: e.target.value })} maxLength={40} /></label>
          <label className="champ"><span>Ce que ça veut dire</span><input value={f.meaning} onChange={(e) => setF({ ...f, meaning: e.target.value })} maxLength={120} /></label>
        </div>
        {texte("story", "Qui il est")}{texte("wears", "Ce qu'il porte")}{texte("for_whom", "Pour qui")}
        <label className="case"><input type="checkbox" checked={f.released} onChange={(e) => setF({ ...f, released: e.target.checked })} /><span>Sorti en collection : il apparaît sur le site, dans le questionnaire et dans le jeu</span></label>
        <div className={styles.enligne}>
          <button type="submit" className="bouton" disabled={!f.name.trim()}>Enregistrer</button>
          {role !== "admin" || pieces ? null : sur
            ? <button type="button" className={`bouton ${styles.danger}`} onClick={() => void enregistrer((db) => db.from("boutique_archetypes").delete().eq("slug", x.slug), "Archétype supprimé.").then((ok) => ok && fermer())}>Oui, supprimer</button>
            : <button type="button" className="bouton bouton--sombre" onClick={() => setSur(true)}>Supprimer</button>}
        </div>
        {pieces ? <p className={styles.dit}>{pieces} pièce{pieces > 1 ? "s portent" : " porte"} cet archétype : range {pieces > 1 ? "les" : "la"} ailleurs avant de pouvoir le supprimer.</p> : null}
        <p className={styles.dit}>Pour qu&apos;il sorte dans le questionnaire, écris aussi sa phrase dans l&apos;onglet Questionnaire.</p>
      </form>
      <Versions objet="archetypes" cle={x.slug} resume={(v) => [v.name, v.story].filter(Boolean).join(". ")} apres={fermer} />
    </>
  );
}
