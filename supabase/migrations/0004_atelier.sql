-- Boutique FANG : tout ce que l'équipe règle elle-même.
-- Photos, chapitres et leurs drops, stock, livraison, codes promo, liens suivis, cartes, encaissements, invitations.
-- Règle générale : le navigateur propose, la base décide.

-- 1. Photos -------------------------------------------------------------------------------
-- Une photo vient soit du site (dossier public), soit de l'espace photos. Rien d'autre n'est accepté.
create or replace function public.boutique_photo_valable(p text)
returns boolean language sql immutable set search_path = '' as $$
  select p is null or p ~ '^(photos|collection|models|video)/[A-Za-z0-9/_.-]+\.(webp|jpg|jpeg|png|avif)$'
    or p ~ '^https://[a-z0-9]{20}\.supabase\.co/storage/v1/object/public/boutique/[A-Za-z0-9/_.-]+\.(webp|jpg|jpeg|png|avif)$';
$$;
create or replace function public.boutique_photos_valables(p text[])
returns boolean language sql immutable set search_path = '' as $$
  select coalesce(bool_and(public.boutique_photo_valable(x)), true) and coalesce(array_length(p, 1), 0) <= 20 from unnest(p) x;
$$;

insert into storage.buckets (id, name, public, file_size_limit, allowed_mime_types)
values ('boutique', 'boutique', true, 6291456, '{image/webp,image/jpeg,image/png,image/avif}')
on conflict (id) do update set public = true, file_size_limit = excluded.file_size_limit, allowed_mime_types = excluded.allowed_mime_types;

create policy "boutique photos lues par l'equipe" on storage.objects for select to authenticated
  using (bucket_id = 'boutique' and public.boutique_has_role('{admin,cm}'));
create policy "boutique photos ajoutees par l'equipe" on storage.objects for insert to authenticated
  with check (bucket_id = 'boutique' and public.boutique_has_role('{admin,cm}'));
create policy "boutique photos remplacees par l'equipe" on storage.objects for update to authenticated
  using (bucket_id = 'boutique' and public.boutique_has_role('{admin,cm}'))
  with check (bucket_id = 'boutique' and public.boutique_has_role('{admin,cm}'));
create policy "boutique photos retirees par l'equipe" on storage.objects for delete to authenticated
  using (bucket_id = 'boutique' and public.boutique_has_role('{admin,cm}'));

-- 2. Chapitres et pièces ----------------------------------------------------------------------
alter table public.boutique_chapters
  add column accroche text,
  add column couleur text not null default '#1e1917' check (couleur ~ '^#[0-9a-f]{6}$'),
  add column cover text check (public.boutique_photo_valable(cover)),
  add column cover_portrait text check (public.boutique_photo_valable(cover_portrait)),
  add column gallery text[] not null default '{}' check (public.boutique_photos_valables(gallery)),
  add column opens_at timestamptz,
  add column visible boolean not null default true;

alter table public.boutique_products
  add column position int not null default 0,
  add column prenom_ohaso boolean not null default false,
  add column sur_mesure boolean not null default true,
  add constraint boutique_products_images_valables check (public.boutique_photos_valables(images)),
  add constraint boutique_products_slug_valable check (slug ~ '^[a-z0-9-]{3,80}$');
alter table public.boutique_archetypes add constraint boutique_archetypes_cover_valable check (public.boutique_photo_valable(cover_path));

create or replace function public.boutique_maj_date()
returns trigger language plpgsql set search_path = '' as $$ begin new.updated_at := now(); return new; end; $$;
create trigger boutique_products_date before update on public.boutique_products for each row execute function public.boutique_maj_date();

-- 3. Textes et réglages modifiables ---------------------------------------------------------------
create table public.boutique_textes (
  cle text primary key,
  valeur text not null default '' check (length(valeur) <= 2000),
  libelle text not null,
  groupe text not null,
  ordre int not null default 0
);
insert into public.boutique_textes (cle, valeur, libelle, groupe, ordre) values
  ('annonce', '', 'Message en haut du site (vide : rien ne s''affiche)', 'Accueil', 1),
  ('whatsapp', '221773063356', 'Numéro WhatsApp de la boutique, chiffres seulement', 'Vente', 2),
  ('consigne_paiement', '', 'Comment payer, affiché après la commande (numéro Wave, Orange Money…)', 'Vente', 3),
  ('raison_sociale', '', 'Raison sociale', 'Mentions légales', 10),
  ('forme_juridique', '', 'Forme juridique', 'Mentions légales', 11),
  ('ninea', '', 'NINEA', 'Mentions légales', 12),
  ('rccm', '', 'RCCM', 'Mentions légales', 13),
  ('adresse', 'Ouakam, Dakar, Sénégal', 'Adresse', 'Mentions légales', 14),
  ('email', '', 'Adresse mail publique', 'Mentions légales', 15),
  ('cdp', '', 'Numéro du récépissé CDP', 'Mentions légales', 16);

insert into public.boutique_reglages (cle, valeur, libelle) values
  ('avance_drops_heures', 24, 'Heures d''avance sur les drops pour les clients qui ont assez de points'),
  ('acompte_pourcent', 0, 'Acompte demandé pour une pièce à ses mesures (%), 0 : l''atelier le dit au client'),
  ('cartes_ouvertes', 0, 'Vente des cartes FANG (1 : ouverte, 0 : fermée)'),
  ('seuil_envies', 5, 'Nombre de demandes « je la veux » à partir duquel l''équipe est alertée')
on conflict (cle) do nothing;
alter table public.boutique_reglages add constraint boutique_reglages_positifs check (valeur between 0 and 1000000);

-- 4. Livraison, codes promo, liens suivis ------------------------------------------------------------
create table public.boutique_zones (
  id text primary key check (id ~ '^[a-z0-9-]{2,30}$'),
  nom text not null,
  prix_xof int check (prix_xof >= 0),   -- vide : l'atelier confirme le prix
  delai text,
  position int not null default 0,
  actif boolean not null default true
);
insert into public.boutique_zones (id, nom, prix_xof, delai, position) values
  ('retrait', 'Retrait à la boutique de Ouakam', 0, null, 1),
  ('dakar', 'Livraison à Dakar', null, null, 2),
  ('regions', 'Livraison dans les régions du Sénégal', null, null, 3),
  ('international', 'Livraison à l''international', null, null, 4);

