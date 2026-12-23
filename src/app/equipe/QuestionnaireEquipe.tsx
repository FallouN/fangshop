"use client";
import { useState } from "react";
import { archetypesSortis } from "@/lib/ordre";
import { useAtelier } from "./atelier";
import { useContenu } from "./contenu";
import { Versions } from "./Versions";
import styles from "./equipe.module.css";

/** « Trouve ton archétype » : une phrase par archétype et par question. Sans phrase, l'archétype n'est pas proposé. */
export function QuestionnaireEquipe() {
  const { a } = useAtelier();
  const { contenu, change, poser } = useContenu();
  const [q, setQ] = useState(contenu.questionnaire);
  const [version, setVersion] = useState(contenu.questionnaire);
  if (version !== contenu.questionnaire) { setVersion(contenu.questionnaire); setQ(contenu.questionnaire); }
  const sortis = archetypesSortis(a.archetypes);
  const maj = (i: number, x: Partial<(typeof q.questions)[number]>) => setQ({ ...q, questions: q.questions.map((y, k) => (k === i ? { ...y, ...x } : y)) });
  const phrase = (i: number, slug: string, text: string) => {
    const reste = q.questions[i].choices.filter((c) => c.slug !== slug);
    maj(i, { choices: text ? [...reste, { slug, text }].sort((x, y) => a.archetypes.findIndex((z) => z.slug === x.slug) - a.archetypes.findIndex((z) => z.slug === y.slug)) : reste });
  };
  return (
    <>
      <h1>Questionnaire</h1>
      <p className={styles.dit}>Écris à la première personne, comme si quelqu&apos;un parlait de lui. La première question compte double.</p>
      <form className={styles.editeur} onSubmit={(e) => { e.preventDefault(); void poser("questionnaire", { questions: q.questions.map((x) => ({ ...x, choices: x.choices.filter((c) => c.text.trim()) })), jugements: q.jugements.filter((j) => j.trim()) }); }}>
        {q.questions.map((x, i) => (
          <fieldset key={x.id} className={styles.question}><legend>Question {i + 1}</legend>
            <label className="champ"><span>La question</span><input value={x.title} maxLength={120} onChange={(e) => maj(i, { title: e.target.value })} /></label>
            <label className="champ"><span>La consigne</span><input value={x.help} maxLength={200} onChange={(e) => maj(i, { help: e.target.value })} /></label>
            {sortis.map((y) => <label key={y.slug} className="champ"><span>{y.name}</span><input value={x.choices.find((c) => c.slug === y.slug)?.text ?? ""} maxLength={200} onChange={(e) => phrase(i, y.slug, e.target.value)} /></label>)}
          </fieldset>
        ))}
        <fieldset className={styles.question}><legend>Ce que Tenku juge, dans la case qui se referme</legend>
          <label className="champ"><span>Un jugement par ligne</span><textarea rows={5} value={q.jugements.join("\n")} onChange={(e) => setQ({ ...q, jugements: e.target.value.split("\n").slice(0, 8) })} /></label>
        </fieldset>
        <div className={styles.enligne}>
          <button type="submit" className="bouton" disabled={q === contenu.questionnaire}>Mettre en ligne</button>
          {change("questionnaire") ? <button type="button" className="bouton bouton--sombre" onClick={() => void poser("questionnaire", null)}>Remettre l&apos;original</button> : null}
        </div>
      </form>
      <Versions objet="contenu" cle="questionnaire" resume={(x) => (x.valeur as { questions?: { title: string }[] }).questions?.map((y) => y.title).join(" ") ?? ""} />
    </>
  );
}
