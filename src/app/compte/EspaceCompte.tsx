"use client";
import { useCallback, useEffect, useState } from "react";
import Link from "next/link";
import type { User } from "@supabase/supabase-js";
import { supabaseNavigateur, messageErreur } from "@/lib/supabase/client";
import { formatXof } from "@/lib/format";
import styles from "./compte.module.css";

type Arch = { slug: string; name: string };
type Compte = {
  nom: string; telephone: string | null; email: string | null; archetype: string | null; messages: boolean;
  code: string; parraine: boolean; points: number; pointsGagnes: number; dropsEnAvance: boolean;
  reglages: Record<string, number>;
  historique: { delta: number; motif: string; date: string }[];
  commandes: { numero: string; statut: string; total: number; date: string }[];
  mesures: Record<string, number> | null;
};

const MOTIFS: Record<string, string> = {
  achat: "Achat", jeu: "Jeu", parrainage: "Parrainage", reduction: "Réduction utilisée",
  nom_ohaso: "Nom en Ohaso offert", annulation: "Commande annulée", correction: "Correction",
};
const STATUTS: Record<string, string> = {
  en_attente: "En attente de paiement", payee: "Payée", en_preparation: "En préparation",
  expediee: "Expédiée", livree: "Livrée", annulee: "Annulée", remboursee: "Remboursée",
};
const MESURES = [
  ["poitrine", "Tour de poitrine"], ["taille", "Tour de taille"], ["hanches", "Tour de hanches"],
  ["epaules", "Largeur d'épaules"], ["bras", "Longueur de bras"], ["hauteur", "Taille (hauteur)"],
] as const;

export function EspaceCompte({ archetypes }: { archetypes: Arch[] }) {
  const db = supabaseNavigateur();
  const [user, setUser] = useState<User | null | undefined>(undefined);

  useEffect(() => {
    db.auth.getUser().then(({ data }) => setUser(data.user));
    const { data } = db.auth.onAuthStateChange((_e, s) => setUser(s?.user ?? null));
    return () => data.subscription.unsubscribe();
  }, [db]);

  if (user === undefined) return <div className={styles.page} aria-busy="true" />;
  return user ? <Tableau archetypes={archetypes} /> : <Acces />;
}

