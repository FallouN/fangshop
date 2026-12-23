"use client";
import { useEffect, useMemo, useState } from "react";
import Link from "next/link";
import { scoreAnswers } from "@/content/questionnaire";
import type { Questionnaire } from "@/lib/contenu";
import Image from "next/image";
import { Ohaso } from "@/components/Ohaso";
import { photo } from "@/lib/format";
import styles from "./quiz.module.css";

export type QuizArchetype = {
  slug: string;
  name: string;
  meaning: string | null;
  story: string | null;
  coverPath: string | null;
  pieces: number;
};

type Phase = "questions" | "case" | "resultat";

export function Quiz({ archetypes, questionnaire }: { archetypes: QuizArchetype[]; questionnaire: Questionnaire }) {
  const released = useMemo(() => new Set(archetypes.map((a) => a.slug)), [archetypes]);
  const questions = useMemo(
    () => questionnaire.questions.map((q) => ({ ...q, choices: q.choices.filter((c) => released.has(c.slug)) })),
    [released, questionnaire],
  );
  const [step, setStep] = useState(0);
  const [answers, setAnswers] = useState<Record<string, string[]>>({});
  const [phase, setPhase] = useState<Phase>("questions");
  const [result, setResult] = useState<QuizArchetype | null>(null);

  const q = questions[step];
  const picked = answers[q?.id] ?? [];

  function toggle(slug: string) {
    setAnswers((prev) => {
      const cur = prev[q.id] ?? [];
      if (cur.includes(slug)) return { ...prev, [q.id]: cur.filter((s) => s !== slug) };
      if (cur.length >= 2) return { ...prev, [q.id]: [cur[1], slug] };
      return { ...prev, [q.id]: [...cur, slug] };
    });
  }

  function next() {
    if (step < questions.length - 1) {
      setStep(step + 1);
      return;
    }
    const slug = scoreAnswers(questions, answers);
    setResult(archetypes.find((a) => a.slug === slug) ?? null);
    setPhase("case");
  }

  useEffect(() => {
    window.scrollTo({ top: 0 });
  }, [step, phase]);

  useEffect(() => {
    if (phase !== "case") return;
    const reduced = window.matchMedia("(prefers-reduced-motion: reduce)").matches;
    const t = window.setTimeout(() => setPhase("resultat"), reduced ? 0 : 2600);
    return () => window.clearTimeout(t);
  }, [phase]);

  function restart() {
    setAnswers({});
    setStep(0);
    setResult(null);
    setPhase("questions");
  }

  async function share() {
    if (!result) return;
    const url = `${window.location.origin}/archetypes/${result.slug}`;
    const text = `Mon archétype FANG, c'est ${result.name}. Et toi ?`;
    try {
      if (navigator.share) await navigator.share({ title: "FANG", text, url });
      else window.open(`https://wa.me/?text=${encodeURIComponent(`${text} ${url}`)}`, "_blank", "noopener");
    } catch {
      /* partage annulé */
    }
  }

  if (phase === "case") {
    return (
      <div className={styles.caseWrap} aria-live="polite">
        <div className={styles.box} aria-hidden="true">
          <span className={styles.wallL} />
          <span className={styles.wallR} />
          <ul className={styles.judge}>
            {questionnaire.jugements.map((j, i) => <li key={j} style={{ animationDelay: `${0.25 + i * 0.18}s` }}>{j}</li>)}
          </ul>
        </div>
        <p className="cache">Ton archétype arrive.</p>
      </div>
    );
  }

  if (phase === "resultat" && result) {
    return (
      <div className={styles.result}>
        <div className={styles.resultMedia}>
          {result.coverPath ? <Image src={photo(result.coverPath)} alt={result.name} width={360} height={1060} priority /> : null}
        </div>
        <div className={styles.resultText}>
          <Ohaso mot={result.name} className={styles.ohaso} />
          <h1 className={styles.name}>{result.name}</h1>
          {result.meaning ? <p className={styles.meaning}>{result.meaning}</p> : null}
          {result.story ? <p className={styles.story}>{result.story}</p> : null}
          <div className={styles.actions}>
            <Link href={`/boutique/catalogue?archetype=${result.slug}`} className="bouton bouton--nuit">Voir ses pièces</Link>
            <button type="button" className="bouton bouton--creme" onClick={share}>Partager</button>
          </div>
          <p className={styles.links}>
            <a href="https://fangunivers.com">Son histoire dans FANG Univers</a>
            <button type="button" onClick={restart}>Recommencer</button>
          </p>
        </div>
      </div>
    );
  }

  return (
    <div className="page">
      <h1 className="titre">{q.title}</h1>
      <p className="chapeau">{q.help} Question {step + 1} sur {questions.length}.</p>
      <ul className={styles.choices}>
        {q.choices.map((c) => {
          const on = picked.includes(c.slug);
          return (
            <li key={c.slug}>
              <button type="button" className={`${styles.choice}${on ? ` ${styles.on}` : ""}`} aria-pressed={on} onClick={() => toggle(c.slug)}>
                {c.text}
              </button>
            </li>
          );
        })}
      </ul>
      <div className={styles.nav}>
        {step > 0 ? <button type="button" className="bouton bouton--sombre" onClick={() => setStep(step - 1)}>Retour</button> : <span />}
        <button type="button" className="bouton" onClick={next} disabled={picked.length === 0}>
          {step < questions.length - 1 ? "Suivant" : "Voir mon archétype"}
        </button>
      </div>
    </div>
  );
}
