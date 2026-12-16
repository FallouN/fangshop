export type CharacterProfile = {
  name: string;
  slug: string;
  /** Sens (traduction / définition) */
  meaning: string;
  /** Énergie courte — survol glossaire */
  energy: string;
  /** Ligne Énergie du panneau /archetype (ex. Flamboyant · Expressif) */
  energyLine?: string;
  /** Paragraphe Style du panneau /archetype */
  style?: string;
  /** Contenu visuel du panneau /archetype */
  visualContent?: string;
  excerpt: string;
  description: string;
};

/** Profils des archétypes, textes du lookbook saison 0 (déc. 2026) */
export const castCharacterProfiles: CharacterProfile[] = [
  {
    name: "Gé Am",
    slug: "gue-am",
    meaning: "« Voyez-moi », en sérère",
    energy: "« Voyez-moi », en sérère",
    style: "Il porte des coupes asymétriques, des couleurs franches qu'on n'attend pas ensemble, des motifs atypiques, du velours et des broderies.",
    visualContent: "Si la couleur est ta façon de parler, si on t'a déjà dit que tu en faisais trop, Gé Am est pour toi.",
    excerpt: "Gé Am, « Voyez-moi », en sérère",
    description:
      "On le remarque de loin et il a l'air très sûr de lui. Pourtant il a grandi les épaules rentrées, et quand Tenku frappe, le passé le rattrape. Sa confiance est réelle, encore fragile.",
  },
  {
    name: "Jant",
    slug: "jant",
    meaning: "« Soleil », en sérère",
    energy: "« Soleil », en sérère",
    style: "Ses pièces sont sobres : coupes nettes, noir ou blanc, un peu d'or, des finitions soignées.",
    visualContent: "Si tu aimes les couleurs sobres et les vêtements qui durent, Jant est pour toi.",
    excerpt: "Jant, « Soleil », en sérère",
    description:
      "Il a mis longtemps à se construire, et il a vaincu Tenku à force de travail et de patience. On le croit hautain. Il est très humble. La lumière tombe sur lui sans qu'il la cherche.",
  },
  {
    name: "Miik",
    slug: "miik",
    meaning: "« Silencieuse », en sérère",
    energy: "« Silencieuse », en sérère",
    style: "Ses vêtements sont confortables, souvent streetwear, avec un détail inattendu qu'on ne voit qu'en regardant de près.",
    visualContent: "Si tu choisis d'abord d'être bien dans tes vêtements, Miik est pour toi.",
    excerpt: "Miik, « Silencieuse », en sérère",
    description:
      "Elle parle peu et s'habille pour elle, pas pour le regard des autres. On la résume à une seule image alors qu'elle en a plusieurs.",
  },
  {
    name: "Djaalan",
    slug: "djalann",
    meaning: "« Souriante », en sérère",
    energy: "« Souriante », en sérère",
    style: "Elle porte des kimonos en brocart, de l'orange et du beige, une allure qui vient de la mode japonaise.",
    visualContent: "Si tu as grandi avec les mangas et les jeux vidéo, Djaalan est pour toi.",
    excerpt: "Djaalan, « Souriante », en sérère",
    description:
      "Fan de mangas et de jeux vidéo, elle souriait tout le temps. Tenku l'a tellement attaquée qu'elle a oublié sa joie. Son sourire reviendra, mais seulement quand il sera vrai.",
  },
  {
    name: "Panda",
    slug: "panda",
    meaning: "L'animal fort et drôle",
    energy: "L'animal fort et drôle",
    style: "Il porte des vestes aux épaules construites et du violet franc. Ses coupes suivent le corps au lieu de le cacher.",
    visualContent: "Si on t'a toujours conseillé le noir pour paraître plus mince, Panda est pour toi.",
    excerpt: "Panda, L'animal fort et drôle",
    description:
      "On se moque de son corps depuis l'enfance. Panda en rit le premier, et il prend sa place sans s'excuser.",
  },
  {
    name: "Diaak",
    slug: "diaak",
    meaning: "« Grand », par la taille et par l'esprit",
    energy: "« Grand », par la taille et par l'esprit",
    style: "Ses pièces sont coupées pour les grands corps, avec des longueurs qui tombent juste.",
    visualContent: "Si tu es grand et que les vêtements ne sont jamais à ta taille, Diaak est pour toi.",
    excerpt: "Diaak, « Grand », par la taille et par l'esprit",
    description:
      "On lui a reproché sa taille toute sa vie. Il marche la tête haute, et son nom veut dire grandeur.",
  },
  {
    name: "Yaranka",
    slug: "yaranka",
    meaning: "Sans frontière",
    energy: "Sans frontière",
    style: "Les pièces Yaranka, en fleuri et en denim, se portent sur tous les corps, sans version pour lui ou pour elle.",
    visualContent: "Si tu prends ce qui te plaît au rayon homme comme au rayon femme, Yaranka est pour toi.",
    excerpt: "Yaranka, Sans frontière",
    description:
      "Tenku a voulu lui imposer une ligne entre homme et femme. Cette ligne n'a jamais existé : il y avait juste quelqu'un qui avait peur qu'on la franchisse.",
  },
  {
    name: "Racine",
    slug: "racine",
    meaning: "La vie urbaine",
    energy: "La vie urbaine",
    style: "Ses pièces se transforment : manches détachables, zips aux genoux, pantalons modulables. Les couleurs restent sobres, du gris au camel.",
    visualContent: "Si tes journées se passent dehors et que ta tenue doit changer avec elles, Racine est pour toi.",
    excerpt: "Racine, La vie urbaine",
    description:
      "On lui avait interdit la rue, il y est chez lui. Il n'y est jamais seul : la rue, ce sont les autres.",
  },
  {
    name: "Mossane",
    slug: "mossane",
    meaning: "Celle qui sort du lot",
    energy: "Celle qui sort du lot",
    style: "Elle mélange plusieurs cultures dans une même tenue, avec des matières riches.",
    visualContent: "Si tu as grandi entre plusieurs cultures et que tu vis dans les livres, Mossane est pour toi.",
    excerpt: "Mossane, Celle qui sort du lot",
    description:
      "Elle a grandi entre plusieurs mondes et a lu des livres que personne d'autre ne peut lire : avec Fod, elle est la seule à connaître l'Ohaso. Elle comprend les gens, mais elle s'y prend parfois mal pour les aider. Ce qu'elle sait l'isole.",
  },
  {
    name: "Fod",
    slug: "fod",
    meaning: "« Calme », en sérère. Le sage",
    energy: "« Calme », en sérère. Le sage",
    style: "Il porte le grand boubou blanc et des pièces tirées du costume africain, coupées pour aujourd'hui.",
    visualContent: "Si tu aimes la tenue traditionnelle et que tu la portes au quotidien, Fod est pour toi.",
    excerpt: "Fod, « Calme », en sérère. Le sage",
    description:
      "Il sait qui il est depuis le début. Il comprend l'Ohaso et ne dit rien, il observe. Personne ne sait depuis quand il est là.",
  },
  {
    name: "Sukoh",
    slug: "sukox",
    meaning: "« Se cacher », en sérère",
    energy: "« Se cacher », en sérère",
    style: "Coupes simples, tons calmes, et un détail si précis qu'on finit par le remarquer.",
    visualContent: "Si tu n'aimes pas qu'on te regarde mais que tu tiens à chaque finition, Sukoh est pour toi.",
    excerpt: "Sukoh, « Se cacher », en sérère",
    description:
      "Il ne cherche pas à être vu. Tenku ne le supporte pas et veut le pousser à devenir quelqu'un d'autre. Arrive en saison 1, avec le chapitre Sukoh fi Mbararr.",
  },
  {
    name: "Mbararr",
    slug: "mbararr",
    meaning: "« Armure », en sérère",
    energy: "« Armure », en sérère",
    style: "Elle porte des pièces couvrantes et structurées, pensées pour aller avec le voile.",
    visualContent: "Si tu portes le voile ou que tu aimes les tenues couvrantes, Mbararr est pour toi.",
    excerpt: "Mbararr, « Armure », en sérère",
    description:
      "Elle sait ce qu'elle veut. Le monde voit son voile comme une absence, alors que c'est elle qui décide de ce qu'elle montre. Arrive en saison 1, avec le chapitre Sukoh fi Mbararr.",
  },
  {
    name: "Ndanane",
    slug: "ndanane",
    meaning: "La présence par la carrure",
    energy: "La présence par la carrure",
    excerpt: "Ndanane, La présence par la carrure",
    description:
      "Pas encore sorti.",
  },
  {
    name: "Fogamm",
    slug: "fogamm",
    meaning: "« J'en fais partie », en sérère",
    energy: "« J'en fais partie », en sérère",
    excerpt: "Fogamm, « J'en fais partie », en sérère",
    description:
      "Pas encore sorti.",
  },
];