create table public.boutique_promos (
  code text primary key check (code ~ '^[A-Z0-9]{3,20}$'),
  type text not null check (type in ('pourcent', 'montant')),
  valeur int not null check (valeur > 0 and (type = 'montant' or valeur <= 100)),
  minimum_xof int not null default 0 check (minimum_xof >= 0),
  debut timestamptz not null default now(),
  fin timestamptz,
  max_usages int check (max_usages > 0),
  usages int not null default 0,
  actif boolean not null default true,
  created_at timestamptz not null default now()
);

create table public.boutique_liens (
  code text primary key check (code ~ '^[a-z0-9-]{2,30}$'),
  nom text not null,
  destination text not null check (destination ~ '^/[A-Za-z0-9/_?=&%.-]*$' and destination !~ '^//'),
  clics int not null default 0,
  created_at timestamptz not null default now()
);

-- 5. Commandes : livraison, code, origine, sur mesure, prénom en Ohaso --------------------------------------
alter table public.boutique_orders add column source text;
alter table public.boutique_order_lines
  add column sur_mesure boolean not null default false,
  add column prenom_ohaso text,
  add column stock_pris int not null default 0;
create index on public.boutique_order_lines (order_id);
create index on public.boutique_order_lines (product_id);

-- 6. « Je la veux » : les demandes sur une taille épuisée -----------------------------------------------------
create table public.boutique_envies (
  id uuid primary key default gen_random_uuid(),
  product_id uuid not null references public.boutique_products(id) on delete cascade,
  size text not null,
  customer_id uuid references public.boutique_customers(id) on delete cascade,
  phone text not null,
  prevenu boolean not null default false,
  created_at timestamptz not null default now(),
  unique (product_id, size, phone)
);

-- 7. Cartes FANG ------------------------------------------------------------------------------------------------
create table public.boutique_cartes (
  id uuid primary key default gen_random_uuid(),
  numero text unique not null default 'C' || upper(substr(md5(gen_random_uuid()::text), 1, 8)),
  customer_id uuid not null references public.boutique_customers(id),
  montant_xof int not null check (montant_xof between 2000 and 100000),
  prenom text not null,
  statut text not null default 'en_attente' check (statut in ('en_attente', 'active', 'annulee')),
  activee_le timestamptz,
  created_at timestamptz not null default now()
);
create index on public.boutique_cartes (customer_id);

-- 8. Invitations de l'équipe : l'accès s'ouvre quand la personne confirme cette adresse mail ------------------------
create table public.boutique_invitations (
  email text primary key check (email = lower(email)),
  role public.boutique_staff_role not null,
  nom text not null,
  created_by uuid references auth.users(id),
  expire_le timestamptz not null default now() + interval '60 days',
  utilisee_le timestamptz
);

-- 9. Sécurité par ligne -------------------------------------------------------------------------------------------
alter table public.boutique_textes enable row level security;
alter table public.boutique_zones enable row level security;
alter table public.boutique_promos enable row level security;
alter table public.boutique_liens enable row level security;
alter table public.boutique_envies enable row level security;
alter table public.boutique_cartes enable row level security;
alter table public.boutique_invitations enable row level security;

create policy "textes lisibles" on public.boutique_textes for select using (true);
create policy "textes admin" on public.boutique_textes for update using (public.boutique_has_role('{admin}')) with check (public.boutique_has_role('{admin}'));
create policy "zones lisibles" on public.boutique_zones for select using (actif or public.boutique_has_role('{admin,cm}'));
create policy "zones equipe" on public.boutique_zones for all using (public.boutique_has_role('{admin,cm}')) with check (public.boutique_has_role('{admin,cm}'));
create policy "promos equipe" on public.boutique_promos for all using (public.boutique_has_role('{admin,cm}')) with check (public.boutique_has_role('{admin,cm}'));
create policy "liens equipe" on public.boutique_liens for all using (public.boutique_has_role('{admin,cm}')) with check (public.boutique_has_role('{admin,cm}'));
create policy "envies equipe" on public.boutique_envies for select using (public.boutique_has_role('{admin,cm}'));
create policy "envies suivies" on public.boutique_envies for update using (public.boutique_has_role('{admin,cm}')) with check (public.boutique_has_role('{admin,cm}'));
create policy "cartes" on public.boutique_cartes for select using (
  exists (select 1 from public.boutique_customers c where c.id = customer_id and c.user_id = auth.uid())
  or public.boutique_has_role('{admin,cm,compta}'));
create policy "invitations admin" on public.boutique_invitations for select using (public.boutique_has_role('{admin}'));
create policy "invitations retirees" on public.boutique_invitations for delete using (public.boutique_has_role('{admin}'));
create policy "chapitres geres par la cm" on public.boutique_chapters for all using (public.boutique_has_role('{admin,cm}')) with check (public.boutique_has_role('{admin,cm}'));
drop policy "chapitres modifiables" on public.boutique_chapters;
create policy "archetypes geres par la cm" on public.boutique_archetypes for update using (public.boutique_has_role('{admin,cm}')) with check (public.boutique_has_role('{admin,cm}'));

-- 10. Drops : un chapitre qui n'est pas encore ouvert ne montre pas ses pièces, même à quelqu'un qui interroge la base -------
-- Points gagnés depuis le début : un achat annulé ne compte pas, dépenser ses points ne fait rien perdre.
create or replace function public.boutique_points_gagnes(p_customer uuid)
returns int language sql stable security definer set search_path = public as $$
  select coalesce(sum(delta), 0)::int from public.boutique_points
  where customer_id = p_customer and motif not in ('reduction', 'nom_ohaso') and ref not like 'reduction:%';
