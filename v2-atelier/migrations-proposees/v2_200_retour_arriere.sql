-- Retour arrière de v2_200. ⚠️ EFFACE la liste d'attente (DROP) : à ne lancer qu'avec le oui d'Aurélien.
begin;
select cron.unschedule('liste-attente-purge');
drop function if exists public.liste_attente_inscrire(uuid, text, text, text, text, text, boolean, text);
drop function if exists public.liste_attente_retirer(uuid);
drop table if exists public.liste_attente;
commit;
