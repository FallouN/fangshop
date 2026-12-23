/** Ceux qui sont sortis en collection, dans l'ordre choisi par l'équipe. */
export const archetypesSortis = <T extends { released: boolean }>(liste: T[]): T[] => liste.filter((a) => a.released);
