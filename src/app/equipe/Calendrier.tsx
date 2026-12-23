"use client";
import { useMemo, useState } from "react";
import { useAtelier } from "./atelier";
import { jour, type PublicationA } from "./types";
import styles from "./equipe.module.css";

const RESEAUX: Record<PublicationA["reseau"], string> = { instagram: "Instagram", tiktok: "TikTok", whatsapp: "WhatsApp", facebook: "Facebook", linkedin: "LinkedIn", autre: "Autre" };
type Ligne = { cle: string; quand: string; titre: string; detail: string; p?: PublicationA };

/** Tout ce qui a une date : les portes qui s'ouvrent, les codes qui finissent, et les publications prévues. Heure de Dakar. */
export function Calendrier() {
  const { a, enregistrer, dire } = useAtelier();
  const vide = { nom: "", quand: "", reseau: "instagram" as PublicationA["reseau"], texte: "", lien: "" };
  const [f, setF] = useState(vide);
  const lignes = useMemo<Ligne[]>(() => [
    ...a.chapitres.filter((c) => c.opens_at).map((c) => ({ cle: `c${c.id}`, quand: c.opens_at!, titre: `Le chapitre ${c.name} s'ouvre`, detail: c.precommande ? "Précommande déjà ouverte" : c.visible ? "Compte à rebours en ligne" : "Le chapitre est encore caché" })),
    ...a.promos.filter((p) => p.fin && p.actif).map((p) => ({ cle: `p${p.code}`, quand: p.fin!, titre: `Dernier jour du code ${p.code}`, detail: `Utilisé ${p.usages} fois` })),
    ...a.publications.map((p) => ({ cle: p.id, quand: p.quand, titre: p.nom, detail: `${RESEAUX[p.reseau]}${p.fait ? ", publié" : ""}`, p })),
  ].sort((x, y) => x.quand.localeCompare(y.quand)), [a]);
  const [avenir, passe] = [lignes.filter((l) => new Date(l.quand).getTime() > Date.now() - 864e5 && !l.p?.fait), lignes.filter((l) => new Date(l.quand).getTime() <= Date.now() - 864e5 || l.p?.fait).reverse()];
  const copier = (p: PublicationA) => void navigator.clipboard.writeText([p.texte, p.lien ? `${window.location.origin}/s/${p.lien}` : ""].filter(Boolean).join("\n\n")).then(() => dire("Texte copié.", true));
  const rendre = (l: Ligne) => (
    <li key={l.cle}><span><b>{l.titre}</b>{jour(l.quand, true)}, {l.detail}{l.p?.texte ? <em>{l.p.texte}</em> : null}</span>
      {l.p ? <>
        <button type="button" className="bouton bouton--sombre" onClick={() => copier(l.p!)}>Copier</button>
        <button type="button" className="bouton bouton--sombre" onClick={() => void enregistrer((db) => db.from("boutique_publications").update({ fait: !l.p!.fait }).eq("id", l.p!.id), l.p!.fait ? "Remis à faire." : "Noté comme publié.")}>{l.p.fait ? "À refaire" : "Publié"}</button>
        <button type="button" className="bouton bouton--sombre" onClick={() => void enregistrer((db) => db.from("boutique_publications").delete().eq("id", l.p!.id), "Publication retirée.")}>Retirer</button>
      </> : null}</li>
  );
  return (
    <>
      <h1>Calendrier</h1>
      <form className={styles.nouvelle} onSubmit={async (e) => {
        e.preventDefault();
        if (await enregistrer((db) => db.from("boutique_publications").insert({ nom: f.nom.trim(), quand: `${f.quand}:00Z`, reseau: f.reseau, texte: f.texte.trim(), lien: f.lien || null }), "Publication ajoutée.")) setF(vide);
      }}>
        <h2>Prévoir une publication</h2>
        <label className="champ"><span>Quoi</span><input value={f.nom} onChange={(e) => setF({ ...f, nom: e.target.value })} maxLength={80} /></label>
        <label className="champ"><span>Quand</span><input type="datetime-local" value={f.quand} onChange={(e) => setF({ ...f, quand: e.target.value })} /></label>
        <label className="champ"><span>Où</span><select value={f.reseau} onChange={(e) => setF({ ...f, reseau: e.target.value as PublicationA["reseau"] })}>{Object.entries(RESEAUX).map(([k, l]) => <option key={k} value={k}>{l}</option>)}</select></label>
        <label className="champ"><span>Lien suivi, créé dans Vendre</span><select value={f.lien} onChange={(e) => setF({ ...f, lien: e.target.value })}><option value="">Aucun</option>{a.liens.map((l) => <option key={l.code} value={l.code}>{l.nom}</option>)}</select></label>
        <label className={`champ ${styles.large}`}><span>Texte de la publication</span><textarea rows={4} value={f.texte} onChange={(e) => setF({ ...f, texte: e.target.value })} maxLength={3000} /></label>
        <button type="submit" className="bouton" disabled={f.nom.trim().length < 2 || !f.quand}>Ajouter</button>
      </form>
      {avenir.length ? <ul className={styles.liste}>{avenir.map(rendre)}</ul> : <p className={styles.dit}>Rien de prévu. La date d&apos;ouverture d&apos;un chapitre se met dans l&apos;onglet Chapitres.</p>}
      {passe.length ? <section><h2>Déjà passé</h2><ul className={styles.liste}>{passe.slice(0, 30).map(rendre)}</ul></section> : null}
    </>
  );
}
