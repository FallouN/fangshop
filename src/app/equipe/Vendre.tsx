"use client";
import { useState } from "react";
import { nomPiece, prix } from "@/lib/format";
import { useAtelier } from "./atelier";
import { enSlug, entier, jour, wa, type ZoneA } from "./types";
import styles from "./equipe.module.css";

export function Vendre() {
  const { a } = useAtelier();
  return (
    <>
      <h1>Vendre</h1>
      <Envies />
      <section><h2>Livraison</h2><p className={styles.dit}>Un prix vide s&apos;affiche « À confirmer » et tu le fixes sur chaque commande.</p>{a.zones.map((z) => <Zone key={z.id} z={z} />)}</section>
      <Liens />
      <Promos />
      <Cartes />
      <section><h2>Instagram, Facebook, TikTok et Google</h2><p className={styles.dit}>Donne cette adresse à leur catalogue de produits. Les prix, les photos et les pièces épuisées se mettent à jour seuls.</p><Copier texte="/catalogue.xml" /></section>
    </>
  );
}

function Copier({ texte }: { texte: string }) {
  const { dire } = useAtelier();
  const adresse = `${window.location.origin}${texte}`;
  return <button type="button" className={styles.copier} onClick={() => void navigator.clipboard.writeText(adresse).then(() => dire("Adresse copiée.", true))}><code>{adresse}</code><span>Copier</span></button>;
}

function Zone({ z }: { z: ZoneA }) {
  const { enregistrer } = useAtelier();
  const [f, setF] = useState({ nom: z.nom, prix: z.prix_xof === null ? "" : String(z.prix_xof), delai: z.delai ?? "" });
  return (
    <form className={styles.rang} onSubmit={(e) => { e.preventDefault(); void enregistrer((db) => db.from("boutique_zones").update({ nom: f.nom.trim(), prix_xof: f.prix.trim() ? entier(f.prix) : null, delai: f.delai.trim() || null }).eq("id", z.id), "Livraison enregistrée."); }}>
      <label className="champ"><span>Nom</span><input value={f.nom} onChange={(e) => setF({ ...f, nom: e.target.value })} maxLength={80} /></label>
      <label className="champ"><span>Prix, FCFA</span><input inputMode="numeric" value={f.prix} onChange={(e) => setF({ ...f, prix: e.target.value })} /></label>
      <label className="champ"><span>Délai affiché</span><input value={f.delai} onChange={(e) => setF({ ...f, delai: e.target.value })} maxLength={80} /></label>
      <button type="submit" className="bouton" disabled={Boolean(f.prix.trim()) && entier(f.prix) === null}>Enregistrer</button>
      <button type="button" className="bouton bouton--sombre" onClick={() => void enregistrer((db) => db.from("boutique_zones").update({ actif: !z.actif }).eq("id", z.id), z.actif ? "Livraison fermée." : "Livraison ouverte.")}>{z.actif ? "Fermer" : "Ouvrir"}</button>
    </form>
  );
}

function Envies() {
  const { a, enregistrer } = useAtelier();
  if (!a.envies.length) return null;
  return (
    <section>
      <h2>Ils la veulent</h2>
      <ul className={styles.liste}>{a.envies.map((e) => (
        <li key={e.id}><span><b>{nomPiece(e.piece).nom} en {e.taille}</b>{e.telephone}, {jour(e.date)}</span>
          <a className="bouton bouton--sombre" href={wa(e.telephone, `Bonjour, ici FANG. ${nomPiece(e.piece).nom} en ${e.taille} est de retour. Tu la veux toujours ?`)} target="_blank" rel="noopener noreferrer">WhatsApp</a>
          <button type="button" className="bouton bouton--sombre" onClick={() => void enregistrer((db) => db.from("boutique_envies").update({ prevenu: true }).eq("id", e.id), "Noté.")}>Prévenu</button></li>
      ))}</ul>
    </section>
  );
}

