export const MOTIFS: Record<string, string> = { essayer: "Essayer une pièce", mesures: "Faire prendre mes mesures", retrait: "Retirer ma commande" };
export const JOURS = ["Dimanche", "Lundi", "Mardi", "Mercredi", "Jeudi", "Vendredi", "Samedi"];
export const quand = (d: string) => new Date(d).toLocaleString("fr-FR", { weekday: "long", day: "numeric", month: "long", hour: "2-digit", minute: "2-digit", timeZone: "Africa/Dakar" });
export type Horaire = { jour: number; ouvre: string; ferme: string };
