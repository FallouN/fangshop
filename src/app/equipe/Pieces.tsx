"use client";
import { useMemo, useState } from "react";
import Image from "next/image";
import { nomPiece, photo, prix } from "@/lib/format";
import { useAtelier, useHaut } from "./atelier";
import { Album } from "./Album";
import { usePhotos } from "./Photos";
import { enMetres, metres } from "./Tissus";
import { Versions } from "./Versions";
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

const ZONES = [["poitrine", "Poitrine"], ["taille", "Taille"], ["hanches", "Hanches"], ["longueur", "Longueur"]] as const;
type LigneV = { id: string; label: string; prix: string; stock: Record<string, string> };

function Editeur({ p, fermer }: { p: PieceA; fermer: () => void }) {
  useHaut();
  const { a, enregistrer, dire } = useAtelier();
  const photos = usePhotos();
  const [f, setF] = useState({ name: p.name, description: p.description ?? "", material: p.material ?? "", chapter_id: p.chapter_id ?? "", archetype_slug: p.archetype_slug ?? "", made_to_order: p.made_to_order, sur_mesure: p.sur_mesure, prenom_ohaso: p.prenom_ohaso, essai: p.essai, sizes: p.sizes });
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

      <Album titre="Pièce seule, détourée" aide="En PNG sans fond. Dans la boutique, elle est posée sur son nom écrit en Ohaso, et la photo portée vient au toucher. Vide, la carte garde la photo portée." dossier={`pieces/${p.slug}`} max={1} valeur={p.decoupe ? [p.decoupe] : []} onChange={(l, m) => void enregistrer((db) => db.from("boutique_products").update({ decoupe: l[0] ?? null }).eq("id", p.id), m)} />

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
        <label className="case"><input type="checkbox" checked={f.essai} onChange={(e) => setF({ ...f, essai: e.target.checked })} /><span>Le client peut l&apos;essayer sur sa photo (la première photo de la pièce doit montrer une seule personne)</span></label>
        <div className={styles.enligne}>
          <button type="submit" className="bouton">Enregistrer</button>
          {!p.vendue ? (sur
            ? <button type="button" className={`bouton ${styles.danger}`} onClick={() => void enregistrer((db) => db.from("boutique_products").delete().eq("id", p.id), "Pièce supprimée.").then((ok) => ok && fermer())}>Oui, supprimer pour toujours</button>
            : <button type="button" className="bouton bouton--sombre" onClick={() => setSur(true)}>Supprimer</button>) : null}
        </div>
      </form>
      <MesuresPiece p={p} />
      <TissusPiece p={p} />
      <Versions objet="products" cle={p.id} resume={(v) => [v.name, v.description].filter(Boolean).join(". ")} apres={fermer} />
    </>
  );
}

/** Les vraies mesures de la pièce. Avec elles, le site dit la bonne taille et où la pièce sera ample. */
function MesuresPiece({ p }: { p: PieceA }) {
  const { enregistrer } = useAtelier();
  const [m, setM] = useState<Record<string, Record<string, string>>>(() => Object.fromEntries(p.sizes.map((t) => [t, Object.fromEntries(ZONES.map(([z]) => [z, enMetres(p.mesures[t]?.[z] ?? null)]))])));
  const faux = Object.values(m).some((x) => Object.values(x).some((v) => v.trim() && metres(v) === null));
  const propre = () => Object.fromEntries(Object.entries(m).map(([t, x]) => [t, Object.fromEntries(Object.entries(x).filter(([, v]) => v.trim()).map(([z, v]) => [z, metres(v)]))]).filter(([, x]) => Object.keys(x).length));
  if (!p.sizes.length) return null;
  return (
    <form className={styles.editeur} onSubmit={(e) => { e.preventDefault(); void enregistrer((db) => db.from("boutique_products").update({ mesures: propre() }).eq("id", p.id), "Mesures enregistrées."); }}>
      <h2>Mesures de la pièce</h2>
      <p className={styles.dit}>En centimètres, le tour complet : pose la pièce à plat, mesure d&apos;un bord à l&apos;autre et double. Vide, le site se sert du guide des tailles.</p>
      {p.sizes.map((t) => (
        <div key={t} className={styles.version}><b>{t}</b>
          {ZONES.map(([z, l]) => <label key={z} className="champ" data-stock=""><span>{l}</span><input inputMode="decimal" maxLength={5} value={m[t]?.[z] ?? ""} onChange={(e) => setM({ ...m, [t]: { ...m[t], [z]: e.target.value } })} aria-label={`${l} en ${t}`} /></label>)}
        </div>
      ))}
      <button type="submit" className="bouton bouton--sombre" disabled={faux}>Enregistrer les mesures</button>
    </form>
  );
}

