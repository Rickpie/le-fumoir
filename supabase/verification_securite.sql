-- ============================================================================
-- Vérification de sécurité — LECTURE SEULE (ne modifie rien)
-- Supabase > SQL Editor > New query > coller > Run, puis copier le résultat à Claude.
-- ============================================================================
select 'protection' as quoi, c.relname as table_, case when c.relrowsecurity then 'activée' else 'DÉSACTIVÉE' end as detail, null as regle
from pg_class c join pg_namespace n on n.oid = c.relnamespace
where n.nspname = 'public' and c.relkind = 'r'

union all
select 'règle', tablename, cmd || ' pour ' || array_to_string(roles, ','),
       coalesce(qual, '') || ' | ' || coalesce(with_check, '')
from pg_policies where schemaname in ('public', 'storage')

union all
select 'lien', conrelid::regclass::text, 'vers ' || confrelid::regclass::text,
       case confdeltype when 'c' then 'SUPPRIMÉ AVEC (cascade)' when 'n' then 'mis à vide (set null)' when 'a' then 'bloque la suppression' when 'r' then 'bloque la suppression' else confdeltype::text end
from pg_constraint
where contype = 'f' and conrelid::regclass::text in ('commandes', 'factures')

order by 1, 2, 3;
