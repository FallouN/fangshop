"use client";
import { useCallback, useEffect, useRef, useState } from "react";
import Link from "next/link";
import { supabaseNavigateur } from "@/lib/supabase/client";
import styles from "./jeu.module.css";

type Joueur = { slug: string; name: string; meaning: string; cover: string };
type Case = { id: number; kind: "arch" | "tenku"; who: number; born: number; ttl: number } | null;

const DUREE = 45_000;
const BUT = 25;
const CASES = 9;
const NOUS = 5; // cinq libérés à la suite : « contre un nous, il ne sait rien faire »
const JEU = "sors-de-ta-case";
const k0 = (ecoule: number) => Math.min(1, ecoule / DUREE);

export function SorsDeTaCase({ joueurs }: { joueurs: Joueur[] }) {
  const [phase, setPhase] = useState<"accueil" | "partie" | "fin">("accueil");
  const [cases, setCases] = useState<Case[]>(() => Array(CASES).fill(null));
  const [libres, setLibres] = useState(0);
  const [enfermes, setEnfermes] = useState(0);
  const [suite, setSuite] = useState(0);
  const [restant, setRestant] = useState(DUREE);
  const [gel, setGel] = useState(0);
  const [dernier, setDernier] = useState<Joueur | null>(null);
  const [record, setRecord] = useState(0);
  const [gain, setGain] = useState<string | null>(null);
  const etat = useRef({ debut: 0, prochain: 0, id: 0, gelJusqua: 0, raf: 0 });
  const casesRef = useRef<Case[]>(Array(CASES).fill(null));

  useEffect(() => {
    try { setRecord(Number(window.localStorage.getItem("fang.jeu.record") ?? 0)); } catch {}
  }, []);

  const terminer = useCallback(async (score: number) => {
    setPhase("fin");
    casesRef.current = Array(CASES).fill(null);
    setCases(casesRef.current);
    try {
      if (score > Number(window.localStorage.getItem("fang.jeu.record") ?? 0)) {
        window.localStorage.setItem("fang.jeu.record", String(score));
        setRecord(score);
      }
    } catch {}
    if (score < BUT) return;
    if (!process.env.NEXT_PUBLIC_SUPABASE_URL) return;
    const db = supabaseNavigateur();
    const { data: u } = await db.auth.getUser();
    if (!u.user) { setGain("connecte"); return; }
    const { data, error } = await db.rpc("boutique_jeu_gagne", { p_jeu: JEU });
    setGain(error ? "erreur" : Number(data) > 0 ? `+${data}` : "deja");
  }, []);

  // La boucle : Tenku ouvre des cases de plus en plus vite
  useEffect(() => {
    if (phase !== "partie") return;
    const e = etat.current;
    const tick = (now: number) => {
      const ecoule = now - e.debut;
      const reste = Math.max(0, DUREE - ecoule);
      setRestant(reste);
      const gele = now < e.gelJusqua;
      setGel(gele ? e.gelJusqua - now : 0);
      // Les cases vivent dans une référence : un seul calcul par image, puis l'affichage
      let next = casesRef.current;
      let rate = 0;
      if (!gele) {
        next = next.map((c) => {
          if (c && now - c.born > c.ttl) { if (c.kind === "arch") rate++; return null; }
          return c;
        });
      }
      if (!gele && now >= e.prochain) {
        const vides = next.map((c, i) => (c ? -1 : i)).filter((i) => i >= 0);
        if (vides.length) {
          const k = ecoule / DUREE;
          const i = vides[Math.floor(Math.random() * vides.length)];
          const tenku = Math.random() < 0.12 + 0.1 * k;
          next = [...next];
          next[i] = { id: ++e.id, kind: tenku ? "tenku" : "arch", who: Math.floor(Math.random() * joueurs.length), born: now, ttl: tenku ? 1300 : 1700 - 800 * k };
        }
        e.prochain = now + 820 - 470 * k0(ecoule);
      }
      if (next !== casesRef.current) { casesRef.current = next; setCases(next); }
      if (rate) { setEnfermes((n) => n + rate); setSuite(0); }
      if (reste <= 0) return;
      e.raf = requestAnimationFrame(tick);
    };
    e.raf = requestAnimationFrame(tick);
    return () => cancelAnimationFrame(e.raf);
  }, [phase, joueurs.length]);

  useEffect(() => {
    if (phase === "partie" && restant <= 0) void terminer(libres);
  }, [phase, restant, libres, terminer]);

  function commencer() {
    const e = etat.current;
    const now = performance.now();
    e.debut = now; e.prochain = now + 400; e.gelJusqua = 0;
    casesRef.current = Array(CASES).fill(null);
    setCases(casesRef.current);
    setLibres(0); setEnfermes(0); setSuite(0); setRestant(DUREE); setGain(null); setDernier(null);
    setPhase("partie");
  }

  function toucher(i: number) {
    const c = casesRef.current[i];
    if (!c || phase !== "partie") return;
    const n = [...casesRef.current]; n[i] = null;
    casesRef.current = n; setCases(n);
    if (c.kind === "tenku") {
      setSuite(0);
      etat.current.prochain = performance.now() + 900; // Tenku te fait perdre un temps
      navigator.vibrate?.(80);
      return;
    }
    setLibres((n) => n + 1);
    setDernier(joueurs[c.who]);
    const s2 = suite + 1;
    if (s2 % NOUS === 0) etat.current.gelJusqua = performance.now() + 2200;
    setSuite(s2);
  }

  const secondes = Math.ceil(restant / 1000);

  if (phase === "accueil") {
    return (
      <div className={styles.page}>
        <div className={styles.intro}>
          <p className={styles.kicker}>Le jeu de FANG</p>
          <h1 className={styles.title}>Sors de ta case</h1>
          <p className={styles.lede}>
            Tenku enferme les archétypes, un par un, dans une case. Touche un archétype pour le libérer avant que la case se referme.
            Ne touche pas l&apos;ombre de Tenku.
          </p>
          <ul className={styles.regles}>
            <li>45 secondes. Libère {BUT} archétypes pour gagner.</li>
            <li>{NOUS} à la suite, et ils forment un « nous » : Tenku se fige deux secondes. Contre un nous, il ne sait rien faire.</li>
            <li>Connecté, une partie gagnée par jour te donne des points pour la boutique.</li>
          </ul>
          <button type="button" className="btn btn--plein" onClick={commencer}>Jouer</button>
          {record > 0 ? <p className={styles.record}>Ton record : {record}</p> : null}
        </div>
      </div>
    );
  }

  return (
    <div className={styles.page}>
      <div className={styles.hud} aria-live="polite">
        <span><strong>{libres}</strong> / {BUT} libérés</span>
        <span className={styles.temps}><strong>{phase === "fin" ? 0 : secondes}</strong> s</span>
        <span>Enfermés <strong>{enfermes}</strong></span>
      </div>
      <div className={styles.barre} aria-hidden="true"><span style={{ transform: `scaleX(${Math.min(1, libres / BUT)})` }} /></div>

      <div className={`${styles.grille}${gel ? ` ${styles.gele}` : ""}`}>
        {cases.map((c, i) => (
          <button key={i} type="button" className={styles.case} onPointerDown={() => toucher(i)}
            aria-label={c ? (c.kind === "tenku" ? "Tenku, ne pas toucher" : `Libérer ${joueurs[c.who].name}`) : "Case vide"} disabled={!c}>
            {c?.kind === "arch" ? (
              <span key={c.id} className={styles.perso} style={{ ["--ttl" as string]: `${c.ttl}ms` }}>
                {/* eslint-disable-next-line @next/next/no-img-element */}
                <img src={`/${joueurs[c.who].cover}`} alt="" draggable={false} />
                <span className={styles.porte} aria-hidden="true" />
              </span>
            ) : null}
            {c?.kind === "tenku" ? <span key={c.id} className={styles.tenku} aria-hidden="true" /> : null}
          </button>
        ))}
        {gel ? <p className={styles.nous}>Un « nous » : Tenku est figé.</p> : null}
      </div>

      <p className={styles.dernier} aria-live="polite">
        {phase === "partie" && dernier ? <><strong>{dernier.name}</strong> est sorti de sa case. {dernier.meaning}</> : "\u00a0"}
      </p>
      <p className={styles.suite}>{phase === "partie" && suite > 1 ? `${suite} à la suite` : "\u00a0"}</p>

      {phase === "fin" ? (
        <div className={styles.fin} role="dialog" aria-labelledby="fin-titre">
          <h2 id="fin-titre" className={styles.title}>{libres >= BUT ? "Tu as ouvert les cases." : "Tenku a gagné cette fois."}</h2>
          <p className={styles.lede}>{libres} archétypes libérés, {enfermes} enfermés. {libres >= record && libres > 0 ? "C'est ton record." : ""}</p>
          {gain?.startsWith("+") ? <p className={styles.gain}>{gain} points ajoutés à ton compte.</p> : null}
          {gain === "deja" ? <p className={styles.lede}>Tes points du jour pour ce jeu sont déjà gagnés. Reviens demain.</p> : null}
          {gain === "connecte" ? <p className={styles.lede}><Link href="/compte">Crée ton compte</Link> pour garder les points de tes parties gagnées.</p> : null}
          <div className={styles.actions}>
            <button type="button" className="btn btn--plein" onClick={commencer}>Rejouer</button>
            <Link href="/archetypes" className="btn">Rencontrer les archétypes</Link>
          </div>
        </div>
      ) : null}
    </div>
  );
}
