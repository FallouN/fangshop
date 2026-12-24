"use client";
import { useEffect, useRef, useState } from "react";
import Image from "next/image";
import Link from "next/link";
import { cleLigne, useCart, type Ligne } from "@/components/CartProvider";
import { usePays } from "@/components/Prix";
import { photo, prix } from "@/lib/format";
import { dansLaMonnaie, nomDuPays, PAYS, prixDuPays, regleDu } from "@/lib/prix";
import type { Devis } from "@/lib/commande";
import type { Zone } from "@/lib/types";
import { lireConnecte } from "@/lib/supabase/leger";
import styles from "./panier.module.css";

type Faite = Devis & { number: string; suivi: string; whatsappUrl: string };
type Moi = { nom: string; telephone: string | null; points: number };
const VIDE = { nom: "", telephone: "", ville: "", adresse: "", note: "" };

const pourServeur = (lines: Ligne[]) => lines.map(({ slug, variant, size, qty, surMesure, prenom, tissu }) => ({ slug, variant, size, qty, surMesure, prenom, tissu: tissu?.id }));
async function envoyer<T>(url: string, corps: unknown): Promise<{ data?: T; erreur?: string }> {
  try {
    const r = await fetch(url, { method: "POST", headers: { "Content-Type": "application/json" }, body: JSON.stringify(corps) });
    const data = (await r.json()) as T & { error?: string };
    return r.ok ? { data } : { erreur: data.error ?? "La boutique ne répond pas. Réessaie dans un instant." };
  } catch {
    return { erreur: "Pas de connexion. Vérifie ton réseau puis réessaie." };
  }
}

type Mots = { vide: string; phraseVide: string; moyens: string; fait: string };

