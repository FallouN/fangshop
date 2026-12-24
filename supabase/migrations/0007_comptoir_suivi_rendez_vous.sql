-- Boutique FANG : la fiche de mesures complète, la vente au comptoir, le suivi de commande, les rendez-vous, les retouches et échanges.
-- Rien n'est supprimé : des colonnes et des tables en plus, et des fonctions qui en savent un peu plus.

-- 1. Mesures ------------------------------------------------------------------------------------------------
create or replace function public.boutique_mesures_valables(p jsonb)
returns boolean language sql immutable set search_path = '' as $$
  select case when jsonb_typeof(p) is distinct from 'object' then false else not exists (
    select 1 from jsonb_each(p) e where not (e.key = any('{poitrine,taille,hanches,hauteur,longueur,cou,epaules,carrure_devant,carrure_dos,sous_poitrine,hauteur_poitrine,ecart_poitrine,taille_devant,taille_dos,bras,tour_bras,poignet,assise,cote,entrejambe,cuisse,genou,cheville,poids}'::text[]))
      or case when jsonb_typeof(e.value) = 'number' then (e.value)::numeric not between 5 and 250 else true end) end;
$$;
alter table public.boutique_measurements drop constraint boutique_mesures_connues,
  add constraint boutique_mesures_connues check (public.boutique_mesures_valables(values_cm));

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
    if exists (select 1 from jsonb_each(p -> 'mesures') e where jsonb_typeof(e.value) <> 'number' or (e.value)::numeric not between 5 and 250) then
      raise exception 'Une mesure n''est pas valable (en centimètres, entre 5 et 250).' using errcode = 'P0001';
    end if;
    insert into public.boutique_measurements (customer_id, values_cm) values (v_id, p -> 'mesures');
  end if;
end;
$$;

-- Un même numéro s'écrit de plusieurs façons : on compare toujours la forme complète.
create or replace function public.boutique_tel(p text)
returns text language sql immutable set search_path = '' as $$
  select case when n ~ '^[37][0-9]{8}$' then '221' || n else nullif(n, '') end from (select regexp_replace(regexp_replace(coalesce(p, ''), '\D', '', 'g'), '^00', '') n) x;
$$;
create index on public.boutique_customers (public.boutique_tel(phone));

-- La fiche d'une personne qui se tient devant l'équipe : son compte d'abord, sinon sa fiche sans compte, sinon une nouvelle.
create or replace function public.boutique_client_ajouter(p_nom text, p_telephone text)
returns uuid language plpgsql security definer set search_path = public as $$
declare v_id uuid; v_nom text := btrim(coalesce(p_nom, '')); v_tel text := regexp_replace(btrim(coalesce(p_telephone, '')), '\s+', ' ', 'g');
begin
  if not public.boutique_has_role('{admin,cm}') then raise exception 'Réservé à l''équipe de vente.' using errcode = 'P0001'; end if;
  if v_tel !~ '^\+?[0-9 ]{8,20}$' then raise exception 'Numéro de téléphone invalide.' using errcode = 'P0001'; end if;
  select id into v_id from public.boutique_customers where public.boutique_tel(phone) = public.boutique_tel(v_tel) order by user_id is null, created_at limit 1;
  if v_id is null then
    if length(v_nom) not between 2 and 80 then raise exception 'Écris le nom de la personne.' using errcode = 'P0001'; end if;
    insert into public.boutique_customers (full_name, phone, consent_profile) values (v_nom, v_tel, false) returning id into v_id;
  end if;
  return v_id;
end;
$$;
create or replace function public.boutique_mesures_noter(p_client uuid, p_mesures jsonb)
returns void language plpgsql security definer set search_path = public as $$
begin
  if not public.boutique_has_role('{admin,cm}') then raise exception 'Réservé à l''équipe de vente.' using errcode = 'P0001'; end if;
  if not public.boutique_mesures_valables(p_mesures) or p_mesures = '{}'::jsonb then raise exception 'Une mesure n''est pas valable (en centimètres, entre 5 et 250).' using errcode = 'P0001'; end if;
  insert into public.boutique_measurements (customer_id, values_cm, source) values (p_client, p_mesures, 'equipe');
  insert into public.boutique_audit_log (actor, action, target) values (auth.uid(), 'mesures', (select full_name from public.boutique_customers where id = p_client));
end;
$$;

