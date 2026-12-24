-- Boutique FANG : essayer une pièce sur sa photo (FASHN) et estimer ses mesures avec deux photos (Bodygram).
-- Aucune photo n'entre dans la base. Elle garde seulement qui a demandé, quand, et l'accord donné, pour tenir les limites et protéger les crédits.
create table public.boutique_essais (
  id uuid primary key default gen_random_uuid(),
  customer_id uuid not null references public.boutique_customers(id) on delete cascade,
  genre text not null check (genre in ('essayage', 'mesures')),
  accord boolean not null check (accord),
  created_at timestamptz not null default now()
);
create index on public.boutique_essais (genre, created_at);
create index on public.boutique_essais (customer_id);
alter table public.boutique_essais enable row level security;
revoke all on public.boutique_essais from anon, authenticated;

alter table public.boutique_products add column essai boolean not null default true;
insert into public.boutique_reglages (cle, valeur, libelle) values
  ('essayage_ouvert', 0, 'Essayage par photo, ouvert aux clients'),
  ('essayage_par_jour', 5, 'Essayages par personne et par jour'),
  ('essayage_par_mois', 90, 'Essayages par mois, pour tout le site'),
  ('mesures_photo_ouvert', 0, 'Mesures par photo, ouvertes aux clients'),
  ('mesures_photo_par_jour', 2, 'Mesures par photo, par personne et par jour'),
  ('mesures_photo_par_mois', 5, 'Mesures par photo par mois, pour tout le site')
on conflict (cle) do nothing;

-- Les mesures se prennent une fois l'acompte reçu, pour une pièce à ses mesures qui n'est pas encore cousue.
create function public.boutique_mesures_attendues(p_client uuid)
returns boolean language sql stable security definer set search_path = public as $$
  select exists (select 1 from public.boutique_orders o where o.customer_id = p_client and o.status in ('en_attente', 'payee', 'en_preparation') and coalesce(o.etape, 'coupe') = 'coupe'
    and exists (select 1 from public.boutique_order_lines l where l.order_id = o.id and l.sur_mesure)
    and public.boutique_recu(o.id) > 0 and public.boutique_recu(o.id) >= o.total_xof * public.boutique_reglage('acompte_pourcent') / 100.0);
$$;

-- Une demande : l'accord, l'ouverture, puis les limites. L'équipe peut essayer avant l'ouverture, dans la limite du mois.
create function public.boutique_photo_demander(p_genre text, p_accord boolean, p_slug text default null)
returns void language plpgsql security definer set search_path = public as $$
declare v_id uuid := public.boutique_mon_client(); v_r text; v_equipe boolean := coalesce((public.boutique_mon_role() ->> 'role') in ('admin', 'cm'), false);
begin
  if p_genre is null or p_genre not in ('essayage', 'mesures') then raise exception 'Demande inconnue.' using errcode = 'P0001'; end if;
  if p_accord is distinct from true then raise exception 'Donne ton accord pour utiliser ta photo.' using errcode = 'P0001'; end if;
  v_r := case p_genre when 'essayage' then 'essayage' else 'mesures_photo' end;
  if public.boutique_reglage(v_r || '_ouvert') <> 1 and not v_equipe then raise exception 'Ce n''est pas encore ouvert.' using errcode = 'P0001'; end if;
  if p_genre = 'essayage' and not exists (select 1 from public.boutique_products where slug = p_slug and published and essai) then raise exception 'Cette pièce ne s''essaie pas en photo.' using errcode = 'P0001'; end if;
  if p_genre = 'mesures' and not v_equipe and not public.boutique_mesures_attendues(v_id) then raise exception 'Les mesures se prennent une fois l''acompte reçu, pour une pièce à tes mesures.' using errcode = 'P0001'; end if;
  perform pg_advisory_xact_lock(hashtext('boutique_photo_' || p_genre)); -- deux demandes au même instant ne passent pas la limite
  if not v_equipe and (select count(*) from public.boutique_essais where customer_id = v_id and genre = p_genre and created_at > now() - interval '1 day') >= public.boutique_reglage(v_r || '_par_jour') then
    raise exception 'Tu as utilisé tous tes essais du jour. Reviens demain.' using errcode = 'P0001';
  end if;
  if (select count(*) from public.boutique_essais where genre = p_genre and created_at >= date_trunc('month', now())) >= public.boutique_reglage(v_r || '_par_mois') then
    raise exception 'Il n''y a plus d''essais ce mois ci. Écris nous sur WhatsApp ou passe à la boutique.' using errcode = 'P0001';
  end if;
  delete from public.boutique_essais where created_at < now() - interval '13 months';
  insert into public.boutique_essais (customer_id, genre, accord) values (v_id, p_genre, true);
