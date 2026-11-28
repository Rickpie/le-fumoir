-- ============================================================================
-- Email et date d'inscription visibles dans l'admin (fiche client)
-- 2026-11-28 — à exécuter en une fois dans Supabase > SQL Editor.
-- L'email du compte est stocké par Supabase dans auth.users, invisible pour le site :
-- on en garde une copie dans profils, tenue à jour automatiquement.
-- ============================================================================
begin;

alter table public.profils add column if not exists email text;
alter table public.profils add column if not exists created_at timestamptz;

-- Reprise des comptes existants
update public.profils p
set email = u.email, created_at = coalesce(p.created_at, u.created_at)
from auth.users u where u.id = p.id;

alter table public.profils alter column created_at set default now();

-- Nouveaux comptes : email et date recopiés à l'inscription
create or replace function public.handle_new_user()
returns trigger
language plpgsql
security definer
set search_path = public
as $$
begin
  insert into profils (id, role, email, created_at, prenom, nom, adresse, code_postal, telephone)
  values (
    new.id, 'client', new.email, now(),
    new.raw_user_meta_data ->> 'prenom',
    new.raw_user_meta_data ->> 'nom',
    new.raw_user_meta_data ->> 'adresse',
    new.raw_user_meta_data ->> 'code_postal',
    new.raw_user_meta_data ->> 'telephone'
  )
  on conflict (id) do nothing;
  return new;
end;
$$;

-- Un client ne peut pas modifier lui-même la copie de son email ni sa date d'inscription
create or replace function public.proteger_champs_profil()
returns trigger
language plpgsql
security definer
set search_path = public
as $$
begin
  if auth.uid() is null or public.is_admin() then
    return new;
  end if;
  if tg_op = 'INSERT' then
    new.role := 'client';
    new.banni := false;
    new.note_admin := null;
    new.email := (select email from auth.users where id = new.id);
    new.created_at := now();
  else
    new.role := old.role;
    new.banni := old.banni;
    new.note_admin := old.note_admin;
    new.email := old.email;
    new.created_at := old.created_at;
  end if;
  return new;
end;
$$;

commit;
