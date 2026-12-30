-- v2_208 — Un lien d'invitation qui a servi ne ressert jamais.
-- La colonne `invitations.utilise_par` se vide quand la personne invitée supprime son compte (ON DELETE SET NULL) : le lien se lisait alors comme neuf.
-- UNE règle, posée où la colonne se vide : le lien est arrêté (`revoque`), ce que toutes ses lectures regardent déjà. Aucune fonction existante ne change.
-- Aucune ligne modifiée à la pose, aucune colonne, aucune règle d'accès (RLS), rien d'effacé. Tout ou rien. Retour : v2_208_retour_arriere.sql.
BEGIN;
SET LOCAL lock_timeout = '3s';
DO $m$
DECLARE n text; v_avant bigint; v_f text;
BEGIN
  IF (SELECT count(*) FROM information_schema.columns WHERE table_schema = 'public' AND table_name = 'invitations' AND column_name IN ('utilise_par', 'utilise_le', 'revoque')) <> 3
    THEN RAISE EXCEPTION 'pré-contrôle : la table invitations a changé'; END IF;
  IF to_regprocedure('public.invitation_servie_reste_servie()') IS NOT NULL THEN RAISE EXCEPTION 'pré-contrôle : déjà posée'; END IF;
  -- Un lien déjà rouvert par une suppression passée se traite à part, jamais ici.
  IF EXISTS (SELECT 1 FROM public.invitations WHERE utilise_le IS NOT NULL AND utilise_par IS NULL AND NOT revoque) THEN RAISE EXCEPTION 'pré-contrôle : un lien déjà rouvert'; END IF;
  FOREACH v_f IN ARRAY ARRAY['invitation_lire', 'invitation_utiliser'] LOOP
    IF NOT EXISTS (SELECT 1 FROM pg_proc p WHERE p.pronamespace = 'public'::regnamespace AND p.proname = v_f AND p.prosrc LIKE '%revoque%')
      THEN RAISE EXCEPTION 'pré-contrôle : % ne lit plus revoque', v_f; END IF;
  END LOOP;
  SELECT count(*) INTO v_avant FROM public.invitations WHERE revoque;

  EXECUTE $q$CREATE FUNCTION public.invitation_servie_reste_servie() RETURNS trigger LANGUAGE plpgsql SET search_path TO '' AS $f$
    BEGIN NEW.revoque := true; RETURN NEW; END $f$$q$;
  EXECUTE 'REVOKE ALL ON FUNCTION public.invitation_servie_reste_servie() FROM PUBLIC, anon, authenticated';
  EXECUTE 'CREATE TRIGGER invitation_servie_reste_servie BEFORE UPDATE OF utilise_par ON public.invitations
    FOR EACH ROW WHEN (OLD.utilise_par IS NOT NULL AND NEW.utilise_par IS NULL) EXECUTE FUNCTION public.invitation_servie_reste_servie()';

  FOREACH n IN ARRAY ARRAY['anon', 'authenticated'] LOOP
    IF has_function_privilege(n, 'public.invitation_servie_reste_servie()', 'EXECUTE') THEN RAISE EXCEPTION 'post-contrôle : % peut appeler la fonction', n; END IF;
  END LOOP;
  IF NOT EXISTS (SELECT 1 FROM pg_trigger WHERE tgrelid = 'public.invitations'::regclass AND tgname = 'invitation_servie_reste_servie' AND tgenabled = 'O')
    THEN RAISE EXCEPTION 'post-contrôle : déclencheur absent'; END IF;
  IF (SELECT count(*) FROM public.invitations WHERE revoque) <> v_avant THEN RAISE EXCEPTION 'post-contrôle : une ligne a changé'; END IF;
END $m$;
COMMIT;
