-- Boutique FANG, socle de la base
-- Argent en nombres entiers de FCFA. Sécurité par ligne sur chaque table.


-- Rôles de l'équipe -----------------------------------------------------------
create type public.boutique_staff_role as enum ('admin', 'cm', 'compta');

create table public.boutique_staff (
  user_id uuid primary key references auth.users(id) on delete cascade,
  role public.boutique_staff_role not null,
  display_name text not null,
  active boolean not null default true,
  created_at timestamptz not null default now(),
  created_by uuid references auth.users(id)
);

create or replace function public.boutique_has_role(roles public.boutique_staff_role[])
returns boolean
language sql stable security definer set search_path = public as $$
  select exists (
    select 1 from public.boutique_staff s
    where s.user_id = auth.uid() and s.active and s.role = any(roles)
  );
$$;

-- Catalogue ---------------------------------------------------------------------
create table public.boutique_chapters (
  id text primary key,                 -- tambali, passage…
  slug text unique not null,
  position int not null,
  name text not null,
  meaning text,
  story text,
  released_on date,
  is_current boolean not null default false
);

create table public.boutique_archetypes (
  slug text primary key,               -- gue-am, jant…
  name text not null,
  meaning text,
  story text,
  wears text,
  for_whom text,
  released boolean not null default false,
  model_path text,
  cover_path text
);

create table public.boutique_products (
  id uuid primary key default gen_random_uuid(),
  legacy_key text unique,              -- chapitre/archetype/piece de l'ancien site
  slug text unique not null,
  chapter_id text references public.boutique_chapters(id),
  archetype_slug text references public.boutique_archetypes(slug),
  name text not null,
  description text,
  material text,
  images text[] not null default '{}',
  sizes text[] not null default '{S,M,L,XL}',
  published boolean not null default false,
  made_to_order boolean not null default false,
  created_at timestamptz not null default now(),
  updated_at timestamptz not null default now()
);

create table public.boutique_variants (
  id uuid primary key default gen_random_uuid(),
  product_id uuid not null references public.boutique_products(id) on delete cascade,
  label text not null,
  price_xof int not null check (price_xof >= 0),
  is_default boolean not null default false,
  position int not null default 0
);

create table public.boutique_stock (
  variant_id uuid not null references public.boutique_variants(id) on delete cascade,
  size text not null,
  qty int not null default 0 check (qty >= 0),
  alert_below int not null default 1,
  primary key (variant_id, size)
);

-- Tissus : un modèle garde sa coupe, le tissu peut changer
create table public.boutique_fabrics (
  id uuid primary key default gen_random_uuid(),
  name text not null,
  material text,
  photo_path text,
  meters_in_stock numeric(8,2) not null default 0,
  available boolean not null default true
);

create table public.boutique_product_fabrics (
  product_id uuid references public.boutique_products(id) on delete cascade,
  fabric_id uuid references public.boutique_fabrics(id) on delete cascade,
  meters_per_size jsonb not null default '{}'::jsonb,   -- {"M": 2.5, "L": 2.8}
  is_shoot_fabric boolean not null default false,
  preview_path text,                                    -- aperçu IA validé par la CM
  primary key (product_id, fabric_id)
);

-- Clients -----------------------------------------------------------------------
create table public.boutique_customers (
  id uuid primary key default gen_random_uuid(),
  user_id uuid unique references auth.users(id) on delete set null,
  full_name text not null,
  phone text,
  email text,
  archetype_slug text references public.boutique_archetypes(slug),
  consent_profile boolean not null default false,
  consent_marketing boolean not null default false,
  consent_marketing_at timestamptz,
  created_at timestamptz not null default now()
);

create table public.boutique_measurements (
  id uuid primary key default gen_random_uuid(),
  customer_id uuid not null references public.boutique_customers(id) on delete cascade,
  values_cm jsonb not null,            -- {"poitrine": 96, "taille": 80, ...}
  source text not null default 'manuel', -- manuel ou photo
  created_at timestamptz not null default now()
);

-- Commandes ---------------------------------------------------------------------
create type public.boutique_order_status as enum ('en_attente', 'payee', 'en_preparation', 'expediee', 'livree', 'annulee', 'remboursee');

create table public.boutique_orders (
  id uuid primary key default gen_random_uuid(),
  number text unique not null,
  customer_id uuid references public.boutique_customers(id),
  status public.boutique_order_status not null default 'en_attente',
  subtotal_xof int not null,
  discount_xof int not null default 0,
  shipping_xof int not null default 0,
  total_xof int not null,
  promo_code text,
  shipping_zone text,
  shipping_address jsonb,
  payment_method text,                 -- wave, orange_money, carte, whatsapp
  terms_accepted_at timestamptz not null,
  notes text,
  created_at timestamptz not null default now()
);

create table public.boutique_order_lines (
  id uuid primary key default gen_random_uuid(),
  order_id uuid not null references public.boutique_orders(id) on delete cascade,
  product_id uuid references public.boutique_products(id),
  variant_id uuid references public.boutique_variants(id),
  fabric_id uuid references public.boutique_fabrics(id),
  title text not null,
  size text,
  qty int not null check (qty > 0),
  unit_price_xof int not null
);

-- Une notification de paiement reçue deux fois ne crée jamais deux paiements
create table public.boutique_payments (
  id uuid primary key default gen_random_uuid(),
  order_id uuid not null references public.boutique_orders(id),
  provider text not null,
  provider_ref text not null,
  amount_xof int not null,
  fee_xof int not null default 0,
  status text not null,
  verified boolean not null default false,
  raw jsonb,
  received_at timestamptz not null default now(),
  unique (provider, provider_ref)
);

