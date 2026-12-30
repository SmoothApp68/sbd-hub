-- v2_205 — Le suivi en retour d'une invitation « mutuel » ne vaut que pour la demande que ce lien a ouverte (ou trouvée en attente).
-- AVANT : n'importe quel ancien lien « mutuel » jamais servi suffisait. Lien refusé, puis demande ordinaire plus tard, acceptée : l'auteur suivait en retour.
-- Une seule règle, lue par l'écran (`social_activite`) et par l'accord (`invitation_rendre_le_suivi`) : LE DERNIER lien utilisé entre ces deux personnes,
-- et seulement s'il l'a été au moment de la demande présente ou après (`invitation_utiliser` écrit les deux dans la même transaction : heures égales).
-- Aucune ligne modifiée ni supprimée, aucune colonne, aucune règle d'accès (RLS). Tout ou rien. Retour : v2_205_retour_arriere.sql.
BEGIN;
SET LOCAL lock_timeout = '3s';

CREATE FUNCTION public.invitation_de_la_demande(p_auteur uuid, p_invite uuid) RETURNS SETOF public.invitations
LANGUAGE sql STABLE SECURITY DEFINER SET search_path TO 'public' AS $f$
  SELECT i.* FROM invitations i JOIN abonnements a ON a.suiveur = i.utilise_par AND a.suivi = i.auteur
    WHERE i.auteur = p_auteur AND i.utilise_par = p_invite AND i.utilise_le >= a.cree_le
      AND NOT EXISTS (SELECT 1 FROM invitations n WHERE n.auteur = i.auteur AND n.utilise_par = i.utilise_par AND (n.utilise_le, n.jeton) > (i.utilise_le, i.jeton))
$f$;
REVOKE ALL ON FUNCTION public.invitation_de_la_demande(uuid, uuid) FROM PUBLIC, anon, authenticated;

DO $m$
DECLARE d text; n text;
  v_avant text := $t$    WHERE auteur = p_auteur AND utilise_par = p_invite AND choix = 'mutuel' AND retour_fait_le IS NULL;$t$;
  v_apres text := $t$    WHERE jeton IN (SELECT jeton FROM public.invitation_de_la_demande(p_auteur, p_invite)) AND choix = 'mutuel' AND retour_fait_le IS NULL;$t$;
  a_avant text := $t$    SELECT coalesce((SELECT CASE WHEN i.choix = 'mutuel' AND i.retour_fait_le IS NULL THEN 'demande_lien_mutuel' ELSE 'demande_lien' END
                     FROM invitations i WHERE i.auteur = moi.id AND i.utilise_par = a.suiveur ORDER BY i.utilise_le DESC LIMIT 1), 'demande') AS genre,$t$;
  a_apres text := $t$    SELECT coalesce((SELECT CASE WHEN i.choix = 'mutuel' AND i.retour_fait_le IS NULL THEN 'demande_lien_mutuel' ELSE 'demande_lien' END
                     FROM public.invitation_de_la_demande(moi.id, a.suiveur) i), 'demande') AS genre,$t$;
BEGIN
  d := pg_get_functiondef('public.invitation_rendre_le_suivi(uuid,uuid)'::regprocedure);
  IF (length(d) - length(replace(d, v_avant, ''))) <> length(v_avant) THEN RAISE EXCEPTION 'pré-contrôle : invitation_rendre_le_suivi a changé'; END IF;
  EXECUTE replace(d, v_avant, v_apres);
  d := pg_get_functiondef('public.social_activite()'::regprocedure);
  IF (length(d) - length(replace(d, a_avant, ''))) <> length(a_avant) THEN RAISE EXCEPTION 'pré-contrôle : social_activite a changé'; END IF;
  EXECUTE replace(d, a_avant, a_apres);

  IF position('invitation_de_la_demande' IN pg_get_functiondef('public.invitation_rendre_le_suivi(uuid,uuid)'::regprocedure)) = 0
     OR position('invitation_de_la_demande' IN pg_get_functiondef('public.social_activite()'::regprocedure)) = 0 THEN RAISE EXCEPTION 'post-contrôle : règle non câblée'; END IF;
  FOREACH n IN ARRAY ARRAY['anon', 'authenticated'] LOOP
    IF has_function_privilege(n, 'public.invitation_de_la_demande(uuid,uuid)', 'EXECUTE') OR has_function_privilege(n, 'public.invitation_rendre_le_suivi(uuid,uuid)', 'EXECUTE')
      THEN RAISE EXCEPTION 'post-contrôle : % peut appeler une fonction interne', n; END IF;
  END LOOP;
  IF has_function_privilege('anon', 'public.social_activite()', 'EXECUTE') OR NOT has_function_privilege('authenticated', 'public.social_activite()', 'EXECUTE')
    THEN RAISE EXCEPTION 'post-contrôle : droits de social_activite'; END IF;
END $m$;
COMMIT;
