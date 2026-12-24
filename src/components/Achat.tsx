"use client";
import { useEffect, useMemo, useRef, useState } from "react";
import Image from "next/image";
import Link from "next/link";
import { photo } from "@/lib/format";
import { conseiller, type Mesures } from "@/lib/tailles";
import { messageErreur } from "@/lib/erreurs";
import { base, lireConnecte } from "@/lib/supabase/leger";
import type { EtatStock, Piece } from "@/lib/types";
import { Prix } from "./Prix";
import { useCart } from "./CartProvider";
import styles from "./Achat.module.css";

const CLE = "fang.mesures";
const CHAMPS = [["poitrine", "Poitrine"], ["taille", "Taille"], ["hanches", "Hanches"]] as const;

export type MotsAchat = { commande: string; mesure: string; tissu: string };

export function Achat({ piece, nom, acompte, mots, precommande, rdv }: { piece: Piece; nom: string; acompte: number; mots: MotsAchat; precommande: string | null; rdv: boolean }) {
  const { add } = useCart();
  const [variante, setVariante] = useState((piece.variants.find((v) => v.isDefault) ?? piece.variants[0]).label);
  const [tissu, setTissu] = useState(() => piece.tissus.find((x) => x.tournage) ?? piece.tissus.find((x) => x.tailles.length));
  const [taille, setTaille] = useState<string | null>(null);
  const [prenom, setPrenom] = useState("");
  const [ajoute, setAjoute] = useState(false);
  const [aide, setAide] = useState<string | null>(null);
  const [mesures, setMesures] = useState<Mesures>({});
  const [mesurer, setMesurer] = useState(false);
  const bouton = useRef<HTMLButtonElement>(null);

  const v = piece.variants.find((x) => x.label === variante) ?? piece.variants[0];
  const surMesure = taille === "mesure";
  // Le stock compte les pièces déjà cousues, dans le tissu des photos. Un autre tissu se coupe à la commande, tant qu'il en reste.
  const autreTissu = Boolean(tissu && !tissu.tournage);
  const etat = (t: string): EtatStock | undefined => {
    const cousue = autreTissu ? undefined : v.stock[t];
    if (cousue === "stock" || cousue === "dernieres") return cousue;
    if (tissu && !tissu.tailles.includes(t)) return "epuise";
    return piece.madeToOrder ? undefined : cousue;
  };
  const epuisee = Boolean(taille && !surMesure && etat(taille) === "epuise");
  const conseil = useMemo(() => conseiller(mesures, piece.sizes, piece.mesures), [mesures, piece.sizes, piece.mesures]);

  // Les mesures viennent du compte, sinon de ce téléphone. Elles ne partent nulle part tant que la personne ne commande pas.
  useEffect(() => {
    try { setMesures(JSON.parse(window.localStorage.getItem(CLE) ?? "{}") as Mesures); } catch { /* rien d'enregistré */ }
    void lireConnecte<{ mesures: Mesures | null }>("boutique_mon_compte").then((c) => { if (c?.mesures) setMesures(c.mesures); });
  }, []);

  function noter(champ: keyof Mesures, valeur: string) {
    const m = { ...mesures, [champ]: valeur ? Number(valeur.replace(",", ".")) : undefined };
    setMesures(m);
    try { window.localStorage.setItem(CLE, JSON.stringify(m)); } catch { /* gardé le temps de la visite */ }
  }

  function ajouter() {
    if (!taille) { setAide("Choisis ta taille."); return; }
    if (prenom && !/^[a-zàâäéèêëïîôöùûüç' ]{2,20}$/i.test(prenom.trim())) { setAide("Le prénom s'écrit avec 2 à 20 lettres."); return; }
    add({ slug: piece.slug, name: nom, image: (autreTissu && tissu?.apercu) || piece.images[0], variant: v.label, size: surMesure ? "À tes mesures" : taille, surMesure, prenom: prenom.trim().toLowerCase() || undefined, tissu: tissu ? { id: tissu.id, nom: tissu.nom } : undefined, qty: 1, priceXof: v.priceXof });
    setAide(null);
    setAjoute(true);
    glisser(bouton.current);
  }

  return (
    <div className={styles.achat}>
      <p className={styles.prix}><Prix xof={v.priceXof} /></p>
      {precommande ? <p className="message">Précommande. Elle part après l&apos;ouverture du chapitre, {precommande}.</p> : null}

      {piece.variants.length > 1 ? (
        <fieldset className={styles.choix}>
          <legend>Version</legend>
          {piece.variants.map((x) => (
            <label key={x.label} data-large=""><input type="radio" name="version" checked={variante === x.label} onChange={() => { setVariante(x.label); setAjoute(false); }} /><span>{x.label}, <Prix xof={x.priceXof} /></span></label>
          ))}
        </fieldset>
      ) : null}

      {piece.tissus.length ? (
        <fieldset className={`${styles.choix} ${styles.tissus}`}>
          <legend>Tissu</legend>
          {piece.tissus.map((x) => (
            <label key={x.id} data-epuise={(!x.tailles.length && !x.tournage) || undefined}>
              <input type="radio" name="tissu" checked={tissu?.id === x.id} disabled={!x.tailles.length && !x.tournage} onChange={() => { setTissu(x); setAjoute(false); setAide(null); }} />
              <span>{x.photo ? <Image src={photo(x.photo)} alt="" width={72} height={72} sizes="72px" /> : null}{x.nom}{x.tournage ? <small>Celui des photos</small> : x.matiere ? <small>{x.matiere}</small> : null}</span>
            </label>
          ))}
          {autreTissu ? <div className={styles.apercu}>{tissu!.apercu ? <><Image src={photo(tissu!.apercu)} alt={`Aperçu en ${tissu!.nom}`} width={240} height={360} sizes="160px" /><p>Aperçu. {mots.tissu}</p></> : <p>{mots.tissu}</p>}</div> : null}
        </fieldset>
      ) : null}

      <fieldset className={styles.choix}>
        <legend>Taille</legend>
        {piece.sizes.map((t) => (
          <label key={t} data-epuise={etat(t) === "epuise" || undefined}>
            <input type="radio" name="taille" checked={taille === t} onChange={() => { setTaille(t); setAide(null); setAjoute(false); }} />
            <span>{t}{etat(t) === "epuise" ? <i className="cache"> épuisée</i> : null}</span>
          </label>
        ))}
        {piece.surMesure && (!tissu || tissu.surMesure) ? (
          <label data-large=""><input type="radio" name="taille" checked={surMesure} onChange={() => { setTaille("mesure"); setAide(null); setAjoute(false); }} /><span>À mes mesures</span></label>
        ) : null}
      </fieldset>

      {conseil ? (
        <p className={styles.conseil}>
          {conseil.taille ? <>Ta taille : <b>{conseil.taille}</b>. </> : null}{conseil.phrase}{" "}
          <button type="button" onClick={() => setMesurer((x) => !x)}>{mesurer ? "Fermer" : "Changer mes mesures"}</button>
        </p>
      ) : (
        <p className={styles.conseil}><button type="button" onClick={() => setMesurer((x) => !x)}>{mesurer ? "Fermer" : "Je ne connais pas ma taille"}</button></p>
      )}
      {mesurer ? (
        <div className={styles.mesures}>
          {CHAMPS.map(([c, l]) => (
            <label key={c} className="champ"><span>{l}, cm</span><input inputMode="decimal" defaultValue={mesures[c] ?? ""} onChange={(e) => noter(c, e.target.value)} maxLength={5} /></label>
          ))}
          <p>Passe le mètre autour de toi, sans serrer. Une seule mesure suffit pour avoir une idée.</p>
        </div>
      ) : null}

      {piece.prenomOhaso ? (
        <div className={styles.prenom}>
          <label className="champ"><span>Ton prénom en Ohaso sur la pièce, si tu veux</span><input value={prenom} onChange={(e) => { setPrenom(e.target.value); setAjoute(false); }} maxLength={20} autoComplete="off" /></label>
          {prenom.trim() ? <p className="ohaso" aria-hidden="true">{prenom.normalize("NFD").replace(/[\u0300-\u036f]/g, "").toLowerCase()}</p> : null}
        </div>
      ) : null}

      {taille && !epuisee ? (
        <p className={styles.delai}>
          {surMesure ? `${mots.mesure}${acompte > 0 ? ` Un acompte de ${acompte} % lance le travail.` : ""} Une fois ${acompte > 0 ? "l'acompte" : "le paiement"} reçu, tu donnes tes mesures.`
            : etat(taille) === "stock" ? "Prête à partir."
            : etat(taille) === "dernieres" ? "Prête à partir, il en reste très peu."
            : mots.commande}
          {surMesure ? <> <Link href="/compte">Dans ton compte</Link>{rdv ? <>, ou <Link href="/rendez-vous?pour=mesures">à la boutique</Link></> : null}.</> : null}
        </p>
      ) : null}
      {aide ? <p className="message message--erreur" role="alert">{aide}</p> : null}

      {epuisee ? <JeLaVeux slug={piece.slug} taille={taille!} /> : ajoute ? (
        <div className={styles.fait} role="status"><p>Dans ton panier.</p><Link href="/panier" className="bouton">Voir mon panier</Link></div>
      ) : (
        <button ref={bouton} type="button" className="bouton bouton--large" onClick={ajouter}>Ajouter au panier</button>
      )}
    </div>
  );
}

/** La pièce glisse jusqu'au panier, et le compteur s'y pose comme un tampon. */
function glisser(depuis: HTMLElement | null) {
  const vers = document.querySelector("[data-panier]")?.getBoundingClientRect();
  const de = depuis?.getBoundingClientRect();
  const image = document.querySelector<HTMLImageElement>("[data-photos] img")?.currentSrc; // déjà chargée, rien à télécharger
  if (!vers || !de || !image || window.matchMedia("(prefers-reduced-motion: reduce)").matches) return;
  const el = document.createElement("img");
  el.src = image;
  el.alt = "";
  Object.assign(el.style, { position: "fixed", zIndex: "80", left: `${de.left}px`, top: `${de.top - 150}px`, width: "100px", height: "150px", objectFit: "cover", pointerEvents: "none" });
  document.body.append(el);
  const x = vers.left - de.left - 30, y = vers.top - de.top + 80;
  el.animate([{ transform: "none", opacity: 1 }, { transform: `translate(${x}px, ${y}px) scale(0.16)`, opacity: 1 }], { duration: 620, easing: "cubic-bezier(0.5, 0, 0.2, 1)" }).finished.finally(() => el.remove());
}

/** Taille épuisée : on compte les demandes, la production repart quand il y en a assez. */
function JeLaVeux({ slug, taille }: { slug: string; taille: string }) {
  const [tel, setTel] = useState("");
  const [etat, setEtat] = useState<{ ok: boolean; texte: string } | null>(null);
  const [envoi, setEnvoi] = useState(false);
  async function demander(e: React.FormEvent) {
    e.preventDefault();
    setEnvoi(true);
    const { data, error } = await (await base()).rpc("boutique_je_la_veux", { p_slug: slug, p_taille: taille, p_telephone: tel || null });
    setEnvoi(false);
    const n = Number(data);
    setEtat(error ? { ok: false, texte: messageErreur(error) } : { ok: true, texte: n > 1 ? `C'est noté. Vous êtes ${n} à la vouloir en ${taille}, l'atelier t'écrit dès qu'elle revient.` : `C'est noté. L'atelier t'écrit dès qu'elle revient en ${taille}.` });
  }
  if (etat?.ok) return <p className="message message--ok" role="status">{etat.texte}</p>;
  return (
    <form className={styles.veux} onSubmit={demander}>
      <p>Elle est épuisée en {taille}. Laisse ton numéro : quand assez de monde la demande, l&apos;atelier la refait et te prévient.</p>
      <label className="champ"><span>Ton WhatsApp</span><input type="tel" value={tel} onChange={(e) => setTel(e.target.value)} autoComplete="tel" maxLength={20} /></label>
      {etat ? <p className="message message--erreur" role="alert">{etat.texte}</p> : null}
      <button type="submit" className="bouton" disabled={envoi}>Je la veux</button>
    </form>
  );
}
