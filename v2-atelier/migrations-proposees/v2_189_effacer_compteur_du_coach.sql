-- v2_189 — EFFACER CHAQUE NUIT LE COMPTEUR DE MESSAGES AU COACH IA (23/12/2026). ⚠️ PROPOSÉE : pas lancée.
-- Elle attend DEUX accords : la réponse d'Aurélien à une carte à part (c'est un DELETE automatique, définitif) et la relecture du coordinateur.
--
-- POURQUOI. `assistant_quota` compte les messages au coach par personne et par jour, pour la limite du jour. Une fois le jour passé, il ne sert
-- plus à rien, et il porte l'identifiant du compte. Comme pour les questions (v2_188), l'effacement n'a lieu qu'au message suivant.
--
-- CE QUI EST EFFACÉ : public.assistant_quota, lignes où jour < aujourd'hui (heure de Paris, comme `assistant_prendre_question`) - 2 : la règle déjà
--   écrite dans `demander-coach`. Aujourd'hui et les deux jours d'avant restent : la limite du jour ne bouge pas.
--   Une ligne vit donc jusqu'à la troisième nuit : la page dit « effacé au bout de 3 jours ».
--   Aucune table ne pointe vers elle, aucun déclencheur.
-- CE QUI NE BOUGE PAS : les règles d'accès (RLS), les colonnes, `assistant_prendre_question`, `demander-coach`, l'export des données.
-- PREMIER PASSAGE, compté le 23/12/2026 : 3 lignes sur 4 (la plus vieille est du 11/12/2026). Chaque ligne : un compte, un jour, un nombre.
-- QUAND : 3 h 31 UTC (4 h 31 à Paris l'hiver, 5 h 31 l'été), après `assistant-questions-menage` (3 h 29).
--
-- ARRÊTER LA TÂCHE (retour arrière complet ; les lignes déjà effacées ne reviennent pas) :
--   SELECT cron.unschedule('assistant-quota-menage');

-- ── Compte d'avant (lecture seule) ────────────────────────────────────────────────────────────────────────────────────────────────────
SELECT count(*) AS total, count(*) FILTER (WHERE jour < (now() AT TIME ZONE 'Europe/Paris')::date - 2) AS effacees_au_premier_passage
FROM public.assistant_quota;

BEGIN;
SET LOCAL lock_timeout = '5s';

-- ── Contrôle d'avant ──────────────────────────────────────────────────────────────────────────────────────────────────────────────────
DO $c$
BEGIN
  IF NOT EXISTS (SELECT 1 FROM pg_extension WHERE extname = 'pg_cron') THEN RAISE EXCEPTION 'v2_189 arrêt : pg_cron absent'; END IF;
  IF NOT EXISTS (SELECT 1 FROM information_schema.columns WHERE table_schema = 'public' AND table_name = 'assistant_quota'
                 AND column_name = 'jour' AND data_type = 'date' AND is_nullable = 'NO') THEN
    RAISE EXCEPTION 'v2_189 arrêt : assistant_quota.jour n''est plus celle attendue';
  END IF;
  IF EXISTS (SELECT 1 FROM pg_constraint WHERE confrelid = 'public.assistant_quota'::regclass) THEN
    RAISE EXCEPTION 'v2_189 arrêt : une autre table dépend maintenant de assistant_quota, à relire';
  END IF;
  IF EXISTS (SELECT 1 FROM cron.job WHERE jobname = 'assistant-quota-menage') THEN RAISE EXCEPTION 'v2_189 arrêt : déjà faite'; END IF;
END $c$;

-- La tâche. Rien n'est effacé par cette migration elle-même : le premier passage a lieu à 3 h 31 UTC.
SELECT cron.schedule('assistant-quota-menage', '31 3 * * *',
  $cron$ DELETE FROM public.assistant_quota WHERE jour < (now() AT TIME ZONE 'Europe/Paris')::date - 2 $cron$);

-- ── Contrôle d'après ──────────────────────────────────────────────────────────────────────────────────────────────────────────────────
DO $c$
BEGIN
  IF (SELECT count(*) FROM cron.job WHERE jobname = 'assistant-quota-menage' AND active AND schedule = '31 3 * * *'
        AND btrim(command) = 'DELETE FROM public.assistant_quota WHERE jour < (now() AT TIME ZONE ''Europe/Paris'')::date - 2') <> 1 THEN
    RAISE EXCEPTION 'v2_189 : la tâche n''est pas celle attendue';
  END IF;
END $c$;
COMMIT;

-- ── Compte d'après : le total est celui d'avant ───────────────────────────────────────────────────────────────────────────────────────
SELECT count(*) AS total FROM public.assistant_quota;

-- ── Le lendemain (lecture seule) ──────────────────────────────────────────────────────────────────────────────────────────────────────
-- SELECT d.status, d.return_message, d.end_time FROM cron.job_run_details d JOIN cron.job j USING (jobid)
--   WHERE j.jobname = 'assistant-quota-menage' ORDER BY d.end_time DESC LIMIT 1;
-- SELECT count(*) FROM public.assistant_quota WHERE jour < (now() AT TIME ZONE 'Europe/Paris')::date - 3;   -- 0 attendu
