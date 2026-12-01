-- ============================================================================
-- 2026-12-01 — Simplification des formats
--   - emballage (bouteille, pot…) : directement sur le format, plus besoin d'une méthode par bouteille
--   - coût du fumage d'une pièce « fumée d'avance » : sur la pièce (€ par kg ou par litre)
-- Les formats existants qui utilisaient une méthode reprennent ses frais « par pièce » comme emballage.
-- Peut être relancé sans risque.
-- ============================================================================
begin;

alter table public.produit_formats add column if not exists cout_emballage numeric not null default 0;
alter table public.morceaux add column if not exists cout_fumage_kg numeric not null default 0;

-- Reprise des formats existants : frais « par pièce » de leur méthode → emballage, puis plus de méthode
update public.produit_formats f
set cout_emballage = coalesce((
      select sum(coalesce(fr.montant, 0) * coalesce(fr.quantite, 1))
      from public.frais_variables_profil fr
      where fr.profil_id = f.profil_id and coalesce(fr.type_calcul, 'fixe') <> 'poids'
    ), 0),
    profil_id = null
where f.profil_id is not null;

commit;

select p.nom as produit, f.nom as format, f.cout_emballage
from public.produit_formats f join public.produits p on p.id = f.produit_id
order by p.nom, f.quantite;
