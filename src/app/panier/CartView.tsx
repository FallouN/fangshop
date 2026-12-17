"use client";
import { formatXof as fmt } from "@/lib/format";
import { useEffect, useState } from "react";
import { supabaseNavigateur } from "@/lib/supabase/client";
import Link from "next/link";
import Image from "next/image";
import { useCart, lineKey } from "@/components/CartProvider";
import styles from "./panier.module.css";


type Ready = { subtotalXof: number; remiseXof: number; whatsappUrl: string; numero: string | null };
type Moi = { nom: string; telephone: string | null; points: number; reglages: Record<string, number> };

export function CartView() {
  const { lines, setQty, remove, ready } = useCart();
  const [nom, setNom] = useState("");
  const [telephone, setTelephone] = useState("");
  const [ville, setVille] = useState("");
  const [note, setNote] = useState("");
  const [conditions, setConditions] = useState(false);
  const [error, setError] = useState<string | null>(null);
  const [sending, setSending] = useState(false);
  const [done, setDone] = useState<Ready | null>(null);
  const [moi, setMoi] = useState<Moi | null>(null);
  const [usePoints, setUsePoints] = useState(false);

  // Connecté : nom et téléphone déjà remplis, et les points proposés en réduction
  useEffect(() => {
    if (!process.env.NEXT_PUBLIC_SUPABASE_URL) return;
    const db = supabaseNavigateur();
    db.auth.getUser().then(async ({ data }) => {
      if (!data.user) return;
      const r = await db.rpc("boutique_mon_compte");
      if (r.error || !r.data) return;
      const m = r.data as Moi;
      setMoi(m);
      setNom((v) => v || m.nom);
      setTelephone((v) => v || (m.telephone ?? ""));
    });
  }, []);

  const shown = lines.reduce((n, l) => n + l.priceXof * l.qty, 0);
  // Estimation affichée ; la base recalcule et plafonne la vraie réduction
  const valeur = moi?.reglages.valeur_point_fcfa ?? 0;
  const plafond = moi ? Math.floor((shown * (moi.reglages.reduction_max_pourcent ?? 0)) / 100 / Math.max(1, valeur)) : 0;
  const pointsUtilises = moi && usePoints ? Math.max(0, Math.min(moi.points, plafond)) : 0;

  async function prepare(e: React.FormEvent) {
    e.preventDefault();
    setError(null);
    if (!conditions) {
      setError("Accepte les conditions de vente pour continuer.");
      return;
    }
    setSending(true);
    try {
      const res = await fetch("/api/commande", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({
          lines: lines.map(({ slug, variant, size, qty }) => ({ slug, variant, size, qty })),
          client: { nom, telephone, ville, note },
          conditions,
          points: pointsUtilises,
        }),
      });
      const data = (await res.json()) as Ready & { error?: string };
      if (!res.ok) setError(data.error ?? "La commande n'a pas pu être préparée.");
      else setDone({ subtotalXof: data.subtotalXof, remiseXof: data.remiseXof ?? 0, whatsappUrl: data.whatsappUrl, numero: data.numero ?? null });
    } catch {
      setError("Pas de connexion. Vérifie ton réseau puis réessaie.");
    } finally {
      setSending(false);
    }
  }

  if (!ready) return <div className={styles.page} aria-busy="true" />;

  if (lines.length === 0) {
    return (
      <div className={styles.page}>
        <h1 className={styles.title}>Ton panier est vide</h1>
        <p className={styles.muted}>Commence par l&apos;archétype qui te ressemble, ou parcours les chapitres.</p>
        <div className={styles.row}>
          <Link href="/archetypes" className="btn btn--plein">Les archétypes</Link>
          <Link href="/boutique" className="btn">La boutique</Link>
        </div>
      </div>
    );
  }

  return (
    <div className={styles.page}>
      <h1 className={styles.title}>Ton panier</h1>
      <div className={styles.layout}>
        <ul className={styles.lines}>
          {lines.map((l) => {
            const k = lineKey(l);
            return (
              <li key={k} className={styles.line}>
                <Link href={`/boutique/${l.slug}`} className={styles.thumb}>
                  <Image src={`/${l.image}`} alt="" fill sizes="96px" />
                </Link>
                <div className={styles.lineInfo}>
                  <Link href={`/boutique/${l.slug}`} className={styles.lineName}>{l.name}</Link>
                  <p className={styles.muted}>{l.variant !== "Pièce" ? `${l.variant}, ` : ""}taille {l.size}</p>
                  <div className={styles.qty}>
                    <button type="button" onClick={() => setQty(k, l.qty - 1)} aria-label={`Une de moins, ${l.name}`} disabled={l.qty <= 1 || Boolean(done)}>−</button>
                    <span aria-live="polite">{l.qty}</span>
                    <button type="button" onClick={() => setQty(k, l.qty + 1)} aria-label={`Une de plus, ${l.name}`} disabled={l.qty >= 20 || Boolean(done)}>+</button>
                    <button type="button" className={styles.remove} onClick={() => remove(k)} disabled={Boolean(done)}>Retirer</button>
                  </div>
                </div>
                <p className={styles.linePrice}>{fmt(l.priceXof * l.qty)}</p>
              </li>
            );
          })}
        </ul>

        <aside className={styles.side}>
          <p className={styles.total}><span>Sous-total</span><strong>{fmt(done?.subtotalXof ?? shown)}</strong></p>
          {(done?.remiseXof ?? pointsUtilises * valeur) > 0 ? (
            <p className={styles.total}><span>Avec tes points</span><strong>−{fmt(done?.remiseXof ?? pointsUtilises * valeur)}</strong></p>
          ) : null}
          <p className={styles.muted}>Les frais de livraison (Dakar, régions, international) te sont confirmés sur WhatsApp avant le paiement.</p>

          {done ? (
            <div className={styles.ready} role="status">
              <p>{done.numero ? `Ta commande ${done.numero} est enregistrée.` : "Ta commande est prête."} Envoie la sur WhatsApp : l&apos;atelier te confirme la livraison et le paiement (Wave, Orange Money).</p>
              <a href={done.whatsappUrl} className="btn btn--plein">Envoyer sur WhatsApp</a>
              <button type="button" className={styles.link} onClick={() => setDone(null)}>Modifier la commande</button>
            </div>
          ) : (
            <form className={styles.form} onSubmit={prepare} noValidate>
              <label>Nom<input value={nom} onChange={(e) => setNom(e.target.value)} autoComplete="name" required /></label>
              <label>Téléphone<input value={telephone} onChange={(e) => setTelephone(e.target.value)} autoComplete="tel" inputMode="tel" placeholder="+221 …" required /></label>
              <label>Ville<input value={ville} onChange={(e) => setVille(e.target.value)} autoComplete="address-level2" required /></label>
              <label>Note pour l&apos;atelier (facultatif)<textarea value={note} onChange={(e) => setNote(e.target.value)} rows={2} maxLength={500} /></label>
              {moi && moi.points > 0 && plafond > 0 ? (
                <label className={styles.check}>
                  <input type="checkbox" checked={usePoints} onChange={(e) => setUsePoints(e.target.checked)} />
                  <span>Utiliser {Math.min(moi.points, plafond)} de mes {moi.points} points ({fmt(Math.min(moi.points, plafond) * valeur)} de réduction)</span>
                </label>
              ) : null}
              {!moi ? <p className={styles.muted}><Link href="/compte">Connecte toi</Link> pour gagner des points avec cette commande.</p> : null}
              <label className={styles.check}>
                <input type="checkbox" checked={conditions} onChange={(e) => setConditions(e.target.checked)} />
                <span>J&apos;accepte les <Link href="/pages/cgv" target="_blank">conditions de vente</Link></span>
              </label>
              {error ? <p className={styles.error} role="alert">{error}</p> : null}
              <button type="submit" className="btn btn--plein" disabled={sending}>{sending ? "Préparation…" : "Préparer ma commande"}</button>
            </form>
          )}
        </aside>
      </div>
    </div>
  );
}
