import type { Metadata } from "next";
import styles from "../pages/[slug]/info.module.css";

export const metadata: Metadata = { title: "Mentions légales" };

/* À compléter avant la mise en ligne : raison sociale exacte, NINEA, RCCM, adresse. */
export default function MentionsLegales() {
  return (
    <article className={styles.page}>
      <h1 className={styles.title}>Mentions légales</h1>
      <p className={styles.intro}>Qui édite ce site, et qui l&apos;héberge.</p>
      <section className={styles.section}>
        <h2>Éditeur</h2>
        <p>FANG, maison de luxe créatif, Dakar, Sénégal.</p>
        <p>Directeur de la publication : Fallou Ngom.</p>
        <p>Contact : WhatsApp +221 77 306 33 56.</p>
      </section>
      <section className={styles.section}>
        <h2>Hébergeur</h2>
        <p>Vercel Inc., 440 N Barranca Ave #4133, Covina, CA 91723, États-Unis.</p>
      </section>
      <section className={styles.section}>
        <h2>Site</h2>
        <p>Site réalisé par FangTech.</p>
      </section>
      <section className={styles.section}>
        <h2>Propriété</h2>
        <p>Les textes, photos, modèles 3D, l&apos;alphabet Ohaso et les archétypes appartiennent à FANG. Toute reproduction demande une autorisation écrite.</p>
      </section>
    </article>
  );
}
