/** La fiche de mesures, en centimètres. Les clés sont celles que la base accepte (boutique_mesures_valables). */
export type Mesure = { cle: string; nom: string; aide: string };
const m = (cle: string, nom: string, aide: string): Mesure => ({ cle, nom, aide });

export const TAILLE: Mesure[] = [
  m("poitrine", "Tour de poitrine", "Autour du corps, à l'endroit le plus fort."),
  m("taille", "Tour de taille", "Au plus creux, au dessus du nombril."),
  m("hanches", "Tour de hanches", "À l'endroit le plus fort, sur les fesses."),
];
export const COUPE: { titre: string; mesures: Mesure[] }[] = [
  { titre: "Tout le corps", mesures: [
    m("hauteur", "Taille debout", "Sans chaussures, du sol au sommet de la tête."),
    m("longueur", "Longueur totale", "De l'épaule au sol."),
  ] },
  { titre: "Le haut", mesures: [
    m("cou", "Tour de cou", "À la base du cou."),
    m("epaules", "Largeur d'épaules", "D'un bout d'épaule à l'autre, dans le dos."),
    m("carrure_devant", "Carrure devant", "D'une emmanchure à l'autre, devant."),
    m("carrure_dos", "Carrure dos", "D'une emmanchure à l'autre, dans le dos."),
    m("sous_poitrine", "Tour sous la poitrine", "Juste en dessous."),
    m("hauteur_poitrine", "Hauteur de poitrine", "De la base du cou à la pointe de la poitrine."),
    m("ecart_poitrine", "Écart de poitrine", "D'une pointe de la poitrine à l'autre."),
    m("taille_devant", "Longueur taille devant", "De la base du cou à la taille, devant."),
    m("taille_dos", "Longueur taille dos", "De la nuque à la taille."),
    m("bras", "Longueur de bras", "De l'épaule au poignet, bras un peu plié."),
    m("tour_bras", "Tour de bras", "En haut du bras, à l'endroit le plus fort."),
    m("poignet", "Tour de poignet", "Autour de l'os."),
  ] },
  { titre: "Le bas", mesures: [
    m("assise", "Hauteur d'assise", "Personne assise, de la taille à la chaise."),
    m("cote", "Côté", "De la taille au sol, sur le côté."),
    m("entrejambe", "Entrejambe", "De l'entrejambe au sol."),
    m("cuisse", "Tour de cuisse", "En haut de la cuisse."),
    m("genou", "Tour de genou", "Jambe tendue."),
    m("cheville", "Tour de cheville", "Autour de l'os."),
  ] },
];
export const MESURES: Mesure[] = [...TAILLE, ...COUPE.flatMap((g) => g.mesures)];
const NOMS = new Map(MESURES.map((x) => [x.cle, x.nom]));

/** « Tour de poitrine 96, Tour de taille 80 », dans l'ordre de la fiche. */
export const lireMesures = (v: Record<string, number>) =>
  [...MESURES.filter((x) => v[x.cle]).map((x) => `${x.nom} ${v[x.cle]}`), ...Object.entries(v).filter(([k]) => !NOMS.has(k)).map(([k, n]) => `${k} ${n}`)].join(", ");
/** « Tour de taille, Tour de cou » : les mesures tirées de photos, que personne n'a encore vérifiées. */
export const nommer = (cles: string[]) => MESURES.filter((x) => cles.includes(x.cle)).map((x) => x.nom).join(", ");
export const manquantes = (v: Record<string, number> | null) => MESURES.filter((x) => !v?.[x.cle]).length;
