import Image from "next/image";
import Link from "next/link";
import { notFound } from "next/navigation";
import type { Metadata } from "next";
import { getCatalogue } from "@/lib/catalogue";
import { dansLaMonnaie } from "@/lib/prix";
import { nomPiece, photo } from "@/lib/format";
import { chemin, GENRES, ouEnEst, REPONSES, type Suivi } from "@/lib/suivi";
import { supabaseServeur } from "@/lib/supabase/server";
import { DemandeRetour } from "./DemandeRetour";
import styles from "./suivi.module.css";

export const metadata: Metadata = { title: "Ma commande", robots: { index: false }, referrer: "no-referrer" };
const jour = (d: string) => new Date(d).toLocaleDateString("fr-FR", { weekday: "long", day: "numeric", month: "long", timeZone: "Africa/Dakar" });

/** Le lien reçu par le client. Il ne montre ni nom, ni numéro, ni adresse : quelqu'un à qui on le transfère ne voit que la pièce. */
export default async function PageSuivi({ params }: { params: Promise<{ code: string }> }) {
  const { code } = await params;
  if (!/^[0-9a-f]{32}$/.test(code)) notFound();
  const { data, error } = await (await supabaseServeur()).rpc("boutique_suivi", { p_code: code });
  if (error) throw new Error("Suivi injoignable");
  const s = data as Suivi | null;
  if (!s) notFound();
  const { whatsapp, textes, reglages } = await getCatalogue();
  const arretee = s.statut === "annulee" || s.statut === "remboursee";
  const reste = arretee ? 0 : s.total - s.recu;
  const etapes = chemin(s);
  const ici = etapes.findLastIndex((x) => x.fait);
  return (
    <div className="page page--texte">
      <h1 className="titre">{ouEnEst(s.statut, s.etape, s.zone)}</h1>
      <p className="chapeau">Commande {s.numero}{s.pretLe && !arretee && !["expediee", "livree"].includes(s.statut) && s.etape !== "prete" ? `. L'atelier la prévoit pour ${jour(s.pretLe)}.` : "."}</p>

      <ul className={styles.pieces}>{s.pieces.map((p, i) => (
        <li key={i}>{p.image ? <Image src={photo(p.image)} alt="" width={96} height={144} sizes="96px" /> : null}
          <p><b>{p.qty > 1 ? `${p.qty} x ` : ""}{nomPiece(p.titre).nom}</b>{p.taille === "À tes mesures" ? p.taille : `Taille ${p.taille}`}{p.tissu ? `, en ${p.tissu}` : ""}</p></li>
      ))}</ul>

      {arretee ? null : (
        <ol className={styles.chemin}>{etapes.map((e, i) => (
          <li key={e.nom} data-fait={e.fait || undefined} aria-current={i === ici ? "step" : undefined}><b>{e.nom}</b>{e.fait && e.date ? <span>{jour(e.date)}</span> : null}</li>
        ))}</ol>
      )}

      {reste > 0 ? <div className={styles.reste}><p>Il reste à payer</p><b>{dansLaMonnaie(reste, s.devise && s.taux ? { devise: s.devise, taux: s.taux } : null)}</b>{s.livraisonAFixer ? <p>sans la livraison, que l&apos;atelier te confirme.</p> : null}{textes.consigne_paiement ? <p>{textes.consigne_paiement}</p> : null}</div> : null}

      <div className="rangee">
        <a className="bouton" href={`https://wa.me/${whatsapp}?text=${encodeURIComponent(`Bonjour FANG, c'est pour ma commande ${s.numero}.`)}`}>Écrire à l&apos;atelier</a>
        {s.recu > 0 && ["en_attente", "payee", "en_preparation"].includes(s.statut) && (!s.etape || s.etape === "coupe") && s.pieces.some((p) => p.taille === "À tes mesures") ? <Link className="bouton bouton--creme" href="/compte">Donner mes mesures</Link> : null}
        {s.etape === "prete" && s.statut === "en_preparation" && s.zone === "retrait" && reglages.rdv_ouverts === 1 ? <Link className="bouton bouton--sombre" href="/rendez-vous?pour=retrait">Choisir une heure pour passer</Link> : null}
      </div>

      {s.retours.length ? (
        <section className={styles.retours}><h2>Tes demandes</h2>{s.retours.map((r) => <div key={r.date} className="message"><b>{GENRES[r.genre]}</b>, {jour(r.date)}. {REPONSES[r.statut]}{r.reponse ? <p>{r.reponse}</p> : null}</div>)}</section>
      ) : null}
      {s.retourJusque && new Date(s.retourJusque) > new Date() && !s.retours.some((r) => ["nouvelle", "acceptee"].includes(r.statut)) ? <DemandeRetour code={code} jusque={jour(s.retourJusque)} /> : null}
    </div>
  );
}
