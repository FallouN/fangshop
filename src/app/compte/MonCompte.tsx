"use client";
import { useCallback, useEffect, useState } from "react";
import Image from "next/image";
import Link from "next/link";
import { photo, prix } from "@/lib/format";
import { dansLaMonnaie } from "@/lib/prix";
import { enOhaso } from "@/lib/ohaso";
import { MesuresPhoto } from "@/components/MesuresPhoto";
import { FicheMesures } from "@/components/FicheMesures";
import { MOTIFS as VISITES, quand } from "@/lib/rdv";
import { ouEnEst, type Etape } from "@/lib/suivi";
import { messageErreur } from "@/lib/erreurs";
import { supabaseNavigateur } from "@/lib/supabase/client";
import type { Arch } from "./EspaceCompte";
import styles from "./compte.module.css";

type Compte = {
  nom: string; telephone: string | null; email: string | null; archetype: string | null; messages: boolean; code: string; parraine: boolean;
  points: number; pointsGagnes: number; avanceHeures: number; reglages: Record<string, number>;
  historique: { delta: number; motif: string; date: string }[];
  commandes: { numero: string; statut: string; etape: Etape | null; pretLe: string | null; suivi: string; devise: string | null; taux: number | null; total: number; date: string; pieces: { titre: string; taille: string; qty: number; image: string | null }[] | null }[];
  cartes: { numero: string; montant: number; prenom: string; statut: string }[];
  rdv: { code: string; motif: string; debut: string }[];
  mesures: Record<string, number> | null; mesuresDate: string | null; mesuresEstimees: string[] | null; mesuresAttendues: boolean;
};
type Faire = (action: () => PromiseLike<{ error: { code?: string; message?: string } | null }>, ok: string) => Promise<boolean>;

const MOTIFS: Record<string, string> = { achat: "Achat", jeu: "Partie gagnée", parrainage: "Parrainage", reduction: "Utilisés en réduction", nom_ohaso: "Prénom en Ohaso", annulation: "Commande annulée", correction: "Correction de l'équipe" };
const jour = (d: string) => new Date(d).toLocaleDateString("fr-FR", { day: "numeric", month: "long", year: "numeric" });

