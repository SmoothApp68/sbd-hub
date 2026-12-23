-- v2_175 : « ce qui t'appartient » se lit à UN seul endroit, en écriture comme en lecture.
-- Faille 1 : les règles d'écriture de sets, records et predictions ne vérifiaient que user_id = soi : on pouvait écrire une ligne à son nom
--            DANS la séance d'un autre. (Les routines : v2_176.)
-- Faille 2 : social_peut_voir_seance et guilde_peut_reagir oubliaient guilde_voit_seances :
--            un membre de guilde non abonné voyait photos et commentaires d'un compte privé.
-- Rien n'est supprimé ni réécrit ; contrôles avant/après dans le fichier.

DO $$
DECLARE n int;
BEGIN
  SELECT count(*) INTO n FROM sets x JOIN sessions s ON s.id = x.session_id WHERE s.user_id <> x.user_id;
  IF n > 0 THEN RAISE EXCEPTION 'v2_175 avant : % séries dans la séance d''un autre', n; END IF;
  SELECT count(*) INTO n FROM records x JOIN sessions s ON s.id = x.session_id WHERE s.user_id <> x.user_id;
  IF n > 0 THEN RAISE EXCEPTION 'v2_175 avant : % records dans la séance d''un autre', n; END IF;
  SELECT count(*) INTO n FROM records x JOIN sets t ON t.id = x.set_id WHERE t.user_id <> x.user_id;
  IF n > 0 THEN RAISE EXCEPTION 'v2_175 avant : % records sur la série d''un autre', n; END IF;
  SELECT count(*) INTO n FROM predictions x JOIN sessions s ON s.id = x.session_id WHERE s.user_id <> x.user_id;
  IF n > 0 THEN RAISE EXCEPTION 'v2_175 avant : % paris dans la séance d''un autre', n; END IF;
  SELECT count(*) INTO n FROM predictions x JOIN sets t ON t.id = x.set_observe WHERE t.user_id <> x.user_id;
  IF n > 0 THEN RAISE EXCEPTION 'v2_175 avant : % paris sur la série d''un autre', n; END IF;
END $$;

-- 1. Les deux questions « est-ce à moi ? » (séance, série), posées une seule fois (clé primaire, sans coût mesurable)
CREATE OR REPLACE FUNCTION public.seance_est_a_moi(p_session uuid) RETURNS boolean
  LANGUAGE sql STABLE SECURITY DEFINER SET search_path TO 'public' AS
$$ SELECT EXISTS (SELECT 1 FROM sessions s WHERE s.id = p_session AND s.user_id = auth.uid()) $$;

CREATE OR REPLACE FUNCTION public.serie_est_a_moi(p_set uuid) RETURNS boolean
  LANGUAGE sql STABLE SECURITY DEFINER SET search_path TO 'public' AS
$$ SELECT EXISTS (SELECT 1 FROM sets t WHERE t.id = p_set AND t.user_id = auth.uid()) $$;

REVOKE ALL ON FUNCTION public.seance_est_a_moi(uuid), public.serie_est_a_moi(uuid) FROM PUBLIC, anon;
GRANT EXECUTE ON FUNCTION public.seance_est_a_moi(uuid), public.serie_est_a_moi(uuid) TO authenticated, service_role;

-- 2. Écriture : insertion ET modification (WITH CHECK couvre les deux). La lecture ne change pas.
DROP POLICY sets_owner ON public.sets;
CREATE POLICY sets_owner ON public.sets FOR ALL TO authenticated
  USING (user_id = (SELECT auth.uid()))
  WITH CHECK (user_id = (SELECT auth.uid()) AND seance_est_a_moi(session_id));

DROP POLICY records_ajout ON public.records;
CREATE POLICY records_ajout ON public.records FOR INSERT TO authenticated
  WITH CHECK (user_id = (SELECT auth.uid()) AND seance_est_a_moi(session_id) AND serie_est_a_moi(set_id));

