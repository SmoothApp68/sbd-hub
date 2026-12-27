-- v2_202 (27/12/2026) : LES NOMS ANGLAIS DE HEVY ET DE STRONG. PROPOSÉE, PAS APPLIQUÉE : relecture du coordinateur, puis accord d'Aurélien sur une carte.
--
-- Ce qu'elle fait : ajoute 109 noms anglais à `exercise_alias`, chacun vers une fiche qui existe déjà (source 'hevy', comme les 41 d'avant).
-- Effet : à l'import d'un Hevy ou d'un Strong en anglais, ces exercices se reconnaissent seuls. Sur les 101 noms que Hevy publie, 30 aujourd'hui, 92 après.
-- Ni DELETE, ni DROP, ni règle d'accès, ni nouvelle colonne ; aucun nom déjà là ne change ; aucune séance, série ni routine touchée.
--
-- ORDRE : indépendante du code, l'app lit la table telle quelle. Revenir en arrière : v2_202_retour_arriere.sql (un DELETE : Aurélien).
--
-- LAISSÉS EXPRÈS « à rattacher », parce que le nom ne dit pas lequel : Hip Thrust, Lunge, Lunge (Dumbbell), Dumbbell Row, Triceps Extension (Cable),
-- Calf Extension (Machine), Iso-Lateral Row (Machine), Cable Fly Crossovers, Knee Raise Parallel Bars. Et les quatre « (Assisted) » : on ne sait pas encore
-- si l'autre app écrit l'aide en positif, et chez nous elle est rangée en négatif.
BEGIN;
SET LOCAL lock_timeout = '5s';

