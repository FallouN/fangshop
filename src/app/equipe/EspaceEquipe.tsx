"use client";
import { useCallback, useEffect, useState } from "react";
import Link from "next/link";
import { supabaseNavigateur, messageErreur } from "@/lib/supabase/client";
import { formatXof } from "@/lib/format";
import styles from "./equipe.module.css";

type Role = "admin" | "cm" | "compta";
type Etat = { chargement: true } | { chargement: false; connecte: boolean; role: Role | null; nom: string | null; aal: string; facteur: string | null };

const ONGLETS: { id: string; label: string; roles: Role[] }[] = [
  { id: "tableau", label: "Tableau de bord", roles: ["admin", "cm", "compta"] },
  { id: "commandes", label: "Commandes", roles: ["admin", "cm", "compta"] },
  { id: "clients", label: "Clients et mesures", roles: ["admin", "cm"] },
  { id: "catalogue", label: "Pièces et prix", roles: ["admin", "cm"] },
  { id: "equipe", label: "Équipe", roles: ["admin"] },
  { id: "reglages", label: "Points", roles: ["admin"] },
  { id: "journal", label: "Journal", roles: ["admin"] },
];

export function EspaceEquipe() {
  const db = supabaseNavigateur();
  const [etat, setEtat] = useState<Etat>({ chargement: true });

  const verifier = useCallback(async () => {
    const { data: u } = await db.auth.getUser();
    if (!u.user) { setEtat({ chargement: false, connecte: false, role: null, nom: null, aal: "aal1", facteur: null }); return; }
    const [{ data: r }, { data: f }] = await Promise.all([db.rpc("boutique_mon_role"), db.auth.mfa.listFactors()]);
    const info = (r ?? {}) as { role: Role | null; nom: string | null; aal: string };
    const totp = f?.totp?.find((x) => x.status === "verified");
    setEtat({ chargement: false, connecte: true, role: info.role, nom: info.nom, aal: info.aal, facteur: totp?.id ?? null });
  }, [db]);

  useEffect(() => { void verifier(); }, [verifier]);

  if (etat.chargement) return <div className={styles.page} aria-busy="true" />;
  if (!etat.connecte) {
    return (
      <div className={styles.page}>
        <h1 className={styles.title}>Espace équipe</h1>
        <p className={styles.muted}>Connecte toi d&apos;abord avec ton compte FANG, puis reviens ici.</p>
        <Link href="/compte" className="btn btn--plein">Me connecter</Link>
      </div>
    );
  }
  if (!etat.role) {
    return (
      <div className={styles.page}>
        <h1 className={styles.title}>Espace équipe</h1>
        <p className={styles.muted}>Ton compte n&apos;a pas encore de rôle dans l&apos;équipe. Demande à l&apos;admin de te nommer avec l&apos;email de ton compte.</p>
      </div>
    );
  }
  if (etat.aal !== "aal2") return <DoubleAuth facteur={etat.facteur} onOk={verifier} />;
  return <Espace role={etat.role} nom={etat.nom ?? ""} />;
}

