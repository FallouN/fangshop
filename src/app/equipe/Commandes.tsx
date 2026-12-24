"use client";
import { useMemo, useState } from "react";
import Image from "next/image";
import { photo, prix } from "@/lib/format";
import { useAtelier } from "./atelier";
import { Facture } from "./Facture";
import { ETAPES, GENRES, type Etape } from "@/lib/suivi";
import { lireMesures, manquantes, nommer } from "@/lib/mesures";
import { dansLaMonnaie, nomDuPays } from "@/lib/prix";
import { useVentes } from "./useVentes";
import { entier, jour, MOYENS, STATUTS, wa, type CommandeA, type RetourA } from "./types";
import styles from "./equipe.module.css";

/** Le geste suivant, selon l'endroit où en est la commande. */
function suivant(c: CommandeA, recu: number): { etape?: Etape; statut?: string; label: string } | null {
  if (c.status === "en_attente") return recu > 0 ? { etape: "coupe", label: "Commencer avec l'acompte" } : null;
  if (c.status === "payee") return { etape: "coupe", label: "Commencer à l'atelier" };
  if (c.status === "expediee") return { statut: "livree", label: "Marquer livrée" };
  if (c.status !== "en_preparation") return null;
  if (c.etape === "prete") return c.shipping_zone === "retrait" ? { statut: "livree", label: "Remise au client" } : { statut: "expediee", label: "Marquer expédiée" };
  return c.etape === "couture" ? { etape: "prete", label: "Elle est prête" } : { etape: "couture", label: "Passer à la couture" };
}
const FILTRES = [["ouvertes", "À traiter"], ["en_attente", "En attente"], ["payee", "Payées"], ["en_preparation", "À l'atelier"], ["expediee", "Expédiées"], ["retours", "Retouches et échanges"], ["livree", "Livrées"], ["annulee", "Annulées"], ["", "Toutes"]] as const;
const jourLong = (d: string) => new Date(`${d}T12:00:00Z`).toLocaleDateString("fr-FR", { weekday: "long", day: "numeric", month: "long", timeZone: "UTC" });
const message = (c: CommandeA) => {
  const debut = `Bonjour ${(c.shipping_address?.nom ?? c.client ?? "").split(" ")[0]}, ici FANG. `;
  const lien = `\n\nPour la suivre : ${window.location.origin}/suivi/${c.suivi_code}`;
  const pret = c.pret_le ? ` Elle est prévue pour ${jourLong(c.pret_le)}.` : "";
  return debut + ({
    en_attente: `Ta commande ${c.number} est prête à être lancée. Le total est de ${dansLaMonnaie(c.total_xof, c.devise && c.taux ? { devise: c.devise, taux: c.taux } : null)}.`,
    payee: `Ton paiement pour ${c.number} est bien reçu, merci. L'atelier commence.`,
    en_preparation: c.etape === "prete" ? `Ta commande ${c.number} est prête.${c.shipping_zone === "retrait" ? " Elle t'attend à la boutique de Ouakam." : ""}` : `Ta commande ${c.number} est à l'atelier.${pret}`,
    expediee: `Ta commande ${c.number} est en route.`,
    livree: `Ta commande ${c.number} est arrivée. Comment tu la portes ?`,
  }[c.status] ?? "") + lien;
};