export function MonCompte({ archetypes }: { archetypes: Arch[] }) {
  const db = supabaseNavigateur();
  const [c, setC] = useState<Compte | null>(null);
  const [equipe, setEquipe] = useState(false);
  const [retour, setRetour] = useState<{ ok: boolean; texte: string } | null>(null);

  const charger = useCallback(async () => {
    const { data, error } = await db.rpc("boutique_mon_compte");
    if (error) setRetour({ ok: false, texte: messageErreur(error, "Ton compte ne s'affiche pas. Réessaie dans un instant.") });
    else setC(data as Compte);
    return data as Compte | null;
  }, [db]);

  useEffect(() => {
    void (async () => {
      const moi = await charger();
      void db.rpc("boutique_mon_role").then(({ data }) => setEquipe(Boolean((data as { role: string | null } | null)?.role)));
      // Code de parrainage donné à l'inscription : appliqué une seule fois, au premier passage
      let code: string | null = null;
      try { code = window.localStorage.getItem("fang.parrain"); window.localStorage.removeItem("fang.parrain"); } catch { /* rien */ }
      if (code && moi && !moi.parraine) {
        const { error } = await db.rpc("boutique_mon_compte_maj", { p: { nom: moi.nom, telephone: moi.telephone ?? "", parrain: code } });
        if (!error) void charger();
      }
    })();
  }, [db, charger]);

  const faire: Faire = async (action, ok) => {
    setRetour(null);
    const { error } = await action();
    setRetour(error ? { ok: false, texte: messageErreur(error) } : { ok: true, texte: ok });
    if (!error) await charger();
    return !error;
  };

  if (!c) return <div className="page" aria-busy={!retour}>{retour ? <p className="message message--erreur" role="alert">{retour.texte}</p> : null}</div>;
  const r = c.reglages;
  const manque = Math.max(0, (r.seuil_drops ?? 0) - c.pointsGagnes);
  const lien = `${window.location.origin}/compte?parrain=${c.code}`;

  return (
    <div className="page">
      <h1 className="titre">Bonjour {c.nom.split(" ")[0]}</h1>
      <div className="rangee">
        {equipe ? <a href="/equipe" className="bouton">Espace équipe</a> : null}
        <button type="button" className="bouton bouton--sombre" onClick={() => void db.auth.signOut()}>Me déconnecter</button>
      </div>
      {retour ? <p className={`message message--${retour.ok ? "ok" : "erreur"} ${styles.retour}`} role={retour.ok ? "status" : "alert"}>{retour.texte}</p> : null}

      <div className={styles.grille}>
        <section className={styles.points}>
          <h2>{c.points} point{c.points > 1 ? "s" : ""}</h2>
          <p>{c.points > 0 ? `Jusqu'à ${prix(c.points * (r.valeur_point_fcfa ?? 0))} de réduction sur ta prochaine commande.` : `Un achat, une partie gagnée ou un ami parrainé, et tu commences à en gagner.`}</p>
          <p>{c.avanceHeures > 0 ? `Tu entres dans les nouveaux chapitres ${c.avanceHeures} heures avant tout le monde.` : `Encore ${manque} points à gagner pour entrer dans les nouveaux chapitres avant tout le monde.`}</p>
          <ul>
            <li>{r.points_par_1000_fcfa} point pour chaque tranche de {prix(1000)} payée</li>
            <li>{r.points_jeu_par_jour} points par partie gagnée, une fois par jour</li>
            <li>{r.points_parrainage} points quand un ami paie sa première commande</li>
          </ul>
          <Link href="/jeu" className="bouton bouton--nuit">Jouer</Link>
        </section>

        <section>
          <h2>Parrainer un ami</h2>
          <p className={styles.code}>{c.code}</p>
          <div className="rangee">
            <a className="bouton" href={`https://wa.me/?text=${encodeURIComponent(`Rejoins FANG avec mon code ${c.code} : ${lien}`)}`}>Envoyer sur WhatsApp</a>
            <button type="button" className="bouton bouton--sombre" onClick={() => void navigator.clipboard.writeText(lien).then(() => setRetour({ ok: true, texte: "Lien copié." }))}>Copier le lien</button>
          </div>
        </section>

        <section className={styles.large}>
          <h2>Mes commandes</h2>
          {c.commandes.length === 0 ? <p>Aucune commande avec ce compte. <Link href="/boutique">Voir les chapitres</Link></p> : (
            <ul className={styles.commandes}>
              {c.commandes.map((o) => (
                <li key={o.numero}>
                  <div className={styles.vignettes}>{(o.pieces ?? []).slice(0, 3).map((p, i) => (p.image ? <Image key={i} src={photo(p.image)} alt="" width={64} height={96} sizes="64px" /> : null))}</div>
                  <div><b>{o.numero}</b><p>{(o.pieces ?? []).map((p) => `${p.qty > 1 ? `${p.qty} ` : ""}${p.titre}`).join(", ")}</p><p>{jour(o.date)}</p></div>
                  <div><b>{dansLaMonnaie(o.total, o.devise && o.taux ? { devise: o.devise, taux: o.taux } : null)}</b><p>{ouEnEst(o.statut, o.etape)}</p><a href={`/suivi/${o.suivi}`} aria-label={`Suivre la commande ${o.numero}`}>Suivre</a></div>
                </li>
              ))}
            </ul>
          )}
        </section>

        {c.rdv.length ? (
          <section className={styles.large}><h2>Mes rendez vous</h2><ul className={styles.mouvements}>{c.rdv.map((x) => <li key={x.code}><a href={`/rendez-vous?code=${x.code}`}>{VISITES[x.motif]}</a><b>{quand(x.debut)}</b></li>)}</ul></section>
        ) : null}
        <Mesures c={c} faire={faire} equipe={equipe} />
        <Profil c={c} archetypes={archetypes} faire={faire} />
        <Prenom c={c} faire={faire} />
        {r.cartes_ouvertes === 1 || c.cartes.length ? <Cartes c={c} faire={faire} /> : null}

        {c.historique.length ? (
          <section>
            <h2>Mes points, un par un</h2>
            <ul className={styles.mouvements}>{c.historique.map((h, i) => <li key={i}><span>{MOTIFS[h.motif] ?? h.motif}, {jour(h.date)}</span><b>{h.delta > 0 ? `+${h.delta}` : h.delta}</b></li>)}</ul>
          </section>
        ) : null}
        <Donnees onErreur={(texte) => setRetour({ ok: false, texte })} />
      </div>
    </div>
  );
}