$$;
create or replace function public.boutique_avance_heures()
returns int language sql stable security definer set search_path = public as $$
  select case when auth.uid() is null then 0 else greatest(
    coalesce((select public.boutique_reglage('avance_drops_heures') from public.boutique_customers c
      where c.user_id = auth.uid() and public.boutique_points_gagnes(c.id) >= public.boutique_reglage('seuil_drops')), 0),
    coalesce((select max(case when k.montant_xof >= 10000 then 48 when k.montant_xof >= 5000 then 24 else 3 end)
      from public.boutique_cartes k join public.boutique_customers c on c.id = k.customer_id where c.user_id = auth.uid() and k.statut = 'active'), 0)) end;
$$;
create or replace function public.boutique_chapitre_ouvert(p_chapter text)
returns boolean language sql stable security definer set search_path = public as $$
  select p_chapter is null or exists (select 1 from public.boutique_chapters c where c.id = p_chapter and c.visible
    and (c.opens_at is null or c.opens_at <= now() or c.opens_at <= now() + make_interval(hours => public.boutique_avance_heures())));
$$;
drop policy "chapitres publics" on public.boutique_chapters;
create policy "chapitres publics" on public.boutique_chapters for select using (visible or public.boutique_has_role('{admin,cm}'));
drop policy "pieces publiees" on public.boutique_products;
create policy "pieces publiees" on public.boutique_products for select
  using ((published and public.boutique_chapitre_ouvert(chapter_id)) or public.boutique_has_role('{admin,cm}'));
drop policy "variantes publiques" on public.boutique_variants;
create policy "variantes publiques" on public.boutique_variants for select using (exists (select 1 from public.boutique_products p where p.id = product_id));
drop policy "stock lisible" on public.boutique_stock;
create policy "stock lisible" on public.boutique_stock for select using (exists (select 1 from public.boutique_variants v where v.id = variant_id));

-- 11. Le calcul d'un panier : une seule fonction, utilisée pour l'aperçu et pour la vraie commande -----------------------------
create or replace function public.boutique_calcul(p_lines jsonb, p_zone text, p_code text, p_points int, p_customer uuid)
returns jsonb language plpgsql stable security definer set search_path = public as $$
declare
  v_line jsonb; v_product public.boutique_products%rowtype; v_variant public.boutique_variants%rowtype;
  v_promo public.boutique_promos%rowtype; v_zone public.boutique_zones%rowtype;
  v_qty int; v_size text; v_mesure boolean; v_prenom text; v_stock int; v_deja int;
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
    v_stock := null;
    if not v_mesure then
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

    v_total := v_total + v_variant.price_xof * v_qty;
    v_out := v_out || jsonb_build_object('slug', v_product.slug, 'name', v_product.name, 'image', v_product.images[1], 'variant', v_variant.label,
      'size', v_size, 'surMesure', v_mesure, 'prenom', v_prenom, 'qty', v_qty, 'enStock', coalesce(v_stock >= v_qty, false),
      'unitPriceXof', v_variant.price_xof, 'lineTotalXof', v_variant.price_xof * v_qty,
      'product_id', v_product.id, 'variant_id', v_variant.id);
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
  return jsonb_set(v, '{lines}', (select jsonb_agg(l - 'product_id' - 'variant_id') from jsonb_array_elements(v -> 'lines') l));
end;
$$;

-- Freins : contre les robots qui rempliraient la base ---------------------------------------------------------------------------
create table public.boutique_freins (cle text not null, at timestamptz not null default now());
create index on public.boutique_freins (cle, at);
alter table public.boutique_freins enable row level security;
create or replace function public.boutique_frein(p_cle text, p_max int, p_duree interval)
returns void language plpgsql security definer set search_path = public as $$
begin
  delete from public.boutique_freins where at < now() - interval '1 day';
  if (select count(*) from public.boutique_freins where cle = p_cle and at > now() - p_duree) >= p_max then
    raise exception 'Trop de demandes d''un coup. Réessaie un peu plus tard, ou écris nous sur WhatsApp.' using errcode = 'P0001';
  end if;
  insert into public.boutique_freins (cle) values (p_cle);
end;
$$;

