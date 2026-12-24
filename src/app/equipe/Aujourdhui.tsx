"use client";
import { useEffect, useState } from "react";
import { nomPiece, prix } from "@/lib/format";
import { messageErreur } from "@/lib/erreurs";
import { useAtelier } from "./atelier";
import styles from "./equipe.module.css";

type Ligne = { nom: string; qte: number };
type Tableau = {
  jour: number; semaine: number; mois: number; panierMoyen: number; enAttente: number; aPreparer: number; clients: number; depensesMois: number; fraisMois: number; pubMois: number; liensMois: number; cartes: number; cartesTotal: number;
  jours: { jour: string; total: number }[]; top: Ligne[]; archetypes: Ligne[]; tailles: Ligne[];
  stockBas: { nom: string; taille: string; reste: number }[]; envies: { nom: string; taille: string; qte: number }[]; seuilEnvies: number; aEncaisser: number; comptoirMois: number; rdvJour: number; retours: number;
};

export function Aujourdhui() {
  const { db, role, dire } = useAtelier();
  const [t, setT] = useState<Tableau | null>(null);
  useEffect(() => { void db.rpc("boutique_tableau").then(({ data, error }) => (error ? dire(messageErreur(error)) : setT(data as Tableau))); }, [db, dire]);
  if (!t) return <h1>Aujourd&apos;hui</h1>;

  const demandees = t.envies.filter((e) => e.qte >= t.seuilEnvies);
  const aFaire = [
    t.rdvJour && role !== "compta" ? <a key="r" href="#rendezvous">{t.rdvJour} rendez vous aujourd&apos;hui</a> : null,
    t.retours ? <a key="x" href="#commandes">{t.retours} retouche{t.retours > 1 ? "s" : ""} ou échange{t.retours > 1 ? "s" : ""} en cours</a> : null,
    t.enAttente ? <a key="a" href="#commandes">{t.enAttente} commande{t.enAttente > 1 ? "s" : ""} en attente de paiement</a> : null,
    t.aPreparer ? <a key="b" href="#commandes">{t.aPreparer} commande{t.aPreparer > 1 ? "s" : ""} à préparer</a> : null,
    ...t.stockBas.map((s) => <a key={`s${s.nom}${s.taille}`} href="#pieces">{nomPiece(s.nom).nom} en {s.taille} : {s.reste === 0 ? "épuisée" : `il en reste ${s.reste}`}</a>),
    ...demandees.map((e) => <a key={`e${e.nom}${e.taille}`} href="#vendre">{nomPiece(e.nom).nom} en {e.taille} : {e.qte} personnes la veulent</a>),
  ].filter(Boolean);

  return (
    <>
      <h1>Aujourd&apos;hui</h1>
      <div className={styles.chiffres}>
        <p><span>Aujourd&apos;hui</span><b>{prix(t.jour)}</b></p>
        <p><span>7 jours</span><b>{prix(t.semaine)}</b></p>
        <p><span>Ce mois</span><b>{prix(t.mois)}</b></p>
        {t.comptoirMois ? <p><span>Dont à la boutique, ce mois</span><b>{prix(t.comptoirMois)}</b></p> : null}
        {t.aEncaisser ? <p><span>Reste à encaisser sur les commandes en cours</span><b>{prix(t.aEncaisser)}</b></p> : null}
        <p><span>Panier moyen</span><b>{prix(t.panierMoyen)}</b></p>
        {role !== "cm" ? <p><span>Reste ce mois, dépenses et frais retirés</span><b>{prix(t.mois - t.depensesMois - t.fraisMois)}</b></p> : null}
        <p><span>Clients</span><b>{t.clients}</b></p>
        {t.pubMois || t.liensMois ? <p><span>Vendu par tes liens ce mois, pour {prix(t.pubMois)} de pub</span><b>{prix(t.liensMois)}</b></p> : null}
        {t.cartes ? <p><span>{t.cartes} carte{t.cartes > 1 ? "s" : ""} FANG</span><b>{prix(t.cartesTotal)}</b></p> : null}
      </div>
      <h2>À faire</h2>
      {aFaire.length ? <ul className={styles.afaire}>{aFaire.map((x, i) => <li key={i}>{x}</li>)}</ul> : <p className={styles.dit}>Rien en attente.</p>}
      <Barres jours={t.jours} />
      <div className={styles.trois}>
        <Liste titre="Pièces les plus vendues" lignes={t.top.map((x) => ({ ...x, nom: nomPiece(x.nom).nom }))} />
        <Liste titre="Archétypes" lignes={t.archetypes} />
        <Liste titre="Tailles" lignes={t.tailles} />
      </div>
    </>
  );
}

function Liste({ titre, lignes }: { titre: string; lignes: Ligne[] }) {
  return <section><h2>{titre}</h2>{lignes.length ? <ul className={styles.liste}>{lignes.map((l) => <li key={l.nom}><span>{l.nom}</span><b>{l.qte}</b></li>)}</ul> : <p className={styles.dit}>Pas encore de vente payée.</p>}</section>;
}

/** Ventes payées des 30 derniers jours : une barre par jour, le détail au survol, au doigt ou au clavier. */
function Barres({ jours }: { jours: Tableau["jours"] }) {
  const [vu, setVu] = useState<number | null>(null);
  const max = Math.max(...jours.map((j) => j.total));
  if (max === 0) return null;
  const date = (d: string) => new Date(`${d}T12:00:00Z`).toLocaleDateString("fr-FR", { weekday: "short", day: "numeric", month: "short" });
  const j = vu === null ? null : jours[vu];
  return (
    <section>
      <h2>Ventes payées, 30 jours</h2>
      <p className={styles.lecture} aria-live="polite">{j ? `${date(j.jour)} : ${prix(j.total)}` : `Meilleur jour : ${prix(max)}, ${date(jours[jours.findIndex((x) => x.total === max)].jour)}`}</p>
      <div className={styles.barres} onPointerLeave={() => setVu(null)}>
        {jours.map((x, i) => (
          <button key={x.jour} type="button" onPointerEnter={() => setVu(i)} onFocus={() => setVu(i)} onBlur={() => setVu(null)} aria-label={`${date(x.jour)}, ${prix(x.total)}`} data-vu={vu === i || undefined}>
            <span style={{ height: `${(x.total / max) * 100}%` }} />
          </button>
        ))}
      </div>
      <p className={styles.axe}><span>{date(jours[0].jour)}</span><span>{date(jours[jours.length - 1].jour)}</span></p>
    </section>
  );
}