function Mesures({ c, faire, equipe }: { c: Compte; faire: Faire; equipe: boolean }) {
  const db = supabaseNavigateur();
  return (
    <section className={styles.large}>
      <h2>Mes mesures</h2>
      <p className={styles.intro}>{c.mesuresDate ? `Notées le ${jour(c.mesuresDate)}. Elles ont changé ?` : "En centimètres. Tu les donnes une fois, le site te conseille ta taille et l'atelier les retrouve."}{c.reglages.rdv_ouverts === 1 ? <> <Link href="/rendez-vous?pour=mesures">On peut aussi les prendre à la boutique.</Link></> : null}</p>
      {c.mesuresAttendues && !c.mesures ? <p className="message message--ok">Ton acompte est reçu. L&apos;atelier attend tes mesures pour couper ta pièce.</p> : null}
      {(c.reglages.mesures_photo_ouvert === 1 && c.mesuresAttendues) || equipe ? <MesuresPhoto ouvert={c.reglages.mesures_photo_ouvert === 1} fini={(texte) => void faire(() => Promise.resolve({ error: null }), texte)} /> : null}
      <FicheMesures key={c.mesuresDate} valeurs={c.mesures} estimees={c.mesuresEstimees ?? []} enregistrer={(mesures) => faire(() => db.rpc("boutique_mon_compte_maj", { p: { nom: c.nom, telephone: c.telephone ?? "", mesures } }), "Mesures enregistrées.")} />
    </section>
  );
}

function Profil({ c, archetypes, faire }: { c: Compte; archetypes: Arch[]; faire: Faire }) {
  const db = supabaseNavigateur();
  const [nom, setNom] = useState(c.nom);
  const [tel, setTel] = useState(c.telephone ?? "");
  const [arch, setArch] = useState(c.archetype ?? "");
  const [messages, setMessages] = useState(c.messages);
  return (
    <section>
      <h2>Mon profil</h2>
      <form onSubmit={(e) => { e.preventDefault(); void faire(() => db.rpc("boutique_mon_compte_maj", { p: { nom, telephone: tel, archetype: arch || null, messages } }), "Profil enregistré."); }}>
        <label className="champ"><span>Prénom et nom</span><input value={nom} onChange={(e) => setNom(e.target.value)} autoComplete="name" maxLength={80} /></label>
        <label className="champ"><span>WhatsApp</span><input type="tel" value={tel} onChange={(e) => setTel(e.target.value)} autoComplete="tel" placeholder="+221" maxLength={16} /></label>
        <label className="champ"><span>Mon archétype</span>
          <select value={arch} onChange={(e) => setArch(e.target.value)}><option value="">Je ne sais pas encore</option>{archetypes.map((a) => <option key={a.slug} value={a.slug}>{a.name}</option>)}</select>
        </label>
        {arch ? null : <p><Link href="/trouve-ton-archetype">Le trouver en deux questions</Link></p>}
        <label className="case"><input type="checkbox" checked={messages} onChange={(e) => setMessages(e.target.checked)} /><span>Prévenez moi des nouveaux chapitres sur WhatsApp ou par mail</span></label>
        <button type="submit" className="bouton">Enregistrer mon profil</button>
      </form>
    </section>
  );
}

