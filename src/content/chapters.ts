import { publicUrl } from "@/lib/publicUrl";

/** Objet « griot » cliquable sur la fiche narrative */
export type ChapterNarrativeArtifact = {
  id: string;
  /** Caractère ou symbole court (pas d’emoji obligatoire) */
  glyph: string;
  label: string;
  story: string;
};

/** Surcharges optionnelles — sinon la page déduit du reste du chapitre */
export type ChapterNarrativeOverrides = {
  cinematicLine?: string;
  cinematicSubline?: string;
  eraPlace?: string;
  worldHeadline?: string;
  worldIntro?: string;
  challengeLine?: string;
  decisiveTitle?: string;
  decisiveBody?: string;
  griotVoice?: string;
  closingLine?: string;
  artifacts?: ChapterNarrativeArtifact[];
};

export type Chapter = {
  id: string;
  slug: string;
  index: string;
  name: string;
  meaning: string;
  intention: string;
  body: string;
  palette: string[];
  images: string[];
  /** Libellé casting, ex. « Personnage 01 » */
  characterLabel: string;
  /** Une ligne type fiche de casting */
  role: string;
  /** Réplique courte — voix du personnage / de la marque */
  quote: string;
  /** Lien explicite entre le personnage et la pièce portée */
  wear: string;
  /** Badges d’ambiance pour l’UI */
  moodTags: readonly string[];
  /** Récit type « musée numérique » — entièrement optionnel */
  narrative?: ChapterNarrativeOverrides;
};

