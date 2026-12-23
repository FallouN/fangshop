"use client";
import { useCallback, useEffect, useState } from "react";
import Link from "next/link";
import { supabaseNavigateur } from "@/lib/supabase/client";
import { AtelierProvider } from "./atelier";
import { DoubleAuth } from "./DoubleAuth";
import { Aujourdhui } from "./Aujourdhui";
import { Commandes } from "./Commandes";
import { Photos } from "./Photos";
import { Pieces } from "./Pieces";
import { Chapitres } from "./Chapitres";
import { Archetypes } from "./Archetypes";
import { Vendre } from "./Vendre";
import { Calendrier } from "./Calendrier";
import { Tissus } from "./Tissus";
import { Textes } from "./Textes";
import { Pages } from "./Pages";
import { QuestionnaireEquipe } from "./QuestionnaireEquipe";
import { Apparence } from "./Apparence";
import { Clients } from "./Clients";
import { Compta } from "./Compta";
import { Reglages } from "./Reglages";
import { Equipe } from "./Equipe";
import { ROLES, type Role } from "./types";
import styles from "./equipe.module.css";

type Etat = { connecte: boolean; role: Role | null; nom: string; aal: string; facteur: string | null };
type Onglet = { id: string; label: string; roles: Role[]; Vue: () => React.ReactNode };
const TOUS: Role[] = ["admin", "cm", "compta"], VENTE: Role[] = ["admin", "cm"], ADMIN: Role[] = ["admin"];
const ONGLETS: Onglet[] = [
  { id: "accueil", label: "Aujourd'hui", roles: TOUS, Vue: Aujourdhui },
  { id: "commandes", label: "Commandes", roles: TOUS, Vue: Commandes },
  { id: "clients", label: "Clients", roles: VENTE, Vue: Clients },
  { id: "vendre", label: "Vendre", roles: VENTE, Vue: Vendre },
  { id: "calendrier", label: "Calendrier", roles: VENTE, Vue: Calendrier },
  { id: "photos", label: "Photos", roles: VENTE, Vue: Photos },
  { id: "pieces", label: "Pièces et stock", roles: VENTE, Vue: Pieces },
  { id: "tissus", label: "Tissus", roles: VENTE, Vue: Tissus },
  { id: "chapitres", label: "Chapitres", roles: VENTE, Vue: Chapitres },
  { id: "archetypes", label: "Archétypes", roles: VENTE, Vue: Archetypes },
  { id: "pages", label: "Pages et journal", roles: VENTE, Vue: Pages },
  { id: "textes", label: "Textes", roles: ADMIN, Vue: Textes },
  { id: "questionnaire", label: "Questionnaire", roles: ADMIN, Vue: QuestionnaireEquipe },
  { id: "apparence", label: "Apparence", roles: ADMIN, Vue: Apparence },
  { id: "compta", label: "Compta", roles: ["admin", "compta"], Vue: Compta },
  { id: "reglages", label: "Réglages", roles: ADMIN, Vue: Reglages },
  { id: "equipe", label: "Équipe", roles: ADMIN, Vue: Equipe },
];

export function EspaceEquipe() {
  const db = supabaseNavigateur();
  const [etat, setEtat] = useState<Etat | null>(null);

  const verifier = useCallback(async () => {
    const { data: u } = await db.auth.getUser();
    if (!u.user) { setEtat({ connecte: false, role: null, nom: "", aal: "aal1", facteur: null }); return; }
    const [{ data: r }, { data: f }] = await Promise.all([db.rpc("boutique_mon_role"), db.auth.mfa.listFactors()]);
    const moi = r as { role: Role | null; nom: string | null; aal: string } | null;
    setEtat({ connecte: true, role: moi?.role ?? null, nom: moi?.nom ?? "", aal: moi?.aal ?? "aal1", facteur: f?.totp.find((x) => x.status === "verified")?.id ?? null });
  }, [db]);
  useEffect(() => { void verifier(); }, [verifier]);

  if (!etat) return <div className="page" aria-busy="true" />;
  if (!etat.connecte || !etat.role) {
    return (
      <div className="page page--texte">
        <h1 className="titre">Espace équipe</h1>
        <p className="chapeau">{etat.connecte ? "Ton compte n'a pas de rôle dans l'équipe. Demande à l'admin de t'inviter avec l'adresse mail de ton compte." : "Connecte toi avec ton compte FANG pour entrer."}</p>
        <div className="rangee">{etat.connecte ? <Link href="/compte" className="bouton">Voir mon compte</Link> : <a href="/compte?suite=/equipe" className="bouton">Me connecter</a>}</div>
      </div>
    );
  }
  if (etat.aal !== "aal2") return <DoubleAuth facteur={etat.facteur} onOk={verifier} />;
  return <AtelierProvider role={etat.role}><Coquille role={etat.role} nom={etat.nom} /></AtelierProvider>;
}

function Coquille({ role, nom }: { role: Role; nom: string }) {
  const db = supabaseNavigateur();
  const permis = ONGLETS.filter((o) => o.roles.includes(role));
  const [actif, setActif] = useState(permis[0].id);

  // L'onglet reste dans l'adresse : on peut recharger la page ou garder un favori.
  useEffect(() => {
    const lire = () => { const h = window.location.hash.slice(1); if (permis.some((o) => o.id === h)) setActif(h); };
    lire();
    window.addEventListener("hashchange", lire);
    return () => window.removeEventListener("hashchange", lire);
  }, []); // eslint-disable-line react-hooks/exhaustive-deps

  useEffect(() => {
    window.scrollTo({ top: 0, behavior: "instant" });
    document.querySelector(`a[href="#${actif}"]`)?.scrollIntoView({ inline: "center", block: "nearest" });
  }, [actif]);

  const Vue = (permis.find((o) => o.id === actif) ?? permis[0]).Vue;
  return (
    <div className={styles.espace} data-atelier="">
      <aside className={styles.barre}>
        <p><b>{nom}</b>{ROLES[role]}</p>
        <nav aria-label="Outils de l'équipe">
          {permis.map((o) => <a key={o.id} href={`#${o.id}`} aria-current={actif === o.id ? "page" : undefined}>{o.label}</a>)}
        </nav>
        <button type="button" onClick={async () => { await db.auth.signOut(); window.location.assign("/"); }}>Me déconnecter</button>
      </aside>
      <div className={styles.vue}><Vue /></div>
    </div>
  );
}
