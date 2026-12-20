-- v2_165 — PR B du social (20/12/2026) : UNE migration, trois sujets, tout additif (aucune donnée supprimée).
--
-- 1. LE TONNAGE AU POIDS DU CORPS, UNE SEULE FORMULE. L'app compte `coef_pdc × poids + lest − aide` (Modele.chargeEffective) ;
--    la base ne comptait que `charge_kg × reps` : une séance de tractions valait « 0 t » chez les abonnés. La base ne connaît
--    JAMAIS le poids (il ne quitte pas le téléphone) : l'app publie `profiles.poids_flou_kg`, le poids ROND (pesée + décalage secret,
--    arrondi à la dizaine : Social.poidsFloute, la même règle que le score DOTS). La colonne n'est lisible que par son propriétaire
--    (profiles_lecture) ; seules les fonctions ci-dessous la lisent, et aucune ne la rend.
-- 2. L'ACTIVITÉ : un écran qui dit ce qui s'est passé (demandes, nouveaux abonnés, réactions, commentaires, réponses). Rien n'est
--    stocké de plus : les lignes se lisent dans les tables existantes ; `activite_vue_le` ne garde que « lu jusqu'à ».
-- 3. LES INVITATIONS À JETON : un lien à usage unique, 7 jours, révocable. L'utiliser = demander à suivre (la base décide :
--    accepté d'office si le compte est public, sinon une demande que l'invitant confirme d'un tap). « Partager mon profil »
--    reste le lien permanent /a/<pseudo>.

-- ── 1. Le poids rond et la charge effective ──────────────────────────────────────────────────────────────────────────────
ALTER TABLE public.profiles ADD COLUMN poids_flou_kg numeric
  CHECK (poids_flou_kg IS NULL OR (poids_flou_kg >= 40 AND poids_flou_kg <= 210 AND poids_flou_kg = round(poids_flou_kg / 10) * 10));
ALTER TABLE public.profiles ADD COLUMN activite_vue_le timestamptz;
GRANT UPDATE (poids_flou_kg, activite_vue_le) ON public.profiles TO authenticated;

-- La charge soulevée PAR REP d'une série (le miroir exact de `Modele.chargeEffective`) ; NULL = la série n'entre pas dans le tonnage.
CREATE FUNCTION public.charge_effective(p_charge numeric, p_coef numeric, p_nature text, p_poids numeric) RETURNS numeric
LANGUAGE sql IMMUTABLE AS $f$
  SELECT CASE
    WHEN coalesce(p_coef, 0) > 0 THEN
      CASE WHEN p_nature = 'elastique' THEN NULL
           WHEN coalesce(p_poids, 0) <= 0 THEN NULL
           ELSE nullif(greatest(p_coef * p_poids
                  + CASE WHEN p_nature = 'ajoutee' THEN greatest(coalesce(p_charge, 0), 0) ELSE 0 END
                  - CASE WHEN p_nature = 'assistance' THEN greatest(coalesce(p_charge, 0), 0) ELSE 0 END, 0), 0) END
    WHEN p_nature = 'assistance' THEN NULL
    WHEN coalesce(p_charge, 0) > 0 THEN p_charge
    ELSE NULL END $f$;
REVOKE ALL ON FUNCTION public.charge_effective(numeric, numeric, text, numeric) FROM PUBLIC, anon, authenticated;

-- Le tonnage d'une séance : la seule définition, lue par le fil, le calendrier, la guilde et le groupe.
CREATE FUNCTION public.tonnage_seance(p_session uuid) RETURNS numeric
LANGUAGE sql STABLE SECURITY DEFINER SET search_path = public AS $f$
  SELECT coalesce(round(sum(public.charge_effective(t.charge_kg, e.coef_pdc, e.charge, p.poids_flou_kg) * t.reps), 2), 0)
  FROM sets t
  JOIN sessions s ON s.id = t.session_id
  JOIN profiles p ON p.id = s.user_id
  LEFT JOIN exercises e ON e.slug = t.exercise_slug
  WHERE t.session_id = p_session AND public.serie_de_travail(t.type_serie, t.reps, t.hors_calcul) AND t.reps > 0
    AND public.charge_effective(t.charge_kg, e.coef_pdc, e.charge, p.poids_flou_kg) IS NOT NULL $f$;
REVOKE ALL ON FUNCTION public.tonnage_seance(uuid) FROM PUBLIC, anon, authenticated;

