"use client";
import { useCallback, useEffect, useMemo, useState } from "react";
import { prix } from "@/lib/format";
import { messageErreur } from "@/lib/erreurs";
import { useAtelier } from "./atelier";
import { FicheMesures } from "@/components/FicheMesures";
import { lireMesures, manquantes, MESURES, nommer } from "@/lib/mesures";
import { jour, telComplet, telechargerCsv, wa, type ClientA } from "./types";
import styles from "./equipe.module.css";

const GROUPES: [string, string, string][] = [["", "Tous", ""], ["fidele", "Fidèles", "trois achats ou plus"], ["regulier", "Réguliers", "deux achats"], ["nouveau", "Nouveaux", "un achat"], ["endormi", "Endormis", "rien depuis six mois"], ["curieux", "Curieux", "un compte, pas d'achat"], ["diaspora", "Diaspora", "un numéro hors du Sénégal"]];
/** Un numéro écrit avec un indicatif, et ce n'est pas le 221. */
const horsSenegal = (tel: string | null) => { const n = (tel ?? "").replace(/[^\d+]/g, "").replace(/^00/, "+"); return n.startsWith("+") && !n.startsWith("+221"); };
const dansGroupe = (c: ClientA, g: string) => !g || (g === "diaspora" ? horsSenegal(c.telephone) : c.groupe === g);

