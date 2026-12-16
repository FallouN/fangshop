import siteOverridesJson from "./siteOverrides.json";

const baseCopy = {
  brand: "FANG",
  tagline: "Nell Fang",
  taglineFr: "Saison 0",

  heroEyebrow: "Maison de luxe sénégalaise, saison 0, Nell Fang",
  heroTitle: "À chaque chapitre, quelqu'un sort de sa case.",
  heroSubtitle:
    "FANG est une maison de luxe créatif de Dakar. Elle raconte un monde imaginaire, Kalta yaal ndap, sur dix saisons. Chaque collection est un chapitre de cette histoire.",
  heroPrimary: "Entrer dans la collection",
  heroSecondary: "Nos archétypes",

  chaptersEyebrow: "Saison 0, Nell Fang",
  chaptersTitle: "Dix chapitres,\nune même histoire.",
  chaptersIntro:
    "Au début, chaque archétype est seul dans sa case et ne sait pas encore qui il est. Chapitre après chapitre, ils se trouvent, se montrent, puis se retrouvent à la même table.",

  creatorEyebrow: "Le créateur",
  creatorName: "Fallou Ngom",
  creatorRole: "Fondateur et directeur artistique",
  creatorQuote: "Je ne crée pas des vêtements. Je crée des armures de confiance.",

  recognitionEyebrow: "Reconnaissance",
  recognitionTitle: "Top 10 des JOJ Dakar 2026",
  recognitionBody:
    "Sélectionnée parmi les 10 meilleures maisons africaines lors du concours officiel des Jeux Olympiques de la Jeunesse de Dakar 2026, sur 200 participants.",

  manifestEyebrow: "Manifeste",
  manifestLine: "Devant une collection, on cherche celui qui nous ressemble, puis on le porte.",
  manifestBody:
    "Chaque archétype vient de vraies personnes et de ce qu'elles ont vécu. Chaque pièce est faite à la main, dans des tissus locaux ou chinés sur les marchés de Dakar.",

  footerTagline: "Dakar, Paris, bientôt partout.",
  newsletter: "Recevoir la lettre",
  newsletterPlaceholder: "votre@email.com",
  contact: "Écrire à l’atelier",
  boutique: "Boutique",
  instagram: "Instagram",

  loading: "Entrée à Kalta yaal ndap",

  personnageCinematicLine:
    "Chaque archétype vient de gens qui ont vécu la même chose.",
  personnageCinematicSub:
    "On le reconnaît parce qu'il nous ressemble. Fais défiler pour le suivre jusqu'à ce qu'il sorte de sa case.",
  personnageEnterStory: "Entrer dans l’histoire",
  personnageSkipIntro: "Passer l’introduction",
  personnageScrollScenes: "Fais défiler : une même ligne du temps.",
  personnageSceneLedge: "Sa case",
  personnageSceneWorld: "Son monde",
  personnageSceneFiche: "Ce qu'il porte",
  personnageSceneDecisive: "Il sort de sa case",
  personnageSceneGriot: "Ce que Fod observe",
  personnageSceneLegacy: "Ce qui reste",
  personnageSoundOn: "Ambiance",
  personnageSoundOff: "Silence",
  personnageDocScrollHint: "Faire défiler le document",
  personnageShopSeePiece: "Voir la pièce",
  personnageShopBrowseCharacter: "Voir dans la boutique",
  personnageShopDiscover: "Découvrir la boutique",
  productPageContinueCharacterBoutique: "Boutique, cet archétype",
  productPageContinueShopping: "Continuer les achats",
  chapterPanelBoutiqueFilter: "Boutique, cet archétype",

  collectionEyebrow: "Collection",
  collectionPersonnagesLabel: "Archétypes",
  collectionCharactersOnly: "Les archétypes de ce chapitre",
  collectionSeeChapter: "Explorer le chapitre",
  collectionSeePersonnage: "Voir les produits",
  collectionBackSeason: "Saison 0, Nell Fang",
  collectionPersonnagesIntro:
    "Ouvre un archétype pour voir ses pièces dans ce chapitre.",
  collectionEmptyChapter: "Les pièces de ce chapitre arrivent bientôt.",
  collectionPieceCta: "Commander",

  addToCart: "Ajouter au panier",
  addedToCart: "Ajouté",
  selectSize: "Choisir votre taille",
  selectSizeShort: "Taille",
  checkoutDirect: "Commander maintenant",
  shopFromCollection: "Voir toute la collection",
  shopAllPieces: "Toutes les pièces",
  fromPrice: "À partir de",
  chapterShopCta: "Commander une pièce de ce chapitre",
  narrativeAndShop: "Récit et boutique",
  conversionTagline: "Chaque pièce est faite à la main à Dakar, et se commande en quelques clics.",
  collectionHeroImage: "collection/s01/hero-premium.jpg",
  assuranceItems: [
    "Fabrication locale à Dakar",
    "Pièces en série limitée",
    "Paiement sécurisé",
  ],
};