export const chapters: Chapter[] = [
  {
    id: "tambali",
    slug: "tambali",
    index: "01",
    name: "Tambali",
    meaning: "Le commencement, en wolof",
    intention: "Le règne de Tenku. Personne ne connaît encore sa place.",
    body: "Tout commence dans un labyrinthe dont les murs sont faits de regards et de règles. Les archétypes ne se connaissent pas encore, couverts d'un tissu qui porte toutes les couleurs de la maison à la fois. Tenue après tenue, le tissu se retire et chacun trouve sa couleur. Seul Fod sait déjà qui il est.",
    palette: ["#322a28", "#995d52", "#b6a999"],
    images: [
      publicUrl("collection/s01/tambali/personnages/jant/produit-09.jpg"),
    ],
    characterLabel: "Jant",
    role: "Diaak, Gé Am, Jant, Mossane, Racine, Miik et Fod",
    quote: "On ne sort pas du labyrinthe en courant. On en sort en sachant qui on est.",
    wear: "Avril 2025, dans un labyrinthe.",
    moodTags: ["Labyrinthe", "Le tissu de Tambali", "Fod se connaît"],
  },
  {
    id: "passage",
    slug: "passage",
    index: "02",
    name: "Miik fi djaalan",
    meaning: "Silencieuse et souriante, en sérère",
    intention: "Première brèche : l'espace. Sans murs, Tenku ne peut plus écraser.",
    body: "Après le labyrinthe, un espace ouvert, tout en vert pâle : la couleur de la safe zone. Miik y montre plusieurs facettes sans en jouer aucune. Djaalan arrive en kimono orange et ne sourit pas pour la photo.",
    palette: ["#322a28", "#93c5ce", "#f0e8d3"],
    images: [
      publicUrl("collection/s01/passage/personnages/miik/produit-01.png"),
      publicUrl("collection/s01/passage/personnages/miik/produit-02.png"),
      publicUrl("collection/s01/passage/personnages/miik/produit-03.png"),
      publicUrl("collection/s01/passage/personnages/miik/produit-04.png"),
      publicUrl("collection/s01/passage/personnages/gue-am/produit-04.png"),
      publicUrl("collection/s01/passage/personnages/gue-am/produit-06.png"),
      publicUrl("collection/s01/passage/personnages/gue-am/produit-07.png"),
      publicUrl("collection/s01/passage/personnages/jant/produit-03.png"),
      publicUrl("collection/s01/passage/personnages/racine/produit-03.png"),
      publicUrl("collection/s01/passage/personnages/fod/produit-02.png"),
    ],
    characterLabel: "Archétype 02",
    role: "Miik, Djaalan, Gé Am, Racine et Jant",
    quote: "Deux façons opposées d'exister. Un seul espace où les deux sont justes.",
    wear: "Août 2025, en studio.",
    moodTags: ["Vert pâle", "Safe zone", "Duo"],
  },
  {
    id: "exposition",
    slug: "exposition",
    index: "03",
    name: "Ohaso a roka",
    meaning: "Ohaso est entré, en sérère",
    intention: "Deuxième brèche : la langue. Une écriture que Tenku ne sait pas lire apparaît chez lui.",
    body: "L'écriture entre en ville, sur le terrain même de Tenku. Une main tend une bague dorée où FANG s'écrit pour la première fois en Ohaso. C'est celle de Gé Am, qui trouve enfin sa couleur, l'orange. Sur le pantalon blanc de Jant, deux symboles Ohaso : la foi et l'espoir.",
    palette: ["#322a28", "#db6645", "#f0e8d3"],
    images: [
      publicUrl("collection/s01/exposition/personnages/jant/produit-05.png"),
      publicUrl("collection/s01/exposition/personnages/jant/produit-06.png"),
      publicUrl("collection/s01/exposition/personnages/jant/produit-07.png"),
      publicUrl("collection/s01/exposition/personnages/jant/produit-08.png"),
      publicUrl("collection/s01/exposition/personnages/gue-am/produit-08.png"),
      publicUrl("collection/s01/exposition/personnages/gue-am/produit-09.png"),
      publicUrl("collection/s01/exposition/personnages/gue-am/produit-11.png"),
      publicUrl("collection/s01/exposition/personnages/gue-am/produit-12.png"),
      publicUrl("chapters/ch3/img3.jpg"),
      publicUrl("chapters/ch3/img4.jpg"),
      publicUrl("chapters/ch3/img5.jpg"),
    ],
    characterLabel: "Archétype 03",
    role: "Gé Am et Jant",
    quote: "Celui qui écrit des portes est entré. En pleine ville, sur le territoire de Tenku.",
    wear: "Décembre 2025, Dakar Plateau.",
    moodTags: ["La bague", "La foi", "L'espoir"],
  },
  {
    id: "feu",
    slug: "feu",
    index: "04",
    name: "Panda fi yaranka",
    meaning: "Panda et Yaranka",
    intention: "Tenku se fragmente : le corps et le genre tombent d'un coup.",
    body: "Deux nouveaux arrivent ensemble. Panda en violet, les épaules construites, et Yaranka en fleuri et denim, une matière que des corps différents portent sans version pour lui ou pour elle. Les poses se lâchent, Gé Am rit au milieu du groupe, et la safe zone ressemble pour la première fois à une fête.",
    palette: ["#322a28", "#995d52", "#b6a999"],
    images: [
      publicUrl("collection/s01/feu/personnages/yaranka/produit-01.png"),
      publicUrl("collection/s01/feu/personnages/yaranka/produit-02.png"),
      publicUrl("collection/s01/feu/personnages/jant/produit-08.png"),
      publicUrl("collection/s01/feu/personnages/jant/produit-09.png"),
      publicUrl("collection/s01/feu/personnages/jant/produit-10.png"),
      publicUrl("collection/s01/feu/personnages/panda/produit-11.png"),
      publicUrl("chapters/ch4/img2.jpg"),
      publicUrl("chapters/ch4/img3.jpg"),
      publicUrl("chapters/ch4/img4.jpg"),
      publicUrl("chapters/ch4/img5.jpg"),
    ],
    characterLabel: "Archétype 04",
    role: "Panda, Yaranka, Gé Am et Jant",
    quote: "Les poses se lâchent, les sourires sortent. Pour la première fois, la safe zone ressemble à une fête.",
    wear: "Décembre 2025, chez une collectionneuse d'art.",
    moodTags: ["Mosaïque", "Le corps", "Le genre"],
  },
  {
    id: "ge-am",
    slug: "ge-am",
    index: "05",
    name: "Gé Am",
    meaning: "Voyez-moi, en sérère",
    intention: "La case la plus ancienne tombe : retour aux lieux d'enfance, et on y joue.",
    body: "Un seul archétype, porté par des hommes et des femmes de tous les gabarits, parce que Gé Am, c'est tous ceux qu'on a moqués. Il revient sur les aires de jeux de l'enfance, là où les moqueries ont commencé, et cette fois il y joue. Violet, broderies Ohaso sur la poitrine, cauris au cou.",
    palette: ["#322a28", "#995d52", "#93c5ce"],
    images: [
      publicUrl("collection/s01/ge-am/personnages/panda/produit-01.png"),
      publicUrl("collection/s01/ge-am/personnages/gue-am/produit-12.png"),
      publicUrl("collection/s01/ge-am/personnages/gue-am/produit-13.png"),
      publicUrl("collection/s01/ge-am/personnages/gue-am/produit-14.png"),
      publicUrl("collection/s01/ge-am/personnages/gue-am/produit-15.png"),
      publicUrl("collection/s01/ge-am/personnages/gue-am/produit-16.png"),
      publicUrl("collection/s01/ge-am/personnages/gue-am/produit-17.png"),
      publicUrl("collection/s01/ge-am/personnages/gue-am/produit-18.png"),
      publicUrl("collection/s01/ge-am/personnages/gue-am/produit-19.png"),
      publicUrl("chapters/ch5/img2.jpg"),
      publicUrl("chapters/ch5/img3.jpg"),
      publicUrl("chapters/ch5/img4.jpg"),
      publicUrl("chapters/ch5/img5.jpg"),
    ],
    characterLabel: "Archétype 05",
    role: "Gé Am, sur plusieurs corps",
    quote: "Il ne demande plus la permission d'être visible. Il vous laisse juste le temps de regarder.",
    wear: "Mars 2026, au parc de Hann.",
    moodTags: ["Parc de Hann", "L'enfance", "Le reflet"],
  },
  {
    id: "racine",
    slug: "racine",
    index: "06",
    name: "Racine a wata",
    meaning: "Racine est sorti·e",
    intention: "Tenku devient transparent. Fin des libérations solitaires.",
    body: "On lui avait interdit la rue. Racine y est chez lui, assis devant la boutique du quartier, entouré des autres. Des pièces modulables faites pour bouger, et l'Ohaso écrit en grand dans le dos, pour que toute la rue le lise.",
    palette: ["#322a28", "#b6a999", "#93c5ce"],
    images: [
      publicUrl("collection/s01/racine/personnages/racine/produit-04.png"),
      publicUrl("collection/s01/racine/personnages/racine/produit-05.png"),
      publicUrl("collection/s01/racine/personnages/racine/produit-06.png"),
      publicUrl("collection/s01/racine/personnages/racine/produit-07.png"),
      publicUrl("collection/s01/racine/personnages/racine/produit-08.png"),
      publicUrl("chapters/ch6/img2.jpg"),
      publicUrl("chapters/ch6/img3.jpg"),
      publicUrl("chapters/ch6/img4.jpg"),
      publicUrl("chapters/ch6/img5.jpg"),
    ],
    characterLabel: "Archétype 06",
    role: "Racine, sur plusieurs corps",
    quote: "La porte n'a pas claqué. Elle est juste restée ouverte. Me voilà.",
    wear: "Avril 2026, dans les rues du Plateau.",
    moodTags: ["La rue", "Modulable", "L'Ohaso dans le dos"],
  },
  {
    id: "mbougir",
    slug: "mbougir",
    index: "07",
    name: "Mbougirr",
    meaning: "Amour, en sérère",
    intention: "Première défaite totale de Tenku : tous à la même table.",
    body: "Pour la première fois, ils sont tous à la même table, en velours, brocart et satin. Mossane arrive et lit en silence l'Ohaso brodé au col du boubou de Fod. Tenku reste dehors : il sait enfermer une personne à la fois, jamais un « nous ».",
    palette: ["#322a28", "#995d52", "#f0e8d3"],
    images: [
      publicUrl("collection/s01/mbougir/personnages/mossane/produit-02.png"),
      publicUrl("collection/s01/mbougir/personnages/mossane/produit-03.png"),
      publicUrl("collection/s01/mbougir/personnages/djalann/produit-02.png"),
      publicUrl("collection/s01/mbougir/personnages/gue-am/produit-20.png"),
      publicUrl("collection/s01/mbougir/personnages/gue-am/produit-21.png"),
      publicUrl("collection/s01/mbougir/personnages/gue-am/produit-22.png"),
      publicUrl("collection/s01/mbougir/personnages/gue-am/produit-23.png"),
      publicUrl("collection/s01/mbougir/personnages/jant/produit-11.png"),
      publicUrl("collection/s01/mbougir/personnages/fod/produit-03.png"),
      publicUrl("collection/s01/mbougir/personnages/fod/produit-04.png"),
      publicUrl("collection/s01/mbougir/personnages/fod/produit-05.png"),
      publicUrl("chapters/ch7/img1.jpg"),
      publicUrl("chapters/ch7/img2.jpg"),
      publicUrl("chapters/ch7/img3.jpg"),
      publicUrl("chapters/ch7/img4.jpg"),
      publicUrl("chapters/ch7/img5.jpg"),
    ],
    characterLabel: "Archétype 07",
    role: "Fod, Jant, Gé Am, Mossane et Djaalan",
    quote: "Une case n'enferme qu'une personne à la fois. Contre un « nous », Tenku ne sait rien faire.",
    wear: "Avril 2026, dans un restaurant de Dakar.",
    moodTags: ["La même table", "Brocart", "Mossane lit"],
  },
  {
    id: "miii-koy",
    slug: "miii-koy",
    index: "08",
    name: "Miii koy ?",
    meaning: "Et moi ?, en sérère",
    intention: "L'inclusivité des corps : chaque morphologie a sa place.",
    body: "La question de tous ceux que la mode oublie. Des corps très petits, très grands, ronds, minces, réunis dans des pièces faites de chutes de tissu assemblées. Le jour de sa sortie, 475 personnes sont venues découvrir l'univers.",
    palette: ["#322a28", "#db6645", "#93c5ce"],
    images: [],
    characterLabel: "Chapitre 08",
    role: "Plusieurs archétypes réunis, sur des morphologies très différentes",
    quote: "Et moi ?",
    wear: "Septembre 2026, lancé au festival du même nom à Dakar.",
    moodTags: ["Patchwork", "Tous les corps", "Festival"],
  },
  {
    id: "i-nkasso",
    slug: "i-nkasso",
    index: "09",
    name: "I nkasso",
    meaning: "Allons jouer",
    intention: "Un chapitre en l'honneur des Jeux olympiques de la jeunesse de Dakar 2026.",
    body: "Pour les premiers Jeux olympiques accueillis en Afrique, FANG a défilé à Dakar au milieu d'une jeunesse venue de partout. Le chapitre est dédié aux athlètes : des années loin des regards, puis le jour où l'on prend sa place.",
    palette: ["#322a28", "#995d52", "#93c5ce"],
    images: [],
    characterLabel: "Chapitre 09",
    role: "Les athlètes",
    quote: "Allons jouer.",
    wear: "Novembre 2026, en l'honneur des Jeux olympiques de la jeunesse de Dakar.",
    moodTags: ["JOJ Dakar 2026", "Le jeu"],
  },
  {
    id: "boora-lang",
    slug: "boora-lang",
    index: "10",
    name: "Boora Lang",
    meaning: "Avant Lang",
    intention: "Le dernier chapitre de la saison 0, avant la saison Lang.",
    body: "Bientôt.",
    palette: ["#322a28", "#995d52", "#f0e8d3"],
    images: [],
    characterLabel: "Chapitre 10",
    role: "Bientôt",
    quote: "Bientôt.",
    wear: "Le dernier chapitre de la saison 0.",
    moodTags: ["Bientôt"],
  },
];

export function getChapterById(id: string): Chapter | undefined {
  return chapters.find((c) => c.id === id);
}

export function getChapterBySlug(slug: string): Chapter | undefined {
  return chapters.find((c) => c.slug === slug);
}
