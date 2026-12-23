export type EtatStock = "stock" | "dernieres" | "epuise";
export type Variante = { label: string; priceXof: number; isDefault: boolean; stock: Record<string, EtatStock> };
export type Piece = {
  slug: string; chapterId: string; archetypeSlug: string | null; name: string; description: string | null; material: string | null;
  images: string[]; sizes: string[]; madeToOrder: boolean; surMesure: boolean; prenomOhaso: boolean; variants: Variante[];
};
export type Chapitre = {
  id: string; slug: string; position: number; name: string; meaning: string | null; story: string | null; accroche: string | null; couleur: string;
  cover: string | null; coverPortrait: string | null; gallery: string[]; opensAt: string | null; isCurrent: boolean;
};
export type Archetype = {
  slug: string; name: string; meaning: string | null; story: string | null; wears: string | null; forWhom: string | null;
  released: boolean; modelPath: string | null; coverPath: string | null;
};
export type Zone = { id: string; nom: string; prixXof: number | null; delai: string | null };
export type Catalogue = {
  chapters: Chapitre[]; archetypes: Archetype[]; products: Piece[]; zones: Zone[];
  textes: Record<string, string>; reglages: Record<string, number>;
};

export const variantePrincipale = (p: Piece): Variante => p.variants.find((v) => v.isDefault) ?? p.variants[0];
export const estOuvert = (c: Pick<Chapitre, "opensAt">, maintenant = Date.now()) => !c.opensAt || new Date(c.opensAt).getTime() <= maintenant;
