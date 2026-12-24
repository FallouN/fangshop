-- Boutique FANG : des prix par pays, réglés par l'admin.
-- Le prix d'une pièce reste celui du Sénégal, en FCFA. Un pays, ou un groupe de pays, y ajoute un montant ou un pourcentage dans sa monnaie.
create table public.boutique_prix_pays (
  id uuid primary key default gen_random_uuid(),
  nom text not null check (length(btrim(nom)) between 2 and 60),
  pays text[] not null default '{}' check (cardinality(pays) <= 250 and not ('SN' = any(pays)) and array_to_string(pays, ',') ~ '^([A-Z]{2}(,[A-Z]{2})*)?$'), -- vide : tous les autres pays
  devise text not null default 'EUR' check (devise in ('XOF', 'EUR', 'USD', 'GBP', 'CAD', 'CHF')),
  taux numeric not null default 655.957 check (taux > 0 and taux <= 10000),   -- combien de FCFA pour 1
  mode text not null default 'montant' check (mode in ('montant', 'pourcent')),
  valeur numeric not null default 0 check (valeur between 0 and 1000000),
  arrondi numeric not null default 1 check (arrondi in (1, 5, 10, 100, 500, 1000)),
  actif boolean not null default true,
  created_at timestamptz not null default now(),
  check (devise <> 'XOF' or taux = 1),
  check (devise <> 'EUR' or taux = 655.957)
);
create unique index boutique_prix_pays_reste on public.boutique_prix_pays ((true)) where pays = '{}';
insert into public.boutique_prix_pays (nom, valeur) values ('Tous les autres pays', 70);
alter table public.boutique_prix_pays enable row level security;
create policy "prix pays lisibles" on public.boutique_prix_pays for select using (true);
create policy "prix pays admin" on public.boutique_prix_pays for all using (public.boutique_has_role('{admin}')) with check (public.boutique_has_role('{admin}'));
revoke all on public.boutique_prix_pays from anon, authenticated;
grant select on public.boutique_prix_pays to anon, authenticated;
grant insert, update, delete on public.boutique_prix_pays to authenticated;
create trigger boutique_trace after insert or update or delete on public.boutique_prix_pays for each row execute function public.boutique_tracer();

-- Le prix en FCFA d'une pièce pour un pays. L'arrondi se fait dans la monnaie du pays, toujours vers le haut.
create or replace function public.boutique_prix_pour(p_xof int, p public.boutique_prix_pays)
returns int language sql immutable set search_path = '' as $$
  select case when p.id is null then p_xof else round(ceil(round(case p.mode when 'pourcent' then p_xof / p.taux * (1 + p.valeur / 100) else p_xof / p.taux + p.valeur end, 6) / p.arrondi) * p.arrondi * p.taux)::int end;
$$;
alter table public.boutique_orders add column pays text check (pays ~ '^[A-Z]{2}$'), add column devise text, add column taux numeric;

drop function public.boutique_calcul(jsonb, text, text, int, uuid);
create or replace function public.boutique_calcul(p_lines jsonb, p_zone text, p_code text, p_points int, p_customer uuid, p_pays text default null)
returns jsonb language plpgsql stable security definer set search_path = public as $$
declare
  v_line jsonb; v_product public.boutique_products%rowtype; v_variant public.boutique_variants%rowtype;
  v_promo public.boutique_promos%rowtype; v_zone public.boutique_zones%rowtype;
  v_qty int; v_size text; v_mesure boolean; v_prenom text; v_stock int; v_deja int;
  v_tissu public.boutique_fabrics%rowtype; v_lien public.boutique_product_fabrics%rowtype; v_autre boolean; v_metres numeric; v_pris numeric;
  v_total int := 0; v_remise int := 0; v_points int := greatest(coalesce(p_points, 0), 0); v_remise_points int := 0;
  v_regle public.boutique_prix_pays%rowtype; v_prix int;
  v_code text := upper(btrim(coalesce(p_code, ''))); v_out jsonb := '[]'::jsonb;
