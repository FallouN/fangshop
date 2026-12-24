/** Le chemin d'une commande, dit au client avec les mêmes mots partout. */
export type Etape = "coupe" | "couture" | "prete";
export type Suivi = {
  numero: string; statut: string; etape: Etape | null; dates: Record<string, string>; pretLe: string | null; date: string; zone: string | null; devise: string | null; taux: number | null;
  total: number; recu: number; livraisonAFixer: boolean;
  pieces: { titre: string; taille: string; qty: number; tissu: string | null; image: string | null }[];
  retourJusque: string | null; retours: { genre: string; statut: string; reponse: string | null; date: string }[];
};
export const ETAPES: Record<Etape, string> = { coupe: "À la coupe", couture: "À la couture", prete: "Prête" };
export const GENRES: Record<string, string> = { retouche: "Une retouche", echange: "Un échange", autre: "Autre chose" };
export const REPONSES: Record<string, string> = { nouvelle: "L'atelier regarde ta demande.", acceptee: "C'est accepté.", refusee: "L'atelier ne peut pas le faire.", terminee: "C'est fait." };

/** Où elle en est, en un mot. */
export function ouEnEst(statut: string, etape: Etape | null, zone?: string | null): string {
  if (statut === "en_preparation") return etape === "prete" && zone === "retrait" ? "Prête, elle t'attend" : ETAPES[etape ?? "coupe"];
  return { en_attente: "En attente de paiement", payee: "Payée", expediee: "En route", livree: zone === "retrait" ? "Remise" : "Livrée", annulee: "Annulée", remboursee: "Remboursée" }[statut] ?? statut;
}

/** Les étapes à afficher. Une étape sautée (une pièce déjà cousue ne passe pas à la coupe) disparaît. */
export function chemin(s: Suivi): { nom: string; date: string | null; fait: boolean }[] {
  const d = s.dates;
  const retrait = s.zone === "retrait";
  const tout = [
    { nom: "Commande reçue", date: s.date, fait: true },
    { nom: s.recu > 0 && s.recu < s.total ? "Acompte reçu" : "Paiement reçu", date: d.payee ?? null, fait: s.recu > 0 || Boolean(d.payee) },
    { nom: ETAPES.coupe, date: d.coupe ?? null, fait: Boolean(d.coupe) },
    { nom: ETAPES.couture, date: d.couture ?? null, fait: Boolean(d.couture) },
    { nom: retrait ? "Prête, à la boutique de Ouakam" : "Prête", date: d.prete ?? null, fait: Boolean(d.prete) },
    ...(retrait ? [] : [{ nom: "En route", date: d.expediee ?? null, fait: Boolean(d.expediee) }]),
    { nom: retrait ? "Remise" : "Livrée", date: d.livree ?? null, fait: Boolean(d.livree) },
  ];
  const dernier = tout.findLastIndex((x) => x.fait);
  return tout.filter((x, i) => x.fait || i > dernier);
}
