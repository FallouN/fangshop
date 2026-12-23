/**
 * Extrait les 26 lettres de la police Ohaso (version 2, minuscules) en tracés.
 * Usage : node scripts/ohaso-glyphes.mjs > src/data/ohaso-glyphes.json
 */
import fs from "node:fs";
import opentype from "opentype.js";

const buf = fs.readFileSync(new URL("../assets/Ohaso-v2.ttf", import.meta.url));
const font = opentype.parse(buf.buffer.slice(buf.byteOffset, buf.byteOffset + buf.byteLength));
const SIZE = 100;
const out = {};
for (const lettre of "abcdefghijklmnopqrstuvwxyz ") {
  const g = font.charToGlyph(lettre);
  out[lettre] = { a: Math.round((g.advanceWidth / font.unitsPerEm) * SIZE * 10) / 10, d: lettre === " " ? "" : g.getPath(0, SIZE * 0.85, SIZE).toPathData(1) };
}
process.stdout.write(JSON.stringify(out));