function Acces() {
  const db = supabaseNavigateur();
  const [mode, setMode] = useState<"connexion" | "inscription" | "oubli">("connexion");
  const [email, setEmail] = useState("");
  const [mdp, setMdp] = useState("");
  const [nom, setNom] = useState("");
  const [parrain, setParrain] = useState("");
  const [accord, setAccord] = useState(false);
  const [erreur, setErreur] = useState<string | null>(null);
  const [info, setInfo] = useState<string | null>(null);
  const [envoi, setEnvoi] = useState(false);

  useEffect(() => {
    const code = new URLSearchParams(window.location.search).get("parrain");
    if (code) { setParrain(code.toUpperCase().slice(0, 8)); setMode("inscription"); }
  }, []);

  async function valider(e: React.FormEvent) {
    e.preventDefault();
    setErreur(null); setInfo(null);
    const retour = `${window.location.origin}/auth/callback`;
    setEnvoi(true);
    try {
      if (mode === "connexion") {
        const { error } = await db.auth.signInWithPassword({ email, password: mdp });
        if (error) setErreur(messageErreur(error));
      } else if (mode === "inscription") {
        if (!accord) { setErreur("Accepte que FANG garde ton profil pour créer ton compte."); return; }
        if (mdp.length < 8) { setErreur("Le mot de passe doit faire au moins 8 caractères."); return; }
        try { if (parrain) window.localStorage.setItem("fang.parrain", parrain.trim().toUpperCase()); } catch {}
        const { data, error } = await db.auth.signUp({ email, password: mdp, options: { data: { nom: nom.trim() }, emailRedirectTo: retour } });
        if (error) setErreur(messageErreur(error));
        else if (!data.session) setInfo("Ton compte est créé. Ouvre le mail que tu viens de recevoir pour confirmer ton adresse.");
      } else {
        const { error } = await db.auth.resetPasswordForEmail(email, { redirectTo: `${retour}?suite=/compte/mot-de-passe` });
        if (error) setErreur(messageErreur(error));
        else setInfo("Si un compte existe avec cet email, un lien pour changer ton mot de passe vient de partir.");
      }
    } finally {
      setEnvoi(false);
    }
  }

  return (
    <div className={styles.page}>
      <div className={styles.acces}>
        <h1 className={styles.title}>{mode === "inscription" ? "Créer mon compte" : mode === "oubli" ? "Mot de passe oublié" : "Mon compte"}</h1>
        <p className={styles.muted}>
          Un seul compte pour tout FANG : tes commandes, tes mesures, tes points et ton archétype. Tu peux aussi commander sans compte.
        </p>
        <div className={styles.onglets} role="tablist">
          <button type="button" role="tab" aria-selected={mode === "connexion"} onClick={() => setMode("connexion")}>Se connecter</button>
          <button type="button" role="tab" aria-selected={mode === "inscription"} onClick={() => setMode("inscription")}>Créer un compte</button>
        </div>
        <form className={styles.form} onSubmit={valider} noValidate>
          {mode === "inscription" ? (
            <label>Prénom et nom<input value={nom} onChange={(e) => setNom(e.target.value)} autoComplete="name" required /></label>
          ) : null}
          <label>Email<input type="email" value={email} onChange={(e) => setEmail(e.target.value)} autoComplete="email" required /></label>
          {mode !== "oubli" ? (
            <label>Mot de passe<input type="password" value={mdp} onChange={(e) => setMdp(e.target.value)}
              autoComplete={mode === "inscription" ? "new-password" : "current-password"} minLength={8} required /></label>
          ) : null}
          {mode === "inscription" ? (
            <>
              <label>Code de parrainage (si un ami t&apos;en a donné un)<input value={parrain} onChange={(e) => setParrain(e.target.value)} maxLength={8} /></label>
              <label className={styles.check}>
                <input type="checkbox" checked={accord} onChange={(e) => setAccord(e.target.checked)} />
                <span>J&apos;accepte que FANG garde mon profil, mes mesures et mes commandes pour mon compte (voir la <Link href="/pages/confidentialite">politique de confidentialité</Link>).</span>
              </label>
            </>
          ) : null}
          {erreur ? <p className={styles.erreur} role="alert">{erreur}</p> : null}
          {info ? <p className={styles.info} role="status">{info}</p> : null}
          <button type="submit" className="btn btn--plein" disabled={envoi}>
            {envoi ? "Un instant…" : mode === "inscription" ? "Créer mon compte" : mode === "oubli" ? "Recevoir le lien" : "Me connecter"}
          </button>
          {mode === "connexion" ? <button type="button" className={styles.lien} onClick={() => setMode("oubli")}>Mot de passe oublié ?</button> : null}
          {mode === "oubli" ? <button type="button" className={styles.lien} onClick={() => setMode("connexion")}>Retour à la connexion</button> : null}
        </form>
      </div>
    </div>
  );
}

