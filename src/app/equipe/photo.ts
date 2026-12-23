import type { SupabaseClient } from "@supabase/supabase-js";

const COTE = 2400;

/** Prépare une photo dans le navigateur : bon sens, taille raisonnable, format léger. L'original de l'appareil ne part pas. */
async function alleger(f: File): Promise<{ blob: Blob; ext: "webp" | "jpg" | "png" }> {
  let image: ImageBitmap;
  try {
    image = await createImageBitmap(f, { imageOrientation: "from-image" });
  } catch {
    throw new Error(/hei[cf]/i.test(f.name + f.type) ? "Cette photo est au format HEIC. Envoie la depuis ton iPhone, ou exporte la en JPEG." : `${f.name} ne s'ouvre pas. Essaie en JPEG ou en PNG.`);
  }
  const k = Math.min(1, COTE / Math.max(image.width, image.height));
  const c = document.createElement("canvas");
  c.width = Math.round(image.width * k);
  c.height = Math.round(image.height * k);
  const g = c.getContext("2d")!;
  g.imageSmoothingQuality = "high";
  g.drawImage(image, 0, 0, c.width, c.height);
  image.close();
  const enBlob = (type: string, q?: number) => new Promise<Blob | null>((r) => c.toBlob(r, type, q));
  const webp = await enBlob("image/webp", 0.84);
  if (webp?.type === "image/webp") return { blob: webp, ext: "webp" };
  // Safari n'écrit pas le webp : png si la photo est détourée, sinon jpeg
  const detouree = f.type === "image/png" && g.getImageData(0, 0, 1, 1).data[3] < 255;
  const autre = await enBlob(detouree ? "image/png" : "image/jpeg", 0.86);
  if (!autre) throw new Error("Cette photo n'a pas pu être préparée. Essaie avec une autre.");
  return { blob: autre, ext: detouree ? "png" : "jpg" };
}

/** Envoie des photos dans l'espace de la boutique et rend leurs adresses, dans l'ordre. */
export async function envoyerPhotos(db: SupabaseClient, dossier: string, fichiers: File[], avance?: (faites: number) => void): Promise<string[]> {
  const adresses: string[] = [];
  for (const f of fichiers) {
    const { blob, ext } = await alleger(f);
    const chemin = `${dossier}/${crypto.randomUUID()}.${ext}`;
    const { error } = await db.storage.from("boutique").upload(chemin, blob, { contentType: blob.type, cacheControl: "31536000", upsert: false });
    if (error) throw new Error(/exceeded|too large/i.test(error.message) ? "Cette photo est trop lourde." : "L'envoi n'a pas marché. Vérifie ta connexion et réessaie.");
    adresses.push(db.storage.from("boutique").getPublicUrl(chemin).data.publicUrl);
    avance?.(adresses.length);
  }
  return adresses;
}
