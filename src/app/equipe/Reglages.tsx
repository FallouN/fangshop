"use client";
import { useState } from "react";
import { lireContenu } from "@/lib/contenu";
import { messageErreur } from "@/lib/erreurs";
import { useAtelier } from "./atelier";
import { REGLAGES_PHOTO } from "./PhotoEtMesures";
import { entier } from "./types";
import styles from "./equipe.module.css";

export function Reglages() {
  const { a, enregistrer } = useAtelier();
  const reglages = a.reglages.filter((x) => !REGLAGES_PHOTO.test(x.cle));
  const [t, setT] = useState(() => Object.fromEntries(a.textes.map((x) => [x.cle, x.valeur])));
  const [r, setR] = useState(() => Object.fromEntries(reglages.map((x) => [x.cle, String(x.valeur)])));
  const groupes = [...new Set(a.textes.map((x) => x.groupe))];
  const textesChanges = a.textes.filter((x) => t[x.cle] !== x.valeur);
  const reglagesChanges = reglages.filter((x) => entier(r[x.cle]) !== x.valeur);
  return (
    <>
      <h1>Réglages</h1>
      <form className={styles.editeur} onSubmit={(e) => { e.preventDefault(); void enregistrer((db) => Promise.all(textesChanges.map((x) => db.from("boutique_textes").update({ valeur: t[x.cle].trim() }).eq("cle", x.cle))), "Textes enregistrés."); }}>
        {groupes.map((g) => (
          <fieldset key={g} className={styles.groupe}><legend>{g}</legend>
            {a.textes.filter((x) => x.groupe === g).map((x) => <label key={x.cle} className="champ"><span>{x.libelle}</span>{["annonce", "consigne_paiement"].includes(x.cle) ? <textarea rows={2} value={t[x.cle]} maxLength={500} onChange={(e) => setT({ ...t, [x.cle]: e.target.value })} /> : <input value={t[x.cle]} maxLength={200} onChange={(e) => setT({ ...t, [x.cle]: e.target.value })} />}</label>)}
          </fieldset>
        ))}
        <button type="submit" className="bouton" disabled={!textesChanges.length}>Enregistrer les textes</button>
      </form>
      <form className={styles.editeur} onSubmit={(e) => { e.preventDefault(); void enregistrer((db) => Promise.all(reglagesChanges.map((x) => db.from("boutique_reglages").update({ valeur: entier(r[x.cle]) }).eq("cle", x.cle))), "Réglages enregistrés."); }}>
        <fieldset className={styles.groupe}><legend>Points, drops, cartes, rendez vous et retours</legend>
          {reglages.map((x) => <label key={x.cle} className="champ"><span>{x.libelle}</span><input inputMode="numeric" value={r[x.cle]} onChange={(e) => setR({ ...r, [x.cle]: e.target.value })} maxLength={7} /></label>)}
        </fieldset>
        <button type="submit" className="bouton" disabled={!reglagesChanges.length || reglagesChanges.some((x) => entier(r[x.cle]) === null)}>Enregistrer les réglages</button>
      </form>
      <Sauvegarde />
      <Menage />
    </>
  );
}

/** Une copie complète de la boutique, à garder sur un disque ou dans Drive. */
function Sauvegarde() {
  const { db, dire } = useAtelier();
  const [envoi, setEnvoi] = useState(false);
  async function garder() {
    setEnvoi(true);
    const { data, error } = await db.rpc("boutique_sauvegarde");
    setEnvoi(false);
    if (error) { dire(messageErreur(error)); return; }
    const url = URL.createObjectURL(new Blob([JSON.stringify(data, null, 1)], { type: "application/json" }));
    Object.assign(document.createElement("a"), { href: url, download: `fang-sauvegarde-${new Date().toISOString().slice(0, 10)}.json` }).click();
    URL.revokeObjectURL(url);
    dire("Sauvegarde téléchargée. Elle contient les données des clients : range la dans un endroit privé.", true);
  }
  return <section><h2>Sauvegarde</h2><p className={styles.dit}>Pièces, commandes, clients, textes et comptes, dans un seul fichier. Fais le une fois par semaine. Les photos n&apos;y sont pas.</p><button type="button" className="bouton bouton--sombre" disabled={envoi} onClick={() => void garder()}>{envoi ? "Un instant" : "Télécharger la sauvegarde"}</button></section>;
}

/** Les photos remplacées restent en réserve (pour pouvoir annuler). Ici on les efface pour de bon, si on veut. */
function Menage() {
  const { db, a, dire } = useAtelier();
  const [seules, setSeules] = useState<string[] | null>(null);
  async function chercher() {
    const trouvees: string[] = [];
    const visiter = async (dossier: string): Promise<void> => {
      const { data } = await db.storage.from("boutique").list(dossier, { limit: 1000 });
      for (const x of data ?? []) {
        const chemin = dossier ? `${dossier}/${x.name}` : x.name;
        if (x.id === null) await visiter(chemin); else trouvees.push(chemin);
      }
    };
    await visiter("");
    const utiles = [...a.pieces.flatMap((p) => [...p.images, p.decoupe, ...p.tissus.map((t) => t.preview_path)]), ...a.tissus.map((t) => t.photo_path), ...a.pages.map((p) => p.image), lireContenu(a.contenu).medias.affiche, lireContenu(a.contenu).medias.atelier, ...a.chapitres.flatMap((c) => [c.cover, c.cover_portrait, ...c.gallery]), ...a.archetypes.map((x) => x.cover_path)].filter((x): x is string => Boolean(x));
    setSeules(trouvees.filter((c) => !utiles.some((u) => u.endsWith(`/boutique/${c}`))));
  }
  return (
    <section>
      <h2>Photos en réserve</h2>
      <p className={styles.dit}>{seules === null ? "Quand tu changes une photo, l'ancienne est gardée au cas où." : seules.length ? `${seules.length} photo${seules.length > 1 ? "s ne servent" : " ne sert"} plus nulle part.` : "Aucune photo inutile."}</p>
      {seules?.length ? <button type="button" className={`bouton ${styles.danger}`} onClick={async () => { const { error } = await db.storage.from("boutique").remove(seules); if (error) dire("Le ménage n'a pas marché."); else { dire("Photos effacées.", true); setSeules([]); } }}>Les effacer pour toujours</button> : <button type="button" className="bouton bouton--sombre" onClick={() => void chercher()}>Regarder</button>}
    </section>
  );
}
