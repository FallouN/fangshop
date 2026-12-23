-- Boutique FANG : tout ce qui restait figé dans le code devient modifiable depuis l'espace équipe.
-- Textes, menu, couleurs, vidéo et sons, pages, nouveaux archétypes et leurs modèles 3D, tissus, vraies mesures, calendrier, soutien.

-- 1. Contenu du site ------------------------------------------------------------------------------------------------------------
-- Une ligne n'existe que si l'équipe a changé quelque chose. Sans ligne, le site garde le texte livré avec le code.
create table public.boutique_contenu (
  cle text primary key check (cle ~ '^[a-z0-9._-]{2,60}$'),
  valeur jsonb not null check (length(valeur::text) <= 60000),
  maj_le timestamptz not null default now()
);
create table public.boutique_pages (
  slug text primary key check (slug ~ '^[a-z0-9-]{2,60}$'),
  genre text not null default 'page' check (genre in ('page', 'journal')),
  titre text not null check (length(titre) between 2 and 120),
  intro text not null default '' check (length(intro) <= 400),
  corps text not null default '' check (length(corps) <= 30000),
  image text check (public.boutique_photo_valable(image)),
  visible boolean not null default false,
  publie_le timestamptz not null default now(),
  maj_le timestamptz not null default now(),
  constraint boutique_pages_legales check (visible or slug not in ('cgv', 'confidentialite'))
);
insert into public.boutique_pages (slug, titre, intro, corps, visible) values
('cgv', 'Conditions générales de vente', 'Ces conditions s''appliquent à toute commande passée sur la boutique FANG.', '## Qui vend
La boutique est tenue par FANG, maison de luxe créatif fondée par Fallou Ngom, à Dakar, Sénégal.

## Les pièces
Chaque pièce est faite à la main à Dakar, dans des tissus locaux ou chinés sur les marchés. Deux pièces d''un même modèle peuvent avoir de légères différences de tissu ou de motif : c''est le propre du travail à la main.

## La commande
Tu choisis tes pièces, tes tailles et ta livraison, puis tu envoies la commande sur WhatsApp depuis le panier. L''atelier te confirme alors le prix total, la livraison et le délai. La commande est ferme quand le paiement est reçu.

## Les prix
Les prix sont en francs CFA (FCFA). Le prix affiché est celui que le site calcule au moment de la commande. Les frais de livraison sont annoncés avant le paiement.

## Le paiement
Wave, Orange Money, virement, ou espèces à Dakar. FANG ne garde jamais de numéro de carte.

## La confection et la livraison
Le délai de confection est de 2 à 6 semaines selon la pièce. La livraison se fait à Dakar, dans les régions et à l''international, au prix annoncé avant le paiement.

## Retours et échanges
Voir la page Retours et échanges.

## Le sur mesure
Une pièce faite à tes mesures demande un acompte. Elle ne peut pas être reprise, sauf défaut de confection.

## Le droit applicable
Ces conditions suivent le droit sénégalais, notamment la loi 2008-08 sur les transactions électroniques.', true),
('confidentialite', 'Politique de confidentialité', 'Ce que FANG garde sur toi, pourquoi, et comment le voir ou l''effacer.', '## Ce que nous gardons
Ton nom, ton téléphone, ta ville et le contenu de ta commande. Si tu crées un compte : ton mail, ton archétype et, si tu le souhaites, tes mesures.

## Pourquoi
Pour préparer et livrer ta commande, et te conseiller la bonne taille. Les messages sur les nouveautés ne partent qu''avec ton accord, que tu peux retirer à tout moment.

## Avec qui
Seulement avec ceux qui livrent ta commande et ceux qui encaissent le paiement. Rien n''est vendu ni partagé à d''autres.

## Combien de temps
Trois ans après ta dernière commande, puis tout est effacé.

## Tes droits
Dans ton compte, tu peux corriger tes données, les télécharger et les effacer toi même. Tu peux aussi le demander à FANG sur WhatsApp. Ces droits viennent de la loi 2008-12 sur la protection des données personnelles, contrôlée par la CDP (Commission de protection des données personnelles).

## Les cookies
Le site garde ton panier et tes mesures sur ton téléphone, et un cookie de connexion si tu as un compte. Aucun cookie de publicité. Si tu cherches une pièce avec une capture d''écran, l''image reste sur ton téléphone.', true),
('retours', 'Retours et échanges', 'Ce qui se passe si une pièce ne te va pas.', '## Le délai
Tu as 14 jours après réception pour nous dire qu''une pièce ne te convient pas.

## Les conditions
La pièce revient non portée, avec son étiquette, dans son emballage.

## Le sur mesure
Une pièce faite à tes mesures ne peut pas être reprise, sauf défaut de confection.

## Comment faire
Écris à FANG sur WhatsApp. Nous te disons comment renvoyer la pièce. Une fois reçue et vérifiée, nous te remboursons sous 14 jours, par le moyen que tu as utilisé pour payer.

## Les frais de retour
Ils sont à ta charge, sauf si la pièce a un défaut ou si nous nous sommes trompés.

## Changer de taille
Possible une fois par commande, selon le stock ou le temps de refaire la pièce.', true),
('guide-tailles', 'Guide des tailles', 'Des mesures pour t''aider à choisir. Toutes les morphologies sont les bienvenues.', '## Prendre ses mesures
Passe le mètre autour de toi, bien à plat, sans serrer. La poitrine se prend sous les bras, la taille au creux, les hanches à l''endroit le plus large. Tout est en centimètres.

## Sur chaque pièce
Sous les tailles, touche « Je ne connais pas ma taille » et entre une mesure ou deux. Le site te dit laquelle prendre, et où la pièce sera ample.

## Entre deux tailles, ou au delà du XL
Choisis « À mes mesures ». L''atelier coupe la pièce pour toi.', true),
('faq', 'Questions fréquentes', 'La commande, la confection et la livraison.', '## Combien de temps prend la confection ?
De 2 à 6 semaines selon la pièce. Chaque pièce est faite à la main à Dakar.

## Comment je paie ?
Wave, Orange Money, virement, ou espèces à Dakar. L''atelier te confirme tout sur WhatsApp avant que tu paies.

## Vous livrez à l''étranger ?
Oui. Le prix de la livraison t''est annoncé avant le paiement.

## Je peux commander une pièce à mes mesures ?
Oui. Sur la fiche de la pièce, choisis « À mes mesures ». Si tes mesures sont dans ton compte, l''atelier les a déjà.

## Où est l''atelier ?
À Dakar, avec une boutique à Ouakam.', true),
('conditions-utilisation', 'Conditions d''utilisation', 'Les règles du compte, des points et du jeu.', '## Le compte
Ton compte est personnel. Il sert aussi pour l''application Ohaso et les autres sites de FANG. Tu peux le fermer quand tu veux.

## Les points
Tu gagnes des points en achetant, en jouant et en parrainant. Ils n''ont pas de valeur en argent et ne se revendent pas. Un achat annulé reprend ses points.

## Le jeu
Le jeu est gratuit et ne fait gagner que des points. Il n''y a ni mise, ni tirage au sort.

## Ce qui n''est pas permis
Créer plusieurs comptes pour multiplier les points, utiliser le compte de quelqu''un d''autre, ou essayer de contourner la sécurité du site. Dans ces cas, FANG peut retirer les points ou fermer le compte.

## Les images et les textes
Les photos, les modèles 3D, les textes et l''alphabet Ohaso appartiennent à FANG. Tu peux partager une page ou une photo en citant FANG. Pour tout autre usage, écris nous.', false),
('cookies', 'Cookies', 'Ce que le site garde sur ton téléphone.', '## Le nécessaire
Un cookie garde ta connexion si tu as un compte. Ton panier et tes mesures restent dans la mémoire de ton téléphone.

## Pas de publicité
Le site n''a aucun cookie de publicité. Si ça change un jour, il te demandera ton accord avant.

## Tout effacer
Vide les données du site dans les réglages de ton navigateur. Ton panier et ta connexion disparaissent, ton compte reste.', false),
('conditions-cartes', 'Conditions des cartes FANG', 'Ce que ta carte te donne.', '## Ce que c''est
Une carte FANG est une façon de soutenir la maison et d''entrer dans la communauté Am Hoti. Elle marche sur tous les sites de FANG avec le même compte.

## Le montant
De 2 000 à 100 000 FCFA. Les avantages dépendent du montant et sont écrits sur la page de la carte au moment où tu la prends.

## L''activation
Ta carte devient active quand l''atelier a reçu ton paiement.', false);

-- 2. Retour en arrière : l'ancienne version de chaque texte, les 30 dernières ----------------------------------------------------------
create table public.boutique_versions (
  id bigint generated always as identity primary key,
  objet text not null, cle text not null, avant jsonb not null,
  qui uuid, at timestamptz not null default now()
);
create index on public.boutique_versions (objet, cle, id desc);
create or replace function public.boutique_garder_version()
returns trigger language plpgsql security definer set search_path = public as $$
declare v_old jsonb := to_jsonb(old) - '{maj_le,updated_at}'::text[]; v_cle text := coalesce(v_old ->> 'cle', v_old ->> 'id', v_old ->> 'slug');
begin
  if tg_op = 'UPDATE' and v_old = to_jsonb(new) - '{maj_le,updated_at}'::text[] then return new; end if;
  insert into public.boutique_versions (objet, cle, avant, qui) values (replace(tg_table_name, 'boutique_', ''), v_cle, v_old, auth.uid());
  delete from public.boutique_versions v where v.objet = replace(tg_table_name, 'boutique_', '') and v.cle = v_cle
    and v.id not in (select x.id from public.boutique_versions x where x.objet = v.objet and x.cle = v_cle order by x.id desc limit 30);
  return coalesce(new, old);
end;
$$;
create or replace function public.boutique_peut_ecrire(p_objet text, p_ligne jsonb)
returns boolean language sql stable security definer set search_path = public as $$
  select public.boutique_has_role('{admin}') or (public.boutique_has_role('{cm}')
    and (p_objet in ('products', 'chapters', 'archetypes') or (p_objet = 'pages' and p_ligne ->> 'genre' = 'journal')));
$$;
create or replace function public.boutique_versions_de(p_objet text, p_cle text)
returns jsonb language plpgsql stable security definer set search_path = public as $$
begin
  if not public.boutique_has_role('{admin,cm}') then raise exception 'Réservé à l''équipe.' using errcode = 'P0001'; end if;
  return coalesce((select jsonb_agg(jsonb_build_object('id', v.id, 'at', v.at, 'qui', s.display_name, 'avant', v.avant) order by v.id desc)
    from public.boutique_versions v left join public.boutique_staff s on s.user_id = v.qui where v.objet = p_objet and v.cle = p_cle), '[]'::jsonb);
end;
$$;
create or replace function public.boutique_remettre(p_id bigint)
returns void language plpgsql security definer set search_path = public as $$
declare v public.boutique_versions%rowtype; v_pk text; v_cols text; v_n int;
begin
  select * into v from public.boutique_versions where id = p_id;
  if v.id is null or v.objet not in ('contenu', 'pages', 'products', 'chapters', 'archetypes') or not public.boutique_peut_ecrire(v.objet, v.avant) then
    raise exception 'Cette version ne peut pas être remise.' using errcode = 'P0001';
  end if;
  v_pk := case v.objet when 'contenu' then 'cle' when 'products' then 'id' when 'chapters' then 'id' else 'slug' end;
  select string_agg(format('%1$I = r.%1$I', column_name), ', ') into v_cols from information_schema.columns
    where table_schema = 'public' and table_name = 'boutique_' || v.objet and v.avant ? column_name and column_name not in ('id', 'slug', 'cle', 'created_at', 'legacy_key', 'is_current');
  execute format('update public.%1$I t set %2$s from jsonb_populate_record(null::public.%1$I, $1) r where t.%3$I::text = $2', 'boutique_' || v.objet, v_cols, v_pk) using v.avant, v.cle;
  get diagnostics v_n = row_count;
  if v_n = 0 and v.objet in ('contenu', 'pages') then
    execute format('insert into public.%1$I select (jsonb_populate_record(null::public.%1$I, $1)).*', 'boutique_' || v.objet) using v.avant || jsonb_build_object('maj_le', now());
  elsif v_n = 0 then
    raise exception 'Ce que tu veux remettre a été supprimé.' using errcode = 'P0001';
  end if;
end;
$$;

-- 3. Vidéos, sons et modèles 3D ---------------------------------------------------------------------------------------------------------
insert into storage.buckets (id, name, public, file_size_limit, allowed_mime_types)
values ('boutique-medias', 'boutique-medias', true, 41943040, '{video/mp4,video/webm,audio/mpeg,audio/mp4,audio/ogg,model/gltf-binary}')
on conflict (id) do update set public = true, file_size_limit = excluded.file_size_limit, allowed_mime_types = excluded.allowed_mime_types;
create policy "boutique medias lus par l'equipe" on storage.objects for select to authenticated
  using (bucket_id = 'boutique-medias' and public.boutique_has_role('{admin,cm}'));
create policy "boutique medias ajoutes par l'equipe" on storage.objects for insert to authenticated
  with check (bucket_id = 'boutique-medias' and public.boutique_has_role('{admin,cm}'));
create policy "boutique medias retires par l'equipe" on storage.objects for delete to authenticated
  using (bucket_id = 'boutique-medias' and public.boutique_has_role('{admin,cm}'));
create or replace function public.boutique_modele_valable(p text)
returns boolean language sql immutable set search_path = '' as $$
  select p is null or p ~ '^models/[A-Za-z0-9/_.-]+\.glb$' or p ~ '^https://[a-z0-9]{20}\.supabase\.co/storage/v1/object/public/boutique-medias/[A-Za-z0-9/_.-]+\.glb$';
$$;

-- 4. Archétypes, chapitres, pièces ----------------------------------------------------------------------------------------------------------
alter table public.boutique_archetypes
  add column position int not null default 100,
  add constraint boutique_archetypes_modele_valable check (public.boutique_modele_valable(model_path)),
  add constraint boutique_archetypes_slug_valable check (slug ~ '^[a-z0-9-]{2,40}$');
update public.boutique_archetypes a set position = v.rang * 10
from unnest('{gue-am,jant,miik,djalann,panda,diaak,yaranka,racine,mossane,fod,sukox,fogamm,mbararr,ndanane}'::text[]) with ordinality v(slug, rang) where a.slug = v.slug;
-- Une précommande montre et vend les pièces avant la date d'ouverture du chapitre.
alter table public.boutique_chapters add column precommande boolean not null default false;
create or replace function public.boutique_chapitre_ouvert(p_chapter text)
returns boolean language sql stable security definer set search_path = public as $$
  select p_chapter is null or exists (select 1 from public.boutique_chapters c where c.id = p_chapter and c.visible
    and (c.precommande or c.opens_at is null or c.opens_at <= now() or c.opens_at <= now() + make_interval(hours => public.boutique_avance_heures())));
$$;
-- Les mesures réelles de la pièce, à plat puis doublées, par taille : {"M": {"poitrine": 104, "taille": 98, "hanches": 110, "longueur": 72}}
alter table public.boutique_products
  add column mesures jsonb not null default '{}'::jsonb check (jsonb_typeof(mesures) = 'object' and length(mesures::text) <= 4000),
  add column decoupe text check (public.boutique_photo_valable(decoupe));

-- 5. Tissus -----------------------------------------------------------------------------------------------------------------------------------
-- Sans métrage, un tissu n'est pas compté. Avec, il disparaît tout seul des choix quand il n'en reste plus assez.
alter table public.boutique_fabrics
  alter column meters_in_stock drop not null, alter column meters_in_stock drop default,
  add constraint boutique_fabrics_metres check (meters_in_stock >= 0),
  add constraint boutique_fabrics_photo check (public.boutique_photo_valable(photo_path));
alter table public.boutique_product_fabrics add constraint boutique_product_fabrics_apercu check (public.boutique_photo_valable(preview_path));
alter table public.boutique_order_lines
  add column tissu text,
  add column metres numeric(8,2) not null default 0,
  add column metres_pris numeric(8,2) not null default 0,
  add column autre_tissu boolean not null default false;
-- Mètres pour une taille. Sans taille (sur mesure), on compte la plus grande.
create or replace function public.boutique_metres(p_par_taille jsonb, p_taille text)
returns numeric language sql immutable set search_path = '' as $$
  select coalesce(case when p_taille is null then (select max(v::numeric) from jsonb_each_text(p_par_taille) t(k, v)) else (p_par_taille ->> p_taille)::numeric end, 0);
$$;
create or replace function public.boutique_calcul(p_lines jsonb, p_zone text, p_code text, p_points int, p_customer uuid)
returns jsonb language plpgsql stable security definer set search_path = public as $$
declare
  v_line jsonb; v_product public.boutique_products%rowtype; v_variant public.boutique_variants%rowtype;
  v_promo public.boutique_promos%rowtype; v_zone public.boutique_zones%rowtype;
  v_qty int; v_size text; v_mesure boolean; v_prenom text; v_stock int; v_deja int;
  v_tissu public.boutique_fabrics%rowtype; v_lien public.boutique_product_fabrics%rowtype; v_autre boolean; v_metres numeric; v_pris numeric;
  v_total int := 0; v_remise int := 0; v_points int := greatest(coalesce(p_points, 0), 0); v_remise_points int := 0;
  v_code text := upper(btrim(coalesce(p_code, ''))); v_out jsonb := '[]'::jsonb;
begin
  if jsonb_typeof(p_lines) is distinct from 'array' or jsonb_array_length(p_lines) = 0 then
    raise exception 'Ton panier est vide.' using errcode = 'P0001';
  end if;
  if jsonb_array_length(p_lines) > 30 then
    raise exception 'Le panier contient trop de lignes.' using errcode = 'P0001';
  end if;

  for v_line in select * from jsonb_array_elements(p_lines) loop
    select * into v_product from public.boutique_products
      where slug = v_line ->> 'slug' and published and public.boutique_chapitre_ouvert(chapter_id);
    if not found then
      raise exception 'Une pièce de ton panier n''est plus en vente. Retire la puis réessaie.' using errcode = 'P0001';
    end if;
    select * into v_variant from public.boutique_variants where product_id = v_product.id and label = v_line ->> 'variant';
    if not found then
      raise exception 'La version choisie pour % n''existe plus.', v_product.name using errcode = 'P0001';
    end if;

    v_mesure := coalesce((v_line -> 'surMesure') = 'true'::jsonb, false);
    if v_mesure and not v_product.sur_mesure then
      raise exception '% ne se fait pas sur mesure.', v_product.name using errcode = 'P0001';
    end if;
    v_size := case when v_mesure then 'À tes mesures' else v_line ->> 'size' end;
    if not v_mesure and (v_size is null or not (v_size = any(v_product.sizes))) then
      raise exception 'Choisis une taille pour %.', v_product.name using errcode = 'P0001';
    end if;

    if jsonb_typeof(v_line -> 'qty') is distinct from 'number' or (v_line ->> 'qty') !~ '^[0-9]{1,2}$' then
      raise exception 'Quantité invalide.' using errcode = 'P0001';
    end if;
    v_qty := (v_line ->> 'qty')::int;
    if v_qty < 1 or v_qty > 20 then
      raise exception 'Pas plus de 20 pièces identiques par commande.' using errcode = 'P0001';
    end if;

    v_prenom := nullif(lower(btrim(coalesce(v_line ->> 'prenom', ''))), '');
    if v_prenom is not null and (not v_product.prenom_ohaso or v_prenom !~ '^[a-zàâäéèêëïîôöùûüç'' ]{2,20}$') then
      raise exception 'Écris un prénom de 2 à 20 lettres pour %.', v_product.name using errcode = 'P0001';
    end if;

    -- Une taille suivie en stock ne se vend pas au delà de ce qui reste, sauf si la pièce se refait à la commande.
    -- Le tissu : obligatoire si la pièce en propose. Un autre tissu que celui des photos se coupe à la commande.
    v_tissu := null; v_autre := false; v_metres := 0;
    if exists (select 1 from public.boutique_product_fabrics where product_id = v_product.id) then
      select * into v_lien from public.boutique_product_fabrics where product_id = v_product.id and fabric_id::text = v_line ->> 'tissu';
      if not found then
        raise exception 'Choisis un tissu pour %.', v_product.name using errcode = 'P0001';
      end if;
      select * into v_tissu from public.boutique_fabrics where id = v_lien.fabric_id;
      v_autre := not v_lien.is_shoot_fabric;
    end if;
    v_stock := null;
    if not v_mesure and not v_autre then
      select qty into v_stock from public.boutique_stock where variant_id = v_variant.id and size = v_size;
      if v_stock is not null and not v_product.made_to_order then
        select coalesce(sum((l ->> 'qty')::int), 0) into v_deja from jsonb_array_elements(v_out) l
          where l ->> 'variant_id' = v_variant.id::text and l ->> 'size' = v_size;
        if v_stock = 0 then
          raise exception '% est épuisée en %.', v_product.name, v_size using errcode = 'P0001';
        elsif v_deja + v_qty > v_stock then
          raise exception 'Il reste % en % pour %.', v_stock, v_size, v_product.name using errcode = 'P0001';
        end if;
      end if;
    end if;

    if v_tissu.id is not null and (v_mesure or v_autre or coalesce(v_stock, 0) < v_qty) then
      v_metres := public.boutique_metres(v_lien.meters_per_size, case when v_mesure then null else v_size end) * v_qty;
      select coalesce(sum((l ->> 'metres')::numeric), 0) into v_pris from jsonb_array_elements(v_out) l where l ->> 'tissu_id' = v_tissu.id::text;
      if not v_tissu.available or v_pris + v_metres > coalesce(v_tissu.meters_in_stock, 'infinity') then
        raise exception 'Il n''y a plus assez de % pour %. Choisis un autre tissu.', v_tissu.name, v_product.name using errcode = 'P0001';
      end if;
    end if;
    v_total := v_total + v_variant.price_xof * v_qty;
    v_out := v_out || jsonb_build_object('slug', v_product.slug, 'name', v_product.name, 'image', v_product.images[1], 'variant', v_variant.label,
      'size', v_size, 'surMesure', v_mesure, 'prenom', v_prenom, 'qty', v_qty, 'enStock', coalesce(v_stock >= v_qty, false),
      'unitPriceXof', v_variant.price_xof, 'lineTotalXof', v_variant.price_xof * v_qty,
      'tissu', v_tissu.name, 'tissu_id', v_tissu.id, 'metres', v_metres, 'autre', v_autre, 'product_id', v_product.id, 'variant_id', v_variant.id);
  end loop;

  if v_code <> '' then
    select * into v_promo from public.boutique_promos where code = v_code and actif and debut <= now()
      and (fin is null or fin > now()) and (max_usages is null or usages < max_usages);
    if not found then
      raise exception 'Ce code n''est pas valable.' using errcode = 'P0001';
    end if;
    if v_total < v_promo.minimum_xof then
      raise exception 'Ce code marche à partir de % FCFA.', v_promo.minimum_xof using errcode = 'P0001';
    end if;
    v_remise := least(v_total, case when v_promo.type = 'pourcent' then (v_total::bigint * v_promo.valeur / 100)::int else v_promo.valeur end);
  end if;

  if v_points > 0 then
    if p_customer is null then
      raise exception 'Connecte toi pour utiliser tes points.' using errcode = 'P0001';
    end if;
    if v_points > public.boutique_solde(p_customer) then
      raise exception 'Tu n''as pas assez de points.' using errcode = 'P0001';
    end if;
    v_points := least(v_points, ((v_total - v_remise)::bigint * public.boutique_reglage('reduction_max_pourcent') / 100)::int / greatest(public.boutique_reglage('valeur_point_fcfa'), 1));
    v_remise_points := v_points * public.boutique_reglage('valeur_point_fcfa');
  end if;

  if coalesce(p_zone, '') <> '' then
    select * into v_zone from public.boutique_zones where id = p_zone and actif;
    if not found then
      raise exception 'Choisis une livraison.' using errcode = 'P0001';
    end if;
  end if;

  return jsonb_build_object('lines', v_out, 'subtotalXof', v_total, 'code', nullif(v_code, ''), 'codeXof', v_remise,
    'points', v_points, 'pointsXof', v_remise_points, 'discountXof', v_remise + v_remise_points,
    'zone', v_zone.id, 'zoneNom', v_zone.nom, 'livraisonXof', v_zone.prix_xof,
    'totalXof', v_total - v_remise - v_remise_points + coalesce(v_zone.prix_xof, 0));
end;
$$;
create or replace function public.boutique_devis(p_lines jsonb, p_zone text default null, p_code text default null, p_points int default 0)
returns jsonb language plpgsql stable security definer set search_path = public as $$
declare v_customer uuid; v jsonb;
begin
  if auth.uid() is not null then select id into v_customer from public.boutique_customers where user_id = auth.uid(); end if;
  v := public.boutique_calcul(p_lines, p_zone, p_code, p_points, v_customer);
  return jsonb_set(v, '{lines}', (select jsonb_agg(l - '{product_id,variant_id,metres,autre}'::text[]) from jsonb_array_elements(v -> 'lines') l));
end;
$$;
create or replace function public.boutique_passer_commande(p_lines jsonb, p_client jsonb, p_conditions boolean, p_points int default 0,
  p_zone text default null, p_code text default null, p_source text default null)
returns jsonb language plpgsql security definer set search_path = public as $$
declare
  v_calcul jsonb; v_customer uuid; v_order uuid; v_number text;
  v_nom text := btrim(coalesce(p_client ->> 'nom', ''));
  v_tel text := regexp_replace(btrim(coalesce(p_client ->> 'telephone', '')), '\s+', ' ', 'g');
  v_ville text := btrim(coalesce(p_client ->> 'ville', ''));
  v_adresse text := left(btrim(coalesce(p_client ->> 'adresse', '')), 200);
  v_note text := left(btrim(coalesce(p_client ->> 'note', '')), 500);
begin
  if p_conditions is distinct from true then
    raise exception 'Accepte les conditions de vente pour continuer.' using errcode = 'P0001';
  end if;
  if length(v_nom) < 2 or length(v_nom) > 80 then
    raise exception 'Ton nom est trop court.' using errcode = 'P0001';
  end if;
  if v_tel !~ '^\+?[0-9 ]{8,20}$' then
    raise exception 'Numéro de téléphone invalide.' using errcode = 'P0001';
  end if;
  if length(v_ville) < 2 or length(v_ville) > 80 then
    raise exception 'Indique ta ville.' using errcode = 'P0001';
  end if;
  perform public.boutique_frein('commande:' || md5(regexp_replace(v_tel, '\D', '', 'g')), 6, interval '1 hour');
  perform public.boutique_frein('commande', 300, interval '1 hour');

  if auth.uid() is not null then
    v_customer := public.boutique_mon_client();
    update public.boutique_customers set phone = coalesce(phone, v_tel) where id = v_customer;
    perform 1 from public.boutique_customers where id = v_customer for update;
  end if;
  if p_code is not null then
    perform 1 from public.boutique_promos where code = upper(btrim(p_code)) for update;
  end if;
  v_calcul := public.boutique_calcul(p_lines, p_zone, p_code, p_points, v_customer);

  if v_customer is null then
    select id into v_customer from public.boutique_customers where phone = v_tel and user_id is null limit 1;
    if v_customer is null then
      insert into public.boutique_customers (full_name, phone, consent_profile) values (v_nom, v_tel, false) returning id into v_customer;
    end if;
  end if;

  v_number := 'FANG-' || nextval('public.boutique_order_seq');
  insert into public.boutique_orders (number, customer_id, subtotal_xof, discount_xof, shipping_xof, total_xof, promo_code, shipping_zone,
    shipping_address, payment_method, terms_accepted_at, notes, source)
  values (v_number, v_customer, (v_calcul ->> 'subtotalXof')::int, (v_calcul ->> 'discountXof')::int, coalesce((v_calcul ->> 'livraisonXof')::int, 0),
    (v_calcul ->> 'totalXof')::int, v_calcul ->> 'code', v_calcul ->> 'zone',
    jsonb_strip_nulls(jsonb_build_object('nom', v_nom, 'telephone', v_tel, 'ville', v_ville, 'adresse', nullif(v_adresse, ''))),
    'whatsapp', now(), nullif(v_note, ''), (select code from public.boutique_liens where code = p_source))
  returning id into v_order;

  insert into public.boutique_order_lines (order_id, product_id, variant_id, title, size, qty, unit_price_xof, sur_mesure, prenom_ohaso, fabric_id, tissu, metres, autre_tissu)
  select v_order, (l ->> 'product_id')::uuid, (l ->> 'variant_id')::uuid, l ->> 'name', l ->> 'size', (l ->> 'qty')::int, (l ->> 'unitPriceXof')::int,
    (l ->> 'surMesure')::boolean, l ->> 'prenom', (l ->> 'tissu_id')::uuid, l ->> 'tissu', (l ->> 'metres')::numeric, (l ->> 'autre')::boolean
  from jsonb_array_elements(v_calcul -> 'lines') l;

  if (v_calcul ->> 'points')::int > 0 then
    insert into public.boutique_points (customer_id, delta, motif, ref) values (v_customer, -(v_calcul ->> 'points')::int, 'reduction', v_number);
  end if;
  if v_calcul ->> 'code' is not null then
    update public.boutique_promos set usages = usages + 1 where code = v_calcul ->> 'code';
  end if;

  return jsonb_set(v_calcul, '{lines}', (select jsonb_agg(l - '{product_id,variant_id,metres,autre}'::text[]) from jsonb_array_elements(v_calcul -> 'lines') l))
    || jsonb_build_object('number', v_number);
end;
$$;
create or replace function public.boutique_commande_statut()
returns trigger language plpgsql security definer set search_path = public as $$
declare
  v_payes public.boutique_order_status[] := '{payee,en_preparation,expediee,livree}';
  v_parrain uuid; v_ligne record; v_pris int;
begin
  if new.status = old.status then return new; end if;

  if new.status = any(v_payes) and not (old.status = any(v_payes)) then
    if old.status in ('annulee', 'remboursee') then
      raise exception 'Cette commande a été annulée. Demande une nouvelle commande au client.' using errcode = 'P0001';
    end if;
    insert into public.boutique_points (customer_id, delta, motif, ref)
    values (new.customer_id, ((new.total_xof - new.shipping_xof) / 1000) * public.boutique_reglage('points_par_1000_fcfa'), 'achat', new.number)
    on conflict do nothing;
    select referred_by into v_parrain from public.boutique_customers where id = new.customer_id;
    if v_parrain is not null and not exists (select 1 from public.boutique_orders o where o.customer_id = new.customer_id and o.id <> new.id and o.status = any(v_payes)) then
      insert into public.boutique_points (customer_id, delta, motif, ref)
      values (v_parrain, public.boutique_reglage('points_parrainage'), 'parrainage', new.number)
      on conflict do nothing;
    end if;
    for v_ligne in select * from public.boutique_order_lines where order_id = new.id and not sur_mesure and not autre_tissu and stock_pris = 0 loop
      select least(qty, v_ligne.qty) into v_pris from public.boutique_stock where variant_id = v_ligne.variant_id and size = v_ligne.size for update;
      if coalesce(v_pris, 0) > 0 then
        update public.boutique_stock set qty = qty - v_pris where variant_id = v_ligne.variant_id and size = v_ligne.size;
        update public.boutique_order_lines set stock_pris = v_pris where id = v_ligne.id;
      end if;
    end loop;
    for v_ligne in select * from public.boutique_order_lines where order_id = new.id and metres > 0 and metres_pris = 0 loop
      update public.boutique_fabrics set meters_in_stock = greatest(0, meters_in_stock - v_ligne.metres) where id = v_ligne.fabric_id and meters_in_stock is not null;
      update public.boutique_order_lines set metres_pris = v_ligne.metres where id = v_ligne.id;
    end loop;
  elsif new.status in ('annulee', 'remboursee') and old.status not in ('annulee', 'remboursee') then
    -- On retire les points gagnés, on rend les points dépensés, le stock et le code promo.
    insert into public.boutique_points (customer_id, delta, motif, ref)
    select customer_id, -delta, 'annulation', motif || ':' || ref from public.boutique_points
    where ref = new.number and motif in ('achat', 'parrainage', 'reduction')
    on conflict do nothing;
    for v_ligne in select * from public.boutique_order_lines where order_id = new.id and stock_pris > 0 loop
      update public.boutique_stock set qty = qty + v_ligne.stock_pris where variant_id = v_ligne.variant_id and size = v_ligne.size;
      update public.boutique_order_lines set stock_pris = 0 where id = v_ligne.id;
    end loop;
    for v_ligne in select * from public.boutique_order_lines where order_id = new.id and metres_pris > 0 loop
      update public.boutique_fabrics set meters_in_stock = meters_in_stock + v_ligne.metres_pris where id = v_ligne.fabric_id and meters_in_stock is not null;
      update public.boutique_order_lines set metres_pris = 0 where id = v_ligne.id;
    end loop;
    if new.promo_code is not null then
      update public.boutique_promos set usages = greatest(usages - 1, 0) where code = new.promo_code;
    end if;
  end if;

  insert into public.boutique_audit_log (actor, action, target, meta)
  values (auth.uid(), 'commande_statut', new.number, jsonb_build_object('avant', old.status, 'apres', new.status));
  return new;
end;
$$;

-- 6. Calendrier des publications ---------------------------------------------------------------------------------------------------------------
create table public.boutique_publications (
  id uuid primary key default gen_random_uuid(),
  nom text not null check (length(nom) between 2 and 80),
  quand timestamptz not null,
  reseau text not null check (reseau in ('instagram', 'tiktok', 'whatsapp', 'facebook', 'linkedin', 'autre')),
  texte text not null default '' check (length(texte) <= 3000),
  lien text references public.boutique_liens(code) on update cascade on delete set null,
  fait boolean not null default false
);

-- 7. Soutien : la jauge et le mur, seulement quand les cartes sont ouvertes ------------------------------------------------------------------------
alter table public.boutique_cartes add column mur boolean not null default false;
insert into public.boutique_reglages (cle, valeur, libelle) values ('soutien_but', 0, 'But de la page de soutien, en FCFA (0 : pas de jauge)') on conflict (cle) do nothing;
alter table public.boutique_reglages drop constraint boutique_reglages_positifs, add constraint boutique_reglages_positifs check (valeur between 0 and 100000000);
create or replace function public.boutique_soutien()
returns jsonb language sql stable security definer set search_path = public as $$
  select case when public.boutique_reglage('cartes_ouvertes') = 1 then jsonb_build_object(
    'total', (select coalesce(sum(montant_xof), 0) from public.boutique_cartes where statut = 'active'),
    'mur', (select coalesce(jsonb_agg(prenom order by activee_le), '[]'::jsonb) from (select prenom, activee_le from public.boutique_cartes where statut = 'active' and mur order by activee_le desc limit 400) m)) end;
$$;
drop function public.boutique_demander_carte(int, text);
create or replace function public.boutique_demander_carte(p_montant int, p_prenom text, p_mur boolean default false)
returns text language plpgsql security definer set search_path = public as $$
declare v_id uuid; v_num text; v_prenom text := lower(btrim(coalesce(p_prenom, '')));
begin
  if public.boutique_reglage('cartes_ouvertes') <> 1 then raise exception 'Les cartes FANG ne sont pas encore ouvertes.' using errcode = 'P0001'; end if;
  if v_prenom !~ '^[a-zàâäéèêëïîôöùûüç'' ]{2,20}$' then raise exception 'Écris un prénom de 2 à 20 lettres.' using errcode = 'P0001'; end if;
  if p_montant is null or p_montant not between 2000 and 100000 then raise exception 'Une carte va de 2 000 à 100 000 FCFA.' using errcode = 'P0001'; end if;
  v_id := public.boutique_mon_client();
  perform public.boutique_frein('carte:' || v_id, 5, interval '1 day');
  insert into public.boutique_cartes (customer_id, montant_xof, prenom, mur) values (v_id, p_montant, v_prenom, coalesce(p_mur, false)) returning numero into v_num;
  return v_num;
end;
$$;

-- 8. Ce que le site et l'espace équipe lisent ---------------------------------------------------------------------------------------------------------
create or replace function public.boutique_catalogue()
returns jsonb language sql stable security invoker set search_path = public as $$
  select jsonb_build_object(
    'chapters', coalesce((select jsonb_agg(jsonb_build_object('id', id, 'slug', slug, 'position', position, 'name', name, 'meaning', meaning, 'story', story,
      'accroche', accroche, 'couleur', couleur, 'cover', cover, 'coverPortrait', cover_portrait, 'gallery', gallery, 'opensAt', opens_at, 'precommande', precommande, 'isCurrent', is_current) order by position)
      from public.boutique_chapters where visible), '[]'::jsonb),
    'archetypes', coalesce((select jsonb_agg(jsonb_build_object('slug', slug, 'name', name, 'meaning', meaning, 'story', story, 'wears', wears, 'forWhom', for_whom,
      'released', released, 'modelPath', model_path, 'coverPath', cover_path) order by position, name) from public.boutique_archetypes), '[]'::jsonb),
    'products', coalesce((select jsonb_agg(jsonb_build_object('slug', p.slug, 'chapterId', p.chapter_id, 'archetypeSlug', p.archetype_slug, 'name', p.name,
      'description', p.description, 'material', p.material, 'images', p.images, 'sizes', p.sizes, 'madeToOrder', p.made_to_order, 'surMesure', p.sur_mesure, 'prenomOhaso', p.prenom_ohaso, 'mesures', p.mesures, 'decoupe', p.decoupe,
      'tissus', coalesce((select jsonb_agg(jsonb_build_object('id', f.id, 'nom', f.name, 'matiere', f.material, 'photo', f.photo_path, 'apercu', x.preview_path, 'tournage', x.is_shoot_fabric,
        'tailles', (select coalesce(jsonb_agg(t), '[]'::jsonb) from unnest(p.sizes) t where f.available and (f.meters_in_stock is null or f.meters_in_stock >= public.boutique_metres(x.meters_per_size, t))),
        'surMesure', f.available and (f.meters_in_stock is null or f.meters_in_stock >= public.boutique_metres(x.meters_per_size, null))) order by x.is_shoot_fabric desc, f.name)
        from public.boutique_product_fabrics x join public.boutique_fabrics f on f.id = x.fabric_id where x.product_id = p.id), '[]'::jsonb),
      'variants', coalesce((select jsonb_agg(jsonb_build_object('label', v.label, 'priceXof', v.price_xof, 'isDefault', v.is_default,
        'stock', coalesce((select jsonb_object_agg(s.size, case when s.qty = 0 then 'epuise' when s.qty <= 2 then 'dernieres' else 'stock' end) from public.boutique_stock s where s.variant_id = v.id), '{}'::jsonb)) order by v.position, v.label)
        from public.boutique_variants v where v.product_id = p.id), '[]'::jsonb)) order by p.position, p.name)
      from public.boutique_products p where p.published), '[]'::jsonb),
    'contenu', coalesce((select jsonb_object_agg(cle, valeur) from public.boutique_contenu), '{}'::jsonb),
    'pages', coalesce((select jsonb_agg(jsonb_build_object('slug', slug, 'genre', genre, 'titre', titre, 'intro', intro, 'corps', corps, 'image', image, 'date', publie_le) order by publie_le desc, slug)
      from public.boutique_pages where visible and publie_le <= now()), '[]'::jsonb),
    'soutien', public.boutique_soutien(),
    'textes', coalesce((select jsonb_object_agg(cle, valeur) from public.boutique_textes), '{}'::jsonb),
    'reglages', coalesce((select jsonb_object_agg(cle, valeur) from public.boutique_reglages), '{}'::jsonb),
    'zones', coalesce((select jsonb_agg(jsonb_build_object('id', id, 'nom', nom, 'prixXof', prix_xof, 'delai', delai) order by position) from public.boutique_zones where actif), '[]'::jsonb));
$$;
create or replace function public.boutique_atelier()
returns jsonb language plpgsql stable security definer set search_path = public as $$
begin
  if not public.boutique_has_role('{admin,cm,compta}') then raise exception 'Réservé à l''équipe.' using errcode = 'P0001'; end if;
  return jsonb_build_object(
    'chapitres', (select coalesce(jsonb_agg(to_jsonb(c) order by c.position), '[]'::jsonb) from public.boutique_chapters c),
    'archetypes', (select coalesce(jsonb_agg(to_jsonb(a) order by a.position, a.name), '[]'::jsonb) from public.boutique_archetypes a),
    'pieces', (select coalesce(jsonb_agg(to_jsonb(p) || jsonb_build_object(
        'variantes', (select coalesce(jsonb_agg(to_jsonb(v) || jsonb_build_object('stock', (select coalesce(jsonb_agg(jsonb_build_object('size', s.size, 'qty', s.qty, 'alert_below', s.alert_below)), '[]'::jsonb) from public.boutique_stock s where s.variant_id = v.id)) order by v.position, v.label), '[]'::jsonb) from public.boutique_variants v where v.product_id = p.id),
        'tissus', (select coalesce(jsonb_agg(to_jsonb(x) - 'product_id'), '[]'::jsonb) from public.boutique_product_fabrics x where x.product_id = p.id),
        'envies', (select count(*) from public.boutique_envies e where e.product_id = p.id and not e.prevenu),
        'vendue', exists (select 1 from public.boutique_order_lines l where l.product_id = p.id)) order by p.position, p.name), '[]'::jsonb) from public.boutique_products p),
    'tissus', (select coalesce(jsonb_agg(to_jsonb(f) order by f.name), '[]'::jsonb) from public.boutique_fabrics f),
    'contenu', (select coalesce(jsonb_object_agg(k.cle, k.valeur), '{}'::jsonb) from public.boutique_contenu k),
    'pages', (select coalesce(jsonb_agg(to_jsonb(g) order by g.genre desc, g.slug), '[]'::jsonb) from public.boutique_pages g),
    'publications', (select coalesce(jsonb_agg(to_jsonb(u) order by u.quand), '[]'::jsonb) from public.boutique_publications u where u.quand > now() - interval '60 days' and public.boutique_has_role('{admin,cm}')),
    'zones', (select coalesce(jsonb_agg(to_jsonb(z) order by z.position), '[]'::jsonb) from public.boutique_zones z),
    'promos', (select coalesce(jsonb_agg(to_jsonb(x) order by x.created_at desc), '[]'::jsonb) from public.boutique_promos x where public.boutique_has_role('{admin,cm}')),
    'liens', (select coalesce(jsonb_agg(to_jsonb(x) || jsonb_build_object('commandes', (select count(*) from public.boutique_orders o where o.source = x.code and o.status not in ('annulee', 'remboursee')),
        'ventes', (select coalesce(sum(o.total_xof), 0) from public.boutique_orders o where o.source = x.code and o.status in ('payee', 'en_preparation', 'expediee', 'livree'))) order by x.created_at desc), '[]'::jsonb) from public.boutique_liens x where public.boutique_has_role('{admin,cm}')),
    'cartes', (select coalesce(jsonb_agg(to_jsonb(k) || jsonb_build_object('client', c.full_name, 'telephone', c.phone) order by k.created_at desc), '[]'::jsonb) from public.boutique_cartes k join public.boutique_customers c on c.id = k.customer_id where public.boutique_has_role('{admin,cm}')),
    'envies', (select coalesce(jsonb_agg(jsonb_build_object('id', e.id, 'piece', p.name, 'taille', e.size, 'telephone', e.phone, 'date', e.created_at) order by e.created_at desc), '[]'::jsonb) from public.boutique_envies e join public.boutique_products p on p.id = e.product_id where not e.prevenu and public.boutique_has_role('{admin,cm}')),
    'textes', (select coalesce(jsonb_agg(to_jsonb(t) order by t.ordre), '[]'::jsonb) from public.boutique_textes t),
    'reglages', (select coalesce(jsonb_agg(to_jsonb(r) order by r.cle), '[]'::jsonb) from public.boutique_reglages r),
    'equipe', (select coalesce(jsonb_agg(to_jsonb(s) order by s.created_at), '[]'::jsonb) from public.boutique_staff s where s.active and public.boutique_has_role('{admin}')),
    'invitations', (select coalesce(jsonb_agg(to_jsonb(i) order by i.nom), '[]'::jsonb) from public.boutique_invitations i where i.utilisee_le is null and public.boutique_has_role('{admin}')),
    'journal', (select coalesce(jsonb_agg(j order by j.at desc), '[]'::jsonb) from (select l.id, l.action, l.target, l.meta, l.at, s.display_name as qui from public.boutique_audit_log l left join public.boutique_staff s on s.user_id = l.actor where public.boutique_has_role('{admin}') order by l.at desc limit 200) j));
end;
$$;
create or replace function public.boutique_tableau()
returns jsonb language plpgsql stable security definer set search_path = public as $$
declare v_paye public.boutique_order_status[] := '{payee,en_preparation,expediee,livree}'; v_mois timestamptz := date_trunc('month', now());
begin
  if not public.boutique_has_role('{admin,cm,compta}') then raise exception 'Réservé à l''équipe.' using errcode = 'P0001'; end if;
  return jsonb_build_object(
    'jour', (select coalesce(sum(total_xof), 0) from public.boutique_orders where status = any(v_paye) and created_at >= date_trunc('day', now())),
    'semaine', (select coalesce(sum(total_xof), 0) from public.boutique_orders where status = any(v_paye) and created_at >= now() - interval '7 days'),
    'mois', (select coalesce(sum(total_xof), 0) from public.boutique_orders where status = any(v_paye) and created_at >= v_mois),
    'panierMoyen', (select coalesce(avg(total_xof), 0)::int from public.boutique_orders where status = any(v_paye)),
    'enAttente', (select count(*) from public.boutique_orders where status = 'en_attente'),
    'aPreparer', (select count(*) from public.boutique_orders where status in ('payee', 'en_preparation')),
    'clients', (select count(*) from public.boutique_customers where full_name <> 'Client effacé'),
    'depensesMois', (select coalesce(sum(amount_xof), 0) from public.boutique_expenses where spent_on >= v_mois::date and public.boutique_has_role('{admin,compta}')),
    'fraisMois', (select coalesce(sum(fee_xof), 0) from public.boutique_payments where received_at >= v_mois and public.boutique_has_role('{admin,compta}')),
    'pubMois', (select coalesce(sum(amount_xof), 0) from public.boutique_expenses where category = 'pub' and spent_on >= v_mois::date),
    'liensMois', (select coalesce(sum(total_xof), 0) from public.boutique_orders where status = any(v_paye) and source is not null and created_at >= v_mois),
    'cartes', (select count(*) from public.boutique_cartes where statut = 'active'),
    'cartesTotal', (select coalesce(sum(montant_xof), 0) from public.boutique_cartes where statut = 'active'),
    'jours', (select jsonb_agg(jsonb_build_object('jour', j::date, 'total', coalesce((select sum(total_xof) from public.boutique_orders where status = any(v_paye) and created_at >= j and created_at < j + interval '1 day'), 0)) order by j)
      from generate_series(date_trunc('day', now()) - interval '29 days', date_trunc('day', now()), interval '1 day') j),
    'top', coalesce((select jsonb_agg(t) from (select l.title as nom, sum(l.qty)::int as qte from public.boutique_order_lines l join public.boutique_orders o on o.id = l.order_id where o.status = any(v_paye) group by l.title order by 2 desc, 1 limit 5) t), '[]'::jsonb),
    'archetypes', coalesce((select jsonb_agg(t) from (select a.name as nom, sum(l.qty)::int as qte from public.boutique_order_lines l join public.boutique_orders o on o.id = l.order_id join public.boutique_products p on p.id = l.product_id join public.boutique_archetypes a on a.slug = p.archetype_slug where o.status = any(v_paye) group by a.name order by 2 desc, 1 limit 11) t), '[]'::jsonb),
    'tailles', coalesce((select jsonb_agg(t) from (select l.size as nom, sum(l.qty)::int as qte from public.boutique_order_lines l join public.boutique_orders o on o.id = l.order_id where o.status = any(v_paye) group by l.size order by 2 desc, 1 limit 8) t), '[]'::jsonb),
    'stockBas', coalesce((select jsonb_agg(t) from (select p.name as nom, s.size as taille, s.qty as reste from public.boutique_stock s join public.boutique_variants v on v.id = s.variant_id join public.boutique_products p on p.id = v.product_id where s.qty <= s.alert_below and p.published order by s.qty, p.name limit 30) t), '[]'::jsonb),
    'envies', coalesce((select jsonb_agg(t) from (select p.name as nom, e.size as taille, count(*)::int as qte from public.boutique_envies e join public.boutique_products p on p.id = e.product_id where not e.prevenu group by p.name, e.size order by 3 desc, 1 limit 30) t), '[]'::jsonb),
    'seuilEnvies', public.boutique_reglage('seuil_envies'));
end;
$$;
create or replace function public.boutique_commandes(p_debut timestamptz default null, p_fin timestamptz default null)
returns jsonb language plpgsql stable security definer set search_path = public as $$
begin
  if not public.boutique_has_role('{admin,cm,compta}') then raise exception 'Réservé à l''équipe.' using errcode = 'P0001'; end if;
  return jsonb_build_object(
    'commandes', coalesce((select jsonb_agg(t order by t.created_at desc) from (
      select o.id, o.number, o.status, o.subtotal_xof, o.discount_xof, o.shipping_xof, o.total_xof, o.promo_code, o.shipping_zone, o.shipping_address, o.payment_method, o.notes, o.source, o.created_at,
        c.full_name as client, c.phone as telephone,
        (select coalesce(jsonb_agg(jsonb_build_object('titre', l.title, 'taille', l.size, 'qty', l.qty, 'prix', l.unit_price_xof, 'surMesure', l.sur_mesure, 'prenom', l.prenom_ohaso, 'tissu', l.tissu, 'image', p.images[1])), '[]'::jsonb) from public.boutique_order_lines l left join public.boutique_products p on p.id = l.product_id where l.order_id = o.id) as lignes,
        (select coalesce(jsonb_agg(jsonb_build_object('moyen', y.provider, 'ref', y.provider_ref, 'montant', y.amount_xof, 'frais', y.fee_xof, 'date', y.received_at)), '[]'::jsonb) from public.boutique_payments y where y.order_id = o.id) as paiements,
        case when public.boutique_has_role('{admin,cm}') then (select m.values_cm from public.boutique_measurements m where m.customer_id = o.customer_id order by m.created_at desc limit 1) end as mesures
      from public.boutique_orders o left join public.boutique_customers c on c.id = o.customer_id
      where (p_debut is null or o.created_at >= p_debut) and (p_fin is null or o.created_at < p_fin)
      order by o.created_at desc limit 1000) t), '[]'::jsonb),
    'depenses', case when public.boutique_has_role('{admin,compta}') then coalesce((select jsonb_agg(to_jsonb(e) order by e.spent_on desc) from public.boutique_expenses e
      where (p_debut is null or e.spent_on >= p_debut::date) and (p_fin is null or e.spent_on < p_fin::date)), '[]'::jsonb) else '[]'::jsonb end);
end;
$$;
-- Une copie de toute la boutique, à garder ailleurs.
create or replace function public.boutique_sauvegarde()
returns jsonb language plpgsql security definer set search_path = public as $$
declare t text; x jsonb; v jsonb := jsonb_build_object('le', now());
begin
  if not public.boutique_has_role('{admin}') then raise exception 'Réservé à l''admin.' using errcode = 'P0001'; end if;
  for t in select tablename from pg_tables where schemaname = 'public' and tablename like 'boutique\_%' and tablename <> 'boutique_freins' order by 1 loop
    execute format('select coalesce(jsonb_agg(to_jsonb(r)), ''[]''::jsonb) from public.%I r', t) into x;
    v := v || jsonb_build_object(t, x);
  end loop;
  insert into public.boutique_audit_log (actor, action, target) values (auth.uid(), 'sauvegarde', 'boutique');
  return v;
end;
$$;

-- 9. Sécurité --------------------------------------------------------------------------------------------------------------------------------------------
alter table public.boutique_contenu enable row level security;
alter table public.boutique_pages enable row level security;
alter table public.boutique_versions enable row level security;
alter table public.boutique_publications enable row level security;
create policy "contenu lisible" on public.boutique_contenu for select using (true);
create policy "contenu admin" on public.boutique_contenu for all using (public.boutique_has_role('{admin}')) with check (public.boutique_has_role('{admin}'));
create policy "pages lisibles" on public.boutique_pages for select using ((visible and publie_le <= now()) or public.boutique_has_role('{admin,cm}'));
create policy "pages ajoutees" on public.boutique_pages for insert with check (public.boutique_peut_ecrire('pages', jsonb_build_object('genre', genre)));
create policy "pages modifiees" on public.boutique_pages for update using (public.boutique_peut_ecrire('pages', jsonb_build_object('genre', genre))) with check (public.boutique_peut_ecrire('pages', jsonb_build_object('genre', genre)));
create policy "pages supprimees" on public.boutique_pages for delete using (public.boutique_peut_ecrire('pages', jsonb_build_object('genre', genre)) and slug not in ('cgv', 'confidentialite', 'retours', 'guide-tailles', 'faq'));
create policy "publications equipe" on public.boutique_publications for all using (public.boutique_has_role('{admin,cm}')) with check (public.boutique_has_role('{admin,cm}'));
do $$
declare t text;
begin
  foreach t in array array['contenu', 'pages', 'products', 'chapters', 'archetypes'] loop
    execute format('create trigger boutique_version before update or delete on public.boutique_%s for each row execute function public.boutique_garder_version()', t);
  end loop;
  foreach t in array array['contenu', 'pages', 'publications'] loop
    execute format('create trigger boutique_trace after insert or update or delete on public.boutique_%s for each row execute function public.boutique_tracer()', t);
  end loop;
end $$;
grant select on public.boutique_contenu, public.boutique_pages to anon, authenticated;
grant select on public.boutique_publications to authenticated;
grant insert, update, delete on public.boutique_contenu, public.boutique_pages, public.boutique_publications to authenticated;
grant insert, delete on public.boutique_archetypes to authenticated;
grant delete on public.boutique_chapters, public.boutique_fabrics, public.boutique_product_fabrics to authenticated;
do $$
declare f record;
begin
  for f in select p.oid::regprocedure as sig, p.proname from pg_proc p join pg_namespace n on n.oid = p.pronamespace where n.nspname = 'public' and p.proname in
    ('boutique_garder_version', 'boutique_peut_ecrire', 'boutique_versions_de', 'boutique_remettre', 'boutique_modele_valable', 'boutique_metres', 'boutique_soutien', 'boutique_demander_carte', 'boutique_sauvegarde') loop
    execute format('revoke all on function %s from public, anon, authenticated', f.sig);
    if f.proname in ('boutique_metres', 'boutique_soutien', 'boutique_modele_valable') then
      execute format('grant execute on function %s to anon, authenticated', f.sig);
    elsif f.proname <> 'boutique_garder_version' then
      execute format('grant execute on function %s to authenticated', f.sig);
    end if;
  end loop;
end $$;
