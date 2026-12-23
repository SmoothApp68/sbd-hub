-- APPLIQUÉE le 23/12/2026, ne pas relancer.
-- v2_174 — notifications web du social (remplace le brouillon v2_172, jamais appliqué)
-- À APPLIQUER APRÈS v2_175 (social_lecteur_voit_seance, guilde_montre_seance_de).
-- Contrôles avant : aucune de ces tables n'existe.
DO $$
BEGIN
  IF to_regprocedure('public.social_lecteur_voit_seance(uuid,uuid)') IS NULL OR to_regprocedure('public.guilde_montre_seance_de(uuid,uuid)') IS NULL THEN
    RAISE EXCEPTION 'v2_174 : v2_175 doit passer avant';
  END IF;
  IF to_regclass('public.notifs_file') IS NOT NULL OR to_regclass('public.push_abonnements') IS NOT NULL THEN
    RAISE EXCEPTION 'v2_174 : déjà appliquée';
  END IF;
END $$;

-- 1. Les types : source UNIQUE des réglages, défauts et phrases.
CREATE TABLE public.notifs_types (
  type text PRIMARY KEY, libelle text NOT NULL, modele text NOT NULL, modele_n text NOT NULL,
  defaut boolean NOT NULL, ordre integer NOT NULL, ouvre text NOT NULL);
ALTER TABLE public.notifs_types ENABLE ROW LEVEL SECURITY;
CREATE POLICY notifs_types_lecture ON public.notifs_types FOR SELECT TO authenticated USING (true);
INSERT INTO public.notifs_types VALUES
 ('reaction',       'Réactions à tes séances',         '{nom} a réagi à ta séance.',        '{n} personnes ont réagi à ta séance.',   true,  1, '/jeu/fil'),
 ('commentaire',    'Commentaires',                    '{nom} a commenté ta séance.',       '{n} nouveaux commentaires.',             true,  2, '/jeu/fil'),
 ('reponse',        'Réponses à tes commentaires',     '{nom} a répondu à ton commentaire.','{n} réponses à tes commentaires.',       true,  3, '/jeu/fil'),
 ('suivi_demande',  'Demandes de suivi',               '{nom} veut te suivre.',             '{n} demandes de suivi.',                 true,  4, '/jeu/amis'),
 ('seance_ensemble','« Veut s''entraîner avec toi »',  '{nom} veut s''entraîner avec toi.', '{n} invitations à s''entraîner.',        true,  5, '/jeu/fil'),
 ('guilde_debut',   'Un membre de ta guilde commence', '{nom} a commencé sa séance.',       '{n} membres ont commencé leur séance.',  false, 6, '/jeu/fil');

-- 2. Valeurs vérifiées À L'ÉCRITURE (une valeur fausse ne peut pas être posée, donc ne casse jamais l'envoi des autres).
CREATE FUNCTION public.notifs_reglages_valides(t jsonb) RETURNS boolean
LANGUAGE sql IMMUTABLE SET search_path = '' AS $$
  SELECT jsonb_typeof(t) = 'object'
     AND NOT EXISTS (SELECT 1 FROM jsonb_each(t) e WHERE jsonb_typeof(e.value) <> 'boolean');
$$;
CREATE FUNCTION public.push_hote_permis(p_endpoint text) RETURNS boolean
LANGUAGE sql IMMUTABLE SET search_path = '' AS $$
  -- Services d'envoi connus (même liste dans functions/api/push.js, comparée par un test).
  SELECT p_endpoint ~ '^https://(fcm\.googleapis\.com|updates\.push\.services\.mozilla\.com|web\.push\.apple\.com|[a-z0-9-]+\.notify\.windows\.com|[a-z0-9-]+\.push\.apple\.com)/[^\s]*$'
$$;

