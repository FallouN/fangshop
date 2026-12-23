/** Deux adresses spéciales dans les menus : le chapitre en cours et le WhatsApp de la boutique, toujours à jour. */
export function adresse(href: string, { chapitre, whatsapp }: { chapitre: string | null; whatsapp: string }): string | null {
  if (href === "chapitre") return chapitre ? `/chapitres/${chapitre}` : null;
  if (href === "whatsapp") return `https://wa.me/${whatsapp}`;
  return href;
}
export type LienMenu = { label: string; href: string };
export const resoudre = (liens: LienMenu[], o: { chapitre: string | null; whatsapp: string }): LienMenu[] =>
  liens.flatMap((l) => { const href = adresse(l.href, o); return href ? [{ label: l.label, href }] : []; });