export function Commandes() {
  const v = useVentes();
  const [filtre, setFiltre] = useState<string>("ouvertes");
  const [cherche, setCherche] = useState("");
  const [facture, setFacture] = useState<CommandeA | null>(null);
  const liste = useMemo(() => {
    const q = cherche.trim().toLowerCase();
    return (v?.commandes ?? []).filter((c) => (filtre === "retours" ? c.retours.some((r) => ["nouvelle", "acceptee"].includes(r.statut)) : filtre === "ouvertes" ? !["livree", "annulee", "remboursee"].includes(c.status) : !filtre || c.status === filtre))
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
  const suite = suivant(c, recu);
  const [pret, setPret] = useState(c.pret_le ?? "");
  const etape = (e: Etape) => void enregistrer((db) => db.rpc("boutique_commande_etape", { p_id: c.id, p_etape: e }), `${c.number} : ${ETAPES[e].toLowerCase()}.`);
  const statut = (s: string, ok: string) => void enregistrer((db) => db.rpc("boutique_commande_suivre", { p_id: c.id, p_statut: s }), ok);
  const finie = ["annulee", "remboursee"].includes(c.status);

  return (
    <article className={styles.fiche}>
      <header><h2>{c.number}</h2><b data-statut={c.status}>{c.status === "en_preparation" ? ETAPES[c.etape ?? "coupe"] : STATUTS[c.status]}</b><span>{jour(c.created_at, true)}{c.canal === "comptoir" ? ", à la boutique" : ""}</span></header>
      <p><b>{c.shipping_address?.nom ?? c.client}</b>{[c.shipping_address?.adresse, c.shipping_address?.ville].filter(Boolean).map((x) => `, ${x}`).join("")}</p>
      <ul className={styles.lignes}>
        {c.lignes.map((l, i) => (
          <li key={i}>{l.image ? <Image src={photo(l.image)} alt="" width={56} height={84} sizes="56px" /> : <i />}<div><b>{l.qty > 1 ? `${l.qty} x ` : ""}{l.titre}</b><p>{l.surMesure ? "À ses mesures" : `Taille ${l.taille}`}{l.tissu ? `, en ${l.tissu}` : ""}{l.prenom ? `, prénom en Ohaso : ${l.prenom}` : ""}</p></div><span>{prix(l.prix * l.qty)}</span></li>
        ))}
      </ul>
      {c.mesures_estimees?.length && c.lignes.some((l) => l.surMesure) ? <p className="message message--erreur">Ne coupe pas encore. Ces mesures sont estimées par photo : {nommer(c.mesures_estimees)}. <a href="#clients">Les vérifier dans sa fiche</a></p> : null}
      {c.mesures ? <p className={styles.dit}>Mesures : {lireMesures(c.mesures)}.{c.lignes.some((l) => l.surMesure) && manquantes(c.mesures) ? ` Il en manque ${manquantes(c.mesures)} pour la fiche complète.` : ""}</p> : c.lignes.some((l) => l.surMesure) ? <p className="message message--erreur">Il manque ses mesures. <a href="#clients">Les noter dans sa fiche</a></p> : null}
      {c.notes ? <p className="message">{c.notes}</p> : null}
      <p>{[c.discount_xof ? `Réduction ${prix(c.discount_xof)}${c.promo_code ? ` (${c.promo_code})` : ""}` : "", zone ? `${zone.nom} : ${c.shipping_xof ? prix(c.shipping_xof) : zone.prix_xof === null ? "prix à fixer" : "gratuit"}` : "", c.source ? `Venue du lien ${a.liens.find((x) => x.code === c.source)?.nom ?? c.source}` : ""].filter(Boolean).join(". ")}</p>
      {!c.pays && c.canal === "site" ? <p className={styles.dit}>Pays de connexion inconnu : prix du Sénégal.</p> : null}
      {c.pays && c.pays !== "SN" ? <p className={styles.dit}>Prix de ce pays : {nomDuPays(c.pays)}{c.devise && c.taux && c.devise !== "XOF" ? `, le client a vu ${dansLaMonnaie(c.total_xof, { devise: c.devise, taux: c.taux })}` : ""}.</p> : null}
      <p className={styles.somme}><b>{prix(c.total_xof)}</b>{recu > 0 ? <span>{recu >= c.total_xof ? `Payée, ${[...new Set(c.paiements.map((p) => MOYENS[p.moyen]))].join(" et ")}` : `${prix(recu)} reçus, reste ${prix(c.total_xof - recu)}`}</span> : null}</p>

      {vend && c.status === "en_attente" && c.shipping_zone !== "retrait" ? (
        <form className={styles.enligne} onSubmit={(e) => { e.preventDefault(); void enregistrer((db) => db.rpc("boutique_livraison_fixer", { p_id: c.id, p_prix: entier(liv) }), "Prix de livraison enregistré."); }}>
          <label className="champ"><span>Prix de la livraison, FCFA</span><input inputMode="numeric" value={liv} onChange={(e) => setLiv(e.target.value)} /></label>
          <button type="submit" className="bouton bouton--sombre" disabled={entier(liv) === null}>Fixer</button>
        </form>
      ) : null}

      {vend && ["payee", "en_preparation"].includes(c.status) && c.etape !== "prete" ? (
        <form className={styles.enligne} onSubmit={(e) => { e.preventDefault(); void enregistrer((db) => db.rpc("boutique_commande_jour", { p_id: c.id, p_jour: pret }), "Jour enregistré. Le client le voit dans son suivi."); }}>
          <label className="champ"><span>Prête pour le</span><input type="date" value={pret} onChange={(e) => setPret(e.target.value)} /></label>
          <button type="submit" className="bouton bouton--sombre" disabled={!pret || pret === c.pret_le}>Enregistrer</button>
        </form>
      ) : null}
      {vend ? c.retours.map((r) => <Retour key={r.id} r={r} />) : null}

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
        {suite && vend ? <button type="button" className="bouton" onClick={() => (suite.etape ? etape(suite.etape) : statut(suite.statut!, `${c.number} : ${STATUTS[suite.statut!].toLowerCase()}.`))}>{suite.label}</button> : null}
        {vend && (c.status === "payee" || (c.status === "en_preparation" && c.etape === "coupe")) ? <button type="button" className="bouton bouton--sombre" onClick={() => etape("prete")}>Déjà prête</button> : null}
        {vend && c.status === "en_preparation" && c.etape !== "coupe" ? <button type="button" className="bouton bouton--sombre" onClick={() => etape(c.etape === "prete" ? "couture" : "coupe")}>Étape précédente</button> : null}
        {!finie && recu < c.total_xof ? <button type="button" className={`bouton ${suite ? "bouton--sombre" : ""}`} onClick={() => setEncaisser((x) => !x)}>{encaisser ? "Fermer" : "Encaisser"}</button> : null}
        {tel && vend ? <a className="bouton bouton--sombre" href={wa(tel, message(c))} target="_blank" rel="noopener noreferrer">WhatsApp</a> : null}
        <button type="button" className="bouton bouton--sombre" onClick={voirFacture}>Facture</button>
        {vend && !finie ? (annuler
          ? <button type="button" className={`bouton ${styles.danger}`} onClick={() => statut(recu > 0 ? "remboursee" : "annulee", recu > 0 ? "Commande remboursée." : "Commande annulée.")}>{recu > 0 ? "Oui, remboursée" : "Oui, annuler"}</button>
          : <button type="button" className="bouton bouton--sombre" onClick={() => setAnnuler(true)}>Annuler</button>) : null}
      </footer>
    </article>
  );
}

/** Une retouche ou un échange demandé depuis le suivi. La réponse écrite ici s'affiche chez le client. */
function Retour({ r }: { r: RetourA }) {
  const { enregistrer } = useAtelier();
  const [mot, setMot] = useState(r.reponse ?? "");
  const repondre = (s: string, ok: string) => void enregistrer((db) => db.rpc("boutique_retour_repondre", { p_id: r.id, p_statut: s, p_reponse: mot }), ok);
  const ouverte = r.statut === "nouvelle" || r.statut === "acceptee";
  return (
    <div className={styles.retourFiche}>
      <p><b>{GENRES[r.genre]}, {jour(r.created_at)}{ouverte ? "" : r.statut === "refusee" ? ", refusé" : ", fait"}</b><br />{r.message}</p>
      {ouverte ? <>
        <label className="champ"><span>Ta réponse, le client la lit dans son suivi</span><textarea rows={2} value={mot} maxLength={1000} onChange={(e) => setMot(e.target.value)} /></label>
        <div className={styles.enligne}>
          {r.statut === "nouvelle" ? <button type="button" className="bouton" onClick={() => repondre("acceptee", "Demande acceptée.")}>Accepter</button> : <button type="button" className="bouton" onClick={() => repondre("terminee", "C'est fait.")}>C&apos;est fait</button>}
          <button type="button" className="bouton bouton--sombre" onClick={() => repondre("refusee", "Demande refusée.")}>Refuser</button>
        </div>
      </> : r.reponse ? <p>{r.reponse}</p> : null}
    </div>
  );
}
