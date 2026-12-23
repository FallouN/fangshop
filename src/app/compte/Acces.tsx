"use client";
import { useEffect, useState } from "react";
import Image from "next/image";
import { photo } from "@/lib/format";
import { messageErreur } from "@/lib/erreurs";
import { supabaseNavigateur } from "@/lib/supabase/client";
import styles from "./compte.module.css";

type Mode = "connexion" | "inscription" | "oubli";
const TITRES: Record<Mode, string> = { connexion: "Mon compte", inscription: "Créer mon compte", oubli: "Mot de passe oublié" };

/** Après la connexion, on revient là où la personne allait (l'espace équipe par exemple). */
const suite = () => {
  const s = new URLSearchParams(window.location.search).get("suite");
  return s && /^\/[a-z0-9/_-]*$/i.test(s) && !s.startsWith("//") ? s : null;
};

export function Acces({ image }: { image: string | null }) {
  const db = supabaseNavigateur();
  const [mode, setMode] = useState<Mode>("connexion");
  const [email, setEmail] = useState("");
  const [mdp, setMdp] = useState("");
  const [nom, setNom] = useState("");
  const [parrain, setParrain] = useState("");
  const [accord, setAccord] = useState(false);
  const [retour, setRetour] = useState<{ ok: boolean; texte: string } | null>(null);
  const [envoi, setEnvoi] = useState(false);

  useEffect(() => {
    const code = new URLSearchParams(window.location.search).get("parrain");
    if (code) { setParrain(code.toUpperCase().slice(0, 8)); setMode("inscription"); }
  }, []);

  function changer(m: Mode) { setMode(m); setRetour(null); }

  async function valider(e: React.FormEvent) {
    e.preventDefault();
    setRetour(null);
    if (mode === "inscription" && !accord) { setRetour({ ok: false, texte: "Donne ton accord pour que FANG garde ton profil." }); return; }
    if (mode === "inscription" && mdp.length < 10) { setRetour({ ok: false, texte: "Choisis un mot de passe d'au moins 10 caractères." }); return; }
    setEnvoi(true);
    const lien = `${window.location.origin}/auth/callback`;
    if (mode === "connexion") {
      const { error } = await db.auth.signInWithPassword({ email: email.trim(), password: mdp });
      if (error) setRetour({ ok: false, texte: messageErreur(error) });
      else { const s = suite(); if (s) window.location.assign(s); }
    } else if (mode === "inscription") {
      try { if (parrain.trim()) window.localStorage.setItem("fang.parrain", parrain.trim().toUpperCase()); } catch { /* le code pourra être saisi plus tard */ }
      const { data, error } = await db.auth.signUp({ email: email.trim(), password: mdp, options: { data: { nom: nom.trim() }, emailRedirectTo: lien } });
      if (error) setRetour({ ok: false, texte: messageErreur(error) });
      else if (!data.session) setRetour({ ok: true, texte: "Presque fini. Ouvre le mail qu'on vient de t'envoyer et touche le lien, puis reviens te connecter ici." });
    } else {
      const { error } = await db.auth.resetPasswordForEmail(email.trim(), { redirectTo: `${lien}?suite=/compte/mot-de-passe` });
      setRetour(error ? { ok: false, texte: messageErreur(error) } : { ok: true, texte: "Si un compte existe avec cette adresse, un lien vient de partir." });
    }
    setEnvoi(false);
  }

  return (
    <div className={styles.entree}>
      {image ? <div className={styles.image}><Image src={photo(image)} alt="" fill sizes="50vw" /></div> : null}
      <div className={`page ${styles.acces}`}>
      <h1 className="titre">{TITRES[mode]}</h1>
      <p className="chapeau">{mode === "oubli" ? "Écris ton adresse, on t'envoie un lien pour en choisir un nouveau." : "Un seul compte pour tout FANG : tes commandes, tes mesures, tes points et ton archétype."}</p>
      <form onSubmit={valider} noValidate>
        {mode === "inscription" ? <label className="champ"><span>Prénom et nom</span><input value={nom} onChange={(e) => setNom(e.target.value)} autoComplete="name" maxLength={80} /></label> : null}
        <label className="champ"><span>Adresse mail</span><input type="email" value={email} onChange={(e) => setEmail(e.target.value)} autoComplete="email" /></label>
        {mode !== "oubli" ? (
          <label className="champ"><span>Mot de passe{mode === "inscription" ? ", 10 caractères au moins" : ""}</span><input type="password" value={mdp} onChange={(e) => setMdp(e.target.value)} autoComplete={mode === "inscription" ? "new-password" : "current-password"} /></label>
        ) : null}
        {mode === "inscription" ? (
          <>
            <label className="champ"><span>Code de parrainage, si un ami t&apos;en a donné un</span><input value={parrain} onChange={(e) => setParrain(e.target.value)} maxLength={8} autoCapitalize="characters" /></label>
            <label className="case"><input type="checkbox" checked={accord} onChange={(e) => setAccord(e.target.checked)} /><span>FANG peut garder mon profil, mes mesures et mes commandes. <a href="/pages/confidentialite" target="_blank" rel="noopener">Ce qu&apos;on en fait</a></span></label>
          </>
        ) : null}
        {retour ? <p className={`message message--${retour.ok ? "ok" : "erreur"}`} role={retour.ok ? "status" : "alert"}>{retour.texte}</p> : null}
        <button type="submit" className="bouton" disabled={envoi || !email}>{envoi ? "Un instant" : mode === "connexion" ? "Me connecter" : mode === "inscription" ? "Créer mon compte" : "Recevoir le lien"}</button>
      </form>
      <p className={styles.autres}>
        {mode === "connexion" ? <><button type="button" onClick={() => changer("inscription")}>Créer un compte</button><button type="button" onClick={() => changer("oubli")}>Mot de passe oublié</button></> : <button type="button" onClick={() => changer("connexion")}>J&apos;ai déjà un compte</button>}
      </p>
      </div>
    </div>
  );
}
