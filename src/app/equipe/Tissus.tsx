"use client";
import { useState } from "react";
import Image from "next/image";
import { nomPiece, photo } from "@/lib/format";
import { useAtelier, useHaut } from "./atelier";
import { Album } from "./Album";
import type { TissuA } from "./types";
import styles from "./equipe.module.css";

/** Un nombre de mètres tapé à la française : « 2,5 ». Vide : pas compté. */
export const metres = (s: string): number | null => (/^\d{1,5}([.,]\d{1,2})?$/.test(s.trim()) ? Number(s.trim().replace(",", ".")) : null);
export const enMetres = (n: number | null) => (n === null ? "" : String(n).replace(".", ","));

/** Une fiche par tissu. Le métrage baisse à chaque commande payée, et le tissu sort des choix quand il n'en reste plus assez. */
export function Tissus() {
  const { a, enregistrer } = useAtelier();
  const [ouvert, setOuvert] = useState<string | null>(null);
  const [nom, setNom] = useState("");
  const t = a.tissus.find((x) => x.id === ouvert);
  if (t) return <Editeur key={t.id} t={t} fermer={() => setOuvert(null)} />;
  return (
    <>
      <h1>Tissus</h1>
      <p className={styles.dit}>Crée tes tissus ici, puis choisis dans chaque pièce ceux que le client peut prendre.</p>
      <form className={styles.nouvelle} onSubmit={async (e) => {
        e.preventDefault();
        const id = crypto.randomUUID();
        if (await enregistrer((db) => db.from("boutique_fabrics").insert({ id, name: nom.trim() }), "Tissu ajouté.")) { setNom(""); setOuvert(id); }
      }}>
        <h2>Ajouter un tissu</h2>
        <label className="champ"><span>Nom</span><input value={nom} onChange={(e) => setNom(e.target.value)} maxLength={60} /></label>
        <button type="submit" className="bouton" disabled={nom.trim().length < 2}>Ajouter</button>
      </form>
      <ul className={styles.pieces}>
        {a.tissus.map((x) => <li key={x.id}><button type="button" onClick={() => setOuvert(x.id)}>{x.photo_path ? <Image src={photo(x.photo_path)} alt="" width={64} height={96} sizes="64px" /> : <i />}<span><b>{x.name}</b>{!x.available ? "Indisponible" : x.meters_in_stock === null ? "Pas compté" : `${enMetres(x.meters_in_stock)} m`}</span></button></li>)}
      </ul>
    </>
  );
}

function Editeur({ t, fermer }: { t: TissuA; fermer: () => void }) {
  useHaut();
  const { a, enregistrer } = useAtelier();
  const [f, setF] = useState({ name: t.name, material: t.material ?? "", stock: enMetres(t.meters_in_stock), available: t.available });
  const [sur, setSur] = useState(false);
  const pieces = a.pieces.filter((p) => p.tissus.some((x) => x.fabric_id === t.id));
  const faux = f.stock.trim() !== "" && metres(f.stock) === null;
  const maj = (x: Record<string, unknown>, ok: string) => enregistrer((db) => db.from("boutique_fabrics").update(x).eq("id", t.id), ok);
  return (
    <>
      <button type="button" className={styles.retour} onClick={fermer}>Tous les tissus</button>
      <h1>{t.name}</h1>
      <Album titre="Photo du tissu" aide="De près, à la lumière du jour." dossier="tissus" max={1} valeur={t.photo_path ? [t.photo_path] : []} onChange={(l, m) => void maj({ photo_path: l[0] ?? null }, m)} />
      <form className={styles.editeur} onSubmit={(e) => { e.preventDefault(); void maj({ name: f.name.trim(), material: f.material.trim() || null, meters_in_stock: metres(f.stock), available: f.available }, "Tissu enregistré."); }}>
        <div className={styles.trois}>
          <label className="champ"><span>Nom</span><input value={f.name} onChange={(e) => setF({ ...f, name: e.target.value })} maxLength={60} required minLength={2} /></label>
          <label className="champ"><span>Matière</span><input value={f.material} onChange={(e) => setF({ ...f, material: e.target.value })} maxLength={80} /></label>
          <label className="champ"><span>Mètres en stock (vide : pas compté)</span><input inputMode="decimal" value={f.stock} onChange={(e) => setF({ ...f, stock: e.target.value })} aria-invalid={faux} maxLength={8} /></label>
        </div>
        <label className="case"><input type="checkbox" checked={f.available} onChange={(e) => setF({ ...f, available: e.target.checked })} /><span>Disponible</span></label>
        <p className={styles.dit}>{pieces.length ? `Proposé sur ${pieces.map((p) => nomPiece(p.name).nom).join(", ")}.` : "Aucune pièce ne le propose encore."}</p>
        <div className={styles.enligne}>
          <button type="submit" className="bouton" disabled={faux}>Enregistrer</button>
          {sur ? <button type="button" className={`bouton ${styles.danger}`} onClick={() => void enregistrer((db) => db.from("boutique_fabrics").delete().eq("id", t.id), "Tissu supprimé.").then((ok) => ok && fermer())}>Oui, supprimer</button> : <button type="button" className="bouton bouton--sombre" onClick={() => setSur(true)}>Supprimer</button>}
        </div>
      </form>
    </>
  );
}
