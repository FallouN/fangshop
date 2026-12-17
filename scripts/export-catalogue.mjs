/**
 * Exporte le catalogue de l'ancien site (fang-site) en données de départ pour Supabase.
 * Usage : node --experimental-strip-types scripts/export-catalogue.mjs ../scorpiomac/fang-site > supabase/seed.sql
 * Ne contient aucun client ni aucune commande : ceux-là se migrent à part, après sauvegarde.
 */
import fs from "node:fs";
/* tables préfixées boutique_ : la base est partagée avec le projet FRD */
import path from "node:path";
import { pathToFileURL } from "node:url";

const SRC = path.resolve(process.argv[2] ?? "../scorpiomac/fang-site");
const readJson = (p) => JSON.parse(fs.readFileSync(path.join(SRC, p), "utf8"));
const catalog = readJson("src/content/atelierCatalog.json");
const overrides = readJson("src/content/productsOverrides.json");
const profilesMod = await import(pathToFileURL(path.join(SRC, "src/content/characterProfiles.ts")).href);
const assetsSrc = fs.readFileSync(path.join(SRC, "src/content/character3DAssets.ts"), "utf8");
const clipPairs = [...assetsSrc.matchAll(/characterSlug: "([^"]+)", clipId: "([^"]+)"/g)].map((m) => [m[1], m[2]]);
const clipBySlug = Object.fromEntries(clipPairs);
const released = new Set(profilesMod.releasedArchetypeSlugs);
/* sens des chapitres, lus dans src/content/chapters.ts */
const chaptersSrc = fs.readFileSync(path.join(SRC, "src/content/chapters.ts"), "utf8");
const meaningById = {};
const bodyById = {};
for (const block of chaptersSrc.split(/\n\s*\{\s*\n/)) {
  const id = block.match(/\bid: "([^"]+)"/)?.[1];
  const meaning = block.match(/\bmeaning: "([^"]+)"/)?.[1];
  if (id && meaning) meaningById[id] = meaning;
  const body = block.match(/\bbody: "((?:[^"\\]|\\.)*)"/)?.[1];
  if (id && body) bodyById[id] = body.replace(/\\"/g, '"');
}

const q = (v) => (v === null || v === undefined ? "null" : `'${String(v).replace(/'/g, "''")}'`);
const arr = (a) => `array[${a.map(q).join(",")}]::text[]`;
const DEFAULT_PRICE = 125000;
const pieceId = (url) => url.split("/").pop().replace(/\.[^.]+$/, "");

const out = ["-- Données de départ générées depuis fang-site", "begin;"];
const snapshot = { archetypes: [], chapters: [], products: [] };

for (const p of profilesMod.castCharacterProfiles) {
  const clip = clipBySlug[p.slug];
  snapshot.archetypes.push({
    slug: p.slug, name: p.name, meaning: p.meaning, story: p.description, wears: p.style ?? null,
    forWhom: p.visualContent ?? null, released: released.has(p.slug),
    modelPath: clip ? `models/${clip}.glb` : null, coverPath: clip ? `models/covers/${clip}.webp` : null,
  });
  out.push(
    `insert into public.boutique_archetypes (slug,name,meaning,story,wears,for_whom,released,model_path,cover_path) values (${[
      q(p.slug), q(p.name), q(p.meaning), q(p.description), q(p.style ?? null), q(p.visualContent ?? null),
      released.has(p.slug) ? "true" : "false",
      q(clip ? `models/${clip}.glb` : null), q(clip ? `models/covers/${clip}.webp` : null),
    ].join(",")}) on conflict (slug) do nothing;`,
  );
}

const chapters = [...catalog.chapters].sort((a, b) => (a.order ?? 0) - (b.order ?? 0));
chapters.forEach((ch, i) => {
  snapshot.chapters.push({ id: ch.id, slug: ch.slug, position: ch.order ?? i + 1, name: ch.name, meaning: meaningById[ch.id] ?? null, story: bodyById[ch.id] ?? null });
  out.push(
    `insert into public.boutique_chapters (id,slug,position,name,meaning,story) values (${q(ch.id)},${q(ch.slug)},${ch.order ?? i + 1},${q(ch.name)},${q(meaningById[ch.id] ?? null)},${q(bodyById[ch.id] ?? null)}) on conflict (id) do nothing;`,
  );
});

const knownArchetypes = new Set(profilesMod.castCharacterProfiles.map((p) => p.slug));
for (const ch of chapters) {
  for (const c of ch.characters) {
    c.images.forEach((img, idx) => {
      const pid = pieceId(img);
      const charKey = `${ch.id}/${c.slug}`;
      const key = `${charKey}/${pid}`;
      const ov = { ...(overrides[charKey] ?? {}), ...(overrides[key] ?? {}) };
      const base = Number.isInteger(ov.priceXof) ? ov.priceXof : DEFAULT_PRICE;
      const variants = (ov.variations ?? []).filter((v) => v?.label && Number.isInteger(v.priceXof));
      const vlist = variants.length ? variants : [{ label: "Pièce", priceXof: base, default: true }];
      const name = ov.name ?? (c.images.length > 1 ? `${c.name} ${idx + 1}` : `${c.name}, ${ch.name}`);
      const images = (ov.images?.length ? ov.images : [ov.coverImage ?? img]).map((s) =>
        s.replace(/^\/+/, "").replace(/^(collection\/.*)\.(jpe?g|png)$/i, "$1.webp"),
      );
      const slug = `${ch.slug}-${c.slug}-${pid}`;
      snapshot.products.push({
        legacyKey: key, slug, chapterId: ch.id, archetypeSlug: knownArchetypes.has(c.slug) ? c.slug : null, name,
        description: ov.description ?? null, material: ov.material ?? "Tissus locaux, confection à Dakar", images,
        sizes: ov.sizes?.length ? ov.sizes : ["S", "M", "L", "XL"],
        variants: vlist.map((v, n) => ({ label: v.label, priceXof: v.priceXof, isDefault: Boolean(v.default) || (n === 0 && !vlist.some((x) => x.default)) })),
      });
      out.push(
        `with p as (insert into public.boutique_products (legacy_key,slug,chapter_id,archetype_slug,name,description,material,images,sizes,published) values (${[
          q(key), q(slug), q(ch.id), knownArchetypes.has(c.slug) ? q(c.slug) : "null", q(name),
          q(ov.description ?? null), q(ov.material ?? "Tissus locaux, confection à Dakar"), arr(images),
          arr(ov.sizes?.length ? ov.sizes : ["S", "M", "L", "XL"]), "true",
        ].join(",")}) on conflict (legacy_key) do nothing returning id)`,
      );
      out.push(
        `insert into public.boutique_variants (product_id,label,price_xof,is_default,position) select p.id, v.label, v.price, v.def, v.pos from p, (values ${vlist
          .map((v, n) => `(${q(v.label)},${v.priceXof},${v.default || (n === 0 && !vlist.some((x) => x.default)) ? "true" : "false"},${n})`)
          .join(",")}) as v(label,price,def,pos);`,
      );
    });
  }
}
out.push("commit;");
if (process.argv.includes("--json")) process.stdout.write(JSON.stringify(snapshot, null, 1) + "\n");
else process.stdout.write(out.join("\n") + "\n");
