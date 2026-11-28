-- ============================================================================
-- Épices / inserts proposés selon la catégorie (ex : insert Figue → Canard uniquement)
-- 2026-11-28 — à exécuter en une fois dans Supabase > SQL Editor.
--
-- `categories` = liste des catégories où l'option est proposée au client.
--   NULL = toutes les catégories ; tableau vide = aucune.
-- Les liens produit ↔ option (produit_epices / produit_inserts) restent la référence
-- pour la boutique ; ce champ sert à les régler automatiquement.
-- ============================================================================
begin;

alter table public.epices add column if not exists categories uuid[];
alter table public.inserts add column if not exists categories uuid[];

-- Point de départ : on reprend ce qui est déjà en place (catégories des produits
-- qui proposent déjà chaque option). Une option utilisée nulle part = aucune catégorie.
update public.epices e set categories = coalesce((
  select array_agg(distinct p.categorie_id)
  from public.produit_epices pe join public.produits p on p.id = pe.produit_id
  where pe.epice_id = e.id and p.categorie_id is not null
), '{}');

update public.inserts i set categories = coalesce((
  select array_agg(distinct p.categorie_id)
  from public.produit_inserts pi join public.produits p on p.id = pi.produit_id
  where pi.insert_id = i.id and p.categorie_id is not null
), '{}');

commit;
