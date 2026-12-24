/** La photo d'une personne, préparée dans son navigateur : bon sens, bonne taille, sans le lieu ni la date que le téléphone y écrit. */
export async function preparerPhoto(f: File, format: "libre" | "debout"): Promise<string> {
  let image: ImageBitmap;
  try {
    image = await createImageBitmap(f, { imageOrientation: "from-image" });
  } catch {
    throw new Error("Cette photo ne s'ouvre pas. Essaie en JPEG, ou prends la directement avec ton téléphone.");
  }
  const { width: l, height: h } = image;
  if (Math.min(l, h) < 400) { image.close(); throw new Error("Cette photo est trop petite. Prends en une plus nette."); }
  const c = document.createElement("canvas");
  const g = c.getContext("2d")!;
  g.imageSmoothingQuality = "high";
  if (format === "libre") {
    const k = Math.min(1, 1600 / Math.max(l, h));
    c.width = Math.round(l * k); c.height = Math.round(h * k);
    g.drawImage(image, 0, 0, c.width, c.height);
  } else {
    // Toute la hauteur est gardée, de la tête aux pieds. Seuls les côtés sont coupés.
    if (l > h) { image.close(); throw new Error("Tiens le téléphone debout, pas couché."); }
    c.width = 1080; c.height = 1920;
    const k = 1920 / h;
    g.fillStyle = "#808080"; g.fillRect(0, 0, 1080, 1920);
    g.drawImage(image, (1080 - l * k) / 2, 0, l * k, 1920);
  }
  image.close();
  const url = c.toDataURL("image/jpeg", 0.86);
  c.width = 0;
  return url.slice(url.indexOf(",") + 1);
}

/** Envoie les photos et rend la réponse, ou une erreur écrite pour la personne. */
export async function envoyer<T>(chemin: string, corps: unknown): Promise<T> {
  let r: Response;
  try {
    r = await fetch(chemin, { method: "POST", headers: { "Content-Type": "application/json" }, body: JSON.stringify(corps) });
  } catch {
    throw new Error("Pas de connexion. Vérifie ton réseau puis réessaie.");
  }
  const d = (await r.json().catch(() => null)) as (T & { error?: string }) | null;
  if (!r.ok || !d) throw new Error(d?.error ?? "Ça n'a pas marché. Réessaie dans un instant.");
  return d;
}
