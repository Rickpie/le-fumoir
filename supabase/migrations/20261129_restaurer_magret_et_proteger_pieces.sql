-- ============================================================================
-- 2026-11-29 — Restaurer la pièce « Magret » supprimée par erreur
--              + empêcher la base de supprimer une pièce utilisée par un produit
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

-- ── 2. RESTAURATION : recréer « Magret » (Canard, Viande fumée, 15 min) ──
-- Les 5 anciens relevés sont perdus : on en remet un seul, égal à leur moyenne
-- (20,37 €/kg · 431 g), pour retrouver le même prix conseillé (26 €).
with piece as (
  insert into public.morceaux (nom, categorie_id, profil_id, temps_prep_min, actif)
  select 'Magret', '0a433a53-b888-4c43-9948-b5a836c6ddb5', 'e39a1ce5-c499-4ab3-a7b4-73a0ffcac432', 15, true
  where not exists (select 1 from public.morceaux where nom = 'Magret'
                    and categorie_id = '0a433a53-b888-4c43-9948-b5a836c6ddb5')
  returning id
), releve as (
  insert into public.observations_marche (morceau_id, prix_kg, poids_g, prix_piece, magasin, date_observation)
  select id, 20.37, 431, 8.78, 'Moyenne des anciens relevés', current_date from piece
  returning morceau_id
)
update public.produits set morceau_id = (select morceau_id from releve)
where id = '43a607ab-f15e-4524-8a95-f23d6f8cb8ac' and morceau_id is null
  and exists (select 1 from releve);

commit;

-- Vérification (doit afficher « Magret de canard fumé | Magret ») :
select p.nom as produit, m.nom as piece
from public.produits p left join public.morceaux m on m.id = p.morceau_id
where p.id = '43a607ab-f15e-4524-8a95-f23d6f8cb8ac';