-- 2. Commandes : d'où elles viennent, où elles en sont, et un lien que le client peut ouvrir sans compte ------------------
alter table public.boutique_orders alter column terms_accepted_at drop not null;
alter table public.boutique_orders
  add column canal text not null default 'site' check (canal in ('site', 'comptoir')),
  add column etape text check (etape in ('coupe', 'couture', 'prete')),
  add column dates jsonb not null default '{}'::jsonb,
  add column pret_le date,
  add column suivi_code text not null unique default replace(gen_random_uuid()::text, '-', ''),
  add column cle uuid unique;   -- une vente envoyée deux fois sur un mauvais réseau ne compte qu'une fois

create or replace function public.boutique_commande_dater()
returns trigger language plpgsql set search_path = '' as $$
begin
  if new.status = 'en_preparation' and new.etape is null then new.etape := 'coupe'; end if;
  if new.etape is distinct from old.etape then
    new.dates := (new.dates - case new.etape when 'coupe' then '{couture,prete}'::text[] when 'couture' then '{prete}'::text[] else '{}'::text[] end) || jsonb_build_object(new.etape, now());
  end if;
  if new.status <> old.status then new.dates := new.dates || jsonb_build_object(new.status::text, now()); end if;
  return new;
end;
$$;
create trigger boutique_commande_dater before update of status, etape on public.boutique_orders for each row execute function public.boutique_commande_dater();

create or replace function public.boutique_recu(p_order uuid)
returns int language sql stable security definer set search_path = public as $$
  select coalesce(sum(amount_xof), 0)::int from public.boutique_payments where order_id = p_order and status = 'recu';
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
    if new.customer_id is not null then insert into public.boutique_points (customer_id, delta, motif, ref)
    values (new.customer_id, ((new.total_xof - new.shipping_xof) / 1000) * public.boutique_reglage('points_par_1000_fcfa'), 'achat', new.number)
    on conflict do nothing; end if;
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

create or replace function public.boutique_commande_suivre(p_id uuid, p_statut public.boutique_order_status)
returns void language plpgsql security definer set search_path = public as $$
declare v public.boutique_orders%rowtype;
begin
  if not public.boutique_has_role('{admin,cm}') then raise exception 'Réservé à l''équipe de vente.' using errcode = 'P0001'; end if;
  select * into v from public.boutique_orders where id = p_id for update;
  if v.id is null then raise exception 'Commande introuvable.' using errcode = 'P0001'; end if;
  if p_statut = 'livree' and public.boutique_recu(p_id) < v.total_xof then
    raise exception 'Il reste % FCFA à encaisser avant de la donner.', v.total_xof - public.boutique_recu(p_id) using errcode = 'P0001';
  end if;
  update public.boutique_orders set status = p_statut where id = p_id;
end;
$$;
-- L'atelier avance d'une étape, et peut dire pour quel jour c'est prêt.
create or replace function public.boutique_commande_etape(p_id uuid, p_etape text)
returns void language plpgsql security definer set search_path = public as $$
declare v public.boutique_orders%rowtype;
begin
  if not public.boutique_has_role('{admin,cm}') then raise exception 'Réservé à l''équipe de vente.' using errcode = 'P0001'; end if;
  if p_etape is null or p_etape not in ('coupe', 'couture', 'prete') then raise exception 'Étape inconnue.' using errcode = 'P0001'; end if;
  select * into v from public.boutique_orders where id = p_id for update;
  if v.id is null then raise exception 'Commande introuvable.' using errcode = 'P0001'; end if;
  if v.status = 'en_attente' and public.boutique_recu(p_id) = 0 then raise exception 'Enregistre d''abord le paiement ou l''acompte.' using errcode = 'P0001'; end if;
  if v.status not in ('en_attente', 'payee', 'en_preparation') then raise exception 'Cette commande n''est plus à l''atelier.' using errcode = 'P0001'; end if;
  update public.boutique_orders set status = 'en_preparation', etape = p_etape where id = p_id;
end;
$$;
create or replace function public.boutique_commande_jour(p_id uuid, p_jour date)
returns void language plpgsql security definer set search_path = public as $$
begin
  if not public.boutique_has_role('{admin,cm}') then raise exception 'Réservé à l''équipe de vente.' using errcode = 'P0001'; end if;
  if p_jour < current_date or p_jour > current_date + 366 then raise exception 'Choisis un jour à venir.' using errcode = 'P0001'; end if;
  update public.boutique_orders set pret_le = p_jour where id = p_id;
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
  if p_montant > v.total_xof - public.boutique_recu(p_id) then raise exception 'C''est plus que ce qu''il reste à payer (% FCFA).', v.total_xof - public.boutique_recu(p_id) using errcode = 'P0001'; end if;
  -- En espèces, la référence est le nom de qui a reçu l'argent : elle revient souvent.
  if p_moyen = 'especes' then p_ref := btrim(p_ref) || ', ' || v.number || ' ' || to_char(clock_timestamp() at time zone 'Africa/Dakar', 'DD/MM HH24:MI:SS.MS'); end if;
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
    select id into v_customer from public.boutique_customers where public.boutique_tel(phone) = public.boutique_tel(v_tel) and user_id is null order by created_at limit 1;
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
    || jsonb_build_object('number', v_number, 'suivi', (select suivi_code from public.boutique_orders where id = v_order));
