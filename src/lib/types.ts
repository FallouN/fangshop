import type { RegleDePrix } from "./prix";

export type EtatStock = "stock" | "dernieres" | "epuise";
export type Variante = { label: string; priceXof: number; isDefault: boolean; stock: Record<string, EtatStock> };
/** Mesures de la pièce elle même, en centimètres */
export type MesuresPiece = { poitrine?: number; taille?: number; hanches?: number; longueur?: number };
/** `tournage` : le tissu des photos. `tailles` : celles pour lesquelles il en reste assez. */
export type Tissu = { id: string; nom: string; matiere: string | null; photo: string | null; apercu: string | null; tournage: boolean; tailles: string[]; surMesure: boolean };
export type Piece = {
  slug: string; chapterId: string; archetypeSlug: string | null; name: string; description: string | null; material: string | null;
  images: string[]; sizes: string[]; mesures: Record<string, MesuresPiece>; tissus: Tissu[];
  /** La pièce seule, détourée, et ce qui est écrit derrière elle en Ohaso */
  decoupe: string | null; fond?: string; madeToOrder: boolean; surMesure: boolean; prenomOhaso: boolean; essai?: boolean; variants: Variante[];
};
export type Chapitre = {
  id: string; slug: string; position: number; name: string; meaning: string | null; story: string | null; accroche: string | null; couleur: string;
  cover: string | null; coverPortrait: string | null; gallery: string[]; opensAt: string | null; precommande: boolean; isCurrent: boolean;
};
export type Archetype = {
  slug: string; name: string; meaning: string | null; story: string | null; wears: string | null; forWhom: string | null;
  released: boolean; modelPath: string | null; coverPath: string | null;
};
export type Zone = { id: string; nom: string; prixXof: number | null; delai: string | null };
export type Page = { slug: string; genre: "page" | "journal"; titre: string; intro: string; corps: string; image: string | null; date: string };
export type Soutien = { total: number; mur: string[] } | null;
export type Catalogue = {
  chapters: Chapitre[]; archetypes: Archetype[]; products: Piece[]; zones: Zone[];
  textes: Record<string, string>; reglages: Record<string, number>; contenu: Record<string, unknown>; pages: Page[]; soutien: Soutien; prixPays?: RegleDePrix[];
};

export const variantePrincipale = (p: Piece): Variante => p.variants.find((v) => v.isDefault) ?? p.variants[0];
export const estOuvert = (c: Pick<Chapitre, "opensAt">, maintenant = Date.now()) => !c.opensAt || new Date(c.opensAt).getTime() <= maintenant;
/** On peut acheter dès l'ouverture, ou avant si l'équipe a ouvert la précommande. */
export const enVente = (c: Pick<Chapitre, "opensAt" | "precommande">) => c.precommande || estOuvert(c);
