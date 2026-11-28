-- ============================================================================
-- 1. Poids indicatif visible par les clients (sans exposer les prix d'achat)
-- 2. Charges sur le prix de vente dans le calcul du prix conseillé
-- 2026-11-28 — à exécuter en une fois dans Supabase > SQL Editor.
-- ============================================================================
begin;

-- ── 1. Fourchette de poids par produit ─────────────────────────────────────
-- Les relevés de prix (observations_marche) restent réservés à l'admin : cette fonction
-- ne renvoie QUE les poids (min, max, moyenne) des produits en vente.
create or replace function public.poids_indicatifs()
returns table (produit_id uuid, poids_min integer, poids_max integer, poids_moyen integer, nb_releves integer)
language sql
stable
security definer
set search_path = public
as $$
  select p.id,
         min(o.poids_g)::integer,
         max(o.poids_g)::integer,
         round(avg(o.poids_g))::integer,
         count(o.poids_g)::integer
  from produits p
  join observations_marche o on o.morceau_id = p.morceau_id
  where p.visible and o.poids_g is not null
  group by p.id
$$;

grant execute on function public.poids_indicatifs() to anon, authenticated;

-- ── 2. Charges prélevées sur le prix de vente ──────────────────────────────
-- Modifiables dans Admin > Frais & suppléments.
insert into public.config_calculateur (cle, label, valeur, unite, type, supprimable) values
  ('charges_cotisations_pct', 'Cotisations sociales (micro-entreprise)', 12.3, '%', 'charges', false),
  ('charges_paiement_pct', 'Frais de paiement (Stripe) — part en %', 1.5, '%', 'charges', false),
  ('charges_paiement_fixe', 'Frais de paiement (Stripe) — part fixe', 0.25, '€', 'charges', false)
on conflict (cle) do nothing;

commit;