drop function public.boutique_passer_commande(jsonb, jsonb, boolean, int);
create function public.boutique_passer_commande(p_lines jsonb, p_client jsonb, p_conditions boolean, p_points int default 0,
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

  insert into public.boutique_order_lines (order_id, product_id, variant_id, title, size, qty, unit_price_xof, sur_mesure, prenom_ohaso)
  select v_order, (l ->> 'product_id')::uuid, (l ->> 'variant_id')::uuid, l ->> 'name', l ->> 'size', (l ->> 'qty')::int, (l ->> 'unitPriceXof')::int,
    (l ->> 'surMesure')::boolean, l ->> 'prenom'
  from jsonb_array_elements(v_calcul -> 'lines') l;

  if (v_calcul ->> 'points')::int > 0 then
    insert into public.boutique_points (customer_id, delta, motif, ref) values (v_customer, -(v_calcul ->> 'points')::int, 'reduction', v_number);
  end if;
  if v_calcul ->> 'code' is not null then
    update public.boutique_promos set usages = usages + 1 where code = v_calcul ->> 'code';
  end if;

  return jsonb_set(v_calcul, '{lines}', (select jsonb_agg(l - 'product_id' - 'variant_id') from jsonb_array_elements(v_calcul -> 'lines') l))
    || jsonb_build_object('number', v_number);
end;
$$;

-- 12. Le statut d'une commande bouge : points, stock, code promo, journal ------------------------------------------------------------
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
    for v_ligne in select * from public.boutique_order_lines where order_id = new.id and not sur_mesure and stock_pris = 0 loop
      select least(qty, v_ligne.qty) into v_pris from public.boutique_stock where variant_id = v_ligne.variant_id and size = v_ligne.size for update;
      if coalesce(v_pris, 0) > 0 then
        update public.boutique_stock set qty = qty - v_pris where variant_id = v_ligne.variant_id and size = v_ligne.size;
        update public.boutique_order_lines set stock_pris = v_pris where id = v_ligne.id;
      end if;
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
    if new.promo_code is not null then
      update public.boutique_promos set usages = greatest(usages - 1, 0) where code = new.promo_code;
    end if;
  end if;

  insert into public.boutique_audit_log (actor, action, target, meta)
  values (auth.uid(), 'commande_statut', new.number, jsonb_build_object('avant', old.status, 'apres', new.status));
  return new;
end;
$$;

-- L'équipe change un statut, jamais un montant : la modification directe de la table est retirée.
revoke update on public.boutique_orders from authenticated;
create or replace function public.boutique_commande_suivre(p_id uuid, p_statut public.boutique_order_status)
returns void language plpgsql security definer set search_path = public as $$
begin
  if not public.boutique_has_role('{admin,cm}') then raise exception 'Réservé à l''équipe de vente.' using errcode = 'P0001'; end if;
  update public.boutique_orders set status = p_statut where id = p_id;
  if not found then raise exception 'Commande introuvable.' using errcode = 'P0001'; end if;
end;
$$;

create or replace function public.boutique_livraison_fixer(p_id uuid, p_prix int)
returns void language plpgsql security definer set search_path = public as $$
declare v public.boutique_orders%rowtype;
begin
  if not public.boutique_has_role('{admin,cm}') then raise exception 'Réservé à l''équipe de vente.' using errcode = 'P0001'; end if;
  select * into v from public.boutique_orders where id = p_id for update;
  if v.id is null or v.status <> 'en_attente' then raise exception 'Le prix de livraison se fixe avant le paiement.' using errcode = 'P0001'; end if;
  if p_prix is null or p_prix < 0 or p_prix > 1000000 then raise exception 'Prix de livraison invalide.' using errcode = 'P0001'; end if;
  update public.boutique_orders set shipping_xof = p_prix, total_xof = subtotal_xof - discount_xof + p_prix where id = p_id;
  insert into public.boutique_audit_log (actor, action, target, meta)
  values (auth.uid(), 'livraison', v.number, jsonb_build_object('avant', v.shipping_xof, 'apres', p_prix));
end;
$$;

create or replace function public.boutique_encaisser(p_id uuid, p_moyen text, p_ref text, p_montant int, p_frais int default 0)
returns void language plpgsql security definer set search_path = public as $$
declare v public.boutique_orders%rowtype; v_recu int;
begin
  if not public.boutique_has_role('{admin,cm,compta}') then raise exception 'Réservé à l''équipe.' using errcode = 'P0001'; end if;
  if p_moyen not in ('wave', 'orange_money', 'especes', 'virement', 'carte') then raise exception 'Moyen de paiement inconnu.' using errcode = 'P0001'; end if;
  if length(btrim(coalesce(p_ref, ''))) < 2 then raise exception 'Note la référence du paiement (ou le nom de la personne qui a reçu les espèces).' using errcode = 'P0001'; end if;
  if p_montant is null or p_montant <= 0 or p_frais is null or p_frais < 0 or p_frais > p_montant then raise exception 'Montant invalide.' using errcode = 'P0001'; end if;
  select * into v from public.boutique_orders where id = p_id for update;
  if v.id is null or v.status in ('annulee', 'remboursee') then raise exception 'Cette commande ne peut pas être encaissée.' using errcode = 'P0001'; end if;
  begin
    insert into public.boutique_payments (order_id, provider, provider_ref, amount_xof, fee_xof, status, verified)
    values (p_id, p_moyen, btrim(p_ref), p_montant, p_frais, 'recu', true);
  exception when unique_violation then
    raise exception 'Cette référence est déjà enregistrée.' using errcode = 'P0001';
  end;
  select sum(amount_xof) into v_recu from public.boutique_payments where order_id = p_id and status = 'recu';
  update public.boutique_orders set payment_method = p_moyen,
    status = case when v_recu >= total_xof and status = 'en_attente' then 'payee'::public.boutique_order_status else status end where id = p_id;
  insert into public.boutique_audit_log (actor, action, target, meta)
  values (auth.uid(), 'paiement', v.number, jsonb_build_object('moyen', p_moyen, 'montant', p_montant, 'recu', v_recu));
end;
$$;

-- 13. Clients : ce que chacun peut faire seul ----------------------------------------------------------------------------------------------
create or replace function public.boutique_je_la_veux(p_slug text, p_taille text, p_telephone text default null)
returns int language plpgsql security definer set search_path = public as $$
declare v_p public.boutique_products%rowtype; v_c public.boutique_customers%rowtype; v_tel text;
begin
  select * into v_p from public.boutique_products where slug = p_slug and published and public.boutique_chapitre_ouvert(chapter_id);
  if not found or not (p_taille = any(v_p.sizes)) then raise exception 'Cette pièce n''existe pas dans cette taille.' using errcode = 'P0001'; end if;
  if auth.uid() is not null then select * into v_c from public.boutique_customers where id = public.boutique_mon_client(); end if;
  v_tel := regexp_replace(coalesce(nullif(btrim(p_telephone), ''), v_c.phone, ''), '\s+', ' ', 'g');
  if v_tel !~ '^\+?[0-9 ]{8,20}$' then raise exception 'Laisse ton numéro WhatsApp pour que l''atelier te prévienne.' using errcode = 'P0001'; end if;
  perform public.boutique_frein('envie:' || md5(regexp_replace(v_tel, '\D', '', 'g')), 15, interval '1 hour');
  perform public.boutique_frein('envie', 500, interval '1 hour');
  insert into public.boutique_envies (product_id, size, customer_id, phone) values (v_p.id, p_taille, v_c.id, v_tel) on conflict do nothing;
  return (select count(*) from public.boutique_envies where product_id = v_p.id and size = p_taille);
end;
$$;

create or replace function public.boutique_demander_carte(p_montant int, p_prenom text)
returns text language plpgsql security definer set search_path = public as $$
declare v_id uuid; v_num text; v_prenom text := lower(btrim(coalesce(p_prenom, '')));
begin
  if public.boutique_reglage('cartes_ouvertes') <> 1 then raise exception 'Les cartes FANG ne sont pas encore ouvertes.' using errcode = 'P0001'; end if;
  if v_prenom !~ '^[a-zàâäéèêëïîôöùûüç'' ]{2,20}$' then raise exception 'Écris un prénom de 2 à 20 lettres.' using errcode = 'P0001'; end if;
  if p_montant is null or p_montant not between 2000 and 100000 then raise exception 'Une carte va de 2 000 à 100 000 FCFA.' using errcode = 'P0001'; end if;
  v_id := public.boutique_mon_client();
  perform public.boutique_frein('carte:' || v_id, 5, interval '1 day');
  insert into public.boutique_cartes (customer_id, montant_xof, prenom) values (v_id, p_montant, v_prenom) returning numero into v_num;
  return v_num;
end;
$$;
create or replace function public.boutique_carte_statut(p_id uuid, p_statut text)
returns void language plpgsql security definer set search_path = public as $$
begin
  if not public.boutique_has_role('{admin,cm}') then raise exception 'Réservé à l''équipe de vente.' using errcode = 'P0001'; end if;
  if p_statut not in ('active', 'annulee') then raise exception 'Statut inconnu.' using errcode = 'P0001'; end if;
  update public.boutique_cartes set statut = p_statut, activee_le = case when p_statut = 'active' then now() else activee_le end where id = p_id;
  insert into public.boutique_audit_log (actor, action, target, meta) values (auth.uid(), 'carte', p_id::text, jsonb_build_object('statut', p_statut));
end;
$$;

create or replace function public.boutique_mes_donnees()
returns jsonb language plpgsql security definer set search_path = public as $$
declare v_id uuid := public.boutique_mon_client();
begin
  return jsonb_build_object(
    'profil', (select to_jsonb(c) - 'id' - 'user_id' - 'referred_by' from public.boutique_customers c where id = v_id),
    'mesures', (select jsonb_agg(jsonb_build_object('date', created_at, 'cm', values_cm)) from public.boutique_measurements where customer_id = v_id),
    'points', (select jsonb_agg(jsonb_build_object('date', created_at, 'points', delta, 'motif', motif)) from public.boutique_points where customer_id = v_id),
    'commandes', (select jsonb_agg(jsonb_build_object('numero', o.number, 'date', o.created_at, 'statut', o.status, 'total', o.total_xof, 'livraison', o.shipping_address, 'note', o.notes,
      'pieces', (select jsonb_agg(jsonb_build_object('piece', l.title, 'taille', l.size, 'quantite', l.qty, 'prix', l.unit_price_xof)) from public.boutique_order_lines l where l.order_id = o.id)))
      from public.boutique_orders o where customer_id = v_id),
    'demandes', (select jsonb_agg(jsonb_build_object('date', created_at, 'taille', size)) from public.boutique_envies where customer_id = v_id));
end;
$$;

-- Effacer : tout ce qui est personnel disparaît. Le montant des ventes reste pour la comptabilité, sans nom.
create or replace function public.boutique_effacer_mes_donnees()
returns void language plpgsql security definer set search_path = public as $$
declare v_id uuid := public.boutique_mon_client();
begin
  if exists (select 1 from public.boutique_orders where customer_id = v_id and status in ('payee', 'en_preparation', 'expediee')) then
    raise exception 'Une commande est en cours. Tes données pourront être effacées après la livraison.' using errcode = 'P0001';
  end if;
  update public.boutique_orders set shipping_address = null, notes = null where customer_id = v_id;
  update public.boutique_order_lines l set prenom_ohaso = null from public.boutique_orders o where o.id = l.order_id and o.customer_id = v_id;
  delete from public.boutique_measurements where customer_id = v_id;
  delete from public.boutique_points where customer_id = v_id;
  delete from public.boutique_envies where customer_id = v_id;
  update public.boutique_cartes set prenom = 'effacé', statut = 'annulee' where customer_id = v_id;
  update public.boutique_customers set referred_by = null where referred_by = v_id;
  update public.boutique_customers set user_id = null, full_name = 'Client effacé', phone = null, email = null, archetype_slug = null,
    consent_profile = false, consent_marketing = false, consent_marketing_at = null, referral_code = null, referred_by = null where id = v_id;
end;
$$;

-- Un lien suivi : on compte le clic et on dit où aller.
create or replace function public.boutique_lien(p_code text)
returns text language plpgsql security definer set search_path = public as $$
declare v text;
begin
  update public.boutique_liens set clics = clics + 1 where code = lower(p_code) returning destination into v;
  return v;
end;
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
    'commandes', coalesce((select jsonb_agg(jsonb_build_object('numero', o.number, 'statut', o.status, 'total', o.total_xof, 'date', o.created_at,
        'pieces', (select jsonb_agg(jsonb_build_object('titre', l.title, 'taille', l.size, 'qty', l.qty, 'image', p.images[1])) from public.boutique_order_lines l left join public.boutique_products p on p.id = l.product_id where l.order_id = o.id)) order by o.created_at desc)
      from public.boutique_orders o where o.customer_id = v_id), '[]'::jsonb),
    'cartes', coalesce((select jsonb_agg(jsonb_build_object('numero', numero, 'montant', montant_xof, 'prenom', prenom, 'statut', statut) order by created_at desc) from public.boutique_cartes where customer_id = v_id), '[]'::jsonb),
    'mesures', (select values_cm from public.boutique_measurements where customer_id = v_id order by created_at desc limit 1),
    'mesuresDate', (select created_at from public.boutique_measurements where customer_id = v_id order by created_at desc limit 1));
