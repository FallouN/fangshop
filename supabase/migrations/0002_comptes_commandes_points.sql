-- Boutique FANG : comptes, équipe, commandes, points
-- Tout ce qui touche à l'argent, aux points et aux rôles se décide ici, jamais dans le navigateur.

-- L'équipe n'a ses droits qu'après la double authentification (aal2).
create or replace function public.boutique_has_role(roles public.boutique_staff_role[])
returns boolean
language sql stable security definer set search_path = public as $$
  select coalesce(auth.jwt() ->> 'aal', '') = 'aal2' and exists (
    select 1 from public.boutique_staff s
    where s.user_id = auth.uid() and s.active and s.role = any(roles)
  );
$$;

-- Réglages modifiables par l'admin -----------------------------------------------
create table public.boutique_reglages (
  cle text primary key,
  valeur int not null,
  libelle text not null
);
alter table public.boutique_reglages enable row level security;
create policy "reglages lisibles" on public.boutique_reglages for select using (true);
create policy "reglages admin" on public.boutique_reglages for all using (public.boutique_has_role('{admin}')) with check (public.boutique_has_role('{admin}'));

insert into public.boutique_reglages (cle, valeur, libelle) values
  ('points_par_1000_fcfa', 1, 'Points gagnés pour 1 000 FCFA d''achat payé'),
  ('valeur_point_fcfa', 50, 'Valeur d''un point en réduction (FCFA)'),
  ('reduction_max_pourcent', 30, 'Part maximale d''une commande payable en points (%)'),
  ('points_jeu_par_jour', 5, 'Points par jeu gagné, une fois par jour et par jeu'),
  ('points_parrainage', 50, 'Points pour le parrain au premier achat payé du filleul'),
  ('seuil_drops', 100, 'Points cumulés pour voir les drops en avance'),
  ('cout_nom_ohaso', 200, 'Points pour un nom en Ohaso offert sur une pièce');

create or replace function public.boutique_reglage(p_cle text)
returns int language sql stable security definer set search_path = public as $$
  select valeur from public.boutique_reglages where cle = p_cle;
$$;

-- Clients : code de parrainage --------------------------------------------------
alter table public.boutique_customers
  add column referral_code text unique default upper(substr(md5(gen_random_uuid()::text), 1, 6)),
  add column referred_by uuid references public.boutique_customers(id);

-- Points : un journal, le solde est la somme -------------------------------------
create table public.boutique_points (
  id bigint generated always as identity primary key,
  customer_id uuid not null references public.boutique_customers(id) on delete cascade,
  delta int not null,
  motif text not null check (motif in ('achat', 'jeu', 'parrainage', 'reduction', 'nom_ohaso', 'annulation', 'correction')),
  ref text not null,
  created_at timestamptz not null default now(),
  unique (customer_id, motif, ref)
);
alter table public.boutique_points enable row level security;
create index on public.boutique_points (customer_id);
create policy "mes points" on public.boutique_points for select using (
  exists (select 1 from public.boutique_customers c where c.id = customer_id and c.user_id = auth.uid())
  or public.boutique_has_role('{admin,cm}')
);

create or replace function public.boutique_solde(p_customer uuid)
returns int language sql stable security definer set search_path = public as $$
  select coalesce(sum(delta), 0)::int from public.boutique_points where customer_id = p_customer;
$$;
revoke all on function public.boutique_solde(uuid) from public, anon, authenticated;

-- Mon compte ---------------------------------------------------------------------
create or replace function public.boutique_mon_client()
returns uuid language plpgsql security definer set search_path = public as $$
declare v_id uuid; v_email text; v_nom text;
begin
  if auth.uid() is null then
    raise exception 'Connecte toi pour continuer.' using errcode = 'P0001';
  end if;
  select id into v_id from public.boutique_customers where user_id = auth.uid();
  if v_id is null then
    select email, coalesce(raw_user_meta_data ->> 'nom', split_part(email, '@', 1))
      into v_email, v_nom from auth.users where id = auth.uid();
    insert into public.boutique_customers (user_id, full_name, email, consent_profile)
    values (auth.uid(), v_nom, v_email, true) returning id into v_id;
  end if;
  return v_id;