/** Double authentification : application comme Google Authenticator, code à 6 chiffres */
function DoubleAuth({ facteur, onOk }: { facteur: string | null; onOk: () => Promise<void> }) {
  const db = supabaseNavigateur();
  const [qr, setQr] = useState<string | null>(null);
  const [secret, setSecret] = useState<string | null>(null);
  const [id, setId] = useState<string | null>(facteur);
  const [code, setCode] = useState("");
  const [erreur, setErreur] = useState<string | null>(null);

  async function inscrire() {
    setErreur(null);
    const { data: f } = await db.auth.mfa.listFactors();
    for (const x of f?.all ?? []) if (x.status !== "verified") await db.auth.mfa.unenroll({ factorId: x.id });
    const { data, error } = await db.auth.mfa.enroll({ factorType: "totp", friendlyName: "FANG équipe" });
    if (error) { setErreur(messageErreur(error)); return; }
    setId(data.id); setQr(data.totp.qr_code); setSecret(data.totp.secret);
  }

  async function valider(e: React.FormEvent) {
    e.preventDefault();
    if (!id) return;
    setErreur(null);
    const { error } = await db.auth.mfa.challengeAndVerify({ factorId: id, code: code.trim() });
    if (error) { setErreur(messageErreur(error, "Code incorrect.")); return; }
    await db.auth.refreshSession();
    await onOk();
  }

  return (
    <div className={styles.page}>
      <div className={styles.etroit}>
        <h1 className={styles.title}>Double vérification</h1>
        {!id ? (
          <>
            <p className={styles.muted}>L&apos;espace équipe est protégé par un code qui change toutes les 30 secondes. Installe Google Authenticator ou Microsoft Authenticator sur ton téléphone, puis continue.</p>
            <button type="button" className="btn btn--plein" onClick={inscrire}>Activer la double vérification</button>
          </>
        ) : (
          <form className={styles.form} onSubmit={valider}>
            {qr ? (
              <>
                <p className={styles.muted}>Scanne ce code avec l&apos;application, puis tape le code à 6 chiffres qu&apos;elle affiche.</p>
                {/* eslint-disable-next-line @next/next/no-img-element */}
                <img src={qr} alt="Code QR à scanner avec l'application d'authentification" className={styles.qr} width={200} height={200} />
                {secret ? <p className={styles.secret}>Ou entre cette clé à la main : <code>{secret}</code></p> : null}
              </>
            ) : <p className={styles.muted}>Tape le code à 6 chiffres de ton application.</p>}
            <label>Code<input value={code} onChange={(e) => setCode(e.target.value.replace(/\D/g, "").slice(0, 6))} inputMode="numeric" autoComplete="one-time-code" /></label>
            {erreur ? <p className={styles.erreur} role="alert">{erreur}</p> : null}
            <button type="submit" className="btn btn--plein" disabled={code.length !== 6}>Valider</button>
          </form>
        )}
        {erreur && !id ? <p className={styles.erreur} role="alert">{erreur}</p> : null}
      </div>
    </div>
  );
}

function Espace({ role, nom }: { role: Role; nom: string }) {
  const db = supabaseNavigateur();
  const onglets = ONGLETS.filter((o) => o.roles.includes(role));
  const [onglet, setOnglet] = useState(onglets[0].id);
  return (
    <div className={styles.page}>
      <header className={styles.head}>
        <div>
          <p className={styles.kicker}>Espace équipe, {role === "admin" ? "admin" : role === "cm" ? "CM et ventes" : "comptabilité"}</p>
          <h1 className={styles.title}>Bonjour {nom}</h1>
        </div>
        <button type="button" className="btn" onClick={async () => { await db.auth.signOut(); window.location.href = "/"; }}>Me déconnecter</button>
      </header>
      <nav className={styles.onglets} aria-label="Outils">
        {onglets.map((o) => (
          <button key={o.id} type="button" aria-current={onglet === o.id ? "page" : undefined} onClick={() => setOnglet(o.id)}>{o.label}</button>
        ))}
      </nav>
      {onglet === "tableau" ? <Tableau /> : null}
      {onglet === "commandes" ? <Commandes peutModifier={role !== "compta"} /> : null}
      {onglet === "clients" ? <Clients /> : null}
      {onglet === "catalogue" ? <Catalogue /> : null}
      {onglet === "equipe" ? <Membres /> : null}
      {onglet === "reglages" ? <Reglages /> : null}
      {onglet === "journal" ? <Journal /> : null}
    </div>
  );
}

function useErreur() {
  const [erreur, setErreur] = useState<string | null>(null);
  const [ok, setOk] = useState<string | null>(null);
  const bandeau = (
    <>
      {erreur ? <p className={styles.erreur} role="alert">{erreur}</p> : null}
      {ok ? <p className={styles.info} role="status">{ok}</p> : null}
    </>
  );
  return { setErreur: (m: string | null) => { setOk(null); setErreur(m); }, setOk: (m: string | null) => { setErreur(null); setOk(m); }, bandeau };
}