function Prenom({ c, faire }: { c: Compte; faire: Faire }) {
  const db = supabaseNavigateur();
  const [prenom, setPrenom] = useState("");
  const cout = c.reglages.cout_nom_ohaso ?? 0;
  return (
    <section>
      <h2>Ton prénom en Ohaso</h2>
      <p>Contre {cout} points, l&apos;atelier l&apos;écrit sur ta prochaine pièce.</p>
      <p className={`ohaso ${styles.apercu}`} aria-hidden="true">{enOhaso(prenom || c.nom.split(" ")[0])}</p>
      <form onSubmit={(e) => { e.preventDefault(); void faire(() => db.rpc("boutique_nom_ohaso", { p_nom: prenom }), "C'est noté pour ta prochaine pièce.").then((ok) => ok && setPrenom("")); }}>
        <label className="champ"><span>Prénom</span><input value={prenom} onChange={(e) => setPrenom(e.target.value)} maxLength={20} autoComplete="off" /></label>
        <button type="submit" className="bouton" disabled={c.points < cout || prenom.trim().length < 2}>{c.points < cout ? `Il te manque ${cout - c.points} points` : `Utiliser ${cout} points`}</button>
      </form>
    </section>
  );
}

function Cartes({ c, faire }: { c: Compte; faire: Faire }) {
  const db = supabaseNavigateur();
  const [montant, setMontant] = useState("5000");
  const [prenom, setPrenom] = useState(c.nom.split(" ")[0]);
  const [mur, setMur] = useState(false);
  return (
    <section>
      <h2>Ma carte FANG</h2>
      {c.cartes.map((k) => (
        <div key={k.numero} className={styles.carte}><p className="ohaso" aria-hidden="true">{enOhaso(k.prenom)}</p><p><b>{k.prenom}</b><span>{prix(k.montant)}, {k.statut === "active" ? k.numero : k.statut === "annulee" ? "annulée" : "en attente de paiement"}</span></p></div>
      ))}
      {c.reglages.cartes_ouvertes === 1 ? (
        <form onSubmit={(e) => { e.preventDefault(); void faire(() => db.rpc("boutique_demander_carte", { p_montant: Number(montant), p_prenom: prenom, p_mur: mur }), "Ta carte est demandée. L'atelier t'écrit pour le paiement."); }}>
          <label className="champ"><span>Prénom sur la carte</span><input value={prenom} onChange={(e) => setPrenom(e.target.value)} maxLength={20} /></label>
          <label className="champ"><span>Montant, de 2 000 à 100 000 FCFA</span><input inputMode="numeric" value={montant} onChange={(e) => setMontant(e.target.value.replace(/\D/g, ""))} maxLength={6} /></label>
          <label className="case"><input type="checkbox" checked={mur} onChange={(e) => setMur(e.target.checked)} /><span>Écrire ce prénom sur le mur des soutiens, visible par tous</span></label>
          <button type="submit" className="bouton">Demander ma carte</button>
          <p><Link href="/soutien">Ce que donne chaque carte</Link></p>
        </form>
      ) : null}
    </section>
  );
}

function Donnees({ onErreur }: { onErreur: (m: string) => void }) {
  const db = supabaseNavigateur();
  const [sur, setSur] = useState(false);
  async function telecharger() {
    const { data, error } = await db.rpc("boutique_mes_donnees");
    if (error) { onErreur(messageErreur(error)); return; }
    const url = URL.createObjectURL(new Blob([JSON.stringify(data, null, 2)], { type: "application/json" }));
    Object.assign(document.createElement("a"), { href: url, download: "mes-donnees-fang.json" }).click();
    URL.revokeObjectURL(url);
  }
  async function effacer() {
    const { error } = await db.rpc("boutique_effacer_mes_donnees");
    if (error) { onErreur(messageErreur(error)); setSur(false); return; }
    try { window.localStorage.removeItem("fang.mesures"); } catch { /* rien */ }
    await db.auth.signOut();
  }
  return (
    <section>
      <h2>Mes données</h2>
      <p>Tu peux tout télécharger, ou effacer ton profil, tes mesures, tes points et ton adresse de la boutique. Ton compte FANG Univers reste ouvert.</p>
      <div className="rangee">
        <button type="button" className="bouton bouton--sombre" onClick={() => void telecharger()}>Télécharger mes données</button>
        {sur ? <button type="button" className={`bouton ${styles.effacer}`} onClick={() => void effacer()}>Oui, tout effacer pour toujours</button> : <button type="button" className="bouton bouton--sombre" onClick={() => setSur(true)}>Effacer mes données</button>}
      </div>
    </section>
  );
}
