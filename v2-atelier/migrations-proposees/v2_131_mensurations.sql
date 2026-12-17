-- v2_131 — le carnet corporel : les mensurations (17/12/2026, ECRAN-PROFIL delta « carnet corporel », étape 2)
-- Une ligne par mesure : zone (7), côté (bras, cuisse, mollet : gauche ou droit ; les autres : aucun), valeur en cm, un seul relevé par
-- jour, zone et côté (le dernier gagne : upsert). La suppression d'un compte l'emporte par la cascade sur auth.users
-- (`delete_user_complete_data` supprime auth.users en dernier : rien à y changer). Aucune donnée existante n'est touchée.
DO $$ BEGIN
  IF to_regclass('public.body_measurements') IS NOT NULL THEN RAISE EXCEPTION 'pré-contrôle : body_measurements existe déjà'; END IF;
END $$;
CREATE TABLE public.body_measurements (
  user_id   uuid NOT NULL REFERENCES auth.users(id) ON DELETE CASCADE,
  date      date NOT NULL,
  zone      text NOT NULL CHECK (zone IN ('taille','poitrine','epaules','hanches','bras','cuisse','mollet')),
  cote      text NOT NULL DEFAULT 'aucun' CHECK (cote IN ('aucun','gauche','droit')),
  valeur_cm numeric NOT NULL CHECK (valeur_cm >= 5 AND valeur_cm <= 250),
  cree_le   timestamptz NOT NULL DEFAULT now(),
  PRIMARY KEY (user_id, date, zone, cote),
  CONSTRAINT body_measurements_cote_selon_zone CHECK (
    (zone IN ('bras','cuisse','mollet') AND cote IN ('gauche','droit')) OR
    (zone NOT IN ('bras','cuisse','mollet') AND cote = 'aucun'))
);
ALTER TABLE public.body_measurements ENABLE ROW LEVEL SECURITY;
CREATE POLICY body_measurements_miens ON public.body_measurements FOR ALL TO authenticated
  USING (user_id = (SELECT auth.uid())) WITH CHECK (user_id = (SELECT auth.uid()));
REVOKE ALL ON TABLE public.body_measurements FROM anon;
DO $$ BEGIN
  IF (SELECT count(*) FROM pg_policies WHERE schemaname='public' AND tablename='body_measurements') <> 1 THEN
    RAISE EXCEPTION 'post-contrôle : une politique attendue';
  END IF;
  IF NOT (SELECT relrowsecurity FROM pg_class WHERE oid = 'public.body_measurements'::regclass) THEN
    RAISE EXCEPTION 'post-contrôle : RLS active attendue';
  END IF;
END $$;