function Tableau() {
  const db = supabaseNavigateur();
  const [t, setT] = useState<Record<string, number | { nom: string; qte: number }[]> | null>(null);
  const { setErreur, bandeau } = useErreur();
  useEffect(() => { db.rpc("boutique_tableau").then(({ data, error }) => (error ? setErreur(messageErreur(error)) : setT(data))); }, [db]); // eslint-disable-line react-hooks/exhaustive-deps
  if (!t) return bandeau;
  const n = (k: string) => (typeof t[k] === "number" ? (t[k] as number) : 0);
  const top = (t.top as { nom: string; qte: number }[]) ?? [];
  return (
    <section>
      {bandeau}
      <div className={styles.chiffres}>
        <div><span>Aujourd&apos;hui</span><strong>{formatXof(n("jour"))}</strong></div>
        <div><span>7 derniers jours</span><strong>{formatXof(n("semaine"))}</strong></div>
        <div><span>Ce mois</span><strong>{formatXof(n("mois"))}</strong></div>
        <div><span>Panier moyen</span><strong>{formatXof(n("panierMoyen"))}</strong></div>
        <div><span>Commandes en attente</span><strong>{n("enAttente")}</strong></div>
        <div><span>À préparer</span><strong>{n("aPreparer")}</strong></div>
        <div><span>Clients</span><strong>{n("clients")}</strong></div>
      </div>
      <h2 className={styles.h2}>Pièces qui marchent</h2>
      {top.length === 0 ? <p className={styles.muted}>Pas encore de vente payée.</p> : (
        <ul className={styles.liste}>{top.map((p) => <li key={p.nom}><span>{p.nom}</span><strong>{p.qte}</strong></li>)}</ul>
      )}
    </section>
  );
}

const STATUTS = ["en_attente", "payee", "en_preparation", "expediee", "livree", "annulee", "remboursee"] as const;
const LIBELLES: Record<string, string> = {
  en_attente: "En attente", payee: "Payée", en_preparation: "En préparation", expediee: "Expédiée",
  livree: "Livrée", annulee: "Annulée", remboursee: "Remboursée",
};
type Commande = {
  id: string; number: string; status: string; total_xof: number; discount_xof: number; created_at: string; notes: string | null;
  shipping_address: { ville?: string } | null;
  boutique_customers: { full_name: string; phone: string | null } | null;
  boutique_order_lines: { title: string; size: string | null; qty: number; unit_price_xof: number }[];
};

