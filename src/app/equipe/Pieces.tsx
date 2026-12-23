"use client";
import { useMemo, useState } from "react";
import Image from "next/image";
import { nomPiece, photo, prix } from "@/lib/format";
import { useAtelier, useHaut } from "./atelier";
import { Album } from "./Album";
import { usePhotos } from "./Photos";
import { enSlug, entier, type PieceA } from "./types";
import styles from "./equipe.module.css";

const TAILLES = ["XS", "S", "M", "L", "XL", "XXL", "XXXL", "Unique"];

export function Pieces() {
  const { a } = useAtelier();
  const [ouverte, setOuverte] = useState<string | null>(null);
  const [cherche, setCherche] = useState("");
  const [chap, setChap] = useState("");
  const piece = a.pieces.find((p) => p.id === ouverte);
  const liste = useMemo(() => a.pieces.filter((p) => (!chap || p.chapter_id === chap) && p.name.toLowerCase().includes(cherche.trim().toLowerCase())), [a.pieces, chap, cherche]);
  if (piece) return <Editeur key={piece.id} p={piece} fermer={() => setOuverte(null)} />;
  return (
    <>
      <h1>Pièces et stock</h1>
      <Nouvelle ouvrir={setOuverte} />
      <div className={styles.enligne}>
        <label className="champ"><span>Chercher</span><input type="search" value={cherche} onChange={(e) => setCherche(e.target.value)} /></label>
        <label className="champ"><span>Chapitre</span><select value={chap} onChange={(e) => setChap(e.target.value)}><option value="">Tous</option>{a.chapitres.map((c) => <option key={c.id} value={c.id}>{c.name}</option>)}</select></label>
      </div>
      <ul className={styles.pieces}>
        {liste.map((p) => {
          const v = p.variantes.find((x) => x.is_default) ?? p.variantes[0];
          const epuise = p.variantes.flatMap((x) => x.stock).filter((s) => s.qty === 0).map((s) => s.size);
          return (
            <li key={p.id}><button type="button" onClick={() => setOuverte(p.id)}>
              {p.images[0] ? <Image src={photo(p.images[0])} alt="" width={64} height={96} sizes="64px" /> : <i />}
              <span><b>{nomPiece(p.name).nom}</b>{v ? prix(v.price_xof) : "Sans prix"}{!p.published ? ", hors ligne" : ""}{epuise.length ? `, épuisée en ${epuise.join(", ")}` : ""}{p.envies ? `, ${p.envies} demande${p.envies > 1 ? "s" : ""}` : ""}</span>
            </button></li>
          );
        })}
      </ul>
    </>
  );
}

function Nouvelle({ ouvrir }: { ouvrir: (id: string) => void }) {
  const { a, enregistrer } = useAtelier();
  const [nom, setNom] = useState("");
  const [montant, setMontant] = useState("");
  const [chap, setChap] = useState(a.chapitres.find((c) => c.is_current)?.id ?? "");
  async function creer(e: React.FormEvent) {
    e.preventDefault();
    const id = crypto.randomUUID();
    const base = [a.chapitres.find((c) => c.id === chap)?.slug, enSlug(nomPiece(nom).nom)].filter(Boolean).join("-");
    const slug = a.pieces.some((p) => p.slug === base) ? `${base}-${id.slice(0, 4)}` : base;
    const ok = await enregistrer(async (db) => {
      const r = await db.from("boutique_products").insert({ id, slug, name: nom.trim(), chapter_id: chap || null, published: false, position: Math.max(0, ...a.pieces.map((p) => p.position)) + 10, material: "Tissus locaux, confection à Dakar" });
      return r.error ? [r] : [r, await db.from("boutique_variants").insert({ product_id: id, label: "Pièce", price_xof: entier(montant), is_default: true })];
    }, "Pièce créée. Mets ses photos, puis passe la en ligne.");
    if (ok) ouvrir(id);
  }
  return (
    <form className={styles.nouvelle} onSubmit={creer}>
      <h2>Ajouter une pièce</h2>
      <label className="champ"><span>Nom</span><input value={nom} onChange={(e) => setNom(e.target.value)} maxLength={80} /></label>
      <label className="champ"><span>Prix, FCFA</span><input inputMode="numeric" value={montant} onChange={(e) => setMontant(e.target.value)} /></label>
      <label className="champ"><span>Chapitre</span><select value={chap} onChange={(e) => setChap(e.target.value)}><option value="">Aucun</option>{a.chapitres.map((c) => <option key={c.id} value={c.id}>{c.name}</option>)}</select></label>
      <button type="submit" className="bouton" disabled={enSlug(nom).length < 3 || entier(montant) === null}>Créer</button>
    </form>
  );
}