DROP POLICY predictions_owner ON public.predictions;
CREATE POLICY predictions_owner ON public.predictions FOR ALL TO authenticated
  USING (user_id = (SELECT auth.uid()))
  WITH CHECK (user_id = (SELECT auth.uid())
              AND (session_id IS NULL OR seance_est_a_moi(session_id))
              AND (set_observe IS NULL OR serie_est_a_moi(set_observe)));

-- 3. Lecture : « ce lecteur voit cette séance » = UNE règle, avec le lecteur en paramètre.
--    La version à lecteur sert aussi aux envois côté serveur (notifications), où auth.uid() n'existe pas.
CREATE OR REPLACE FUNCTION public.guilde_montre_seance_de(p_lecteur uuid, p_auteur uuid) RETURNS boolean
  LANGUAGE sql STABLE SECURITY DEFINER SET search_path TO 'public' AS
$$ SELECT guilde_commune(p_lecteur, p_auteur) AND guilde_voit_seances(p_lecteur, p_auteur) $$;

CREATE OR REPLACE FUNCTION public.social_lecteur_voit_seance(p_lecteur uuid, p_session uuid) RETURNS boolean
  LANGUAGE sql STABLE SECURITY DEFINER SET search_path TO 'public' AS
$$ SELECT EXISTS (SELECT 1 FROM sessions s WHERE s.id = p_session AND s.statut = 'terminee'
    AND (s.user_id = p_lecteur
         OR (s.visibilite <> 'private' AND (social_suit(p_lecteur, s.user_id) OR guilde_montre_seance_de(p_lecteur, s.user_id))))) $$;

CREATE OR REPLACE FUNCTION public.social_peut_voir_seance(p_session uuid) RETURNS boolean
  LANGUAGE sql STABLE SECURITY DEFINER SET search_path TO 'public' AS
$$ SELECT social_lecteur_voit_seance(auth.uid(), p_session) $$;

CREATE OR REPLACE FUNCTION public.guilde_peut_reagir(p_session uuid) RETURNS boolean
  LANGUAGE sql STABLE SECURITY DEFINER SET search_path TO 'public' AS
$$ SELECT EXISTS (SELECT 1 FROM sessions s WHERE s.id = p_session AND s.statut = 'terminee' AND s.visibilite <> 'private'
                 AND s.user_id <> auth.uid() AND guilde_montre_seance_de(auth.uid(), s.user_id)) $$;

-- Les deux fonctions à lecteur libre ne s'appellent que côté serveur (sinon on pourrait sonder les comptes des autres).
REVOKE ALL ON FUNCTION public.guilde_montre_seance_de(uuid, uuid), public.social_lecteur_voit_seance(uuid, uuid) FROM PUBLIC, anon, authenticated;
GRANT EXECUTE ON FUNCTION public.guilde_montre_seance_de(uuid, uuid), public.social_lecteur_voit_seance(uuid, uuid) TO service_role;

DO $$
DECLARE n int;
BEGIN
  SELECT count(*) INTO n FROM pg_policies WHERE schemaname='public'
    AND policyname IN ('sets_owner','records_ajout','predictions_owner');
  IF n <> 3 THEN RAISE EXCEPTION 'v2_175 après : % règles au lieu de 3', n; END IF;
  SELECT count(*) INTO n FROM pg_policies WHERE schemaname='public' AND tablename='sets';
  IF n <> 1 THEN RAISE EXCEPTION 'v2_175 après : sets a % règles', n; END IF;
  IF has_function_privilege('anon','public.seance_est_a_moi(uuid)','EXECUTE') THEN
    RAISE EXCEPTION 'v2_175 après : anon peut appeler seance_est_a_moi'; END IF;
  IF has_function_privilege('authenticated','public.social_lecteur_voit_seance(uuid,uuid)','EXECUTE') THEN
    RAISE EXCEPTION 'v2_175 après : un compte peut sonder la visibilité des autres'; END IF;
END $$;