end;
$$;

-- 13 bis. Points et mesures : on ferme deux portes laissées ouvertes ----------------------------------------------------------------------
-- Avant, n'importe quel nom de jeu donnait des points : quelqu'un pouvait en inventer cent par jour.
create or replace function public.boutique_jeu_gagne(p_jeu text)
returns int language plpgsql security definer set search_path = public as $$
declare v_id uuid; v_pts int := public.boutique_reglage('points_jeu_par_jour'); v_n int;
begin
  if p_jeu is null or p_jeu not in ('sors-de-ta-case') then raise exception 'Jeu inconnu.' using errcode = 'P0001'; end if;
  v_id := public.boutique_mon_client();
  insert into public.boutique_points (customer_id, delta, motif, ref)
  values (v_id, v_pts, 'jeu', p_jeu || ':' || to_char(now() at time zone 'Africa/Dakar', 'YYYY-MM-DD'))
  on conflict do nothing;
  get diagnostics v_n = row_count;
  return case when v_n = 1 then v_pts else 0 end;
end;
$$;
-- Les mesures n'acceptent que des mesures.
alter table public.boutique_measurements add constraint boutique_mesures_connues check (
  jsonb_typeof(values_cm) = 'object' and values_cm - '{poitrine,taille,hanches,epaules,bras,hauteur,cou,cuisse,entrejambe,poids}'::text[] = '{}'::jsonb);

