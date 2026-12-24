"use client";
import { useMemo, useState } from "react";
import { prix } from "@/lib/format";
import { useAtelier } from "./atelier";
import { Rapport } from "./Rapport";
import { useVentes } from "./useVentes";
import { entier, jour, MOYENS, telechargerCsv } from "./types";
import styles from "./equipe.module.css";

const CATEGORIES = ["tissus", "salaires", "loyer", "pub", "livraison", "matériel", "autre"];
const mois = (d: string) => d.slice(0, 7);
const nomMois = (m: string) => new Date(`${m}-15T12:00:00Z`).toLocaleDateString("fr-FR", { month: "long", year: "numeric" });

export function Compta() {
  const { enregistrer } = useAtelier();
  const v = useVentes();
  const ceMois = new Date().toISOString().slice(0, 7);
  const [m, setM] = useState(ceMois);
  const [rapport, setRapport] = useState(false);
  const [f, setF] = useState({ jour: new Date().toISOString().slice(0, 10), categorie: "tissus", label: "", montant: "" });

  const tous = useMemo(() => (v?.commandes ?? []).flatMap((c) => c.paiements.map((p) => ({ ...p, c }))).sort((x, y) => y.date.localeCompare(x.date)), [v]);
  const liste = [...new Set([ceMois, ...tous.map((p) => mois(p.date)), ...(v?.depenses ?? []).map((d) => mois(d.spent_on))])].sort().reverse();
  const paiements = tous.filter((p) => !m || mois(p.date) === m);
  const depenses = (v?.depenses ?? []).filter((d) => !m || mois(d.spent_on) === m);
  const somme = (l: number[]) => l.reduce((a, b) => a + b, 0);
  const rendu = somme(paiements.filter((p) => p.c.status === "remboursee").map((p) => p.montant));
  const recu = somme(paiements.map((p) => p.montant)) - rendu;
  const frais = somme(paiements.map((p) => p.frais));
  const sorti = somme(depenses.map((d) => d.amount_xof));

  if (rapport && v && m) return <Rapport mois={m} nom={nomMois(m)} v={v} fermer={() => setRapport(false)} />;
  return (
    <>
      <h1>Compta</h1>
      <div className={styles.enligne}>
        <label className="champ"><span>Mois</span><select value={m} onChange={(e) => setM(e.target.value)}>{liste.map((x) => <option key={x} value={x}>{nomMois(x)}</option>)}<option value="">Depuis le début</option></select></label>
        <button type="button" className="bouton bouton--sombre" onClick={() => telechargerCsv(`ventes-fang-${m || "tout"}`, [["Date", "Commande", "Vendue", "Client", "Pièces", "Moyen", "Référence", "Reçu", "Frais", "Livraison", "Réduction", "Total commande", "Statut"], ...paiements.map((p) => [jour(p.date), p.c.number, p.c.canal === "comptoir" ? "Boutique" : "Site", p.c.client ?? p.c.shipping_address?.nom, p.c.lignes.map((l) => `${l.qty} ${l.titre}`).join(", "), MOYENS[p.moyen], p.ref, p.montant, p.frais, p.c.shipping_xof, p.c.discount_xof, p.c.total_xof, p.c.status])])}>Ventes pour Excel</button>
        <button type="button" className="bouton bouton--sombre" onClick={() => telechargerCsv(`depenses-fang-${m || "tout"}`, [["Date", "Catégorie", "Détail", "Montant"], ...depenses.map((d) => [jour(d.spent_on), d.category, d.label, d.amount_xof])])}>Dépenses pour Excel</button>
        {m ? <button type="button" className="bouton" onClick={() => setRapport(true)}>Rapport du mois</button> : null}
      </div>
      <div className={styles.chiffres}>
        <p><span>Reçu</span><b>{prix(recu)}</b></p><p><span>Frais Wave, Orange Money, carte</span><b>{prix(frais)}</b></p><p><span>Dépenses</span><b>{prix(sorti)}</b></p><p><span>Ce qui reste</span><b>{prix(recu - frais - sorti)}</b></p>
      </div>

      <h2>Noter une dépense</h2>
      <form className={styles.rang} onSubmit={async (e) => { e.preventDefault(); if (await enregistrer((db) => db.from("boutique_expenses").insert({ spent_on: f.jour, category: f.categorie, label: f.label.trim(), amount_xof: entier(f.montant) }), "Dépense notée.")) setF({ ...f, label: "", montant: "" }); }}>
        <label className="champ"><span>Date</span><input type="date" value={f.jour} onChange={(e) => setF({ ...f, jour: e.target.value })} /></label>
        <label className="champ"><span>Catégorie</span><select value={f.categorie} onChange={(e) => setF({ ...f, categorie: e.target.value })}>{CATEGORIES.map((c) => <option key={c}>{c}</option>)}</select></label>
        <label className="champ"><span>Détail</span><input value={f.label} onChange={(e) => setF({ ...f, label: e.target.value })} maxLength={120} /></label>
        <label className="champ"><span>Montant, FCFA</span><input inputMode="numeric" value={f.montant} onChange={(e) => setF({ ...f, montant: e.target.value })} /></label>
        <button type="submit" className="bouton" disabled={!f.label.trim() || !entier(f.montant) || !f.jour}>Noter</button>
      </form>

      <div className={styles.deux}>
        <section><h2>Reçu</h2>{paiements.length ? <ul className={styles.liste}>{paiements.map((p) => <li key={p.moyen + p.ref}><span><b>{p.c.number}, {p.c.client ?? p.c.shipping_address?.nom}</b>{jour(p.date)}, {MOYENS[p.moyen]}, {p.ref}{p.c.status === "remboursee" ? ", remboursé" : ""}</span><b>{prix(p.montant)}</b></li>)}</ul> : <p className={styles.dit}>Aucun paiement enregistré.</p>}</section>
        <section><h2>Dépenses</h2>{depenses.length ? <ul className={styles.liste}>{depenses.map((d) => <li key={d.id}><span><b>{d.label}</b>{jour(d.spent_on)}, {d.category}</span><b>{prix(d.amount_xof)}</b><button type="button" className="bouton bouton--sombre" onClick={() => void enregistrer((db) => db.from("boutique_expenses").delete().eq("id", d.id), "Dépense retirée.")}>Retirer</button></li>)}</ul> : <p className={styles.dit}>Aucune dépense notée.</p>}</section>
      </div>
    </>
  );
}
