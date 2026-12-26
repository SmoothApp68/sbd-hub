-- v2_196 — On entre sur invitation (delta 2026-12-26-partage-et-arrivee.md). ADDITIVE : une fonction neuve, aucune donnée, aucune règle d'accès touchée.
-- Elle ne fait RIEN tant qu'elle n'est pas branchée : Supabase › Authentication › Hooks › « Before User Created » › Postgres › public.avant_creation_de_compte.
-- À brancher APRÈS la mise en ligne de l'app qui envoie le jeton. Ouvrir à tous : débrancher, et INSCRIPTION_OUVERTE à vrai dans l'app.
-- Les comptes qui existent se connectent comme avant : ce contrôle ne joue qu'à la création.
SET LOCAL lock_timeout = '3s';
DO $$ BEGIN
  IF to_regprocedure('public.avant_creation_de_compte(jsonb)') IS NOT NULL THEN RAISE EXCEPTION 'avant : la fonction existe déjà'; END IF;
END $$;

CREATE FUNCTION public.avant_creation_de_compte(event jsonb) RETURNS jsonb
 LANGUAGE plpgsql STABLE SECURITY DEFINER SET search_path TO ''
AS $function$
DECLARE code text := event->'user'->'user_metadata'->>'invitation'; refus jsonb := '{"error":{"http_code":403,"message":"invitation_requise"}}';
BEGIN
  IF code IS NULL OR NOT EXISTS (SELECT 1 FROM public.invitations i JOIN public.profiles p ON p.id = i.auteur
      WHERE i.jeton = code AND NOT i.revoque AND i.utilise_par IS NULL AND i.expire_le > now() AND p.deleted_at IS NULL) THEN RETURN refus; END IF;
  -- Une invitation, un compte : celui dont l'e-mail est confirmé la prend. Une adresse mal tapée peut se refaire, trois essais en tout.
  IF (SELECT count(*) >= 3 OR bool_or(u.email_confirmed_at IS NOT NULL) FROM auth.users u WHERE u.raw_user_meta_data->>'invitation' = code) THEN RETURN refus; END IF;
  RETURN '{}'::jsonb;
END $function$;
REVOKE EXECUTE ON FUNCTION public.avant_creation_de_compte(jsonb) FROM PUBLIC, anon, authenticated;
GRANT EXECUTE ON FUNCTION public.avant_creation_de_compte(jsonb) TO supabase_auth_admin;

DO $$ BEGIN
  IF public.avant_creation_de_compte('{"user":{"user_metadata":{}}}') = '{}'::jsonb OR public.avant_creation_de_compte('{}') = '{}'::jsonb THEN RAISE EXCEPTION 'après : sans invitation, la porte doit rester fermée'; END IF;
  IF has_function_privilege('anon', 'public.avant_creation_de_compte(jsonb)', 'EXECUTE') OR has_function_privilege('authenticated', 'public.avant_creation_de_compte(jsonb)', 'EXECUTE')
     OR NOT has_function_privilege('supabase_auth_admin', 'public.avant_creation_de_compte(jsonb)', 'EXECUTE') THEN RAISE EXCEPTION 'après : droits inattendus'; END IF;
END $$;