end;
$$;
revoke all on function public.boutique_mon_client() from public, anon;
grant execute on function public.boutique_mon_client() to authenticated;

create or replace function public.boutique_mon_compte()
returns jsonb language plpgsql security definer set search_path = public as $$
declare v_id uuid; v_c public.boutique_customers%rowtype; v_solde int; v_gagnes int;
begin
  v_id := public.boutique_mon_client();
  select * into v_c from public.boutique_customers where id = v_id;
  v_solde := public.boutique_solde(v_id);
  select coalesce(sum(delta), 0) into v_gagnes from public.boutique_points where customer_id = v_id and delta > 0;
  return jsonb_build_object(
    'nom', v_c.full_name, 'telephone', v_c.phone, 'email', v_c.email, 'archetype', v_c.archetype_slug,
    'messages', v_c.consent_marketing, 'code', v_c.referral_code, 'parraine', v_c.referred_by is not null,
    'points', v_solde, 'pointsGagnes', v_gagnes,
    'dropsEnAvance', v_gagnes >= public.boutique_reglage('seuil_drops'),
    'reglages', (select jsonb_object_agg(cle, valeur) from public.boutique_reglages),
    'historique', coalesce((select jsonb_agg(jsonb_build_object('delta', delta, 'motif', motif, 'date', created_at) order by created_at desc)
      from (select * from public.boutique_points where customer_id = v_id order by created_at desc limit 20) h), '[]'::jsonb),
    'commandes', coalesce((select jsonb_agg(jsonb_build_object('numero', number, 'statut', status, 'total', total_xof, 'date', created_at) order by created_at desc)
      from public.boutique_orders where customer_id = v_id), '[]'::jsonb),
    'mesures', (select values_cm from public.boutique_measurements where customer_id = v_id order by created_at desc limit 1)
  );
end;
$$;
revoke all on function public.boutique_mon_compte() from public, anon;
grant execute on function public.boutique_mon_compte() to authenticated;

create or replace function public.boutique_mon_compte_maj(p jsonb)
returns void language plpgsql security definer set search_path = public as $$
declare v_id uuid; v_parrain uuid; v_nom text := btrim(coalesce(p ->> 'nom', '')); v_tel text := btrim(coalesce(p ->> 'telephone', ''));
begin
  v_id := public.boutique_mon_client();
  if length(v_nom) < 2 or length(v_nom) > 80 then
    raise exception 'Ton nom est trop court.' using errcode = 'P0001';
  end if;
  if v_tel <> '' and v_tel !~ '^\+?[0-9 ]{8,16}$' then
    raise exception 'Numéro de téléphone invalide.' using errcode = 'P0001';
  end if;
  if p ? 'archetype' and p ->> 'archetype' is not null
     and not exists (select 1 from public.boutique_archetypes where slug = p ->> 'archetype' and released) then
    raise exception 'Archétype inconnu.' using errcode = 'P0001';
  end if;
  update public.boutique_customers set
    full_name = v_nom,
    phone = nullif(v_tel, ''),
    archetype_slug = case when p ? 'archetype' then p ->> 'archetype' else archetype_slug end,
    consent_marketing = coalesce((p ->> 'messages')::boolean, consent_marketing),
    consent_marketing_at = case when (p ->> 'messages')::boolean and not consent_marketing then now() else consent_marketing_at end
  where id = v_id;

  -- Le code d'un parrain ne s'ajoute qu'une fois, et jamais le sien.
  if coalesce(p ->> 'parrain', '') <> '' then
    select id into v_parrain from public.boutique_customers where referral_code = upper(btrim(p ->> 'parrain'));
    if v_parrain is null or v_parrain = v_id then
      raise exception 'Ce code de parrainage n''existe pas.' using errcode = 'P0001';
    end if;
    update public.boutique_customers set referred_by = v_parrain where id = v_id and referred_by is null;
  end if;

  if p ? 'mesures' and jsonb_typeof(p -> 'mesures') = 'object' then
    if exists (select 1 from jsonb_each(p -> 'mesures') e where jsonb_typeof(e.value) <> 'number' or (e.value)::numeric not between 20 and 250) then
      raise exception 'Une mesure n''est pas valable (en centimètres, entre 20 et 250).' using errcode = 'P0001';
    end if;
    insert into public.boutique_measurements (customer_id, values_cm) values (v_id, p -> 'mesures');
  end if;