end;
$$;
create function public.boutique_photo_etat()
returns jsonb language plpgsql stable security definer set search_path = public as $$
begin
  if not public.boutique_has_role('{admin}') then raise exception 'Réservé à l''admin.' using errcode = 'P0001'; end if;
  return (select jsonb_build_object('essayage', count(*) filter (where genre = 'essayage'), 'mesures', count(*) filter (where genre = 'mesures')) from public.boutique_essais where created_at >= date_trunc('month', now()));
end;
$$;

-- Une mesure estimée reste marquée jusqu'à ce que l'équipe la vérifie, ou que quelqu'un la change.
alter table public.boutique_measurements add column estimees text[];
create function public.boutique_mesures_marquer()
returns trigger language plpgsql set search_path = public as $$
declare v public.boutique_measurements%rowtype;
begin
  if new.estimees is null then
    select * into v from public.boutique_measurements where customer_id = new.customer_id order by created_at desc limit 1;
    new.estimees := coalesce((select array_agg(k) from unnest(v.estimees) k where new.values_cm -> k = v.values_cm -> k), '{}');
  end if;
  return new;
end;
$$;
update public.boutique_measurements set estimees = '{}';
alter table public.boutique_measurements alter column estimees set not null;
create trigger boutique_mesures_marquer before insert on public.boutique_measurements for each row execute function public.boutique_mesures_marquer();

-- Les estimations complètent la fiche. Elles ne remplacent jamais une mesure prise au mètre par l'équipe.
create function public.boutique_mesures_photo(p_mesures jsonb)
returns void language plpgsql security definer set search_path = public as $$
declare v_id uuid := public.boutique_mon_client(); v public.boutique_measurements%rowtype; v_sures jsonb;
begin
  if not public.boutique_mesures_valables(p_mesures) or p_mesures = '{}'::jsonb then raise exception 'Les mesures n''ont pas pu être lues. Reprends les photos.' using errcode = 'P0001'; end if;
  select * into v from public.boutique_measurements where customer_id = v_id order by created_at desc limit 1;
  select coalesce(jsonb_object_agg(e.key, e.value), '{}'::jsonb) into v_sures from (select values_cm, estimees from public.boutique_measurements where customer_id = v_id and source = 'equipe' order by created_at desc limit 1) m, jsonb_each(m.values_cm) e
    where not (e.key = any(m.estimees)) and v.values_cm -> e.key = e.value;
  insert into public.boutique_measurements (customer_id, values_cm, source, estimees)
    values (v_id, coalesce(v.values_cm, '{}'::jsonb) || p_mesures || v_sures, 'photo',
      coalesce((select array_agg(k) from (select unnest(v.estimees) k union select jsonb_object_keys(p_mesures)) x where not v_sures ? k and k <> 'hauteur'), '{}'));
end;
$$;
drop function public.boutique_mesures_noter(uuid, jsonb);
create function public.boutique_mesures_noter(p_client uuid, p_mesures jsonb, p_verifiees boolean default false)
returns void language plpgsql security definer set search_path = public as $$
begin
  if not public.boutique_has_role('{admin,cm}') then raise exception 'Réservé à l''équipe de vente.' using errcode = 'P0001'; end if;
  if not public.boutique_mesures_valables(p_mesures) or p_mesures = '{}'::jsonb then raise exception 'Une mesure n''est pas valable (en centimètres, entre 5 et 250).' using errcode = 'P0001'; end if;
  insert into public.boutique_measurements (customer_id, values_cm, source, estimees) values (p_client, p_mesures, 'equipe', case when p_verifiees then '{}'::text[] end);
  insert into public.boutique_audit_log (actor, action, target) values (auth.uid(), 'mesures', (select full_name from public.boutique_customers where id = p_client));