CREATE TEMP TABLE _v2_202 (alias text PRIMARY KEY, slug text NOT NULL) ON COMMIT DROP;
INSERT INTO _v2_202 (alias, slug) VALUES
  ('Arnold Press (Dumbbell)', 'developpe_arnold_haltere'),
  ('Back Extension (Machine)', 'extension_dos_machine'),
  ('Bench Press (Barbell)', 'developpe_couche_barre'),
  ('Bench Press (Dumbbell)', 'developpe_couche_haltere'),
  ('Bent Over Row (Barbell)', 'rowing_penche_barre'),
  ('Bent Over Row (Dumbbell)', 'rowing_penche_haltere'),
  ('Bicep Curl (Barbell)', 'curl_biceps_barre'),
  ('Bicep Curl (Dumbbell)', 'curl_biceps_haltere'),
  ('Chest Dip', 'dips_torse'),
  ('Chest Fly (Dumbbell)', 'ecarte_haltere'),
  ('Chest Fly (Machine)', 'ecarte_machine'),
  ('Deadlift (Barbell)', 'souleve_de_terre_barre'),
  ('Deadlift (Dumbbell)', 'souleve_de_terre_haltere'),
  ('Decline Bench Press (Barbell)', 'developpe_couche_decline_barre'),
  ('Decline Bench Press (Dumbbell)', 'developpe_couche_decline_haltere'),
  ('Decline Bench Press (Machine)', 'chest_press_decline_machine'),
  ('Decline Push Up', 'pompes_declinees'),
  ('Glute Kickback (Machine)', 'rear_kick_machine'),
  ('Glute Kickback on Floor', 'kickback_fessier_quatre_pattes'),
  ('Goblet Squat', 'squat_goblet_haltere'),
  ('Good Morning (Barbell)', 'flexion_buste_avant_barre'),
  ('Hammer Curl (Cable)', 'curl_marteau_poulie'),
  ('Hammer Curl (Dumbbell)', 'curl_marteau_haltere'),
  ('Hanging Knee Raise', 'releve_de_genoux_suspendu'),
  ('Hanging Leg Raise', 'releve_de_jambes_suspendu'),
  ('Hip Abduction (Machine)', 'abduction_hanche'),
  ('Hip Adduction (Machine)', 'adduction_hanche'),
  ('Hip Thrust (Barbell)', 'hip_thrust_barre'),
  ('Incline Bench Press (Barbell)', 'developpe_couche_incline_barre'),
  ('Incline Bench Press (Dumbbell)', 'developpe_couche_incline_haltere'),
  ('Incline Chest Fly (Dumbbell)', 'ecarte_incline_haltere'),
  ('Incline Chest Press (Machine)', 'chest_press_incline_machine'),
  ('Jumping Lunge', 'fente_sautee'),
  ('Jump Rope', 'corde_a_sauter'),
  ('Kettlebell Goblet Squat', 'squat_goblet_kettlebell'),
  ('Kettlebell Shoulder Press', 'developpe_militaire_kettlebell'),
  ('Kneeling Push Up', 'pompes_genoux'),
  ('Lateral Raise (Dumbbell)', 'elevation_laterale_haltere'),
  ('Lat Pulldown (Cable)', 'tirage_poitrine_poulie'),
  ('Lat Pulldown (Machine)', 'tirage_poitrine_machine'),
  ('Leg Press (Machine)', 'presse_a_cuisses'),
  ('Leg Raise Parallel Bars', 'releve_de_jambe_barres_paralleles'),
  ('Overhead Press (Barbell)', 'developpe_militaire_barre'),
  ('Overhead Press (Dumbbell)', 'developpe_militaire_haltere'),
  ('Pike Pushup', 'pompes_pike'),
  ('Romanian Deadlift (Barbell)', 'souleve_de_terre_roumain_barre'),
  ('Romanian Deadlift (Dumbbell)', 'souleve_de_terre_roumain_haltere'),
  ('Seated Leg Curl (Machine)', 'leg_curl_assis'),
  ('Seated Overhead Press (Barbell)', 'developpe_militaire_assis_barre'),
  ('Seated Overhead Press (Dumbbell)', 'developpe_militaire_assis_haltere'),
  ('Seated Row (Machine)', 'rowing_assis_machine'),
  ('Seated Shoulder Press (Machine)', 'presse_epaules_assis_machine'),
  ('Shoulder Press (Dumbbell)', 'developpe_militaire_haltere'),
  ('Shrug (Dumbbell)', 'shrug_haltere'),
  ('Skullcrusher (Dumbbell)', 'skullcrusher_haltere'),
  ('Squat (Barbell)', 'squat_barre'),
  ('Squat (Bodyweight)', 'squat_poids_du_corps'),
  ('Standing Military Press (Barbell)', 'developpe_militaire_debout_barre'),
  ('Triceps Dip', 'dips_triceps'),
  ('Triceps Extension (Dumbbell)', 'extension_triceps_haltere'),
  ('Triceps Kickback (Dumbbell)', 'kickback_triceps_haltere'),
  ('Triceps Rope Pushdown', 'extension_triceps_corde'),
  ('Rear Delt Reverse Fly (Cable)', 'oiseau_poulie'),
  ('Floor Press (Dumbbell)', 'presse_au_sol_haltere'),
  ('Single Leg Romanian Deadlift (Dumbbell)', 'souleve_de_terre_une_jambe_haltere'),
  ('Seated Cable Row - Bar Wide Grip', 'rowing_poulie_assis_prise_large'),
  ('Straight Arm Lat Pulldown (Cable)', 'tirage_poitrine_bras_tendus_poulie'),
  ('Single Arm Tricep Extension (Dumbbell)', 'extension_triceps_dessus_tete_un_bras_haltere'),
  ('Single Arm Lat Pulldown', 'tirage_poitrine_un_bras'),
  ('Rear Delt Reverse Fly (Machine)', 'oiseau_machine'),
  ('Rear Delt Reverse Fly (Dumbbell)', 'oiseau_haltere'),
  ('Bench Press - Close Grip (Barbell)', 'developpe_couche_prise_serree'),
  ('Bench Press (Smith Machine)', 'developpe_couche_machine_smith'),
  ('Incline Bench Press (Smith Machine)', 'developpe_couche_incline_machine_smith'),
  ('Bench Press (Cable)', 'developpe_couche_poulie'),
  ('Lying Leg Curl (Machine)', 'leg_curl_allonge_machine'),
  ('Standing Leg Curl (Machine)', 'leg_curl_debout_machine'),
  ('Bicep Curl (Cable)', 'curl_biceps_poulie'),
  ('EZ Bar Biceps Curl', 'curl_biceps_barre_ez'),
  ('Preacher Curl (Barbell)', 'curl_pupitre_barre'),
  ('Preacher Curl (Dumbbell)', 'curl_pupitre_haltere'),
  ('Preacher Curl (Machine)', 'curl_pupitre_machine'),
  ('Skullcrusher (Barbell)', 'skullcrusher_barre'),
  ('Lateral Raise (Cable)', 'elevation_laterale_poulie'),
  ('Front Raise (Dumbbell)', 'elevation_frontale_haltere'),
  ('Front Raise (Cable)', 'elevation_frontale_poulie'),
  ('Front Raise (Barbell)', 'elevation_frontale_barre'),
  ('Upright Row (Barbell)', 'rowing_debout_barre'),
  ('Upright Row (Dumbbell)', 'rowing_debout_haltere'),
  ('Upright Row (Cable)', 'rowing_debout_poulie'),
  ('Shrug (Barbell)', 'shrug_barre'),
  ('Standing Calf Raise (Machine)', 'extension_mollets_debout_machine'),
  ('Calf Press (Machine)', 'presse_mollets_machine'),
  ('Cable Crunch', 'crunch_poulie'),
  ('Squat (Smith Machine)', 'squat_machine_smith'),
  ('Squat (Dumbbell)', 'squat_haltere'),
  ('Walking Lunge (Dumbbell)', 'fente_marchee_haltere'),
  ('Pull Up (Weighted)', 'tractions_leste'),
  ('Chin Up (Weighted)', 'tractions_supination_lestees'),
  ('Chest Dip (Weighted)', 'dips_torse_lestes'),
  ('Triceps Dip (Weighted)', 'dips_triceps_lestes'),
  ('Overhead Press (Smith Machine)', 'developpe_militaire_machine_smith'),
  ('Deadlift (Trap bar)', 'souleve_de_terre_barre_hex'),
  ('Pullover (Dumbbell)', 'pull_over'),
  ('Pullover (Machine)', 'pull_over_machine'),
  ('Walking', 'marche'),
  ('Hiking', 'randonnee'),
  ('Swimming', 'natation'),
  ('Russian Twist (Bodyweight)', 'rotation_russe');

