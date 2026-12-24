import type { Horaire } from "@/lib/rdv";
import type { Etape } from "@/lib/suivi";
import type { MesuresPiece } from "@/lib/types";

export type Role = "admin" | "cm" | "compta";
export type StockTaille = { size: string; qty: number; alert_below: number };
export type VarianteA = { id: string; product_id: string; label: string; price_xof: number; is_default: boolean; position: number; stock: StockTaille[] };
export type PieceA = {
  id: string; slug: string; chapter_id: string | null; archetype_slug: string | null; name: string; description: string | null; material: string | null;
  images: string[]; sizes: string[]; published: boolean; made_to_order: boolean; sur_mesure: boolean; prenom_ohaso: boolean; essai: boolean; position: number;
  mesures: Record<string, MesuresPiece>; decoupe: string | null; tissus: { fabric_id: string; meters_per_size: Record<string, number>; is_shoot_fabric: boolean; preview_path: string | null }[];
  variantes: VarianteA[]; envies: number; vendue: boolean;
};
export type ChapitreA = {
  id: string; slug: string; position: number; name: string; meaning: string | null; story: string | null; accroche: string | null; couleur: string;
  cover: string | null; cover_portrait: string | null; gallery: string[]; opens_at: string | null; visible: boolean; is_current: boolean; precommande: boolean;
};
export type ArchetypeA = {
  slug: string; name: string; meaning: string | null; story: string | null; wears: string | null; for_whom: string | null; released: boolean; model_path: string | null; cover_path: string | null; position: number;
};
export type TissuA = { id: string; name: string; material: string | null; photo_path: string | null; meters_in_stock: number | null; available: boolean };
export type PageA = { slug: string; genre: "page" | "journal"; titre: string; intro: string; corps: string; image: string | null; visible: boolean; publie_le: string; maj_le: string };
export type PublicationA = { id: string; nom: string; quand: string; reseau: "instagram" | "tiktok" | "whatsapp" | "facebook" | "linkedin" | "autre"; texte: string; lien: string | null; fait: boolean };
export type ZoneA = { id: string; nom: string; prix_xof: number | null; delai: string | null; position: number; actif: boolean };
export type PromoA = { code: string; type: "pourcent" | "montant"; valeur: number; minimum_xof: number; debut: string; fin: string | null; max_usages: number | null; usages: number; actif: boolean };
export type LienA = { code: string; nom: string; destination: string; clics: number; commandes: number; ventes: number; created_at: string };
export type CarteA = { id: string; numero: string; montant_xof: number; prenom: string; statut: string; client: string; telephone: string | null; created_at: string };
export type EnvieA = { id: string; piece: string; taille: string; telephone: string; date: string };
export type Atelier = {
  chapitres: ChapitreA[]; archetypes: ArchetypeA[]; pieces: PieceA[]; zones: ZoneA[]; promos: PromoA[]; liens: LienA[]; cartes: CarteA[]; envies: EnvieA[];
  tissus: TissuA[]; pages: PageA[]; publications: PublicationA[]; contenu: Record<string, unknown>;
  textes: { cle: string; valeur: string; libelle: string; groupe: string }[];
  reglages: { cle: string; valeur: number; libelle: string }[];
  equipe: { user_id: string; role: Role; display_name: string }[];
  invitations: { email: string; role: Role; nom: string; expire_le: string }[];
  journal: { id: number; action: string; target: string | null; meta: Record<string, unknown> | null; at: string; qui: string | null }[];
};
export type Paiement = { moyen: string; ref: string; montant: number; frais: number; date: string };
export type CommandeA = {
  id: string; number: string; status: string; subtotal_xof: number; discount_xof: number; shipping_xof: number; total_xof: number; promo_code: string | null; shipping_zone: string | null;
  shipping_address: { nom?: string; telephone?: string; ville?: string; adresse?: string } | null; payment_method: string | null; notes: string | null; source: string | null; created_at: string;
  client: string | null; telephone: string | null; mesures: Record<string, number> | null; mesures_estimees: string[] | null; paiements: Paiement[];
  canal: "site" | "comptoir"; etape: Etape | null; pret_le: string | null; suivi_code: string; customer_id: string | null; pays: string | null; devise: string | null; taux: number | null; retours: RetourA[];
  lignes: { titre: string; taille: string; qty: number; prix: number; surMesure: boolean; prenom: string | null; tissu: string | null; image: string | null }[];
};
export type RetourA = { id: string; genre: string; message: string; statut: string; reponse: string | null; created_at: string };
export type RdvA = { id: string; motif: string; debut: string; minutes: number; nom: string; telephone: string; note: string | null; statut: "prevu" | "venu" | "absent" | "annule" };
export type Agenda = { rdv: RdvA[]; horaires: Horaire[]; fermetures: string[] };
export type Depense = { id: string; spent_on: string; category: string; label: string; amount_xof: number };
export type Ventes = { commandes: CommandeA[]; depenses: Depense[] };
export type ClientA = {
  id: string; nom: string; telephone: string | null; email: string | null; archetype: string | null; messages: boolean; compte: boolean; inscrit: string;
  commandes: number; total: number; derniere: string | null; points: number; mesures: { cm: Record<string, number>; estimees: string[]; date: string } | null; tailles: string | null; groupe: string;
};

