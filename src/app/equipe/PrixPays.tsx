"use client";
import { useCallback, useEffect, useState } from "react";
import { messageErreur } from "@/lib/erreurs";
import { nomPiece, prix } from "@/lib/format";
import { dansLaMonnaie, DEVISES, nomDuPays, PAYS, prixDuPays, UNION_EUROPEENNE, type RegleDePrix } from "@/lib/prix";
import { useAtelier } from "./atelier";
import styles from "./equipe.module.css";

type Regle = RegleDePrix & { actif: boolean };

/** Le prix d'une pièce reste celui du Sénégal. Ici, l'admin dit ce que les autres pays paient en plus, et dans quelle monnaie. */
export function PrixPays() {
  const { db, a, dire, enregistrer } = useAtelier();
  const [regles, setRegles] = useState<Regle[] | null>(null);
  const [nom, setNom] = useState("");
  const relire = useCallback(async () => {
    const { data, error } = await db.from("boutique_prix_pays").select("*").order("created_at");
    if (error) dire(messageErreur(error)); else setRegles((data as (Regle & { taux: number | string })[]).map((r) => ({ ...r, taux: Number(r.taux), valeur: Number(r.valeur), arrondi: Number(r.arrondi) })));
  }, [db, dire]);
  useEffect(() => { void relire(); }, [relire]);
  if (!regles) return <h1>Prix par pays</h1>;
  const exemples = [...a.pieces.filter((p) => p.published && p.variantes.length)].sort((x, y) => x.variantes[0].price_xof - y.variantes[0].price_xof);
  const montres = [exemples[0], exemples[Math.floor(exemples.length / 2)], exemples.at(-1)].filter((p, i, l) => p && l.indexOf(p) === i).map((p) => ({ nom: nomPiece(p!.name).nom, xof: p!.variantes[0].price_xof }));
  const pris = (id: string) => new Set(regles.filter((r) => r.id !== id).flatMap((r) => r.pays));
  const rangees = [...regles.filter((r) => r.pays.length), ...regles.filter((r) => !r.pays.length)];
  return (
    <>
      <h1>Prix par pays</h1>
      <p className={styles.dit}>Au Sénégal, le prix est celui de la pièce. Ailleurs, le site ajoute ce que tu écris ici, sur chaque pièce. La livraison se paie en plus.</p>
      <form className={styles.rang} onSubmit={async (e) => {
        e.preventDefault();
        const premier = PAYS.find(([, n]) => n.toLowerCase() === nom.trim().toLowerCase())?.[0];
        const pays = nom.trim().toLowerCase() === "union européenne" ? UNION_EUROPEENNE : premier ? [premier] : [];
        if (!pays.length) { dire("Choisis un pays de la liste."); return; }
        const libres = pays.filter((c) => !pris("").has(c));
        if (!libres.length) { dire("Ce pays a déjà son prix, plus bas."); return; }
        if (await enregistrer((d) => d.from("boutique_prix_pays").insert({ nom: nom.trim(), pays: libres, valeur: 70 }), "Ajouté. Règle maintenant le montant.")) { setNom(""); await relire(); }
      }}>
        <label className="champ"><span>Donner son prix à un pays</span><input list="pays" value={nom} onChange={(e) => setNom(e.target.value)} placeholder="France" /></label>
        <datalist id="pays"><option value="Union européenne" />{PAYS.map(([c, n]) => <option key={c} value={n} />)}</datalist>
        <button type="submit" className="bouton" disabled={!nom.trim()}>Ajouter</button>
      </form>
      {rangees.map((r) => <Fiche key={`${r.id}${r.pays.length}`} r={r} exemples={montres} pris={pris(r.id)} relire={relire} />)}
    </>
  );
}