-- 14. L'équipe ----------------------------------------------------------------------------------------------------------------------------------
create or replace function public.boutique_inviter(p_email text, p_role public.boutique_staff_role, p_nom text)
returns text language plpgsql security definer set search_path = public as $$
declare v_user uuid; v_email text := lower(btrim(coalesce(p_email, '')));
begin
  if not public.boutique_has_role('{admin}') then raise exception 'Réservé à l''admin.' using errcode = 'P0001'; end if;
  if v_email !~ '^[^@\s]+@[^@\s]+\.[^@\s]+$' then raise exception 'Adresse mail invalide.' using errcode = 'P0001'; end if;
  if length(btrim(coalesce(p_nom, ''))) < 2 then raise exception 'Écris le nom de la personne.' using errcode = 'P0001'; end if;
  select id into v_user from auth.users where lower(email) = v_email and email_confirmed_at is not null;
  if v_user = auth.uid() then raise exception 'Tu ne peux pas changer ton propre rôle.' using errcode = 'P0001'; end if;
  if v_user is not null then
    insert into public.boutique_staff (user_id, role, display_name, created_by) values (v_user, p_role, btrim(p_nom), auth.uid())
    on conflict (user_id) do update set role = excluded.role, display_name = excluded.display_name, active = true;
    delete from public.boutique_invitations where email = v_email;
  else
    insert into public.boutique_invitations (email, role, nom, created_by) values (v_email, p_role, btrim(p_nom), auth.uid())
    on conflict (email) do update set role = excluded.role, nom = excluded.nom, expire_le = now() + interval '60 days', utilisee_le = null;
  end if;
  insert into public.boutique_audit_log (actor, action, target, meta) values (auth.uid(), 'inviter', v_email, jsonb_build_object('role', p_role));
  return case when v_user is null then 'invite' else 'nomme' end;
end;
$$;
drop function public.boutique_nommer(text, public.boutique_staff_role, text);

create or replace function public.boutique_mon_role()
returns jsonb language plpgsql security definer set search_path = public as $$
declare v_inv public.boutique_invitations%rowtype;
begin
  if auth.uid() is null then return jsonb_build_object('role', null, 'nom', null, 'aal', 'aal1'); end if;
  if not exists (select 1 from public.boutique_staff where user_id = auth.uid()) then
    select i.* into v_inv from public.boutique_invitations i join auth.users u on lower(u.email) = i.email
      where u.id = auth.uid() and u.email_confirmed_at is not null and i.utilisee_le is null and i.expire_le > now();
    if v_inv.email is not null then
      insert into public.boutique_staff (user_id, role, display_name, created_by) values (auth.uid(), v_inv.role, v_inv.nom, v_inv.created_by);
      update public.boutique_invitations set utilisee_le = now() where email = v_inv.email;
      insert into public.boutique_audit_log (actor, action, target, meta) values (auth.uid(), 'invitation_acceptee', v_inv.email, jsonb_build_object('role', v_inv.role));
    end if;
  end if;
  return jsonb_build_object(
    'role', (select role from public.boutique_staff where user_id = auth.uid() and active),
    'nom', (select display_name from public.boutique_staff where user_id = auth.uid() and active),
    'aal', coalesce(auth.jwt() ->> 'aal', 'aal1'));
end;
$$;

create or replace function public.boutique_retirer(p_user uuid)
returns void language plpgsql security definer set search_path = public as $$
begin
  if not public.boutique_has_role('{admin}') then raise exception 'Réservé à l''admin.' using errcode = 'P0001'; end if;
  if p_user = auth.uid() then raise exception 'Tu ne peux pas retirer ton propre accès.' using errcode = 'P0001'; end if;
  update public.boutique_staff set active = false where user_id = p_user;
  insert into public.boutique_audit_log (actor, action, target)
  values (auth.uid(), 'retirer', (select display_name from public.boutique_staff where user_id = p_user));
end;
$$;
-- L'équipe se gère par les fonctions seulement.
drop policy "equipe geree par l'admin" on public.boutique_staff;

create or replace function public.boutique_corriger_points(p_client uuid, p_points int, p_raison text)
returns void language plpgsql security definer set search_path = public as $$
begin
  if not public.boutique_has_role('{admin}') then raise exception 'Réservé à l''admin.' using errcode = 'P0001'; end if;
  if p_points is null or p_points = 0 or abs(p_points) > 10000 then raise exception 'Nombre de points invalide.' using errcode = 'P0001'; end if;
  if length(btrim(coalesce(p_raison, ''))) < 3 then raise exception 'Écris la raison.' using errcode = 'P0001'; end if;
  insert into public.boutique_points (customer_id, delta, motif, ref) values (p_client, p_points, 'correction', btrim(p_raison) || ':' || extract(epoch from clock_timestamp())::bigint);
  insert into public.boutique_audit_log (actor, action, target, meta)
  values (auth.uid(), 'points', p_client::text, jsonb_build_object('points', p_points, 'raison', left(p_raison, 200)));
end;
$$;