function Commandes({ peutModifier }: { peutModifier: boolean }) {
  const db = supabaseNavigateur();
  const [liste, setListe] = useState<Commande[]>([]);
  const [filtre, setFiltre] = useState("tous");
  const { setErreur, setOk, bandeau } = useErreur();
  const charger = useCallback(async () => {
    let q = db.from("boutique_orders")
      .select("id,number,status,total_xof,discount_xof,created_at,notes,shipping_address,boutique_customers(full_name,phone),boutique_order_lines(title,size,qty,unit_price_xof)")
      .order("created_at", { ascending: false }).limit(100);
    if (filtre !== "tous") q = q.eq("status", filtre);
    const { data, error } = await q;
    if (error) setErreur(messageErreur(error)); else setListe((data ?? []) as unknown as Commande[]);
  }, [db, filtre]); // eslint-disable-line react-hooks/exhaustive-deps
  useEffect(() => { void charger(); }, [charger]);

  async function changer(c: Commande, status: string) {
    const { error } = await db.from("boutique_orders").update({ status }).eq("id", c.id);
    if (error) setErreur(messageErreur(error)); else { setOk(`${c.number} : ${LIBELLES[status]}.`); await charger(); }
  }

  return (
    <section>
      {bandeau}
      <label className={styles.filtre}>Afficher
        <select value={filtre} onChange={(e) => setFiltre(e.target.value)}>
          <option value="tous">Toutes</option>
          {STATUTS.map((s) => <option key={s} value={s}>{LIBELLES[s]}</option>)}
        </select>
      </label>
      {liste.length === 0 ? <p className={styles.muted}>Aucune commande.</p> : (
        <ul className={styles.cartes}>
          {liste.map((c) => (
            <li key={c.id} className={styles.carte}>
              <div className={styles.ligne}><strong>{c.number}</strong><span>{new Date(c.created_at).toLocaleString("fr-FR")}</span></div>
              <p className={styles.muted}>
                {c.boutique_customers?.full_name ?? "Client"}{c.boutique_customers?.phone ? `, ${c.boutique_customers.phone}` : ""}{c.shipping_address?.ville ? `, ${c.shipping_address.ville}` : ""}
              </p>
              <ul className={styles.pieces}>
                {c.boutique_order_lines.map((l, i) => <li key={i}>{l.title}, taille {l.size}, x{l.qty}</li>)}
              </ul>
              {c.notes ? <p className={styles.note}>{c.notes}</p> : null}
              <div className={styles.ligne}>
                <strong>{formatXof(c.total_xof)}{c.discount_xof > 0 ? ` (points : −${formatXof(c.discount_xof)})` : ""}</strong>
                {peutModifier ? (
                  <select aria-label={`Statut de ${c.number}`} value={c.status} onChange={(e) => changer(c, e.target.value)}>
                    {STATUTS.map((s) => <option key={s} value={s}>{LIBELLES[s]}</option>)}
                  </select>
                ) : <span>{LIBELLES[c.status]}</span>}
              </div>
            </li>
          ))}
        </ul>
      )}
    </section>
  );
}

type Client = {
  id: string; full_name: string; phone: string | null; email: string | null; archetype_slug: string | null; consent_marketing: boolean; created_at: string;
  boutique_measurements: { values_cm: Record<string, number>; created_at: string }[];
};

function Clients() {
  const db = supabaseNavigateur();
  const [liste, setListe] = useState<Client[]>([]);
  const [q, setQ] = useState("");
  const { setErreur, bandeau } = useErreur();
  useEffect(() => {
    db.from("boutique_customers").select("id,full_name,phone,email,archetype_slug,consent_marketing,created_at,boutique_measurements(values_cm,created_at)")
      .order("created_at", { ascending: false }).limit(500)
      .then(({ data, error }) => (error ? setErreur(messageErreur(error)) : setListe((data ?? []) as Client[])));
  }, [db]); // eslint-disable-line react-hooks/exhaustive-deps
  const vus = liste.filter((c) => `${c.full_name} ${c.phone ?? ""} ${c.email ?? ""}`.toLowerCase().includes(q.toLowerCase()));
  return (
    <section>
      {bandeau}
      <input className={styles.recherche} placeholder="Chercher un nom, un téléphone, un email" value={q} onChange={(e) => setQ(e.target.value)} aria-label="Chercher un client" />
      <ul className={styles.cartes}>
        {vus.map((c) => {
          const m = [...c.boutique_measurements].sort((a, b) => b.created_at.localeCompare(a.created_at))[0];
          return (
            <li key={c.id} className={styles.carte}>
              <div className={styles.ligne}><strong>{c.full_name}</strong><span>{c.archetype_slug ?? ""}</span></div>
              <p className={styles.muted}>{[c.phone, c.email].filter(Boolean).join(", ")}{c.consent_marketing ? ", accepte les messages" : ""}</p>
              {m ? (
                <p className={styles.mesures}>
                  {Object.entries(m.values_cm).map(([k, v]) => `${k} ${v} cm`).join(", ")}
                  <em> (mis à jour le {new Date(m.created_at).toLocaleDateString("fr-FR")})</em>
                </p>
              ) : <p className={styles.muted}>Pas de mesures.</p>}
            </li>
          );
        })}
      </ul>
    </section>
  );
}

type Piece = { id: string; slug: string; name: string; published: boolean; boutique_variants: { id: string; label: string; price_xof: number }[] };

