-- v2_179 — Compte, blocage, invitation : sept trous fermés à la racine (relecture complète du 23/12, SEC-1, 2, 3, 4, 5, 8, 9, 10, 11 et « parent »).
-- Aucune ligne existante n'est modifiée ni supprimée. Tout ou rien. Indépendante de v2_177 (les deux ordres conviennent).
BEGIN;
SET LOCAL lock_timeout = '3s';

DO $$ BEGIN
  IF EXISTS (SELECT 1 FROM profiles WHERE deleted_at IS NOT NULL) THEN RAISE EXCEPTION 'pré-contrôle : un compte porte deleted_at'; END IF;
  IF EXISTS (SELECT 1 FROM profiles WHERE username !~ '^[a-z][a-z0-9_]{2,19}$') THEN RAISE EXCEPTION 'pré-contrôle : un pseudo hors de la règle'; END IF;
  IF EXISTS (SELECT 1 FROM exercises e JOIN exercises p ON p.slug = e.parent
             WHERE p.proprietaire IS NOT NULL AND p.proprietaire IS DISTINCT FROM e.proprietaire) THEN RAISE EXCEPTION 'pré-contrôle : un parent chez un autre'; END IF;
END $$;

-- 1. SEC-1. `deleted_at` rejoint les colonnes que personne n'écrit pour soi : posé sur son propre compte, il rendait invisible chez les
--    autres (et libérait le pseudo) en gardant tous les accès. Rien ne l'écrit (ni l'app, ni une fonction) : la suppression efface la ligne.
CREATE OR REPLACE FUNCTION public.protect_privileged_profile_columns() RETURNS trigger
LANGUAGE plpgsql SECURITY DEFINER SET search_path TO '' AS $f$
DECLARE caller_is_admin boolean;
BEGIN
  SELECT p.is_admin INTO caller_is_admin FROM public.profiles p WHERE p.id = auth.uid();
  IF caller_is_admin IS DISTINCT FROM true THEN
    IF TG_OP = 'INSERT' THEN
      NEW.is_admin := false; NEW.tier := 'member'; NEW.tier_awarded_at := NULL; NEW.deleted_at := NULL;
    ELSE
      NEW.is_admin := OLD.is_admin; NEW.tier := OLD.tier; NEW.tier_awarded_at := OLD.tier_awarded_at; NEW.deleted_at := OLD.deleted_at;
    END IF;
  END IF;
  RETURN NEW;
END $f$;

-- 2. SEC-2. Le pseudo : la règle de l'app (`normaliserPseudo`, `pseudoPosable`), tenue aussi par la base. Plus de sosie invisible.
ALTER TABLE public.profiles ADD CONSTRAINT profiles_username_forme CHECK (username IS NULL OR username ~ '^[a-z][a-z0-9_]{2,19}$');

-- 3. SEC-3. Un blocage retire aussi les commentaires de chacun sous les séances de l'autre (comme les réactions, déjà). Même geste que
--    `commentaire_supprimer`. Un signalement garde sa propre copie du texte (v2_169).
CREATE OR REPLACE FUNCTION public.blocages_apres_ajout() RETURNS trigger
LANGUAGE plpgsql SECURITY DEFINER SET search_path TO 'public' AS $f$
BEGIN
  DELETE FROM abonnements WHERE (suiveur=NEW.bloqueur AND suivi=NEW.bloque) OR (suiveur=NEW.bloque AND suivi=NEW.bloqueur);
  DELETE FROM reactions_seance r USING sessions s WHERE r.session_id=s.id
    AND ((r.user_id=NEW.bloque AND s.user_id=NEW.bloqueur) OR (r.user_id=NEW.bloqueur AND s.user_id=NEW.bloque));
  UPDATE commentaires c SET texte = '', supprime = true FROM sessions s WHERE c.session_id=s.id AND NOT c.supprime
    AND ((c.auteur=NEW.bloque AND s.user_id=NEW.bloqueur) OR (c.auteur=NEW.bloqueur AND s.user_id=NEW.bloque));
  RETURN NEW;