end;
$$;

-- 3. La vente au comptoir ------------------------------------------------------------------------------------------------
create or replace function public.boutique_vendre(p_cle uuid, p_lines jsonb, p_client jsonb, p_moyen text, p_recu int, p_ref text default null,
  p_remise int default 0, p_emportee boolean default true, p_note text default null, p_jour date default null)
returns jsonb language plpgsql security definer set search_path = public as $$
declare
  v_calcul jsonb; v_customer uuid; v_order uuid; v_number text; v_code text; v_sous int; v_total int; v_remise int := coalesce(p_remise, 0); v_recu int := coalesce(p_recu, 0);
  v_nom text := left(btrim(coalesce(p_client ->> 'nom', '')), 80); v_tel text := regexp_replace(btrim(coalesce(p_client ->> 'telephone', '')), '\s+', ' ', 'g');
begin
  if not public.boutique_has_role('{admin,cm}') then raise exception 'Réservé à l''équipe de vente.' using errcode = 'P0001'; end if;
  if p_cle is null then raise exception 'Vente sans clé.' using errcode = 'P0001'; end if;
  perform pg_advisory_xact_lock(hashtext('boutique_vente:' || p_cle));
  select number, suivi_code, total_xof into v_number, v_code, v_total from public.boutique_orders where cle = p_cle;
  if found then return jsonb_build_object('number', v_number, 'suivi', v_code, 'totalXof', v_total); end if;

  v_calcul := public.boutique_calcul(p_lines, null, null, 0, null);
  v_sous := (v_calcul ->> 'subtotalXof')::int;
  if v_remise < 0 or v_remise > v_sous then raise exception 'Réduction invalide.' using errcode = 'P0001'; end if;
  v_total := v_sous - v_remise;
  if v_recu < 0 or v_recu > v_total then raise exception 'Le montant reçu dépasse le total (% FCFA).', v_total using errcode = 'P0001'; end if;
  if coalesce(p_emportee, false) then
    if exists (select 1 from jsonb_array_elements(v_calcul -> 'lines') l where (l ->> 'surMesure')::boolean) then raise exception 'Une pièce à ses mesures ne part pas tout de suite.' using errcode = 'P0001'; end if;
    if v_recu < v_total then raise exception 'Il manque % FCFA pour qu''elle parte.', v_total - v_recu using errcode = 'P0001'; end if;
  end if;
  if v_tel <> '' then v_customer := public.boutique_client_ajouter(v_nom, v_tel);
  elsif not coalesce(p_emportee, false) then raise exception 'Il faut un numéro pour prévenir la personne.' using errcode = 'P0001'; end if;

  v_number := 'FANG-' || nextval('public.boutique_order_seq');
  insert into public.boutique_orders (number, customer_id, subtotal_xof, discount_xof, total_xof, shipping_zone, shipping_address, payment_method, notes, canal, cle, pret_le)
  values (v_number, v_customer, v_sous, v_remise, v_total, 'retrait',
    jsonb_strip_nulls(jsonb_build_object('nom', coalesce(nullif(v_nom, ''), (select full_name from public.boutique_customers where id = v_customer), 'Client de passage'), 'telephone', nullif(v_tel, ''))),
    p_moyen, nullif(left(btrim(coalesce(p_note, '')), 500), ''), 'comptoir', p_cle, case when coalesce(p_emportee, false) then null else p_jour end)
  returning id, suivi_code into v_order, v_code;
  insert into public.boutique_order_lines (order_id, product_id, variant_id, title, size, qty, unit_price_xof, sur_mesure, prenom_ohaso, fabric_id, tissu, metres, autre_tissu)
  select v_order, (l ->> 'product_id')::uuid, (l ->> 'variant_id')::uuid, l ->> 'name', l ->> 'size', (l ->> 'qty')::int, (l ->> 'unitPriceXof')::int,
    (l ->> 'surMesure')::boolean, l ->> 'prenom', (l ->> 'tissu_id')::uuid, l ->> 'tissu', (l ->> 'metres')::numeric, (l ->> 'autre')::boolean
  from jsonb_array_elements(v_calcul -> 'lines') l;

  if v_recu > 0 then
    perform public.boutique_encaisser(v_order, p_moyen, coalesce(nullif(btrim(coalesce(p_ref, '')), ''), v_number), v_recu, 0);
  end if;
  if coalesce(p_emportee, false) then update public.boutique_orders set status = 'livree' where id = v_order;
  elsif v_recu > 0 then update public.boutique_orders set status = 'en_preparation', etape = 'coupe' where id = v_order; end if;
  insert into public.boutique_audit_log (actor, action, target, meta) values (auth.uid(), 'comptoir', v_number, jsonb_build_object('total', v_total, 'reduction', v_remise, 'recu', v_recu));
  return jsonb_build_object('number', v_number, 'suivi', v_code, 'totalXof', v_total);