-- Comptabilité ------------------------------------------------------------------
create table public.boutique_expenses (
  id uuid primary key default gen_random_uuid(),
  spent_on date not null,
  category text not null,              -- tissus, pub, salaires, livraison, autre
  label text not null,
  amount_xof int not null check (amount_xof >= 0),
  receipt_path text,
  created_by uuid references auth.users(id),
  created_at timestamptz not null default now()
);

-- Journal : qui a fait quoi et quand
create table public.boutique_audit_log (
  id bigint generated always as identity primary key,
  actor uuid references auth.users(id),
  action text not null,
  target text,
  meta jsonb,
  at timestamptz not null default now()
);

-- Sécurité par ligne ------------------------------------------------------------
alter table public.boutique_staff enable row level security;
alter table public.boutique_chapters enable row level security;
alter table public.boutique_archetypes enable row level security;
alter table public.boutique_products enable row level security;
alter table public.boutique_variants enable row level security;
alter table public.boutique_stock enable row level security;
alter table public.boutique_fabrics enable row level security;
alter table public.boutique_product_fabrics enable row level security;
alter table public.boutique_customers enable row level security;
alter table public.boutique_measurements enable row level security;
alter table public.boutique_orders enable row level security;
alter table public.boutique_order_lines enable row level security;
alter table public.boutique_payments enable row level security;
alter table public.boutique_expenses enable row level security;
alter table public.boutique_audit_log enable row level security;

-- Catalogue : lecture publique de ce qui est publié, écriture admin et CM
create policy "chapitres publics" on public.boutique_chapters for select using (true);
create policy "archetypes publics" on public.boutique_archetypes for select using (true);
create policy "pieces publiees" on public.boutique_products for select using (published or public.boutique_has_role('{admin,cm}'));
create policy "variantes publiques" on public.boutique_variants for select using (true);
create policy "stock lisible" on public.boutique_stock for select using (true);
create policy "tissus lisibles" on public.boutique_fabrics for select using (true);
create policy "tissus des pieces" on public.boutique_product_fabrics for select using (true);

create policy "catalogue modifiable" on public.boutique_products for all using (public.boutique_has_role('{admin,cm}')) with check (public.boutique_has_role('{admin,cm}'));
create policy "variantes modifiables" on public.boutique_variants for all using (public.boutique_has_role('{admin,cm}')) with check (public.boutique_has_role('{admin,cm}'));
create policy "stock modifiable" on public.boutique_stock for all using (public.boutique_has_role('{admin,cm}')) with check (public.boutique_has_role('{admin,cm}'));
create policy "tissus modifiables" on public.boutique_fabrics for all using (public.boutique_has_role('{admin,cm}')) with check (public.boutique_has_role('{admin,cm}'));
create policy "tissus pieces modifiables" on public.boutique_product_fabrics for all using (public.boutique_has_role('{admin,cm}')) with check (public.boutique_has_role('{admin,cm}'));
create policy "chapitres modifiables" on public.boutique_chapters for all using (public.boutique_has_role('{admin}')) with check (public.boutique_has_role('{admin}'));
create policy "archetypes modifiables" on public.boutique_archetypes for all using (public.boutique_has_role('{admin}')) with check (public.boutique_has_role('{admin}'));

-- Équipe : seul l'admin nomme les gens
create policy "equipe visible par l'equipe" on public.boutique_staff for select using (public.boutique_has_role('{admin,cm,compta}'));
create policy "equipe geree par l'admin" on public.boutique_staff for all using (public.boutique_has_role('{admin}')) with check (public.boutique_has_role('{admin}'));

-- Clients : chacun voit son profil ; l'admin et la CM voient les profils et les mesures
create policy "mon profil" on public.boutique_customers for select using (user_id = auth.uid() or public.boutique_has_role('{admin,cm}'));
create policy "mon profil modifiable" on public.boutique_customers for update using (user_id = auth.uid()) with check (user_id = auth.uid());
create policy "mes mesures" on public.boutique_measurements for select using (
  exists (select 1 from public.boutique_customers c where c.id = customer_id and c.user_id = auth.uid()) or public.boutique_has_role('{admin,cm}')
);
create policy "ajouter mes mesures" on public.boutique_measurements for insert with check (
  exists (select 1 from public.boutique_customers c where c.id = customer_id and c.user_id = auth.uid())
);

-- Commandes : le client voit les siennes ; elles sont créées par le serveur seulement
create policy "mes commandes" on public.boutique_orders for select using (
  exists (select 1 from public.boutique_customers c where c.id = customer_id and c.user_id = auth.uid())
  or public.boutique_has_role('{admin,cm,compta}')
);
create policy "commandes suivies par l'equipe" on public.boutique_orders for update using (public.boutique_has_role('{admin,cm}')) with check (public.boutique_has_role('{admin,cm}'));
create policy "lignes de mes commandes" on public.boutique_order_lines for select using (
  exists (select 1 from public.boutique_orders o join public.boutique_customers c on c.id = o.customer_id where o.id = order_id and c.user_id = auth.uid())
  or public.boutique_has_role('{admin,cm,compta}')
);

-- Argent : admin et comptabilité
create policy "paiements" on public.boutique_payments for select using (public.boutique_has_role('{admin,compta}'));
create policy "depenses lisibles" on public.boutique_expenses for select using (public.boutique_has_role('{admin,compta}'));
create policy "depenses saisies" on public.boutique_expenses for all using (public.boutique_has_role('{admin,compta}')) with check (public.boutique_has_role('{admin,compta}'));
create policy "journal" on public.boutique_audit_log for select using (public.boutique_has_role('{admin}'));

-- Index utiles
create index on public.boutique_products (chapter_id);
create index on public.boutique_products (archetype_slug);
create index on public.boutique_orders (customer_id);
create index on public.boutique_orders (created_at desc);
create index on public.boutique_payments (order_id);