CREATE TABLE public.notifs_reglages (
  user_id uuid PRIMARY KEY REFERENCES public.profiles(id) ON DELETE CASCADE,
  types jsonb NOT NULL DEFAULT '{}'::jsonb CONSTRAINT notifs_types_booleens CHECK (public.notifs_reglages_valides(types)),
  calmes_de time NOT NULL DEFAULT '22:00', calmes_a time NOT NULL DEFAULT '08:00',
  montrer_debut boolean NOT NULL DEFAULT false, maj_le timestamptz NOT NULL DEFAULT now());
ALTER TABLE public.notifs_reglages ENABLE ROW LEVEL SECURITY;
CREATE POLICY notifs_reglages_proprio ON public.notifs_reglages FOR ALL TO authenticated
  USING (user_id = (SELECT auth.uid())) WITH CHECK (user_id = (SELECT auth.uid()));

-- 3. Les appareils. Ni insertion ni modification directes : tout passe par push_abonnement_poser (reprise d'un appareil comprise).
CREATE TABLE public.push_abonnements (
  id uuid PRIMARY KEY DEFAULT gen_random_uuid(),
  user_id uuid NOT NULL REFERENCES public.profiles(id) ON DELETE CASCADE,
  endpoint text NOT NULL UNIQUE CONSTRAINT push_hote CHECK (length(endpoint) <= 600 AND public.push_hote_permis(endpoint)),
  p256dh text NOT NULL CHECK (length(p256dh) <= 200), auth text NOT NULL CHECK (length(auth) <= 100),
  fuseau text NOT NULL DEFAULT 'Europe/Paris',
  cree_le timestamptz NOT NULL DEFAULT now());
ALTER TABLE public.push_abonnements ENABLE ROW LEVEL SECURITY;
CREATE POLICY push_abo_lecture ON public.push_abonnements FOR SELECT TO authenticated USING (user_id = (SELECT auth.uid()));
CREATE POLICY push_abo_suppression ON public.push_abonnements FOR DELETE TO authenticated USING (user_id = (SELECT auth.uid()));
CREATE INDEX push_abo_user ON public.push_abonnements (user_id);
CREATE FUNCTION public.push_fuseau_valide() RETURNS trigger LANGUAGE plpgsql SET search_path = '' AS $$
BEGIN
  IF NOT EXISTS (SELECT 1 FROM pg_catalog.pg_timezone_names WHERE name = NEW.fuseau) THEN NEW.fuseau := 'Europe/Paris'; END IF;  -- repli doux
  RETURN NEW;
END $$;
CREATE TRIGGER push_fuseau BEFORE INSERT OR UPDATE ON public.push_abonnements FOR EACH ROW EXECUTE FUNCTION public.push_fuseau_valide();

-- 4. La file. `cle` = ce qui compte comme UNE chose (l'acteur, ou le commentaire) ; `ref` = la ligne source, relue à l'envoi.
CREATE TABLE public.notifs_file (
  id bigint GENERATED ALWAYS AS IDENTITY PRIMARY KEY,
  destinataire uuid NOT NULL REFERENCES public.profiles(id) ON DELETE CASCADE,
  type text NOT NULL REFERENCES public.notifs_types(type),
  acteur uuid REFERENCES public.profiles(id) ON DELETE CASCADE,
  cle uuid NOT NULL, ref uuid,
  cree_le timestamptz NOT NULL DEFAULT now(), traite_le timestamptz, issue text);
ALTER TABLE public.notifs_file ENABLE ROW LEVEL SECURITY;
CREATE INDEX notifs_file_en_attente ON public.notifs_file (destinataire, type) WHERE traite_le IS NULL;
CREATE TABLE public.notifs_erreurs (id bigint GENERATED ALWAYS AS IDENTITY PRIMARY KEY, le timestamptz NOT NULL DEFAULT now(), ou text NOT NULL, message text NOT NULL);
ALTER TABLE public.notifs_erreurs ENABLE ROW LEVEL SECURITY;
CREATE TABLE public.push_config (id boolean PRIMARY KEY DEFAULT true CHECK (id), secret text NOT NULL CHECK (length(secret) >= 16));
ALTER TABLE public.push_config ENABLE ROW LEVEL SECURITY;

-- 5. Déclencheurs : additifs ; JAMAIS la raison d'annuler l'écriture d'origine (chacun attrape toute erreur et la garde).
CREATE FUNCTION public.notifs_empiler(p_dest uuid, p_type text, p_acteur uuid, p_cle uuid, p_ref uuid) RETURNS void
LANGUAGE sql SECURITY DEFINER SET search_path = '' AS $$
  INSERT INTO public.notifs_file (destinataire, type, acteur, cle, ref)
  SELECT p_dest, p_type, p_acteur, p_cle, p_ref WHERE p_dest IS NOT NULL AND p_dest IS DISTINCT FROM p_acteur
    -- réagir, annuler, réagir : la même chose n'est dite qu'une fois (tant que la file garde ses lignes envoyées)
    AND NOT EXISTS (SELECT 1 FROM public.notifs_file f WHERE f.destinataire = p_dest AND f.type = p_type
                      AND f.acteur IS NOT DISTINCT FROM p_acteur AND f.ref IS NOT DISTINCT FROM p_ref AND f.issue = 'envoye');
$$;

CREATE FUNCTION public.notifs_apres_reaction() RETURNS trigger LANGUAGE plpgsql SECURITY DEFINER SET search_path = '' SET lock_timeout = '200ms' AS $$
BEGIN
  BEGIN
    PERFORM public.notifs_empiler((SELECT user_id FROM public.sessions WHERE id = NEW.session_id), 'reaction', NEW.user_id, NEW.user_id, NEW.session_id);
  EXCEPTION WHEN OTHERS THEN
    BEGIN INSERT INTO public.notifs_erreurs(ou, message) VALUES ('reaction', SQLERRM); EXCEPTION WHEN OTHERS THEN NULL; END;
  END;
  RETURN NEW;
END $$;
CREATE TRIGGER notifs_reaction AFTER INSERT ON public.reactions_seance FOR EACH ROW EXECUTE FUNCTION public.notifs_apres_reaction();

CREATE FUNCTION public.notifs_apres_commentaire() RETURNS trigger LANGUAGE plpgsql SECURITY DEFINER SET search_path = '' SET lock_timeout = '200ms' AS $$
DECLARE v_proprio uuid; v_cible uuid;
BEGIN
  BEGIN
    IF NOT NEW.supprime THEN
      SELECT user_id INTO v_proprio FROM public.sessions WHERE id = NEW.session_id;
      PERFORM public.notifs_empiler(v_proprio, 'commentaire', NEW.auteur, NEW.id, NEW.id);
      IF NEW.repond_a IS NOT NULL THEN
        v_cible := NEW.repond_a;   -- repond_a = l'AUTEUR du commentaire visé (cf. commenter())
        -- Une réponse au propriétaire de la séance ne le prévient qu'une fois.
        IF v_cible IS DISTINCT FROM v_proprio THEN
          PERFORM public.notifs_empiler(v_cible, 'reponse', NEW.auteur, NEW.id, NEW.id);
        END IF;
      END IF;
    END IF;
  EXCEPTION WHEN OTHERS THEN
    BEGIN INSERT INTO public.notifs_erreurs(ou, message) VALUES ('commentaire', SQLERRM); EXCEPTION WHEN OTHERS THEN NULL; END;
  END;
  RETURN NEW;
END $$;
CREATE TRIGGER notifs_commentaire AFTER INSERT ON public.commentaires FOR EACH ROW EXECUTE FUNCTION public.notifs_apres_commentaire();

CREATE FUNCTION public.notifs_apres_abonnement() RETURNS trigger LANGUAGE plpgsql SECURITY DEFINER SET search_path = '' SET lock_timeout = '200ms' AS $$
BEGIN
  BEGIN
    IF NEW.statut = 'demande' THEN PERFORM public.notifs_empiler(NEW.suivi, 'suivi_demande', NEW.suiveur, NEW.suiveur, NEW.suiveur); END IF;
  EXCEPTION WHEN OTHERS THEN
    BEGIN INSERT INTO public.notifs_erreurs(ou, message) VALUES ('abonnement', SQLERRM); EXCEPTION WHEN OTHERS THEN NULL; END;
  END;
  RETURN NEW;
END $$;
CREATE TRIGGER notifs_abonnement AFTER INSERT ON public.abonnements FOR EACH ROW EXECUTE FUNCTION public.notifs_apres_abonnement();

CREATE FUNCTION public.notifs_apres_invitation_groupe() RETURNS trigger LANGUAGE plpgsql SECURITY DEFINER SET search_path = '' SET lock_timeout = '200ms' AS $$
BEGIN
  BEGIN
    PERFORM public.notifs_empiler(NEW.invite, 'seance_ensemble', NEW.invitant, NEW.invitant, NEW.groupe_id);
  EXCEPTION WHEN OTHERS THEN
    BEGIN INSERT INTO public.notifs_erreurs(ou, message) VALUES ('invitation', SQLERRM); EXCEPTION WHEN OTHERS THEN NULL; END;
  END;
  RETURN NEW;
END $$;
CREATE TRIGGER notifs_invitation_groupe AFTER INSERT ON public.groupe_invitations FOR EACH ROW EXECUTE FUNCTION public.notifs_apres_invitation_groupe();

CREATE FUNCTION public.notifs_apres_debut_de_seance() RETURNS trigger LANGUAGE plpgsql SECURITY DEFINER SET search_path = '' SET lock_timeout = '200ms' AS $$
BEGIN
  BEGIN
    IF NEW.source IS NOT DISTINCT FROM 'app' AND NEW.fin IS NULL AND NEW.debut >= now() - interval '10 minutes'
       AND COALESCE((SELECT montrer_debut FROM public.notifs_reglages WHERE user_id = NEW.user_id), false) THEN
      PERFORM public.notifs_empiler(d, 'guilde_debut', NEW.user_id, NEW.user_id, NEW.id) FROM (
        SELECT DISTINCT gm2.user_id AS d FROM public.guilde_membres gm1 JOIN public.guilde_membres gm2 ON gm2.guilde_id = gm1.guilde_id WHERE gm1.user_id = NEW.user_id) x;
    END IF;
  EXCEPTION WHEN OTHERS THEN
    BEGIN INSERT INTO public.notifs_erreurs(ou, message) VALUES ('debut_seance', SQLERRM); EXCEPTION WHEN OTHERS THEN NULL; END;
  END;
  RETURN NEW;
END $$;
CREATE TRIGGER notifs_debut_de_seance AFTER INSERT ON public.sessions FOR EACH ROW EXECUTE FUNCTION public.notifs_apres_debut_de_seance();

-- 6. Relecture À L'ENVOI : la chose existe encore, personne n'est bloqué (les fonctions du social), la séance reste visible.
CREATE FUNCTION public.notifs_encore_vrai(f public.notifs_file) RETURNS boolean LANGUAGE sql STABLE SECURITY DEFINER SET search_path = '' AS $$
  SELECT CASE WHEN f.acteur IS NULL OR public.social_bloque(f.destinataire, f.acteur) THEN false ELSE CASE f.type
    WHEN 'reaction' THEN EXISTS (SELECT 1 FROM public.reactions_seance r JOIN public.sessions s ON s.id = r.session_id
         WHERE r.session_id = f.ref AND r.user_id = f.acteur AND s.user_id = f.destinataire AND s.visibilite <> 'private')
    WHEN 'commentaire' THEN EXISTS (SELECT 1 FROM public.commentaires c JOIN public.sessions s ON s.id = c.session_id
         WHERE c.id = f.ref AND NOT c.supprime AND s.visibilite <> 'private')
    WHEN 'reponse' THEN EXISTS (SELECT 1 FROM public.commentaires c JOIN public.sessions s ON s.id = c.session_id
         WHERE c.id = f.ref AND NOT c.supprime AND s.visibilite <> 'private'
           -- UNE règle « ce lecteur voit cette séance » (v2_175) : blocage, compte privé et guilde y sont lus, jamais récrits ici.
           AND public.social_lecteur_voit_seance(f.destinataire, c.session_id))
    WHEN 'suivi_demande' THEN EXISTS (SELECT 1 FROM public.abonnements a WHERE a.suiveur = f.acteur AND a.suivi = f.destinataire AND a.statut = 'demande')
    WHEN 'seance_ensemble' THEN EXISTS (SELECT 1 FROM public.groupe_invitations g WHERE g.groupe_id = f.ref AND g.invite = f.destinataire AND g.invitant = f.acteur)
    WHEN 'guilde_debut' THEN EXISTS (SELECT 1 FROM public.sessions s WHERE s.id = f.ref AND s.fin IS NULL AND s.visibilite <> 'private')
         AND COALESCE((SELECT montrer_debut FROM public.notifs_reglages WHERE user_id = f.acteur), false)
         AND public.guilde_montre_seance_de(f.destinataire, f.acteur)   -- v2_175 : la guilde, et ce que l'acteur a choisi de lui montrer
    ELSE false END END;
$$;

-- 7. Gestes de l'app.
CREATE FUNCTION public.notifs_reglages_lire() RETURNS jsonb LANGUAGE sql STABLE SECURITY DEFINER SET search_path = '' AS $$
  SELECT jsonb_build_object(
    'types', (SELECT jsonb_agg(jsonb_build_object('type', t.type, 'libelle', t.libelle, 'actif', COALESCE((r.types ->> t.type)::boolean, t.defaut)) ORDER BY t.ordre)
              FROM public.notifs_types t LEFT JOIN public.notifs_reglages r ON r.user_id = (SELECT auth.uid())),
    'calmes_de', COALESCE((SELECT calmes_de FROM public.notifs_reglages WHERE user_id = (SELECT auth.uid())), '22:00'::time),
    'calmes_a',  COALESCE((SELECT calmes_a  FROM public.notifs_reglages WHERE user_id = (SELECT auth.uid())), '08:00'::time),
    'montrer_debut', COALESCE((SELECT montrer_debut FROM public.notifs_reglages WHERE user_id = (SELECT auth.uid())), false));
$$;

-- Écrit les réglages de la personne : { "types": {"reaction": false}, "calmes_de": "22:00", "calmes_a": "08:00", "montrer_debut": true }.
-- Les types fusionnent avec ce qui existe, un type inconnu est refusé, aucun défaut n'est écrit ici (ils vivent dans notifs_types).
CREATE FUNCTION public.notifs_reglages_poser(p_patch jsonb) RETURNS void LANGUAGE plpgsql SECURITY DEFINER SET search_path = '' AS $$
DECLARE v_moi uuid := (SELECT auth.uid()); v_types jsonb;
BEGIN
  IF v_moi IS NULL THEN RAISE EXCEPTION 'non connecté'; END IF;
  IF jsonb_typeof(p_patch) IS DISTINCT FROM 'object' THEN RAISE EXCEPTION 'réglages invalides'; END IF;
  v_types := COALESCE(p_patch -> 'types', '{}'::jsonb);
  IF jsonb_typeof(v_types) <> 'object' OR EXISTS (SELECT 1 FROM jsonb_object_keys(v_types) k WHERE k NOT IN (SELECT type FROM public.notifs_types)) THEN
    RAISE EXCEPTION 'type inconnu';
  END IF;
  INSERT INTO public.notifs_reglages (user_id, types, calmes_de, calmes_a, montrer_debut)
  VALUES (v_moi, v_types, COALESCE((p_patch ->> 'calmes_de')::time, '22:00'), COALESCE((p_patch ->> 'calmes_a')::time, '08:00'),
          COALESCE((p_patch ->> 'montrer_debut')::boolean, false))
  ON CONFLICT (user_id) DO UPDATE SET
    types = public.notifs_reglages.types || EXCLUDED.types,
    calmes_de = CASE WHEN p_patch ? 'calmes_de' THEN EXCLUDED.calmes_de ELSE public.notifs_reglages.calmes_de END,
    calmes_a = CASE WHEN p_patch ? 'calmes_a' THEN EXCLUDED.calmes_a ELSE public.notifs_reglages.calmes_a END,
    montrer_debut = CASE WHEN p_patch ? 'montrer_debut' THEN EXCLUDED.montrer_debut ELSE public.notifs_reglages.montrer_debut END,
    maj_le = now();
END $$;

-- Pose (ou REPREND) un appareil : le même téléphone peut passer d'un compte à l'autre.
CREATE FUNCTION public.push_abonnement_poser(p_endpoint text, p_p256dh text, p_auth text, p_fuseau text) RETURNS void
LANGUAGE plpgsql SECURITY DEFINER SET search_path = '' AS $$
BEGIN
  IF (SELECT auth.uid()) IS NULL THEN RAISE EXCEPTION 'non connecté'; END IF;
  INSERT INTO public.push_abonnements (user_id, endpoint, p256dh, auth, fuseau)
  VALUES ((SELECT auth.uid()), p_endpoint, p_p256dh, p_auth, COALESCE(p_fuseau, 'Europe/Paris'))
  ON CONFLICT (endpoint) DO UPDATE SET user_id = EXCLUDED.user_id, p256dh = EXCLUDED.p256dh, auth = EXCLUDED.auth, fuseau = EXCLUDED.fuseau, cree_le = now();
  -- Dix appareils au plus par compte : les plus anciens partent.
  DELETE FROM public.push_abonnements WHERE id IN (
    SELECT id FROM public.push_abonnements WHERE user_id = (SELECT auth.uid()) ORDER BY cree_le DESC OFFSET 10);
END $$;
-- À la déconnexion : l'appareil quitte CE compte seulement.
CREATE FUNCTION public.push_abonnement_quitter(p_endpoint text) RETURNS void
LANGUAGE sql SECURITY DEFINER SET search_path = '' AS $$
  DELETE FROM public.push_abonnements WHERE endpoint = p_endpoint AND user_id = (SELECT auth.uid());
$$;

-- 8. Le pont (anon + secret). Chaque personne est traitée à part : l'erreur de l'une ne bloque pas les autres.
CREATE FUNCTION public.push_a_envoyer(p_secret text) RETURNS jsonb LANGUAGE plpgsql SECURITY DEFINER SET search_path = '' AS $$
DECLARE
  sortie jsonb := '[]'::jsonb; g record; abos jsonb; v_fuseau text; v_loc time; v_de time; v_a time; texte text; v_actif boolean; v_n int; v_calme boolean; v_nom text; v_ids bigint[]; v_prets int := 0;
BEGIN
  IF p_secret IS NULL OR p_secret IS DISTINCT FROM (SELECT secret FROM public.push_config) THEN RETURN NULL; END IF;
  -- Un seul passage à la fois : un second appel simultané ne rend rien.
  IF NOT pg_catalog.pg_try_advisory_xact_lock(174174) THEN RETURN '[]'::jsonb; END IF;
  -- Purge : trop vieux pour être dit (30 min un début de séance, 24 h le reste), et les traces anciennes.
  UPDATE public.notifs_file SET traite_le = now(), issue = 'expire'
   WHERE traite_le IS NULL AND cree_le < now() - (CASE WHEN type = 'guilde_debut' THEN interval '30 minutes' ELSE interval '24 hours' END);
  DELETE FROM public.notifs_file WHERE traite_le < now() - interval '7 days';
  DELETE FROM public.notifs_erreurs WHERE le < now() - interval '30 days';

  FOR g IN SELECT f.destinataire, f.type FROM public.notifs_file f
            WHERE f.traite_le IS NULL AND f.cree_le < now() - interval '90 seconds' GROUP BY f.destinataire, f.type
  LOOP
    EXIT WHEN v_prets >= 40;   -- plafond par passage : le reste attend la minute suivante
    BEGIN
      v_actif := COALESCE((SELECT (r.types ->> g.type)::boolean FROM public.notifs_reglages r WHERE r.user_id = g.destinataire),
                          (SELECT defaut FROM public.notifs_types WHERE type = g.type));
      IF NOT v_actif THEN
        UPDATE public.notifs_file SET traite_le = now(), issue = 'regle' WHERE destinataire = g.destinataire AND type = g.type AND traite_le IS NULL;
        CONTINUE;
      END IF;
      -- Relecture : ce qui n'existe plus ou n'est plus permis est écarté sans un mot.
      UPDATE public.notifs_file f SET traite_le = now(), issue = 'annule'
       WHERE f.destinataire = g.destinataire AND f.type = g.type AND f.traite_le IS NULL AND NOT public.notifs_encore_vrai(f);
      SELECT count(DISTINCT cle)::int, array_agg(id ORDER BY id) INTO v_n, v_ids
        FROM public.notifs_file WHERE destinataire = g.destinataire AND type = g.type AND traite_le IS NULL;
      IF v_n = 0 THEN CONTINUE; END IF;
      -- Un envoi par type et par heure : le reste attend et partira regroupé.
      IF EXISTS (SELECT 1 FROM public.notifs_file WHERE destinataire = g.destinataire AND type = g.type AND issue = 'envoye' AND traite_le > now() - interval '1 hour') THEN CONTINUE; END IF;
      SELECT jsonb_agg(jsonb_build_object('endpoint', endpoint, 'p256dh', p256dh, 'auth', auth) ORDER BY cree_le DESC), (array_agg(fuseau ORDER BY cree_le DESC))[1]
        INTO abos, v_fuseau FROM public.push_abonnements WHERE user_id = g.destinataire;
      IF abos IS NULL THEN
        UPDATE public.notifs_file SET traite_le = now(), issue = 'sans_appareil' WHERE id = ANY (v_ids);
        CONTINUE;
      END IF;
      SELECT COALESCE(r.calmes_de, '22:00'), COALESCE(r.calmes_a, '08:00') INTO v_de, v_a
        FROM (SELECT 1) x LEFT JOIN public.notifs_reglages r ON r.user_id = g.destinataire;
      BEGIN v_loc := (now() AT TIME ZONE COALESCE(v_fuseau, 'Europe/Paris'))::time;
      EXCEPTION WHEN OTHERS THEN v_loc := (now() AT TIME ZONE 'Europe/Paris')::time; END;
      v_calme := (v_de > v_a AND (v_loc >= v_de OR v_loc < v_a)) OR (v_de < v_a AND v_loc >= v_de AND v_loc < v_a);
      IF v_calme THEN CONTINUE; END IF;
      SELECT p.username INTO v_nom FROM public.notifs_file f JOIN public.profiles p ON p.id = f.acteur
       WHERE f.id = ANY (v_ids) ORDER BY f.id DESC LIMIT 1;
      SELECT replace(replace(CASE WHEN v_n > 1 THEN modele_n ELSE modele END, '{n}', v_n::text), '{nom}', COALESCE(v_nom, 'Quelqu''un'))
        INTO texte FROM public.notifs_types WHERE type = g.type;
      UPDATE public.notifs_file SET traite_le = now(), issue = 'envoye' WHERE id = ANY (v_ids);
      v_prets := v_prets + 1;
      sortie := sortie || jsonb_build_object('titre', 'Trainbase', 'corps', texte, 'tag', g.type,
          'url', (SELECT ouvre FROM public.notifs_types WHERE type = g.type), 'abonnements', abos);
    EXCEPTION WHEN OTHERS THEN
      INSERT INTO public.notifs_erreurs(ou, message) VALUES ('envoi ' || g.type, SQLERRM);
      UPDATE public.notifs_file SET traite_le = now(), issue = 'erreur' WHERE destinataire = g.destinataire AND type = g.type AND traite_le IS NULL;
    END;
  END LOOP;
  RETURN sortie;
END $$;

CREATE FUNCTION public.push_abonnement_retirer(p_secret text, p_endpoint text) RETURNS void LANGUAGE plpgsql SECURITY DEFINER SET search_path = '' AS $$
BEGIN
  IF p_secret IS NULL OR p_secret IS DISTINCT FROM (SELECT secret FROM public.push_config) THEN RETURN; END IF;
  DELETE FROM public.push_abonnements WHERE endpoint = p_endpoint;
END $$;

-- 9. Droits : aucune table ne compte sur les droits par défaut.
REVOKE ALL ON public.notifs_types, public.notifs_reglages, public.push_abonnements, public.notifs_file, public.notifs_erreurs, public.push_config FROM PUBLIC, anon, authenticated;
GRANT SELECT ON public.notifs_types TO authenticated;
GRANT SELECT, INSERT, UPDATE ON public.notifs_reglages TO authenticated;
GRANT SELECT, DELETE ON public.push_abonnements TO authenticated;
-- Fonctions : RIEN pour PUBLIC, puis exactement ce qui sert.
REVOKE ALL ON FUNCTION public.notifs_reglages_valides(jsonb), public.push_hote_permis(text), public.push_fuseau_valide(),
  public.notifs_empiler(uuid, text, uuid, uuid, uuid), public.notifs_apres_reaction(), public.notifs_apres_commentaire(),
  public.notifs_apres_abonnement(), public.notifs_apres_invitation_groupe(), public.notifs_apres_debut_de_seance(),
  public.notifs_encore_vrai(public.notifs_file), public.notifs_reglages_lire(), public.push_abonnement_poser(text, text, text, text),
  public.push_abonnement_quitter(text), public.notifs_reglages_poser(jsonb), public.push_a_envoyer(text), public.push_abonnement_retirer(text, text) FROM PUBLIC, anon, authenticated;
-- Le CHECK de notifs_reglages s'évalue avec les droits de la personne qui écrit : ce validateur pur (aucune donnée lue) lui est donc ouvert.
GRANT EXECUTE ON FUNCTION public.notifs_reglages_valides(jsonb) TO authenticated;
GRANT EXECUTE ON FUNCTION public.notifs_reglages_lire(), public.notifs_reglages_poser(jsonb), public.push_abonnement_poser(text, text, text, text), public.push_abonnement_quitter(text) TO authenticated;
GRANT EXECUTE ON FUNCTION public.push_a_envoyer(text), public.push_abonnement_retirer(text, text) TO anon;
-- `push_hote_permis` n’est lue que par `push_abonnement_poser` (droits du propriétaire) : aucun droit à donner.

-- 10. Passage de chaque minute : POSÉ le 23/12/2026 vers 14 h 49 UTC (migration v2_174b_notifications_envoi_cron, par le coordinateur).
--     Copie exacte dans v2_174b_notifications_envoi_cron.sql, à côté. Ne pas relancer.
-- Secret, posé hors de ce fichier : INSERT INTO public.push_config(secret) VALUES ('<le secret partagé>');
-- Contrôles après : 6 tables, RLS active partout, 5 déclencheurs notifs_*, notifs_file vide.
