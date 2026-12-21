-- v2_166 — PR C du social (21/12/2026) : « Découvrir » et le choix de l'invité (Mutuel / Seulement suivre).
--
-- 1. DÉCOUVRIR : les séances récentes des comptes PUBLICS que je ne suis pas encore. Un RÉSUMÉ seulement (titre, légende, durée,
--    nombre d'exercices) : ni tonnage, ni records, ni niveau, ni série, ni abonnés (décision d'Aurélien du 19/12). Un compte privé,
--    un compte bloqué (dans un sens ou l'autre), moi-même et une séance privée n'y paraissent jamais.
-- 2. LE CHOIX DE L'INVITÉ : `invitations.choix` (`suivre` | `mutuel`). « Mutuel » = l'invité veut aussi être suivi par l'invitant :
--    quand l'invitant accepte (un tap), l'abonnement dans l'autre sens se crée tout seul (l'invité l'a demandé en choisissant).
--    L'Activité de l'invitant le dit (« … et veut que tu le suives »). Refuser n'envoie rien à l'invité.
-- Tout est additif, sauf le remplacement de `invitation_utiliser(text)` (créée le 20/12, aucun appelant restant) par la version à deux arguments.

ALTER TABLE public.invitations ADD COLUMN choix text NOT NULL DEFAULT 'suivre' CHECK (choix IN ('suivre', 'mutuel'));

-- Suivre en retour, UNE fonction : l'abonnement a → b, accepté d'emblée (l'un des deux l'a demandé). Appelée par l'invitation et par l'accord.
CREATE FUNCTION public.suivre_en_retour(p_suiveur uuid, p_suivi uuid) RETURNS void
LANGUAGE plpgsql SECURITY DEFINER SET search_path = public AS $f$
BEGIN
  IF social_bloque(p_suiveur, p_suivi) THEN RETURN; END IF;
  INSERT INTO abonnements (suiveur, suivi) VALUES (p_suiveur, p_suivi) ON CONFLICT DO NOTHING;
  UPDATE abonnements SET statut = 'accepte' WHERE suiveur = p_suiveur AND suivi = p_suivi AND statut = 'demande';
END $f$;
REVOKE ALL ON FUNCTION public.suivre_en_retour(uuid, uuid) FROM PUBLIC, anon, authenticated;

-- L'invitant accepte : si l'invité avait choisi « Mutuel », l'abonnement de l'invitant vers l'invité se crée.
CREATE FUNCTION public.abonnements_apres_accord() RETURNS trigger
LANGUAGE plpgsql SECURITY DEFINER SET search_path = public AS $f$
BEGIN
  IF EXISTS (SELECT 1 FROM invitations WHERE auteur = NEW.suivi AND utilise_par = NEW.suiveur AND choix = 'mutuel') THEN
    PERFORM public.suivre_en_retour(NEW.suivi, NEW.suiveur);
  END IF;
  RETURN NULL;
END $f$;
REVOKE ALL ON FUNCTION public.abonnements_apres_accord() FROM PUBLIC, anon, authenticated;
CREATE TRIGGER abonnements_apres_accord AFTER UPDATE ON public.abonnements
  FOR EACH ROW WHEN (OLD.statut = 'demande' AND NEW.statut = 'accepte') EXECUTE FUNCTION public.abonnements_apres_accord();

DROP FUNCTION public.invitation_utiliser(text);
CREATE FUNCTION public.invitation_utiliser(p_code text, p_choix text DEFAULT 'suivre') RETURNS text
LANGUAGE plpgsql SECURITY DEFINER SET search_path = public AS $f$
DECLARE moi uuid := auth.uid(); inv invitations%ROWTYPE; st text;
BEGIN
  IF moi IS NULL THEN RAISE EXCEPTION 'non_connecte'; END IF;
  IF p_choix NOT IN ('suivre', 'mutuel') THEN RAISE EXCEPTION 'choix_inconnu'; END IF;
  SELECT * INTO inv FROM invitations WHERE jeton = p_code FOR UPDATE;
  IF NOT FOUND OR inv.revoque OR inv.utilise_par IS NOT NULL OR inv.expire_le <= now() OR inv.auteur = moi
     OR social_bloque(moi, inv.auteur) THEN RETURN NULL; END IF;
  UPDATE invitations SET utilise_par = moi, utilise_le = now(), choix = p_choix WHERE jeton = p_code;
  IF NOT EXISTS (SELECT 1 FROM abonnements WHERE suiveur = moi AND suivi = inv.auteur) THEN
    INSERT INTO abonnements (suiveur, suivi, statut) VALUES (moi, inv.auteur, 'demande');
  END IF;
  SELECT statut INTO st FROM abonnements WHERE suiveur = moi AND suivi = inv.auteur;
  -- Compte public : l'abonnement est déjà accepté (aucun accord à venir) : le retour se crée tout de suite.
  IF st = 'accepte' AND p_choix = 'mutuel' THEN PERFORM public.suivre_en_retour(inv.auteur, moi); END IF;
  RETURN st;
END $f$;
REVOKE ALL ON FUNCTION public.invitation_utiliser(text, text) FROM PUBLIC, anon;
GRANT EXECUTE ON FUNCTION public.invitation_utiliser(text, text) TO authenticated;

-- L'Activité de l'invitant : le genre dit le choix de l'invité.
CREATE OR REPLACE FUNCTION public.social_activite() RETURNS TABLE(genre text, user_id uuid, pseudo text, session_id uuid, titre text, texte text, quand timestamptz, non_lu boolean)
LANGUAGE sql STABLE SECURITY DEFINER SET search_path = public AS $f$
  WITH moi AS (
    SELECT auth.uid() AS id, coalesce((SELECT activite_vue_le FROM profiles WHERE id = auth.uid()), 'epoch'::timestamptz) AS vu)
  SELECT x.* FROM (
    SELECT coalesce((SELECT CASE WHEN i.choix = 'mutuel' THEN 'demande_lien_mutuel' ELSE 'demande_lien' END
                     FROM invitations i WHERE i.auteur = moi.id AND i.utilise_par = a.suiveur ORDER BY i.utilise_le DESC LIMIT 1), 'demande') AS genre,
           a.suiveur AS user_id, p.username AS pseudo, NULL::uuid AS session_id, NULL::text AS titre, NULL::text AS texte,
           a.cree_le AS quand, a.cree_le > moi.vu AS non_lu
    FROM abonnements a JOIN profiles p ON p.id = a.suiveur CROSS JOIN moi
    WHERE a.suivi = moi.id AND a.statut = 'demande' AND p.deleted_at IS NULL AND NOT social_bloque(moi.id, a.suiveur)
    UNION ALL
    SELECT 'abonne', a.suiveur, p.username, NULL::uuid, NULL::text, NULL::text, a.accepte_le, a.accepte_le > moi.vu
    FROM abonnements a JOIN profiles p ON p.id = a.suiveur CROSS JOIN moi
    WHERE a.suivi = moi.id AND a.statut = 'accepte' AND a.accepte_le >= now() - interval '30 days'
      AND p.deleted_at IS NULL AND NOT social_bloque(moi.id, a.suiveur)
    UNION ALL
    SELECT 'reaction', r.user_id, p.username, s.id, s.titre, NULL::text, r.cree_le, r.cree_le > moi.vu
    FROM reactions_seance r JOIN sessions s ON s.id = r.session_id JOIN profiles p ON p.id = r.user_id CROSS JOIN moi
    WHERE s.user_id = moi.id AND r.user_id <> moi.id AND r.cree_le >= now() - interval '30 days'
      AND p.deleted_at IS NULL AND NOT social_bloque(moi.id, r.user_id)
    UNION ALL
    SELECT CASE WHEN c.repond_a = moi.id THEN 'reponse' ELSE 'commentaire' END, c.auteur, p.username, s.id, s.titre, c.texte,
           c.cree_le, c.cree_le > moi.vu
    FROM commentaires c JOIN sessions s ON s.id = c.session_id JOIN profiles p ON p.id = c.auteur CROSS JOIN moi
    WHERE (s.user_id = moi.id OR c.repond_a = moi.id) AND c.auteur <> moi.id AND NOT c.supprime
      AND c.cree_le >= now() - interval '30 days' AND p.deleted_at IS NULL AND NOT social_bloque(moi.id, c.auteur)
      AND (s.user_id = moi.id OR social_peut_voir_seance(s.id))
  ) x ORDER BY x.quand DESC LIMIT 100 $f$;

-- Découvrir : un résumé par séance récente d'un compte public que je ne suis pas encore.
CREATE FUNCTION public.social_decouvrir() RETURNS TABLE(session_id uuid, user_id uuid, pseudo text, titre text, legende text, debut timestamptz, duree_min integer, nb_exercices integer)
LANGUAGE sql STABLE SECURITY DEFINER SET search_path = public AS $f$
  SELECT s.id, s.user_id, p.username, s.titre, s.legende, s.debut,
         CASE WHEN s.fin IS NOT NULL AND s.fin > s.debut THEN round(extract(epoch FROM (s.fin - s.debut)) / 60)::int END,
         (SELECT count(DISTINCT t.exercise_slug)::int FROM sets t WHERE t.session_id = s.id)
  FROM sessions s JOIN profiles p ON p.id = s.user_id
  WHERE auth.uid() IS NOT NULL AND s.statut = 'terminee' AND s.visibilite <> 'private' AND s.debut >= now() - interval '30 days'
    AND NOT p.compte_prive AND p.deleted_at IS NULL AND s.user_id <> auth.uid()
    AND NOT social_bloque(auth.uid(), s.user_id) AND NOT social_bloque(s.user_id, auth.uid())
    AND NOT EXISTS (SELECT 1 FROM abonnements a WHERE a.suiveur = auth.uid() AND a.suivi = s.user_id)
  ORDER BY s.debut DESC LIMIT 50 $f$;
REVOKE ALL ON FUNCTION public.social_decouvrir() FROM PUBLIC, anon;
GRANT EXECUTE ON FUNCTION public.social_decouvrir() TO authenticated;

DO $c$
BEGIN
  IF (SELECT count(*) FROM pg_proc WHERE pronamespace = 'public'::regnamespace AND proname IN
      ('suivre_en_retour','abonnements_apres_accord','invitation_utiliser','social_decouvrir','social_activite')) <> 5 THEN
    RAISE EXCEPTION 'v2_166 : une fonction manque';
  END IF;
  IF (SELECT count(*) FROM pg_proc WHERE pronamespace = 'public'::regnamespace AND proname = 'invitation_utiliser') <> 1 THEN
    RAISE EXCEPTION 'v2_166 : invitation_utiliser en double';
  END IF;
  IF NOT EXISTS (SELECT 1 FROM pg_trigger WHERE tgname = 'abonnements_apres_accord' AND NOT tgisinternal) THEN
    RAISE EXCEPTION 'v2_166 : déclencheur absent';
  END IF;
END $c$;
