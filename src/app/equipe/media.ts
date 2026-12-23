import type { SupabaseClient } from "@supabase/supabase-js";

const SORTES = {
  video: { types: { mp4: "video/mp4", webm: "video/webm" }, max: 30, dit: "une vidéo MP4" },
  audio: { types: { mp3: "audio/mpeg", m4a: "audio/mp4", ogg: "audio/ogg" }, max: 12, dit: "un son MP3" },
  modele: { types: { glb: "model/gltf-binary" }, max: 12, dit: "un modèle 3D au format GLB" },
} as const;
export type Sorte = keyof typeof SORTES;

/** Envoie une vidéo, un son ou un modèle 3D. Trop lourd, il ralentirait le site sur téléphone : on le refuse avec la limite. */
export async function envoyerMedia(db: SupabaseClient, sorte: Sorte, f: File): Promise<string> {
  const s = SORTES[sorte];
  const ext = f.name.split(".").pop()?.toLowerCase() ?? "";
  const type = (s.types as Record<string, string>)[ext];
  if (!type) throw new Error(`Choisis ${s.dit}.`);
  if (f.size > s.max * 1024 * 1024) throw new Error(`Ce fichier fait ${Math.round(f.size / 1048576)} Mo. Pas plus de ${s.max} Mo, sinon le site devient lent sur téléphone.`);
  if (sorte === "modele" && new TextDecoder().decode(await f.slice(0, 4).arrayBuffer()) !== "glTF") throw new Error("Ce fichier n'est pas un vrai modèle GLB.");
  const chemin = `${sorte}/${crypto.randomUUID()}.${ext}`;
  const { error } = await db.storage.from("boutique-medias").upload(chemin, new Blob([f], { type }), { contentType: type, cacheControl: "31536000", upsert: false });
  if (error) throw new Error("L'envoi n'a pas marché. Vérifie ta connexion et réessaie.");
  return db.storage.from("boutique-medias").getPublicUrl(chemin).data.publicUrl;
}
