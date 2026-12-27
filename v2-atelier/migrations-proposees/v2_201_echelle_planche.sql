-- v2_201 (26/12/2026) — L'ÉCHELLE DU GAINAGE, DEVANT ET SUR LE CÔTÉ. PROPOSÉE, PAS APPLIQUÉE : relecture du coordinateur, puis accord d'Aurélien sur une carte.
--
-- ⚠️ ORDRE : le code (PR « Le gainage en secondes ») doit être EN LIGNE AVANT. L'app d'avant lit toute échelle en secondes comme une échelle de FIGURES (tenue max, part du max) :
--    appliquée trop tôt, elle demanderait une tenue max de gainage. Le code, lui, ne change rien au gainage tant que ces colonnes sont vides.
--
-- Ce qu'elle fait : ajoute QUATRE fiches, et pose l'échelle (nom, rang, seuil de 30 s) sur ces quatre fiches et sur trois existantes : `planche`, `planche_laterale`, `planche_laterale_genoux`.
-- Ni DELETE, ni DROP, ni règle d'accès, ni nouvelle colonne ; aucune séance, série ni routine touchée. Revenir en arrière : v2_201_retour_arriere.sql.
BEGIN;
SET LOCAL lock_timeout = '5s';

-- Pré-contrôles : les trois fiches sont celles relues le 26/12, sans échelle ; les quatre noms sont libres ; les deux clés aussi.
DO $$
DECLARE n int;
BEGIN
  SELECT count(*) INTO n FROM public.exercises
   WHERE slug IN ('planche','planche_laterale','planche_laterale_genoux') AND actif AND mesure = 'temps' AND nature = 'force' AND echelle IS NULL AND echelle_rang IS NULL AND echelle_seuil_s IS NULL;
  IF n <> 3 THEN RAISE EXCEPTION 'v2_201 : % fiches sur 3 telles que relues, rien n''est écrit', n; END IF;
  SELECT count(*) INTO n FROM public.exercises
   WHERE slug IN ('planche_genoux','planche_mains_surelevees','gainage_coudes_en_avant','planche_laterale_jambe_levee')
      OR nom IN ('Gainage sur les Genoux','Gainage Mains Surélevées','Gainage Coudes en Avant','Gainage Latéral Jambe Levée') OR echelle IN ('planche','planche_laterale');
  IF n <> 0 THEN RAISE EXCEPTION 'v2_201 : % ligne(s) prennent déjà un nom ou une clé, rien n''est écrit', n; END IF;
END $$;

CREATE TEMP TABLE _v2_201_avant ON COMMIT DROP AS
  SELECT slug, md5((to_jsonb(e) - 'echelle' - 'echelle_rang' - 'echelle_seuil_s')::text) AS h, echelle, echelle_rang, echelle_seuil_s FROM public.exercises e;

-- Les quatre fiches reprennent les colonnes de leur modèle (`planche` devant, `planche_laterale` sur le côté) ; seuls le nom, les étapes et le parent changent.
INSERT INTO public.exercises (slug, nom, parent, description, description_source, equipement, equipement_source, famille, charge, mesure, nature, habilete, mouvement, schema_mouvement,
  muscles_primaires, muscles_secondaires, muscles_stabilisateurs, muscles_source, coef_pdc, compte_tonnage, repli_reps, repli_mesure, hors_salle, unilateral)
SELECT v.slug, v.nom, m.slug, v.description, 'claude', m.equipement, 'manuel', m.famille, m.charge, m.mesure, m.nature, m.habilete, m.mouvement, m.schema_mouvement,
  m.muscles_primaires, m.muscles_secondaires, m.muscles_stabilisateurs, m.muscles_source, m.coef_pdc, m.compte_tonnage, m.repli_reps, m.repli_mesure, m.hors_salle, m.unilateral
FROM (VALUES
  ('planche_mains_surelevees', 'Gainage Mains Surélevées', 'planche',
   E'Pose les mains sur un appui stable : un mur, un plan de travail ou un banc.\nTends les bras, mains sous les épaules, et recule les pieds jusqu''à avoir le corps droit.\nSerre les fessiers et le ventre, puis tiens en respirant.\nTrop facile ? Prends un appui plus bas.'),
  ('planche_genoux', 'Gainage sur les Genoux', 'planche',
   E'Mets-toi en appui sur les avant-bras et les genoux, coudes sous les épaules.\nAligne le corps des épaules aux genoux, sans lever les fesses.\nSerre les fessiers et le ventre, puis tiens en respirant.'),
  ('gainage_coudes_en_avant', 'Gainage Coudes en Avant', 'planche',
   E'Pars de ton gainage normal : avant-bras au sol, corps droit.\nAvance les coudes jusque sous ton nez, une largeur de main entre les deux.\nSerre les fessiers et rentre le bassin, puis tiens en respirant.'),
  ('planche_laterale_jambe_levee', 'Gainage Latéral Jambe Levée', 'planche_laterale',
   E'Mets-toi en gainage latéral, le coude sous l''épaule, les hanches hautes.\nLève la jambe du dessus, tendue, un peu plus haut que la hanche.\nTiens sans que les hanches descendent ni tournent, en respirant.\nPuis change de côté.')
) AS v(slug, nom, modele, description) JOIN public.exercises m ON m.slug = v.modele;

UPDATE public.exercises e SET echelle = v.echelle, echelle_rang = v.rang, echelle_seuil_s = 30
FROM (VALUES ('planche_mains_surelevees','planche',1), ('planche_genoux','planche',1), ('planche','planche',2), ('gainage_coudes_en_avant','planche',3),
             ('planche_laterale_genoux','planche_laterale',1), ('planche_laterale','planche_laterale',2), ('planche_laterale_jambe_levee','planche_laterale',3)) AS v(slug, echelle, rang)
WHERE e.slug = v.slug;

-- Post-contrôles : sept marches, quatre fiches de plus, et rien d'autre n'a bougé.
DO $$
DECLARE n int;
BEGIN
  SELECT count(*) INTO n FROM public.exercises WHERE echelle IN ('planche','planche_laterale') AND echelle_seuil_s = 30 AND mesure = 'temps' AND nature = 'force' AND actif AND NOT habilete;
  IF n <> 7 THEN RAISE EXCEPTION 'v2_201 : % marches (7 attendues)', n; END IF;
  SELECT count(*) INTO n FROM public.exercises e LEFT JOIN _v2_201_avant a USING (slug) WHERE a.slug IS NULL;
  IF n <> 4 THEN RAISE EXCEPTION 'v2_201 : % fiches ajoutées (4 attendues)', n; END IF;
  SELECT count(*) INTO n FROM _v2_201_avant a LEFT JOIN public.exercises e USING (slug)
   WHERE e.slug IS NULL OR md5((to_jsonb(e) - 'echelle' - 'echelle_rang' - 'echelle_seuil_s')::text) <> a.h
      OR (a.slug NOT IN ('planche','planche_laterale','planche_laterale_genoux') AND (e.echelle, e.echelle_rang, e.echelle_seuil_s) IS DISTINCT FROM (a.echelle, a.echelle_rang, a.echelle_seuil_s));
  IF n <> 0 THEN RAISE EXCEPTION 'v2_201 : % autres fiches changées', n; END IF;
END $$;
COMMIT;
