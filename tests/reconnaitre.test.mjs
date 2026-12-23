import test from "node:test";
import assert from "node:assert/strict";
import { empreinte, fenetres, ressemblance } from "../src/lib/reconnaitre.ts";

/** Une fausse photo : des formes de couleur tirées d'une graine. */
function photo(graine, w = 64, h = 96) {
  let g = graine;
  const alea = () => ((g = (g * 1103515245 + 12345) & 0x7fffffff) / 0x7fffffff);
  const data = new Uint8ClampedArray(w * h * 4).fill(120);
  for (let k = 0; k < 14; k++) {
    const x = alea() * w, y = alea() * h, r = 6 + alea() * 16, c = [alea() * 255, alea() * 255, alea() * 255];
    for (let j = 0; j < h; j++) for (let i = 0; i < w; i++) if ((i - x) ** 2 + (j - y) ** 2 < r * r) for (let n = 0; n < 3; n++) data[(j * w + i) * 4 + n] = c[n];
  }
  return { w, h, data };
}
/** La photo collée dans un écran plus haut, avec des bandes blanches. */
function ecran(p) {
  const h = 180, data = new Uint8ClampedArray(p.w * h * 4).fill(250);
  for (let j = 0; j < p.h; j++) data.set(p.data.subarray(j * p.w * 4, (j + 1) * p.w * 4), (j + 40) * p.w * 4);
  return { w: p.w, h, data };
}
test("retrouve la bonne photo dans une capture", () => {
  const photos = [11, 22, 33, 44, 55].map((g) => photo(g));
  const f = fenetres(ecran(photos[2]));
  const notes = photos.map((p) => ressemblance(f, empreinte(p)));
  assert.equal(notes.indexOf(Math.max(...notes)), 2);
  assert.ok(notes[2] > 0.95);
});
test("une image unie ne ressemble à rien", () => {
  const f = fenetres({ w: 64, h: 128, data: new Uint8ClampedArray(64 * 128 * 4).fill(200) });
  assert.equal(ressemblance(f, empreinte(photo(7))), -1);
});