CREATE OR REPLACE FUNCTION public.social_fil() RETURNS TABLE(session_id uuid, user_id uuid, pseudo text, titre text, debut timestamptz, fin timestamptz, tonnage_kg numeric, j_ai_reagi boolean)
LANGUAGE sql STABLE SECURITY DEFINER SET search_path TO 'public' AS $f$
  SELECT s.id, s.user_id, p.username, s.titre, s.debut, s.fin, public.tonnage_seance(s.id),
    EXISTS (SELECT 1 FROM reactions_seance r WHERE r.session_id=s.id AND r.user_id=auth.uid())
  FROM sessions s JOIN profiles p ON p.id = s.user_id
  WHERE s.statut='terminee' AND s.visibilite <> 'private' AND s.debut >= now() - interval '30 days'
    AND social_suit(auth.uid(), s.user_id)
  ORDER BY s.debut DESC LIMIT 200 $f$;

CREATE OR REPLACE FUNCTION public.social_fil_complet() RETURNS TABLE(session_id uuid, user_id uuid, pseudo text, titre text, legende text, debut timestamptz, fin timestamptz, tonnage_kg numeric, j_ai_reagi boolean, reactions jsonb, photos jsonb, nb_commentaires integer, mienne boolean)
LANGUAGE sql STABLE SECURITY DEFINER SET search_path TO 'public' AS $f$
  SELECT s.id, s.user_id, p.username, s.titre, s.legende, s.debut, s.fin, public.tonnage_seance(s.id),
    EXISTS (SELECT 1 FROM reactions_seance r WHERE r.session_id = s.id AND r.user_id = auth.uid()),
    coalesce((SELECT jsonb_agg(q.username ORDER BY q.cree_le) FROM (
       SELECT pr.username, r.cree_le FROM reactions_seance r JOIN profiles pr ON pr.id = r.user_id
       WHERE r.session_id = s.id AND (r.user_id = auth.uid() OR r.user_id = s.user_id OR social_suit(auth.uid(), r.user_id))
       LIMIT 20) q), '[]'::jsonb),
    coalesce((SELECT jsonb_agg(jsonb_build_object('chemin', ph.chemin, 'selfie', ph.selfie) ORDER BY ph.ordre)
       FROM seance_photos ph WHERE ph.session_id = s.id), '[]'::jsonb),
    (SELECT count(*)::int FROM commentaires c WHERE c.session_id = s.id AND NOT c.supprime
       AND NOT social_bloque(auth.uid(), c.auteur)),
    (s.user_id = auth.uid())
  FROM sessions s JOIN profiles p ON p.id = s.user_id
  WHERE s.statut = 'terminee' AND s.debut >= now() - interval '30 days'
    AND (s.user_id = auth.uid() OR (s.visibilite <> 'private' AND social_suit(auth.uid(), s.user_id)))
  ORDER BY s.debut DESC LIMIT 200 $f$;

CREATE OR REPLACE FUNCTION public.social_calendrier(p_user uuid, p_de date, p_a date) RETURNS TABLE(session_id uuid, titre text, debut timestamptz, tonnage_kg numeric)
LANGUAGE sql STABLE SECURITY DEFINER SET search_path TO 'public' AS $f$
  SELECT s.id, s.titre, s.debut, public.tonnage_seance(s.id)
  FROM sessions s WHERE s.user_id=p_user AND s.statut='terminee' AND s.visibilite <> 'private'
    AND s.debut >= (p_de::timestamp AT TIME ZONE 'Europe/Paris') AND s.debut < ((p_a + 1)::timestamp AT TIME ZONE 'Europe/Paris') AND (p_a - p_de) <= 62
    AND social_suit(auth.uid(), p_user) ORDER BY s.debut $f$;

CREATE OR REPLACE FUNCTION public.guilde_fil() RETURNS TABLE(session_id uuid, user_id uuid, pseudo text, titre text, debut timestamptz, fin timestamptz, tonnage_kg numeric, j_ai_reagi boolean)
LANGUAGE sql STABLE SECURITY DEFINER SET search_path TO 'public' AS $f$
  SELECT s.id, s.user_id, p.username, s.titre, s.debut, s.fin, public.tonnage_seance(s.id),
    EXISTS (SELECT 1 FROM reactions_seance r WHERE r.session_id=s.id AND r.user_id=auth.uid())
  FROM sessions s JOIN profiles p ON p.id = s.user_id
  WHERE s.statut='terminee' AND s.visibilite <> 'private' AND s.debut >= now() - interval '30 days'
    AND s.user_id <> auth.uid() AND p.deleted_at IS NULL AND guilde_commune(auth.uid(), s.user_id)
    AND guilde_voit_seances(auth.uid(), s.user_id)
  ORDER BY s.debut DESC LIMIT 200 $f$;