function Tableau({ archetypes }: { archetypes: Arch[] }) {
  const db = supabaseNavigateur();
  const [c, setC] = useState<Compte | null>(null);
  const [erreur, setErreur] = useState<string | null>(null);
  const [ok, setOk] = useState<string | null>(null);

  const charger = useCallback(async () => {
    const { data, error } = await db.rpc("boutique_mon_compte");
    if (error) setErreur(messageErreur(error, "Ton compte n'a pas pu s'afficher."));
    else setC(data as Compte);
  }, [db]);

  useEffect(() => {
    (async () => {
      // Code de parrainage saisi à l'inscription, appliqué une fois le compte confirmé
      let code: string | null = null;
      try { code = window.localStorage.getItem("fang.parrain"); } catch {}
      if (code) {
        const { data } = await db.rpc("boutique_mon_compte");
        const actuel = data as Compte | null;
        if (actuel && !actuel.parraine) await db.rpc("boutique_mon_compte_maj", { p: { nom: actuel.nom, telephone: actuel.telephone ?? "", parrain: code } });
        try { window.localStorage.removeItem("fang.parrain"); } catch {}
      }
      await charger();
    })();
  }, [db, charger]);

  async function enregistrer(p: Record<string, unknown>, message: string) {
    setErreur(null); setOk(null);
    const { error } = await db.rpc("boutique_mon_compte_maj", { p });
    if (error) { setErreur(messageErreur(error)); return false; }
    setOk(message); await charger(); return true;
  }

  if (!c) return <div className={styles.page}>{erreur ? <p className={styles.erreur}>{erreur}</p> : null}</div>;
  const r = c.reglages;
  const lien = typeof window !== "undefined" ? `${window.location.origin}/compte?parrain=${c.code}` : "";

  return (
    <div className={styles.page}>
      <header className={styles.head}>
        <div>
          <p className={styles.kicker}>Mon compte</p>
          <h1 className={styles.title}>Bonjour {c.nom}</h1>
        </div>
        <button type="button" className="btn" onClick={() => db.auth.signOut()}>Me déconnecter</button>
      </header>
      {erreur ? <p className={styles.erreur} role="alert">{erreur}</p> : null}
      {ok ? <p className={styles.info} role="status">{ok}</p> : null}

      <div className={styles.grille}>
        <section className={`${styles.carte} ${styles.points}`} aria-labelledby="pts">
          <h2 id="pts" className={styles.h2}>Mes points</h2>
          <p className={styles.solde}><strong>{c.points}</strong> points</p>
          <p className={styles.muted}>Soit {formatXof(Math.max(0, c.points) * (r.valeur_point_fcfa ?? 0))} de réduction possible sur une commande.</p>
          <ul className={styles.regles}>
            <li>{r.points_par_1000_fcfa} point pour 1 000 FCFA d&apos;achat payé</li>
            <li>{r.points_jeu_par_jour} points par jeu gagné, chaque jour</li>
            <li>{r.points_parrainage} points quand un ami parrainé fait son premier achat</li>
          </ul>
          <p className={styles.drops}>
            {c.dropsEnAvance ? "Tu vois les drops avant tout le monde." : `Encore ${Math.max(0, (r.seuil_drops ?? 0) - c.pointsGagnes)} points gagnés pour voir les drops avant tout le monde.`}
          </p>
          <Link href="/jeu" className="btn btn--plein">Jouer et gagner des points</Link>
        </section>

        <section className={styles.carte} aria-labelledby="parr">
          <h2 id="parr" className={styles.h2}>Parrainer un ami</h2>
          <p className={styles.muted}>Partage ton code. Quand ton ami paie sa première commande, tu gagnes {r.points_parrainage} points.</p>
          <p className={styles.code}>{c.code}</p>
          <div className={styles.row}>
            <button type="button" className="btn" onClick={() => navigator.clipboard?.writeText(lien).then(() => setOk("Lien copié."))}>Copier le lien</button>
            <a className="btn" href={`https://wa.me/?text=${encodeURIComponent(`Rejoins FANG avec mon code ${c.code} : ${lien}`)}`}>Envoyer sur WhatsApp</a>
          </div>
        </section>

        <CadeauOhaso cout={r.cout_nom_ohaso ?? 0} solde={c.points} onFait={async (msg) => { setOk(msg); await charger(); }} onErreur={setErreur} />

        <section className={styles.carte} aria-labelledby="prof">
          <h2 id="prof" className={styles.h2}>Mon profil</h2>
          <Profil c={c} archetypes={archetypes} enregistrer={enregistrer} />
        </section>

        <section className={styles.carte} aria-labelledby="mes">
          <h2 id="mes" className={styles.h2}>Mes mesures</h2>
          <Mesures c={c} enregistrer={enregistrer} />
        </section>

        <section className={styles.carte} aria-labelledby="cmd">
          <h2 id="cmd" className={styles.h2}>Mes commandes</h2>
          {c.commandes.length === 0 ? <p className={styles.muted}>Pas encore de commande. <Link href="/boutique">Voir la boutique</Link></p> : (
            <ul className={styles.liste}>
              {c.commandes.map((o) => (
                <li key={o.numero}><span>{o.numero}<em>{STATUTS[o.statut] ?? o.statut}</em></span><strong>{formatXof(o.total)}</strong></li>
              ))}
            </ul>
          )}
          {c.historique.length > 0 ? (
            <>
              <h3 className={styles.h3}>Mouvements de points</h3>
              <ul className={styles.liste}>
                {c.historique.map((h, i) => (
                  <li key={i}><span>{MOTIFS[h.motif] ?? h.motif}<em>{new Date(h.date).toLocaleDateString("fr-FR")}</em></span><strong>{h.delta > 0 ? `+${h.delta}` : h.delta}</strong></li>
                ))}
              </ul>
            </>
          ) : null}
        </section>
      </div>
    </div>
  );
}