END $f$;

-- 4. SEC-4. Le suivi en retour d'une invitation « mutuel » ne sert qu'UNE fois. Une seule fonction le rend et le marque.
ALTER TABLE public.invitations ADD COLUMN retour_fait_le timestamptz;
CREATE FUNCTION public.invitation_rendre_le_suivi(p_auteur uuid, p_invite uuid) RETURNS void
LANGUAGE plpgsql SECURITY DEFINER SET search_path TO 'public' AS $f$
BEGIN
  UPDATE invitations SET retour_fait_le = now()
    WHERE auteur = p_auteur AND utilise_par = p_invite AND choix = 'mutuel' AND retour_fait_le IS NULL;
  IF FOUND THEN PERFORM public.suivre_en_retour(p_auteur, p_invite); END IF;
END $f$;
REVOKE ALL ON FUNCTION public.invitation_rendre_le_suivi(uuid, uuid) FROM PUBLIC, anon, authenticated;
CREATE OR REPLACE FUNCTION public.abonnements_apres_accord() RETURNS trigger
LANGUAGE plpgsql SECURITY DEFINER SET search_path TO 'public' AS $f$
BEGIN
  PERFORM public.invitation_rendre_le_suivi(NEW.suivi, NEW.suiveur);
  RETURN NULL;
