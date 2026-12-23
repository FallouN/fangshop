/**
 * Retrouver une photo du catalogue dans une capture d'écran (story, statut, publication).
 * Tout se calcule sur le téléphone : l'image donnée par la personne n'en sort pas.
 *
 * On garde le cœur de chaque photo du site, réduit à quelques points de couleur, et on le promène sur la capture à plusieurs tailles :
 * la photo peut donc être rognée, entourée de bandes ou recouverte d'un peu de texte. Un cœur plus étroit sert aux stories plein écran.
 */
export type Pixels = { w: number; h: number; data: Uint8ClampedArray | Uint8Array }; // RGBA
export type Empreinte = (Float32Array | null)[];
type Fenetres = { vues: Float32Array; n: number }[];

const W = 16, H = 21, N = W * H * 3;
/** Part de la photo gardée, et largeurs de la photo par rapport à la capture : au dessus de 1, ses bords sont coupés par l'écran. */
const COEURS = [
  { x: 0.12, y: 0.16, w: 0.76, h: 0.68, tailles: [1.32, 1.24, 1.16, 1.08, 1, 0.92, 0.85, 0.78, 0.7, 0.62, 0.54, 0.46] },
  { x: 0.2, y: 0.14, w: 0.6, h: 0.6, tailles: [1.62, 1.52, 1.43, 1.35] },
];

/** Moyenne par zone : une réduction propre, sans crénelage. */
function reduire(p: Pixels, x0: number, y0: number, lw: number, lh: number, w: number, h: number): Float32Array {
  const out = new Float32Array(w * h * 3);
  for (let y = 0; y < h; y++) {
    const ya = Math.max(0, Math.floor(y0 + (y * lh) / h)), yb = Math.min(p.h, Math.max(ya + 1, Math.floor(y0 + ((y + 1) * lh) / h)));
    for (let x = 0; x < w; x++) {
      const xa = Math.max(0, Math.floor(x0 + (x * lw) / w)), xb = Math.min(p.w, Math.max(xa + 1, Math.floor(x0 + ((x + 1) * lw) / w)));
      let r = 0, g = 0, b = 0, n = 0;
      for (let j = ya; j < yb; j++) for (let i = xa; i < xb; i++) { const k = (j * p.w + i) * 4; r += p.data[k]; g += p.data[k + 1]; b += p.data[k + 2]; n++; }
      const o = (y * w + x) * 3;
      out[o] = r / (n || 1); out[o + 1] = g / (n || 1); out[o + 2] = b / (n || 1);
    }
  }
  return out;
}

/** Centre chaque couleur et ramène à la même longueur : un filtre ou une photo plus sombre ne change presque rien. */
function normer(v: Float32Array): boolean {
  let l = 0;
  for (let c = 0; c < 3; c++) {
    let m = 0;
    for (let i = c; i < N; i += 3) m += v[i];
    m /= N / 3;
    for (let i = c; i < N; i += 3) { v[i] -= m; l += v[i] * v[i]; }
  }
  if (l / N < 60) return false; // zone unie : elle ressemblerait à tout
  l = Math.sqrt(l);
  for (let i = 0; i < N; i++) v[i] /= l;
  return true;
}

export function empreinte(p: Pixels): Empreinte {
  return COEURS.map((c) => {
    const v = reduire(p, p.w * c.x, p.h * c.y, p.w * c.w, p.h * c.h, W, H);
    return normer(v) ? v : null;
  });
}

/** Toutes les fenêtres possibles de la capture, calculées une seule fois. `ratio` : hauteur sur largeur des photos du site. */
export function fenetres(p: Pixels, ratio = 1.5): Fenetres {
  return COEURS.map((c) => {
    const vues: Float32Array[] = [];
    for (const k of c.tailles) {
      const cw = p.w * k * c.w, ch = p.w * k * ratio * c.h; // taille du cœur dans la capture
      if (cw > p.w * 1.02 || ch > p.h * 1.02) continue;
      const w = Math.max(W, Math.round((p.w * W) / cw)), h = Math.max(H, Math.round((p.h * H) / ch));
      const g = reduire(p, 0, 0, p.w, p.h, w, h);
      for (let y = 0; y + H <= h; y++) for (let x = 0; x + W <= w; x++) {
        const v = new Float32Array(N);
        for (let j = 0; j < H; j++) v.set(g.subarray(((y + j) * w + x) * 3, ((y + j) * w + x + W) * 3), j * W * 3);
        if (normer(v)) vues.push(v);
      }
    }
    const tout = new Float32Array(vues.length * N);
    vues.forEach((v, i) => tout.set(v, i * N));
    return { vues: tout, n: vues.length };
  });
}

/** Meilleure ressemblance entre -1 et 1. */
export function ressemblance(f: Fenetres, e: Empreinte): number {
  let mieux = -1;
  f.forEach(({ vues, n }, c) => {
    const m = e[c];
    if (!m) return;
    for (let i = 0, o = 0; i < n; i++, o += N) {
      let s = 0;
      for (let k = 0; k < N; k++) s += vues[o + k] * m[k];
      if (s > mieux) mieux = s;
    }
  });
  return mieux;
}
