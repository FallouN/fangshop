"use client";
import { useState } from "react";
import Link from "next/link";
import { useRouter } from "next/navigation";
import { messageErreur } from "@/lib/erreurs";
import { base } from "@/lib/supabase/leger";
import { GENRES } from "@/lib/suivi";
import styles from "./suivi.module.css";

export function DemandeRetour({ code, jusque }: { code: string; jusque: string }) {
  const router = useRouter();
  const [genre, setGenre] = useState("");
  const [mot, setMot] = useState("");
  const [erreur, setErreur] = useState<string | null>(null);
  const [envoi, setEnvoi] = useState(false);
  return (
    <section className={styles.retours}>
      <h2>Quelque chose ne va pas ?</h2>
      <p>Tu peux demander jusqu&apos;au {jusque}. <Link href="/pages/retours">Lire les règles</Link></p>
      <form onSubmit={async (e) => {
        e.preventDefault();
        setEnvoi(true);
        const { error } = await (await base()).rpc("boutique_retour_demander", { p_code: code, p_genre: genre, p_message: mot });
        setEnvoi(false);
        if (error) setErreur(messageErreur(error)); else router.refresh();
      }}>
        <fieldset className={styles.choix}><legend className="cache">Ce qu&apos;il te faut</legend>{Object.entries(GENRES).map(([k, l]) => <label key={k}><input type="radio" name="genre" checked={genre === k} onChange={() => setGenre(k)} /><span>{l}</span></label>)}</fieldset>
        <label className="champ"><span>Ce qui ne va pas</span><textarea rows={3} value={mot} maxLength={1000} onChange={(e) => setMot(e.target.value)} placeholder="Les manches sont trop longues de 3 cm" /></label>
        {erreur ? <p className="message message--erreur" role="alert">{erreur}</p> : null}
        <button type="submit" className="bouton" disabled={envoi || !genre || mot.trim().length < 5}>Envoyer ma demande</button>
      </form>
    </section>
  );
}
