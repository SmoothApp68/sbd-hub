-- APPLIQUÉE le 23/12/2026, ne pas relancer.
-- POSÉ en base le 23/12/2026 vers 14 h 49 UTC. Ne pas relancer.
CREATE EXTENSION IF NOT EXISTS pg_cron;
SELECT cron.schedule('push-vider', '* * * * *', $$ SELECT net.http_post(url := 'https://trainbase.dev/api/push', headers := jsonb_build_object('x-secret', (SELECT secret FROM public.push_config)), timeout_milliseconds := 20000) WHERE EXISTS (SELECT 1 FROM public.notifs_file WHERE traite_le IS NULL AND cree_le > now() - interval '24 hours') $$);
SELECT cron.schedule('push-menage', '17 3 * * *', $$ DELETE FROM cron.job_run_details WHERE end_time < now() - interval '7 days' $$);
-- Arrêter : SELECT cron.unschedule('push-vider'); SELECT cron.unschedule('push-menage');
