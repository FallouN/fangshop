"use client";
import { useMemo, useState } from "react";
import Image from "next/image";
import { photo, prix } from "@/lib/format";
import { useAtelier } from "./atelier";
import { Facture } from "./Facture";
import { useVentes } from "./useVentes";
import { entier, jour, MOYENS, STATUTS, wa, type CommandeA } from "./types";
import styles from "./equipe.module.css";

const SUIVANT: Record<string, [string, string]> = { payee: ["en_preparation", "Commencer à l'atelier"], en_preparation: ["expediee", "Marquer expédiée"], expediee: ["livree", "Marquer livrée"] };
const FILTRES = [["ouvertes", "À traiter"], ["en_attente", "En attente"], ["payee", "Payées"], ["en_preparation", "À l'atelier"], ["expediee", "Expédiées"], ["livree", "Livrées"], ["annulee", "Annulées"], ["", "Toutes"]] as const;
const message = (c: CommandeA) => {
  const debut = `Bonjour ${(c.shipping_address?.nom ?? c.client ?? "").split(" ")[0]}, ici FANG. `;
  return debut + ({
    en_attente: `Ta commande ${c.number} est prête à être lancée. Le total est de ${prix(c.total_xof)}.`,
    payee: `Ton paiement pour ${c.number} est bien reçu, merci. L'atelier commence.`,
    en_preparation: `Ta commande ${c.number} est à l'atelier.`,
    expediee: `Ta commande ${c.number} est en route.`,
    livree: `Ta commande ${c.number} est arrivée. Comment tu la portes ?`,
  }[c.status] ?? "");
};

export function Commandes() {
  const v = useVentes();
  const [filtre, setFiltre] = useState<string>("ouvertes");
  const [cherche, setCherche] = useState("");
  const [facture, setFacture] = useState<CommandeA | null>(null);
  const liste = useMemo(() => {
    const q = cherche.trim().toLowerCase();
    return (v?.commandes ?? []).filter((c) => (filtre === "ouvertes" ? !["livree", "annulee", "remboursee"].includes(c.status) : !filtre || c.status === filtre))
      .filter((c) => !q || [c.number, c.client, c.telephone, c.shipping_address?.nom, c.shipping_address?.ville].some((x) => x?.toLowerCase().includes(q)));
  }, [v, filtre, cherche]);

  if (facture) return <Facture c={facture} fermer={() => setFacture(null)} />;
  return (
    <>
      <h1>Commandes</h1>
      <nav className={styles.choix} aria-label="Filtrer">{FILTRES.map(([id, l]) => <button key={id} type="button" aria-pressed={filtre === id} onClick={() => setFiltre(id)}>{l}</button>)}</nav>
      <label className={`champ ${styles.cherche}`}><span>Numéro, nom, téléphone ou ville</span><input type="search" value={cherche} onChange={(e) => setCherche(e.target.value)} /></label>
      {v && !liste.length ? <p className={styles.dit}>Aucune commande ici.</p> : null}
      <div className={styles.fiches}>{liste.map((c) => <Fiche key={c.id} c={c} voirFacture={() => setFacture(c)} />)}</div>
    </>
  );
}