type LigneV = { id: string; label: string; prix: string; stock: Record<string, string> };

function Editeur({ p, fermer }: { p: PieceA; fermer: () => void }) {
  useHaut();
  const { a, enregistrer, dire } = useAtelier();
  const photos = usePhotos();
  const [f, setF] = useState({ name: p.name, description: p.description ?? "", material: p.material ?? "", chapter_id: p.chapter_id ?? "", archetype_slug: p.archetype_slug ?? "", made_to_order: p.made_to_order, sur_mesure: p.sur_mesure, prenom_ohaso: p.prenom_ohaso, sizes: p.sizes });
  const [vs, setVs] = useState<LigneV[]>(() => p.variantes.map((v) => ({ id: v.id, label: v.label, prix: String(v.price_xof), stock: Object.fromEntries(v.stock.map((s) => [s.size, String(s.qty)])) })));
  const [sur, setSur] = useState(false);
  const tailles = [...TAILLES, ...f.sizes.filter((t) => !TAILLES.includes(t))];
  const majV = (id: string, x: Partial<LigneV>) => setVs((l) => l.map((v) => (v.id === id ? { ...v, ...x } : v)));

  async function sauver(e: React.FormEvent) {
    e.preventDefault();
    if (!vs.length || vs.some((v) => entier(v.prix) === null || !v.label.trim())) { dire("Chaque version a besoin d'un nom et d'un prix."); return; }
    if (new Set(vs.map((v) => v.label.trim())).size !== vs.length) { dire("Deux versions portent le même nom."); return; }
    if (vs.some((v) => Object.values(v.stock).some((q) => q.trim() && entier(q) === null))) { dire("Le stock s'écrit en chiffres."); return; }
    await enregistrer(async (db) => {
      const enleves = p.variantes.filter((v) => !vs.some((x) => x.id === v.id)).map((v) => v.id);
      const r = [await db.from("boutique_products").update({ ...f, name: f.name.trim(), description: f.description.trim() || null, material: f.material.trim() || null, chapter_id: f.chapter_id || null, archetype_slug: f.archetype_slug || null }).eq("id", p.id)];
      if (r[0].error) return r;
      if (enleves.length) r.push(await db.from("boutique_variants").delete().in("id", enleves));
      r.push(await db.from("boutique_variants").upsert(vs.map((v, i) => ({ id: v.id, product_id: p.id, label: v.label.trim(), price_xof: entier(v.prix), is_default: i === 0, position: i }))));
      if (r.at(-1)!.error) return r;
      const suivi = vs.flatMap((v) => f.sizes.filter((t) => v.stock[t]?.trim()).map((t) => ({ variant_id: v.id, size: t, qty: entier(v.stock[t]) })));
      const libre = vs.flatMap((v) => (p.variantes.find((x) => x.id === v.id)?.stock ?? []).filter((s) => !f.sizes.includes(s.size) || !v.stock[s.size]?.trim()).map((s) => [v.id, s.size]));
      if (suivi.length) r.push(await db.from("boutique_stock").upsert(suivi));
      for (const [id, t] of libre) r.push(await db.from("boutique_stock").delete().eq("variant_id", id).eq("size", t));
      return r;
    }, "Pièce enregistrée.");
  }

  return (
    <>
      <button type="button" className={styles.retour} onClick={fermer}>Toutes les pièces</button>
      <h1>{nomPiece(p.name).nom}</h1>
      <div className={styles.enligne}>
        <button type="button" className={`bouton ${p.published ? "bouton--sombre" : ""}`} disabled={!p.published && !p.images.length} onClick={() => void enregistrer((db) => db.from("boutique_products").update({ published: !p.published }).eq("id", p.id), p.published ? "Retirée de la vente." : "En ligne.")}>{p.published ? "Retirer de la vente" : p.images.length ? "Mettre en ligne" : "Mets une photo pour la mettre en ligne"}</button>
        {p.published ? <a className="bouton bouton--sombre" href={`/boutique/${p.slug}`} target="_blank">Voir la page</a> : null}
      </div>
      <Album titre="Photos" aide="La première est celle qu'on voit dans la boutique." dossier={`pieces/${p.slug}`} valeur={p.images} onChange={(l, m) => photos.piece(p, l, m)} vide={!p.published} />

      <form className={styles.editeur} onSubmit={sauver}>
        <label className="champ"><span>Nom. Entre parenthèses, une précision comme (pièce unique)</span><input value={f.name} onChange={(e) => setF({ ...f, name: e.target.value })} maxLength={100} /></label>
        <div className={styles.deux}>
          <label className="champ"><span>Chapitre</span><select value={f.chapter_id} onChange={(e) => setF({ ...f, chapter_id: e.target.value })}><option value="">Aucun</option>{a.chapitres.map((c) => <option key={c.id} value={c.id}>{c.name}</option>)}</select></label>
          <label className="champ"><span>Archétype</span><select value={f.archetype_slug} onChange={(e) => setF({ ...f, archetype_slug: e.target.value })}><option value="">Aucun</option>{a.archetypes.map((x) => <option key={x.slug} value={x.slug}>{x.name}</option>)}</select></label>
        </div>
        <label className="champ"><span>Ce qu&apos;elle raconte</span><textarea value={f.description} onChange={(e) => setF({ ...f, description: e.target.value })} rows={3} maxLength={1000} /></label>
        <label className="champ"><span>Matière</span><input value={f.material} onChange={(e) => setF({ ...f, material: e.target.value })} maxLength={200} /></label>

        <fieldset className={styles.tailles}><legend>Tailles</legend>
          {tailles.map((t) => <label key={t}><input type="checkbox" checked={f.sizes.includes(t)} onChange={(e) => setF({ ...f, sizes: tailles.filter((x) => (x === t ? e.target.checked : f.sizes.includes(x))) })} /><span>{t}</span></label>)}
        </fieldset>

        <h2>Prix et stock</h2>
        <p className={styles.dit}>Laisse le stock vide si la pièce se fait à la commande. Mets 0 quand elle est épuisée : le bouton devient « Je la veux ».</p>
        {vs.map((v) => (
          <div key={v.id} className={styles.version}>
            <label className="champ"><span>Version</span><input value={v.label} onChange={(e) => majV(v.id, { label: e.target.value })} maxLength={60} /></label>
            <label className="champ"><span>Prix, FCFA</span><input inputMode="numeric" value={v.prix} onChange={(e) => majV(v.id, { prix: e.target.value })} /></label>
            {f.sizes.map((t) => <label key={t} className="champ" data-stock=""><span>{t}</span><input inputMode="numeric" value={v.stock[t] ?? ""} onChange={(e) => majV(v.id, { stock: { ...v.stock, [t]: e.target.value } })} aria-label={`Stock en ${t}`} maxLength={4} /></label>)}
            {vs.length > 1 ? <button type="button" onClick={() => setVs(vs.filter((x) => x.id !== v.id))}>Retirer</button> : null}
          </div>
        ))}
        <button type="button" className={styles.retour} onClick={() => setVs([...vs, { id: crypto.randomUUID(), label: "", prix: "", stock: {} }])}>Ajouter une version, comme haut seul ou ensemble</button>

        <label className="case"><input type="checkbox" checked={f.made_to_order} onChange={(e) => setF({ ...f, made_to_order: e.target.checked })} /><span>Même épuisée, on peut la commander : l&apos;atelier la refait</span></label>
        <label className="case"><input type="checkbox" checked={f.sur_mesure} onChange={(e) => setF({ ...f, sur_mesure: e.target.checked })} /><span>Le client peut la demander à ses mesures</span></label>
        <label className="case"><input type="checkbox" checked={f.prenom_ohaso} onChange={(e) => setF({ ...f, prenom_ohaso: e.target.checked })} /><span>Le client peut y mettre son prénom en Ohaso</span></label>
        <div className={styles.enligne}>
          <button type="submit" className="bouton">Enregistrer</button>
          {!p.vendue ? (sur
            ? <button type="button" className={`bouton ${styles.danger}`} onClick={() => void enregistrer((db) => db.from("boutique_products").delete().eq("id", p.id), "Pièce supprimée.").then((ok) => ok && fermer())}>Oui, supprimer pour toujours</button>
            : <button type="button" className="bouton bouton--sombre" onClick={() => setSur(true)}>Supprimer</button>) : null}
        </div>
      </form>
    </>
  );
}
