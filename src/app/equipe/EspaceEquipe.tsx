"use client";
import { useCallback, useEffect, useState } from "react";
import Link from "next/link";
import { supabaseNavigateur } from "@/lib/supabase/client";
import { AtelierProvider } from "./atelier";
import { DoubleAuth } from "./DoubleAuth";
import { Aujourdhui } from "./Aujourdhui";
import { Comptoir } from "./Comptoir";
import { RendezVousEquipe } from "./RendezVousEquipe";
import { Commandes } from "./Commandes";
import { Photos } from "./Photos";
import { Pieces } from "./Pieces";
import { Chapitres } from "./Chapitres";
import { Archetypes } from "./Archetypes";
import { Vendre } from "./Vendre";
import { PrixPays } from "./PrixPays";
import { PhotoEtMesures } from "./PhotoEtMesures";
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
type Onglet = { id: string; label: string; groupe: string; roles: Role[]; Vue: () => React.ReactNode };
const TOUS: Role[] = ["admin", "cm", "compta"], VENTE: Role[] = ["admin", "cm"], ADMIN: Role[] = ["admin"];
const ONGLETS: Onglet[] = [
  { id: "accueil", label: "Aujourd'hui", groupe: "Chaque jour", roles: TOUS, Vue: Aujourdhui },
  { id: "comptoir", label: "Comptoir", groupe: "Chaque jour", roles: VENTE, Vue: Comptoir },
  { id: "commandes", label: "Commandes", groupe: "Chaque jour", roles: TOUS, Vue: Commandes },
  { id: "rendezvous", label: "Rendez vous", groupe: "Chaque jour", roles: VENTE, Vue: RendezVousEquipe },
  { id: "clients", label: "Clients", groupe: "Chaque jour", roles: VENTE, Vue: Clients },
  { id: "pieces", label: "Pièces et stock", groupe: "Les pièces", roles: VENTE, Vue: Pieces },
  { id: "tissus", label: "Tissus", groupe: "Les pièces", roles: VENTE, Vue: Tissus },
  { id: "photos", label: "Photos", groupe: "Les pièces", roles: VENTE, Vue: Photos },
  { id: "chapitres", label: "Chapitres", groupe: "Les pièces", roles: VENTE, Vue: Chapitres },
  { id: "archetypes", label: "Archétypes", groupe: "Les pièces", roles: VENTE, Vue: Archetypes },
  { id: "vendre", label: "Vendre", groupe: "Faire venir", roles: VENTE, Vue: Vendre },
  { id: "prix", label: "Prix par pays", groupe: "Faire venir", roles: ADMIN, Vue: PrixPays },
  { id: "calendrier", label: "Calendrier", groupe: "Faire venir", roles: VENTE, Vue: Calendrier },
  { id: "pages", label: "Pages et journal", groupe: "Le site", roles: VENTE, Vue: Pages },
  { id: "textes", label: "Textes", groupe: "Le site", roles: ADMIN, Vue: Textes },
  { id: "questionnaire", label: "Questionnaire", groupe: "Le site", roles: ADMIN, Vue: QuestionnaireEquipe },
  { id: "apparence", label: "Apparence", groupe: "Le site", roles: ADMIN, Vue: Apparence },
  { id: "compta", label: "Compta", groupe: "Gérer", roles: ["admin", "compta"], Vue: Compta },
  { id: "essayage", label: "Photo et mesures", groupe: "Gérer", roles: ADMIN, Vue: PhotoEtMesures },
  { id: "reglages", label: "Réglages", groupe: "Gérer", roles: ADMIN, Vue: Reglages },
  { id: "equipe", label: "Équipe", groupe: "Gérer", roles: ADMIN, Vue: Equipe },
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
          {[...new Set(permis.map((o) => o.groupe))].map((g) => <div key={g}><b>{g}</b>{permis.filter((o) => o.groupe === g).map((o) => <a key={o.id} href={`#${o.id}`} aria-current={actif === o.id ? "page" : undefined}>{o.label}</a>)}</div>)}
        </nav>
        <button type="button" onClick={async () => { await db.auth.signOut(); window.location.assign("/"); }}>Me déconnecter</button>
      </aside>
      <div className={styles.vue}><Vue /></div>
    </div>
  );
}
