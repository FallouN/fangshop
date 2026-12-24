"use client";
import { useCallback, useEffect, useState } from "react";
import { messageErreur } from "@/lib/erreurs";
import { JOURS, MOTIFS, quand, type Horaire } from "@/lib/rdv";
import { useAtelier } from "./atelier";
import { wa, type Agenda, type RdvA } from "./types";
import styles from "./equipe.module.css";

const ETATS: Record<RdvA["statut"], string> = { prevu: "", venu: "Venu", absent: "Pas venu", annule: "Annulé" };

export function RendezVousEquipe() {
  const { db, a, dire, enregistrer } = useAtelier();
  const [g, setG] = useState<Agenda | null>(null);
  const relire = useCallback(async () => { const { data, error } = await db.rpc("boutique_agenda"); if (error) dire(messageErreur(error)); else setG(data as Agenda); }, [db, dire]);
  useEffect(() => { void relire(); }, [relire]);
  if (!g) return <h1>Rendez vous</h1>;
  const ouvert = a.reglages.find((r) => r.cle === "rdv_ouverts")?.valeur === 1;
  const changer = async (r: RdvA, s: RdvA["statut"], ok: string) => { if (await enregistrer((d) => d.rpc("boutique_rdv_statut", { p_id: r.id, p_statut: s }), ok)) await relire(); };
  const avenir = g.rdv.filter((r) => r.statut === "prevu"), passes = g.rdv.filter((r) => r.statut !== "prevu").reverse();
  return (
    <>
      <h1>Rendez vous</h1>
      <p className={styles.dit}>{ouvert ? (g.horaires.length ? "Les clients prennent rendez vous sur le site, à l'adresse /rendez-vous." : "Il manque les horaires : le site ne propose rien tant qu'ils sont vides.") : "Les rendez vous sont fermés sur le site. Remplis les horaires, puis l'admin les ouvre dans Réglages."}</p>
      {avenir.length ? <ul className={styles.liste}>{avenir.map((r) => (
        <li key={r.id}><span><b>{quand(r.debut)}, {r.nom}</b>{MOTIFS[r.motif]}{r.note ? `. ${r.note}` : ""}</span>
          <a className="bouton bouton--sombre" target="_blank" rel="noopener noreferrer" href={wa(r.telephone, `Bonjour ${r.nom.split(" ")[0]}, ici FANG. On t'attend ${quand(r.debut)} à la boutique de Ouakam.`)}>Rappeler sur WhatsApp</a>
          {new Date(r.debut).getTime() < Date.now() + 36e5 ? <><button type="button" className="bouton" onClick={() => void changer(r, "venu", "Noté.")}>Venu</button><button type="button" className="bouton bouton--sombre" onClick={() => void changer(r, "absent", "Noté.")}>Pas venu</button></> : <button type="button" className="bouton bouton--sombre" onClick={() => void changer(r, "annule", "Rendez vous annulé. Préviens la personne.")}>Annuler</button>}</li>
      ))}</ul> : <p className={styles.dit}>Personne n&apos;est attendu.</p>}

      <h2>Horaires de la boutique</h2>
      <div className={styles.versions}>{[1, 2, 3, 4, 5, 6, 0].map((j) => <Jour key={j} jour={j} h={g.horaires.find((x) => x.jour === j)} relire={relire} />)}</div>
      <Fermetures jours={g.fermetures} relire={relire} />
      {passes.length ? <section><h2>Ces derniers jours</h2><ul className={styles.liste}>{passes.map((r) => <li key={r.id}><span><b>{r.nom}</b>{quand(r.debut)}, {MOTIFS[r.motif]}</span>{ETATS[r.statut]}</li>)}</ul></section> : null}
    </>
  );
}

function Jour({ jour, h, relire }: { jour: number; h?: Horaire; relire: () => Promise<void> }) {
  const { enregistrer } = useAtelier();
  const [f, setF] = useState({ ouvre: h?.ouvre ?? "", ferme: h?.ferme ?? "" });
  return (
    <form className={styles.nouvelle} onSubmit={async (e) => { e.preventDefault(); if (await enregistrer((d) => d.from("boutique_horaires").upsert({ jour, ...f }), `${JOURS[jour]} enregistré.`)) await relire(); }}>
      <b className={styles.nomjour}>{JOURS[jour]}</b>
      <label className="champ"><span>Ouvre</span><input type="time" value={f.ouvre} onChange={(e) => setF({ ...f, ouvre: e.target.value })} /></label>
      <label className="champ"><span>Ferme</span><input type="time" value={f.ferme} onChange={(e) => setF({ ...f, ferme: e.target.value })} /></label>
      <button type="submit" className="bouton" disabled={!f.ouvre || !f.ferme || f.ferme <= f.ouvre}>Enregistrer</button>
      {h ? <button type="button" className="bouton bouton--sombre" onClick={async () => { if (await enregistrer((d) => d.from("boutique_horaires").delete().eq("jour", jour), `Fermé le ${JOURS[jour].toLowerCase()}.`)) { setF({ ouvre: "", ferme: "" }); await relire(); } }}>Fermé ce jour</button> : null}
    </form>
  );
}

function Fermetures({ jours, relire }: { jours: string[]; relire: () => Promise<void> }) {
  const { enregistrer } = useAtelier();
  const [j, setJ] = useState("");
  const nom = (d: string) => new Date(`${d}T12:00:00Z`).toLocaleDateString("fr-FR", { weekday: "long", day: "numeric", month: "long", timeZone: "UTC" });
  return (
    <section><h2>Jours de fermeture</h2>
      <form className={styles.enligne} onSubmit={async (e) => { e.preventDefault(); if (await enregistrer((d) => d.from("boutique_fermetures").upsert({ jour: j }, { ignoreDuplicates: true }), "Jour fermé.")) { setJ(""); await relire(); } }}>
        <label className="champ"><span>Une fête, une absence, un déplacement</span><input type="date" value={j} onChange={(e) => setJ(e.target.value)} /></label><button type="submit" className="bouton" disabled={!j}>Fermer ce jour</button>
      </form>
      {jours.length ? <ul className={styles.liste}>{jours.map((d) => <li key={d}><span>{nom(d)}</span><button type="button" className="bouton bouton--sombre" onClick={async () => { if (await enregistrer((x) => x.from("boutique_fermetures").delete().eq("jour", d), "Jour rouvert.")) await relire(); }}>Rouvrir</button></li>)}</ul> : null}
    </section>
  );
}
