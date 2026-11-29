-- ============================================================================
-- 2026-11-29 — Reconnecter le produit « Magret de canard fumé » à la pièce « Magret »
--              (recréée à la main) + empêcher la base de supprimer une pièce utilisée par un produit
-- À exécuter en une fois dans Supabase > SQL Editor. Tout ou rien (transaction).
-- ============================================================================
begin;

-- ── 1. PROTECTION : supprimer une pièce utilisée par un produit est désormais refusé ──
-- (avant : la pièce était supprimée et le produit simplement « détaché »)
do $$
declare r record;
begin
  for r in select conname, pg_get_constraintdef(oid) as def from pg_constraint
           where contype = 'f' and conrelid = 'public.produits'::regclass
             and confrelid = 'public.morceaux'::regclass and confdeltype <> 'r' loop
    execute format('alter table public.produits drop constraint %I', r.conname);
    execute format('alter table public.produits add constraint %I %s', r.conname,
      regexp_replace(r.def, 'ON DELETE (SET NULL|CASCADE|NO ACTION|SET DEFAULT)', '') || ' ON DELETE RESTRICT');
  end loop;
end $$;

-- ── 2. RECONNEXION : le produit Magret retrouve sa pièce (celle nommée « Magret… » en Canard qui a le plus de relevés) ──
update public.produits set morceau_id = (
  select m.id from public.morceaux m
  where m.nom ilike 'magret%' and m.categorie_id = '0a433a53-b888-4c43-9948-b5a836c6ddb5'
  order by (select count(*) from public.observations_marche o where o.morceau_id = m.id) desc limit 1)
where id = '43a607ab-f15e-4524-8a95-f23d6f8cb8ac' and morceau_id is null;

commit;

-- Vérification (doit afficher « Magret de canard fumé | Magret | 5 ») :
select p.nom as produit, m.nom as piece, (select count(*) from public.observations_marche o where o.morceau_id = m.id) as releves
from public.produits p left join public.morceaux m on m.id = p.morceau_id
where p.id = '43a607ab-f15e-4524-8a95-f23d6f8cb8ac';
