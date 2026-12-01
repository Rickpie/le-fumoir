-- ============================================================================
-- 2026-12-01 — Pièces « fumées d'avance » (huile, sel, plus tard prêt à déguster)
--   - pas de tournée entière dans leur prix (le fumage passe par un frais de la méthode)
--   - pas de prix dégressif (ni remise, ni comptées dans le nombre de pièces)
-- Peut être relancé sans risque.
-- ============================================================================
begin;

alter table public.morceaux add column if not exists fume_avance boolean not null default false;

-- Pour la fiche boutique : savoir si un produit est hors prix dégressif,
-- sans rendre la table des pièces lisible par les visiteurs.
create or replace function public.produit_fume_avance(p_id uuid)
returns boolean
language sql
stable
security definer
set search_path = public
as $$
  select coalesce((select m.fume_avance from produits p join morceaux m on m.id = p.morceau_id where p.id = p_id), false)
$$;

grant execute on function public.produit_fume_avance(uuid) to anon, authenticated;

commit;