begin
  if jsonb_typeof(p_lines) is distinct from 'array' or jsonb_array_length(p_lines) = 0 then
    raise exception 'Ton panier est vide.' using errcode = 'P0001';
  end if;
  if jsonb_array_length(p_lines) > 30 then
    raise exception 'Le panier contient trop de lignes.' using errcode = 'P0001';
  end if;

  if p_pays <> 'SN' then
    select * into v_regle from public.boutique_prix_pays where actif and (p_pays = any(pays) or pays = '{}') order by pays = '{}', created_at limit 1;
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
    v_prix := public.boutique_prix_pour(v_variant.price_xof, v_regle);
    v_total := v_total + v_prix * v_qty;
    v_out := v_out || jsonb_build_object('slug', v_product.slug, 'name', v_product.name, 'image', v_product.images[1], 'variant', v_variant.label,
      'size', v_size, 'surMesure', v_mesure, 'prenom', v_prenom, 'qty', v_qty, 'enStock', coalesce(v_stock >= v_qty, false),
      'unitPriceXof', v_prix, 'lineTotalXof', v_prix * v_qty,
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

  return jsonb_build_object('pays', p_pays, 'devise', coalesce(v_regle.devise, 'XOF'), 'taux', coalesce(v_regle.taux, 1), 'lines', v_out, 'subtotalXof', v_total, 'code', nullif(v_code, ''), 'codeXof', v_remise,
    'points', v_points, 'pointsXof', v_remise_points, 'discountXof', v_remise + v_remise_points,
    'zone', v_zone.id, 'zoneNom', v_zone.nom, 'livraisonXof', v_zone.prix_xof,
    'totalXof', v_total - v_remise - v_remise_points + coalesce(v_zone.prix_xof, 0));
end;
$$;
drop function public.boutique_devis(jsonb, text, text, int);
create or replace function public.boutique_devis(p_lines jsonb, p_zone text default null, p_code text default null, p_points int default 0, p_pays text default null)
returns jsonb language plpgsql stable security definer set search_path = public as $$
declare v_customer uuid; v jsonb;
begin
  if auth.uid() is not null then select id into v_customer from public.boutique_customers where user_id = auth.uid(); end if;
  v := public.boutique_calcul(p_lines, p_zone, p_code, p_points, v_customer, p_pays);
  return jsonb_set(v, '{lines}', (select jsonb_agg(l - '{product_id,variant_id,metres,autre}'::text[]) from jsonb_array_elements(v -> 'lines') l));
end;
$$;
drop function public.boutique_passer_commande(jsonb, jsonb, boolean, int, text, text, text);
create or replace function public.boutique_passer_commande(p_lines jsonb, p_client jsonb, p_conditions boolean, p_points int default 0,
  p_zone text default null, p_code text default null, p_source text default null, p_pays text default null)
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
  if p_pays = 'SN' and p_zone = 'international' then
    raise exception 'Choisis le pays de livraison.' using errcode = 'P0001';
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
  v_calcul := public.boutique_calcul(p_lines, p_zone, p_code, p_points, v_customer, p_pays);

  if v_customer is null then
    select id into v_customer from public.boutique_customers where public.boutique_tel(phone) = public.boutique_tel(v_tel) and user_id is null order by created_at limit 1;
    if v_customer is null then
      insert into public.boutique_customers (full_name, phone, consent_profile) values (v_nom, v_tel, false) returning id into v_customer;
    end if;
  end if;

  v_number := 'FANG-' || nextval('public.boutique_order_seq');
  insert into public.boutique_orders (number, customer_id, subtotal_xof, discount_xof, shipping_xof, total_xof, promo_code, shipping_zone,
    shipping_address, payment_method, terms_accepted_at, notes, source, pays, devise, taux)
  values (v_number, v_customer, (v_calcul ->> 'subtotalXof')::int, (v_calcul ->> 'discountXof')::int, coalesce((v_calcul ->> 'livraisonXof')::int, 0),
    (v_calcul ->> 'totalXof')::int, v_calcul ->> 'code', v_calcul ->> 'zone',
    jsonb_strip_nulls(jsonb_build_object('nom', v_nom, 'telephone', v_tel, 'ville', v_ville, 'adresse', nullif(v_adresse, ''))),
    'whatsapp', now(), nullif(v_note, ''), (select code from public.boutique_liens where code = p_source), p_pays, v_calcul ->> 'devise', (v_calcul ->> 'taux')::numeric)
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
    || jsonb_build_object('number', v_number, 'suivi', (select suivi_code from public.boutique_orders where id = v_order));
end;
$$;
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
    'prixPays', coalesce((select jsonb_agg(jsonb_build_object('id', id, 'nom', nom, 'pays', pays, 'devise', devise, 'taux', taux, 'mode', mode, 'valeur', valeur, 'arrondi', arrondi) order by pays = '{}', created_at) from public.boutique_prix_pays where actif), '[]'::jsonb),
    'textes', coalesce((select jsonb_object_agg(cle, valeur) from public.boutique_textes), '{}'::jsonb),
    'reglages', coalesce((select jsonb_object_agg(cle, valeur) from public.boutique_reglages), '{}'::jsonb),
    'zones', coalesce((select jsonb_agg(jsonb_build_object('id', id, 'nom', nom, 'prixXof', prix_xof, 'delai', delai) order by position) from public.boutique_zones where actif), '[]'::jsonb));