export function Clients() {
  const { db, a, role, dire, enregistrer } = useAtelier();
  const [tous, setTous] = useState<ClientA[] | null>(null);
  const [q, setQ] = useState("");
  const [groupe, setGroupe] = useState("");
  const [accord, setAccord] = useState(false);
  const [mot, setMot] = useState("");
  const [fiche, setFiche] = useState<string | null>(null);
  const [neuf, setNeuf] = useState({ nom: "", telephone: "" });
  const [pts, setPts] = useState<{ id: string; n: string; raison: string } | null>(null);

  const relire = useCallback(async () => {
    const { data, error } = await db.rpc("boutique_clients", { p_recherche: "" });
    if (error) dire(messageErreur(error)); else setTous(data as ClientA[]);
  }, [db, dire]);
  useEffect(() => { void relire(); }, [relire]);

  const liste = useMemo(() => {
    const m = q.trim().toLowerCase();
    return (tous ?? []).filter((c) => dansGroupe(c, groupe) && (!accord || c.messages) && (!m || [c.nom, c.telephone, c.email].some((x) => x?.toLowerCase().includes(m))));
  }, [tous, q, groupe, accord]);
  // Une fiche ouverte à la boutique et un compte créé après, avec le même numéro : l'équipe peut les réunir.
  const memes = (c: ClientA) => (c.compte && c.telephone ? (tous ?? []).filter((x) => !x.compte && x.telephone && telComplet(x.telephone) === telComplet(c.telephone!)) : []);
  const nomArch = (s: string | null) => a.archetypes.find((x) => x.slug === s)?.name ?? "";

  return (
    <>
      <h1>Clients</h1>
      <nav className={styles.choix} aria-label="Groupe">{GROUPES.map(([id, l, d]) => <button key={id} type="button" aria-pressed={groupe === id} title={d} onClick={() => setGroupe(id)}>{l}, {(tous ?? []).filter((c) => dansGroupe(c, id)).length}</button>)}</nav>
      <div className={styles.enligne}>
        <label className="champ"><span>Nom, téléphone ou mail</span><input type="search" value={q} onChange={(e) => setQ(e.target.value)} /></label>
        <button type="button" className="bouton bouton--sombre" onClick={() => telechargerCsv("clients-fang", [["Nom", "Téléphone", "Mail", "Archétype", "Groupe", "Commandes", "Total FCFA", "Dernière commande", "Points", "Accepte les messages", "Tailles", ...MESURES.map((x) => x.nom)], ...liste.map((c) => [c.nom, c.telephone, c.email, nomArch(c.archetype), c.groupe, c.commandes, c.total, c.derniere ? jour(c.derniere) : "", c.points, c.messages ? "oui" : "non", c.tailles, ...MESURES.map((x) => c.mesures?.cm[x.cle])])])}>Exporter pour Excel</button>
      </div>
      <label className="case"><input type="checkbox" checked={accord} onChange={(e) => setAccord(e.target.checked)} /><span>Seulement ceux qui acceptent de recevoir des messages</span></label>
      <label className="champ"><span>Message à envoyer aux clients qui l&apos;acceptent. {"{prenom}"} devient leur prénom</span><textarea rows={2} value={mot} onChange={(e) => setMot(e.target.value)} placeholder="Bonjour {prenom}, le nouveau chapitre ouvre vendredi." /></label>
      <form className={styles.rang} onSubmit={async (e) => {
        e.preventDefault();
        let id: string | null = null;
        if (await enregistrer(async (d) => { const r = await d.rpc("boutique_client_ajouter", { p_nom: neuf.nom, p_telephone: neuf.telephone }); id = r.data as string | null; return r; }, "Fiche ouverte. Tu peux noter ses mesures.")) {
          setQ(""); setGroupe(""); setAccord(false); setNeuf({ nom: "", telephone: "" }); await relire(); setFiche(id); setTimeout(() => document.getElementById(`c-${id}`)?.scrollIntoView({ block: "start" }), 100);
        }
      }}>
        <label className="champ"><span>Une personne à la boutique : son nom</span><input value={neuf.nom} onChange={(e) => setNeuf({ ...neuf, nom: e.target.value })} maxLength={80} /></label>
        <label className="champ"><span>Son WhatsApp</span><input type="tel" value={neuf.telephone} onChange={(e) => setNeuf({ ...neuf, telephone: e.target.value })} maxLength={20} /></label>
        <button type="submit" className="bouton bouton--sombre" disabled={neuf.telephone.trim().length < 8}>Ouvrir sa fiche</button>
      </form>
      {tous && !liste.length ? <p className={styles.dit}>Personne ici pour le moment.</p> : null}
      <ul className={styles.liste}>
        {liste.slice(0, 200).map((c) => (
          <li key={c.id} id={`c-${c.id}`}>
            <span>
              <b>{c.nom}</b>{[c.telephone, c.email, nomArch(c.archetype)].filter(Boolean).join(", ")}
              <br />{c.commandes ? `${c.commandes} commande${c.commandes > 1 ? "s" : ""}, ${prix(c.total)}, la dernière le ${jour(c.derniere!)}` : "Pas encore d'achat"}{c.tailles ? `, prend du ${c.tailles}` : ""}, {c.points} points
              {c.mesures ? <><br />Mesures du {jour(c.mesures.date)} : {lireMesures(c.mesures.cm)}{manquantes(c.mesures.cm) ? `. Il en manque ${manquantes(c.mesures.cm)}` : ""}{c.mesures.estimees.length ? <><br /><b>Estimées par photo, à vérifier : {nommer(c.mesures.estimees)}</b></> : null}</> : null}
            </span>
            {c.telephone && c.messages ? <a className="bouton bouton--sombre" target="_blank" rel="noopener noreferrer" href={wa(c.telephone, mot.replaceAll("{prenom}", c.nom.split(" ")[0]))}>WhatsApp</a> : null}
            <button type="button" className="bouton bouton--sombre" aria-expanded={fiche === c.id} onClick={() => setFiche(fiche === c.id ? null : c.id)}>{c.mesures ? "Changer ses mesures" : "Noter ses mesures"}</button>
            {memes(c).map((x) => <button key={x.id} type="button" className="bouton bouton--sombre" onClick={async () => { if (await enregistrer((d) => d.rpc("boutique_reunir", { p_compte: c.id, p_fiche: x.id }), "Les deux fiches n'en font plus qu'une.")) await relire(); }}>Réunir avec la fiche de {x.nom}, même numéro</button>)}
            {fiche === c.id ? <div className={styles.large}>{c.mesures?.estimees.length ? <button type="button" className="bouton" onClick={async () => { if (await enregistrer((d) => d.rpc("boutique_mesures_noter", { p_client: c.id, p_mesures: c.mesures!.cm, p_verifiees: true }), `Mesures de ${c.nom} vérifiées.`)) { setFiche(null); await relire(); } }}>J&apos;ai tout vérifié au mètre, les chiffres sont bons</button> : null}<FicheMesures ouverte estimees={c.mesures?.estimees} valeurs={c.mesures?.cm ?? null} enregistrer={async (m) => { const ok = await enregistrer((d) => d.rpc("boutique_mesures_noter", { p_client: c.id, p_mesures: m }), `Mesures de ${c.nom} enregistrées.`); if (ok) { setFiche(null); await relire(); } return ok; }} /></div> : null}
            {role === "admin" ? <button type="button" className="bouton bouton--sombre" onClick={() => setPts(pts?.id === c.id ? null : { id: c.id, n: "", raison: "" })}>Points</button> : null}
            {pts?.id === c.id ? (
              <form className={styles.rang} onSubmit={async (e) => { e.preventDefault(); if (await enregistrer((d) => d.rpc("boutique_corriger_points", { p_client: c.id, p_points: Number(pts.n), p_raison: pts.raison }), "Points corrigés.")) { setPts(null); void relire(); } }}>
                <label className="champ"><span>Points à ajouter, ou -10 pour retirer</span><input value={pts.n} onChange={(e) => setPts({ ...pts, n: e.target.value.replace(/[^0-9-]/g, "") })} maxLength={6} /></label>
                <label className="champ"><span>Raison</span><input value={pts.raison} onChange={(e) => setPts({ ...pts, raison: e.target.value })} maxLength={80} /></label>
                <button type="submit" className="bouton" disabled={!/^-?\d+$/.test(pts.n) || pts.raison.trim().length < 3}>Valider</button>
              </form>
            ) : null}
          </li>
        ))}
      </ul>
      {liste.length > 200 ? <p className={styles.dit}>200 clients affichés sur {liste.length}. Cherche un nom, ou exporte la liste.</p> : null}
    </>
  );
}
