/** Montants en FCFA, nombres entiers, espace insécable comme séparateur. */
export function prix(n: number): string {
  return `${new Intl.NumberFormat("fr-FR").format(n).replace(/\u202f/g, "\u00a0")}\u00a0FCFA`;
}

/** « Gé Am 22 (pièce unique) » : le nom d'un côté, la précision de l'autre. */
export function nomPiece(name: string): { nom: string; note: string | null } {
  const m = name.match(/^(.*?)\s*\((.+)\)\s*$/);
  return m ? { nom: m[1], note: m[2] } : { nom: name, note: null };
}

/** Texte lisible sur un aplat : crème ou nuit selon la luminance de la couleur (règle WCAG). */
export function encreSur(couleur: string): string {
  const canal = (i: number) => {
    const v = parseInt(couleur.slice(i, i + 2), 16) / 255;
    return v <= 0.03928 ? v / 12.92 : ((v + 0.055) / 1.055) ** 2.4;
  };
  const l = 0.2126 * canal(1) + 0.7152 * canal(3) + 0.0722 * canal(5);
  return l > 0.18 ? "#1e1917" : "#f0e8d3";
}

/** Une photo vient du dossier du site ou de l'espace photos (adresse complète). */
export const photo = (chemin: string) => (chemin.startsWith("https://") ? chemin : `/${chemin.replace(/^\/+/, "")}`);
