-- ============================================================================
-- 2026-12-01 — Formats (contenances) d'un produit : ex. Huile 250 ml / 1 L, Sel 100 g / 1 kg
-- Le client choisit le format sur la fiche ; le prix vient du format.
-- Peut être relancé sans risque.
-- ============================================================================
begin;

-- Unité de la pièce : kg (relevés en €/kg, poids en g) ou L (relevés en €/L, volume en ml)
alter table public.morceaux add column if not exists unite text not null default 'kg';

create table if not exists public.produit_formats (
  id uuid primary key default gen_random_uuid(),
  produit_id uuid not null references public.produits(id) on delete cascade,
  nom text not null,                       -- ex : « 250 ml », « Pot de 100 g »
  quantite numeric not null default 0,     -- en g (pièce au kg) ou en ml (pièce au litre)
  profil_id uuid references public.profils_preparation(id) on delete set null, -- méthode (emballage…) de ce format
  temps_min integer not null default 0,    -- temps de travail par unité (remplir, étiqueter…)
  prix numeric not null default 0,         -- prix de vente du format
  ordre integer not null default 0,
  created_at timestamptz not null default now()
);
create index if not exists produit_formats_produit on public.produit_formats(produit_id);

alter table public.produit_formats enable row level security;
drop policy if exists produit_formats_lecture on public.produit_formats;
create policy produit_formats_lecture on public.produit_formats for select using (true);
drop policy if exists produit_formats_admin on public.produit_formats;
create policy produit_formats_admin on public.produit_formats
  for all using (public.is_admin()) with check (public.is_admin());

commit;
