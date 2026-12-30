-- v2_204 — les médailles de plusieurs séances en une lecture (28/12/2026, delta 2026-12-28-ouverture-du-social.md)
-- Ce qu'elle fait : DEUX fonctions de lecture, `social_records_seances(uuid[])` et `guilde_records_seances(uuid[])`. Le fil lançait une requête par séance.
-- Aucune règle neuve : chacune appelle la fonction d'une séance (`social_records_seance`, `guilde_records_seance`), qui garde seule « qui voit quoi »
-- (blocage, compte privé, abonnement, guilde). SECURITY INVOKER : elles n'ont aucun droit de plus que la personne qui appelle.
-- Une ligne par séance (jamais coupée par la limite de 1 000 lignes) ; une séance sans record, ou qu'on n'a pas le droit de voir, ne rend rien. 300 séances au plus.
-- Aucun DELETE, aucun DROP, aucune règle d'accès (RLS), aucune table ni donnée touchée.
-- Ordre : indifférent. Sans elles, l'app lit une séance à la fois, comme avant.
-- Retour arrière : v2_204_retour_arriere.sql.

DO $$
BEGIN
  IF to_regprocedure('public.social_records_seances(uuid[])') IS NOT NULL OR to_regprocedure('public.guilde_records_seances(uuid[])') IS NOT NULL THEN
    RAISE EXCEPTION 'v2_204 : déjà appliquée';
  END IF;
  IF to_regprocedure('public.social_records_seance(uuid)') IS NULL OR to_regprocedure('public.guilde_records_seance(uuid)') IS NULL THEN
    RAISE EXCEPTION 'v2_204 : les fonctions d''une séance manquent';
  END IF;
END $$;

CREATE FUNCTION public.social_records_seances(p_sessions uuid[]) RETURNS TABLE (session_id uuid, records jsonb)
LANGUAGE sql STABLE SECURITY INVOKER SET search_path = '' AS $$
  SELECT q.id, jsonb_agg(to_jsonb(r)) FROM (SELECT DISTINCT u.id FROM unnest(p_sessions[1:300]) AS u(id)) q
    CROSS JOIN LATERAL public.social_records_seance(q.id) r GROUP BY q.id;
$$;

CREATE FUNCTION public.guilde_records_seances(p_sessions uuid[]) RETURNS TABLE (session_id uuid, records jsonb)
LANGUAGE sql STABLE SECURITY INVOKER SET search_path = '' AS $$
  SELECT q.id, jsonb_agg(to_jsonb(r)) FROM (SELECT DISTINCT u.id FROM unnest(p_sessions[1:300]) AS u(id)) q
    CROSS JOIN LATERAL public.guilde_records_seance(q.id) r GROUP BY q.id;
$$;

REVOKE ALL ON FUNCTION public.social_records_seances(uuid[]), public.guilde_records_seances(uuid[]) FROM PUBLIC, anon;
GRANT EXECUTE ON FUNCTION public.social_records_seances(uuid[]), public.guilde_records_seances(uuid[]) TO authenticated;

DO $$
DECLARE f text;
BEGIN
  FOREACH f IN ARRAY ARRAY['public.social_records_seances(uuid[])', 'public.guilde_records_seances(uuid[])'] LOOP
    IF has_function_privilege('anon', f, 'EXECUTE') OR NOT has_function_privilege('authenticated', f, 'EXECUTE') THEN
      RAISE EXCEPTION 'v2_204 : droits inattendus sur %', f;
    END IF;
    IF (SELECT prosecdef FROM pg_proc WHERE oid = f::regprocedure) THEN RAISE EXCEPTION 'v2_204 : % ne doit pas avoir de droit en plus', f; END IF;
  END LOOP;
END $$;
