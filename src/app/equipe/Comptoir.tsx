"use client";
import { useMemo, useRef, useState } from "react";
import Image from "next/image";
import { nomPiece, photo, prix } from "@/lib/format";
import { useAtelier } from "./atelier";
import { entier, MOYENS, wa, type PieceA } from "./types";
import styles from "./equipe.module.css";

type LigneC = { id: string; piece: PieceA; variante: string; taille: string; tissu: string; qty: number };
type Faite = { number: string; suivi: string; totalXof: number; telephone: string; emportee: boolean };
const VIDE = { telephone: "", nom: "", remise: "", moyen: "especes", recu: "", ref: "", note: "", jour: "" };
const MESURE = "À ses mesures";

/** Une vente faite à la boutique : le stock baisse, l'argent entre en compta, et la personne reçoit son suivi. */
export function Comptoir() {
  const { a, enregistrer, dire } = useAtelier();
  const [q, setQ] = useState("");
  const [lignes, setLignes] = useState<LigneC[]>([]);
  const [f, setF] = useState(VIDE);
  const [emportee, setEmportee] = useState(true);
  const [envoi, setEnvoi] = useState(false);
  const [faite, setFaite] = useState<Faite | null>(null);
  const cle = useRef<string | null>(null); // la même tant que la vente n'est pas passée : un deuxième appui ne vend pas deux fois

  const trouvees = useMemo(() => {
    const m = q.trim().toLowerCase();
    return m ? a.pieces.filter((p) => p.published && p.variantes.length && p.name.toLowerCase().includes(m)).slice(0, 8) : [];
  }, [a.pieces, q]);
  const prixDe = (l: LigneC) => l.piece.variantes.find((v) => v.label === l.variante)?.price_xof ?? 0;
  const sous = lignes.reduce((n, l) => n + prixDe(l) * l.qty, 0);
  const remise = f.remise.trim() ? entier(f.remise) : 0;
  const total = sous - (remise ?? 0);
  const mesure = lignes.some((l) => l.taille === MESURE);
  const part = emportee && !mesure;
  const recu = part ? total : f.recu.trim() ? entier(f.recu) : 0;
  const maj = (id: string, x: Partial<LigneC>) => setLignes((l) => l.map((y) => (y.id === id ? { ...y, ...x } : y)));

  function ajouter(p: PieceA) {
    const v = p.variantes.find((x) => x.is_default) ?? p.variantes[0];
    setLignes([...lignes, { id: crypto.randomUUID(), piece: p, variante: v.label, taille: "", tissu: p.tissus.find((t) => t.is_shoot_fabric)?.fabric_id ?? p.tissus[0]?.fabric_id ?? "", qty: 1 }]);
    setQ("");
  }
  async function vendre(e: React.FormEvent) {
    e.preventDefault();
    if (lignes.some((l) => !l.taille)) { dire("Choisis la taille de chaque pièce."); return; }
    if (remise === null || recu === null || total < 0 || recu > total) { dire("Vérifie la réduction et le montant reçu."); return; }
    cle.current ??= crypto.randomUUID();
    setEnvoi(true);
    let r: Omit<Faite, "telephone" | "emportee"> | null = null;
    const ok = await enregistrer(async (db) => {
      const x = await db.rpc("boutique_vendre", {
        p_cle: cle.current, p_client: { nom: f.nom, telephone: f.telephone }, p_moyen: f.moyen, p_recu: recu, p_ref: f.ref || null, p_remise: remise, p_emportee: part, p_note: f.note || null, p_jour: part ? null : f.jour || null,
        p_lines: lignes.map((l) => ({ slug: l.piece.slug, variant: l.variante, size: l.taille, surMesure: l.taille === MESURE, qty: l.qty, ...(l.tissu ? { tissu: l.tissu } : {}) })),
      });
      r = x.data as typeof r;
      // Un refus de la base annule la vente ; une coupure de réseau, non : on garde la clé pour réessayer.
      if (x.error?.code === "P0001") cle.current = null;
      return { error: x.error ? { code: "P0001", message: x.error.code === "P0001" ? x.error.message : "Le réseau a coupé. Appuie encore : la vente ne sera comptée qu'une fois." } : null };
    }, "Vente enregistrée.");
    setEnvoi(false);
    if (!ok || !r) return;
    setFaite({ ...(r as Omit<Faite, "telephone" | "emportee">), telephone: f.telephone, emportee: part });
    cle.current = null;
  }
  function recommencer() { setFaite(null); setLignes([]); setF(VIDE); setEmportee(true); }

  if (faite) {
    const lien = `${window.location.origin}/suivi/${faite.suivi}`;
    return (
      <>
        <h1>{faite.number}</h1>
        <p className={styles.somme}><b>{prix(faite.totalXof)}</b></p>
        <div className={styles.enligne}>
          {faite.telephone ? <a className="bouton" target="_blank" rel="noopener noreferrer" href={wa(faite.telephone, `Bonjour, ici FANG. Merci pour ton passage à la boutique. Ta commande ${faite.number} : ${lien}`)}>Envoyer le suivi sur WhatsApp</a> : null}
          <button type="button" className="bouton bouton--sombre" onClick={recommencer}>Nouvelle vente</button>
        </div>
      </>
    );
  }
  return (
    <>
      <h1>Comptoir</h1>
      <label className={`champ ${styles.cherche}`}><span>Ajouter une pièce</span><input type="search" value={q} onChange={(e) => setQ(e.target.value)} placeholder="Jant 11" /></label>
      {q.trim() ? trouvees.length ? <ul className={styles.pieces}>{trouvees.map((p) => <li key={p.id}><button type="button" onClick={() => ajouter(p)}>{p.images[0] ? <Image src={photo(p.images[0])} alt="" width={64} height={96} sizes="64px" /> : <i />}<span><b>{nomPiece(p.name).nom}</b>{prix((p.variantes.find((v) => v.is_default) ?? p.variantes[0]).price_xof)}</span></button></li>)}</ul> : <p className={styles.dit}>Aucune pièce en vente à ce nom.</p> : null}

      {lignes.length ? (
        <form className={styles.editeur} onSubmit={vendre}>
          <ul className={styles.liste}>{lignes.map((l) => {
            const v = l.piece.variantes.find((x) => x.label === l.variante);
            const reste = (t: string) => v?.stock.find((s) => s.size === t)?.qty;
            return (
              <li key={l.id}>
                <span><b>{nomPiece(l.piece.name).nom}</b>{prix(prixDe(l) * l.qty)}</span>
                <button type="button" className="bouton bouton--sombre" onClick={() => setLignes(lignes.filter((x) => x.id !== l.id))}>Retirer</button>
                <div className={`${styles.rang} ${styles.large}`}>
                  {l.piece.variantes.length > 1 ? <label className="champ"><span>Version</span><select value={l.variante} onChange={(e) => maj(l.id, { variante: e.target.value })}>{l.piece.variantes.map((x) => <option key={x.id}>{x.label}</option>)}</select></label> : null}
                  {l.piece.tissus.length ? <label className="champ"><span>Tissu</span><select value={l.tissu} onChange={(e) => maj(l.id, { tissu: e.target.value })}>{l.piece.tissus.map((t) => <option key={t.fabric_id} value={t.fabric_id}>{a.tissus.find((x) => x.id === t.fabric_id)?.name}</option>)}</select></label> : null}
                  <label className="champ"><span>Taille</span><select value={l.taille} onChange={(e) => maj(l.id, { taille: e.target.value })}><option value="">Choisir</option>{l.piece.sizes.map((t) => <option key={t} value={t}>{t}{reste(t) === undefined ? "" : `, ${reste(t)} en stock`}</option>)}{l.piece.sur_mesure ? <option>{MESURE}</option> : null}</select></label>
                  <label className="champ"><span>Combien</span><select value={l.qty} onChange={(e) => maj(l.id, { qty: Number(e.target.value) })}>{Array.from({ length: 10 }, (_, i) => <option key={i}>{i + 1}</option>)}</select></label>
                </div>
              </li>
            );
          })}</ul>

          {mesure ? null : <label className="case"><input type="checkbox" checked={emportee} onChange={(e) => setEmportee(e.target.checked)} /><span>La personne repart avec</span></label>}
          <fieldset className={styles.groupe}><legend>Client</legend>
            <label className="champ"><span>{part ? "WhatsApp, s'il veut ses points et son suivi" : "WhatsApp"}</span><input type="tel" value={f.telephone} onChange={(e) => setF({ ...f, telephone: e.target.value })} maxLength={20} placeholder="+221" /></label>
            <label className="champ"><span>Nom</span><input value={f.nom} onChange={(e) => setF({ ...f, nom: e.target.value })} maxLength={80} /></label>
          </fieldset>
          <fieldset className={styles.groupe}><legend>Paiement</legend>
            <label className="champ"><span>Moyen</span><select value={f.moyen} onChange={(e) => setF({ ...f, moyen: e.target.value })}>{Object.entries(MOYENS).filter(([k]) => k !== "whatsapp").map(([k, x]) => <option key={k} value={k}>{x}</option>)}</select></label>
            <label className="champ"><span>Réduction, FCFA</span><input inputMode="numeric" value={f.remise} onChange={(e) => setF({ ...f, remise: e.target.value })} placeholder="0" /></label>
            {part ? null : <label className="champ"><span>Reçu maintenant, FCFA</span><input inputMode="numeric" value={f.recu} onChange={(e) => setF({ ...f, recu: e.target.value })} placeholder="0" /></label>}
            <label className="champ"><span>{f.moyen === "especes" ? "Qui a reçu l'argent" : "Référence de la transaction"}</span><input value={f.ref} onChange={(e) => setF({ ...f, ref: e.target.value })} maxLength={80} /></label>
            {part ? null : <label className="champ"><span>Prête pour le</span><input type="date" value={f.jour} onChange={(e) => setF({ ...f, jour: e.target.value })} /></label>}
          </fieldset>
          <label className="champ"><span>Une note pour l&apos;atelier</span><input value={f.note} onChange={(e) => setF({ ...f, note: e.target.value })} maxLength={500} /></label>
          <p className={styles.somme}><b>{prix(Math.max(0, total))}</b>{!part && recu !== null && total - recu > 0 ? <span>reste {prix(total - recu)}</span> : null}</p>
          <button type="submit" className="bouton" disabled={envoi || (!part && !f.telephone.trim())}>{envoi ? "Un instant" : "Enregistrer la vente"}</button>
        </form>
      ) : null}
    </>
  );
}
