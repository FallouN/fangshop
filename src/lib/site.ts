import { photo } from "./format";

/** L'adresse publique du site. Sur Vercel, elle suit d'elle même le jour où fanglamarque.com est branché sur ce projet. */
const vercel = process.env.VERCEL_PROJECT_PRODUCTION_URL;
export const SITE = process.env.NEXT_PUBLIC_SITE_URL ?? (vercel ? `https://${vercel}` : "https://fanglamarque.com");

/** Tant que le site vit sur une adresse d'essai, il ne doit pas apparaître dans Google à la place du vrai. */
export const ESSAI = /\.vercel\.app$/.test(new URL(SITE).hostname);

/** Image d'aperçu pour WhatsApp et les réseaux : servie en JPEG à ceux qui ne lisent pas le webp. */
export const apercu = (chemin: string) => ({ url: `${SITE}/_next/image?url=${encodeURIComponent(photo(chemin))}&w=1200&q=75` });
