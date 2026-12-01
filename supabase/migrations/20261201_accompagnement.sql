-- ============================================================================
-- 2026-12-01 — Catégories « Accompagnement » (huiles, sels…)
--   - fumés en même temps qu'une commande de viande/poisson : aucune séance de fumoir dans leur prix
--   - pas de prix dégressif
--   - ne peuvent pas être commandés seuls (au moins un produit d'une autre catégorie dans le panier)
-- Remplace la case « fumé d'avance » des pièces (gardée en base pour les futurs produits en stock).
-- Peut être relancé sans risque.
-- ============================================================================
begin;

alter table public.categories add column if not exists accompagnement boolean not null default false;

-- Les pièces cochées « fumé d'avance » repassent à la normale (le réglage passe sur la catégorie)
update public.morceaux set fume_avance = false where fume_avance;

commit;

select nom, accompagnement from public.categories order by ordre;