const chapterCardHighlightsBase = [
  { title: "Tissus locaux", detail: "Chinés sur les marchés de Dakar" },
  { title: "Faites à la main", detail: "Coupe et finitions à l'atelier" },
  { title: "L'Ohaso", detail: "Brodé, écrit ou gravé sur les pièces" },
  { title: "Les archétypes", detail: "Tirés de vraies vies" },
];

const trustItemsBase = [
  { title: "Atelier Dakar", detail: "Coupe et finitions à la main" },
  { title: "2 à 6 semaines", detail: "Le temps de faire chaque pièce à la main" },
  { title: "Sur mesure", detail: "Morphologies atypiques bienvenues" },
  { title: "WhatsApp", detail: "Paiement et livraison avec l'atelier" },
];

type SiteOverrides = {
  copy?: Partial<Record<keyof typeof baseCopy, string>> & {
    trustItems?: { title: string; detail: string }[];
    assuranceItems?: string[];
    chapterCardHighlights?: { title: string; detail: string }[];
  };
};

const overrides = (siteOverridesJson as SiteOverrides).copy ?? {};
const {
  trustItems: trustItemsOverride,
  assuranceItems: assuranceItemsOverride,
  chapterCardHighlights: chapterCardHighlightsOverride,
  ...textOverrides
} = overrides;

export const copy = {
  ...baseCopy,
  ...textOverrides,
  trustItems:
    trustItemsOverride && trustItemsOverride.length > 0 ? trustItemsOverride : trustItemsBase,
  assuranceItems:
    assuranceItemsOverride && assuranceItemsOverride.length > 0
      ? assuranceItemsOverride
      : baseCopy.assuranceItems,
  chapterCardHighlights:
    chapterCardHighlightsOverride && chapterCardHighlightsOverride.length > 0
      ? chapterCardHighlightsOverride
      : chapterCardHighlightsBase,
};

export const editableCopyKeys = Object.keys(baseCopy) as (keyof typeof baseCopy)[];
export const editableCopyDefaults = baseCopy;

export const storyFooterQuote = "Nell Fang veut dire « s'exposer ».";

export type StoryPillarIcon = "eye" | "branch" | "mask" | "sun" | "heart";

export type StoryPillar = {
  icon: StoryPillarIcon;
  title: string;
  description: string;
};

export const storyPillars: StoryPillar[] = [
  {
    icon: "eye",
    title: "FANG veut dire « exposition » en wolof.",
    description: "Et « croc » en anglais. C'est le nom de la maison.",
  },
  {
    icon: "branch",
    title: "L'histoire se passe à Kalta yaal ndap.",
    description: "« Derrière le propriétaire du grenier » en sérère. Chez les Sérères, le propriétaire du grenier, c'est Dieu.",
  },
  {
    icon: "mask",
    title: "Tenku, c'est la société.",
    description: "Il range chacun dans une case : trop gros, trop grand, trop voyant, pas du bon genre, pas assez riche.",
  },
  {
    icon: "sun",
    title: "L'Ohaso, la parole de la bienveillance.",
    description: "Une vraie langue, avec son alphabet, brodée, écrite et gravée sur les pièces.",
  },
  {
    icon: "heart",
    title: "Contre un groupe, Tenku ne peut rien.",
    description: "Chapitre après chapitre, les archétypes se trouvent, se montrent, puis se retrouvent à la même table.",
  },
];

/** @deprecated Utiliser storyPillars — conservé pour le CMS (titres). */
export const storyFragments = storyPillars.map((p) => p.title) as readonly string[];