create or replace function public.boutique_clients(p_recherche text default '')
returns jsonb language plpgsql stable security definer set search_path = public as $$
declare v_paye public.boutique_order_status[] := '{payee,en_preparation,expediee,livree}'; v_q text := '%' || btrim(coalesce(p_recherche, '')) || '%';
begin
  if not public.boutique_has_role('{admin,cm}') then raise exception 'Réservé à l''équipe de vente.' using errcode = 'P0001'; end if;
  return coalesce((select jsonb_agg(t order by t."derniere" desc nulls last, t."inscrit" desc) from (
    select c.id, c.full_name as nom, c.phone as telephone, c.email, c.archetype_slug as archetype, c.consent_marketing as messages, c.user_id is not null as compte,
      c.created_at as inscrit, o.nb as commandes, o.total, o.derniere, public.boutique_solde(c.id) as points,
      (select jsonb_build_object('cm', m.values_cm, 'date', m.created_at) from public.boutique_measurements m where m.customer_id = c.id order by m.created_at desc limit 1) as mesures,
      (select string_agg(distinct l.size, ', ') from public.boutique_order_lines l join public.boutique_orders x on x.id = l.order_id where x.customer_id = c.id and x.status = any(v_paye)) as tailles,
      case when coalesce(o.nb, 0) = 0 then 'curieux' when o.derniere < now() - interval '6 months' then 'endormi' when o.nb >= 3 then 'fidele' when o.nb = 1 then 'nouveau' else 'regulier' end as groupe
    from public.boutique_customers c
    left join lateral (select count(*)::int as nb, coalesce(sum(total_xof), 0)::int as total, max(created_at) as derniere from public.boutique_orders where customer_id = c.id and status = any(v_paye)) o on true
    where c.full_name <> 'Client effacé' and (c.full_name ilike v_q or coalesce(c.phone, '') ilike v_q or coalesce(c.email, '') ilike v_q)
    limit 1000) t), '[]'::jsonb);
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

-- 14 bis. Les lectures : un seul aller retour par écran -------------------------------------------------------------------------------------------
-- Le catalogue public. La fonction n'a aucun droit de plus que la personne qui l'appelle : la sécurité par ligne s'applique.
create or replace function public.boutique_catalogue()
returns jsonb language sql stable security invoker set search_path = public as $$
  select jsonb_build_object(
    'chapters', coalesce((select jsonb_agg(jsonb_build_object('id', id, 'slug', slug, 'position', position, 'name', name, 'meaning', meaning, 'story', story,
      'accroche', accroche, 'couleur', couleur, 'cover', cover, 'coverPortrait', cover_portrait, 'gallery', gallery, 'opensAt', opens_at, 'isCurrent', is_current) order by position)
      from public.boutique_chapters where visible), '[]'::jsonb),
    'archetypes', coalesce((select jsonb_agg(jsonb_build_object('slug', slug, 'name', name, 'meaning', meaning, 'story', story, 'wears', wears, 'forWhom', for_whom,
      'released', released, 'modelPath', model_path, 'coverPath', cover_path) order by name) from public.boutique_archetypes), '[]'::jsonb),
    'products', coalesce((select jsonb_agg(jsonb_build_object('slug', p.slug, 'chapterId', p.chapter_id, 'archetypeSlug', p.archetype_slug, 'name', p.name,
      'description', p.description, 'material', p.material, 'images', p.images, 'sizes', p.sizes, 'madeToOrder', p.made_to_order, 'surMesure', p.sur_mesure, 'prenomOhaso', p.prenom_ohaso,
      'variants', coalesce((select jsonb_agg(jsonb_build_object('label', v.label, 'priceXof', v.price_xof, 'isDefault', v.is_default,
        'stock', coalesce((select jsonb_object_agg(s.size, case when s.qty = 0 then 'epuise' when s.qty <= 2 then 'dernieres' else 'stock' end) from public.boutique_stock s where s.variant_id = v.id), '{}'::jsonb)) order by v.position, v.label)
        from public.boutique_variants v where v.product_id = p.id), '[]'::jsonb)) order by p.position, p.name)
      from public.boutique_products p where p.published), '[]'::jsonb),
    'textes', coalesce((select jsonb_object_agg(cle, valeur) from public.boutique_textes), '{}'::jsonb),
    'reglages', coalesce((select jsonb_object_agg(cle, valeur) from public.boutique_reglages), '{}'::jsonb),
    'zones', coalesce((select jsonb_agg(jsonb_build_object('id', id, 'nom', nom, 'prixXof', prix_xof, 'delai', delai) order by position) from public.boutique_zones where actif), '[]'::jsonb));
$$;