function Fiche({ c, voirFacture }: { c: CommandeA; voirFacture: () => void }) {
  const { role, a, enregistrer } = useAtelier();
  const [liv, setLiv] = useState(c.shipping_xof ? String(c.shipping_xof) : "");
  const [paie, setPaie] = useState({ moyen: "wave", ref: "", montant: "", frais: "" });
  const [encaisser, setEncaisser] = useState(false);
  const [annuler, setAnnuler] = useState(false);
  const vend = role !== "compta";
  const recu = c.paiements.reduce((n, p) => n + p.montant, 0);
  const tel = c.shipping_address?.telephone ?? c.telephone;
  const zone = a.zones.find((z) => z.id === c.shipping_zone);
  const suivant = SUIVANT[c.status];
  const statut = (s: string, ok: string) => void enregistrer((db) => db.rpc("boutique_commande_suivre", { p_id: c.id, p_statut: s }), ok);
  const finie = ["annulee", "remboursee"].includes(c.status);

  return (
    <article className={styles.fiche}>
      <header><h2>{c.number}</h2><b data-statut={c.status}>{STATUTS[c.status]}</b><span>{jour(c.created_at, true)}</span></header>
      <p><b>{c.shipping_address?.nom ?? c.client}</b>, {[c.shipping_address?.adresse, c.shipping_address?.ville].filter(Boolean).join(", ")}</p>
      <ul className={styles.lignes}>
        {c.lignes.map((l, i) => (
          <li key={i}>{l.image ? <Image src={photo(l.image)} alt="" width={56} height={84} sizes="56px" /> : <i />}<div><b>{l.qty > 1 ? `${l.qty} x ` : ""}{l.titre}</b><p>{l.surMesure ? "À ses mesures" : `Taille ${l.taille}`}{l.tissu ? `, en ${l.tissu}` : ""}{l.prenom ? `, prénom en Ohaso : ${l.prenom}` : ""}</p></div><span>{prix(l.prix * l.qty)}</span></li>
        ))}
      </ul>
      {c.mesures ? <p className={styles.dit}>Mesures : {Object.entries(c.mesures).map(([k, x]) => `${k} ${x}`).join(", ")}</p> : c.lignes.some((l) => l.surMesure) ? <p className="message message--erreur">Mesures à demander au client.</p> : null}
      {c.notes ? <p className="message">{c.notes}</p> : null}
      <p>{[c.discount_xof ? `Réduction ${prix(c.discount_xof)}${c.promo_code ? ` (${c.promo_code})` : ""}` : "", zone ? `${zone.nom} : ${c.shipping_xof ? prix(c.shipping_xof) : zone.prix_xof === null ? "prix à fixer" : "gratuit"}` : "", c.source ? `Venue du lien ${a.liens.find((x) => x.code === c.source)?.nom ?? c.source}` : ""].filter(Boolean).join(". ")}</p>
      <p className={styles.somme}><b>{prix(c.total_xof)}</b>{recu > 0 ? <span>{recu >= c.total_xof ? `Payée, ${c.paiements.map((p) => MOYENS[p.moyen]).join(" et ")}` : `${prix(recu)} reçus, reste ${prix(c.total_xof - recu)}`}</span> : null}</p>

      {vend && c.status === "en_attente" && c.shipping_zone !== "retrait" ? (
        <form className={styles.enligne} onSubmit={(e) => { e.preventDefault(); void enregistrer((db) => db.rpc("boutique_livraison_fixer", { p_id: c.id, p_prix: entier(liv) }), "Prix de livraison enregistré."); }}>
          <label className="champ"><span>Prix de la livraison, FCFA</span><input inputMode="numeric" value={liv} onChange={(e) => setLiv(e.target.value)} /></label>
          <button type="submit" className="bouton bouton--sombre" disabled={entier(liv) === null}>Fixer</button>
        </form>
      ) : null}

      {encaisser ? (
        <form className={styles.encaisser} onSubmit={(e) => {
          e.preventDefault();
          void enregistrer((db) => db.rpc("boutique_encaisser", { p_id: c.id, p_moyen: paie.moyen, p_ref: paie.ref, p_montant: entier(paie.montant || String(c.total_xof - recu)), p_frais: entier(paie.frais) ?? 0 }), "Paiement enregistré.").then((ok) => { if (ok) { setEncaisser(false); setPaie({ moyen: "wave", ref: "", montant: "", frais: "" }); } });
        }}>
          <label className="champ"><span>Moyen</span><select value={paie.moyen} onChange={(e) => setPaie({ ...paie, moyen: e.target.value })}>{Object.entries(MOYENS).filter(([k]) => k !== "whatsapp").map(([k, l]) => <option key={k} value={k}>{l}</option>)}</select></label>
          <label className="champ"><span>Montant reçu</span><input inputMode="numeric" value={paie.montant} placeholder={String(c.total_xof - recu)} onChange={(e) => setPaie({ ...paie, montant: e.target.value })} /></label>
          <label className="champ"><span>Frais du service</span><input inputMode="numeric" value={paie.frais} placeholder="0" onChange={(e) => setPaie({ ...paie, frais: e.target.value })} /></label>
          <label className="champ"><span>Référence de la transaction</span><input value={paie.ref} onChange={(e) => setPaie({ ...paie, ref: e.target.value })} maxLength={80} /></label>
          <button type="submit" className="bouton">Enregistrer le paiement</button>
        </form>
      ) : null}

      <footer>
        {suivant && vend ? <button type="button" className="bouton" onClick={() => statut(suivant[0], `${c.number} : ${STATUTS[suivant[0]].toLowerCase()}.`)}>{suivant[1]}</button> : null}
        {!finie && recu < c.total_xof ? <button type="button" className={`bouton ${suivant ? "bouton--sombre" : ""}`} onClick={() => setEncaisser((x) => !x)}>{encaisser ? "Fermer" : "Encaisser"}</button> : null}
        {tel && vend ? <a className="bouton bouton--sombre" href={wa(tel, message(c))} target="_blank" rel="noopener noreferrer">WhatsApp</a> : null}
        <button type="button" className="bouton bouton--sombre" onClick={voirFacture}>Facture</button>
        {vend && !finie ? (annuler
          ? <button type="button" className={`bouton ${styles.danger}`} onClick={() => statut(recu > 0 ? "remboursee" : "annulee", recu > 0 ? "Commande remboursée." : "Commande annulée.")}>{recu > 0 ? "Oui, remboursée" : "Oui, annuler"}</button>
          : <button type="button" className="bouton bouton--sombre" onClick={() => setAnnuler(true)}>Annuler</button>) : null}
      </footer>
    </article>
  );
}