end;
$$;

-- 4. Retouches et échanges --------------------------------------------------------------------------------------------------
create table public.boutique_retours (
  id uuid primary key default gen_random_uuid(),
  order_id uuid not null references public.boutique_orders(id) on delete cascade,
  genre text not null check (genre in ('retouche', 'echange', 'autre')),
  message text not null check (length(message) between 5 and 1000),
  statut text not null default 'nouvelle' check (statut in ('nouvelle', 'acceptee', 'refusee', 'terminee')),
  reponse text check (length(reponse) <= 1000),
  created_at timestamptz not null default now()
);
create index on public.boutique_retours (order_id);
create unique index boutique_retours_un_a_la_fois on public.boutique_retours (order_id) where statut in ('nouvelle', 'acceptee');

-- 5. Rendez-vous à la boutique ------------------------------------------------------------------------------------------------
create table public.boutique_horaires (jour int primary key check (jour between 0 and 6), ouvre time not null, ferme time not null, check (ferme > ouvre)); -- 0 : dimanche
create table public.boutique_fermetures (jour date primary key);
create table public.boutique_rdv (
  id uuid primary key default gen_random_uuid(),
  code text unique not null default replace(gen_random_uuid()::text, '-', ''),
  motif text not null check (motif in ('essayer', 'mesures', 'retrait')),
  debut timestamptz not null,
  minutes int not null check (minutes between 15 and 240),
  nom text not null,
  telephone text not null,
  note text,
  customer_id uuid references public.boutique_customers(id) on delete set null,
  statut text not null default 'prevu' check (statut in ('prevu', 'venu', 'absent', 'annule')),
  created_at timestamptz not null default now()
);
create index on public.boutique_rdv (debut);
insert into public.boutique_reglages (cle, valeur, libelle) values
  ('rdv_ouverts', 0, 'Rendez vous à la boutique (1 : ouverts, 0 : fermés). Remplis d''abord les horaires'),
  ('rdv_minutes', 30, 'Durée d''un rendez vous, en minutes'),
  ('rdv_places', 1, 'Personnes reçues en même temps'),
  ('retours_jours', 0, 'Jours pour demander une retouche ou un échange après la remise (0 : pas de demande sur le site)')
on conflict (cle) do nothing;

create or replace function public.boutique_rdv_libres()
returns jsonb language plpgsql stable security definer set search_path = public as $$
declare v_min int := least(240, greatest(15, public.boutique_reglage('rdv_minutes'))); v_places int := greatest(1, public.boutique_reglage('rdv_places')); v_h jsonb;
begin
  select coalesce(jsonb_agg(jsonb_build_object('jour', jour, 'ouvre', to_char(ouvre, 'HH24:MI'), 'ferme', to_char(ferme, 'HH24:MI')) order by (jour + 6) % 7), '[]'::jsonb) into v_h from public.boutique_horaires;
  if public.boutique_reglage('rdv_ouverts') <> 1 or v_h = '[]'::jsonb then return jsonb_build_object('ouvert', false, 'horaires', v_h, 'jours', '[]'::jsonb); end if;
  return jsonb_build_object('ouvert', true, 'horaires', v_h, 'minutes', v_min, 'jours', coalesce((
    select jsonb_agg(jsonb_build_object('jour', j, 'heures', heures) order by j) from (
      select s::date as j, jsonb_agg(to_char(s, 'HH24:MI') order by s) as heures
      from generate_series(0, 20) n
      cross join lateral (select (now() at time zone 'Africa/Dakar')::date + n as d) d
      join public.boutique_horaires h on h.jour = extract(dow from d.d)
      cross join lateral generate_series(d.d + h.ouvre, d.d + h.ferme - make_interval(mins => v_min), make_interval(mins => v_min)) s
      where not exists (select 1 from public.boutique_fermetures f where f.jour = d.d)
        and s > (now() at time zone 'Africa/Dakar') + interval '1 hour'
        and (select count(*) from public.boutique_rdv r where r.statut in ('prevu', 'venu')
          and r.debut < (s + make_interval(mins => v_min)) at time zone 'Africa/Dakar' and r.debut + make_interval(mins => r.minutes) > s at time zone 'Africa/Dakar') < v_places
      group by s::date) x), '[]'::jsonb));
