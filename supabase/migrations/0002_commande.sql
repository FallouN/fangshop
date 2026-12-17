-- Passer une commande : les prix sont recalculés dans la base, jamais pris du navigateur.
create sequence if not exists public.boutique_order_seq start 1001;

create or replace function public.boutique_passer_commande(p_lines jsonb, p_client jsonb, p_conditions boolean)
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
  v_customer uuid;
  v_order uuid;
  v_number text;
  v_nom text := btrim(coalesce(p_client->>'nom', ''));
  v_tel text := btrim(coalesce(p_client->>'telephone', ''));
  v_ville text := btrim(coalesce(p_client->>'ville', ''));
  v_note text := left(btrim(coalesce(p_client->>'note', '')), 500);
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

  -- première passe : vérifier et calculer
  for v_line in select * from jsonb_array_elements(p_lines) loop
    select * into v_product from public.boutique_products where slug = v_line->>'slug' and published;
    if not found then
      raise exception 'Une pièce de ton panier n''est plus en vente. Retire la puis réessaie.' using errcode = 'P0001';
    end if;
    select * into v_variant from public.boutique_variants where product_id = v_product.id and label = v_line->>'variant';
    if not found then
      raise exception 'La version choisie pour % n''existe plus.', v_product.name using errcode = 'P0001';
    end if;
    v_size := v_line->>'size';
    if not (v_size = any(v_product.sizes)) then
      raise exception 'La taille % n''existe pas pour %.', v_size, v_product.name using errcode = 'P0001';
    end if;
    begin
      v_qty := (v_line->>'qty')::int;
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

  -- client : retrouvé par téléphone, sinon créé
  select id into v_customer from public.boutique_customers where phone = v_tel limit 1;
  if v_customer is null then
    insert into public.boutique_customers (full_name, phone, consent_profile)
    values (v_nom, v_tel, false) returning id into v_customer;
  end if;

  v_number := 'FANG-' || nextval('public.boutique_order_seq');
  insert into public.boutique_orders (number, customer_id, subtotal_xof, total_xof, shipping_address, payment_method, terms_accepted_at, notes)
  values (v_number, v_customer, v_subtotal, v_subtotal, jsonb_build_object('ville', v_ville), 'whatsapp', now(), nullif(v_note, ''))
  returning id into v_order;

  insert into public.boutique_order_lines (order_id, product_id, variant_id, title, size, qty, unit_price_xof)
  select v_order, (l->>'product_id')::uuid, (l->>'variant_id')::uuid, l->>'name', l->>'size', (l->>'qty')::int, (l->>'unitPriceXof')::int
  from jsonb_array_elements(v_out) l;

  return jsonb_build_object('number', v_number, 'subtotalXof', v_subtotal,
    'lines', (select jsonb_agg(l - 'product_id' - 'variant_id') from jsonb_array_elements(v_out) l));
end;
$$;

revoke all on function public.boutique_passer_commande(jsonb, jsonb, boolean) from public;
grant execute on function public.boutique_passer_commande(jsonb, jsonb, boolean) to anon, authenticated;