CREATE TEMP TABLE _v2_202_avant ON COMMIT DROP AS SELECT * FROM public.exercise_alias;

-- Pré-contrôles : aucun de ces noms n'est déjà pris (à la casse près), toutes les fiches existent et sont actives.
DO $$
DECLARE n int;
BEGIN
  SELECT count(*) INTO n FROM _v2_202;
  IF n <> 109 THEN RAISE EXCEPTION 'v2_202 : % noms (109 attendus), rien n''est écrit', n; END IF;
  SELECT count(*) INTO n FROM _v2_202 v JOIN public.exercise_alias a ON lower(btrim(a.alias)) = lower(btrim(v.alias));
  IF n <> 0 THEN RAISE EXCEPTION 'v2_202 : % nom(s) déjà là, rien n''est écrit', n; END IF;
  SELECT count(*) INTO n FROM _v2_202 v JOIN public.exercises e ON lower(btrim(e.nom)) = lower(btrim(v.alias));
  IF n <> 0 THEN RAISE EXCEPTION 'v2_202 : % nom(s) sont déjà le nom d''une fiche, rien n''est écrit', n; END IF;
  SELECT count(*) INTO n FROM _v2_202 v LEFT JOIN public.exercises e ON e.slug = v.slug AND e.actif WHERE e.slug IS NULL;
  IF n <> 0 THEN RAISE EXCEPTION 'v2_202 : % fiche(s) absente(s) ou inactive(s), rien n''est écrit', n; END IF;
END $$;

INSERT INTO public.exercise_alias (alias, slug, source) SELECT alias, slug, 'hevy' FROM _v2_202;

-- Post-contrôles : 109 lignes de plus, celles-là, et aucune ligne d'avant n'a changé.
DO $$
DECLARE n int;
BEGIN
  SELECT count(*) INTO n FROM public.exercise_alias a JOIN _v2_202 v USING (alias, slug) WHERE a.source = 'hevy';
  IF n <> 109 THEN RAISE EXCEPTION 'v2_202 : % lignes écrites (109 attendues)', n; END IF;
  SELECT (SELECT count(*) FROM public.exercise_alias) - (SELECT count(*) FROM _v2_202_avant) INTO n;
  IF n <> 109 THEN RAISE EXCEPTION 'v2_202 : % lignes de plus (109 attendues)', n; END IF;
  SELECT count(*) INTO n FROM _v2_202_avant b LEFT JOIN public.exercise_alias a USING (alias) WHERE a.alias IS NULL OR to_jsonb(a) IS DISTINCT FROM to_jsonb(b);
  IF n <> 0 THEN RAISE EXCEPTION 'v2_202 : % ligne(s) d''avant changée(s)', n; END IF;
END $$;
COMMIT;