END $f$;
-- Les deux lecteurs du choix « mutuel », changés d'une expression chacun ; refus si leur texte n'est plus celui qui a été relu.
DO $$ DECLARE d text; a text; n text; BEGIN
  d := pg_get_functiondef('public.invitation_utiliser(text,text)'::regprocedure);
  a := 'IF st = ''accepte'' AND p_choix = ''mutuel'' THEN PERFORM public.suivre_en_retour(inv.auteur, moi); END IF;';
  n := 'IF st = ''accepte'' THEN PERFORM public.invitation_rendre_le_suivi(inv.auteur, moi); END IF;';
  IF length(d) - length(replace(d, a, '')) <> length(a) THEN RAISE EXCEPTION 'invitation_utiliser a changé'; END IF;
  EXECUTE replace(d, a, n);
  d := pg_get_functiondef('public.social_activite()'::regprocedure);
  a := 'WHEN i.choix = ''mutuel'' THEN';
  n := 'WHEN i.choix = ''mutuel'' AND i.retour_fait_le IS NULL THEN';
  IF length(d) - length(replace(d, a, '')) <> length(a) THEN RAISE EXCEPTION 'social_activite a changé'; END IF;
  EXECUTE replace(d, a, n);
  -- 5. SEC-8. Un commentaire supprimé ne prend plus une des 200 places ; les plafonds d'une même personne se comptent un envoi à la fois.
  d := pg_get_functiondef('public.commenter(uuid,text,uuid)'::regprocedure);
  a := 'WHERE session_id = p_session) >= 200';
  n := 'WHERE session_id = p_session AND NOT supprime) >= 200';
  IF length(d) - length(replace(d, a, '')) <> length(a) THEN RAISE EXCEPTION 'commenter a changé'; END IF;
  d := replace(d, a, n);
  a := '  IF (SELECT count(*) FROM commentaires WHERE auteur = moi AND cree_le > now() - interval ''1 minute'')';
  IF length(d) - length(replace(d, a, '')) <> length(a) THEN RAISE EXCEPTION 'commenter a changé (2)'; END IF;
  EXECUTE replace(d, a, '  PERFORM pg_advisory_xact_lock(hashtextextended(''commenter:'' || moi::text, 0));' || chr(10) || a);
  -- 6. SEC-11. La recherche compte les lettres APRÈS avoir retiré les « % ».
  d := pg_get_functiondef('public.social_rechercher(text)'::regprocedure);
  a := 'IF length(btrim(p_debut)) < 2 THEN RETURN; END IF;';
  n := 'IF length(btrim(replace(p_debut, ''%'', ''''))) < 2 THEN RETURN; END IF;';
  IF length(d) - length(replace(d, a, '')) <> length(a) THEN RAISE EXCEPTION 'social_rechercher a changé'; END IF;
  EXECUTE replace(d, a, n);
END $$;

-- 7. SEC-9. Les invitations d'un membre partent avec lui (sinon son invité entre, puis le fait revenir).
CREATE OR REPLACE FUNCTION public.guilde_membres_apres_depart() RETURNS trigger
LANGUAGE plpgsql SECURITY DEFINER SET search_path TO 'public' AS $f$
DECLARE suivant uuid; a uuid;
BEGIN
  IF NOT EXISTS (SELECT 1 FROM guildes WHERE id = OLD.guilde_id) THEN RETURN OLD; END IF;
  DELETE FROM guilde_invitations WHERE guilde_id = OLD.guilde_id AND invitant = OLD.user_id;
  SELECT user_id INTO suivant FROM guilde_membres WHERE guilde_id = OLD.guilde_id ORDER BY entre_le, user_id LIMIT 1;
  SELECT admin INTO a FROM guildes WHERE id = OLD.guilde_id;
  IF suivant IS NULL THEN
    DELETE FROM guildes WHERE id = OLD.guilde_id;
  ELSIF a IS NULL OR a = OLD.user_id THEN
    UPDATE guildes SET admin = suivant WHERE id = OLD.guilde_id;
  END IF;
  RETURN OLD;
END $f$;

-- 8. SEC-5 et « parent » : supprimer son compte n'est plus bloqué. Le score publié suit son exercice ; un exercice personnel ne
--    s'accroche plus à celui d'un autre (un parent ABSENT reste l'affaire de la clé étrangère, leçon de v2_178).
ALTER TABLE public.scores_force DROP CONSTRAINT scores_force_exercise_slug_fkey,
  ADD CONSTRAINT scores_force_exercise_slug_fkey FOREIGN KEY (exercise_slug) REFERENCES public.exercises(slug) ON DELETE CASCADE;
CREATE FUNCTION public.exercice_pas_a_un_autre(p_slug text) RETURNS boolean
LANGUAGE sql STABLE SECURITY DEFINER SET search_path TO 'public' AS $f$
  SELECT NOT EXISTS (SELECT 1 FROM exercises WHERE slug = p_slug AND proprietaire IS NOT NULL AND proprietaire IS DISTINCT FROM auth.uid()) $f$;
REVOKE ALL ON FUNCTION public.exercice_pas_a_un_autre(text) FROM PUBLIC, anon;
GRANT EXECUTE ON FUNCTION public.exercice_pas_a_un_autre(text) TO authenticated;
ALTER POLICY exercises_creation ON public.exercises WITH CHECK (proprietaire = (SELECT auth.uid()) AND exercice_pas_a_un_autre(parent));
ALTER POLICY exercises_modif ON public.exercises WITH CHECK (proprietaire = (SELECT auth.uid()) AND exercice_pas_a_un_autre(parent));

-- 9. SEC-10. Vider une table, y poser un déclencheur ou une clé : jamais le droit d'un compte de l'app. L'app n'en use pas.
REVOKE TRUNCATE, TRIGGER, REFERENCES ON ALL TABLES IN SCHEMA public FROM anon, authenticated;
ALTER DEFAULT PRIVILEGES FOR ROLE postgres IN SCHEMA public REVOKE TRUNCATE, TRIGGER, REFERENCES ON TABLES FROM anon, authenticated;

DO $$ BEGIN
  IF EXISTS (SELECT 1 FROM information_schema.role_table_grants WHERE table_schema = 'public' AND grantee IN ('anon','authenticated')
             AND privilege_type IN ('TRUNCATE','TRIGGER','REFERENCES')) THEN RAISE EXCEPTION 'post-contrôle : un droit reste'; END IF;
  IF has_function_privilege('authenticated', 'public.invitation_rendre_le_suivi(uuid,uuid)', 'EXECUTE') THEN RAISE EXCEPTION 'post-contrôle : fonction ouverte'; END IF;
END $$;
COMMIT;
