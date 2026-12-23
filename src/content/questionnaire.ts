/**
 * Questionnaire « Trouve ton archétype », tel qu'il est livré. L'équipe peut le changer dans l'onglet Questionnaire.
 * Phrases tirées du lookbook saison 0 (« Pour qui » et « Ce qu'il porte »), mises à la première personne.
 * Seuls les archétypes sortis en collection y figurent.
 */
export type Choice = { slug: string; text: string };
export type Question = { id: string; title: string; help: string; choices: Choice[] };

export const QUESTIONS: Question[] = [
  {
    id: "vecu",
    title: "Quelles phrases te ressemblent ?",
    help: "Choisis une ou deux phrases.",
    choices: [
      { slug: "gue-am", text: "La couleur est ma façon de parler. On m'a déjà dit que j'en faisais trop." },
      { slug: "jant", text: "J'aime les couleurs sobres et les vêtements qui durent." },
      { slug: "miik", text: "Je choisis d'abord d'être bien dans mes vêtements." },
      { slug: "djalann", text: "J'ai grandi avec les mangas et les jeux vidéo." },
      { slug: "panda", text: "On m'a toujours conseillé le noir pour paraître plus mince." },
      { slug: "diaak", text: "Je suis grand, et les vêtements ne sont jamais à ma taille." },
      { slug: "yaranka", text: "Je prends ce qui me plaît au rayon homme comme au rayon femme." },
      { slug: "racine", text: "Mes journées se passent dehors, ma tenue doit changer avec elles." },
      { slug: "mossane", text: "J'ai grandi entre plusieurs cultures et je vis dans les livres." },
      { slug: "fod", text: "J'aime la tenue traditionnelle et je la porte au quotidien." },
    ],
  },
  {
    id: "tenue",
    title: "Quelles tenues tu choisirais ?",
    help: "Choisis une ou deux tenues.",
    choices: [
      { slug: "gue-am", text: "Des coupes asymétriques, des couleurs franches, du velours et des broderies." },
      { slug: "jant", text: "Des coupes nettes, noir ou blanc, un peu d'or, des finitions soignées." },
      { slug: "miik", text: "Des vêtements confortables, souvent streetwear, avec un détail inattendu." },
      { slug: "djalann", text: "Des kimonos en brocart, orange et beige, une allure de la mode japonaise." },
      { slug: "panda", text: "Des vestes aux épaules construites, du violet franc, des coupes qui suivent le corps." },
      { slug: "diaak", text: "Des pièces coupées pour les grands corps, des longueurs qui tombent juste." },
      { slug: "yaranka", text: "Du fleuri et du denim, des pièces qui se portent sur tous les corps." },
      { slug: "racine", text: "Des pièces qui se transforment : manches détachables, pantalons modulables." },
      { slug: "mossane", text: "Plusieurs cultures dans une même tenue, avec des matières riches." },
      { slug: "fod", text: "Le grand boubou blanc et des pièces tirées du costume africain." },
    ],
  },
];

/** Ce que Tenku juge, pour la case qui se referme (lookbook, page Tenku) */
export const JUGEMENTS = ["trop gros", "trop grand", "trop voyant", "pas du bon genre", "pas assez riche"];

/** Phrases du premier écran comptent double ; égalité : l'ordre des choix de la première question */
export function scoreAnswers(questions: Question[], answers: Record<string, string[]>): string | null {
  const score = new Map<string, number>();
  const order: string[] = [];
  questions.forEach((q, qi) => {
    for (const slug of answers[q.id] ?? []) {
      score.set(slug, (score.get(slug) ?? 0) + (qi === 0 ? 2 : 1));
      if (!order.includes(slug)) order.push(slug);
    }
  });
  let best: string | null = null;
  for (const slug of order) if (best === null || (score.get(slug) ?? 0) > (score.get(best) ?? 0)) best = slug;
  return best;
}
