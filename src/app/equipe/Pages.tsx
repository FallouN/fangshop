"use client";
import { useState } from "react";
import { useAtelier, useHaut } from "./atelier";
import { Album } from "./Album";
import { Versions } from "./Versions";
import { enSlug, type PageA } from "./types";
import styles from "./equipe.module.css";

const FIXES = ["cgv", "confidentialite", "retours", "guide-tailles", "faq"];
const chemin = (p: Pick<PageA, "genre" | "slug">) => `/${p.genre === "journal" ? "journal" : "pages"}/${p.slug}`;

/** Les pages d'information et le journal. La CM écrit le journal, l'admin écrit tout. */
export function Pages() {
  const { a, role, enregistrer } = useAtelier();
  const [ouvert, setOuvert] = useState<string | null>(null);
  const [titre, setTitre] = useState("");
  const [genre, setGenre] = useState<PageA["genre"]>("journal");
  const p = a.pages.find((x) => x.slug === ouvert);
  if (p) return <Editeur key={`${p.slug}${p.maj_le}`} p={p} fermer={() => setOuvert(null)} />;
  const permises = a.pages.filter((x) => role === "admin" || x.genre === "journal");
  const liste = (g: PageA["genre"]) => permises.filter((x) => x.genre === g);
  return (
    <>
      <h1>Pages et journal</h1>
      <form className={styles.nouvelle} onSubmit={async (e) => {
        e.preventDefault();
        const slug = enSlug(titre);
        if (await enregistrer((db) => db.from("boutique_pages").insert({ slug, genre, titre: titre.trim(), visible: false }), "Page créée. Elle reste cachée tant que tu ne la publies pas.")) { setTitre(""); setOuvert(slug); }
      }}>
        <h2>Écrire une page</h2>
        <label className="champ"><span>Titre</span><input value={titre} onChange={(e) => setTitre(e.target.value)} maxLength={120} /></label>
        <label className="champ"><span>Où</span><select value={genre} onChange={(e) => setGenre(e.target.value as PageA["genre"])}><option value="journal">Dans le journal</option>{role === "admin" ? <option value="page">Page d&apos;information</option> : null}</select></label>
        <button type="submit" className="bouton" disabled={enSlug(titre).length < 2}>Créer</button>
      </form>
      {([["journal", "Journal"], ["page", "Pages d'information"]] as const).map(([g, l]) => (liste(g).length ? (
        <section key={g}><h2>{l}</h2><ul className={styles.liste}>{liste(g).map((x) => <li key={x.slug}><span><b>{x.titre}</b>{x.visible ? "En ligne" : "Brouillon, caché"}</span><button type="button" className="bouton bouton--sombre" onClick={() => setOuvert(x.slug)}>Modifier</button></li>)}</ul></section>
      ) : null))}
    </>
  );
}

function Editeur({ p, fermer }: { p: PageA; fermer: () => void }) {
  useHaut();
  const { enregistrer } = useAtelier();
  const [f, setF] = useState({ titre: p.titre, intro: p.intro, corps: p.corps });
  const [sur, setSur] = useState(false);
  const obligatoire = ["cgv", "confidentialite"].includes(p.slug);
  const maj = (x: Partial<PageA>, ok: string) => enregistrer((db) => db.from("boutique_pages").update({ ...x, maj_le: new Date().toISOString() }).eq("slug", p.slug), ok);
  return (
    <>
      <button type="button" className={styles.retour} onClick={fermer}>Toutes les pages</button>
      <h1>{p.titre}</h1>
      <div className={styles.enligne}>
        {obligatoire ? <p className={styles.dit}>Cette page est obligatoire pour vendre, elle ne peut pas être cachée.</p> : <button type="button" className={`bouton ${p.visible ? "bouton--sombre" : ""}`} disabled={!p.visible && !p.corps.trim()} onClick={() => void maj({ visible: !p.visible, ...(p.visible || p.genre === "page" ? {} : { publie_le: new Date().toISOString() }) }, p.visible ? "Page cachée." : "Page en ligne.")}>{p.visible ? "Cacher" : p.corps.trim() ? "Publier" : "Écris le texte pour publier"}</button>}
        {p.visible ? <a className="bouton bouton--sombre" href={chemin(p)} target="_blank">Voir la page</a> : null}
      </div>
      {p.genre === "journal" ? <Album titre="Photo" aide="En haut de l'article et dans la liste." format="paysage" dossier={`journal/${p.slug}`} max={1} valeur={p.image ? [p.image] : []} onChange={(l, m) => void maj({ image: l[0] ?? null }, m)} /> : null}
      <form className={styles.editeur} onSubmit={(e) => { e.preventDefault(); void maj({ titre: f.titre.trim(), intro: f.intro.trim(), corps: f.corps.trim() }, p.visible ? "Enregistré, c'est en ligne." : "Brouillon enregistré."); }}>
        <label className="champ"><span>Titre</span><input value={f.titre} onChange={(e) => setF({ ...f, titre: e.target.value })} maxLength={120} required minLength={2} /></label>
        <label className="champ"><span>Phrase sous le titre</span><textarea rows={2} value={f.intro} onChange={(e) => setF({ ...f, intro: e.target.value })} maxLength={400} /></label>
        <label className="champ"><span>Texte. Laisse une ligne vide entre deux paragraphes, et mets ## devant un titre</span><textarea rows={18} value={f.corps} onChange={(e) => setF({ ...f, corps: e.target.value })} maxLength={30000} /></label>
        {p.genre === "page" ? <p className={styles.dit}>Pour la mettre dans le menu ou en bas du site : onglet Apparence, avec l&apos;adresse {chemin(p)}.</p> : null}
        <div className={styles.enligne}>
          <button type="submit" className="bouton">Enregistrer</button>
          {FIXES.includes(p.slug) ? null : sur
            ? <button type="button" className={`bouton ${styles.danger}`} onClick={() => void enregistrer((db) => db.from("boutique_pages").delete().eq("slug", p.slug), "Page supprimée.").then((ok) => ok && fermer())}>Oui, supprimer</button>
            : <button type="button" className="bouton bouton--sombre" onClick={() => setSur(true)}>Supprimer</button>}
        </div>
      </form>
      <Versions objet="pages" cle={p.slug} resume={(x) => `${String(x.titre)}. ${String(x.corps)}`} />
    </>
  );
}
