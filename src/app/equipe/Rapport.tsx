"use client";
import { useEffect, useState } from "react";
import { Logo } from "@/components/Logo";
import { nomPiece, prix } from "@/lib/format";
import { useAtelier } from "./atelier";
import { MOYENS, PAYEES, type ClientA, type Ventes } from "./types";
import equipe from "./facture.module.css";

const GROUPES: Record<string, string> = { fidele: "Fidèles", regulier: "Réguliers", nouveau: "Nouveaux", endormi: "Endormis", curieux: "Curieux, sans achat" };
type Ligne = [string, string];
/** Additionne par nom, du plus grand au plus petit. */
const compter = (l: [string, number][]) => [...l.reduce((m, [k, n]) => m.set(k, (m.get(k) ?? 0) + n), new Map<string, number>())].sort((x, y) => y[1] - x[1]);

/** Le rapport d'un mois, à imprimer ou à garder en PDF. Les ventes comptent au mois de la commande, une fois payée. */
export function Rapport({ mois, nom, v, fermer }: { mois: string; nom: string; v: Ventes; fermer: () => void }) {
  const { a, db, role } = useAtelier();
  const [clients, setClients] = useState<ClientA[]>([]);
  useEffect(() => { if (role !== "compta") void db.rpc("boutique_clients", { p_recherche: "" }).then(({ data }) => setClients((data as ClientA[] | null) ?? [])); }, [db, role]);

  const avant = new Date(Date.UTC(Number(mois.slice(0, 4)), Number(mois.slice(5)) - 2, 15)).toISOString().slice(0, 7);
  const payees = (m: string) => v.commandes.filter((c) => PAYEES.includes(c.status) && c.created_at.startsWith(m));
  const [ici, hier] = [payees(mois), payees(avant)];
  const total = (l: typeof ici) => l.reduce((n, c) => n + c.total_xof, 0);
  const lignes = ici.flatMap((c) => c.lignes);
  const archetypeDe = new Map(a.pieces.map((p) => [p.name, a.archetypes.find((x) => x.slug === p.archetype_slug)?.name ?? "Sans archétype"]));
  const depenses = v.depenses.filter((d) => d.spent_on.startsWith(mois));
  const sorti = depenses.reduce((n, d) => n + d.amount_xof, 0);
  const frais = ici.flatMap((c) => c.paiements).reduce((n, p) => n + p.frais, 0);
  const nombres = (l: [string, number][], max = 8): Ligne[] => compter(l).slice(0, max).map(([k, n]) => [k, String(n)]);
  const sommes = (l: [string, number][]): Ligne[] => compter(l).map(([k, n]) => [k, prix(n)]);
  const blocs: [string, Ligne[]][] = [
    ["Ventes", [["Chiffre d'affaires", prix(total(ici))], ["Le mois d'avant", prix(total(hier))], ["Commandes payées", String(ici.length)], ["Panier moyen", prix(ici.length ? Math.round(total(ici) / ici.length) : 0)], ["Dépenses", prix(sorti)], ["Frais de paiement", prix(frais)], ["Ce qui reste", prix(total(ici) - sorti - frais)]]],
    ["Pièces les plus vendues", nombres(lignes.map((l) => [nomPiece(l.titre).nom, l.qty]))],
    ["Archétypes", nombres(lignes.map((l) => [archetypeDe.get(l.titre) ?? "Sans archétype", l.qty]), 12)],
    ["Tailles", nombres(lignes.map((l) => [l.surMesure ? "Sur mesure" : l.taille, l.qty]))],
    ["Moyens de paiement", sommes(ici.flatMap((c) => c.paiements.map((p): [string, number] => [MOYENS[p.moyen], p.montant])))],
    ["D'où viennent les commandes", sommes(ici.map((c) => [a.liens.find((l) => l.code === c.source)?.nom ?? (c.source || "Sans lien suivi"), c.total_xof]))],
    ["Dépenses par catégorie", sommes(depenses.map((d) => [d.category, d.amount_xof]))],
    ["Clients aujourd'hui", nombres(clients.map((c) => [GROUPES[c.groupe] ?? c.groupe, 1]))],
  ];
  return (
    <>
      <div className={equipe.outils}>
        <button type="button" className="bouton" onClick={() => window.print()}>Imprimer ou garder en PDF</button>
        <button type="button" className="bouton bouton--sombre" onClick={fermer}>Revenir à la compta</button>
      </div>
      <article className={equipe.facture} data-imprimer="">
        <header><Logo /><div><h1>Rapport</h1><p>{nom.charAt(0).toUpperCase() + nom.slice(1)}</p></div></header>
        <div className={equipe.blocs}>
          {blocs.filter(([, l]) => l.length).map(([titre, l]) => <section key={titre}><h2>{titre}</h2><dl>{l.map(([k, n]) => <div key={k}><dt>{k}</dt><dd>{n}</dd></div>)}</dl></section>)}
        </div>
      </article>
    </>
  );
}
