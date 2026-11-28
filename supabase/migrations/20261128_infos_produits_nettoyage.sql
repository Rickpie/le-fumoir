-- ============================================================================
-- Infos alimentaires produits + suppression des anciennes tables tutoriels
-- 2026-11-28 — à exécuter en une fois dans Supabase > SQL Editor.
-- ============================================================================
begin;

-- ── 1. Informations obligatoires sur les fiches produits ───────────────────
alter table public.produits add column if not exists allergenes text;
alter table public.produits add column if not exists conservation text;

-- ── 2. Anciennes tables du volet tutoriels (fonctionnalité retirée) ────────
-- Aucune table de la boutique (commandes, factures, produits) n'en dépend.
-- Les tables de liaison d'abord, puis les tables principales.
drop table if exists public.tutoriel_achats;
drop table if exists public.tutoriel_categories;
drop table if exists public.pack_tutoriels;
drop table if exists public.pack_produits;
drop table if exists public.pack_fichiers;
drop table if exists public.avis;
drop table if exists public.fichiers_telechargeables;
drop table if exists public.packs;
drop table if exists public.tutoriels;
drop table if exists public.categorie_tutoriels;

commit;