CREATE OR REPLACE FUNCTION public.groupe_recap_de(p_groupe uuid, p_moi uuid)
RETURNS TABLE(pseudo text, moi boolean, tonnage_kg numeric, series integer, records integer, xp integer, entre_le timestamptz, user_id uuid)
LANGUAGE sql STABLE SECURITY DEFINER SET search_path TO 'public' AS $f$
  SELECT p.username, m.user_id = p_moi,
    CASE WHEN EXISTS (SELECT 1 FROM sessions s WHERE s.id = m.session_id AND s.user_id = m.user_id)
         THEN public.tonnage_seance(m.session_id) ELSE 0 END,
    (SELECT count(*)::int FROM sets t JOIN sessions s ON s.id = t.session_id
       WHERE t.session_id = m.session_id AND s.user_id = m.user_id AND public.serie_de_travail(t.type_serie, t.reps, t.hors_calcul)),
    (SELECT count(DISTINCT r.set_id)::int FROM records r JOIN sessions s ON s.id = r.session_id
       WHERE r.session_id = m.session_id AND s.user_id = m.user_id AND r.type <> 'un_rm_estime'),
    CASE WHEN p.jeu_actif THEN m.xp END,
    m.entre_le,
    m.user_id
  FROM groupe_membres m JOIN profiles p ON p.id = m.user_id
  WHERE m.groupe_id = p_groupe AND p.deleted_at IS NULL
  ORDER BY m.entre_le, m.user_id $f$;

-- La table des invitations d'abord : `social_activite` (SQL) la lit à sa création.
CREATE TABLE public.invitations (
  jeton       text PRIMARY KEY,
  auteur      uuid NOT NULL REFERENCES public.profiles(id) ON DELETE CASCADE,
  cree_le     timestamptz NOT NULL DEFAULT now(),
  expire_le   timestamptz NOT NULL DEFAULT now() + interval '7 days',
  revoque     boolean NOT NULL DEFAULT false,
  utilise_par uuid REFERENCES public.profiles(id) ON DELETE SET NULL,
  utilise_le  timestamptz
);
ALTER TABLE public.invitations ENABLE ROW LEVEL SECURITY;
CREATE POLICY invitations_lecture ON public.invitations FOR SELECT USING (auteur = (SELECT auth.uid()));
CREATE INDEX invitations_auteur ON public.invitations (auteur, cree_le DESC);

