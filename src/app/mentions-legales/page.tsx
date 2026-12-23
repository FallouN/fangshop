import type { Metadata } from "next";
import { getCatalogue } from "@/lib/catalogue";
import styles from "../pages/[slug]/info.module.css";

export const metadata: Metadata = { title: "Mentions légales" };

/** Les informations de l'entreprise se remplissent dans l'espace équipe, onglet Réglages. */
export default async function MentionsLegales() {
  const { textes: t, whatsapp } = await getCatalogue();
  const lignes = [
    [t.raison_sociale || "FANG", t.forme_juridique].filter(Boolean).join(", "),
    t.adresse, t.ninea && `NINEA : ${t.ninea}`, t.rccm && `RCCM : ${t.rccm}`,
    `WhatsApp : +${whatsapp}`, t.email && `Mail : ${t.email}`, "Directeur de la publication : Fallou Ngom.",
  ].filter(Boolean);
  return (
    <article className={styles.page}>
      <h1 className="titre">Mentions légales</h1>
      <section><h2>Éditeur</h2>{lignes.map((l) => <p key={l}>{l}</p>)}</section>
      {t.cdp ? <section><h2>Données personnelles</h2><p>Déclaration à la CDP, récépissé {t.cdp}.</p></section> : null}
      <section><h2>Hébergement</h2><p>Vercel Inc., 440 N Barranca Ave #4133, Covina, CA 91723, États Unis.</p><p>Base de données : Supabase.</p></section>
      <section><h2>Propriété</h2><p>Les textes, les photos, les modèles 3D, l&apos;alphabet Ohaso et les archétypes appartiennent à FANG. Demande une autorisation écrite avant de les reprendre.</p></section>
      <section><h2>Réalisation</h2><p>Site réalisé par FangTech.</p></section>
    </article>
  );
}