export const STATUTS: Record<string, string> = { en_attente: "En attente", payee: "Payée", en_preparation: "À l'atelier", expediee: "Expédiée", livree: "Livrée", annulee: "Annulée", remboursee: "Remboursée" };
export const PAYEES = ["payee", "en_preparation", "expediee", "livree"];
export const MOYENS: Record<string, string> = { wave: "Wave", orange_money: "Orange Money", especes: "Espèces", virement: "Virement", carte: "Carte", whatsapp: "Pas encore payé" };
export const ROLES: Record<Role, string> = { admin: "Admin", cm: "CM et ventes", compta: "Comptabilité" };
export const jour = (d: string, heure = false) => new Date(d).toLocaleString("fr-FR", { day: "numeric", month: "short", year: "numeric", ...(heure ? { hour: "2-digit", minute: "2-digit" } : {}), timeZone: "Africa/Dakar" });
/** wa.me veut le numéro complet : un numéro sénégalais écrit sans indicatif reçoit le 221. */
export const telComplet = (tel: string) => { const n = tel.replace(/\D/g, "").replace(/^00/, ""); return n.length === 9 && /^[37]/.test(n) ? `221${n}` : n; };
export const wa = (tel: string, texte = "") => {
  return `https://wa.me/${telComplet(tel)}${texte ? `?text=${encodeURIComponent(texte)}` : ""}`;
};
export const enSlug = (s: string) => s.normalize("NFD").replace(/[\u0300-\u036f]/g, "").toLowerCase().replace(/[^a-z0-9]+/g, "-").replace(/^-+|-+$/g, "").slice(0, 60);
export const entier = (s: string): number | null => (/^\d{1,9}$/.test(s.replace(/\s/g, "")) ? Number(s.replace(/\s/g, "")) : null);

/** Tableur français : point virgule, accents gardés, et aucune cellule que le tableur pourrait exécuter comme une formule. */
export function telechargerCsv(nom: string, lignes: (string | number | null | undefined)[][]) {
  const cellule = (v: string | number | null | undefined) => {
    const t = String(v ?? "");
    return `"${(typeof v !== "number" && /^[=+\-@\t\r]/.test(t) ? `'${t}` : t).replace(/"/g, '""')}"`;
  };
  const url = URL.createObjectURL(new Blob(["\ufeff" + lignes.map((l) => l.map(cellule).join(";")).join("\r\n")], { type: "text/csv;charset=utf-8" }));
  Object.assign(document.createElement("a"), { href: url, download: `${nom}.csv` }).click();
  URL.revokeObjectURL(url);
}
