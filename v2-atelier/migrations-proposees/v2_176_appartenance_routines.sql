-- v2_176 : mêmes règles « ce qui t'appartient » pour les routines (suite de v2_175, qui doit être appliquée avant).
-- Faille : routine_sets (exercice de routine d'un autre), semaine_choix (routine d'un autre) et sessions.routine_id
--          ne vérifiaient que user_id = soi. Rien n'est supprimé ni réécrit.

DO $$
DECLARE n int;
BEGIN
  IF to_regprocedure('public.seance_est_a_moi(uuid)') IS NULL THEN RAISE EXCEPTION 'v2_176 : appliquer v2_175 d''abord'; END IF;
  SELECT count(*) INTO n FROM routine_sets x JOIN routine_exercises e ON e.id = x.routine_exercise_id
    JOIN routines r ON r.id = e.routine_id WHERE r.user_id <> x.user_id;
  IF n > 0 THEN RAISE EXCEPTION 'v2_176 avant : % séries de routine chez un autre', n; END IF;
  SELECT count(*) INTO n FROM sessions x JOIN routines r ON r.id = x.routine_id WHERE r.user_id <> x.user_id;
  IF n > 0 THEN RAISE EXCEPTION 'v2_176 avant : % séances sur la routine d''un autre', n; END IF;
  SELECT count(*) INTO n FROM semaine_choix x JOIN routines r ON r.id = x.routine_id WHERE r.user_id <> x.user_id;
  IF n > 0 THEN RAISE EXCEPTION 'v2_176 avant : % choix de semaine sur la routine d''un autre', n; END IF;
END $$;

CREATE OR REPLACE FUNCTION public.routine_est_a_moi(p_routine uuid) RETURNS boolean
  LANGUAGE sql STABLE SECURITY DEFINER SET search_path TO 'public' AS
$$ SELECT EXISTS (SELECT 1 FROM routines r WHERE r.id = p_routine AND r.user_id = auth.uid()) $$;

CREATE OR REPLACE FUNCTION public.exercice_routine_est_a_moi(p_exercice uuid) RETURNS boolean
  LANGUAGE sql STABLE SECURITY DEFINER SET search_path TO 'public' AS
$$ SELECT EXISTS (SELECT 1 FROM routine_exercises e JOIN routines r ON r.id = e.routine_id
                  WHERE e.id = p_exercice AND r.user_id = auth.uid()) $$;

REVOKE ALL ON FUNCTION public.routine_est_a_moi(uuid), public.exercice_routine_est_a_moi(uuid) FROM PUBLIC, anon;
GRANT EXECUTE ON FUNCTION public.routine_est_a_moi(uuid), public.exercice_routine_est_a_moi(uuid) TO authenticated, service_role;

DROP POLICY routine_sets_owner ON public.routine_sets;
CREATE POLICY routine_sets_owner ON public.routine_sets FOR ALL TO authenticated
  USING (user_id = (SELECT auth.uid()))
  WITH CHECK (user_id = (SELECT auth.uid()) AND exercice_routine_est_a_moi(routine_exercise_id));

DROP POLICY semaine_choix_miens ON public.semaine_choix;
CREATE POLICY semaine_choix_miens ON public.semaine_choix FOR ALL TO authenticated
  USING (user_id = (SELECT auth.uid()))
  WITH CHECK (user_id = (SELECT auth.uid()) AND routine_est_a_moi(routine_id));

DROP POLICY sessions_owner ON public.sessions;
CREATE POLICY sessions_owner ON public.sessions FOR ALL TO authenticated
  USING (user_id = (SELECT auth.uid()))
  WITH CHECK (user_id = (SELECT auth.uid()) AND (routine_id IS NULL OR routine_est_a_moi(routine_id)));

DO $$
DECLARE n int;
BEGIN
  SELECT count(*) INTO n FROM pg_policies WHERE schemaname='public'
    AND policyname IN ('routine_sets_owner','semaine_choix_miens','sessions_owner');
  IF n <> 3 THEN RAISE EXCEPTION 'v2_176 après : % règles au lieu de 3', n; END IF;
END $$;
