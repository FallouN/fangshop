/**
 * Prépare le tracé Ohaso (police v2, minuscules) des noms d'archétypes et de chapitres.
 * Usage : node scripts/ohaso-paths.mjs > src/data/ohaso-paths.json
 */
import fs from "node:fs";
import opentype from "opentype.js";

const buf = fs.readFileSync(new URL("../public/fonts/Ohaso-v2.ttf", import.meta.url));
const font = opentype.parse(buf.buffer.slice(buf.byteOffset, buf.byteOffset + buf.byteLength));
const cat = JSON.parse(fs.readFileSync(new URL("../src/data/catalogue.json", import.meta.url), "utf8"));

export const normalize = (s) =>
  s.normalize("NFD").replace(/[\u0300-\u036f]/g, "").toLowerCase().replace(/[^a-z ]/g, "").replace(/\s+/g, " ").trim();

const words = new Set([...cat.archetypes.map((a) => a.name), ...cat.chapters.map((c) => c.name), "fang"]);
const SIZE = 100;
const out = {};
for (const w of words) {
  const text = normalize(w);
  if (!text) continue;
  let x = 0;
  const glyphs = [];
  for (const ch of text) {
    const g = font.charToGlyph(ch);
    const adv = (g.advanceWidth / font.unitsPerEm) * SIZE;
    if (ch !== " ") {
      const d = g.getPath(x, SIZE * 0.85, SIZE).toPathData(1);
      if (d) glyphs.push(d);
    }
    x += adv;
  }
  out[text] = { width: Math.ceil(x), height: SIZE * 1.1, glyphs };
}
process.stdout.write(JSON.stringify(out));
