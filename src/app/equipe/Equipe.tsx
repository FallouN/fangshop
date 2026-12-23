"use client";
import { useState } from "react";
import { useAtelier } from "./atelier";
import { jour, ROLES, type Role } from "./types";
import styles from "./equipe.module.css";

const PEUT: Record<Role, string> = { admin: "Tout, y compris nommer l'équipe.", cm: "Photos, pièces, stock, chapitres, commandes, clients et mesures, codes promo.", compta: "Ventes, paiements, dépenses, factures et exports. Pas les mesures des clients." };
const ACTIONS: Record<string, string> = { commande_statut: "a changé le statut de", paiement: "a encaissé", livraison: "a fixé la livraison de", inviter: "a invité", retirer: "a retiré l'accès de", invitation_acceptee: "a rejoint l'équipe,", points: "a corrigé des points", carte: "a changé une carte", sauvegarde: "a téléchargé une sauvegarde de la" };
const TABLES: Record<string, string> = { products: "la pièce", chapters: "le chapitre", archetypes: "l'archétype", variants: "le prix de", stock: "le stock de", zones: "la livraison", promos: "le code", liens: "le lien", textes: "le texte", reglages: "le réglage", expenses: "la dépense", fabrics: "le tissu", contenu: "le contenu", pages: "la page", publications: "la publication" };
const VERBES: Record<string, string> = { insert: "a créé", update: "a modifié", delete: "a supprimé" };

export function Equipe() {
  const { a, enregistrer } = useAtelier();
  const [f, setF] = useState<{ email: string; nom: string; role: Role }>({ email: "", nom: "", role: "cm" });
  const [sur, setSur] = useState<string | null>(null);
  const dit = (action: string) => { const [t, v] = action.split(":"); return ACTIONS[action] ?? `${VERBES[v] ?? v} ${TABLES[t] ?? t}`; };
  return (
    <>
      <h1>Équipe</h1>
      <ul className={styles.liste}>
        {a.equipe.map((m) => <li key={m.user_id}><span><b>{m.display_name}</b>{ROLES[m.role]}</span>{sur === m.user_id ? <button type="button" className={`bouton ${styles.danger}`} onClick={() => void enregistrer((db) => db.rpc("boutique_retirer", { p_user: m.user_id }), "Accès retiré.")}>Oui, retirer son accès</button> : <button type="button" className="bouton bouton--sombre" onClick={() => setSur(m.user_id)}>Retirer</button>}</li>)}
        {a.invitations.map((i) => <li key={i.email}><span><b>{i.nom}</b>{i.email}, {ROLES[i.role]}, invitation jusqu&apos;au {jour(i.expire_le)}</span><button type="button" className="bouton bouton--sombre" onClick={() => void enregistrer((db) => db.from("boutique_invitations").delete().eq("email", i.email), "Invitation annulée.")}>Annuler</button></li>)}
      </ul>
      <h2>Inviter quelqu&apos;un</h2>
      <form className={styles.rang} onSubmit={async (e) => { e.preventDefault(); if (await enregistrer((db) => db.rpc("boutique_inviter", { p_email: f.email, p_role: f.role, p_nom: f.nom }), "C'est fait. Dis lui de créer son compte avec cette adresse, puis d'ouvrir /equipe.")) setF({ ...f, email: "", nom: "" }); }}>
        <label className="champ"><span>Prénom</span><input value={f.nom} onChange={(e) => setF({ ...f, nom: e.target.value })} maxLength={60} /></label>
        <label className="champ"><span>Adresse mail</span><input type="email" value={f.email} onChange={(e) => setF({ ...f, email: e.target.value })} maxLength={120} /></label>
        <label className="champ"><span>Rôle</span><select value={f.role} onChange={(e) => setF({ ...f, role: e.target.value as Role })}>{Object.entries(ROLES).map(([k, l]) => <option key={k} value={k}>{l}</option>)}</select></label>
        <button type="submit" className="bouton" disabled={!f.email.includes("@") || f.nom.trim().length < 2}>Inviter</button>
      </form>
      <p className={styles.dit}>{ROLES[f.role]} : {PEUT[f.role]}</p>
      <h2>Qui a fait quoi</h2>
      <ul className={styles.journal}>{a.journal.map((j) => <li key={j.id}><span>{jour(j.at, true)}</span><p><b>{j.qui ?? "Le site"}</b> {dit(j.action)} {j.target}</p></li>)}</ul>
    </>
  );
}