-- ── 2. L'activité ─────────────────────────────────────────────────────────────────────────────────────────────────────────
CREATE FUNCTION public.social_activite() RETURNS TABLE(genre text, user_id uuid, pseudo text, session_id uuid, titre text, texte text, quand timestamptz, non_lu boolean)
LANGUAGE sql STABLE SECURITY DEFINER SET search_path = public AS $f$
  WITH moi AS (
    SELECT auth.uid() AS id, coalesce((SELECT activite_vue_le FROM profiles WHERE id = auth.uid()), 'epoch'::timestamptz) AS vu)
  SELECT x.* FROM (
    SELECT CASE WHEN EXISTS (SELECT 1 FROM invitations i WHERE i.auteur = moi.id AND i.utilise_par = a.suiveur)
                THEN 'demande_lien' ELSE 'demande' END AS genre,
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
REVOKE ALL ON FUNCTION public.social_activite() FROM PUBLIC, anon;
GRANT EXECUTE ON FUNCTION public.social_activite() TO authenticated;

CREATE FUNCTION public.social_activite_vue() RETURNS void
LANGUAGE sql SECURITY DEFINER SET search_path = public AS $f$
  UPDATE profiles SET activite_vue_le = now() WHERE id = auth.uid() $f$;
REVOKE ALL ON FUNCTION public.social_activite_vue() FROM PUBLIC, anon;
GRANT EXECUTE ON FUNCTION public.social_activite_vue() TO authenticated;

-- ── 3. Les invitations à jeton ────────────────────────────────────────────────────────────────────────────────────────────
-- Un lien neuf : au plus 5 en attente et 20 par jour (jamais une fabrique à liens).
CREATE FUNCTION public.invitation_creer() RETURNS text
LANGUAGE plpgsql SECURITY DEFINER SET search_path = public AS $f$
DECLARE moi uuid := auth.uid(); j text;
BEGIN
  IF moi IS NULL THEN RAISE EXCEPTION 'non_connecte'; END IF;
  IF (SELECT count(*) FROM invitations WHERE auteur = moi AND NOT revoque AND utilise_par IS NULL AND expire_le > now()) >= 5 THEN
    RAISE EXCEPTION 'trop_de_liens'; END IF;
  IF (SELECT count(*) FROM invitations WHERE auteur = moi AND cree_le > now() - interval '1 day') >= 20 THEN
    RAISE EXCEPTION 'limite_du_jour'; END IF;
  j := replace(gen_random_uuid()::text, '-', '');
  INSERT INTO invitations (jeton, auteur) VALUES (j, moi);
  RETURN j;
END $f$;
REVOKE ALL ON FUNCTION public.invitation_creer() FROM PUBLIC, anon;
GRANT EXECUTE ON FUNCTION public.invitation_creer() TO authenticated;

CREATE FUNCTION public.invitation_revoquer(p_code text) RETURNS void
LANGUAGE sql SECURITY DEFINER SET search_path = public AS $f$
  UPDATE invitations SET revoque = true WHERE jeton = p_code AND auteur = auth.uid() AND utilise_par IS NULL $f$;
REVOKE ALL ON FUNCTION public.invitation_revoquer(text) FROM PUBLIC, anon;
GRANT EXECUTE ON FUNCTION public.invitation_revoquer(text) TO authenticated;

-- Ce que l'invité voit avant de répondre : le pseudo de l'invitant, et si le lien est encore bon. Rien d'autre.
CREATE FUNCTION public.invitation_lire(p_code text) RETURNS TABLE(pseudo text, valide boolean)
LANGUAGE sql STABLE SECURITY DEFINER SET search_path = public AS $f$
  SELECT p.username,
    (NOT i.revoque AND i.utilise_par IS NULL AND i.expire_le > now() AND p.deleted_at IS NULL
       AND i.auteur <> auth.uid() AND NOT social_bloque(auth.uid(), i.auteur))
  FROM invitations i JOIN profiles p ON p.id = i.auteur WHERE i.jeton = p_code $f$;
REVOKE ALL ON FUNCTION public.invitation_lire(text) FROM PUBLIC, anon;
GRANT EXECUTE ON FUNCTION public.invitation_lire(text) TO authenticated;

-- Utiliser le lien = demander à suivre l'invitant (le déclencheur `abonnements_avant_ajout` décide : accepté si le compte est
-- public, sinon une demande). Le lien est brûlé. Rend le statut (`accepte` | `demande`), NULL si le lien n'est plus bon.
CREATE FUNCTION public.invitation_utiliser(p_code text) RETURNS text
LANGUAGE plpgsql SECURITY DEFINER SET search_path = public AS $f$
DECLARE moi uuid := auth.uid(); inv invitations%ROWTYPE; st text;
BEGIN
  IF moi IS NULL THEN RAISE EXCEPTION 'non_connecte'; END IF;
  SELECT * INTO inv FROM invitations WHERE jeton = p_code FOR UPDATE;
  IF NOT FOUND OR inv.revoque OR inv.utilise_par IS NOT NULL OR inv.expire_le <= now() OR inv.auteur = moi
     OR social_bloque(moi, inv.auteur) THEN RETURN NULL; END IF;
  IF NOT EXISTS (SELECT 1 FROM abonnements WHERE suiveur = moi AND suivi = inv.auteur) THEN
    INSERT INTO abonnements (suiveur, suivi, statut) VALUES (moi, inv.auteur, 'demande');
  END IF;
  UPDATE invitations SET utilise_par = moi, utilise_le = now() WHERE jeton = p_code;
  SELECT statut INTO st FROM abonnements WHERE suiveur = moi AND suivi = inv.auteur;
  RETURN st;
END $f$;
REVOKE ALL ON FUNCTION public.invitation_utiliser(text) FROM PUBLIC, anon;
GRANT EXECUTE ON FUNCTION public.invitation_utiliser(text) TO authenticated;

-- ── Contrôle d'arrivée ───────────────────────────────────────────────────────────────────────────────────────────────────
DO $c$
BEGIN
  IF (SELECT count(*) FROM pg_proc WHERE pronamespace = 'public'::regnamespace AND proname IN
      ('charge_effective','tonnage_seance','social_activite','social_activite_vue','invitation_creer','invitation_revoquer','invitation_lire','invitation_utiliser')) <> 8 THEN
    RAISE EXCEPTION 'v2_165 : une fonction manque';
  END IF;
  IF NOT (SELECT relrowsecurity FROM pg_class WHERE oid = 'public.invitations'::regclass) THEN RAISE EXCEPTION 'v2_165 : RLS absente'; END IF;
  IF public.charge_effective(10, 1, 'ajoutee', 80) <> 90 OR public.charge_effective(20, 1, 'assistance', 80) <> 60
     OR public.charge_effective(0, 0.64, NULL, 80) <> 51.2 OR public.charge_effective(50, NULL, 'absolue', NULL) <> 50
     OR public.charge_effective(0, 1, NULL, NULL) IS NOT NULL OR public.charge_effective(30, NULL, 'assistance', 80) IS NOT NULL
     OR public.charge_effective(0, 1, 'elastique', 80) IS NOT NULL THEN
    RAISE EXCEPTION 'v2_165 : charge_effective s''écarte de Modele.chargeEffective';
  END IF;
END $c$;
