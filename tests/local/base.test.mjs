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
const S23 = "mbougir-gue-am-produit-23";
const VENDRE = "select boutique_vendre(p_cle=>$1,p_lines=>$2::jsonb,p_client=>$3::jsonb,p_moyen=>$4,p_recu=>$5,p_remise=>$6,p_emportee=>$7)";
const cle = () => crypto.randomUUID();
const ordre = async (n) => (await c.query("select * from boutique_orders where number=$1", [n])).rows[0];
const stock = async () => (await c.query("select s.qty from boutique_stock s join boutique_variants v on v.id=s.variant_id join boutique_products p on p.id=v.product_id where p.slug=$1 and s.size='M'", [S23])).rows[0].qty;
test("comptoir : une vente envoyée deux fois compte une fois, le stock baisse, sans client aussi", async () => {
  const k = cle(), l = L({ slug: S23 }), avant = await stock();
  assert.match(await one(null, "", VENDRE, [k, l, "{}", "especes", 130000, 0, true]), /permission denied/);
  assert.match(await one(B, "aal2", VENDRE, [k, l, "{}", "especes", 130000, 0, true]), /Réservé/);
  assert.match(await one(M, "aal2", VENDRE, [k, l, "{}", "especes", 100000, 0, true]), /Il manque 30000/);
  assert.match(await one(M, "aal2", VENDRE, [k, l, "{}", "especes", 130000, 10000, true]), /dépasse le total/);
  assert.match(await one(M, "aal2", VENDRE, [k, L({ slug: S23, surMesure: true }), "{}", "especes", 130000, 0, true]), /ne part pas/);
  const v = await one(M, "aal2", VENDRE, [k, l, "{}", "especes", 120000, 10000, true]); assert.equal(v.totalXof, 120000);
  assert.deepEqual(await one(M, "aal2", VENDRE, [k, l, "{}", "especes", 120000, 10000, true]), v);
  const o = await ordre(v.number); assert.deepEqual([o.status, o.canal, o.customer_id, o.terms_accepted_at], ["livree", "comptoir", null, null]); assert.equal(await stock(), avant - 1);
  await one(M, "aal2", "select boutique_commande_suivre($1,'remboursee')", [o.id]); assert.equal(await stock(), avant);
  assert.equal((await one(M, "aal2", "select boutique_commandes()")).commandes.find((x) => x.number === v.number).client, null);
});
test("comptoir : acompte, étapes de l'atelier, pas de remise avant d'être payé, points au compte retrouvé par le numéro", async () => {
  await one(B, "aal1", "select boutique_mon_compte_maj($1::jsonb)", [JSON.stringify({ nom: "Awa", telephone: "77 555 44 33" })]);
  const v = await one(M, "aal2", VENDRE, [cle(), L({ slug: S23, surMesure: true }), JSON.stringify({ telephone: "+221775554433" }), "wave", 50000, 0, false]);
  let o = await ordre(v.number); assert.deepEqual([o.status, o.etape], ["en_preparation", "coupe"]);
  const moi = await one(B, "aal1", "select boutique_mon_compte()"); assert.equal(moi.commandes[0].suivi, o.suivi_code); assert.equal(moi.points, 130);
  assert.match(await one(M, "aal2", "select boutique_commande_suivre($1,'livree')", [o.id]), /Il reste 80000/);
  assert.match(await one(M, "aal2", "select boutique_encaisser($1,'especes','Awa',90000)", [o.id]), /plus que/);
  await one(M, "aal2", "select boutique_encaisser($1,'especes','Awa',40000)", [o.id]); assert.equal(await one(M, "aal2", "select boutique_encaisser($1,'especes','Awa',40000)", [o.id]), "", "la même personne reçoit deux fois des espèces");
  for (const e of ["couture", "prete"]) assert.equal(await one(M, "aal2", "select boutique_commande_etape($1,$2)", [o.id, e]), "");
  assert.deepEqual(Object.keys((await ordre(v.number)).dates).sort(), ["coupe", "couture", "en_preparation", "prete"]);
  await one(M, "aal2", "select boutique_commande_etape($1,'coupe')", [o.id]); assert.deepEqual(Object.keys((await ordre(v.number)).dates).sort(), ["coupe", "en_preparation"]);
  assert.match(await one(B, "aal1", "select boutique_commande_etape($1,'prete')", [o.id]), /Réservé/);
  assert.equal(await one(M, "aal2", "select boutique_commande_suivre($1,'livree')", [o.id]), "");
  const s = await one(null, "", "select boutique_suivi($1)", [o.suivi_code]); assert.equal(s.recu, 130000); assert.ok(!/5554433|Awa/.test(JSON.stringify(s)), "ni nom ni numéro dans le suivi");
  assert.equal(await one(null, "", "select boutique_suivi('x')"), null);
});
test("retouche : fermée sans règle, une seule à la fois, refus expliqué, délai respecté", async () => {
  const code = (await one(B, "aal1", "select boutique_mon_compte()")).commandes[0].suivi; const D = (g = "retouche", m = "La manche est trop longue") => one(null, "", "select boutique_retour_demander($1,$2,$3)", [code, g, m]);
  assert.match(await D(), /plus possible/);
  await as(A, "aal2", "update boutique_reglages set valeur=7 where cle='retours_jours'");
  assert.match(await D("vol"), /Choisis/); assert.match(await D("retouche", "x"), /Explique/); assert.equal(await D(), ""); assert.match(await D(), /déjà en cours/);
  assert.match(await one(B, "aal1", "select boutique_effacer_mes_donnees()"), /retouche/);
  const id = (await as(M, "aal2", "select id from boutique_retours"))[0].id; assert.deepEqual(await as(B, "aal2", "select id from boutique_retours"), []);
  assert.match(await one(M, "aal2", "select boutique_retour_repondre($1,'refusee','')", [id]), /pourquoi/); await one(M, "aal2", "select boutique_retour_repondre($1,'terminee','')", [id]);
  await c.query("update boutique_orders set dates = dates || jsonb_build_object('livree', now() - interval '8 days') where suivi_code=$1", [code]); assert.match(await D(), /plus possible/);
});
test("rendez vous : fermés sans horaires, une heure prise disparaît, annulée elle revient", async () => {
  const libres = () => one(null, "", "select boutique_rdv_libres()"); const P = (j, h, tel = "771230001") => one(null, "", "select boutique_rdv_prendre('essayer',$1,$2,'Awa',$3)", [j, h, tel]);
  assert.equal((await libres()).ouvert, false);
  assert.match(String(await as(B, "aal2", "insert into boutique_horaires values (1,'10:00','12:00')")), /row-level/); assert.match(String(await as(null, "", "select * from boutique_rdv")), /permission/);
  for (let j = 0; j < 7; j++) await as(M, "aal2", `insert into boutique_horaires values (${j},'10:00','12:15')`);
  await as(A, "aal2", "update boutique_reglages set valeur=1 where cle='rdv_ouverts'");
  const j = (await libres()).jours[1]; assert.deepEqual(j.heures, ["10:00", "10:30", "11:00", "11:30"]);
  const code = await P(j.jour, "10:30"); assert.match(code, /^[0-9a-f]{32}$/); assert.match(await P(j.jour, "10:30", "771230002"), /vient d'être prise/); assert.match(await P(j.jour, "03:00", "771230002"), /prise/); assert.match(await P("2020-01-01", "10:00", "771230002"), /prise/);
  assert.deepEqual((await libres()).jours[1].heures, ["10:00", "11:00", "11:30"]);
  await c.query("update boutique_reglages set valeur=60 where cle='rdv_minutes'"); assert.deepEqual((await libres()).jours[1].heures, ["11:00"], "une durée changée ne chevauche pas un rendez vous pris"); await c.query("update boutique_reglages set valeur=30 where cle='rdv_minutes'");
  assert.equal((await one(null, "", "select boutique_rdv_lire($1)", [code])).motif, "essayer"); assert.equal(await one(null, "", "select boutique_rdv_annuler($1)", [code]), ""); assert.match(await one(null, "", "select boutique_rdv_annuler($1)", [code]), /ne peut plus/);
  assert.equal((await libres()).jours[1].heures.length, 4);
  await as(M, "aal2", "insert into boutique_fermetures values ($1)", [j.jour]); assert.ok(!(await libres()).jours.some((x) => x.jour === j.jour));
  assert.match(await one(B, "aal2", "select boutique_agenda()"), /Réservé/); assert.equal((await one(M, "aal2", "select boutique_agenda()")).horaires.length, 7);
  await Promise.resolve(); const r = []; for (let i = 0; i < 5; i++) r.push(await P((await libres()).jours[2].jour, ["10:00", "10:30", "11:00", "11:30", "10:00"][i], "771230009")); assert.match(r[4], /Trop de demandes/);
});
test("mesures prises à la boutique, puis réunies avec le compte", async () => {
  const id = await one(M, "aal2", "select boutique_client_ajouter('Moussa','76 111 22 33')"); assert.equal(await one(M, "aal2", "select boutique_client_ajouter('','+221 761112233')"), id);
  assert.match(await one(M, "aal2", "select boutique_mesures_noter($1,'{\"poignet\":3}')", [id]), /pas valable/); assert.match(await one(M, "aal2", "select boutique_mesures_noter($1,'{\"x\":30}')", [id]), /pas valable/);
  assert.equal(await one(M, "aal2", "select boutique_mesures_noter($1,'{\"poignet\":16,\"carrure_dos\":38,\"cheville\":24}')", [id]), "");
  const compte = await one(B, "aal1", "select boutique_mon_client()"); assert.match(await one(M, "aal2", "select boutique_reunir($1,$2)", [compte, id]), /ne peuvent pas/);
  await one(B, "aal1", "select boutique_mon_compte_maj($1::jsonb)", [JSON.stringify({ nom: "Awa", telephone: "761112233" })]);
  assert.match(await one(M, "aal2", "select boutique_reunir($1,$2)", [id, compte]), /ne peuvent pas/, "on ne supprime jamais un compte");
  assert.equal(await one(M, "aal2", "select boutique_reunir($1,$2)", [compte, id]), ""); assert.equal((await one(B, "aal1", "select boutique_mon_compte()")).mesures.poignet, 16);
  const t = await one(A, "aal2", "select boutique_tableau()"); assert.equal(t.comptoirMois, 130000); assert.equal(t.rdvJour >= 0, true);
});
test("prix par pays : la base calcule, seul l'admin règle, le site affiche la même chose", async () => {
  const { prixDuPays } = await import("../../src/lib/prix.ts");
  const D = (pays) => one(null, "", "select boutique_devis($1::jsonb,null,null,0,$2)", [L({ qty: 2 }), pays]);
  assert.equal((await D(null)).totalXof, 320000); assert.equal((await D("SN")).devise, "XOF");
  const fr = await D("FR"); assert.equal(fr.devise, "EUR"); assert.equal(fr.lines[0].unitPriceXof, Math.round(314 * 655.957)); assert.equal(fr.totalXof, 2 * fr.lines[0].unitPriceXof);
  for (const [qui, aal] of [[null, ""], [B, "aal2"], [M, "aal2"], [A, "aal1"]]) assert.match(String(await as(qui, aal, "insert into boutique_prix_pays(nom,pays) values ('Mali','{ML}')")), /ERR/);
  for (const x of ["('Sénégal','{SN}','XOF',1)", "('Faux','{fr}','EUR',655.957)", "('Euro','{BE}','EUR',600)", "('Deux','{}','EUR',655.957)"]) assert.match(String(await as(A, "aal2", `insert into boutique_prix_pays(nom,pays,devise,taux) values ${x}`)), /ERR/, x);
  await as(A, "aal2", "insert into boutique_prix_pays(nom,pays,devise,taux,mode,valeur,arrondi) values ('Mali','{ML,CI}','XOF',1,'montant',5000,500),('USA','{US}','USD',600,'pourcent',25,5)");
  assert.equal((await D("ML")).lines[0].unitPriceXof, 165000); assert.equal((await D("CI")).devise, "XOF"); assert.equal((await D("US")).lines[0].unitPriceXof, 335 * 600);
  assert.equal((await one(null, "", "select boutique_catalogue()")).prixPays.at(-1).pays.length, 0);
  const regles = (await c.query("select * from boutique_prix_pays")).rows.map((r) => ({ ...r, taux: +r.taux, valeur: +r.valeur, arrondi: +r.arrondi })); let n = 0;
  for (const r of regles) for (const { p, xof } of (await c.query("select boutique_prix_pour(x, r) p, x xof from boutique_prix_pays r, generate_series(500, 400000, 1500) x where r.id=$1", [r.id])).rows) { assert.equal(prixDuPays(xof, r), p, `${r.nom} ${xof}`); n++; }
  assert.ok(n > 700);
  const o = await one(null, "", "select boutique_passer_commande($1::jsonb,$2::jsonb,true,0,'international',null,null,'FR')", [L(), cl({ telephone: "+33 6 11 22 33 44" })]); assert.equal(o.totalXof, fr.lines[0].unitPriceXof);
  assert.match(await one(null, "", "select boutique_passer_commande($1::jsonb,$2::jsonb,true,0,'international',null,null,'SN')", [L(), cl()]), /pays de livraison/);
  assert.equal((await one(null, "", "select boutique_suivi($1)", [o.suivi])).devise, "EUR"); assert.equal((await one(A, "aal2", "select boutique_commandes()")).commandes.find((x) => x.number === o.number).pays, "FR");
  await as(A, "aal2", "update boutique_prix_pays set actif=false"); assert.equal((await D("FR")).totalXof, 320000);
});
test("photos : accord, ouverture, limites, et des estimations qui ne remplacent pas le mètre", async () => {
  const D = (uid, genre = "essayage", accord = true, slug = "mbougir-gue-am-produit-22") => one(uid, "aal1", "select boutique_photo_demander($1,$2,$3)", [genre, accord, slug]);
  const regler = (cle, v) => c.query("update boutique_reglages set valeur=$2 where cle=$1", [cle, v]);
  assert.match(String(await D(null)), /permission denied/); assert.match(await D(B), /pas encore ouvert/); assert.equal(await D(A), "", "l'équipe essaie avant l'ouverture");
  await regler("essayage_ouvert", 1); await regler("essayage_par_jour", 2);
  assert.match(await D(B, "essayage", false), /accord/); assert.match(await D(B, "autre"), /inconnue/); assert.match(await D(B, "essayage", true, "inconnue"), /ne s'essaie pas/);
  assert.equal(await D(B), ""); assert.equal(await D(B), ""); assert.match(await D(B), /demain/);
  await regler("essayage_par_jour", 9); await regler("essayage_par_mois", 3); assert.match(await D(B), /ce mois/); assert.match(await D(A), /ce mois/);
  await c.query("update boutique_products set essai=false where slug='mbougir-gue-am-produit-22'"); assert.match(await D(B), /ne s'essaie pas/);
  for (const [u, a] of [[null, ""], [B, "aal2"], [A, "aal2"]]) assert.match(String(await as(u, a, "select * from boutique_essais")), /permission denied/);
  assert.equal((await one(A, "aal2", "select boutique_photo_etat()")).essayage, 3); assert.match(await one(B, "aal2", "select boutique_photo_etat()"), /Réservé/);
  await regler("mesures_photo_ouvert", 1); await regler("mesures_photo_par_mois", 50); assert.match(await D(B, "mesures"), /acompte reçu/);
  await c.query("update boutique_products set sur_mesure=true where slug='mbougir-gue-am-produit-22'"); await regler("acompte_pourcent", 50); await c.query("delete from boutique_freins");
  const cmd = await one(B, "aal1", CMD, [JSON.stringify([{ slug: "mbougir-gue-am-produit-22", variant: "Pièce", size: "À tes mesures", surMesure: true, qty: 1 }]), cl({ telephone: "761112233" }), 0, "retrait", null, null]); assert.ok(cmd.number, cmd);
  assert.match(await D(B, "mesures"), /acompte reçu/, "commandée mais pas payée");
  const payer = (n, ref) => c.query("insert into boutique_payments(order_id,provider,provider_ref,amount_xof,status) select id,'wave',$2,$3,'recu' from boutique_orders where number=$1", [cmd.number, ref, n]);
  await payer(1000, "ac1"); assert.match(await D(B, "mesures"), /acompte reçu/, "moins que l'acompte"); await payer(cmd.totalXof / 2, "ac2"); assert.equal((await one(B, "aal1", "select boutique_mon_compte()")).mesuresAttendues, true); assert.equal(await D(B, "mesures"), "");
  // La cliente a poignet 16, carrure 38 et cheville 24, pris au mètre à la boutique
  assert.equal(await one(B, "aal1", "select boutique_mesures_photo($1)", ['{"poignet":18,"poitrine":95.5,"hauteur":170}']), ""); assert.match(await one(B, "aal1", "select boutique_mesures_photo($1)", ['{"poitrine":900}']), /Reprends/);
  let m = await one(B, "aal1", "select boutique_mon_compte()"); assert.equal(m.mesures.poignet, 16); assert.equal(m.mesures.poitrine, 95.5); assert.deepEqual(m.mesuresEstimees, ["poitrine"]);
  const id = (await one(M, "aal2", "select boutique_clients('Awa')")).find((x) => x.mesures?.estimees?.length).id;
  await one(M, "aal2", "select boutique_mesures_noter($1,$2)", [id, JSON.stringify({ ...m.mesures, cou: 38 })]); assert.deepEqual((await one(B, "aal1", "select boutique_mon_compte()")).mesuresEstimees, ["poitrine"], "enregistrer sans vérifier garde la marque");
  await one(M, "aal2", "select boutique_mesures_noter($1,$2,true)", [id, JSON.stringify({ ...m.mesures, cou: 38 })]); assert.deepEqual((await one(B, "aal1", "select boutique_mon_compte()")).mesuresEstimees, []);
  await one(B, "aal1", "select boutique_mesures_photo($1)", ['{"poitrine":99,"taille":80}']); m = await one(B, "aal1", "select boutique_mon_compte()"); assert.equal(m.mesures.poitrine, 95.5); assert.deepEqual(m.mesuresEstimees, ["taille"]);
  assert.equal((await one(B, "aal1", "select boutique_mes_donnees()")).photos.length, 3);
  assert.match((await c.query("select corps from boutique_pages where slug='confidentialite'")).rows[0].corps, /## Les photos/);
});
test.after(() => c.end());