end;
$$;
revoke all on function public.boutique_mon_compte_maj(jsonb) from public, anon;
grant execute on function public.boutique_mon_compte_maj(jsonb) to authenticated;

-- Jeux : des points une fois par jour et par jeu --------------------------------------
create or replace function public.boutique_jeu_gagne(p_jeu text)
returns int language plpgsql security definer set search_path = public as $$
declare v_id uuid; v_pts int := public.boutique_reglage('points_jeu_par_jour'); v_n int;
begin
  if p_jeu !~ '^[a-z0-9_-]{2,30}$' then
    raise exception 'Jeu inconnu.' using errcode = 'P0001';
  end if;
  v_id := public.boutique_mon_client();
  insert into public.boutique_points (customer_id, delta, motif, ref)
  values (v_id, v_pts, 'jeu', p_jeu || ':' || to_char(now() at time zone 'Africa/Dakar', 'YYYY-MM-DD'))
  on conflict do nothing;
  get diagnostics v_n = row_count;
  return case when v_n = 1 then v_pts else 0 end;
end;
$$;
revoke all on function public.boutique_jeu_gagne(text) from public, anon;
grant execute on function public.boutique_jeu_gagne(text) to authenticated;

-- Nom en Ohaso offert : on dépense des points, l'équipe le voit sur la commande suivante
create or replace function public.boutique_nom_ohaso(p_nom text)
returns int language plpgsql security definer set search_path = public as $$
declare v_id uuid; v_cout int := public.boutique_reglage('cout_nom_ohaso'); v_nom text := lower(btrim(coalesce(p_nom, '')));
begin
  if v_nom !~ '^[a-zàâäéèêëïîôöùûüç'' ]{2,20}$' then
    raise exception 'Écris un prénom de 2 à 20 lettres.' using errcode = 'P0001';
  end if;
  v_id := public.boutique_mon_client();
  perform 1 from public.boutique_customers where id = v_id for update;
  if public.boutique_solde(v_id) < v_cout then
    raise exception 'Il te faut % points pour ce cadeau.', v_cout using errcode = 'P0001';
  end if;
  insert into public.boutique_points (customer_id, delta, motif, ref)
  values (v_id, -v_cout, 'nom_ohaso', v_nom || ':' || extract(epoch from now())::bigint);
  return public.boutique_solde(v_id);
end;
$$;
revoke all on function public.boutique_nom_ohaso(text) from public, anon;
grant execute on function public.boutique_nom_ohaso(text) to authenticated;

-- Commande ---------------------------------------------------------------------------
create sequence if not exists public.boutique_order_seq start 1001;
revoke all on sequence public.boutique_order_seq from anon, authenticated;

create or replace function public.boutique_passer_commande(p_lines jsonb, p_client jsonb, p_conditions boolean, p_points int default 0)
returns jsonb
language plpgsql
security definer
set search_path = public
as $$
declare
  v_line jsonb;
  v_product public.boutique_products%rowtype;
  v_variant public.boutique_variants%rowtype;
  v_qty int;
  v_size text;
  v_subtotal int := 0;
  v_remise int := 0;
  v_points int := greatest(coalesce(p_points, 0), 0);
  v_customer uuid;
  v_order uuid;
  v_number text;
  v_nom text := btrim(coalesce(p_client ->> 'nom', ''));
  v_tel text := btrim(coalesce(p_client ->> 'telephone', ''));
  v_ville text := btrim(coalesce(p_client ->> 'ville', ''));
  v_note text := left(btrim(coalesce(p_client ->> 'note', '')), 500);
  v_out jsonb := '[]'::jsonb;
