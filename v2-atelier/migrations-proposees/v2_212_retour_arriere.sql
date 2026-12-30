-- Retour arrière de v2_212. Retire la fonction et les trois dates (DROP). Refuse dès qu'un accord ou une réponse existe : ces dates sont la preuve de l'accord.
-- À passer seulement si l'app qui les lit n'est plus en ligne.
BEGIN;
SET LOCAL lock_timeout = '3s';
DO $m$
BEGIN
  IF to_regprocedure('public.mesures_retirer()') IS NULL THEN RAISE EXCEPTION 'pré-contrôle : v2_212 n''est pas posée'; END IF;
  IF EXISTS (SELECT 1 FROM public.profiles WHERE mesures_accord_a IS NOT NULL OR mesures_question_a IS NOT NULL OR mesures_retrait_a IS NOT NULL) THEN RAISE EXCEPTION 'pré-contrôle : des réponses existent'; END IF;
  EXECUTE 'DROP FUNCTION public.mesures_retirer()';
  EXECUTE 'ALTER TABLE public.profiles DROP COLUMN mesures_accord_a, DROP COLUMN mesures_question_a, DROP COLUMN mesures_retrait_a';
END $m$;
NOTIFY pgrst, 'reload schema';
COMMIT;
