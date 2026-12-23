import { z } from "zod";

/** Ce que le navigateur a le droit d'envoyer. Aucun prix : la base calcule tout. */
const ligne = z.object({
  slug: z.string().regex(/^[a-z0-9-]{3,80}$/),
  variant: z.string().min(1).max(100),
  size: z.string().min(1).max(30),
  qty: z.number().int().min(1).max(20),
  surMesure: z.boolean().optional(),
  prenom: z.string().trim().max(20).optional(),
  tissu: z.string().uuid().optional(),
});
export const devisSchema = z.object({
  lines: z.array(ligne).min(1, "Ton panier est vide.").max(30, "Le panier contient trop de lignes."),
  zone: z.string().regex(/^[a-z0-9-]{2,30}$/).nullish(),
  code: z.string().trim().max(20).nullish(),
  points: z.number().int().min(0).max(1_000_000).default(0),
});
export const commandeSchema = devisSchema.extend({
  zone: z.string({ message: "Choisis une livraison." }).regex(/^[a-z0-9-]{2,30}$/, "Choisis une livraison."),
  client: z.object({
    nom: z.string().trim().min(2, "Écris ton nom.").max(80),
    telephone: z.string().trim().regex(/^\+?[0-9 ]{8,20}$/, "Vérifie ton numéro de téléphone."),
    ville: z.string().trim().min(2, "Écris ta ville.").max(80),
    adresse: z.string().trim().max(200).default(""),
    note: z.string().trim().max(500).default(""),
  }),
  conditions: z.literal(true, { message: "Accepte les conditions de vente pour continuer." }),
  source: z.string().regex(/^[a-z0-9-]{2,30}$/).nullish(),
});

export type LigneDevis = {
  slug: string; name: string; image: string | null; variant: string; size: string; surMesure: boolean; prenom: string | null; tissu: string | null; tissu_id: string | null;
  qty: number; enStock: boolean; unitPriceXof: number; lineTotalXof: number;
};
export type Devis = {
  lines: LigneDevis[]; subtotalXof: number; code: string | null; codeXof: number; points: number; pointsXof: number; discountXof: number;
  zone: string | null; zoneNom: string | null; livraisonXof: number | null; totalXof: number;
};