function Fiche({ r, exemples, pris, relire }: { r: Regle; exemples: { nom: string; xof: number }[]; pris: Set<string>; relire: () => Promise<void> }) {
  const { enregistrer } = useAtelier();
  const [f, setF] = useState({ nom: r.nom, devise: r.devise, taux: String(r.taux).replace(".", ","), mode: r.mode, valeur: String(r.valeur).replace(".", ","), arrondi: String(r.arrondi) });
  const [pays, setPays] = useState(r.pays);
  const nombre = (t: string) => (/^\d+([.,]\d+)?$/.test(t.trim()) ? Number(t.trim().replace(",", ".")) : NaN);
  const neuf = { devise: f.devise, taux: nombre(f.taux), mode: f.mode, valeur: nombre(f.valeur), arrondi: Number(f.arrondi) };
  const bon = neuf.taux > 0 && neuf.valeur >= 0 && f.nom.trim().length > 1;
  const reste = !r.pays.length;
  const fixe = f.devise === "EUR" || f.devise === "XOF"; // l'euro et le FCFA ont un taux fixe
  const garder = async (x: Record<string, unknown>, ok: string) => { if (await enregistrer((d) => d.from("boutique_prix_pays").update(x).eq("id", r.id), ok)) await relire(); };
  return (
    <form className={styles.question} onSubmit={(e) => { e.preventDefault(); void garder({ ...neuf, nom: f.nom.trim(), ...(reste ? {} : { pays }) }, `${f.nom} : prix enregistrés.`); }}>
      <h2 className={styles.nompays}>{reste ? "Tous les autres pays" : r.nom}{r.actif ? "" : ", arrêté"}</h2>
      {reste ? null : (
        <>
          <p>{pays.map((c) => <button key={c} type="button" className={styles.puce} onClick={() => setPays(pays.filter((x) => x !== c))} disabled={pays.length === 1} aria-label={`Retirer ${nomDuPays(c)}`}>{nomDuPays(c)}{pays.length > 1 ? " ×" : ""}</button>)}</p>
          <div className={styles.rang}>
            <label className="champ"><span>Nom du groupe</span><input value={f.nom} maxLength={60} onChange={(e) => setF({ ...f, nom: e.target.value })} /></label>
            <label className="champ"><span>Ajouter un pays à ce groupe</span><select value="" onChange={(e) => setPays([...pays, e.target.value])}><option value="">Choisir</option>{PAYS.filter(([c]) => !pays.includes(c) && !pris.has(c)).map(([c, n]) => <option key={c} value={c}>{n}</option>)}</select></label>
          </div>
        </>
      )}
      <div className={styles.rang}>
        <label className="champ"><span>En plus sur chaque pièce</span><input inputMode="decimal" value={f.valeur} maxLength={8} onChange={(e) => setF({ ...f, valeur: e.target.value })} /></label>
        <label className="champ"><span>C&apos;est</span><select value={f.mode} onChange={(e) => setF({ ...f, mode: e.target.value as Regle["mode"] })}><option value="montant">Un montant, en {f.devise === "XOF" ? "FCFA" : DEVISES[f.devise].nom.toLowerCase()}</option><option value="pourcent">Un pourcentage</option></select></label>
        <label className="champ"><span>Monnaie affichée</span><select value={f.devise} onChange={(e) => setF({ ...f, devise: e.target.value, taux: String(DEVISES[e.target.value].taux).replace(".", ","), arrondi: e.target.value === "XOF" ? "500" : "1" })}>{Object.entries(DEVISES).map(([k, d]) => <option key={k} value={k}>{d.nom}</option>)}</select></label>
        {fixe ? null : <label className="champ"><span>1 {DEVISES[f.devise].nom.toLowerCase()} vaut, en FCFA</span><input inputMode="decimal" value={f.taux} maxLength={9} onChange={(e) => setF({ ...f, taux: e.target.value })} /></label>}
        <label className="champ"><span>Arrondir au dessus à</span><select value={f.arrondi} onChange={(e) => setF({ ...f, arrondi: e.target.value })}>{["1", "5", "10", "100", "500", "1000"].map((x) => <option key={x}>{x}</option>)}</select></label>
      </div>
      {fixe ? null : <p className={styles.dit}>Ce taux change tous les jours. Vérifie le avant d&apos;enregistrer, puis de temps en temps.</p>}
      {bon ? <ul className={styles.liste}>{exemples.map((x) => <li key={x.nom}><span>{x.nom}, {prix(x.xof)} au Sénégal</span><b>{dansLaMonnaie(prixDuPays(x.xof, neuf), neuf)}</b></li>)}</ul> : <p className="message message--erreur">Écris un nombre.</p>}
      <div className={styles.enligne}>
        <button type="submit" className="bouton" disabled={!bon}>Enregistrer</button>
        <button type="button" className="bouton bouton--sombre" onClick={() => void garder({ actif: !r.actif }, r.actif ? "Arrêté : ces pays voient les prix du Sénégal." : "Remis en marche.")}>{r.actif ? "Arrêter" : "Remettre"}</button>
        {reste ? null : <button type="button" className="bouton bouton--sombre" onClick={async () => { if (await enregistrer((d) => d.from("boutique_prix_pays").delete().eq("id", r.id), `${r.nom} suit maintenant « Tous les autres pays ».`)) await relire(); }}>Supprimer</button>}
      </div>
    </form>
  );
}
