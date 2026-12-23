import pg from "pg"; import assert from "node:assert/strict"; import test from "node:test";
const c = new pg.Client({ connectionString: process.env.PG ?? "postgres://postgres@localhost:5499/fang" }); await c.connect();
const A = "11111111-1111-1111-1111-111111111111", B = "22222222-2222-2222-2222-222222222222", M = "33333333-3333-3333-3333-333333333333";
await c.query(`insert into auth.users(id,email,email_confirmed_at,raw_user_meta_data) values ($1,'fallou@x.sn',now(),'{"nom":"Fallou"}'),($2,'awa@x.sn',now(),'{}'),($3,'cm@x.sn',null,'{}')`, [A, B, M]);
const as = async (uid, aal, sql, p = []) => {
  await c.query("begin");
  try {
    await c.query(`set local role ${uid ? "authenticated" : "anon"}`);
    await c.query("select set_config('request.jwt.claims',$1,true)", [JSON.stringify(uid ? { sub: uid, aal } : {})]);
    const r = await c.query(sql, p); await c.query("commit"); return r.rows;
  } catch (e) { await c.query("rollback"); return "ERR " + e.message; }
};
const one = async (...a) => { const r = await as(...a); return typeof r === "string" ? r : Object.values(r[0] ?? {})[0]; };
const L = (o = {}) => JSON.stringify([{ slug: "mbougir-gue-am-produit-22", variant: "Pièce", size: "M", qty: 1, ...o }]);
const cl = (o = {}) => JSON.stringify({ nom: "Awa", telephone: "+221 77 111 11 11", ville: "Dakar", ...o });
const CMD = "select boutique_passer_commande($1::jsonb,$2::jsonb,true,$3,$4,$5,$6)";
test("invitation : le mail confirmé devient admin, sans double vérification rien ne s'ouvre", async () => {
  await c.query("insert into boutique_invitations(email,role,nom) values ('fallou@x.sn','admin','Fallou'),('cm@x.sn','cm','Fatou')");
  assert.equal((await one(A, "aal1", "select boutique_mon_role()")).role, "admin");
  assert.match(await one(A, "aal1", "select boutique_atelier()"), /Réservé/);
  assert.equal((await one(A, "aal2", "select boutique_atelier()")).pieces.length, 63);
  assert.equal((await one(M, "aal2", "select boutique_mon_role()")).role, null, "mail non confirmé : pas de rôle");
  await c.query("update auth.users set email_confirmed_at=now() where id=$1", [M]);
  assert.equal((await one(M, "aal1", "select boutique_mon_role()")).role, "cm");
  assert.equal((await one(B, "aal2", "select boutique_mon_role()")).role, null);
});
test("fonctions internes et tables fermées au public", async () => {
  for (const s of ["select boutique_calcul('[]',null,null,0,null)", "select boutique_frein('x',1,'1 hour')", "select boutique_solde(gen_random_uuid())", "select * from boutique_promos", "select * from boutique_orders", "select * from boutique_customers", "select * from boutique_freins", "select * from boutique_invitations", "select boutique_clients('')", "select boutique_atelier()", "insert into boutique_products(slug,name) values ('abc','x')", "update boutique_variants set price_xof=1", "delete from boutique_products"])
    assert.match(String(await as(null, "aal1", s)), /ERR permission denied/, s);
  for (const s of ["update boutique_variants set price_xof=1 returning id", "delete from boutique_products returning id", "update boutique_reglages set valeur=1 returning cle", "update boutique_textes set valeur='x' returning cle", "select * from boutique_promos"])
    assert.deepEqual(await as(B, "aal2", s), [], "un client ne modifie rien : " + s);
  for (const s of ["update boutique_customers set full_name='x'", "update boutique_orders set total_xof=1", "insert into boutique_points(customer_id,delta,motif,ref) values (gen_random_uuid(),1000,'jeu','x')", "insert into boutique_staff(user_id,role,display_name) values ('" + B + "','admin','x')"])
    assert.match(String(await as(B, "aal2", s)), /ERR/, s);
  assert.match(String(await as(B, "aal2", "insert into boutique_liens(code,nom,destination) values ('abc','x','/')")), /row-level security/);
});
test("commande, code promo, livraison", async () => {
  await as(A, "aal2", "insert into boutique_promos(code,type,valeur,max_usages) values ('NELL10','pourcent',10,1)");
  await as(A, "aal2", "update boutique_zones set prix_xof=2000 where id='dakar'");
  const d = await one(null, "", "select boutique_devis($1::jsonb,'dakar','nell10')", [L()]);
  assert.deepEqual([d.subtotalXof, d.codeXof, d.livraisonXof, d.totalXof], [160000, 16000, 2000, 146000]);
  assert.equal(d.lines[0].product_id, undefined);
  const o = await one(null, "", CMD, [L(), cl(), 0, "dakar", "NELL10", "instagram"]);
  assert.equal(o.totalXof, 146000); assert.equal(o.number, "FANG-1001");
  assert.match(await one(null, "", CMD, [L(), cl(), 0, "dakar", "NELL10", null]), /pas valable/);
  assert.match(await one(null, "", CMD, [L({ qty: -2 }), cl(), 0, null, null, null]), /Quantité/);
  assert.match(await one(null, "", CMD, [L({ size: "XXS" }), cl(), 0, null, null, null]), /taille/);
  assert.match(await one(null, "", CMD, [L(), cl(), 50, null, null, null]), /Connecte toi/);
  assert.match(await one(null, "", CMD, [L({ prenom: "awa" }), cl(), 0, null, null, null]), /prénom/);
  const s = await one(null, "", CMD, [L({ surMesure: true }), cl(), 0, "international", null, null]);
  assert.equal(s.lines[0].size, "À tes mesures"); assert.equal(s.livraisonXof, null); assert.equal(s.totalXof, 160000);
  const vieux = await one(null, "", "select boutique_passer_commande(p_lines=>$1::jsonb,p_client=>$2::jsonb,p_conditions=>true,p_points=>0)", [L(), cl({ telephone: "771112222" })]);
  assert.equal(vieux.totalXof, 160000, "l'ancien appel marche encore");
});
test("encaissement, points, stock, annulation", async () => {
  const v = (await c.query("select v.id from boutique_variants v join boutique_products p on p.id=v.product_id where p.slug='mbougir-gue-am-produit-23'")).rows[0].id;
  await as(A, "aal2", "insert into boutique_stock(variant_id,size,qty) values ($1,'M',2),($1,'L',0)", [v]);
  const P = (o) => L({ slug: "mbougir-gue-am-produit-23", ...o });
  assert.match(await one(B, "aal1", CMD, [P({ size: "L" }), cl(), 0, null, null, null]), /épuisée/);
  assert.match(await one(B, "aal1", CMD, [P({ qty: 3 }), cl(), 0, null, null, null]), /Il reste 2/);
  const o = await one(B, "aal1", CMD, [P({ qty: 2 }), cl(), 0, "dakar", null, null]); assert.equal(o.totalXof, 262000);
  const id = (await c.query("select id from boutique_orders where number=$1", [o.number])).rows[0].id;
  assert.match(await one(B, "aal2", "select boutique_encaisser($1,'wave','T1',262000)", [id]), /Réservé/);
  await one(M, "aal2", "select boutique_encaisser($1,'wave','T1',100000)", [id]);
  assert.equal((await c.query("select status from boutique_orders where id=$1", [id])).rows[0].status, "en_attente");
  assert.match(await one(M, "aal2", "select boutique_encaisser($1,'wave','T1',162000)", [id]), /déjà enregistrée/);
  await one(M, "aal2", "select boutique_encaisser($1,'wave','T2',162000,1620)", [id]);
  assert.equal((await c.query("select status from boutique_orders where id=$1", [id])).rows[0].status, "payee");
  assert.equal((await c.query("select qty from boutique_stock where variant_id=$1 and size='M'", [v])).rows[0].qty, 0);
  assert.equal((await one(B, "aal1", "select boutique_mon_compte()")).points, 260);
  await one(M, "aal2", "select boutique_commande_suivre($1,'annulee')", [id]);
  assert.equal((await c.query("select qty from boutique_stock where variant_id=$1 and size='M'", [v])).rows[0].qty, 2);
  assert.equal((await one(B, "aal1", "select boutique_mon_compte()")).points, 0);
  assert.match(await one(M, "aal2", "select boutique_commande_suivre($1,'payee')", [id]), /annulée/);
  assert.match(await one(M, "aal2", "select boutique_encaisser($1,'wave','T9',1)", [id]), /ne peut pas/);
});
test("drop : les pièces d'un chapitre fermé restent cachées, sauf avec assez de points", async () => {
  await as(M, "aal2", "update boutique_chapters set opens_at=now()+interval '10 hours' where id='mbougir'");
  const n = async (u) => (await one(u, "aal1", "select boutique_catalogue()")).products.filter((p) => p.chapterId === "mbougir").length;
  assert.equal(await n(null), 0); assert.equal(await n(B), 0);
  assert.equal((await one(null, "", "select boutique_catalogue()")).chapters.find((x) => x.id === "mbougir").opensAt !== null, true);
  assert.match(await one(null, "", CMD, [L(), cl(), 0, null, null, null]), /plus en vente/);
  assert.deepEqual(await as(null, "", "select v.id from boutique_variants v join boutique_products p on p.id=v.product_id where p.chapter_id='mbougir'"), []);
  assert.match(await one(M, "aal2", "select boutique_corriger_points((select id from boutique_customers where user_id=$1),150,'test')", [B]), /Réservé/);
  await one(A, "aal2", "select boutique_corriger_points((select id from boutique_customers where user_id=$1),150,'cadeau')", [B]);
  assert.equal(await n(B), 11);
  await as(M, "aal2", "update boutique_chapters set opens_at=null where id='mbougir'"); assert.equal(await n(null), 11);
});
test("photos : seules nos adresses passent, le stockage est fermé aux autres", async () => {
  assert.match(String(await as(M, "aal2", "update boutique_products set images='{https://mechant.com/x.webp}' where slug='mbougir-gue-am-produit-22'")), /images_valables/);
  assert.match(String(await as(M, "aal2", "update boutique_products set images='{photos/../../x.svg}' where slug='mbougir-gue-am-produit-22'")), /images_valables/);
  await as(M, "aal2", "insert into storage.objects(bucket_id,name) values ('boutique','a.webp')");
  assert.equal((await as(M, "aal2", "select name from storage.objects")).length, 1);
  assert.match(String(await as(B, "aal2", "insert into storage.objects(bucket_id,name) values ('boutique','b.webp')")), /row-level/);
  assert.match(String(await as(M, "aal1", "insert into storage.objects(bucket_id,name) values ('boutique','b.webp')")), /row-level/);
  assert.match(String(await as(M, "aal2", "insert into storage.objects(bucket_id,name) values ('autre','b.webp')")), /row-level/);
});
test("points : un seul jeu, une fois par jour ; mesures : rien d'autre que des mesures", async () => {
  assert.equal(await one(B, "aal1", "select boutique_jeu_gagne('sors-de-ta-case')"), 5);
  assert.equal(await one(B, "aal1", "select boutique_jeu_gagne('sors-de-ta-case')"), 0);
  assert.match(await one(B, "aal1", "select boutique_jeu_gagne('jeu-invente')"), /Jeu inconnu/);
  assert.match(String(await as(B, "aal1", "select boutique_mon_compte_maj($1::jsonb)", [JSON.stringify({ nom: "Awa", mesures: { poitrine: 90, nimporte: 50 } })])), /mesures_connues/);
  assert.equal(await one(B, "aal1", "select boutique_mon_compte_maj($1::jsonb)", [JSON.stringify({ nom: "Awa", mesures: { poitrine: 90 } })]), "");
});
test("photos : l'adresse du vrai stockage passe", async () => {
  assert.equal((await c.query("select boutique_photos_valables('{https://evzhtbwdkaunmvvqwtlg.supabase.co/storage/v1/object/public/boutique/pieces/x/ab-1.webp,photos/pieces/a.webp}') v")).rows[0].v, true);
  assert.equal((await c.query("select boutique_photos_valables('{https://evzhtbwdkaunmvvqwtlg.supabase.co/storage/v1/object/public/autre/x.webp}') v")).rows[0].v, false);
});
test("contenu : lisible par tous, modifiable par l'admin seul, et on revient en arrière", async () => {
  assert.equal(await as(M, "aal2", "insert into boutique_contenu(cle,valeur) values ('t.accueil.titre','\"x\"')").then(String).then((x) => /row-level/.test(x)), true);
  await as(A, "aal2", "insert into boutique_contenu(cle,valeur) values ('t.accueil.titre','\"Un\"')");
  await as(A, "aal2", "update boutique_contenu set valeur='\"Deux\"' where cle='t.accueil.titre'");
  assert.equal((await one(null, "", "select boutique_catalogue()")).contenu["t.accueil.titre"], "Deux");
  const v = await one(A, "aal2", "select boutique_versions_de('contenu','t.accueil.titre')");
  assert.equal(v[0].avant.valeur, "Un");
  assert.match(String(await one(M, "aal2", "select boutique_remettre($1)", [v[0].id])), /ne peut pas/);
  assert.match(String(await one(B, "aal2", "select boutique_versions_de('contenu','t.accueil.titre')")), /Réservé/);
  assert.equal(await one(A, "aal2", "select boutique_remettre($1)", [v[0].id]), "");
  assert.equal((await one(null, "", "select boutique_catalogue()")).contenu["t.accueil.titre"], "Un");
  await as(A, "aal2", "delete from boutique_contenu");
  const s = await one(A, "aal2", "select boutique_versions_de('contenu','t.accueil.titre')");
  assert.equal(await one(A, "aal2", "select boutique_remettre($1)", [s[0].id]), "", "une ligne supprimée se remet aussi");
});
test("pages : brouillon caché, pages légales protégées, la CM écrit le journal", async () => {
  const slugs = (await one(null, "", "select boutique_catalogue()")).pages.map((p) => p.slug);
  assert.ok(slugs.includes("cgv") && !slugs.includes("cookies"));
  assert.match(String(await as(A, "aal2", "update boutique_pages set visible=false where slug='cgv'")), /ERR/);
  assert.deepEqual(await as(A, "aal2", "delete from boutique_pages where slug='faq' returning slug"), []);
  assert.deepEqual(await as(M, "aal2", "update boutique_pages set titre='x y' where slug='faq' returning slug"), []);
  assert.equal((await as(M, "aal2", "insert into boutique_pages(slug,genre,titre,visible) values ('atelier','journal','À l''atelier',true) returning slug")).length, 1);
  assert.match(String(await as(M, "aal2", "insert into boutique_pages(slug,titre) values ('autre','Autre')")), /row-level/);
});
test("pièce et chapitre : la version d'avant revient, le prix et le slug ne bougent pas", async () => {
  const id = await one(A, "aal2", "select id from boutique_products where slug='mbougir-fod-produit-04'");
  await as(M, "aal2", "update boutique_products set name='Raté', images='{}' where id=$1", [id]);
  const v = await one(M, "aal2", "select boutique_versions_de('products',$1)", [id]);
  assert.equal(await one(M, "aal2", "select boutique_remettre($1)", [v[0].id]), "");
  assert.equal((await as(A, "aal2", "select name, cardinality(images) n from boutique_products where id=$1", [id]))[0].n, 2);
  assert.match(String(await as(A, "aal2", "delete from boutique_chapters where id='tambali'")), /foreign key/);
});
test("archétype : ajout par l'admin, modèle 3D vérifié", async () => {
  assert.match(String(await as(M, "aal2", "insert into boutique_archetypes(slug,name) values ('x-y','X')")), /row-level/);
  assert.equal((await as(A, "aal2", "insert into boutique_archetypes(slug,name) values ('diambam','Diambam') returning slug")).length, 1);
  assert.match(String(await as(A, "aal2", "update boutique_archetypes set model_path='https://ailleurs.com/x.glb' where slug='diambam'")), /modele_valable/);
  assert.equal((await as(A, "aal2", "delete from boutique_archetypes where slug='diambam' returning slug")).length, 1);
});
test("tissus : choix obligatoire, métrage compté, pris au paiement et rendu à l'annulation", async () => {
  const S = "mbougir-jant-produit-11"; const p = await one(A, "aal2", "select id from boutique_products where slug=$1", [S]);
  const f = {}; for (const [n, m] of [["Velours", null], ["Bogolan", 5], ["Wax", 1]]) f[n] = await one(A, "aal2", "insert into boutique_fabrics(name,meters_in_stock) values ($1,$2) returning id", [n, m]);
  await as(A, "aal2", "insert into boutique_product_fabrics(product_id,fabric_id,is_shoot_fabric,meters_per_size) values ($1,$2,true,'{}'),($1,$3,false,'{\"M\":2,\"L\":2.5}'),($1,$4,false,'{\"M\":2,\"L\":2.5}')", [p, f.Velours, f.Bogolan, f.Wax]);
  const D = (o) => one(null, "", "select boutique_devis($1::jsonb)", [L({ slug: S, ...o })]);
  assert.match(await D({}), /Choisis un tissu/);
  assert.match(await D({ tissu: f.Wax }), /plus assez de Wax/);
  assert.match(await D({ tissu: f.Bogolan, qty: 3 }), /plus assez de Bogolan/);
  assert.equal((await D({ tissu: f.Velours })).lines[0].tissu, "Velours");
  const pub = (await one(null, "", "select boutique_catalogue()")).products.find((x) => x.slug === S).tissus;
  assert.deepEqual(pub.map((x) => [x.nom, x.tailles.includes("M")]), [["Velours", true], ["Bogolan", true], ["Wax", false]]);
  const n = (await one(null, "", CMD, [L({ slug: S, tissu: f.Bogolan, qty: 2 }), cl({ telephone: "77 999 99 99" }), 0, "retrait", null, null])).number;
  const o = await one(A, "aal2", "select id from boutique_orders where number=$1", [n]); const m = () => one(A, "aal2", "select meters_in_stock::float from boutique_fabrics where id=$1", [f.Bogolan]);
  await one(A, "aal2", "select boutique_commande_suivre($1,'payee')", [o]); assert.equal(await m(), 1);
  await one(A, "aal2", "select boutique_commande_suivre($1,'annulee')", [o]); assert.equal(await m(), 5);
  await as(A, "aal2", "delete from boutique_product_fabrics");
});
test("précommande : les pièces se vendent avant l'ouverture", async () => {
  await as(A, "aal2", "update boutique_chapters set opens_at=now()+interval '9 days' where id='racine'");
  assert.match(await one(null, "", "select boutique_devis($1::jsonb)", [L({ slug: "racine-racine-produit-04" })]), /plus en vente/);
  await as(A, "aal2", "update boutique_chapters set precommande=true where id='racine'");
  assert.ok((await one(null, "", "select boutique_devis($1::jsonb)", [L({ slug: "racine-racine-produit-04" })])).totalXof > 0);
  await as(A, "aal2", "update boutique_chapters set precommande=false, opens_at=null where id='racine'");
});
test("soutien fermé par défaut, sauvegarde réservée à l'admin", async () => {
  assert.equal((await one(null, "", "select boutique_catalogue()")).soutien, null);
  assert.match(await one(M, "aal2", "select boutique_sauvegarde()"), /Réservé/);
  const s = await one(A, "aal2", "select boutique_sauvegarde()");
  assert.equal(s.boutique_products.length, 63); assert.equal(s.boutique_freins, undefined);
});
test("envies, liens, données, cartes, freins", async () => {
  assert.match(await one(null, "", "select boutique_je_la_veux('mbougir-gue-am-produit-23','L')"), /numéro/);
  assert.equal(await one(null, "", "select boutique_je_la_veux('mbougir-gue-am-produit-23','L','77 000 00 00')"), 1);
  assert.equal(await one(null, "", "select boutique_je_la_veux('mbougir-gue-am-produit-23','L','77 000 00 00')"), 1);
  assert.match(String(await as(M, "aal2", "insert into boutique_liens(code,nom,destination) values ('hack','x','//mechant.com')")), /check/);
  await as(M, "aal2", "insert into boutique_liens(code,nom,destination) values ('insta1','Story','/boutique')");
  assert.equal(await one(null, "", "select boutique_lien('INSTA1')"), "/boutique");
  assert.match(await one(B, "aal1", "select boutique_demander_carte(5000,'awa')"), /pas encore/);
  await as(A, "aal2", "update boutique_reglages set valeur=1 where cle='cartes_ouvertes'");
  assert.match(await one(B, "aal1", "select boutique_demander_carte(5000,'awa')"), /^C/);
  assert.equal((await one(B, "aal1", "select boutique_mes_donnees()")).commandes.length, 1);
  await one(B, "aal1", "select boutique_effacer_mes_donnees()");
  assert.equal((await c.query("select count(*)::int n from boutique_customers where full_name='Client effacé' and phone is null")).rows[0].n, 1);
  let r; for (let i = 0; i < 8; i++) r = await one(null, "", CMD, [L(), cl({ telephone: "779998877" }), 0, null, null, null]);
  assert.match(r, /Trop de demandes/);
});
test("équipe : la compta ne voit pas les mesures ni les clients, seul l'admin invite", async () => {
  assert.equal(await one(A, "aal2", "select boutique_inviter('Awa@x.sn','compta','Awa')"), "nomme");
  assert.match(await one(B, "aal2", "select boutique_clients('')"), /Réservé/);
  assert.equal((await one(B, "aal2", "select boutique_commandes()")).commandes.length > 0, true);
  assert.match(await one(B, "aal2", "select boutique_commande_suivre(gen_random_uuid(),'payee')"), /Réservé/);
  assert.deepEqual((await one(B, "aal2", "select boutique_atelier()")).promos, []);
  assert.match(await one(M, "aal2", "select boutique_inviter('z@x.sn','admin','Z')"), /Réservé/);
  assert.equal(await one(A, "aal2", "select boutique_inviter('z@x.sn','cm','Zeyna')"), "invite");
  assert.match(await one(A, "aal2", "select boutique_retirer($1)", [A]), /propre accès/);
  await one(A, "aal2", "select boutique_retirer($1)", [B]); assert.equal((await one(B, "aal2", "select boutique_mon_role()")).role, null);
  const j = (await one(A, "aal2", "select boutique_atelier()")).journal; assert.ok(j.some((x) => x.action === "chapters:update") && j.some((x) => x.action === "paiement"));
  const t = await one(A, "aal2", "select boutique_tableau()"); assert.equal(t.jours.length, 30); assert.equal(t.envies[0].qte, 1);
  assert.equal((await one(A, "aal2", "select boutique_clients('')")).length > 0, true);
});
test.after(() => c.end());
