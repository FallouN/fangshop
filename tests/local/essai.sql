create or replace function public.boutique_photo_valable(p text) returns boolean language sql immutable set search_path = '' as $$
  select p is null or p ~ '^(photos|collection|models|video)/[A-Za-z0-9/_.-]+\.(webp|jpg|jpeg|png|avif)$' or p ~ '^http://localhost:54321/storage/v1/object/public/boutique/[A-Za-z0-9/_.-]+\.(webp|jpg|jpeg|png|avif)$'; $$;
insert into boutique_invitations(email,role,nom) values('fallou@test.sn','admin','Fallou') on conflict do nothing;

create or replace function public.boutique_modele_valable(p text) returns boolean language sql immutable set search_path = '' as $$
  select p is null or p ~ '^models/[A-Za-z0-9/_.-]+\.glb$' or p ~ '^http://localhost:54321/storage/v1/object/public/boutique-medias/[A-Za-z0-9/_.-]+\.glb$'; $$;
