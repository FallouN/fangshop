"use client";
import { useState } from "react";
import { useRouter } from "next/navigation";
import { messageErreur } from "@/lib/erreurs";
import { supabaseNavigateur } from "@/lib/supabase/client";
import styles from "../compte.module.css";

export default function NouveauMotDePasse() {
  const router = useRouter();
  const [mdp, setMdp] = useState("");
  const [erreur, setErreur] = useState<string | null>(null);
  async function enregistrer(e: React.FormEvent) {
    e.preventDefault();
    if (mdp.length < 10) { setErreur("Choisis un mot de passe d'au moins 10 caractères."); return; }
    const { error } = await supabaseNavigateur().auth.updateUser({ password: mdp });
    if (error) setErreur(messageErreur(error, "Ce lien a expiré. Redemande un lien depuis la page compte."));
    else router.push("/compte");
  }
  return (
    <div className={`page ${styles.acces}`}>
      <h1 className="titre">Nouveau mot de passe</h1>
      <form onSubmit={enregistrer}>
        <label className="champ"><span>10 caractères au moins</span><input type="password" value={mdp} onChange={(e) => setMdp(e.target.value)} autoComplete="new-password" /></label>
        {erreur ? <p className="message message--erreur" role="alert">{erreur}</p> : null}
        <button type="submit" className="bouton">Enregistrer</button>
      </form>
    </div>
  );
}
