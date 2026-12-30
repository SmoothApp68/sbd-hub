-- Retour arrière de v2_205 : les deux fonctions retrouvent leur texte d'avant, la règle commune part. Aucune donnée touchée.
BEGIN;
SET LOCAL lock_timeout = '3s';
DO $m$
DECLARE d text;
  v_neuf text := $t$    WHERE jeton IN (SELECT jeton FROM public.invitation_de_la_demande(p_auteur, p_invite)) AND choix = 'mutuel' AND retour_fait_le IS NULL;$t$;
  v_vieux text := $t$    WHERE auteur = p_auteur AND utilise_par = p_invite AND choix = 'mutuel' AND retour_fait_le IS NULL;$t$;
  a_neuf text := $t$    SELECT coalesce((SELECT CASE WHEN i.choix = 'mutuel' AND i.retour_fait_le IS NULL THEN 'demande_lien_mutuel' ELSE 'demande_lien' END
                     FROM public.invitation_de_la_demande(moi.id, a.suiveur) i), 'demande') AS genre,$t$;
  a_vieux text := $t$    SELECT coalesce((SELECT CASE WHEN i.choix = 'mutuel' AND i.retour_fait_le IS NULL THEN 'demande_lien_mutuel' ELSE 'demande_lien' END
                     FROM invitations i WHERE i.auteur = moi.id AND i.utilise_par = a.suiveur ORDER BY i.utilise_le DESC LIMIT 1), 'demande') AS genre,$t$;
BEGIN
  d := pg_get_functiondef('public.invitation_rendre_le_suivi(uuid,uuid)'::regprocedure);
  IF position(v_neuf IN d) = 0 THEN RAISE EXCEPTION 'invitation_rendre_le_suivi a changé'; END IF;
  EXECUTE replace(d, v_neuf, v_vieux);
  d := pg_get_functiondef('public.social_activite()'::regprocedure);
  IF position(a_neuf IN d) = 0 THEN RAISE EXCEPTION 'social_activite a changé'; END IF;
  EXECUTE replace(d, a_neuf, a_vieux);
END $m$;
DROP FUNCTION public.invitation_de_la_demande(uuid, uuid);
COMMIT;
