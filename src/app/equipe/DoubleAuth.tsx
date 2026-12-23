"use client";
import { useState } from "react";
import { messageErreur } from "@/lib/erreurs";
import { supabaseNavigateur } from "@/lib/supabase/client";
import styles from "./equipe.module.css";

/** Double vérification : une application comme Google Authenticator donne un code qui change toutes les 30 secondes. */
export function DoubleAuth({ facteur, onOk }: { facteur: string | null; onOk: () => Promise<void> }) {
  const db = supabaseNavigateur();
  const [id, setId] = useState<string | null>(facteur);
  const [cle, setCle] = useState<{ qr: string; secret: string } | null>(null);
  const [code, setCode] = useState("");
  const [erreur, setErreur] = useState<string | null>(null);
  const [envoi, setEnvoi] = useState(false);

  async function inscrire() {
    setErreur(null);
    const { data: f } = await db.auth.mfa.listFactors();
    for (const x of f?.all ?? []) if (x.status !== "verified") await db.auth.mfa.unenroll({ factorId: x.id });
    const { data, error } = await db.auth.mfa.enroll({ factorType: "totp", friendlyName: `FANG équipe ${Date.now()}`, issuer: "FANG" });
    if (error) { setErreur(messageErreur(error)); return; }
    setId(data.id);
    setCle({ qr: data.totp.qr_code, secret: data.totp.secret });
  }

  async function valider(e: React.FormEvent) {
    e.preventDefault();
    if (!id) return;
    setErreur(null);
    setEnvoi(true);
    const { error } = await db.auth.mfa.challengeAndVerify({ factorId: id, code });
    if (error) setErreur(messageErreur(error, "Code incorrect. Attends le code suivant et réessaie."));
    else await onOk();
    setEnvoi(false);
  }

  return (
    <div className={`page page--texte ${styles.double}`}>
      <h1 className="titre">Double vérification</h1>
      {!id ? (
        <>
          <p className="chapeau">Ici il y a les commandes, les mesures et l&apos;argent. Ton mot de passe ne suffit pas : il faut aussi un code donné par ton téléphone.</p>
          <p className="chapeau">Installe Google Authenticator, puis continue.</p>
          <div className="rangee"><button type="button" className="bouton" onClick={() => void inscrire()}>C&apos;est installé, continuer</button></div>
          {erreur ? <p className="message message--erreur" role="alert">{erreur}</p> : null}
        </>
      ) : (
        <form onSubmit={valider}>
          {cle ? (
            <>
              <p>Dans l&apos;application, touche le plus, puis scanne ce carré.</p>
              {/* eslint-disable-next-line @next/next/no-img-element */}
              <img src={cle.qr} alt="Code à scanner avec l'application" width={220} height={220} />
              <p>Sur le même téléphone ? Choisis « saisir une clé » et colle : <code>{cle.secret}</code></p>
            </>
          ) : <p>Ouvre Google Authenticator et recopie le code FANG.</p>}
          <label className="champ"><span>Code à 6 chiffres</span><input value={code} onChange={(e) => setCode(e.target.value.replace(/\D/g, "").slice(0, 6))} inputMode="numeric" autoComplete="one-time-code" autoFocus={!cle} /></label>
          {erreur ? <p className="message message--erreur" role="alert">{erreur}</p> : null}
          <button type="submit" className="bouton" disabled={code.length !== 6 || envoi}>Entrer</button>
        </form>
      )}
    </div>
  );
}