begin
  if p_conditions is distinct from true then
    raise exception 'Accepte les conditions de vente pour continuer.' using errcode = 'P0001';
  end if;
  if length(v_nom) < 2 or length(v_nom) > 80 then
    raise exception 'Ton nom est trop court.' using errcode = 'P0001';
  end if;
  if v_tel !~ '^\+?[0-9 ]{8,16}$' then
    raise exception 'Numéro de téléphone invalide.' using errcode = 'P0001';
  end if;
  if length(v_ville) < 2 or length(v_ville) > 80 then
    raise exception 'Indique ta ville.' using errcode = 'P0001';
  end if;
  if jsonb_typeof(p_lines) <> 'array' or jsonb_array_length(p_lines) = 0 then
    raise exception 'Ton panier est vide.' using errcode = 'P0001';
  end if;
  if jsonb_array_length(p_lines) > 30 then
    raise exception 'Le panier contient trop de lignes.' using errcode = 'P0001';
  end if;

  for v_line in select * from jsonb_array_elements(p_lines) loop
    select * into v_product from public.boutique_products where slug = v_line ->> 'slug' and published;
    if not found then
      raise exception 'Une pièce de ton panier n''est plus en vente. Retire la puis réessaie.' using errcode = 'P0001';
    end if;
    select * into v_variant from public.boutique_variants where product_id = v_product.id and label = v_line ->> 'variant';
    if not found then
      raise exception 'La version choisie pour % n''existe plus.', v_product.name using errcode = 'P0001';
    end if;
    v_size := v_line ->> 'size';
    if v_size is null or not (v_size = any(v_product.sizes)) then
      raise exception 'Choisis une taille pour %.', v_product.name using errcode = 'P0001';
    end if;
    begin
      v_qty := (v_line ->> 'qty')::int;
    exception when others then
      raise exception 'Quantité invalide.' using errcode = 'P0001';
    end;
    if v_qty is null or v_qty < 1 or v_qty > 20 then
      raise exception 'Pas plus de 20 pièces identiques par commande.' using errcode = 'P0001';
    end if;
    v_subtotal := v_subtotal + v_variant.price_xof * v_qty;
    v_out := v_out || jsonb_build_object('slug', v_product.slug, 'name', v_product.name, 'variant', v_variant.label,
      'size', v_size, 'qty', v_qty, 'unitPriceXof', v_variant.price_xof, 'lineTotalXof', v_variant.price_xof * v_qty,
      'product_id', v_product.id, 'variant_id', v_variant.id);
  end loop;

  -- Client : le compte connecté, sinon un client invité retrouvé par téléphone
  if auth.uid() is not null then
    v_customer := public.boutique_mon_client();
    update public.boutique_customers set phone = coalesce(phone, v_tel) where id = v_customer;
  else
    if v_points > 0 then
      raise exception 'Connecte toi pour utiliser tes points.' using errcode = 'P0001';
    end if;
    select id into v_customer from public.boutique_customers where phone = v_tel and user_id is null limit 1;
    if v_customer is null then
      insert into public.boutique_customers (full_name, phone, consent_profile)
      values (v_nom, v_tel, false) returning id into v_customer;
    end if;
  end if;

  -- Points utilisés en réduction, plafonnés par le réglage
  if v_points > 0 then
    perform 1 from public.boutique_customers where id = v_customer for update;
    if v_points > public.boutique_solde(v_customer) then
      raise exception 'Tu n''as pas assez de points.' using errcode = 'P0001';
    end if;
    v_points := least(v_points, (v_subtotal * public.boutique_reglage('reduction_max_pourcent') / 100) / public.boutique_reglage('valeur_point_fcfa'));
    v_remise := v_points * public.boutique_reglage('valeur_point_fcfa');
  end if;

  v_number := 'FANG-' || nextval('public.boutique_order_seq');
  insert into public.boutique_orders (number, customer_id, subtotal_xof, discount_xof, total_xof, shipping_address, payment_method, terms_accepted_at, notes)
  values (v_number, v_customer, v_subtotal, v_remise, v_subtotal - v_remise, jsonb_build_object('ville', v_ville), 'whatsapp', now(), nullif(v_note, ''))
  returning id into v_order;

  insert into public.boutique_order_lines (order_id, product_id, variant_id, title, size, qty, unit_price_xof)
  select v_order, (l ->> 'product_id')::uuid, (l ->> 'variant_id')::uuid, l ->> 'name', l ->> 'size', (l ->> 'qty')::int, (l ->> 'unitPriceXof')::int
  from jsonb_array_elements(v_out) l;

  if v_points > 0 then
    insert into public.boutique_points (customer_id, delta, motif, ref) values (v_customer, -v_points, 'reduction', v_number);
  end if;

  return jsonb_build_object('number', v_number, 'subtotalXof', v_subtotal, 'discountXof', v_remise, 'totalXof', v_subtotal - v_remise,
    'lines', (select jsonb_agg(l - 'product_id' - 'variant_id') from jsonb_array_elements(v_out) l));