end;
$$;

-- Les fonctions déjà en place en savent un peu plus.
create function pg_temp.r(f text, a text, b text) returns void language plpgsql as $r$
declare d text := pg_get_functiondef(('public.boutique_' || f)::regproc);
begin
  if (length(d) - length(replace(d, a, ''))) <> length(a) then raise exception 'introuvable : % %', f, left(a, 60); end if;
  execute replace(d, a, b);
end $r$;
select pg_temp.r('catalogue', $q$'prenomOhaso', p.prenom_ohaso,$q$, $q$'prenomOhaso', p.prenom_ohaso, 'essai', p.essai,$q$);
select pg_temp.r('mon_compte', $q$    'mesuresDate',$q$, $q$    'mesuresEstimees', (select estimees from public.boutique_measurements where customer_id = v_id order by created_at desc limit 1),
    'mesuresAttendues', public.boutique_mesures_attendues(v_id),
    'mesuresDate',$q$);
select pg_temp.r('clients', $q$jsonb_build_object('cm', m.values_cm,$q$, $q$jsonb_build_object('cm', m.values_cm, 'estimees', m.estimees,$q$);
select pg_temp.r('commandes', $q$ order by m.created_at desc limit 1) end as mesures$q$, $q$ order by m.created_at desc limit 1) end as mesures,
        case when public.boutique_has_role('{admin,cm}') then (select m.estimees from public.boutique_measurements m where m.customer_id = o.customer_id order by m.created_at desc limit 1) end as mesures_estimees$q$);
select pg_temp.r('mes_donnees', $q$'cm', values_cm)$q$, $q$'cm', values_cm, 'estimees', estimees)$q$);
select pg_temp.r('mes_donnees', $q$    'points', ($q$, $q$    'photos', (select jsonb_agg(jsonb_build_object('date', created_at, 'genre', genre, 'accord', accord)) from public.boutique_essais where customer_id = v_id),
    'points', ($q$);
select pg_temp.r('effacer_mes_donnees', $q$  delete from public.boutique_points where customer_id = v_id;$q$, $q$  delete from public.boutique_essais where customer_id = v_id;
  delete from public.boutique_points where customer_id = v_id;$q$);

-- La page Confidentialité dit où partent les photos. À faire relire avec le reste.
update public.boutique_pages set corps = replace(replace(corps, 'Rien n''est vendu ni partagé à d''autres.', 'Rien n''est vendu. Les photos sont un cas à part, expliqué plus bas.'), '## Combien de temps', '## Les photos
Tu peux essayer une pièce sur ta photo, ou estimer tes mesures avec deux photos. C''est réservé aux adultes, et ton accord est demandé à chaque fois. FANG ne garde aucune de ces photos.
Pour l''essayage, la photo part chez FASHN, une société du Royaume Uni, qui l''efface une fois l''image faite. Pour les mesures, les photos, ta taille, ton poids, ton âge et ton sexe partent chez Bodygram, qui travaille aux États Unis et au Japon. Nous demandons leur suppression dès que les mesures sont reçues. Bodygram efface les photos au plus tard après 30 jours.
FANG garde la date de ta demande et ton accord pendant 13 mois.

## Combien de temps') where slug = 'confidentialite' and corps not like '%## Les photos%';

revoke all on function public.boutique_photo_demander(text, boolean, text), public.boutique_photo_etat(), public.boutique_mesures_attendues(uuid), public.boutique_mesures_marquer(), public.boutique_mesures_photo(jsonb), public.boutique_mesures_noter(uuid, jsonb, boolean) from public, anon, authenticated;
grant execute on function public.boutique_photo_demander(text, boolean, text), public.boutique_photo_etat(), public.boutique_mesures_photo(jsonb), public.boutique_mesures_noter(uuid, jsonb, boolean) to authenticated;
