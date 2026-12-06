-- ============================================================================
-- Factures hors site et factures aux professionnels — 2026-12-06
-- À exécuter en une fois dans Supabase > SQL Editor (après 20261206_comptabilite.sql).
-- Tout ou rien (transaction). Peut être relancé sans risque.
--
-- 1. Une facture peut venir d'une commande du site, d'une vente saisie dans le
--    livre des recettes (espèces, Wero…), ou être faite librement (ex. un bar
--    qui paiera plus tard). Une vente qui a une facture ne peut plus être
--    supprimée (conservation 10 ans).
-- 2. Mentions pour les clients professionnels : SIREN du client, adresse de
--    livraison, date de la vente, échéance du paiement, nature de l'opération.
-- ============================================================================
begin;

alter table public.factures alter column commande_id drop not null;

alter table public.factures add column if not exists mouvement_id uuid
  references public.compta_mouvements (id) on delete restrict;

create unique index if not exists factures_mouvement_unique
  on public.factures (mouvement_id) where mouvement_id is not null;

-- Une facture ne vient jamais à la fois d'une commande et d'une vente hors site
alter table public.factures drop constraint if exists factures_origine;
alter table public.factures add constraint factures_origine
  check (commande_id is null or mouvement_id is null);

-- ── 2. MENTIONS POUR LES CLIENTS PROFESSIONNELS ─────────────────────────────
alter table public.factures add column if not exists client_siren text not null default '';
alter table public.factures add column if not exists adresse_livraison text not null default '';
alter table public.factures add column if not exists date_livraison date;
alter table public.factures add column if not exists date_echeance date;
alter table public.factures add column if not exists nature_operation text not null default 'Livraison de biens';

commit;
