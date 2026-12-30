-- v2_211 (30/12/2026) — « MON EXERCICE » : l'exercice qu'une personne ajoute, et la liste à trier.
-- Accord d'Aurélien sur la maquette le 30/12/2026, 17 h 38 UTC ; sa demande de liste à trier, 17 h 39 UTC. Delta : 2026-12-30-mon-exercice.md.
--
-- CE QU'ELLE FAIT
--   1. quatre colonnes sur `exercises`, vides partout (aucune ligne du catalogue ne change) :
--        ressemble_a       l'exercice du catalogue choisi par la personne (ses muscles, son matériel) ;
--        tri               notre tri : 'doublon', 'officiel' ou 'ignore' ; vide = à trier ;
--        officiel_propose  la fiche officielle qu'on proposera à la personne (écran d'une PR suivante) ;
--        officiel_reponse  sa réponse : 'oui' ou 'non' (même PR suivante).
--   2. `exercices_a_trier()` : la liste à trier, groupée par nom, matériel, muscles et exercice ressemblant, avec le NOMBRE de personnes,
--      jamais qui.
--   3. `social_decouvrir` : un exercice ajouté par une personne se lit « Exercice personnel ». Rien d'autre n'y change.
--   4. des noms de salle qui manquaient à la recherche (`exercise_alias`).
-- Ni DELETE, ni DROP, ni RLS : les règles d'accès d'`exercises` existent déjà et ne bougent pas (chacun lit le catalogue et ses lignes à lui,
-- n'écrit que ses lignes à lui).
--
-- QUI PEUT LIRE LA LISTE À TRIER
--   · Le droit d'exécuter est retiré à PUBLIC, `anon` et `authenticated` : l'app, avec ou sans compte, reçoit « permission denied » (42501).
--     Restent `postgres` (nos lectures, depuis l'éditeur ou un fil) et `service_role` (clé jamais dans l'app ni dans le dépôt).
--   · Second verrou : la fonction est SECURITY INVOKER. Même si le droit était rendu par erreur, elle lirait avec les règles d'accès de
--     l'appelant, donc le catalogue et SES exercices à lui, jamais ceux d'un autre.
--   · Les contrôles d'arrivée vérifient les deux, et annulent tout sinon.
--   · `tri`, `officiel_*` sur sa propre ligne : la personne peut techniquement les écrire (la règle d'accès porte sur la ligne). Sans effet
--     sur quiconque d'autre.
--
-- ORDRE : AVANT la fusion du code. L'app lit `proprietaire` et `ressemble_a` : sans la colonne, la lecture du catalogue échouerait (42703).
-- L'app d'aujourd'hui ne lit rien de tout cela : elle ne voit aucune différence.
-- RETOUR : v2_211_retour_arriere.sql.

BEGIN;
SET LOCAL lock_timeout = '5s';

DO $$
BEGIN
  IF EXISTS (SELECT 1 FROM information_schema.columns WHERE table_schema = 'public' AND table_name = 'exercises' AND column_name = 'ressemble_a') THEN
    RAISE EXCEPTION 'v2_211 : déjà passée (exercises.ressemble_a existe)';
  END IF;
  IF (SELECT md5(prosrc) FROM pg_proc WHERE oid = 'public.social_decouvrir()'::regprocedure) <> 'c4fef0134e1c1293e7092d2c7b0dd13f' THEN
    RAISE EXCEPTION 'v2_211 : social_decouvrir a changé depuis sa lecture du 30/12/2026, la relire avant';
  END IF;
  IF (SELECT count(*) FROM pg_policy WHERE polrelid = 'public.exercises'::regclass) <> 4
     OR NOT (SELECT relrowsecurity FROM pg_class WHERE oid = 'public.exercises'::regclass) THEN
    RAISE EXCEPTION 'v2_211 : les règles d''accès d''exercises ne sont pas celles attendues';
  END IF;
END $$;

ALTER TABLE public.exercises
  ADD COLUMN ressemble_a text REFERENCES public.exercises(slug) ON DELETE SET NULL,
  ADD COLUMN tri text CHECK (tri IN ('doublon', 'officiel', 'ignore')),
  ADD COLUMN officiel_propose text REFERENCES public.exercises(slug) ON DELETE SET NULL,
  ADD COLUMN officiel_reponse text CHECK (officiel_reponse IN ('oui', 'non'));
COMMENT ON COLUMN public.exercises.ressemble_a IS 'v2_211 : exercice ajouté par une personne, celui du catalogue qui lui ressemble (choisi par elle)';
COMMENT ON COLUMN public.exercises.tri IS 'v2_211 : notre tri d''un exercice ajouté ; vide = à trier';

CREATE FUNCTION public.exercices_a_trier()
RETURNS TABLE(nom text, materiel text, muscles text[], ressemble_a text, personnes integer, depuis timestamptz, slugs text[])
LANGUAGE sql STABLE SECURITY INVOKER SET search_path TO 'public'
AS $function$
  SELECT min(e.nom), e.equipement, e.muscles_primaires, e.ressemble_a, count(DISTINCT e.proprietaire)::int, min(e.created_at), array_agg(e.slug ORDER BY e.slug)
  FROM exercises e
  WHERE e.proprietaire IS NOT NULL AND e.tri IS NULL
  GROUP BY lower(e.nom), e.equipement, e.muscles_primaires, e.ressemble_a
  ORDER BY 5 DESC, 1
$function$;
REVOKE ALL ON FUNCTION public.exercices_a_trier() FROM PUBLIC, anon, authenticated;

CREATE OR REPLACE FUNCTION public.social_decouvrir()
 RETURNS TABLE(session_id uuid, user_id uuid, pseudo text, titre text, legende text, debut timestamp with time zone, duree_min integer, nb_exercices integer, apercu text, exercices jsonb)
 LANGUAGE sql
 STABLE SECURITY DEFINER
 SET search_path TO 'public'
AS $function$
  SELECT d.* FROM (
    SELECT DISTINCT ON (s.user_id) s.id AS session_id, s.user_id, p.username AS pseudo, s.titre, s.legende, s.debut,
           CASE WHEN s.fin IS NOT NULL AND s.fin > s.debut THEN round(greatest(0, extract(epoch FROM (s.fin - s.debut))
             - (SELECT coalesce(sum(CASE WHEN g->>'geste' = 'pause' AND jsonb_typeof(g->'s') = 'number' THEN greatest(0, (g->>'s')::numeric) ELSE 0 END), 0)
                FROM jsonb_array_elements(s.gestes) g)) / 60)::int END AS duree_min,
           (SELECT count(DISTINCT t.exercise_slug)::int FROM sets t WHERE t.session_id = s.id AND t.hors_calcul IS NOT TRUE) AS nb_exercices,
           coalesce(p.apercu_inconnus, 'resume') AS apercu,
           CASE WHEN coalesce(p.apercu_inconnus, 'resume') = 'resume' THEN NULL ELSE (
             SELECT jsonb_agg(
                      jsonb_build_object('nom', CASE WHEN e.proprietaire IS NOT NULL THEN 'Exercice personnel' ELSE coalesce(e.nom, x.slug) END)
                      || CASE WHEN p.apercu_inconnus = 'charge' AND x.charge_kg IS NOT NULL
                              THEN jsonb_build_object('charge_kg', x.charge_kg, 'reps', x.reps) ELSE '{}'::jsonb END
                      ORDER BY x.ordre)
             FROM (SELECT t.exercise_slug AS slug, min(t.rang) AS ordre,
                          (array_agg(t.charge_kg ORDER BY t.charge_kg DESC, t.reps DESC)
                             FILTER (WHERE coalesce(t.type_serie, 'travail') = 'travail' AND t.charge_kg > 0 AND t.reps > 0))[1] AS charge_kg,
                          (array_agg(t.reps ORDER BY t.charge_kg DESC, t.reps DESC)
                             FILTER (WHERE coalesce(t.type_serie, 'travail') = 'travail' AND t.charge_kg > 0 AND t.reps > 0))[1] AS reps
                   FROM sets t WHERE t.session_id = s.id AND t.hors_calcul IS NOT TRUE GROUP BY t.exercise_slug) x
             LEFT JOIN exercises e ON e.slug = x.slug) END AS exercices
    FROM sessions s JOIN profiles p ON p.id = s.user_id
    WHERE auth.uid() IS NOT NULL AND s.statut = 'terminee' AND s.visibilite <> 'private' AND s.debut >= now() - interval '30 days'
      AND NOT p.compte_prive AND p.deleted_at IS NULL AND s.user_id <> auth.uid()
      AND NOT social_bloque(auth.uid(), s.user_id) AND NOT social_bloque(s.user_id, auth.uid())
      AND NOT EXISTS (SELECT 1 FROM abonnements a WHERE a.suiveur = auth.uid() AND a.suivi = s.user_id)
    ORDER BY s.user_id, s.debut DESC
  ) d ORDER BY d.debut DESC LIMIT 50 $function$;

-- Un slug absent ou désactivé fait échouer le contrôle d'arrivée, donc tout ; un nom déjà connu garde le sien.
CREATE TEMP TABLE noms_211 (alias text PRIMARY KEY, slug text NOT NULL) ON COMMIT DROP;
INSERT INTO noms_211 VALUES
  ('Squat à la Barre Guidée', 'squat_machine_smith'), ('Squat au Cadre Guidé', 'squat_machine_smith'),
  ('Développé Couché à la Barre Guidée', 'developpe_couche_machine_smith'), ('Développé Couché au Cadre Guidé', 'developpe_couche_machine_smith'),
  ('Gravitron', 'traction_assistee'), ('Machine à Tractions Assistées', 'traction_assistee'),
  ('Farmer Walk', 'marche_du_fermier_halteres'), ('Farmer Carry', 'marche_du_fermier_halteres'),
  ('Sled Push', 'poussee_de_traineau'), ('Step Mill', 'escaliers'), ('GHD', 'glute_ham_raise'),
  ('Torso Twist', 'rotation_buste_machine'), ('Pec Fly', 'ecarte_machine'),
  ('Crossover Bas', 'ecartes_poulie_basse'), ('Écarté Unilatéral à la Poulie', 'ecarte_un_bras_poulie'),
  ('Calf Raise à la Presse', 'presse_mollets_machine'), ('Leg Press 45', 'presse_a_cuisses'), ('Tibia Machine', 'releve_pointes_machine');
INSERT INTO public.exercise_alias (alias, slug, source) SELECT alias, slug, 'app' FROM noms_211 ON CONFLICT (alias) DO NOTHING;

DO $$
BEGIN
  IF EXISTS (SELECT 1 FROM public.exercises WHERE ressemble_a IS NOT NULL OR tri IS NOT NULL OR officiel_propose IS NOT NULL OR officiel_reponse IS NOT NULL) THEN
    RAISE EXCEPTION 'v2_211 : une colonne neuve n''est pas vide';
  END IF;
  IF has_function_privilege('anon', 'public.exercices_a_trier()', 'EXECUTE') OR has_function_privilege('authenticated', 'public.exercices_a_trier()', 'EXECUTE') THEN
    RAISE EXCEPTION 'v2_211 : la liste à trier reste appelable par l''app';
  END IF;
  IF (SELECT prosecdef FROM pg_proc WHERE oid = 'public.exercices_a_trier()'::regprocedure) THEN
    RAISE EXCEPTION 'v2_211 : la liste à trier passerait par-dessus les règles d''accès';
  END IF;
  IF has_function_privilege('anon', 'public.social_decouvrir()', 'EXECUTE') OR NOT has_function_privilege('authenticated', 'public.social_decouvrir()', 'EXECUTE') THEN
    RAISE EXCEPTION 'v2_211 : les droits de social_decouvrir ont bougé';
  END IF;
  IF EXISTS (SELECT 1 FROM noms_211 n LEFT JOIN public.exercises e ON e.slug = n.slug AND e.proprietaire IS NULL AND e.actif
             LEFT JOIN public.exercise_alias a ON a.alias = n.alias WHERE e.slug IS NULL OR a.alias IS NULL) THEN
    RAISE EXCEPTION 'v2_211 : un nom de salle vise un exercice absent ou retiré';
  END IF;
END $$;

COMMIT;