end;
$$;
create or replace function public.boutique_rdv_prendre(p_motif text, p_jour date, p_heure text, p_nom text, p_telephone text, p_note text default null)
returns text language plpgsql security definer set search_path = public as $$
declare v_code text; v_nom text := btrim(coalesce(p_nom, '')); v_tel text := regexp_replace(btrim(coalesce(p_telephone, '')), '\s+', ' ', 'g'); v_c uuid; v_libres jsonb;
begin
  if p_motif is null or p_motif not in ('essayer', 'mesures', 'retrait') then raise exception 'Dis nous pourquoi tu viens.' using errcode = 'P0001'; end if;
  if length(v_nom) not between 2 and 80 then raise exception 'Ton nom est trop court.' using errcode = 'P0001'; end if;
  if v_tel !~ '^\+?[0-9 ]{8,20}$' then raise exception 'Numéro de téléphone invalide.' using errcode = 'P0001'; end if;
  perform public.boutique_frein('rdv:' || md5(public.boutique_tel(v_tel)), 4, interval '1 day');
  perform public.boutique_frein('rdv', 200, interval '1 hour');
  perform pg_advisory_xact_lock(hashtext('boutique_rdv'));
  v_libres := public.boutique_rdv_libres();
  if not exists (select 1 from jsonb_array_elements(v_libres -> 'jours') x where x ->> 'jour' = p_jour::text and x -> 'heures' ? p_heure) then
    raise exception 'Cette heure vient d''être prise. Choisis en une autre.' using errcode = 'P0001';
  end if;
  delete from public.boutique_rdv where debut < now() - interval '6 months'; -- on ne garde pas ce qui ne sert plus
  if auth.uid() is not null then v_c := public.boutique_mon_client(); end if;
  insert into public.boutique_rdv (motif, debut, minutes, nom, telephone, note, customer_id)
  values (p_motif, (p_jour + p_heure::time) at time zone 'Africa/Dakar', (v_libres ->> 'minutes')::int, v_nom, v_tel, nullif(left(btrim(coalesce(p_note, '')), 300), ''), v_c) returning code into v_code;
  return v_code;
end;
$$;
create or replace function public.boutique_rdv_lire(p_code text)
returns jsonb language sql stable security definer set search_path = public as $$
  select jsonb_build_object('motif', motif, 'debut', debut, 'statut', statut, 'passe', debut < now()) from public.boutique_rdv where code = p_code;
$$;
create or replace function public.boutique_rdv_annuler(p_code text)
returns void language plpgsql security definer set search_path = public as $$
begin
  update public.boutique_rdv set statut = 'annule' where code = p_code and statut = 'prevu' and debut > now();
  if not found then raise exception 'Ce rendez vous ne peut plus être annulé ici.' using errcode = 'P0001'; end if;
end;
$$;
create or replace function public.boutique_rdv_statut(p_id uuid, p_statut text)
returns void language plpgsql security definer set search_path = public as $$
begin
  if not public.boutique_has_role('{admin,cm}') then raise exception 'Réservé à l''équipe de vente.' using errcode = 'P0001'; end if;
  update public.boutique_rdv set statut = p_statut where id = p_id;
end;
$$;
create or replace function public.boutique_agenda()
returns jsonb language plpgsql stable security definer set search_path = public as $$
begin
  if not public.boutique_has_role('{admin,cm}') then raise exception 'Réservé à l''équipe de vente.' using errcode = 'P0001'; end if;
  return jsonb_build_object(
    'rdv', (select coalesce(jsonb_agg(to_jsonb(r) - 'code' order by r.debut), '[]'::jsonb) from public.boutique_rdv r where r.debut > now() - interval '7 days'),
    'horaires', (select coalesce(jsonb_agg(jsonb_build_object('jour', jour, 'ouvre', to_char(ouvre, 'HH24:MI'), 'ferme', to_char(ferme, 'HH24:MI'))), '[]'::jsonb) from public.boutique_horaires),
    'fermetures', (select coalesce(jsonb_agg(jour order by jour), '[]'::jsonb) from public.boutique_fermetures where jour >= current_date));