type LigneT = { photos: boolean; metres: Record<string, string>; apercu: string | null };
/** Les tissus que le client peut choisir pour ce modèle, et ce que chaque taille consomme. */
function TissusPiece({ p }: { p: PieceA }) {
  const { a, enregistrer, dire } = useAtelier();
  const [l, setL] = useState<Record<string, LigneT>>(() => Object.fromEntries(p.tissus.map((x) => [x.fabric_id, { photos: x.is_shoot_fabric, apercu: x.preview_path, metres: Object.fromEntries(Object.entries(x.meters_per_size).map(([t, n]) => [t, enMetres(n)])) }])));
  if (!a.tissus.length) return <section><h2>Tissus au choix</h2><p className={styles.dit}>Ajoute d&apos;abord tes tissus dans l&apos;onglet Tissus.</p></section>;
  const maj = (id: string, x: Partial<LigneT>) => setL({ ...l, [id]: { ...l[id], ...x } });
  async function sauver(e: React.FormEvent) {
    e.preventDefault();
    if (Object.values(l).some((x) => Object.values(x.metres).some((v) => v.trim() && metres(v) === null))) { dire("Les mètres s'écrivent comme 2,5."); return; }
    const enleves = p.tissus.filter((x) => !l[x.fabric_id]).map((x) => x.fabric_id);
    await enregistrer(async (db) => [
      ...(enleves.length ? [await db.from("boutique_product_fabrics").delete().eq("product_id", p.id).in("fabric_id", enleves)] : []),
      ...(Object.keys(l).length ? [await db.from("boutique_product_fabrics").upsert(Object.entries(l).map(([id, x]) => ({ product_id: p.id, fabric_id: id, is_shoot_fabric: x.photos, preview_path: x.apercu, meters_per_size: Object.fromEntries(Object.entries(x.metres).filter(([, v]) => v.trim()).map(([t, v]) => [t, metres(v)])) })))] : []),
    ], "Tissus enregistrés.");
  }
  return (
    <form className={styles.editeur} onSubmit={sauver}>
      <h2>Tissus au choix</h2>
      <p className={styles.dit}>Sans tissu coché, le client ne choisit rien. Le stock compte les pièces déjà cousues dans le tissu des photos. Un autre tissu se coupe à la commande.</p>
      {a.tissus.map((t) => (
        <div key={t.id} className={styles.question}>
          <label className="case"><input type="checkbox" checked={Boolean(l[t.id])} onChange={(e) => { if (e.target.checked) setL({ ...l, [t.id]: { photos: !Object.keys(l).length, metres: {}, apercu: null } }); else { const x = { ...l }; delete x[t.id]; setL(x); } }} /><span><b>{t.name}</b>{t.available ? "" : ", indisponible"}</span></label>
          {l[t.id] ? <>
            <label className="case"><input type="checkbox" checked={l[t.id].photos} onChange={(e) => maj(t.id, { photos: e.target.checked })} /><span>C&apos;est le tissu des photos</span></label>
            <div className={styles.version}>{p.sizes.map((s) => <label key={s} className="champ" data-stock=""><span>{s}, m</span><input inputMode="decimal" maxLength={5} value={l[t.id].metres[s] ?? ""} onChange={(e) => maj(t.id, { metres: { ...l[t.id].metres, [s]: e.target.value } })} aria-label={`Mètres de ${t.name} en ${s}`} /></label>)}</div>
            {l[t.id].photos ? null : <Album titre="Aperçu dans ce tissu, si tu en as un" dossier={`pieces/${p.slug}`} max={1} valeur={l[t.id].apercu ? [l[t.id].apercu!] : []} onChange={(x) => maj(t.id, { apercu: x[0] ?? null })} />}
          </> : null}
        </div>
      ))}
      <button type="submit" className="bouton bouton--sombre">Enregistrer les tissus</button>
    </form>
  );
}
