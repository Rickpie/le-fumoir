-- ============================================================================
-- 2026-11-29 — Illustration propre à chaque catégorie (affichée quand un produit n'a pas de photo)
-- À exécuter dans Supabase > SQL Editor. Peut être relancé sans risque.
-- ============================================================================
alter table public.categories add column if not exists illustration_url text;

select nom, illustration_url from public.categories order by ordre;