end;
$$;

-- 6. Ce que le client voit de sa commande ----------------------------------------------------------------------------------------
create or replace function public.boutique_retour_jusque(p public.boutique_orders)
returns timestamptz language sql stable security definer set search_path = public as $$
  select case when p.status = 'livree' and public.boutique_reglage('retours_jours') > 0 then (p.dates ->> 'livree')::timestamptz + make_interval(days => public.boutique_reglage('retours_jours')) end;
$$;
create or replace function public.boutique_suivi(p_code text)
returns jsonb language sql stable security definer set search_path = public as $$
  select jsonb_build_object('numero', o.number, 'statut', o.status, 'etape', o.etape, 'dates', o.dates, 'pretLe', o.pret_le, 'date', o.created_at, 'zone', o.shipping_zone,
    'total', o.total_xof, 'recu', public.boutique_recu(o.id), 'livraisonAFixer', o.status = 'en_attente' and o.shipping_xof = 0 and z.id is not null and z.prix_xof is null,
    'pieces', (select coalesce(jsonb_agg(jsonb_build_object('titre', l.title, 'taille', l.size, 'qty', l.qty, 'tissu', l.tissu, 'image', p.images[1])), '[]'::jsonb)
      from public.boutique_order_lines l left join public.boutique_products p on p.id = l.product_id where l.order_id = o.id),
    'retourJusque', public.boutique_retour_jusque(o),
    'retours', (select coalesce(jsonb_agg(jsonb_build_object('genre', r.genre, 'statut', r.statut, 'reponse', r.reponse, 'date', r.created_at) order by r.created_at desc), '[]'::jsonb) from public.boutique_retours r where r.order_id = o.id))
  from public.boutique_orders o left join public.boutique_zones z on z.id = o.shipping_zone where o.suivi_code = p_code;
$$;
create or replace function public.boutique_retour_demander(p_code text, p_genre text, p_message text)
returns void language plpgsql security definer set search_path = public as $$
declare v public.boutique_orders%rowtype; v_m text := btrim(coalesce(p_message, ''));
begin
  select * into v from public.boutique_orders where suivi_code = p_code;
  if v.id is null or coalesce(public.boutique_retour_jusque(v) < now(), true) then raise exception 'La demande n''est plus possible ici. Écris nous sur WhatsApp.' using errcode = 'P0001'; end if;
  if p_genre is null or p_genre not in ('retouche', 'echange', 'autre') then raise exception 'Choisis ce qu''il te faut.' using errcode = 'P0001'; end if;
  if length(v_m) not between 5 and 1000 then raise exception 'Explique en quelques mots ce qui ne va pas.' using errcode = 'P0001'; end if;
  perform public.boutique_frein('retour:' || v.id, 5, interval '1 day');
  begin
    insert into public.boutique_retours (order_id, genre, message) values (v.id, p_genre, v_m);
  exception when unique_violation then raise exception 'Une demande est déjà en cours pour cette commande.' using errcode = 'P0001'; end;
end;
$$;
create or replace function public.boutique_retour_repondre(p_id uuid, p_statut text, p_reponse text)
returns void language plpgsql security definer set search_path = public as $$
begin
  if not public.boutique_has_role('{admin,cm}') then raise exception 'Réservé à l''équipe de vente.' using errcode = 'P0001'; end if;
  if p_statut is null or p_statut not in ('acceptee', 'refusee', 'terminee') then raise exception 'Réponse inconnue.' using errcode = 'P0001'; end if;
  if p_statut = 'refusee' and length(btrim(coalesce(p_reponse, ''))) < 5 then raise exception 'Écris pourquoi : le client le lira.' using errcode = 'P0001'; end if;
  update public.boutique_retours set statut = p_statut, reponse = coalesce(nullif(btrim(coalesce(p_reponse, '')), ''), reponse) where id = p_id;
  insert into public.boutique_audit_log (actor, action, target, meta) values (auth.uid(), 'retour', (select o.number from public.boutique_retours r join public.boutique_orders o on o.id = r.order_id where r.id = p_id), jsonb_build_object('statut', p_statut));
end;
$$;