end;
$$;
revoke all on function public.boutique_passer_commande(jsonb, jsonb, boolean, int) from public;
grant execute on function public.boutique_passer_commande(jsonb, jsonb, boolean, int) to anon, authenticated;

-- Quand l'équipe change le statut d'une commande : points et journal ---------------------
create or replace function public.boutique_commande_statut()
returns trigger language plpgsql security definer set search_path = public as $$
declare v_parrain uuid; v_premiere boolean;
begin
  if new.status = old.status then return new; end if;

  if new.status in ('payee', 'en_preparation', 'expediee', 'livree') and old.status not in ('payee', 'en_preparation', 'expediee', 'livree') then
    insert into public.boutique_points (customer_id, delta, motif, ref)
    values (new.customer_id, (new.total_xof / 1000) * public.boutique_reglage('points_par_1000_fcfa'), 'achat', new.number)
    on conflict do nothing;
    select referred_by into v_parrain from public.boutique_customers where id = new.customer_id;
    select not exists (select 1 from public.boutique_orders o where o.customer_id = new.customer_id and o.id <> new.id
      and o.status in ('payee', 'en_preparation', 'expediee', 'livree')) into v_premiere;
    if v_parrain is not null and v_premiere then
      insert into public.boutique_points (customer_id, delta, motif, ref)
      values (v_parrain, public.boutique_reglage('points_parrainage'), 'parrainage', new.number)
      on conflict do nothing;
    end if;
  elsif new.status in ('annulee', 'remboursee') then
    -- On retire les points gagnés et on rend les points dépensés sur cette commande.
    insert into public.boutique_points (customer_id, delta, motif, ref)
    select customer_id, -delta, 'annulation', motif || ':' || ref from public.boutique_points
    where ref = new.number and motif in ('achat', 'parrainage', 'reduction')
    on conflict do nothing;
  end if;

  insert into public.boutique_audit_log (actor, action, target, meta)
  values (auth.uid(), 'commande_statut', new.number, jsonb_build_object('avant', old.status, 'apres', new.status));
  return new;
end;
$$;
create trigger boutique_commande_statut after update of status on public.boutique_orders
  for each row execute function public.boutique_commande_statut();

