"use client";
import { useState } from "react";
import { encreSur } from "@/lib/format";
import { Ohaso } from "@/components/Ohaso";
import { useAtelier, useHaut } from "./atelier";
import { AlbumsChapitre } from "./Photos";
import { Versions } from "./Versions";
import { enSlug, jour, type ChapitreA } from "./types";
import styles from "./equipe.module.css";

/** Heure de Dakar, qui est l'heure universelle : pas de décalage à calculer. */
const pourChamp = (d: string | null) => (d ? new Date(d).toISOString().slice(0, 16) : "");

export function Chapitres() {
  const { a, enregistrer } = useAtelier();
  const [ouvert, setOuvert] = useState<string | null>(null);
  const [nom, setNom] = useState("");
  const c = a.chapitres.find((x) => x.id === ouvert);
  if (c) return <Editeur key={c.id} c={c} fermer={() => setOuvert(null)} />;
  return (
    <>
      <h1>Chapitres</h1>
      <ul className={styles.chapitres}>
        {a.chapitres.map((x) => {
          const attente = x.opens_at && new Date(x.opens_at) > new Date();
          return <li key={x.id}><button type="button" style={{ background: x.couleur, color: encreSur(x.couleur) }} onClick={() => setOuvert(x.id)}><b>{x.name}</b><span>{!x.visible ? "Caché" : attente ? `Ouvre le ${jour(x.opens_at!, true)}` : x.is_current ? "Chapitre en cours" : "En ligne"}</span></button></li>;
        })}
      </ul>
      <form className={styles.nouvelle} onSubmit={async (e) => {
        e.preventDefault();
        const id = enSlug(nom);
        if (await enregistrer((db) => db.from("boutique_chapters").insert({ id, slug: id, name: nom.trim(), position: Math.max(0, ...a.chapitres.map((x) => x.position)) + 1, visible: false }), "Chapitre créé. Il reste caché tant que tu ne le montres pas.")) { setNom(""); setOuvert(id); }
      }}>
        <h2>Ajouter un chapitre</h2>
        <label className="champ"><span>Nom</span><input value={nom} onChange={(e) => setNom(e.target.value)} maxLength={60} /></label>
        <button type="submit" className="bouton" disabled={enSlug(nom).length < 2}>Créer</button>
      </form>
    </>
  );
}

