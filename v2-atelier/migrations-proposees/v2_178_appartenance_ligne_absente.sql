-- v2_178 : suite de v2_175 et v2_176. Les quatre questions d'appartenance disaient « pas à moi » d'une ligne qui n'existe PAS (ou plus) :
-- la base répondait 42501 (refus définitif) à la place de 23503 (clé étrangère), que la file d'envoi lit pour attendre la série
-- (`attendSaSerie`) ou abandonner le pari d'une séance disparue (`seanceDisparue`, attente.js).
-- Racine : l'appartenance ne refuse que ce qui est À UN AUTRE ; l'existence reste l'affaire de la clé étrangère (il y en a une sur chacune
-- de ces colonnes, contrôlé ci-dessous). Les fonctions prennent le nom de ce qu'elles disent. Les règles d'accès les suivent d'elles-mêmes.
-- Aucune donnée lue, modifiée ni supprimée.
BEGIN;
SET LOCAL lock_timeout = '3s';

DO $$
DECLARE n int;
BEGIN
  IF to_regprocedure('public.exercice_routine_est_a_moi(uuid)') IS NULL THEN RAISE EXCEPTION 'v2_178 : appliquer v2_175 et v2_176 d''abord (ou déjà appliquée)'; END IF;
  SELECT count(*) INTO n FROM (VALUES
    ('sets','session_id','sessions'), ('records','session_id','sessions'), ('records','set_id','sets'), ('predictions','session_id','sessions'),
    ('predictions','set_observe','sets'), ('routine_sets','routine_exercise_id','routine_exercises'), ('semaine_choix','routine_id','routines'),
    ('sessions','routine_id','routines')) v(t, c, cible)
  WHERE EXISTS (SELECT 1 FROM pg_constraint k JOIN pg_attribute a ON a.attrelid = k.conrelid AND a.attnum = k.conkey[1]
    WHERE k.contype = 'f' AND k.convalidated AND array_length(k.conkey, 1) = 1
      AND k.conrelid = ('public.' || v.t)::regclass AND k.confrelid = ('public.' || v.cible)::regclass AND a.attname = v.c);
  IF n <> 8 THEN RAISE EXCEPTION 'v2_178 avant : % clés étrangères au lieu de 8', n; END IF;
END $$;

ALTER FUNCTION public.seance_est_a_moi(uuid) RENAME TO seance_pas_a_un_autre;
ALTER FUNCTION public.serie_est_a_moi(uuid) RENAME TO serie_pas_a_un_autre;
ALTER FUNCTION public.routine_est_a_moi(uuid) RENAME TO routine_pas_a_un_autre;
ALTER FUNCTION public.exercice_routine_est_a_moi(uuid) RENAME TO exercice_routine_pas_a_un_autre;

CREATE OR REPLACE FUNCTION public.seance_pas_a_un_autre(p_session uuid) RETURNS boolean
  LANGUAGE sql STABLE SECURITY DEFINER SET search_path TO 'public' AS
$$ SELECT NOT EXISTS (SELECT 1 FROM sessions s WHERE s.id = p_session AND s.user_id IS DISTINCT FROM auth.uid()) $$;

CREATE OR REPLACE FUNCTION public.serie_pas_a_un_autre(p_set uuid) RETURNS boolean
  LANGUAGE sql STABLE SECURITY DEFINER SET search_path TO 'public' AS
$$ SELECT NOT EXISTS (SELECT 1 FROM sets t WHERE t.id = p_set AND t.user_id IS DISTINCT FROM auth.uid()) $$;

CREATE OR REPLACE FUNCTION public.routine_pas_a_un_autre(p_routine uuid) RETURNS boolean
  LANGUAGE sql STABLE SECURITY DEFINER SET search_path TO 'public' AS
$$ SELECT NOT EXISTS (SELECT 1 FROM routines r WHERE r.id = p_routine AND r.user_id IS DISTINCT FROM auth.uid()) $$;

CREATE OR REPLACE FUNCTION public.exercice_routine_pas_a_un_autre(p_exercice uuid) RETURNS boolean
  LANGUAGE sql STABLE SECURITY DEFINER SET search_path TO 'public' AS
$$ SELECT NOT EXISTS (SELECT 1 FROM routine_exercises e JOIN routines r ON r.id = e.routine_id
                      WHERE e.id = p_exercice AND r.user_id IS DISTINCT FROM auth.uid()) $$;

DO $$
DECLARE n int;
BEGIN
  SELECT count(*) INTO n FROM pg_policies WHERE schemaname = 'public' AND with_check LIKE '%\_pas\_a\_un\_autre(%'
    AND policyname IN ('sets_owner','records_ajout','predictions_owner','routine_sets_owner','semaine_choix_miens','sessions_owner');
  IF n <> 6 THEN RAISE EXCEPTION 'v2_178 après : % règles au lieu de 6', n; END IF;
  IF has_function_privilege('anon', 'public.seance_pas_a_un_autre(uuid)', 'EXECUTE') THEN RAISE EXCEPTION 'v2_178 après : un visiteur peut appeler'; END IF;
END $$;
COMMIT;
