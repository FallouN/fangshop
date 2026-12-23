"use client";
import { Logo } from "@/components/Logo";
import { prix } from "@/lib/format";
import { useAtelier } from "./atelier";
import { jour, MOYENS, type CommandeA } from "./types";
import styles from "./facture.module.css";

/** Facture à imprimer ou à enregistrer en PDF depuis la fenêtre d'impression. */
export function Facture({ c, fermer }: { c: CommandeA; fermer: () => void }) {
  const { a } = useAtelier();
  const t = Object.fromEntries(a.textes.map((x) => [x.cle, x.valeur]));
  const recu = c.paiements.reduce((n, p) => n + p.montant, 0);
  const zone = a.zones.find((z) => z.id === c.shipping_zone);
  const manque = [["raison_sociale", "la raison sociale"], ["ninea", "le NINEA"], ["rccm", "le RCCM"]].filter(([k]) => !t[k]).map(([, l]) => l);
  return (
    <>
      <div className={styles.outils}>
        <button type="button" className="bouton" onClick={() => window.print()}>Imprimer ou garder en PDF</button>
        <button type="button" className="bouton bouton--sombre" onClick={fermer}>Revenir aux commandes</button>
        {manque.length ? <p className="message message--erreur">Il manque {manque.join(", ")} : à remplir dans Réglages.</p> : null}
      </div>
      <article className={styles.facture} data-imprimer="">
        <header>
          <Logo />
          <div><h1>{recu >= c.total_xof ? "Facture" : "Facture à payer"}</h1><p>{c.number}, le {jour(c.created_at)}</p></div>
        </header>
        <div className={styles.parties}>
          <div><h2>{t.raison_sociale || "FANG"}</h2>{[t.forme_juridique, t.adresse, t.ninea && `NINEA ${t.ninea}`, t.rccm && `RCCM ${t.rccm}`, t.email].filter(Boolean).map((x) => <p key={x}>{x}</p>)}</div>
          <div><h2>{c.shipping_address?.nom ?? c.client}</h2>{[c.shipping_address?.adresse, c.shipping_address?.ville, c.shipping_address?.telephone ?? c.telephone].filter(Boolean).map((x) => <p key={x}>{x}</p>)}</div>
        </div>
        <table>
          <thead><tr><th scope="col">Pièce</th><th scope="col">Taille</th><th scope="col">Quantité</th><th scope="col">Prix</th><th scope="col">Total</th></tr></thead>
          <tbody>{c.lignes.map((l, i) => <tr key={i}><td>{l.titre}{l.tissu ? `, en ${l.tissu}` : ""}{l.prenom ? `, prénom en Ohaso : ${l.prenom}` : ""}</td><td>{l.surMesure ? "Sur mesure" : l.taille}</td><td>{l.qty}</td><td>{prix(l.prix)}</td><td>{prix(l.prix * l.qty)}</td></tr>)}</tbody>
          <tfoot>
            {c.discount_xof ? <tr><th colSpan={4} scope="row">Réduction</th><td>moins {prix(c.discount_xof)}</td></tr> : null}
            {zone ? <tr><th colSpan={4} scope="row">{zone.nom}</th><td>{prix(c.shipping_xof)}</td></tr> : null}
            <tr className={styles.total}><th colSpan={4} scope="row">Total</th><td>{prix(c.total_xof)}</td></tr>
            {c.paiements.map((p) => <tr key={p.ref}><th colSpan={4} scope="row">Reçu par {MOYENS[p.moyen]} le {jour(p.date)}</th><td>{prix(p.montant)}</td></tr>)}
            {recu > 0 && recu < c.total_xof ? <tr><th colSpan={4} scope="row">Reste à payer</th><td>{prix(c.total_xof - recu)}</td></tr> : null}
          </tfoot>
        </table>
      </article>
    </>
  );
}
