-- v2_166 — le carnet corporel : trois zones de plus, comme Hevy (20/12/2026) : cou, avant-bras (gauche et droit), abdomen.
-- Les 7 zones de v2_131 deviennent 10 ; l'abdomen (autour du nombril) n'est pas le tour de taille. Aucune donnée existante n'est touchée :
-- seuls les deux CHECK qui énumèrent les zones sont remplacés, par des CHECK plus larges (toute ligne actuelle les passe).
DO $$ BEGIN
  IF to_regclass('public.body_measurements') IS NULL THEN RAISE EXCEPTION 'pré-contrôle : body_measurements absente'; END IF;
  IF EXISTS (SELECT 1 FROM public.body_measurements WHERE zone IN ('cou','avant_bras','abdomen')) THEN
    RAISE EXCEPTION 'pré-contrôle : une des trois zones existe déjà';
  END IF;
END $$;
ALTER TABLE public.body_measurements DROP CONSTRAINT body_measurements_zone_check;
ALTER TABLE public.body_measurements DROP CONSTRAINT body_measurements_cote_selon_zone;
ALTER TABLE public.body_measurements ADD CONSTRAINT body_measurements_zone_check CHECK (zone IN
  ('taille','abdomen','poitrine','epaules','cou','hanches','bras','avant_bras','cuisse','mollet'));
ALTER TABLE public.body_measurements ADD CONSTRAINT body_measurements_cote_selon_zone CHECK (
  (zone IN ('bras','avant_bras','cuisse','mollet') AND cote IN ('gauche','droit')) OR
  (zone NOT IN ('bras','avant_bras','cuisse','mollet') AND cote = 'aucun'));
DO $$ BEGIN
  IF (SELECT count(*) FROM pg_constraint WHERE conrelid='public.body_measurements'::regclass AND contype='c') <> 4 THEN
    RAISE EXCEPTION 'post-contrôle : quatre CHECK attendus';
  END IF;
END $$;
