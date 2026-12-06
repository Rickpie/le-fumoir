-- ============================================================================
-- Comptabilité — 2026-12-06
-- À exécuter en une fois dans Supabase > SQL Editor. Tout ou rien (transaction).
-- Peut être relancé sans risque.
--
-- 1. Table compta_mouvements : achats (registre des achats) et ventes faites
--    hors du site (livre des recettes), saisis à la main dans l'admin.
-- 2. Dossier privé « justificatifs » : photos / PDF des factures d'achat.
-- 3. Commandes du site : date d'encaissement et de remboursement notées
--    automatiquement quand le statut change (le livre des recettes s'en sert).
-- ============================================================================
begin;

-- ── 1. MOUVEMENTS SAISIS À LA MAIN ──────────────────────────────────────────
create table if not exists public.compta_mouvements (
  id uuid primary key default gen_random_uuid(),
  type text not null check (type in ('achat', 'recette')),
  date date not null default current_date,       -- date de paiement / d'encaissement
  tiers text not null default '',                -- fournisseur (achat) ou client (recette)
  libelle text not null default '',              -- ce qui a été acheté / vendu
  categorie text not null default 'autre',
  montant numeric(10, 2) not null check (montant <> 0), -- négatif = avoir / remboursement
  mode_paiement text not null default 'carte',
  reference text not null default '',            -- n° de facture ou de ticket
  justificatif text,                             -- chemin du fichier dans le dossier « justificatifs »
  notes text not null default '',
  created_at timestamptz not null default now(),
  updated_at timestamptz not null default now()
);

create index if not exists compta_mouvements_date on public.compta_mouvements (date);

alter table public.compta_mouvements enable row level security;
drop policy if exists compta_mouvements_admin on public.compta_mouvements;
create policy compta_mouvements_admin on public.compta_mouvements
  for all using (public.is_admin()) with check (public.is_admin());

-- ── 2. JUSTIFICATIFS : dossier privé, admin seulement ───────────────────────
insert into storage.buckets (id, name, public)
values ('justificatifs', 'justificatifs', false)
on conflict (id) do update set public = false;

drop policy if exists justificatifs_lecture_admin on storage.objects;
create policy justificatifs_lecture_admin on storage.objects
  for select using (bucket_id = 'justificatifs' and public.is_admin());

drop policy if exists justificatifs_ajout_admin on storage.objects;
create policy justificatifs_ajout_admin on storage.objects
  for insert with check (bucket_id = 'justificatifs' and public.is_admin());

drop policy if exists justificatifs_suppression_admin on storage.objects;
create policy justificatifs_suppression_admin on storage.objects
  for delete using (bucket_id = 'justificatifs' and public.is_admin());

-- ── 3. COMMANDES : dates d'encaissement et de remboursement ─────────────────
alter table public.commandes add column if not exists encaisse_le timestamptz;
alter table public.commandes add column if not exists rembourse_le timestamptz;

-- Encaissée = passe de « à valider » (ou paiement en cours) à une étape payée.
-- Remboursée = une commande encaissée passe en « annulée ».
create or replace function public.dater_encaissement()
returns trigger
language plpgsql
set search_path = public
as $$
begin
  if new.statut in ('confirmee', 'en_preparation', 'expediee') and new.encaisse_le is null then
    new.encaisse_le := now();
  end if;
  if new.statut = 'annulee' and new.encaisse_le is not null and new.rembourse_le is null then
    new.rembourse_le := now();
  end if;
  return new;
end;
$$;

drop trigger if exists commandes_dater_encaissement on public.commandes;
create trigger commandes_dater_encaissement
  before insert or update of statut on public.commandes
  for each row execute function public.dater_encaissement();

-- Commandes déjà encaissées avant cette mise à jour : on prend leur date de création
update public.commandes set encaisse_le = created_at
where encaisse_le is null and statut in ('confirmee', 'en_preparation', 'expediee');

commit;