function Liens() {
  const { a, enregistrer } = useAtelier();
  const [nom, setNom] = useState("");
  const [vers, setVers] = useState("/boutique");
  return (
    <section>
      <h2>Liens et QR codes</h2>
      <p className={styles.dit}>Un lien par publication, par meuble ou par affiche. Tu vois ensuite lequel fait vendre.</p>
      <form className={styles.rang} onSubmit={async (e) => {
        e.preventDefault();
        const base = enSlug(nom).slice(0, 24);
        const code = a.liens.some((l) => l.code === base) ? `${base}-${a.liens.length + 1}` : base;
        if (await enregistrer((db) => db.from("boutique_liens").insert({ code, nom: nom.trim(), destination: vers }), "Lien créé.")) setNom("");
      }}>
        <label className="champ"><span>Pour quoi</span><input value={nom} onChange={(e) => setNom(e.target.value)} placeholder="Story du 24 décembre" maxLength={60} /></label>
        <label className="champ"><span>Il mène à</span><select value={vers} onChange={(e) => setVers(e.target.value)}>
          <option value="/">L&apos;accueil</option><option value="/boutique">Les chapitres</option><option value="/trouve-ton-archetype">Le questionnaire</option><option value="/jeu">Le jeu</option><option value="/rendez-vous">Prendre rendez vous</option>
          <optgroup label="Archétypes">{a.archetypes.filter((x) => x.released).map((x) => <option key={x.slug} value={`/archetypes/${x.slug}`}>{x.name}</option>)}</optgroup>
          <optgroup label="Chapitres">{a.chapitres.map((c) => <option key={c.id} value={`/chapitres/${c.slug}`}>{c.name}</option>)}</optgroup>
          <optgroup label="Pièces">{a.pieces.filter((p) => p.published).map((p) => <option key={p.id} value={`/boutique/${p.slug}`}>{nomPiece(p.name).nom}</option>)}</optgroup>
        </select></label>
        <button type="submit" className="bouton" disabled={enSlug(nom).length < 2}>Créer</button>
      </form>
      <ul className={styles.liste}>{a.liens.map((l) => (
        <li key={l.code}><span><b>{l.nom}</b>{l.clics} clic{l.clics > 1 ? "s" : ""}, {l.commandes} commande{l.commandes > 1 ? "s" : ""}, {prix(l.ventes)} payés</span><Copier texte={`/s/${l.code}`} /><Qr code={l.code} />
          <button type="button" className="bouton bouton--sombre" onClick={() => void enregistrer((db) => db.from("boutique_liens").delete().eq("code", l.code), "Lien supprimé.")}>Supprimer</button></li>
      ))}</ul>
    </section>
  );
}

/** Le QR code d'un lien, en SVG : il s'imprime à n'importe quelle taille. La librairie ne se charge qu'au clic. */
function Qr({ code }: { code: string }) {
  const [svg, setSvg] = useState<string | null>(null);
  async function dessiner() {
    const { default: qrcode } = await import("qrcode-generator");
    const q = qrcode(0, "Q");
    q.addData(`${window.location.origin}/s/${code}`);
    q.make();
    setSvg(q.createSvgTag({ cellSize: 8, margin: 32, scalable: true }));
  }
  if (!svg) return <button type="button" className="bouton bouton--sombre" onClick={() => void dessiner()}>QR code</button>;
  const url = `data:image/svg+xml;charset=utf-8,${encodeURIComponent(svg)}`;
  return <div className={styles.qr}><div role="img" aria-label="QR code du lien" dangerouslySetInnerHTML={{ __html: svg }} /><a className="bouton" href={url} download={`qr-${code}.svg`}>Télécharger pour imprimer</a><button type="button" className={styles.retour} onClick={() => setSvg(null)}>Fermer</button></div>;
}

