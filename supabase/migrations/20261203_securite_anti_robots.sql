-- ============================================================================
-- 2026-12-03 — Sécurité : anti-robots et nettoyage
-- À coller dans Supabase → SQL Editor → Run. Peut être relancé sans risque.
--
-- 1. Formulaire de contact : longueurs maximum, e-mail valide, 3 messages / heure / adresse,
--    30 messages / heure au total (un robot ne peut plus remplir la boîte de réception).
-- 2. Compteur de visites : un même visiteur n'est compté qu'une fois par 30 minutes,
--    1 000 visites / heure maximum (un robot ne peut plus gonfler les statistiques ni la base).
-- 3. Compteur de clics produits : seulement sur les produits en vente.
-- 4. Photos : 3 Mo maximum, images uniquement (JPEG, PNG, WebP, GIF).
-- 5. Suppression d'une fonction orpheline (incrementer_clics_tutoriel : la table tutoriels n'existe plus).
-- 6. Factures : numéro unique, une seule facture par commande, et plus aucune suppression possible
--    (obligation légale de conservation 10 ans).
-- 7. Notes privées sur les clients : déplacées dans une table que seul l'admin peut lire
--    (avant, le client pouvait lire la note écrite sur lui dans son propre profil).
-- ============================================================================

-- 1. Messages de contact ------------------------------------------------------
create index if not exists messages_contact_created_at_idx on public.messages_contact (created_at);

create or replace function public.controler_message_contact()
returns trigger language plpgsql security definer set search_path = public as $$
begin
  if public.is_admin() then return new; end if;
  new.nom := left(trim(coalesce(new.nom, '')), 100);
  new.email := lower(trim(coalesce(new.email, '')));
  new.message := trim(coalesce(new.message, ''));
  new.lu := false;
  new.created_at := now();
  if new.nom = '' or length(new.message) < 2 or length(new.message) > 5000
     or length(new.email) > 200 or new.email !~ '^[^@\s]+@[^@\s]+\.[^@\s]+$' then
    raise exception 'Message invalide';
  end if;
  if (select count(*) from messages_contact where email = new.email and created_at > now() - interval '1 hour') >= 3
     or (select count(*) from messages_contact where created_at > now() - interval '1 hour') >= 30 then
    raise exception 'Trop de messages, réessayez plus tard';
  end if;
  return new;
end $$;

drop trigger if exists controler_message_contact on public.messages_contact;
create trigger controler_message_contact before insert on public.messages_contact
  for each row execute function public.controler_message_contact();

-- 2. Visites ------------------------------------------------------------------
create index if not exists visites_visiteur_created_idx on public.visites (visiteur_id, created_at);
create index if not exists visites_created_at_idx on public.visites (created_at);

create or replace function public.controler_visite()
returns trigger language plpgsql security definer set search_path = public as $$
begin
  new.created_at := now();
  -- Identifiant absent ou anormal, visiteur déjà compté il y a moins de 30 min, ou afflux massif : ignoré sans erreur
  if new.visiteur_id is null or length(new.visiteur_id) > 64
     or exists (select 1 from visites where visiteur_id = new.visiteur_id and created_at > now() - interval '30 minutes')
     or (select count(*) from visites where created_at > now() - interval '1 hour') >= 1000 then
    return null;
  end if;
  return new;
end $$;

drop trigger if exists controler_visite on public.visites;
create trigger controler_visite before insert on public.visites
  for each row execute function public.controler_visite();

-- 3. Clics produits : uniquement les produits en vente -------------------------
create or replace function public.incrementer_clics_produit(produit_id uuid)
returns void language plpgsql security definer set search_path = public as $$
begin
  update produits set nbr_clics = coalesce(nbr_clics, 0) + 1 where id = produit_id and visible;
end $$;

-- 4. Photos : taille et types autorisés ----------------------------------------
update storage.buckets
set file_size_limit = 3145728,
    allowed_mime_types = array['image/jpeg', 'image/png', 'image/webp', 'image/gif']
where id = 'photos-produits';

-- 5. Fonction orpheline ----------------------------------------------------------
drop function if exists public.incrementer_clics_tutoriel(uuid);

-- 6. Factures -------------------------------------------------------------------
do $$ begin
  if not exists (select 1 from pg_constraint where conname = 'factures_numero_unique') then
    alter table public.factures add constraint factures_numero_unique unique (numero);
  end if;
  if not exists (select 1 from pg_constraint where conname = 'factures_commande_unique') then
    alter table public.factures add constraint factures_commande_unique unique (commande_id);
  end if;
end $$;
drop policy if exists "admin only" on public.factures;
drop policy if exists factures_admin_lecture on public.factures;
drop policy if exists factures_admin_ajout on public.factures;
drop policy if exists factures_admin_modif on public.factures;
create policy factures_admin_lecture on public.factures for select using (public.is_admin());
create policy factures_admin_ajout on public.factures for insert with check (public.is_admin());
create policy factures_admin_modif on public.factures for update using (public.is_admin()) with check (public.is_admin());

-- 7. Notes privées clients ----------------------------------------------------------
create table if not exists public.notes_clients (
  profil_id uuid primary key references public.profils(id) on delete cascade,
  note text not null default '',
  updated_at timestamptz not null default now()
);
alter table public.notes_clients enable row level security;
drop policy if exists notes_clients_admin on public.notes_clients;
create policy notes_clients_admin on public.notes_clients for all using (public.is_admin()) with check (public.is_admin());

do $$ begin
  if exists (select 1 from information_schema.columns where table_schema = 'public' and table_name = 'profils' and column_name = 'note_admin') then
    insert into public.notes_clients (profil_id, note)
      select id, note_admin from public.profils where coalesce(note_admin, '') <> ''
      on conflict (profil_id) do nothing;
  end if;
end $$;

-- Le garde-fou du profil ne parle plus de la note (colonne supprimée juste après)
create or replace function public.proteger_champs_profil()
returns trigger language plpgsql security definer set search_path = public as $$
begin
  if auth.uid() is null or public.is_admin() then
    return new;
  end if;
  if tg_op = 'INSERT' then
    new.role := 'client';
    new.banni := false;
    new.email := (select email from auth.users where id = new.id);
    new.created_at := now();
  else
    new.role := old.role;
    new.banni := old.banni;
    new.email := old.email;
    new.created_at := old.created_at;
  end if;
  return new;
end $$;

alter table public.profils drop column if exists note_admin;

-- Vérification : doit afficher les 2 déclencheurs et la limite de taille
select 'déclencheur' as quoi, trigger_name as nom from information_schema.triggers
 where trigger_name in ('controler_message_contact', 'controler_visite')
union all
select 'photos', file_size_limit::text from storage.buckets where id = 'photos-produits'
union all
select 'notes clients', count(*)::text from public.notes_clients;