$$;
create or replace function public.boutique_mon_compte()
returns jsonb language plpgsql security definer set search_path = public as $$
declare v_id uuid; v_c public.boutique_customers%rowtype; v_gagnes int;
begin
  v_id := public.boutique_mon_client();
  select * into v_c from public.boutique_customers where id = v_id;
  v_gagnes := public.boutique_points_gagnes(v_id);
  return jsonb_build_object(
    'nom', v_c.full_name, 'telephone', v_c.phone, 'email', v_c.email, 'archetype', v_c.archetype_slug,
    'messages', v_c.consent_marketing, 'code', v_c.referral_code, 'parraine', v_c.referred_by is not null,
    'points', public.boutique_solde(v_id), 'pointsGagnes', v_gagnes, 'avanceHeures', public.boutique_avance_heures(),
    'reglages', (select jsonb_object_agg(cle, valeur) from public.boutique_reglages),
    'historique', coalesce((select jsonb_agg(jsonb_build_object('delta', delta, 'motif', motif, 'date', created_at) order by created_at desc)
      from (select * from public.boutique_points where customer_id = v_id order by created_at desc limit 20) h), '[]'::jsonb),
    'commandes', coalesce((select jsonb_agg(jsonb_build_object('numero', o.number, 'statut', o.status, 'etape', o.etape, 'pretLe', o.pret_le, 'suivi', o.suivi_code, 'devise', o.devise, 'taux', o.taux, 'total', o.total_xof, 'date', o.created_at,
        'pieces', (select jsonb_agg(jsonb_build_object('titre', l.title, 'taille', l.size, 'qty', l.qty, 'image', p.images[1])) from public.boutique_order_lines l left join public.boutique_products p on p.id = l.product_id where l.order_id = o.id)) order by o.created_at desc)
      from public.boutique_orders o where o.customer_id = v_id), '[]'::jsonb),
    'cartes', coalesce((select jsonb_agg(jsonb_build_object('numero', numero, 'montant', montant_xof, 'prenom', prenom, 'statut', statut) order by created_at desc) from public.boutique_cartes where customer_id = v_id), '[]'::jsonb),
    'rdv', coalesce((select jsonb_agg(jsonb_build_object('code', code, 'motif', motif, 'debut', debut) order by debut) from public.boutique_rdv where customer_id = v_id and statut = 'prevu' and debut > now()), '[]'::jsonb),
    'mesures', (select values_cm from public.boutique_measurements where customer_id = v_id order by created_at desc limit 1),
    'mesuresDate', (select created_at from public.boutique_measurements where customer_id = v_id order by created_at desc limit 1));
