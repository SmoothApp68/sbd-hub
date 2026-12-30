-- v2_212 — L'accord pour les mesures du corps, et son retrait (maquette validée par Aurélien le 30/12/2026).
-- Ajoute trois dates à `profiles`, sur le modèle de `notes_ia_accord_a` / `notes_ia_question_a` : `mesures_accord_a` (accord donné ; vide = pas d'accord),
-- `mesures_question_a` (« Pas maintenant » : mesures mises de côté) et `mesures_retrait_a` (accord retiré : un autre téléphone y lit qu'il doit jeter ses pesées pas envoyées). Et UNE fonction, `mesures_retirer()`, appelée par « Retirer et effacer ».
-- ⚠️ La fonction EFFACE (DELETE), sans retour possible, et seulement chez la personne connectée : aucun paramètre, elle lit `auth.uid()`, et passe par les
-- règles d'accès de la personne (SECURITY INVOKER). Poser cette migration n'efface et ne change aucune ligne. Aucune règle d'accès (RLS) ne change.
-- Tout ou rien. Retour : v2_212_retour_arriere.sql.
BEGIN;
SET LOCAL lock_timeout = '3s';
DO $m$
DECLARE v_pesees bigint; v_mesures bigint; v_scores bigint; v_t text; v_droits text;
BEGIN
  IF EXISTS (SELECT 1 FROM information_schema.columns WHERE table_schema = 'public' AND table_name = 'profiles' AND column_name IN ('mesures_accord_a', 'mesures_question_a', 'mesures_retrait_a'))
     OR to_regprocedure('public.mesures_retirer()') IS NOT NULL THEN RAISE EXCEPTION 'pré-contrôle : déjà posée'; END IF;
  IF (SELECT count(*) FROM information_schema.columns WHERE table_schema = 'public' AND (table_name, column_name) IN
      (('profiles', 'taille_cm'), ('profiles', 'poids_flou_kg'), ('profiles', 'bilan_corps'), ('sets', 'poids_corps_kg'), ('sets', 'user_id'),
       ('body_weight_log', 'user_id'), ('body_measurements', 'user_id'), ('scores_force', 'user_id'))) <> 8 THEN RAISE EXCEPTION 'pré-contrôle : une colonne a changé'; END IF;
  -- Sans RLS, une fonction qui passe par les droits de la personne toucherait les autres : on refuse de la poser.
  FOREACH v_t IN ARRAY ARRAY['profiles', 'sets', 'body_weight_log', 'body_measurements', 'scores_force'] LOOP
    IF NOT (SELECT relrowsecurity FROM pg_class WHERE oid = format('public.%I', v_t)::regclass) THEN RAISE EXCEPTION 'pré-contrôle : % sans règle d''accès', v_t; END IF;
  END LOOP;
  SELECT count(*) INTO v_pesees FROM public.body_weight_log;
  SELECT count(*) INTO v_mesures FROM public.body_measurements;
  SELECT count(*) INTO v_scores FROM public.scores_force;

  EXECUTE 'ALTER TABLE public.profiles ADD COLUMN mesures_accord_a timestamptz, ADD COLUMN mesures_question_a timestamptz, ADD COLUMN mesures_retrait_a timestamptz';
  EXECUTE $q$COMMENT ON COLUMN public.profiles.mesures_accord_a IS 'Accord pour noter poids, masse grasse et mensurations ; vide = pas d''accord ou retiré'$q$;
  EXECUTE $q$COMMENT ON COLUMN public.profiles.mesures_question_a IS '« Pas maintenant » : les mesures sont mises de côté tant que l''accord est vide'$q$;
  EXECUTE $q$COMMENT ON COLUMN public.profiles.mesures_retrait_a IS 'Dernier retrait de l''accord : les mesures ont été effacées ce jour-là'$q$;

  EXECUTE $q$CREATE FUNCTION public.mesures_retirer() RETURNS jsonb LANGUAGE plpgsql SECURITY INVOKER SET search_path TO '' AS $f$
    DECLARE moi uuid := (SELECT auth.uid()); n_pesees integer; n_mesures integer; n_series integer;
    BEGIN
      IF moi IS NULL THEN RAISE EXCEPTION 'connexion requise' USING ERRCODE = '42501'; END IF;
      DELETE FROM public.body_weight_log WHERE user_id = moi;
      GET DIAGNOSTICS n_pesees = ROW_COUNT;
      DELETE FROM public.body_measurements WHERE user_id = moi;
      GET DIAGNOSTICS n_mesures = ROW_COUNT;
      DELETE FROM public.scores_force WHERE user_id = moi;
      UPDATE public.sets SET poids_corps_kg = NULL WHERE user_id = moi AND poids_corps_kg IS NOT NULL;
      GET DIAGNOSTICS n_series = ROW_COUNT;
      UPDATE public.profiles SET taille_cm = NULL, poids_flou_kg = NULL, bilan_corps = NULL, mesures_accord_a = NULL, mesures_question_a = NULL, mesures_retrait_a = now() WHERE id = moi;
      IF NOT FOUND THEN RAISE EXCEPTION 'profil introuvable' USING ERRCODE = 'P0002'; END IF;
      -- Une ligne restée (règle d'accès changée) ne doit jamais se lire comme un retrait réussi : tout est annulé.
      IF EXISTS (SELECT 1 FROM public.body_weight_log WHERE user_id = moi) OR EXISTS (SELECT 1 FROM public.body_measurements WHERE user_id = moi)
         OR EXISTS (SELECT 1 FROM public.scores_force WHERE user_id = moi)
         OR EXISTS (SELECT 1 FROM public.sets WHERE user_id = moi AND poids_corps_kg IS NOT NULL) THEN RAISE EXCEPTION 'retrait incomplet'; END IF;
      RETURN jsonb_build_object('pesees', n_pesees, 'mensurations', n_mesures, 'series', n_series);
    END $f$$q$;
  EXECUTE 'REVOKE ALL ON FUNCTION public.mesures_retirer() FROM PUBLIC, anon';
  EXECUTE 'GRANT EXECUTE ON FUNCTION public.mesures_retirer() TO authenticated';

  IF has_function_privilege('anon', 'public.mesures_retirer()', 'EXECUTE') THEN RAISE EXCEPTION 'post-contrôle : ouvert sans connexion'; END IF;
  IF NOT has_function_privilege('authenticated', 'public.mesures_retirer()', 'EXECUTE') THEN RAISE EXCEPTION 'post-contrôle : fermé aux personnes connectées'; END IF;
  FOREACH v_droits IN ARRAY ARRAY['mesures_accord_a', 'mesures_question_a', 'mesures_retrait_a'] LOOP
    IF NOT has_column_privilege('authenticated', 'public.profiles', v_droits, 'SELECT') OR NOT has_column_privilege('authenticated', 'public.profiles', v_droits, 'UPDATE')
      THEN RAISE EXCEPTION 'post-contrôle : % illisible ou figée', v_droits; END IF;
  END LOOP;
  IF EXISTS (SELECT 1 FROM public.profiles WHERE mesures_accord_a IS NOT NULL OR mesures_question_a IS NOT NULL OR mesures_retrait_a IS NOT NULL) THEN RAISE EXCEPTION 'post-contrôle : un accord inventé'; END IF;
  IF (SELECT count(*) FROM public.body_weight_log) < v_pesees OR (SELECT count(*) FROM public.body_measurements) < v_mesures OR (SELECT count(*) FROM public.scores_force) < v_scores
    THEN RAISE EXCEPTION 'post-contrôle : une ligne a disparu'; END IF;
END $m$;
NOTIFY pgrst, 'reload schema';
COMMIT;