function Profil({ c, archetypes, enregistrer }: { c: Compte; archetypes: Arch[]; enregistrer: (p: Record<string, unknown>, m: string) => Promise<boolean> }) {
  const [nom, setNom] = useState(c.nom);
  const [tel, setTel] = useState(c.telephone ?? "");
  const [arch, setArch] = useState(c.archetype ?? "");
  const [msg, setMsg] = useState(c.messages);
  return (
    <form className={styles.form} onSubmit={(e) => { e.preventDefault(); void enregistrer({ nom, telephone: tel, archetype: arch || null, messages: msg }, "Profil enregistré."); }}>
      <label>Prénom et nom<input value={nom} onChange={(e) => setNom(e.target.value)} autoComplete="name" /></label>
      <label>Téléphone (WhatsApp)<input value={tel} onChange={(e) => setTel(e.target.value)} inputMode="tel" autoComplete="tel" placeholder="+221 …" /></label>
      <label>Mon archétype
        <select value={arch} onChange={(e) => setArch(e.target.value)}>
          <option value="">Je ne sais pas encore</option>
          {archetypes.map((a) => <option key={a.slug} value={a.slug}>{a.name}</option>)}
        </select>
      </label>
      {!arch ? <Link href="/trouve-ton-archetype" className={styles.lienSimple}>Trouver mon archétype</Link> : null}
      <label className={styles.check}>
        <input type="checkbox" checked={msg} onChange={(e) => setMsg(e.target.checked)} />
        <span>Je veux recevoir les drops et les nouvelles de FANG par WhatsApp ou par mail. Je peux l&apos;enlever quand je veux.</span>
      </label>
      <button type="submit" className="btn">Enregistrer</button>
    </form>
  );
}

function Mesures({ c, enregistrer }: { c: Compte; enregistrer: (p: Record<string, unknown>, m: string) => Promise<boolean> }) {
  const [v, setV] = useState<Record<string, string>>(() => Object.fromEntries(MESURES.map(([k]) => [k, c.mesures?.[k]?.toString() ?? ""])));
  return (
    <form className={styles.form} onSubmit={(e) => {
      e.preventDefault();
      const mesures = Object.fromEntries(Object.entries(v).filter(([, x]) => x.trim() !== "").map(([k, x]) => [k, Number(x.replace(",", "."))]));
      void enregistrer({ nom: c.nom, telephone: c.telephone ?? "", mesures }, "Mesures enregistrées. L'atelier les verra à ta prochaine commande.");
    }}>
      <p className={styles.muted}>{c.mesures ? "Tes mesures ont changé ? Mets les à jour." : "En centimètres. Tu les entres une fois, l'atelier les retrouve à chaque commande."}</p>
      <div className={styles.mesures}>
        {MESURES.map(([k, label]) => (
          <label key={k}>{label}<input inputMode="decimal" value={v[k]} onChange={(e) => setV({ ...v, [k]: e.target.value })} placeholder="cm" /></label>
        ))}
      </div>
      <button type="submit" className="btn">Enregistrer mes mesures</button>
    </form>
  );
}

function CadeauOhaso({ cout, solde, onFait, onErreur }: { cout: number; solde: number; onFait: (m: string) => Promise<void>; onErreur: (m: string) => void }) {
  const db = supabaseNavigateur();
  const [prenom, setPrenom] = useState("");
  return (
    <section className={styles.carte} aria-labelledby="cad">
      <h2 id="cad" className={styles.h2}>Ton prénom en Ohaso, offert</h2>
      <p className={styles.muted}>Contre {cout} points, l&apos;atelier brode ou imprime ton prénom en Ohaso sur ta prochaine pièce.</p>
      {prenom ? <p className={`ohaso ${styles.apercu}`} aria-hidden="true">{prenom.toLowerCase()}</p> : null}
      <form className={styles.row} onSubmit={async (e) => {
        e.preventDefault();
        const { error } = await db.rpc("boutique_nom_ohaso", { p_nom: prenom });
        if (error) onErreur(messageErreur(error));
        else { setPrenom(""); await onFait("C'est noté : ton prénom en Ohaso sera sur ta prochaine pièce."); }
      }}>
        <input aria-label="Prénom" value={prenom} onChange={(e) => setPrenom(e.target.value)} maxLength={20} placeholder="Ton prénom" className={styles.input} />
        <button type="submit" className="btn" disabled={solde < cout || prenom.trim().length < 2}>Utiliser {cout} points</button>
      </form>
    </section>
  );
}