-- 7. Deux fiches pour une même personne : une prise à la boutique, une créée avec son compte -----------------------------------------
create or replace function public.boutique_reunir(p_compte uuid, p_fiche uuid)
returns void language plpgsql security definer set search_path = public as $$
declare v_a public.boutique_customers%rowtype; v_b public.boutique_customers%rowtype;
begin
  if not public.boutique_has_role('{admin,cm}') then raise exception 'Réservé à l''équipe de vente.' using errcode = 'P0001'; end if;
  select * into v_a from public.boutique_customers where id = p_compte for update;
  select * into v_b from public.boutique_customers where id = p_fiche for update;
  if v_a.id is null or v_b.id is null or v_a.id = v_b.id or v_b.user_id is not null or public.boutique_tel(v_a.phone) is distinct from public.boutique_tel(v_b.phone) or v_a.phone is null then
    raise exception 'Ces deux fiches ne peuvent pas être réunies.' using errcode = 'P0001';
  end if;
  update public.boutique_orders set customer_id = v_a.id where customer_id = v_b.id;
  update public.boutique_measurements set customer_id = v_a.id where customer_id = v_b.id;
  update public.boutique_points p set customer_id = v_a.id where customer_id = v_b.id and not exists (select 1 from public.boutique_points x where x.customer_id = v_a.id and x.motif = p.motif and x.ref = p.ref);
  update public.boutique_envies set customer_id = v_a.id where customer_id = v_b.id;
  update public.boutique_cartes set customer_id = v_a.id where customer_id = v_b.id;
  update public.boutique_rdv set customer_id = v_a.id where customer_id = v_b.id;
  update public.boutique_customers set referred_by = v_a.id where referred_by = v_b.id and id <> v_a.id;
  update public.boutique_customers set referred_by = null where id = v_a.id and referred_by = v_b.id;
  delete from public.boutique_customers where id = v_b.id;
  insert into public.boutique_audit_log (actor, action, target) values (auth.uid(), 'reunir', v_a.full_name);
end;
$$;

-- 8. Mon compte, mes données ----------------------------------------------------------------------------------------------------------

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
    'commandes', coalesce((select jsonb_agg(jsonb_build_object('numero', o.number, 'statut', o.status, 'etape', o.etape, 'pretLe', o.pret_le, 'suivi', o.suivi_code, 'total', o.total_xof, 'date', o.created_at,
        'pieces', (select jsonb_agg(jsonb_build_object('titre', l.title, 'taille', l.size, 'qty', l.qty, 'image', p.images[1])) from public.boutique_order_lines l left join public.boutique_products p on p.id = l.product_id where l.order_id = o.id)) order by o.created_at desc)
      from public.boutique_orders o where o.customer_id = v_id), '[]'::jsonb),
    'cartes', coalesce((select jsonb_agg(jsonb_build_object('numero', numero, 'montant', montant_xof, 'prenom', prenom, 'statut', statut) order by created_at desc) from public.boutique_cartes where customer_id = v_id), '[]'::jsonb),
    'rdv', coalesce((select jsonb_agg(jsonb_build_object('code', code, 'motif', motif, 'debut', debut) order by debut) from public.boutique_rdv where customer_id = v_id and statut = 'prevu' and debut > now()), '[]'::jsonb),
    'mesures', (select values_cm from public.boutique_measurements where customer_id = v_id order by created_at desc limit 1),
    'mesuresDate', (select created_at from public.boutique_measurements where customer_id = v_id order by created_at desc limit 1));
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
    'rendezVous', (select jsonb_agg(jsonb_build_object('date', debut, 'motif', motif, 'nom', nom, 'telephone', telephone, 'note', note)) from public.boutique_rdv where customer_id = v_id),
    'retours', (select jsonb_agg(jsonb_build_object('date', r.created_at, 'genre', r.genre, 'message', r.message, 'reponse', r.reponse)) from public.boutique_retours r join public.boutique_orders o on o.id = r.order_id where o.customer_id = v_id),
    'demandes', (select jsonb_agg(jsonb_build_object('date', created_at, 'taille', size)) from public.boutique_envies where customer_id = v_id));
