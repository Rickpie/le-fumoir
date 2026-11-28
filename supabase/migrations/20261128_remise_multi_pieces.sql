-- ============================================================================
-- Prix dégressif : remise automatique par pièce supplémentaire dans une commande
-- 2026-11-28 — à exécuter en une fois dans Supabase > SQL Editor.
--
-- Chaque produit inclut la totalité des frais de tournée (une pièce seule reste rentable).
-- Dès la 2e pièce, chaque pièce en plus donne droit à une remise (réglable dans l'admin,
-- Frais & suppléments) : la part de tournée qui n'est plus à payer deux fois.
-- ============================================================================
begin;

-- Le panier (visiteurs) doit pouvoir lire la remise, comme les frais de livraison
drop policy if exists config_frais_lecture_publique on public.config_calculateur;
create policy config_frais_lecture_publique on public.config_calculateur
  for select using (type in ('commande', 'tournee', 'remise'));

-- Valeur de départ : frais de tournée × (1 + marge)
insert into public.config_calculateur (cle, label, valeur, unite, type, supprimable)
select
  'remise_piece_supplementaire',
  'Remise par pièce supplémentaire',
  round(
    coalesce((select sum(valeur) from public.config_calculateur where type = 'tournee'), 0)
    * (1 + coalesce((select valeur from public.config_calculateur where cle = 'marge_defaut'), 30) / 100.0)
  , 2),
  '€',
  'remise',
  false
on conflict (cle) do nothing;

-- Le prix conseillé compte désormais la tournée entière dans chaque pièce
update public.config_calculateur set valeur = 1 where cle = 'nb_pieces_tournee';

commit;
