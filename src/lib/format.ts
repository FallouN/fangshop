/** Montants en FCFA, nombres entiers, espace fine comme séparateur. */
export function formatXof(n: number): string {
  return `${new Intl.NumberFormat("fr-FR").format(n).replace(/\u202f/g, " ")} FCFA`;
}