end;
$$;
create or replace function public.boutique_effacer_mes_donnees()
returns void language plpgsql security definer set search_path = public as $$
declare v_id uuid := public.boutique_mon_client();
begin
  if exists (select 1 from public.boutique_orders where customer_id = v_id and status in ('payee', 'en_preparation', 'expediee')) then
    raise exception 'Une commande est en cours. Tes données pourront être effacées après la livraison.' using errcode = 'P0001';
  end if;
  if exists (select 1 from public.boutique_retours r join public.boutique_orders o on o.id = r.order_id where o.customer_id = v_id and r.statut in ('nouvelle', 'acceptee')) then
    raise exception 'Une retouche ou un échange est en cours. Tes données pourront être effacées après.' using errcode = 'P0001';
  end if;
  delete from public.boutique_retours r using public.boutique_orders o where o.id = r.order_id and o.customer_id = v_id;
  delete from public.boutique_rdv where customer_id = v_id;
  -- L'ancien lien de suivi ne mène plus nulle part.
  update public.boutique_orders set shipping_address = null, notes = null, suivi_code = replace(gen_random_uuid()::text, '-', '') where customer_id = v_id;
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

-- 9. Ce que l'équipe lit ---------------------------------------------------------------------------------------------------------------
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
    'aEncaisser', (select coalesce(sum(o.total_xof - public.boutique_recu(o.id)), 0) from public.boutique_orders o where o.status in ('en_preparation', 'expediee') and public.boutique_recu(o.id) < o.total_xof),
    'comptoirMois', (select coalesce(sum(total_xof), 0) from public.boutique_orders where status = any(v_paye) and canal = 'comptoir' and created_at >= v_mois),
    'rdvJour', (select count(*) from public.boutique_rdv where statut = 'prevu' and (debut at time zone 'Africa/Dakar')::date = (now() at time zone 'Africa/Dakar')::date),
    'retours', (select count(*) from public.boutique_retours where statut in ('nouvelle', 'acceptee')),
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
      select o.id, o.number, o.status, o.subtotal_xof, o.discount_xof, o.shipping_xof, o.total_xof, o.promo_code, o.shipping_zone, o.shipping_address, o.payment_method, o.notes, o.source, o.created_at, o.canal, o.etape, o.dates, o.pret_le, o.suivi_code, o.customer_id,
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

-- 10. Sécurité ----------------------------------------------------------------------------------------------------------------------------
alter table public.boutique_retours enable row level security;
alter table public.boutique_rdv enable row level security;
alter table public.boutique_horaires enable row level security;
alter table public.boutique_fermetures enable row level security;
create policy "retours lus par l'equipe" on public.boutique_retours for select using (public.boutique_has_role('{admin,cm}'));
create policy "rdv lus par l'equipe" on public.boutique_rdv for select using (public.boutique_has_role('{admin,cm}'));
create policy "horaires equipe" on public.boutique_horaires for all using (public.boutique_has_role('{admin,cm}')) with check (public.boutique_has_role('{admin,cm}'));
create policy "fermetures equipe" on public.boutique_fermetures for all using (public.boutique_has_role('{admin,cm}')) with check (public.boutique_has_role('{admin,cm}'));
revoke all on public.boutique_retours, public.boutique_rdv, public.boutique_horaires, public.boutique_fermetures from anon, authenticated;
grant select on public.boutique_retours, public.boutique_rdv to authenticated;
grant select, insert, update, delete on public.boutique_horaires, public.boutique_fermetures to authenticated;
do $$
declare f record;
begin
  for f in select p.oid::regprocedure as sig, p.proname from pg_proc p join pg_namespace n on n.oid = p.pronamespace where n.nspname = 'public' and p.proname in
    ('boutique_mesures_valables', 'boutique_tel', 'boutique_client_ajouter', 'boutique_mesures_noter', 'boutique_commande_dater', 'boutique_recu', 'boutique_commande_etape', 'boutique_commande_jour',
     'boutique_vendre', 'boutique_rdv_libres', 'boutique_rdv_prendre', 'boutique_rdv_lire', 'boutique_rdv_annuler', 'boutique_rdv_statut', 'boutique_agenda', 'boutique_retour_jusque', 'boutique_suivi',
     'boutique_retour_demander', 'boutique_retour_repondre', 'boutique_reunir') loop
    execute format('revoke all on function %s from public, anon, authenticated', f.sig);
    if f.proname in ('boutique_rdv_libres', 'boutique_rdv_prendre', 'boutique_rdv_lire', 'boutique_rdv_annuler', 'boutique_suivi', 'boutique_retour_demander') then
      execute format('grant execute on function %s to anon, authenticated', f.sig);
    elsif f.proname not in ('boutique_mesures_valables', 'boutique_tel', 'boutique_commande_dater', 'boutique_recu', 'boutique_retour_jusque') then
      execute format('grant execute on function %s to authenticated', f.sig);
    end if;
  end loop;
end $$;
