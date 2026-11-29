-- ============================================================================
-- 2026-11-29 — Modèles de conservation (ex : Viande, Poisson), choisis dans la fiche produit
-- À exécuter dans Supabase > SQL Editor. Peut être relancé sans risque.
-- ============================================================================
begin;

create table if not exists public.modeles_conservation (
  id uuid primary key default gen_random_uuid(),
  nom text not null,
  texte text not null default '',
  ordre integer not null default 0,
  created_at timestamptz not null default now()
);

alter table public.modeles_conservation enable row level security;
drop policy if exists modeles_conservation_lecture on public.modeles_conservation;
create policy modeles_conservation_lecture on public.modeles_conservation for select using (true);
drop policy if exists modeles_conservation_admin on public.modeles_conservation;
create policy modeles_conservation_admin on public.modeles_conservation
  for all using (public.is_admin()) with check (public.is_admin());

-- Le produit pointe vers un modèle (si le modèle est supprimé, le produit reprend le texte par défaut)
alter table public.produits add column if not exists conservation_modele_id uuid
  references public.modeles_conservation(id) on delete set null;

-- Deux modèles de départ (seulement si la table est vide), à modifier ensuite dans Catalogue → Conservation
insert into public.modeles_conservation (nom, texte, ordre)
select * from (values
  ('Viande', 'Une fois le séchage terminé, mettez la pièce sous vide et gardez-la au réfrigérateur : elle se conserve plusieurs semaines. Sans mise sous vide, elle continue de sécher et durcit jusqu''à devenir immangeable.', 1),
  ('Poisson', 'À conserver au réfrigérateur, entre 0 et 4 °C. À consommer rapidement après ouverture.', 2)
) as v(nom, texte, ordre)
where not exists (select 1 from public.modeles_conservation);

commit;

select nom, texte from public.modeles_conservation order by ordre;
