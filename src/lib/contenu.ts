import { z } from "zod";
import { DEFAUTS } from "@/content/textes";
import { JUGEMENTS, QUESTIONS } from "@/content/questionnaire";

/**
 * Ce que l'équipe peut changer sans toucher au code. Chaque valeur est relue ici avant d'arriver sur le site :
 * si elle n'est pas comme attendu, on garde celle livrée avec le code plutôt que de casser une page.
 */
export const ADRESSE = /^(\/[A-Za-z0-9/_?=&%#.-]*|https:\/\/[^\s"'<>]+|chapitre|whatsapp)$/;
const lien = z.object({ label: z.string().trim().min(1).max(40), href: z.string().regex(ADRESSE) });
const image = z.string().regex(/^(photos|video)\/[A-Za-z0-9/_.-]+\.(webp|jpe?g|png|avif)$|^https?:\/\/[^\s"'<>]+\/storage\/v1\/object\/public\/boutique\/[A-Za-z0-9/_.-]+$/);
const media = z.string().regex(/^(video|audio)\/[A-Za-z0-9/_.-]+$|^https?:\/\/[^\s"'<>]+\/storage\/v1\/object\/public\/boutique-medias\/[A-Za-z0-9/_.-]+$/);
const couleur = z.string().regex(/^#[0-9a-f]{6}$/);

export const SCHEMAS = {
  menu: z.object({ haut: z.array(lien).min(1).max(4), pied: z.array(z.object({ titre: z.string().trim().min(1).max(40), liens: z.array(lien).max(10) })).max(4) }),
  couleurs: z.object({ ciel: couleur, terracotta: couleur, braise: couleur, nuit: couleur, ombre: couleur, creme: couleur, sable: couleur }),
  medias: z.object({ film: media, filmLeger: media, affiche: image, sons: z.array(z.object({ nom: z.string().trim().min(1).max(60), url: media })).max(31), atelier: image.nullable() }),
  questionnaire: z.object({
    questions: z.array(z.object({ id: z.string().regex(/^[a-z0-9-]{1,30}$/), title: z.string().trim().min(3).max(120), help: z.string().max(200), choices: z.array(z.object({ slug: z.string().regex(/^[a-z0-9-]{2,40}$/), text: z.string().trim().min(2).max(200) })).max(20) })).min(1).max(5),
    jugements: z.array(z.string().trim().min(2).max(40)).max(8),
  }),
};
export type Menu = z.infer<typeof SCHEMAS.menu>;
export type Couleurs = z.infer<typeof SCHEMAS.couleurs>;
export type Medias = z.infer<typeof SCHEMAS.medias>;
export type Questionnaire = z.infer<typeof SCHEMAS.questionnaire>;
export type Contenu = { menu: Menu; couleurs: Couleurs; medias: Medias; questionnaire: Questionnaire };

export const LIVRE: Contenu = {
  menu: {
    haut: [{ label: "Boutique", href: "/boutique" }, { label: "Archétypes", href: "/archetypes" }, { label: "Chapitre en cours", href: "chapitre" }, { label: "Compte", href: "/compte" }],
    pied: [
      { titre: "Acheter", liens: [{ label: "Les chapitres", href: "/boutique" }, { label: "Toutes les pièces", href: "/boutique/catalogue" }, { label: "Les archétypes", href: "/archetypes" }, { label: "Trouver mon archétype", href: "/trouve-ton-archetype" }, { label: "Le jeu", href: "/jeu" }, { label: "Mon compte", href: "/compte" }] },
      { titre: "Aide", liens: [{ label: "Guide des tailles", href: "/pages/guide-tailles" }, { label: "Questions fréquentes", href: "/pages/faq" }, { label: "Retours et échanges", href: "/pages/retours" }, { label: "Écrire à l'atelier", href: "whatsapp" }, { label: "Instagram", href: "https://www.instagram.com/fanglamarque/" }] },
      { titre: "L'univers", liens: [{ label: "FANG Univers", href: "https://fangunivers.com" }, { label: "Apprendre l'Ohaso", href: "https://ohaso.fangunivers.com" }, { label: "Am Hoti", href: "https://fangunivers.com" }] },
    ],
  },
  // Les mêmes que src/styles/theme.css : elles ne sont écrites dans la page que si l'équipe les a changées.
  couleurs: { ciel: "#93c5ce", terracotta: "#995d52", braise: "#db6645", nuit: "#1e1917", ombre: "#2f2724", creme: "#f0e8d3", sable: "#d8cdb8" },
  medias: { film: "video/fang-hero.mp4", filmLeger: "video/fang-hero-720.mp4", affiche: "video/fang-hero-poster.webp", sons: [{ nom: "Santtana", url: "audio/santtana.mp3" }], atelier: null },
  questionnaire: { questions: QUESTIONS, jugements: JUGEMENTS },
};

function relire<K extends keyof Contenu>(cle: K, brut: Record<string, unknown>): Contenu[K] {
  if (brut[cle] === undefined) return LIVRE[cle];
  const r = SCHEMAS[cle].safeParse(brut[cle]);
  return r.success ? (r.data as Contenu[K]) : LIVRE[cle];
}
export function lireContenu(brut: Record<string, unknown> | undefined): Contenu {
  const b = brut ?? {};
  return { menu: relire("menu", b), couleurs: relire("couleurs", b), medias: relire("medias", b), questionnaire: relire("questionnaire", b) };
}
/** Un texte changé par l'équipe porte la clé « t. » suivie du nom du texte. */
export const lireTexte = (brut: Record<string, unknown> | undefined, cle: string): string => {
  const v = brut?.[`t.${cle}`];
  return typeof v === "string" && v.trim() ? v : (DEFAUTS[cle] ?? "");
};
