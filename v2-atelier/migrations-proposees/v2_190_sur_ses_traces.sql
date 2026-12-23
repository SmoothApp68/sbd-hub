-- v2_190 : « Sur ses traces » (maquette validée par Aurélien le 23/12/2026). L'écran cale deux carnets sur le même niveau : il lui faut les séries
-- DATÉES d'un ami, sur les exercices que les deux personnes font.
-- Une seule fonction, neuve, en lecture seule : aucune table, aucune donnée, aucune autre fonction ne change.
-- Ce qu'un ami voit : rien de nouveau. Mêmes portes que `social_detail_seance` (se suivre l'un l'autre, séance terminée, jamais une séance privée, jamais une
-- série écartée des calculs), et comme elle sans limite de date : un ami ouvre déjà chacune de ces séances dans le calendrier. Jamais de poids, note, RPE.
-- `p_slugs` : les exercices demandés par l'app, ceux que la personne connectée fait elle-même (ou une marche de la même échelle).
-- Rend un seul objet (et non des lignes, coupées à 1 000 par l'API) :
--   { "seances": [[id, début], …] du plus ancien au plus récent, "exercices": { slug: [[numéro de séance, charge_kg, reps, duree_s, elastique, combien de fois], …] } }
-- Ordre : cette migration d'abord, l'app ensuite.

DO $$
BEGIN
  IF EXISTS (SELECT 1 FROM pg_proc WHERE pronamespace = 'public'::regnamespace AND proname = 'social_series_communes') THEN
    RAISE EXCEPTION 'v2_190 : social_series_communes existe déjà'; END IF;
END $$;

CREATE FUNCTION public.social_series_communes(p_user uuid, p_slugs text[])
  RETURNS jsonb LANGUAGE sql STABLE SECURITY DEFINER SET search_path TO 'public' AS $function$
  WITH t AS (
    SELECT s.id, s.debut, dense_rank() OVER (ORDER BY s.debut, s.id) - 1 AS i, x.exercise_slug, x.charge_kg, x.reps, x.duree_s, x.elastique
    FROM sets x JOIN sessions s ON s.id = x.session_id
    WHERE s.user_id = p_user AND s.statut = 'terminee' AND s.visibilite <> 'private' AND x.exercise_slug = ANY (p_slugs)
      AND public.serie_de_travail(x.type_serie, x.reps, x.hors_calcul) AND (x.reps > 0 OR x.duree_s > 0)
      AND social_mutuel(auth.uid(), p_user)),
  g AS (SELECT i, exercise_slug, charge_kg, reps, duree_s, elastique, count(*) AS n FROM t GROUP BY 1, 2, 3, 4, 5, 6)
  SELECT jsonb_build_object(
    'seances', coalesce((SELECT jsonb_agg(jsonb_build_array(d.id, d.debut) ORDER BY d.i) FROM (SELECT DISTINCT i, id, debut FROM t) d), '[]'),
    'exercices', coalesce((SELECT jsonb_object_agg(e.exercise_slug, e.l) FROM (
      SELECT exercise_slug, jsonb_agg(jsonb_build_array(i, charge_kg, reps, duree_s, elastique, n) ORDER BY i, charge_kg, reps, duree_s) AS l
      FROM g GROUP BY exercise_slug) e), '{}')) $function$;

REVOKE ALL ON FUNCTION public.social_series_communes(uuid, text[]) FROM PUBLIC, anon;
GRANT EXECUTE ON FUNCTION public.social_series_communes(uuid, text[]) TO authenticated;

DO $$
DECLARE f regprocedure := 'public.social_series_communes(uuid,text[])'::regprocedure;
BEGIN
  IF has_function_privilege('anon', f, 'EXECUTE') OR NOT has_function_privilege('authenticated', f, 'EXECUTE') THEN
    RAISE EXCEPTION 'v2_190 : droits inattendus sur %', f; END IF;
END $$;

-- Retour arrière : migrations/v2_190_retour_arriere.sql.