function Catalogue() {
  const db = supabaseNavigateur();
  const [liste, setListe] = useState<Piece[]>([]);
  const [q, setQ] = useState("");
  const { setErreur, setOk, bandeau } = useErreur();
  const charger = useCallback(async () => {
    const { data, error } = await db.from("boutique_products").select("id,slug,name,published,boutique_variants(id,label,price_xof)").order("name");
    if (error) setErreur(messageErreur(error)); else setListe((data ?? []) as Piece[]);
  }, [db]); // eslint-disable-line react-hooks/exhaustive-deps
  useEffect(() => { void charger(); }, [charger]);

  async function prix(v: { id: string; label: string }, piece: string, valeur: string) {
    const n = Number(valeur.replace(/\s/g, ""));
    if (!Number.isInteger(n) || n < 0 || n > 10_000_000) { setErreur("Prix en FCFA, nombre entier."); return; }
    const { error } = await db.from("boutique_variants").update({ price_xof: n }).eq("id", v.id);
    if (error) setErreur(messageErreur(error)); else { setOk(`${piece} : ${formatXof(n)}. Le site se met à jour dans la minute.`); await charger(); }
  }
  async function publier(p: Piece) {
    const { error } = await db.from("boutique_products").update({ published: !p.published }).eq("id", p.id);
    if (error) setErreur(messageErreur(error)); else { setOk(p.published ? `${p.name} retirée de la boutique.` : `${p.name} remise en vente.`); await charger(); }
  }

  return (
    <section>
      {bandeau}
      <input className={styles.recherche} placeholder="Chercher une pièce" value={q} onChange={(e) => setQ(e.target.value)} aria-label="Chercher une pièce" />
      <ul className={styles.cartes}>
        {liste.filter((p) => p.name.toLowerCase().includes(q.toLowerCase())).map((p) => (
          <li key={p.id} className={styles.carte}>
            <div className={styles.ligne}><strong>{p.name}</strong><Link href={`/boutique/${p.slug}`} target="_blank">Voir</Link></div>
            {p.boutique_variants.map((v) => (
              <form key={v.id} className={styles.prix} onSubmit={(e) => { e.preventDefault(); const f = new FormData(e.currentTarget); void prix(v, p.name, String(f.get("prix"))); }}>
                <label>{v.label}<input name="prix" defaultValue={v.price_xof} inputMode="numeric" /></label>
                <button type="submit" className="btn">Changer le prix</button>
              </form>
            ))}
            <button type="button" className={styles.lien} onClick={() => publier(p)}>{p.published ? "Retirer de la boutique" : "Remettre en vente"}</button>
          </li>
        ))}
      </ul>
    </section>
  );
}

type Membre = { user_id: string; role: Role; display_name: string; active: boolean };

