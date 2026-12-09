-- ============================================================================
-- 2026-12-09 — Formulaire de contact : les messages qui contiennent un lien sont refusés
-- (spam « document partagé » avec un lien piégé vers un faux site de partage).
-- À coller dans Supabase → SQL Editor → Run. Peut être relancé sans risque.
-- Reprend la vérification du 03/12 (longueurs, e-mail, 3 messages / heure / adresse,
-- 30 / heure au total) et ajoute : aucun lien (http://, https://, www., ou site.xx/…)
-- dans le nom ni dans le message. Une adresse e-mail écrite dans le message reste acceptée.
-- ============================================================================

create or replace function public.controler_message_contact()
returns trigger language plpgsql security definer set search_path = public as $$
begin
  if public.is_admin() then return new; end if;
  new.nom := left(trim(coalesce(new.nom, '')), 100);
  new.email := lower(trim(coalesce(new.email, '')));
  new.message := trim(coalesce(new.message, ''));
  new.lu := false;
  new.created_at := now();
  if new.nom = '' or length(new.message) < 2 or length(new.message) > 5000
     or length(new.email) > 200 or new.email !~ '^[^@\s]+@[^@\s]+\.[^@\s]+$' then
    raise exception 'Message invalide';
  end if;
  if (new.nom || ' ' || new.message) ~* '(https?://|www\.|[a-z0-9-]+\.[a-z]{2,}/)' then
    raise exception 'Liens interdits';
  end if;
  if (select count(*) from messages_contact where email = new.email and created_at > now() - interval '1 hour') >= 3
     or (select count(*) from messages_contact where created_at > now() - interval '1 hour') >= 30 then
    raise exception 'Trop de messages, réessayez plus tard';
  end if;
  return new;
end $$;