-- Tout ce que l'équipe de vente peut modifier.
create or replace function public.boutique_atelier()
returns jsonb language plpgsql stable security definer set search_path = public as $$
begin
  if not public.boutique_has_role('{admin,cm,compta}') then raise exception 'Réservé à l''équipe.' using errcode = 'P0001'; end if;
  return jsonb_build_object(
    'chapitres', (select coalesce(jsonb_agg(to_jsonb(c) order by c.position), '[]'::jsonb) from public.boutique_chapters c),
    'archetypes', (select coalesce(jsonb_agg(to_jsonb(a) order by a.name), '[]'::jsonb) from public.boutique_archetypes a),
    'pieces', (select coalesce(jsonb_agg(to_jsonb(p) || jsonb_build_object(
        'variantes', (select coalesce(jsonb_agg(to_jsonb(v) || jsonb_build_object('stock', (select coalesce(jsonb_agg(jsonb_build_object('size', s.size, 'qty', s.qty, 'alert_below', s.alert_below)), '[]'::jsonb) from public.boutique_stock s where s.variant_id = v.id)) order by v.position, v.label), '[]'::jsonb) from public.boutique_variants v where v.product_id = p.id),
        'envies', (select count(*) from public.boutique_envies e where e.product_id = p.id and not e.prevenu),
        'vendue', exists (select 1 from public.boutique_order_lines l where l.product_id = p.id)) order by p.position, p.name), '[]'::jsonb) from public.boutique_products p),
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

create or replace function public.boutique_commandes(p_debut timestamptz default null, p_fin timestamptz default null)
returns jsonb language plpgsql stable security definer set search_path = public as $$
begin
  if not public.boutique_has_role('{admin,cm,compta}') then raise exception 'Réservé à l''équipe.' using errcode = 'P0001'; end if;
  return jsonb_build_object(
    'commandes', coalesce((select jsonb_agg(t order by t.created_at desc) from (
      select o.id, o.number, o.status, o.subtotal_xof, o.discount_xof, o.shipping_xof, o.total_xof, o.promo_code, o.shipping_zone, o.shipping_address, o.payment_method, o.notes, o.source, o.created_at,
        c.full_name as client, c.phone as telephone,
        (select coalesce(jsonb_agg(jsonb_build_object('titre', l.title, 'taille', l.size, 'qty', l.qty, 'prix', l.unit_price_xof, 'surMesure', l.sur_mesure, 'prenom', l.prenom_ohaso, 'image', p.images[1])), '[]'::jsonb) from public.boutique_order_lines l left join public.boutique_products p on p.id = l.product_id where l.order_id = o.id) as lignes,
        (select coalesce(jsonb_agg(jsonb_build_object('moyen', y.provider, 'ref', y.provider_ref, 'montant', y.amount_xof, 'frais', y.fee_xof, 'date', y.received_at)), '[]'::jsonb) from public.boutique_payments y where y.order_id = o.id) as paiements,
        case when public.boutique_has_role('{admin,cm}') then (select m.values_cm from public.boutique_measurements m where m.customer_id = o.customer_id order by m.created_at desc limit 1) end as mesures
      from public.boutique_orders o left join public.boutique_customers c on c.id = o.customer_id
      where (p_debut is null or o.created_at >= p_debut) and (p_fin is null or o.created_at < p_fin)
      order by o.created_at desc limit 1000) t), '[]'::jsonb),
    'depenses', case when public.boutique_has_role('{admin,compta}') then coalesce((select jsonb_agg(to_jsonb(e) order by e.spent_on desc) from public.boutique_expenses e
      where (p_debut is null or e.spent_on >= p_debut::date) and (p_fin is null or e.spent_on < p_fin::date)), '[]'::jsonb) else '[]'::jsonb end);
end;
$$;

-- 15. Le journal : chaque modification de l'équipe laisse une trace ----------------------------------------------------------------------------------
create or replace function public.boutique_tracer()
returns trigger language plpgsql security definer set search_path = public as $$
declare v_new jsonb := case when tg_op <> 'DELETE' then to_jsonb(new) end; v_old jsonb := case when tg_op <> 'INSERT' then to_jsonb(old) end; v_ligne jsonb := coalesce(v_new, v_old); v_meta jsonb;
begin
  if auth.uid() is null then return coalesce(new, old); end if;
  if tg_op = 'UPDATE' then
    select jsonb_object_agg(k, jsonb_build_object('avant', left(v_old ->> k, 200), 'apres', left(v_new ->> k, 200))) into v_meta
    from jsonb_object_keys(v_new) k where v_new -> k is distinct from v_old -> k and k not in ('updated_at', 'clics', 'usages');
    if v_meta is null then return new; end if;
  end if;
  insert into public.boutique_audit_log (actor, action, target, meta)
  values (auth.uid(), replace(tg_table_name, 'boutique_', '') || ':' || lower(tg_op),
    coalesce(v_ligne ->> 'name', v_ligne ->> 'nom', v_ligne ->> 'slug', v_ligne ->> 'cle', v_ligne ->> 'code', v_ligne ->> 'label',
      (select p.name || ' ' || (v_ligne ->> 'size') from public.boutique_variants v join public.boutique_products p on p.id = v.product_id where v.id::text = v_ligne ->> 'variant_id'), v_ligne ->> 'id'), v_meta);
  return coalesce(new, old);
end;
$$;
do $$
declare t text;
begin
  foreach t in array array['chapters', 'archetypes', 'products', 'variants', 'stock', 'zones', 'promos', 'liens', 'textes', 'reglages', 'expenses', 'fabrics'] loop
    execute format('create trigger boutique_trace after insert or update or delete on public.boutique_%s for each row execute function public.boutique_tracer()', t);
  end loop;
end $$;

-- 16. Droits de l'API : le strict nécessaire --------------------------------------------------------------------------------------------------------------
grant select on public.boutique_textes, public.boutique_zones to anon, authenticated;
grant select on public.boutique_promos, public.boutique_liens, public.boutique_envies, public.boutique_cartes, public.boutique_invitations to authenticated;
grant insert, update, delete on public.boutique_zones, public.boutique_promos, public.boutique_liens to authenticated;
grant update on public.boutique_textes to authenticated;
grant update (prevenu) on public.boutique_envies to authenticated;
grant insert on public.boutique_chapters to authenticated;
grant delete on public.boutique_stock, public.boutique_variants, public.boutique_products, public.boutique_expenses, public.boutique_invitations to authenticated;

-- Un client ne change son profil que par la fonction prévue : plus d'écriture directe.
revoke update on public.boutique_customers from authenticated;
revoke insert on public.boutique_measurements from authenticated;

do $$
declare f record;
begin
  for f in select p.oid::regprocedure as sig, p.proname from pg_proc p join pg_namespace n on n.oid = p.pronamespace where n.nspname = 'public' and p.proname like 'boutique\_%' loop
    execute format('revoke all on function %s from public, anon, authenticated', f.sig);
    if f.proname in ('boutique_has_role', 'boutique_chapitre_ouvert', 'boutique_avance_heures', 'boutique_photo_valable', 'boutique_photos_valables',
      'boutique_catalogue', 'boutique_devis', 'boutique_passer_commande', 'boutique_je_la_veux', 'boutique_lien') then
      execute format('grant execute on function %s to anon, authenticated', f.sig);
    elsif f.proname in ('boutique_mon_client', 'boutique_mon_compte', 'boutique_mon_compte_maj', 'boutique_jeu_gagne', 'boutique_nom_ohaso', 'boutique_demander_carte',
      'boutique_mes_donnees', 'boutique_effacer_mes_donnees', 'boutique_mon_role', 'boutique_inviter', 'boutique_retirer', 'boutique_corriger_points', 'boutique_clients',
      'boutique_tableau', 'boutique_atelier', 'boutique_commandes', 'boutique_commande_suivre', 'boutique_livraison_fixer', 'boutique_encaisser', 'boutique_carte_statut') then
      execute format('grant execute on function %s to authenticated', f.sig);
    end if;
  end loop;
end $$;
