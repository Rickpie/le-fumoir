-- ============================================================================
-- Sécurité — 2026-11-29 (suite de l'audit)
-- À exécuter en une fois dans Supabase > SQL Editor. Tout ou rien (transaction).
-- Peut être relancé sans risque.
-- ============================================================================
begin;

-- ── 1. PHOTOS DES PRODUITS : n'importe qui pouvait en ajouter, modifier ou supprimer ──
-- Désormais : tout le monde peut les voir, seul l'admin peut les changer.
do $$
declare r record;
begin
  for r in select policyname from pg_policies where schemaname = 'public' and tablename = 'produit_photos' loop
    execute format('drop policy %I on public.produit_photos', r.policyname);
  end loop;
end $$;

create policy produit_photos_lecture on public.produit_photos
  for select using (true);
create policy produit_photos_admin on public.produit_photos
  for all using (public.is_admin()) with check (public.is_admin());

-- ── 2. PRODUITS EN BROUILLON : visibles seulement par l'admin ───────────────
-- On retire toutes les règles de lecture des produits (la règle admin « ALL » reste),
-- puis on remet une seule règle : produits en vente pour tous, tout pour l'admin.
do $$
declare r record;
begin
  for r in select policyname from pg_policies
           where schemaname = 'public' and tablename = 'produits' and cmd = 'SELECT' loop
    execute format('drop policy %I on public.produits', r.policyname);
  end loop;
end $$;

drop policy if exists produits_lecture on public.produits;
create policy produits_lecture on public.produits
  for select using (visible or public.is_admin());

-- ── 3. FACTURES : ne jamais les effacer avec la commande (conservation 10 ans) ──
do $$
declare r record;
begin
  for r in select conname, pg_get_constraintdef(oid) as def from pg_constraint
           where contype = 'f' and conrelid = 'public.factures'::regclass
             and confrelid = 'public.commandes'::regclass and confdeltype = 'c' loop
    execute format('alter table public.factures drop constraint %I', r.conname);
    execute format('alter table public.factures add constraint %I %s',
                   r.conname, replace(r.def, 'ON DELETE CASCADE', 'ON DELETE RESTRICT'));
  end loop;
end $$;

-- ── 4. COMMANDES → CLIENTS : un lien en double empêchait de supprimer un compte ──
-- On garde la règle « le client disparaît, la commande reste (client mis à vide) ».
-- Le doublon qui bloque n'est retiré que s'il porte sur la même colonne qu'un lien correct.
do $$
declare r record;
begin
  for r in select b.conname from pg_constraint b
           where b.contype = 'f' and b.conrelid = 'public.commandes'::regclass
             and b.confrelid = 'public.profils'::regclass and b.confdeltype <> 'n'
             and exists (select 1 from pg_constraint g
                         where g.contype = 'f' and g.conrelid = b.conrelid and g.confrelid = b.confrelid
                           and g.confdeltype = 'n' and g.conkey = b.conkey) loop
    execute format('alter table public.commandes drop constraint %I', r.conname);
    raise notice 'Lien en double retiré : %', r.conname;
  end loop;
end $$;

commit;