function Editeur({ c, fermer }: { c: ChapitreA; fermer: () => void }) {
  useHaut();
  const { a, enregistrer } = useAtelier();
  const [f, setF] = useState({ name: c.name, meaning: c.meaning ?? "", accroche: c.accroche ?? "", story: c.story ?? "", couleur: c.couleur, position: String(c.position), opens: pourChamp(c.opens_at), precommande: c.precommande });
  const [sur, setSur] = useState(false);
  const pieces = a.pieces.filter((p) => p.chapter_id === c.id).length;
  const encre = encreSur(f.couleur);
  const sauver = (e: React.FormEvent) => {
    e.preventDefault();
    void enregistrer((db) => db.from("boutique_chapters").update({ name: f.name.trim(), meaning: f.meaning.trim() || null, accroche: f.accroche.trim() || null, story: f.story.trim() || null, couleur: f.couleur, position: Number(f.position) || c.position, opens_at: f.opens ? `${f.opens}:00Z` : null, precommande: Boolean(f.opens) && f.precommande }).eq("id", c.id), "Chapitre enregistré.");
  };
  return (
    <>
      <button type="button" className={styles.retour} onClick={fermer}>Tous les chapitres</button>
      <h1>{c.name}</h1>
      <div className={styles.enligne}>
        <button type="button" className={`bouton ${c.visible ? "bouton--sombre" : ""}`} onClick={() => void enregistrer((db) => db.from("boutique_chapters").update({ visible: !c.visible }).eq("id", c.id), c.visible ? "Chapitre caché, ses pièces aussi." : "Chapitre visible.")}>{c.visible ? "Cacher" : "Montrer sur le site"}</button>
        {c.is_current ? null : <button type="button" className="bouton bouton--sombre" onClick={() => void enregistrer(async (db) => [await db.from("boutique_chapters").update({ is_current: false }).neq("id", c.id), await db.from("boutique_chapters").update({ is_current: true }).eq("id", c.id)], "C'est le chapitre en cours.")}>En faire le chapitre en cours</button>}
        {c.visible ? <a className="bouton bouton--sombre" href={`/chapitres/${c.slug}`} target="_blank">Voir la page</a> : null}
      </div>
      <AlbumsChapitre c={c} />
      <form className={styles.editeur} onSubmit={sauver}>
        <div className={styles.deux}>
          <label className="champ"><span>Nom</span><input value={f.name} onChange={(e) => setF({ ...f, name: e.target.value })} maxLength={60} /></label>
          <label className="champ"><span>Ce que ça veut dire</span><input value={f.meaning} onChange={(e) => setF({ ...f, meaning: e.target.value })} maxLength={120} /></label>
        </div>
        <label className="champ"><span>Sur la porte, une ou deux phrases courtes qui donnent l&apos;ambiance</span><textarea value={f.accroche} onChange={(e) => setF({ ...f, accroche: e.target.value })} rows={2} maxLength={180} /></label>
        <label className="champ"><span>L&apos;histoire</span><textarea value={f.story} onChange={(e) => setF({ ...f, story: e.target.value })} rows={6} maxLength={1500} /></label>
        <div className={styles.trois}>
          <label className="champ"><span>Couleur</span><input type="color" value={f.couleur} onChange={(e) => setF({ ...f, couleur: e.target.value.toLowerCase() })} /></label>
          <label className="champ"><span>Place dans la saison</span><input inputMode="numeric" value={f.position} onChange={(e) => setF({ ...f, position: e.target.value.replace(/\D/g, "") })} maxLength={3} /></label>
          <label className="champ"><span>Ouverture, heure de Dakar (vide : ouvert)</span><input type="datetime-local" value={f.opens} onChange={(e) => setF({ ...f, opens: e.target.value })} /></label>
        </div>
        <p className={styles.dit}>Avec une date, la porte affiche un compte à rebours et les pièces restent cachées, même pour un curieux qui fouille le site. Les clients qui ont {a.reglages.find((r) => r.cle === "seuil_drops")?.valeur} points entrent {a.reglages.find((r) => r.cle === "avance_drops_heures")?.valeur} heures avant.</p>
        {f.opens ? <label className="case"><input type="checkbox" checked={f.precommande} onChange={(e) => setF({ ...f, precommande: e.target.checked })} /><span>Précommande : montrer et vendre les pièces tout de suite, elles partent après l&apos;ouverture</span></label> : null}
        <div className={styles.apercu} style={{ background: f.couleur, color: encre }}><Ohaso mot={f.name} /><b>{f.name}</b><p>{f.meaning}</p><p>{f.accroche}</p></div>
        <div className={styles.enligne}>
          <button type="submit" className="bouton">Enregistrer</button>
          {pieces || c.is_current ? null : sur
            ? <button type="button" className={`bouton ${styles.danger}`} onClick={() => void enregistrer((db) => db.from("boutique_chapters").delete().eq("id", c.id), "Chapitre supprimé.").then((ok) => ok && fermer())}>Oui, supprimer pour toujours</button>
            : <button type="button" className="bouton bouton--sombre" onClick={() => setSur(true)}>Supprimer</button>}
        </div>
        {pieces ? <p className={styles.dit}>Un chapitre se supprime quand il est vide. Celui ci a {pieces} pièce{pieces > 1 ? "s" : ""}.</p> : null}
      </form>
      <Versions objet="chapters" cle={c.id} resume={(v) => [v.name, v.accroche, v.story].filter(Boolean).join(". ")} apres={fermer} />
    </>
  );
}