export function Panier({ zones, consigne, whatsapp, mots }: { zones: Zone[]; consigne: string; whatsapp: string; mots: Mots }) {
  const { lines, setQty, remove, clear, ready } = useCart();
  const [client, setClient] = useState(VIDE);
  const [zone, setZone] = useState("");
  const [code, setCode] = useState("");
  const [codeTape, setCodeTape] = useState("");
  const [moi, setMoi] = useState<Moi | null>(null);
  const [avecPoints, setAvecPoints] = useState(false);
  const [conditions, setConditions] = useState(false);
  const [devis, setDevis] = useState<Devis | null>(null);
  const [probleme, setProbleme] = useState<string | null>(null);
  const [erreur, setErreur] = useState<string | null>(null);
  const [envoi, setEnvoi] = useState(false);
  const [faite, setFaite] = useState<Faite | null>(null);
  const tour = useRef(0);
  const { pays, regles } = usePays();
  const [vers, setVers] = useState("");
  const destination = zone === "international" ? vers || (pays && pays !== "SN" && PAYS.some(([c]) => c === pays) ? pays : "") : "";
  // La même règle que la base : le pays de livraison, sinon celui de la connexion.
  const regle = regleDu(regles, destination || pays);
  const montant = (xof: number) => dansLaMonnaie(xof, faite ?? devis ?? regle);

  useEffect(() => {
    void lireConnecte<Moi>("boutique_mon_compte").then((m) => {
      if (!m) return;
      setMoi(m);
      setClient((c) => ({ ...c, nom: c.nom || m.nom, telephone: c.telephone || (m.telephone ?? "") }));
    });
  }, []);

  // Le montant affiché vient toujours de la base, recalculé à chaque changement.
  const cle = JSON.stringify(pourServeur(lines));
  useEffect(() => {
    if (!ready || !lines.length || faite) return;
    const n = ++tour.current;
    const t = window.setTimeout(async () => {
      const corps = { lines: JSON.parse(cle) as unknown, zone: zone || null, destination: destination || null, points: avecPoints ? (moi?.points ?? 0) : 0 };
      let r = await envoyer<Devis>("/api/devis", { ...corps, code: code || null });
      let refus: string | null = null;
      if (r.erreur && code) { // Un mauvais code ne doit pas cacher le total
        refus = r.erreur;
        r = await envoyer<Devis>("/api/devis", corps);
      }
      if (n !== tour.current) return;
      if (refus && r.data) setCode("");
      setDevis(r.data ?? null);
      setProbleme(r.erreur ?? refus);
    }, 200);
    return () => window.clearTimeout(t);
  }, [cle, zone, destination, code, avecPoints, moi, ready, lines.length, faite]);

  async function commander(e: React.FormEvent) {
    e.preventDefault();
    if (!zone) { setErreur("Choisis comment tu veux recevoir ta commande."); return; }
    if (zone === "international" && !destination) { setErreur("Choisis le pays de livraison."); return; }
    if (!conditions) { setErreur("Accepte les conditions de vente pour continuer."); return; }
    setErreur(null);
    setEnvoi(true);
    let source: string | null = null;
    try { source = window.sessionStorage.getItem("fang.source"); } catch { /* rien */ }
    const r = await envoyer<Faite>("/api/commande", { lines: pourServeur(lines), client, conditions, zone, destination: destination || null, code: devis?.code ?? null, points: avecPoints ? (moi?.points ?? 0) : 0, source });
    setEnvoi(false);
    if (!r.data) { setErreur(r.erreur ?? null); return; }
    setFaite(r.data);
    clear();
    window.scrollTo({ top: 0 });
  }

  if (!ready) return <div className="page" aria-busy="true" />;

  if (faite) {
    return (
      <div className="page page--texte">
        <h1 className="titre">Commande {faite.number}</h1>
        <p className="chapeau">{mots.fait}{faite.livraisonXof === null ? " Le prix de la livraison te sera donné avant de payer." : ""}</p>
        <p className={styles.montant}>{montant(faite.totalXof)}{faite.livraisonXof === null ? <span>sans la livraison</span> : null}</p>
        {consigne ? <p className="message">{consigne}</p> : null}
        <div className="rangee"><a href={faite.whatsappUrl} className="bouton">Envoyer sur WhatsApp</a><a href={`/suivi/${faite.suivi}`} className="bouton bouton--sombre">Suivre ma commande</a></div>
        <p className={styles.apres}>Pendant que ta pièce se prépare, <a href="https://fangunivers.com">entre dans FANG Univers</a>.{moi ? null : <> Ou <Link href="/compte">crée ton compte</Link> pour gagner des points sur tes prochaines commandes.</>}</p>
      </div>
    );
  }

  if (!lines.length) {
    return (
      <div className="page page--texte">
        <h1 className="titre">{mots.vide}</h1>
        <p className="chapeau">{mots.phraseVide}</p>
        <div className="rangee"><Link href="/boutique" className="bouton">Voir les chapitres</Link><Link href="/trouve-ton-archetype" className="bouton bouton--sombre">Trouver mon archétype</Link></div>
      </div>
    );
  }

  const champ = (nom: keyof typeof VIDE, label: string, props: React.InputHTMLAttributes<HTMLInputElement> = {}) => (
    <label className="champ"><span>{label}</span><input value={client[nom]} onChange={(e) => setClient({ ...client, [nom]: e.target.value })} {...props} /></label>
  );
  const affiche = lines.reduce((n, l) => n + prixDuPays(l.priceXof, regle) * l.qty, 0);

  return (
    <div className="page">
      <h1 className="titre">Mon panier</h1>
      <div className={styles.deux}>
        <ul className={styles.lignes}>
          {lines.map((l) => {
            const k = cleLigne(l);
            const d = devis?.lines.find((x) => x.slug === l.slug && x.variant === l.variant && x.size === l.size && (x.prenom ?? undefined) === l.prenom && (x.tissu_id ?? undefined) === l.tissu?.id);
            return (
              <li key={k}>
                <Link href={`/boutique/${l.slug}`} className={styles.photo} tabIndex={-1} aria-hidden="true"><Image src={photo(l.image)} alt="" fill sizes="128px" /></Link>
                <div>
                  <Link href={`/boutique/${l.slug}`} className={styles.nom}>{l.name}</Link>
                  <p>{[l.variant !== "Pièce" ? l.variant : null, l.surMesure ? "À tes mesures" : `Taille ${l.size}`, l.tissu ? `en ${l.tissu.nom}` : null].filter(Boolean).join(", ")}</p>
                  {l.prenom ? <p>Prénom en Ohaso : {l.prenom}</p> : null}
                  <div className={styles.qte}>
                    <button type="button" onClick={() => setQty(k, l.qty - 1)} disabled={l.qty <= 1} aria-label={`Une de moins, ${l.name}`}>-</button>
                    <span aria-live="polite">{l.qty}</span>
                    <button type="button" onClick={() => setQty(k, l.qty + 1)} disabled={l.qty >= 20} aria-label={`Une de plus, ${l.name}`}>+</button>
                    <button type="button" className={styles.lien} onClick={() => remove(k)}>Retirer</button>
                  </div>
                </div>
                <p className={styles.prix}>{montant(d?.lineTotalXof ?? prixDuPays(l.priceXof, regle) * l.qty)}</p>
              </li>
            );
          })}
        </ul>

        <form className={styles.cote} onSubmit={commander} noValidate>
          <fieldset className={styles.zones}>
            <legend>Comment tu la reçois</legend>
            {zones.map((z) => (
              <label key={z.id}>
                <input type="radio" name="zone" value={z.id} checked={zone === z.id} onChange={() => setZone(z.id)} />
                <span>{z.nom}{z.delai ? <small>{z.delai}</small> : null}</span>
                <b>{z.prixXof === null ? "À confirmer" : z.prixXof === 0 ? "Gratuit" : montant(z.prixXof)}</b>
              </label>
            ))}
          </fieldset>

          <div className={styles.champs}>
            {zone === "international" ? <label className="champ"><span>Pays de livraison</span><select value={destination} onChange={(e) => setVers(e.target.value)}><option value="">Choisir</option>{PAYS.map(([c, n]) => <option key={c} value={c}>{n}</option>)}</select></label> : null}
            {champ("nom", "Nom", { autoComplete: "name", maxLength: 80 })}
            {champ("telephone", "WhatsApp", { type: "tel", autoComplete: "tel", placeholder: "+221", maxLength: 20 })}
            {champ("ville", "Ville", { autoComplete: "address-level2", maxLength: 80 })}
            {zone && zone !== "retrait" ? champ("adresse", "Adresse ou quartier", { autoComplete: "street-address", maxLength: 200 }) : null}
            <label className="champ"><span>Un mot pour l&apos;atelier, si tu veux</span><textarea value={client.note} onChange={(e) => setClient({ ...client, note: e.target.value })} rows={2} maxLength={500} /></label>
          </div>

          {devis?.code ? (
            <p className={styles.code}>Code {devis.code} <button type="button" className={styles.lien} onClick={() => { setCode(""); setCodeTape(""); }}>Retirer</button></p>
          ) : (
            <div className={styles.code}>
              <label className="champ"><span>Code promo</span><input value={codeTape} onChange={(e) => setCodeTape(e.target.value.toUpperCase())} maxLength={20} autoCapitalize="characters" autoComplete="off" /></label>
              <button type="button" className="bouton bouton--sombre" onClick={() => { setProbleme(null); setCode(codeTape.trim()); }} disabled={!codeTape.trim()}>Utiliser</button>
            </div>
          )}
          {moi && moi.points > 0 ? (
            <label className="case"><input type="checkbox" checked={avecPoints} onChange={(e) => setAvecPoints(e.target.checked)} /><span>Utiliser mes points, j&apos;en ai {moi.points}</span></label>
          ) : null}
          {probleme ? <p className="message message--erreur" role="alert">{probleme}</p> : null}

          <dl className={styles.total} aria-live="polite">
            <div><dt>Pièces</dt><dd>{montant(devis?.subtotalXof ?? affiche)}</dd></div>
            {devis?.codeXof ? <div><dt>Code {devis.code}</dt><dd>moins {montant(devis.codeXof)}</dd></div> : null}
            {devis?.pointsXof ? <div><dt>{devis.points} points</dt><dd>moins {montant(devis.pointsXof)}</dd></div> : null}
            {devis?.zone ? <div><dt>Livraison</dt><dd>{devis.livraisonXof === null ? "à confirmer" : devis.livraisonXof === 0 ? "gratuit" : montant(devis.livraisonXof)}</dd></div> : null}
            <div className={styles.grand}><dt>Total</dt><dd>{montant(devis?.totalXof ?? affiche)}</dd></div>
            {devis && devis.devise !== "XOF" ? <div><dt>En FCFA</dt><dd>{prix(devis.totalXof)}</dd></div> : null}
          </dl>
          {devis?.pays && regle ? <p className={styles.petit}>Prix pour ce pays : {nomDuPays(devis.pays)}.</p> : null}

          <label className="case"><input type="checkbox" checked={conditions} onChange={(e) => setConditions(e.target.checked)} /><span>J&apos;accepte les <a href="/pages/cgv" target="_blank" rel="noopener">conditions de vente</a></span></label>
          {erreur ? <p className="message message--erreur" role="alert">{erreur}</p> : null}
          <button type="submit" className="bouton bouton--large" disabled={envoi || Boolean(probleme && !devis)}>{envoi ? "Un instant" : "Commander sur WhatsApp"}</button>
          <p className={styles.petit}>{mots.moyens} Une question ? <a href={`https://wa.me/${whatsapp}`}>Écris à l&apos;atelier</a>.</p>
        </form>
      </div>
    </div>
  );
}
