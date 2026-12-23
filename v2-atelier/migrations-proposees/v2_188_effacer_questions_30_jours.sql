-- v2_188 — EFFACER CHAQUE NUIT LES QUESTIONS AU COACH IA DE PLUS DE 30 JOURS (23/12/2026). ⚠️ PROPOSÉE : pas lancée.
-- Elle attend DEUX accords : la réponse d'Aurélien à la carte (c'est un DELETE automatique, définitif) et la relecture du coordinateur.
--
-- POURQUOI. L'accord donné dans l'app dit : « Tes questions sont gardées 30 jours ». Aujourd'hui l'effacement n'a lieu que dans la
-- fonction `demander-coach`, quand quelqu'un pose une NOUVELLE question. Si plus personne n'en pose, la dernière reste pour toujours.
--
-- CE QUI EST EFFACÉ : public.assistant_questions, lignes où cree_a < now() - interval '30 days' (la même condition que `demander-coach`).
--   La table n'a pas d'identifiant de personne, aucune table ne pointe vers elle, elle n'a pas de déclencheur : rien d'autre ne part.
--   Une ligne vit donc 30 jours, plus une nuit au pire.
-- CE QUI NE BOUGE PAS : `assistant_quota`, les règles d'accès (RLS), les colonnes, `demander-coach` (son effacement reste, sans conflit).
-- PREMIER PASSAGE, compté le 23/12/2026 sans lire une question : 0 ligne sur 1. La seule ligne date du 11/12/2026 : elle partira dans la nuit
--   du 10 au 11/01/2027.
-- QUAND : 3 h 29 UTC (4 h 29 à Paris l'hiver, 5 h 29 l'été), à côté de `push-menage` (3 h 17). Le journal des passages est déjà nettoyé
--   au bout de 7 jours par `push-menage`.
--
-- ARRÊTER LA TÂCHE (retour arrière complet ; les lignes déjà effacées ne reviennent pas) :
--   SELECT cron.unschedule('assistant-questions-menage');

-- ── Compte d'avant (lecture seule, aucune question lue) ───────────────────────────────────────────────────────────────────────────────
SELECT count(*) AS total, count(*) FILTER (WHERE cree_a < now() - interval '30 days') AS effacees_au_premier_passage
FROM public.assistant_questions;

BEGIN;
SET LOCAL lock_timeout = '5s';

-- ── Contrôle d'avant ──────────────────────────────────────────────────────────────────────────────────────────────────────────────────
DO $c$
BEGIN
  IF NOT EXISTS (SELECT 1 FROM pg_extension WHERE extname = 'pg_cron') THEN RAISE EXCEPTION 'v2_188 arrêt : pg_cron absent'; END IF;
  IF NOT EXISTS (SELECT 1 FROM information_schema.columns WHERE table_schema = 'public' AND table_name = 'assistant_questions'
                 AND column_name = 'cree_a' AND data_type = 'timestamp with time zone' AND is_nullable = 'NO') THEN
    RAISE EXCEPTION 'v2_188 arrêt : assistant_questions.cree_a n''est plus celle attendue';
  END IF;
  IF EXISTS (SELECT 1 FROM pg_constraint WHERE confrelid = 'public.assistant_questions'::regclass) THEN
    RAISE EXCEPTION 'v2_188 arrêt : une autre table dépend maintenant de assistant_questions, à relire';
  END IF;
  IF EXISTS (SELECT 1 FROM cron.job WHERE jobname = 'assistant-questions-menage') THEN RAISE EXCEPTION 'v2_188 arrêt : déjà faite'; END IF;
  IF (SELECT count(*) FROM public.assistant_questions WHERE cree_a < now() - interval '30 days') > 0 THEN
    RAISE EXCEPTION 'v2_188 arrêt : le premier passage effacerait des lignes (0 annoncé), à redire à Aurélien';
  END IF;
END $c$;

-- La tâche. Rien n'est effacé par cette migration elle-même : le premier passage a lieu à 3 h 29 UTC.
SELECT cron.schedule('assistant-questions-menage', '29 3 * * *',
  $cron$ DELETE FROM public.assistant_questions WHERE cree_a < now() - interval '30 days' $cron$);

-- ── Contrôle d'après ──────────────────────────────────────────────────────────────────────────────────────────────────────────────────
DO $c$
BEGIN
  IF (SELECT count(*) FROM cron.job WHERE jobname = 'assistant-questions-menage' AND active AND schedule = '29 3 * * *'
        AND btrim(command) = 'DELETE FROM public.assistant_questions WHERE cree_a < now() - interval ''30 days''') <> 1 THEN
    RAISE EXCEPTION 'v2_188 : la tâche n''est pas celle attendue';
  END IF;
END $c$;
COMMIT;

-- ── Compte d'après : le total est celui d'avant ───────────────────────────────────────────────────────────────────────────────────────
SELECT count(*) AS total FROM public.assistant_questions;

-- ── Le lendemain (lecture seule) : le passage a réussi, et aucune ligne de plus de 31 jours ne reste ──────────────────────────────────
-- SELECT d.status, d.return_message, d.end_time FROM cron.job_run_details d JOIN cron.job j USING (jobid)
--   WHERE j.jobname = 'assistant-questions-menage' ORDER BY d.end_time DESC LIMIT 1;
-- SELECT count(*) FROM public.assistant_questions WHERE cree_a < now() - interval '31 days';   -- 0 attendu