function Promos() {
  const { a, enregistrer } = useAtelier();
  const vide = { code: "", type: "pourcent", valeur: "", minimum: "", max: "", fin: "" };
  const [f, setF] = useState(vide);
  const valeur = entier(f.valeur);
  return (
    <section>
      <h2>Codes promo</h2>
      <form className={styles.rang} onSubmit={async (e) => {
        e.preventDefault();
        if (await enregistrer((db) => db.from("boutique_promos").insert({ code: f.code, type: f.type, valeur, minimum_xof: entier(f.minimum) ?? 0, max_usages: entier(f.max), fin: f.fin ? `${f.fin}T23:59:59Z` : null }), "Code créé.")) setF(vide);
      }}>
        <label className="champ"><span>Code</span><input value={f.code} onChange={(e) => setF({ ...f, code: e.target.value.toUpperCase().replace(/[^A-Z0-9]/g, "").slice(0, 20) })} autoCapitalize="characters" /></label>
        <label className="champ"><span>Réduction</span><select value={f.type} onChange={(e) => setF({ ...f, type: e.target.value })}><option value="pourcent">En %</option><option value="montant">En FCFA</option></select></label>
        <label className="champ"><span>{f.type === "pourcent" ? "Combien de %" : "Combien de FCFA"}</span><input inputMode="numeric" value={f.valeur} onChange={(e) => setF({ ...f, valeur: e.target.value })} /></label>
        <label className="champ"><span>À partir de, FCFA</span><input inputMode="numeric" value={f.minimum} onChange={(e) => setF({ ...f, minimum: e.target.value })} /></label>
        <label className="champ"><span>Combien de fois en tout</span><input inputMode="numeric" value={f.max} onChange={(e) => setF({ ...f, max: e.target.value })} /></label>
        <label className="champ"><span>Dernier jour</span><input type="date" value={f.fin} onChange={(e) => setF({ ...f, fin: e.target.value })} /></label>
        <button type="submit" className="bouton" disabled={f.code.length < 3 || !valeur || (f.type === "pourcent" && valeur > 100)}>Créer</button>
      </form>
      <ul className={styles.liste}>{a.promos.map((p) => (
        <li key={p.code}><span><b>{p.code}</b>{p.type === "pourcent" ? `${p.valeur} %` : prix(p.valeur)}{p.minimum_xof ? ` dès ${prix(p.minimum_xof)}` : ""}, utilisé {p.usages} fois{p.max_usages ? ` sur ${p.max_usages}` : ""}{p.fin ? `, jusqu'au ${jour(p.fin)}` : ""}{p.actif ? "" : ", arrêté"}</span>
          <button type="button" className="bouton bouton--sombre" onClick={() => void enregistrer((db) => db.from("boutique_promos").update({ actif: !p.actif }).eq("code", p.code), p.actif ? "Code arrêté." : "Code relancé.")}>{p.actif ? "Arrêter" : "Relancer"}</button>
          {p.usages === 0 ? <button type="button" className="bouton bouton--sombre" onClick={() => void enregistrer((db) => db.from("boutique_promos").delete().eq("code", p.code), "Code supprimé.")}>Supprimer</button> : null}</li>
      ))}</ul>
    </section>
  );
}

function Cartes() {
  const { a, enregistrer } = useAtelier();
  const ouvertes = a.reglages.find((r) => r.cle === "cartes_ouvertes")?.valeur === 1;
  const statut = (id: string, s: string, ok: string) => void enregistrer((db) => db.rpc("boutique_carte_statut", { p_id: id, p_statut: s }), ok);
  return (
    <section>
      <h2>Cartes FANG</h2>
      <p className={styles.dit}>{ouvertes ? "Les clients peuvent demander leur carte depuis leur compte. Active la quand le paiement est reçu." : "La vente est fermée. L'admin l'ouvre dans Réglages, une fois les noms et la durée des cartes décidés."}</p>
      <ul className={styles.liste}>{a.cartes.map((k) => (
        <li key={k.id}><span><b>{prix(k.montant_xof)}, {k.prenom}</b>{k.client}, {k.numero}, {k.statut === "active" ? "active" : k.statut === "annulee" ? "annulée" : "en attente de paiement"}</span>
          {k.statut === "en_attente" ? <button type="button" className="bouton" onClick={() => statut(k.id, "active", "Carte active.")}>Payée, activer</button> : null}
          {k.statut !== "annulee" ? <button type="button" className="bouton bouton--sombre" onClick={() => statut(k.id, "annulee", "Carte annulée.")}>Annuler</button> : null}</li>
      ))}</ul>
    </section>
  );
}