export const characterProfilesBySlug = Object.fromEntries(
  castCharacterProfiles.map((p) => [p.slug, p])
) as Record<string, CharacterProfile>;

/** Variantes de nom → slug (lookup glossaire). */
const NAME_ALIASES: Record<string, string> = {
  "gue am": "gue-am",
  "gé am": "gue-am",
  "ge am": "gue-am",
  gueam: "gue-am",
  jant: "jant",
  miik: "miik",
  djaalan: "djalann",
  diaalan: "djalann",
  djalann: "djalann",
  panda: "panda",
  diaak: "diaak",
  yaranka: "yaranka",
  racine: "racine",
  sukoh: "sukox",
  sukox: "sukox",
  mossane: "mossane",
  fod: "fod",
  ndanane: "ndanane",
  mbararr: "mbararr",
  mbarar: "mbararr",
  fogamm: "fogamm",
  fogam: "fogamm",
};

function normalizeGlossaryKey(value: string): string {
  return value
    .normalize("NFD")
    .replace(/\p{M}/gu, "")
    .toLowerCase()
    .trim()
    .replace(/[-_]+/g, " ")
    .replace(/\s+/g, " ");
}

/** Résout un nom, slug ou variante vers le profil casting. */
export function resolveCharacterGlossaryTerm(
  term: string
): CharacterProfile | undefined {
  const raw = term.trim();
  if (!raw) return undefined;

  const bySlug = characterProfilesBySlug[raw.toLowerCase()];
  if (bySlug) return bySlug;

  const key = normalizeGlossaryKey(raw);
  const aliasSlug = NAME_ALIASES[key] ?? NAME_ALIASES[key.replace(/\s/g, "")];
  if (aliasSlug) return characterProfilesBySlug[aliasSlug];

  return castCharacterProfiles.find((p) => normalizeGlossaryKey(p.name) === key);
}

/** Libellé glossaire : le sens du nom */
export function formatArchetypeGloss(profile: CharacterProfile): string {
  return profile.meaning;
}

/** Signification française d’un archétype (sens + énergie), ou null si inconnu. */
export function getArchetypeMeaning(term: string): string | null {
  const profile = resolveCharacterGlossaryTerm(term);
  return profile ? formatArchetypeGloss(profile) : null;
}

/** Bande défilante 1 — noms du casting */
/** Archétypes sortis en saison 0, d'après le lookbook (Sukoh et Mbararr arrivent en saison 1) */
export const releasedArchetypeSlugs = ["gue-am", "jant", "miik", "djalann", "panda", "diaak", "yaranka", "racine", "mossane", "fod"];
const releasedProfiles = releasedArchetypeSlugs
  .map((slug) => castCharacterProfiles.find((p) => p.slug === slug))
  .filter((p): p is CharacterProfile => Boolean(p));

export const homeMarqueeNames = releasedProfiles.map((p) => p.name);

/** Bande défilante 2 — sens / accroches */
export const homeMarqueeMeanings = releasedProfiles.map((p) => p.meaning);

export function getCharacterProfile(slug: string): CharacterProfile | undefined {
  return characterProfilesBySlug[slug];
}
