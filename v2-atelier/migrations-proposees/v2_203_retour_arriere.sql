-- Retour arrière de v2_203 (à lancer seulement sur décision). Le DELETE ne touche que le type `film` et les lignes de file qu'il a créées ; les réglages gardent une clé sans effet.
SELECT cron.unschedule('notif-film');
DELETE FROM public.notifs_file WHERE type = 'film';
DELETE FROM public.notifs_types WHERE type = 'film';
DROP FUNCTION public.notifs_film(integer);
-- `notifs_encore_vrai` garde sa branche `film`, jamais atteinte sans le type : `notifs_film_a_montrer` reste avec elle.
