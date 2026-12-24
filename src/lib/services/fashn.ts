import "server-only";
import { ErreurPhoto } from "./erreur";

const API = process.env.FASHN_URL ?? "https://api.fashn.ai";
export const essayagePret = () => Boolean(process.env.FASHN_API_KEY);

const DITS: Record<string, string> = {
  PoseError: "On ne voit pas assez ton corps. Prends une photo de face, debout, avec une bonne lumière.",
  ContentModerationError: "Cette photo ne peut pas être utilisée. Prends en une où tu es habillé, de face.",
  ImageLoadError: "Cette photo ne s'ouvre pas. Essaie avec une autre.",
};

/** La personne habillée avec la pièce. L'image revient directement ici, FASHN n'en garde pas d'adresse publique. */
export async function essayer(personne: string, vetement: string): Promise<string> {
  const appel = async (chemin: string, corps?: unknown) => {
    const r = await fetch(`${API}${chemin}`, {
      method: corps ? "POST" : "GET", cache: "no-store", signal: AbortSignal.timeout(15_000),
      headers: { Authorization: `Bearer ${process.env.FASHN_API_KEY}`, ...(corps ? { "Content-Type": "application/json" } : {}) },
      body: corps ? JSON.stringify(corps) : undefined,
    });
    const d = (await r.json().catch(() => ({}))) as { id?: string; status?: string; output?: string[]; error?: { name?: string } | string | null };
    if (!r.ok) throw new ErreurPhoto(null, `FASHN ${r.status} ${typeof d.error === "string" ? d.error : ""}`);
    return d;
  };
  const { id } = await appel("/v1/run", {
    model_name: "tryon-v1.6",
    inputs: { model_image: `data:image/jpeg;base64,${personne}`, garment_image: vetement, garment_photo_type: "model", mode: "quality", moderation_level: "conservative", output_format: "jpeg", return_base64: true },
  });
  if (!id) throw new ErreurPhoto(null, "FASHN sans numéro");
  for (const fin = Date.now() + 45_000; Date.now() < fin;) {
    await new Promise((r) => setTimeout(r, 1500));
    const d = await appel(`/v1/status/${encodeURIComponent(id)}`);
    if (d.status === "completed" && d.output?.[0]?.startsWith("data:image/")) return d.output[0];
    if (d.status === "failed") {
      const nom = typeof d.error === "object" ? d.error?.name ?? "" : "";
      throw new ErreurPhoto(DITS[nom] ?? null, `FASHN ${nom}`);
    }
  }
  throw new ErreurPhoto("C'est trop long aujourd'hui. Réessaie dans quelques minutes.", "FASHN trop long");
}