-- L'équipe ---------------------------------------------------------------------------
create or replace function public.boutique_mon_role()
returns jsonb language sql stable security definer set search_path = public as $$
  select jsonb_build_object(
    'role', (select role from public.boutique_staff where user_id = auth.uid() and active),
    'nom', (select display_name from public.boutique_staff where user_id = auth.uid() and active),
    'aal', coalesce(auth.jwt() ->> 'aal', 'aal1'));
$$;
revoke all on function public.boutique_mon_role() from public, anon;
grant execute on function public.boutique_mon_role() to authenticated;

create or replace function public.boutique_nommer(p_email text, p_role public.boutique_staff_role, p_nom text)
returns void language plpgsql security definer set search_path = public as $$
declare v_user uuid;
begin
  if not public.boutique_has_role('{admin}') then
    raise exception 'Réservé à l''admin.' using errcode = 'P0001';
  end if;
  select id into v_user from auth.users where lower(email) = lower(btrim(p_email));
  if v_user is null then
    raise exception 'Cette personne doit d''abord créer son compte sur la boutique.' using errcode = 'P0001';
  end if;
  insert into public.boutique_staff (user_id, role, display_name, created_by)
  values (v_user, p_role, btrim(p_nom), auth.uid())
  on conflict (user_id) do update set role = excluded.role, display_name = excluded.display_name, active = true;
  insert into public.boutique_audit_log (actor, action, target, meta)
  values (auth.uid(), 'nommer', p_email, jsonb_build_object('role', p_role));
end;
$$;
revoke all on function public.boutique_nommer(text, public.boutique_staff_role, text) from public, anon;
grant execute on function public.boutique_nommer(text, public.boutique_staff_role, text) to authenticated;

create or replace function public.boutique_retirer(p_user uuid)
returns void language plpgsql security definer set search_path = public as $$
begin
  if not public.boutique_has_role('{admin}') then
    raise exception 'Réservé à l''admin.' using errcode = 'P0001';
  end if;
  if p_user = auth.uid() then
    raise exception 'Tu ne peux pas retirer ton propre accès.' using errcode = 'P0001';
  end if;
  update public.boutique_staff set active = false where user_id = p_user;
  insert into public.boutique_audit_log (actor, action, target) values (auth.uid(), 'retirer', p_user::text);
end;
$$;
revoke all on function public.boutique_retirer(uuid) from public, anon;
grant execute on function public.boutique_retirer(uuid) to authenticated;

create or replace function public.boutique_tableau()
returns jsonb language plpgsql stable security definer set search_path = public as $$
declare v_paye public.boutique_order_status[] := '{payee,en_preparation,expediee,livree}';
begin
  if not public.boutique_has_role('{admin,cm,compta}') then
    raise exception 'Réservé à l''équipe.' using errcode = 'P0001';
  end if;
  return jsonb_build_object(
    'jour', (select coalesce(sum(total_xof), 0) from public.boutique_orders where status = any(v_paye) and created_at >= date_trunc('day', now())),
    'semaine', (select coalesce(sum(total_xof), 0) from public.boutique_orders where status = any(v_paye) and created_at >= now() - interval '7 days'),
    'mois', (select coalesce(sum(total_xof), 0) from public.boutique_orders where status = any(v_paye) and created_at >= date_trunc('month', now())),
    'panierMoyen', (select coalesce(avg(total_xof), 0)::int from public.boutique_orders where status = any(v_paye)),
    'enAttente', (select count(*) from public.boutique_orders where status = 'en_attente'),
    'aPreparer', (select count(*) from public.boutique_orders where status = 'payee'),
    'clients', (select count(*) from public.boutique_customers),
    'top', coalesce((select jsonb_agg(t) from (
      select l.title as nom, sum(l.qty) as qte from public.boutique_order_lines l join public.boutique_orders o on o.id = l.order_id
      where o.status = any(v_paye) group by l.title order by 2 desc limit 5) t), '[]'::jsonb)
  );
end;
$$;
revoke all on function public.boutique_tableau() from public, anon;
grant execute on function public.boutique_tableau() to authenticated;
