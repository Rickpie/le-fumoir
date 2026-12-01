-- ============================================================================
-- 2026-12-01 — Marge par catégorie (vide = marge par défaut de Frais & marge)
-- Peut être relancé sans risque.
-- ============================================================================
alter table public.categories add column if not exists marge numeric;

select nom, marge from public.categories order by ordre;
