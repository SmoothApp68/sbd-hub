-- v2_183 — L'ÉCHELLE DU MUSCLE-UP EN DEUX COLONNES (maquette validée par Aurélien le 23/12/2026).
-- `exercises.echelle_voie` : la colonne d'une marche (tirer, pousser), NULL sur le tronc commun et partout ailleurs. Aucune ligne supprimée, aucune série touchée.
DO $$
DECLARE n int;
BEGIN
  SELECT count(*) INTO n FROM public.exercises WHERE slug IN ('tractions_explosives','tractions_poitrine_barre','dips_barre_droite','muscle_up_negatif',
    'transition_muscle_up','muscle_up_assiste','muscle_up_elastique','muscle_up','soutien_barre_fixe','soutien_anneaux','muscle_up_anneaux');
  IF n <> 11 THEN RAISE EXCEPTION 'v2_183 : % exercices sur 11', n; END IF;
  SELECT count(*) INTO n FROM public.exercises WHERE echelle = 'muscle_up';
  IF n <> 9 THEN RAISE EXCEPTION 'v2_183 : échelle muscle_up inattendue (% lignes)', n; END IF;

  ALTER TABLE public.exercises ADD COLUMN echelle_voie text;
  ALTER TABLE public.exercises ADD CONSTRAINT exercises_echelle_voie_ok
    CHECK (echelle_voie IS NULL OR (echelle IS NOT NULL AND echelle_voie IN ('tirer','pousser')));

  UPDATE public.exercises e SET echelle = v.echelle, echelle_rang = v.rang, echelle_voie = v.voie
  FROM (VALUES
    ('tractions_explosives',     'muscle_up', 1, 'tirer'),
    ('dips_barre_droite',        'muscle_up', 1, 'pousser'),
    ('tractions_poitrine_barre', 'muscle_up', 2, 'tirer'),
    ('muscle_up_negatif',        'muscle_up', 3, NULL),
    ('transition_muscle_up',     'muscle_up', 3, NULL),
    ('muscle_up_assiste',        'muscle_up', 3, NULL),
    ('muscle_up_elastique',      'muscle_up', 3, NULL),
    ('muscle_up',                'muscle_up', 4, NULL),
    ('soutien_anneaux',          'muscle_up_anneaux', 1, NULL),
    ('muscle_up_anneaux',        'muscle_up_anneaux', 2, NULL),
    ('soutien_barre_fixe',       NULL, NULL, NULL)
  ) AS v(slug, echelle, rang, voie) WHERE e.slug = v.slug;

  SELECT count(*) INTO n FROM public.exercises WHERE echelle = 'muscle_up';
  IF n <> 8 THEN RAISE EXCEPTION 'v2_183 : % lignes après (8 attendues)', n; END IF;
  SELECT count(*) INTO n FROM public.exercises WHERE echelle_voie IS NOT NULL;
  IF n <> 3 THEN RAISE EXCEPTION 'v2_183 : % voies après (3 attendues)', n; END IF;
END $$;