end;
$$;
create or replace function public.boutique_suivi(p_code text)
returns jsonb language sql stable security definer set search_path = public as $$
  select jsonb_build_object('numero', o.number, 'statut', o.status, 'etape', o.etape, 'dates', o.dates, 'pretLe', o.pret_le, 'date', o.created_at, 'zone', o.shipping_zone, 'devise', o.devise, 'taux', o.taux,
    'total', o.total_xof, 'recu', public.boutique_recu(o.id), 'livraisonAFixer', o.status = 'en_attente' and o.shipping_xof = 0 and z.id is not null and z.prix_xof is null,
    'pieces', (select coalesce(jsonb_agg(jsonb_build_object('titre', l.title, 'taille', l.size, 'qty', l.qty, 'tissu', l.tissu, 'image', p.images[1])), '[]'::jsonb)
      from public.boutique_order_lines l left join public.boutique_products p on p.id = l.product_id where l.order_id = o.id),
    'retourJusque', public.boutique_retour_jusque(o),
    'retours', (select coalesce(jsonb_agg(jsonb_build_object('genre', r.genre, 'statut', r.statut, 'reponse', r.reponse, 'date', r.created_at) order by r.created_at desc), '[]'::jsonb) from public.boutique_retours r where r.order_id = o.id))
  from public.boutique_orders o left join public.boutique_zones z on z.id = o.shipping_zone where o.suivi_code = p_code;
$$;
create or replace function public.boutique_commandes(p_debut timestamptz default null, p_fin timestamptz default null)
returns jsonb language plpgsql stable security definer set search_path = public as $$
begin
  if not public.boutique_has_role('{admin,cm,compta}') then raise exception 'Réservé à l''équipe.' using errcode = 'P0001'; end if;
  return jsonb_build_object(
    'commandes', coalesce((select jsonb_agg(t order by t.created_at desc) from (
      select o.id, o.number, o.status, o.subtotal_xof, o.discount_xof, o.shipping_xof, o.total_xof, o.promo_code, o.shipping_zone, o.shipping_address, o.payment_method, o.notes, o.source, o.created_at, o.canal, o.etape, o.dates, o.pret_le, o.suivi_code, o.customer_id, o.pays, o.devise, o.taux,
        c.full_name as client, c.phone as telephone,
        (select coalesce(jsonb_agg(jsonb_build_object('titre', l.title, 'taille', l.size, 'qty', l.qty, 'prix', l.unit_price_xof, 'surMesure', l.sur_mesure, 'prenom', l.prenom_ohaso, 'tissu', l.tissu, 'image', p.images[1])), '[]'::jsonb) from public.boutique_order_lines l left join public.boutique_products p on p.id = l.product_id where l.order_id = o.id) as lignes,
        (select coalesce(jsonb_agg(jsonb_build_object('moyen', y.provider, 'ref', y.provider_ref, 'montant', y.amount_xof, 'frais', y.fee_xof, 'date', y.received_at)), '[]'::jsonb) from public.boutique_payments y where y.order_id = o.id) as paiements,
        (select coalesce(jsonb_agg(to_jsonb(r) - 'order_id' order by r.created_at desc), '[]'::jsonb) from public.boutique_retours r where r.order_id = o.id) as retours,
        case when public.boutique_has_role('{admin,cm}') then (select m.values_cm from public.boutique_measurements m where m.customer_id = o.customer_id order by m.created_at desc limit 1) end as mesures
      from public.boutique_orders o left join public.boutique_customers c on c.id = o.customer_id
      where (p_debut is null or o.created_at >= p_debut) and (p_fin is null or o.created_at < p_fin)
      order by o.created_at desc limit 1000) t), '[]'::jsonb),
    'depenses', case when public.boutique_has_role('{admin,compta}') then coalesce((select jsonb_agg(to_jsonb(e) order by e.spent_on desc) from public.boutique_expenses e
      where (p_debut is null or e.spent_on >= p_debut::date) and (p_fin is null or e.spent_on < p_fin::date)), '[]'::jsonb) else '[]'::jsonb end);
end;
$$;

revoke all on function public.boutique_prix_pour(int, public.boutique_prix_pays) from public, anon, authenticated;
revoke all on function public.boutique_calcul(jsonb, text, text, int, uuid, text) from public, anon, authenticated;
revoke all on function public.boutique_devis(jsonb, text, text, int, text) from public;
revoke all on function public.boutique_passer_commande(jsonb, jsonb, boolean, int, text, text, text, text) from public;
grant execute on function public.boutique_devis(jsonb, text, text, int, text), public.boutique_passer_commande(jsonb, jsonb, boolean, int, text, text, text, text) to anon, authenticated;
