"use client";
import { useState } from "react";
import { useRouter } from "next/navigation";
import { supabaseNavigateur, messageErreur } from "@/lib/supabase/client";
import styles from "../compte.module.css";

export default function NouveauMotDePasse() {
  const db = supabaseNavigateur();
  const router = useRouter();
  const [mdp, setMdp] = useState("");
  const [erreur, setErreur] = useState<string | null>(null);
  return (
    <div className={styles.page}>
      <div className={styles.acces}>
        <h1 className={styles.title}>Nouveau mot de passe</h1>
        <form className={styles.form} onSubmit={async (e) => {
          e.preventDefault();
          if (mdp.length < 8) { setErreur("Le mot de passe doit faire au moins 8 caractères."); return; }
          const { error } = await db.auth.updateUser({ password: mdp });
          if (error) setErreur(messageErreur(error, "Le lien a expiré. Redemande un lien depuis la page compte."));
          else router.push("/compte");
        }}>
          <label>Nouveau mot de passe<input type="password" value={mdp} onChange={(e) => setMdp(e.target.value)} autoComplete="new-password" minLength={8} /></label>
          {erreur ? <p className={styles.erreur} role="alert">{erreur}</p> : null}
          <button type="submit" className="btn btn--plein">Enregistrer</button>
        </form>
      </div>
    </div>
  );
}
