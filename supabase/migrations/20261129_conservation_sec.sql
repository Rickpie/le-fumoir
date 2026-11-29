-- ============================================================================
-- 2026-11-29 — Produits : conservation en 2 temps
--   conservation      = pendant le séchage (chez le client)
--   conservation_sec  = une fois sec (NOUVEAU)
-- À exécuter dans Supabase > SQL Editor. Peut être relancé sans risque.
-- ============================================================================
alter table public.produits add column if not exists conservation_sec text;

select nom, conservation as pendant_sechage, conservation_sec as une_fois_sec from public.produits order by nom;
