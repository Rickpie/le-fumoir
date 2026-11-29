-- ============================================================================
-- 2026-11-29 — Inserts : coût d'achat et temps de travail, pour calculer un supplément conseillé
-- À exécuter dans Supabase > SQL Editor. Peut être relancé sans risque.
-- ============================================================================
alter table public.inserts add column if not exists cout_achat numeric not null default 0;  -- € par insert
alter table public.inserts add column if not exists temps_min integer not null default 0;   -- minutes de travail par insert

select nom, prix_supplement, cout_achat, temps_min from public.inserts order by nom;
