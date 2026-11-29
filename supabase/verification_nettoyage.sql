-- ============================================================================
-- Vérification avant nettoyage — LECTURE SEULE (ne modifie rien)
-- Supabase > SQL Editor > New query > coller > Run, puis copier le résultat à Claude.
-- ============================================================================
with tables_site(nom) as (values
  ('commandes'), ('produits'), ('profils'), ('config_calculateur'), ('categories'), ('morceaux'),
  ('messages_contact'), ('frais_variables_profil'), ('visites'), ('faq_items'), ('produit_inserts'),
  ('produit_epices'), ('modeles_conservation'), ('factures'), ('contact_page'), ('profils_preparation'),
  ('produit_photos'), ('parametres_facturation'), ('observations_marche'), ('doc_sechage'),
  ('accueil_contenu'), ('inserts'), ('epices')
)
-- 1. Toutes les tables, avec leur nombre de lignes et si le site s'en sert
select '1. table' as quoi,
       c.relname as nom,
       case when c.relname in (select nom from tables_site) then 'utilisée' else 'INCONNUE du site' end as detail,
       (xpath('/row/n/text()', query_to_xml(format('select count(*) as n from public.%I', c.relname), false, true, '')))[1]::text as lignes
from pg_class c join pg_namespace n on n.oid = c.relnamespace
where n.nspname = 'public' and c.relkind = 'r'

union all
-- 2. Colonnes devenues inutiles
select '2. colonne', table_name || '.' || column_name, 'plus utilisée par le site', null
from information_schema.columns
where table_schema = 'public' and (table_name, column_name) in (('produits', 'conservation'), ('produits', 'conservation_sec'))

union all
-- 3. Catégories vides (aucune pièce ni produit)
select '3. catégorie vide', c.nom, 'aucune pièce, aucun produit', null
from public.categories c
where not exists (select 1 from public.morceaux m where m.categorie_id = c.id)
  and not exists (select 1 from public.produits p where p.categorie_id = c.id)

union all
-- 4. Produits non reliés à une pièce (« Produits à relier »)
select '4. produit à relier', p.nom, case when p.visible then 'EN VENTE' else 'brouillon' end, null
from public.produits p
where p.morceau_id is null or not exists (select 1 from public.morceaux m where m.id = p.morceau_id)

union all
-- 5. Épices / inserts proposés nulle part (aucune catégorie, aucun produit)
select '5. option inutilisée', 'épice : ' || e.nom, 'aucun produit', null
from public.epices e where not exists (select 1 from public.produit_epices x where x.epice_id = e.id)
union all
select '5. option inutilisée', 'insert : ' || i.nom, 'aucun produit', null
from public.inserts i where not exists (select 1 from public.produit_inserts x where x.insert_id = i.id)

union all
-- 6. Commandes jamais payées (tests de paiement abandonnés)
select '6. commande non payée', coalesce(c.id::text, ''), c.statut, to_char(c.created_at, 'DD/MM/YYYY')
from public.commandes c where c.statut = 'en_attente'

order by 1, 2;
