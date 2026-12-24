// Petit Supabase de test : auth (mail, mot de passe, double vérification), rpc, tables, stockage. Vrai Postgres derrière, mêmes rôles.
import http from "node:http"; import crypto from "node:crypto"; import pg from "pg"; import fs from "node:fs"; import path from "node:path"; import os from "node:os";
const pool = new pg.Pool({ connectionString: process.env.PG ?? "postgres://postgres@localhost:5499/fang", max: 8 });
const S = "secret-de-test"; const FICHIERS = path.join(os.tmpdir(), "fang-photos-essai"); fs.mkdirSync(FICHIERS, { recursive: true });
const b64 = (x) => Buffer.from(typeof x === "string" ? x : JSON.stringify(x)).toString("base64url");
const signer = (c) => { const h = `${b64({ alg: "HS256", typ: "JWT" })}.${b64(c)}`; return `${h}.${crypto.createHmac("sha256", S).update(h).digest("base64url")}`; };
const lireJwt = (t) => { try { const [h, c, s] = t.split("."); if (crypto.createHmac("sha256", S).update(`${h}.${c}`).digest("base64url") !== s) return null; const p = JSON.parse(Buffer.from(c, "base64url")); return p.exp * 1000 > Date.now() ? p : null; } catch { return null; } };
const hash = (p) => crypto.createHash("sha256").update(p).digest("hex");
const B32 = "ABCDEFGHIJKLMNOPQRSTUVWXYZ234567";
export const totp = (sec, t = Date.now()) => { let bits = ""; for (const c of sec) bits += B32.indexOf(c).toString(2).padStart(5, "0"); const key = Buffer.from(bits.match(/.{8}/g).map((b) => parseInt(b, 2))); const m = Buffer.alloc(8); m.writeBigUInt64BE(BigInt(Math.floor(t / 30000))); const h = crypto.createHmac("sha1", key).update(m).digest(); const o = h[19] & 15; return String((h.readUInt32BE(o) & 0x7fffffff) % 1e6).padStart(6, "0"); };
const refresh = new Map();
const util = (u) => ({ id: u.id, aud: "authenticated", role: "authenticated", email: u.email, email_confirmed_at: u.email_confirmed_at, user_metadata: u.raw_user_meta_data, app_metadata: { provider: "email" }, identities: [], created_at: new Date().toISOString(), factors: u.factor ? [{ id: u.factor.id, factor_type: "totp", status: u.factor.status, friendly_name: "x", created_at: new Date().toISOString(), updated_at: new Date().toISOString() }] : [] });
const session = (u, aal) => { const exp = Math.floor(Date.now() / 1000) + 3600; const r = crypto.randomUUID(); refresh.set(r, { id: u.id, aal }); return { access_token: signer({ sub: u.id, email: u.email, role: "authenticated", aal, exp, amr: [{ method: "password", timestamp: 1 }], session_id: "s" }), token_type: "bearer", expires_in: 3600, expires_at: exp, refresh_token: r, user: util(u) }; };
const un = async (q, p) => (await pool.query(q, p)).rows[0];
async function comme(jwt, f) { const c = await pool.connect(); try { await c.query("begin"); await c.query(`set local role ${jwt ? "authenticated" : "anon"}`); await c.query("select set_config('request.jwt.claims',$1,true)", [JSON.stringify(jwt ?? {})]); const r = await f(c); await c.query("commit"); return r; } catch (e) { await c.query("rollback"); throw e; } finally { c.release(); } }
const id = (s) => { if (!/^[a-z_]+$/.test(s)) throw Object.assign(new Error("nom"), { code: "X" }); return `"${s}"`; };
const jsons = new Map(); const enJson = async (t) => { if (!jsons.has(t)) jsons.set(t, new Set((await pool.query("select column_name c from information_schema.columns where table_schema='public' and table_name=$1 and data_type='jsonb'", [t])).rows.map((x) => x.c))); return jsons.get(t); };
const filtres = (sp, vals) => { const w = []; for (const [k, v] of sp) { if (["select", "columns", "on_conflict", "order", "limit"].includes(k)) continue; const m = v.match(/^(eq|neq|in)\.(.*)$/s); if (!m) throw new Error("filtre " + k); if (m[1] === "in") { const l = m[2].slice(1, -1).split(",").map((x) => x.replace(/^"|"$/g, "")); vals.push(l); w.push(`${id(k)}::text = any($${vals.length})`); } else { vals.push(m[2]); w.push(`${id(k)}::text ${m[1] === "eq" ? "=" : "<>"} $${vals.length}`); } } return w.length ? ` where ${w.join(" and ")}` : ""; };
http.createServer(async (q, r) => {
  const u = new URL(q.url, "http://x"); const cors = { "Access-Control-Allow-Origin": q.headers.origin ?? "*", "Access-Control-Allow-Headers": "*, authorization, apikey, content-type, x-client-info, x-upsert, cache-control, prefer, content-profile, accept-profile, x-supabase-api-version, x-retry-count", "Access-Control-Allow-Methods": "GET,POST,PATCH,DELETE,PUT,OPTIONS,HEAD" };
  const rep = (s, o, h = {}) => { r.writeHead(s, { "Content-Type": "application/json", ...cors, ...h }); r.end(o === undefined ? "" : typeof o === "string" || Buffer.isBuffer(o) ? o : JSON.stringify(o)); };
  if (q.method === "OPTIONS") return rep(204);
  const bouts = []; for await (const b of q) bouts.push(b); const brut = Buffer.concat(bouts); const J = () => (brut.length ? JSON.parse(brut) : {});
  const jwt = lireJwt((q.headers.authorization ?? "").replace("Bearer ", "")); const P = u.pathname;
  try {
    if (P.startsWith("/auth/v1/")) {
      const a = P.slice(9); const err = (s, c, m) => rep(s, { code: s, error_code: c, msg: m }, { "x-supabase-api-version": "2024-01-01" });
      if (a === "signup") { const b = J(); const e = await un("select id from auth.users where email=$1", [b.email.toLowerCase()]); if (e) return rep(200, util({ ...e, email: b.email })); const n = await un("insert into auth.users(email,pass,raw_user_meta_data) values($1,$2,$3) returning *", [b.email.toLowerCase(), hash(b.password), b.data ?? {}]); return rep(200, util(n)); }
      if (a === "token") { const b = J(); if (u.searchParams.get("grant_type") === "password") { const x = await un("select * from auth.users where email=$1 and pass=$2", [b.email.toLowerCase(), hash(b.password)]); if (!x) return err(400, "invalid_credentials", "Invalid login credentials"); if (!x.email_confirmed_at) return err(400, "email_not_confirmed", "Email not confirmed"); return rep(200, session(x, "aal1")); } const s = refresh.get(b.refresh_token); if (!s) return err(400, "refresh_token_not_found", "Invalid Refresh Token"); return rep(200, session(await un("select * from auth.users where id=$1", [s.id]), s.aal)); }
      if (a === "logout") return rep(204);
      if (a === "health") return rep(200, {});
      if (a === ".well-known/jwks.json") return rep(200, { keys: [] });
      if (!jwt) return err(401, "no_authorization", "This endpoint requires a Bearer token");
      const moi = await un("select * from auth.users where id=$1", [jwt.sub]);
      if (a === "user" && q.method === "GET") return rep(200, util(moi));
      if (a === "user") { await pool.query("update auth.users set pass=$2 where id=$1", [moi.id, hash(J().password)]); return rep(200, util(moi)); }
      if (a === "factors" && q.method === "POST") { const sec = [...crypto.randomBytes(20)].map((x) => B32[x & 31]).join(""); const f = { id: crypto.randomUUID(), secret: sec, status: "unverified" }; await pool.query("update auth.users set factor=$2 where id=$1", [moi.id, f]); return rep(200, { id: f.id, type: "totp", friendly_name: "x", totp: { qr_code: "<svg xmlns='http://www.w3.org/2000/svg' width='10' height='10'><rect width='5' height='5'/></svg>", secret: sec, uri: "otpauth://x" } }); }
      if (/^factors\/[^/]+$/.test(a) && q.method === "DELETE") { await pool.query("update auth.users set factor=null where id=$1", [moi.id]); return rep(200, { id: "x" }); }
      if (a.endsWith("/challenge")) return rep(200, { id: crypto.randomUUID(), type: "totp", expires_at: Math.floor(Date.now() / 1000) + 300 });
      if (a.endsWith("/verify")) { const b = J(); if (![0, -30000].some((d) => totp(moi.factor.secret, Date.now() + d) === b.code)) return err(422, "mfa_verification_failed", "Invalid TOTP code entered"); await pool.query("update auth.users set factor=$2 where id=$1", [moi.id, { ...moi.factor, status: "verified" }]); return rep(200, session(await un("select * from auth.users where id=$1", [moi.id]), "aal2")); }
      return err(404, "nf", a);
    }
    if (P.startsWith("/rest/v1/rpc/")) { const n = P.slice(13); const b = J(); const k = Object.keys(b); const v = k.map((x) => (b[x] !== null && typeof b[x] === "object" ? JSON.stringify(b[x]) : b[x])); const d = await comme(jwt, async (c) => (await c.query(`select ${id(n)}(${k.map((x, i) => `${id(x)} => $${i + 1}`).join(",")}) x`, v)).rows[0].x); return rep(200, JSON.stringify(d === "" ? null : d)); }
    if (P.startsWith("/rest/v1/")) {
      const t = `public.${id(P.slice(9))}`; const vals = []; const js = await enJson(P.slice(9)); const val = (k, v) => (js.has(k) && v !== null ? JSON.stringify(v) : v);
      if (q.method === "GET") return rep(200, await comme(jwt, async (c) => { const tri = /^[a-z_]+$/.test(u.searchParams.get("order")?.split(".")[0] ?? "") ? ` order by ${u.searchParams.get("order").split(".")[0]}` : ""; return (await c.query(`select * from ${t}${filtres(u.searchParams, vals)}${tri}`, vals)).rows; }));
      await comme(jwt, async (c) => {
        const poser = (o) => Object.keys(o).map((k) => { vals.push(val(k, o[k])); return `$${vals.length}`; });
        if (q.method === "PATCH") { const o = J(); const s = Object.keys(o).map((k) => { vals.push(val(k, o[k])); return `${id(k)}=$${vals.length}`; }); await c.query(`update ${t} set ${s.join(",")}${filtres(u.searchParams, vals)}`, vals); }
        else if (q.method === "DELETE") await c.query(`delete from ${t}${filtres(u.searchParams, vals)}`, vals);
        else if (q.method === "POST") { const l = [J()].flat(); const k = Object.keys(l[0]); const up = /merge-duplicates/.test(q.headers.prefer ?? ""); const pk = up ? (await pool.query("select a.attname n from pg_index i join pg_attribute a on a.attrelid=i.indrelid and a.attnum=any(i.indkey) where i.indrelid=$1::regclass and i.indisprimary", [t])).rows.map((x) => x.n) : []; await c.query(`insert into ${t}(${k.map(id)}) values ${l.map((o) => `(${poser(o)})`)}${up ? ` on conflict (${pk.map(id)}) do update set ${k.filter((x) => !pk.includes(x)).map((x) => `${id(x)}=excluded.${id(x)}`)}` : ""}`, vals); }
      });
      return rep(q.method === "POST" ? 201 : 204);
    }
    if (P.startsWith("/storage/v1/object/public/") && q.method === "GET") { const f = path.join(FICHIERS, path.normalize("/" + P.slice(26))); if (!fs.existsSync(f)) return rep(404, {}); const types = { glb: "model/gltf-binary", mp4: "video/mp4", mp3: "audio/mpeg" }; return rep(200, fs.readFileSync(f), { "Content-Type": types[f.split(".").pop()] ?? "image/webp" }); }
    if (P === "/storage/v1/object/list/boutique") { const pre = J().prefix; const d = path.join(FICHIERS, "boutique", pre); const l = fs.existsSync(d) ? fs.readdirSync(d, { withFileTypes: true }) : []; return rep(200, l.map((x) => ({ name: x.name, id: x.isDirectory() ? null : "x" }))); }
    if (P === "/storage/v1/object/boutique" && q.method === "DELETE") { const l = J().prefixes; await comme(jwt, (c) => c.query("delete from storage.objects where bucket_id='boutique' and name=any($1)", [l])); l.forEach((x) => fs.rmSync(path.join(FICHIERS, "boutique", x), { force: true })); return rep(200, []); }
    if (/^\/storage\/v1\/object\/boutique(-medias)?\//.test(P) && q.method === "POST") {
      const seau = P.split("/")[4]; const n = P.split("/").slice(5).join("/"); await comme(jwt, (c) => c.query("insert into storage.objects(bucket_id,name) values($1,$2)", [seau, n]));
      const type = q.headers["content-type"] ?? ""; let corps = brut;
      if (type.startsWith("multipart")) { const lim = "--" + type.split("boundary=")[1]; const txt = brut.toString("latin1"); const part = txt.split(lim).find((x) => /content-type: (image|video|audio|model)/i.test(x)); corps = Buffer.from(part.slice(part.indexOf("\r\n\r\n") + 4, -2), "latin1"); }
      const f = path.join(FICHIERS, path.normalize(`/${seau}/${n}`)); fs.mkdirSync(path.dirname(f), { recursive: true }); fs.writeFileSync(f, corps); return rep(200, { Key: `${seau}/${n}`, Id: "x" });
    }
    rep(404, { message: "inconnu " + P });
  } catch (e) { rep(e.code === "42501" ? 403 : e.code === "23505" ? 409 : 400, { code: e.code, message: e.message, details: null, hint: null }); if (process.env.VERBEUX || !["P0001"].includes(e.code)) console.log(q.method, P, e.code, e.message); }
}).listen(54321, "127.0.0.1", () => console.log("prêt"));
