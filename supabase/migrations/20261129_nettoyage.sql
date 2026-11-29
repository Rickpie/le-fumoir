-- ============================================================================
-- 2026-11-29 — Grand nettoyage de la base (après vérification avec verification_nettoyage.sql)
-- À exécuter dans Supabase > SQL Editor. Tout ou rien (transaction). Peut être relancé sans risque.
-- ============================================================================
begin;

-- 1. Table d'une ancienne version, vide, inconnue du site
drop table if exists public.recette_composants;

-- 2. Anciennes colonnes de conservation (remplacées par Catalogue → Conservation)
alter table public.produits drop column if exists conservation;
alter table public.produits drop column if exists conservation_sec;

-- 3. Catégorie de test vide (seulement si elle n'a toujours ni pièce ni produit)
delete from public.categories c
where c.nom = 'test 1'
  and not exists (select 1 from public.morceaux m where m.categorie_id = c.id)
  and not exists (select 1 from public.produits p where p.categorie_id = c.id);

commit;

-- Vérification : doit afficher les catégories restantes (sans « test 1 »)
select nom from public.categories order by ordre;
