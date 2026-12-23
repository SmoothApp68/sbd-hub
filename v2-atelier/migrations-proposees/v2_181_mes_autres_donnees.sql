-- v2_181 — « Exporter mes données » : ce que l'app garde sur la personne et que l'export ne lisait pas (APP4-7, 23/12/2026).
--
-- L'app lit elle-même les grosses tables, page par page (`Donnees.exporterTout`) ; le reste vient d'ici, en un appel. Certaines
-- de ces tables ne sont pas lisibles par l'app (messages de groupe, retours, signalements) : la fonction est donc SECURITY
-- DEFINER et ne rend QUE les lignes de `auth.uid()`. Elle ne lit aucun paramètre et n'écrit rien.
-- Jamais rendus, parce que ce sont des clés et non des données : `invitations.jeton`, `widget_apercu.jeton_hash`, les clés
-- d'envoi de `push_abonnements`.
DO $mig$
BEGIN
  EXECUTE $ddl$
  CREATE OR REPLACE FUNCTION public.mes_autres_donnees()
   RETURNS jsonb LANGUAGE plpgsql STABLE SECURITY DEFINER SET search_path TO ''
  AS $f$
  DECLARE
    moi uuid := (SELECT auth.uid());
  BEGIN
    IF moi IS NULL THEN RAISE EXCEPTION 'connexion requise' USING ERRCODE = '42501'; END IF;
    RETURN jsonb_build_object(
      'body_measurements', (SELECT coalesce(jsonb_agg(to_jsonb(t) ORDER BY t.date, t.zone), '[]') FROM public.body_measurements t WHERE t.user_id = moi),
      'objectifs', (SELECT coalesce(jsonb_agg(to_jsonb(t)), '[]') FROM public.objectifs t WHERE t.user_id = moi),
      'semaine_choix', (SELECT coalesce(jsonb_agg(to_jsonb(t) ORDER BY t.cree_le), '[]') FROM public.semaine_choix t WHERE t.user_id = moi),
      'user_exercise_model', (SELECT coalesce(jsonb_agg(to_jsonb(t)), '[]') FROM public.user_exercise_model t WHERE t.user_id = moi),
      'scores_force', (SELECT coalesce(jsonb_agg(to_jsonb(t)), '[]') FROM public.scores_force t WHERE t.user_id = moi),
      'seance_photos', (SELECT coalesce(jsonb_agg(to_jsonb(t) ORDER BY t.cree_le), '[]') FROM public.seance_photos t WHERE t.user_id = moi),
      'commentaires', (SELECT coalesce(jsonb_agg(to_jsonb(t) ORDER BY t.cree_le), '[]') FROM public.commentaires t WHERE t.auteur = moi),
      'reactions_seance', (SELECT coalesce(jsonb_agg(to_jsonb(t) ORDER BY t.cree_le), '[]') FROM public.reactions_seance t WHERE t.user_id = moi),
      'abonnements', (SELECT coalesce(jsonb_agg(to_jsonb(t) ORDER BY t.cree_le), '[]') FROM public.abonnements t WHERE moi IN (t.suiveur, t.suivi)),
      'blocages', (SELECT coalesce(jsonb_agg(to_jsonb(t) ORDER BY t.cree_le), '[]') FROM public.blocages t WHERE t.bloqueur = moi),
      'invitations', (SELECT coalesce(jsonb_agg(to_jsonb(t) - 'jeton' ORDER BY t.cree_le), '[]') FROM public.invitations t WHERE t.auteur = moi),
      'signalements', (SELECT coalesce(jsonb_agg(to_jsonb(t) ORDER BY t.cree_le), '[]') FROM public.signalements t WHERE t.auteur = moi),
      'groupe_membres', (SELECT coalesce(jsonb_agg(to_jsonb(t) ORDER BY t.entre_le), '[]') FROM public.groupe_membres t WHERE t.user_id = moi),
      'groupe_messages', (SELECT coalesce(jsonb_agg(to_jsonb(t) ORDER BY t.cree_le), '[]') FROM public.groupe_messages t WHERE t.user_id = moi),
      'groupe_recaps', (SELECT coalesce(jsonb_agg(to_jsonb(t) ORDER BY t.le), '[]') FROM public.groupe_recaps t WHERE t.user_id = moi),
      'groupe_invitations', (SELECT coalesce(jsonb_agg(to_jsonb(t) ORDER BY t.cree_le), '[]') FROM public.groupe_invitations t WHERE moi IN (t.invite, t.invitant)),
      'guilde_membres', (SELECT coalesce(jsonb_agg(to_jsonb(t)), '[]') FROM public.guilde_membres t WHERE t.user_id = moi),
      'guilde_scores', (SELECT coalesce(jsonb_agg(to_jsonb(t)), '[]') FROM public.guilde_scores t WHERE t.user_id = moi),
      'guilde_invitations', (SELECT coalesce(jsonb_agg(to_jsonb(t) ORDER BY t.cree_le), '[]') FROM public.guilde_invitations t WHERE moi IN (t.invite, t.invitant)),
      'notifs_reglages', (SELECT coalesce(jsonb_agg(to_jsonb(t)), '[]') FROM public.notifs_reglages t WHERE t.user_id = moi),
      'notifs_file', (SELECT coalesce(jsonb_agg(to_jsonb(t) ORDER BY t.cree_le), '[]') FROM public.notifs_file t WHERE t.destinataire = moi),
      'push_abonnements', (SELECT coalesce(jsonb_agg(to_jsonb(t) - 'endpoint' - 'p256dh' - 'auth'), '[]') FROM public.push_abonnements t WHERE t.user_id = moi),
      'widget_apercu', (SELECT coalesce(jsonb_agg(to_jsonb(t) - 'jeton_hash'), '[]') FROM public.widget_apercu t WHERE t.user_id = moi),
      'assistant_quota', (SELECT coalesce(jsonb_agg(to_jsonb(t) ORDER BY t.jour), '[]') FROM public.assistant_quota t WHERE t.user_id = moi),
      'retours_testeurs', (SELECT coalesce(jsonb_agg(to_jsonb(t) - 'chantier' - 'traite_le' ORDER BY t.cree_le), '[]') FROM public.retours_testeurs t WHERE t.user_id = moi),
      'erreurs_client', (SELECT coalesce(jsonb_agg(to_jsonb(t) ORDER BY t.cree_le), '[]') FROM public.erreurs_client t WHERE t.user_id = moi)
    );
  END;
  $f$;
  $ddl$;
  EXECUTE 'REVOKE ALL ON FUNCTION public.mes_autres_donnees() FROM PUBLIC, anon';
  EXECUTE 'GRANT EXECUTE ON FUNCTION public.mes_autres_donnees() TO authenticated';
  IF has_function_privilege('anon', 'public.mes_autres_donnees()', 'EXECUTE') THEN
    RAISE EXCEPTION 'post-contrôle : anon peut appeler mes_autres_donnees';
  END IF;
END $mig$;
