-- ============================================================================
-- Sécurité de la base — 2026-11-28
-- À exécuter en une fois dans Supabase > SQL Editor.
-- Tout est dans une transaction : si une ligne échoue, rien n'est appliqué.
-- ============================================================================
begin;

-- ── 1. Fonction is_admin() : SECURITY DEFINER obligatoire ──────────────────
-- Les règles de `profils` appellent is_admin(), qui lit `profils` : sans
-- SECURITY DEFINER, activer la protection sur `profils` provoquerait une boucle.
create or replace function public.is_admin()
returns boolean
language sql
stable
security definer
set search_path = public
as $$
  select exists (select 1 from profils where id = auth.uid() and role = 'admin')
$$;

-- ── 2. PROFILS : protection activée ────────────────────────────────────────
alter table public.profils enable row level security;

-- Chaque client peut lire son propre profil (sinon le site ne le reconnaît plus)
drop policy if exists profils_select_own on public.profils;
create policy profils_select_own on public.profils
  for select using (id = auth.uid());

-- Un client ne peut pas modifier son rôle, son bannissement ni la note admin :
-- ces champs sont remis à leur valeur d'origine s'il essaie.
create or replace function public.proteger_champs_profil()
returns trigger
language plpgsql
security definer
set search_path = public
as $$
begin
  -- auth.uid() vide = action serveur (fonctions, triggers, éditeur SQL) : autorisée
  if auth.uid() is null or public.is_admin() then
    return new;
  end if;
  if tg_op = 'INSERT' then
    new.role := 'client';
    new.banni := false;
    new.note_admin := null;
  else
    new.role := old.role;
    new.banni := old.banni;
    new.note_admin := old.note_admin;
  end if;
  return new;
end;
$$;

drop trigger if exists proteger_champs_profil on public.profils;
create trigger proteger_champs_profil
  before insert or update on public.profils
  for each row execute function public.proteger_champs_profil();

-- Création du profil à l'inscription : reprend nom, adresse… transmis par le site
create or replace function public.handle_new_user()
returns trigger
language plpgsql
security definer
set search_path = public
as $$
begin
  insert into profils (id, role, prenom, nom, adresse, code_postal, telephone)
  values (
    new.id,
    'client',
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

-- ── 3. COMMANDES : protection activée ──────────────────────────────────────
alter table public.commandes enable row level security;

-- Chaque client voit ses propres commandes (page Profil)
drop policy if exists commandes_select_own on public.commandes;
create policy commandes_select_own on public.commandes
  for select using (profil_id = auth.uid());

-- Les commandes sont créées uniquement par le serveur de paiement (qui recalcule
-- les prix) : un client ne doit pas pouvoir en créer une lui-même.
drop policy if exists commandes_insert_own on public.commandes;

-- ── 4. CONFIG : les frais de commande et de préparation sont publics ───────
-- (affichés dans le panier ; la marge et les coûts restent réservés à l'admin)
drop policy if exists config_frais_lecture_publique on public.config_calculateur;
create policy config_frais_lecture_publique on public.config_calculateur
  for select using (type in ('commande', 'tournee'));

-- ── 5. PARAMÈTRES DE FACTURATION : réservés à l'admin ──────────────────────
drop policy if exists "lecture publique" on public.parametres_facturation;

-- ── 6. Compteur de clics : doit fonctionner pour les visiteurs ─────────────
create or replace function public.incrementer_clics_produit(produit_id uuid)
returns void
language plpgsql
security definer
set search_path = public
as $$
begin
  update produits set nbr_clics = nbr_clics + 1 where id = produit_id;
end;
$$;

-- ── 7. STOCKAGE DES PHOTOS : lecture publique, modification admin ──────────
drop policy if exists "acces complet temporaire 75a75i_0" on storage.objects;
drop policy if exists "acces complet temporaire 75a75i_1" on storage.objects;
drop policy if exists "acces complet temporaire 75a75i_2" on storage.objects;
drop policy if exists "acces complet temporaire 75a75i_3" on storage.objects;

drop policy if exists photos_lecture_publique on storage.objects;
create policy photos_lecture_publique on storage.objects
  for select using (bucket_id = 'photos-produits');

drop policy if exists photos_ajout_admin on storage.objects;
create policy photos_ajout_admin on storage.objects
  for insert with check (bucket_id = 'photos-produits' and public.is_admin());

drop policy if exists photos_modif_admin on storage.objects;
create policy photos_modif_admin on storage.objects
  for update using (bucket_id = 'photos-produits' and public.is_admin());

drop policy if exists photos_suppression_admin on storage.objects;
create policy photos_suppression_admin on storage.objects
  for delete using (bucket_id = 'photos-produits' and public.is_admin());

commit;