function Membres() {
  const db = supabaseNavigateur();
  const [liste, setListe] = useState<Membre[]>([]);
  const [email, setEmail] = useState("");
  const [nom, setNom] = useState("");
  const [role, setRole] = useState<Role>("cm");
  const { setErreur, setOk, bandeau } = useErreur();
  const charger = useCallback(async () => {
    const { data, error } = await db.from("boutique_staff").select("user_id,role,display_name,active").order("created_at");
    if (error) setErreur(messageErreur(error)); else setListe((data ?? []) as Membre[]);
  }, [db]); // eslint-disable-line react-hooks/exhaustive-deps
  useEffect(() => { void charger(); }, [charger]);

  return (
    <section>
      {bandeau}
      <ul className={styles.liste}>
        {liste.map((m) => (
          <li key={m.user_id}>
            <span>{m.display_name}<em>{m.role === "admin" ? "Admin" : m.role === "cm" ? "CM et ventes" : "Comptabilité"}{m.active ? "" : ", retiré"}</em></span>
            {m.active ? <button type="button" className={styles.lien} onClick={async () => {
              const { error } = await db.rpc("boutique_retirer", { p_user: m.user_id });
              if (error) setErreur(messageErreur(error)); else { setOk(`${m.display_name} n'a plus accès.`); await charger(); }
            }}>Retirer l&apos;accès</button> : null}
          </li>
        ))}
      </ul>
      <h2 className={styles.h2}>Nommer quelqu&apos;un</h2>
      <p className={styles.muted}>La personne crée d&apos;abord son compte sur la boutique. Ensuite tu la nommes avec son email.</p>
      <form className={styles.form} onSubmit={async (e) => {
        e.preventDefault();
        const { error } = await db.rpc("boutique_nommer", { p_email: email, p_role: role, p_nom: nom });
        if (error) setErreur(messageErreur(error)); else { setOk(`${nom} est nommé. Il active sa double vérification à sa première connexion.`); setEmail(""); setNom(""); await charger(); }
      }}>
        <label>Nom<input value={nom} onChange={(e) => setNom(e.target.value)} required /></label>
        <label>Email de son compte<input type="email" value={email} onChange={(e) => setEmail(e.target.value)} required /></label>
        <label>Rôle
          <select value={role} onChange={(e) => setRole(e.target.value as Role)}>
            <option value="cm">CM et ventes</option>
            <option value="compta">Comptabilité</option>
            <option value="admin">Admin</option>
          </select>
        </label>
        <button type="submit" className="btn btn--plein">Nommer</button>
      </form>
    </section>
  );
}

type Reglage = { cle: string; valeur: number; libelle: string };

function Reglages() {
  const db = supabaseNavigateur();
  const [liste, setListe] = useState<Reglage[]>([]);
  const { setErreur, setOk, bandeau } = useErreur();
  const charger = useCallback(async () => {
    const { data, error } = await db.from("boutique_reglages").select("cle,valeur,libelle").order("cle");
    if (error) setErreur(messageErreur(error)); else setListe((data ?? []) as Reglage[]);
  }, [db]); // eslint-disable-line react-hooks/exhaustive-deps
  useEffect(() => { void charger(); }, [charger]);
  return (
    <section>
      {bandeau}
      <ul className={styles.cartes}>
        {liste.map((r) => (
          <li key={r.cle} className={styles.carte}>
            <form className={styles.prix} onSubmit={async (e) => {
              e.preventDefault();
              const n = Number(new FormData(e.currentTarget).get("v"));
              if (!Number.isInteger(n) || n < 0 || n > 100000) { setErreur("Nombre entier attendu."); return; }
              const { error } = await db.from("boutique_reglages").update({ valeur: n }).eq("cle", r.cle);
              if (error) setErreur(messageErreur(error)); else { setOk("Réglage enregistré."); await charger(); }
            }}>
              <label>{r.libelle}<input name="v" defaultValue={r.valeur} inputMode="numeric" /></label>
              <button type="submit" className="btn">Enregistrer</button>
            </form>
          </li>
        ))}
      </ul>
    </section>
  );
}

type Ligne = { id: number; action: string; target: string | null; meta: Record<string, unknown> | null; at: string };

function Journal() {
  const db = supabaseNavigateur();
  const [liste, setListe] = useState<Ligne[]>([]);
  const { setErreur, bandeau } = useErreur();
  useEffect(() => {
    db.from("boutique_audit_log").select("id,action,target,meta,at").order("at", { ascending: false }).limit(200)
      .then(({ data, error }) => (error ? setErreur(messageErreur(error)) : setListe((data ?? []) as Ligne[])));
  }, [db]); // eslint-disable-line react-hooks/exhaustive-deps
  return (
    <section>
      {bandeau}
      {liste.length === 0 ? <p className={styles.muted}>Rien pour l&apos;instant.</p> : (
        <ul className={styles.liste}>
          {liste.map((l) => (
            <li key={l.id}><span>{l.action} {l.target ?? ""}<em>{l.meta ? JSON.stringify(l.meta) : ""}</em></span><span>{new Date(l.at).toLocaleString("fr-FR")}</span></li>
          ))}
        </ul>
      )}
    </section>
  );
}
