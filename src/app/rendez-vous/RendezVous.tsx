"use client";
import { useCallback, useEffect, useState } from "react";
import { useSearchParams } from "next/navigation";
import { messageErreur } from "@/lib/erreurs";
import { JOURS, MOTIFS, quand, type Horaire } from "@/lib/rdv";
import { base, lireConnecte } from "@/lib/supabase/leger";
import styles from "./rdv.module.css";

type Libres = { ouvert: boolean; horaires: Horaire[]; jours: { jour: string; heures: string[] }[] };
type Pris = { motif: string; debut: string; statut: string; passe: boolean };
const nomJour = (j: string) => new Date(`${j}T12:00:00Z`).toLocaleDateString("fr-FR", { weekday: "short", day: "numeric", month: "short", timeZone: "UTC" });

export function RendezVous({ whatsapp }: { whatsapp: string }) {
  const params = useSearchParams();
  const [libres, setLibres] = useState<Libres | null>(null);
  const [pris, setPris] = useState<Pris | null>(null);
  const [code, setCode] = useState(params.get("code"));
  const [f, setF] = useState({ motif: MOTIFS[params.get("pour") ?? ""] ? params.get("pour")! : "", jour: "", heure: "", nom: "", telephone: "", note: "" });
  const [erreur, setErreur] = useState<string | null>(null);
  const [envoi, setEnvoi] = useState(false);

  const charger = useCallback(async () => {
    const { data, error } = await (await base()).rpc("boutique_rdv_libres");
    if (error) setErreur(messageErreur(error)); else setLibres(data as Libres);
  }, []);
  const relire = useCallback(async (c: string) => {
    const { data, error } = await (await base()).rpc("boutique_rdv_lire", { p_code: c });
    if (error) setErreur(messageErreur(error)); else if (data) setPris(data as Pris); else { setCode(null); await charger(); }
  }, [charger]);
  useEffect(() => { void (code ? relire(code) : charger()); }, [code, relire, charger]);
  useEffect(() => { void lireConnecte<{ nom: string; telephone: string | null }>("boutique_mon_compte").then((m) => { if (m) setF((x) => ({ ...x, nom: x.nom || m.nom, telephone: x.telephone || (m.telephone ?? "") })); }); }, []);

  async function prendre(e: React.FormEvent) {
    e.preventDefault();
    setErreur(null);
    if (!f.motif || !f.jour || !f.heure) { setErreur(!f.motif ? "Dis nous pourquoi tu viens." : "Choisis un jour et une heure."); return; }
    setEnvoi(true);
    const { data, error } = await (await base()).rpc("boutique_rdv_prendre", { p_motif: f.motif, p_jour: f.jour, p_heure: f.heure, p_nom: f.nom, p_telephone: f.telephone, p_note: f.note || null });
    setEnvoi(false);
    if (error) { setErreur(messageErreur(error)); setF((x) => ({ ...x, heure: "" })); void charger(); return; }
    window.history.replaceState(null, "", `/rendez-vous?code=${data as string}`);
    setCode(data as string);
    window.scrollTo({ top: 0 });
  }
  async function annuler() {
    const { error } = await (await base()).rpc("boutique_rdv_annuler", { p_code: code });
    if (error) setErreur(messageErreur(error)); else await relire(code!);
  }
  const rate = erreur ? <p className="message message--erreur" role="alert">{erreur}</p> : null;

  if (code) return pris ? (
    <div className={styles.pris} role="status">
      <h2>{pris.statut === "annule" ? "Rendez vous annulé" : quand(pris.debut)}</h2>
      <p>{MOTIFS[pris.motif]}.{pris.statut === "prevu" && !pris.passe ? " Garde cette page si tu veux annuler." : ""}</p>
      {rate}
      <div className="rangee">
        {pris.statut === "prevu" && !pris.passe ? <button type="button" className="bouton bouton--nuit" onClick={() => void annuler()}>Annuler ce rendez vous</button> : null}
        {pris.statut === "annule" || pris.passe ? <button type="button" className="bouton bouton--nuit" onClick={() => { setPris(null); setCode(null); window.history.replaceState(null, "", "/rendez-vous"); }}>Choisir une autre heure</button> : null}
      </div>
    </div>
  ) : rate;
  if (!libres) return rate ?? <div aria-busy="true" className={styles.attente} />;
  const horaires = libres.horaires.length ? <dl className={styles.horaires}>{libres.horaires.map((h) => <div key={h.jour}><dt>{JOURS[h.jour]}</dt><dd>{h.ouvre.replace(":", "h")} à {h.ferme.replace(":", "h")}</dd></div>)}</dl> : null;
  if (!libres.ouvert || !libres.jours.length) return (
    <>{horaires}<p className="chapeau">{libres.ouvert ? "Tout est pris pour les trois prochaines semaines." : "Les rendez vous en ligne n'ont pas encore ouvert."} Écris nous et on trouve une heure.</p>
      <div className="rangee"><a className="bouton" href={`https://wa.me/${whatsapp}?text=${encodeURIComponent("Bonjour FANG, je voudrais passer à la boutique.")}`}>Écrire sur WhatsApp</a></div></>
  );
  const heures = libres.jours.find((j) => j.jour === f.jour)?.heures ?? [];
  return (
    <>
      {horaires}
      <form className={styles.form} onSubmit={prendre} noValidate>
        <fieldset className={styles.choix}><legend>Tu viens pour</legend>{Object.entries(MOTIFS).map(([k, l]) => <label key={k}><input type="radio" name="motif" checked={f.motif === k} onChange={() => setF({ ...f, motif: k })} /><span>{l}</span></label>)}</fieldset>
        <fieldset className={styles.choix}><legend>Le jour</legend>{libres.jours.map((j) => <label key={j.jour}><input type="radio" name="jour" checked={f.jour === j.jour} onChange={() => setF({ ...f, jour: j.jour, heure: "" })} /><span>{nomJour(j.jour)}</span></label>)}</fieldset>
        {f.jour ? <fieldset className={styles.choix}><legend>L&apos;heure</legend>{heures.map((h) => <label key={h}><input type="radio" name="heure" checked={f.heure === h} onChange={() => setF({ ...f, heure: h })} /><span>{h.replace(":", "h")}</span></label>)}</fieldset> : null}
        <label className="champ"><span>Nom</span><input value={f.nom} onChange={(e) => setF({ ...f, nom: e.target.value })} autoComplete="name" maxLength={80} /></label>
        <label className="champ"><span>WhatsApp</span><input type="tel" value={f.telephone} onChange={(e) => setF({ ...f, telephone: e.target.value })} autoComplete="tel" placeholder="+221" maxLength={20} /></label>
        <label className="champ"><span>La pièce que tu veux voir, si tu sais déjà</span><input value={f.note} onChange={(e) => setF({ ...f, note: e.target.value })} maxLength={300} /></label>
        {rate}
        <button type="submit" className="bouton" disabled={envoi}>{envoi ? "Un instant" : "Prendre ce rendez vous"}</button>
      </form>
    </>
  );
}
