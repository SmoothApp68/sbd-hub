-- v2_187 : la discussion du groupe de séance. Chaque message rendu porte son identifiant ; on peut supprimer le sien et signaler
-- celui d'un autre ; qui rejoint le groupe ne lit que ce qui s'écrit après son arrivée ; l'effacement 24 h après la fin des séances
-- se fait à l'heure, même si personne n'ouvre l'app.
-- Aucune donnée existante modifiée ni supprimée (0 message en base le 23/12/2026). Ordre indifférent avec l'app : l'app d'avant ignore
-- les colonnes de plus, l'app d'après n'offre « Supprimer » et « Signaler » que si le message porte un identifiant.

DO $$
BEGIN
  IF EXISTS (SELECT 1 FROM information_schema.columns WHERE table_schema='public' AND table_name='signalements' AND column_name='message_id') THEN
    RAISE EXCEPTION 'v2_187 : déjà appliquée'; END IF;
  -- Deux fonctions sont recréées à partir de leur version du 23/12/2026 : si l'une a changé depuis, on s'arrête plutôt que de l'écraser.
  IF (SELECT md5(regexp_replace(prosrc, '\s+', ' ', 'g')) FROM pg_proc WHERE oid = 'public.groupe_messages_lire()'::regprocedure) <> '921eb1d5944740acb0621ae8c0997bba'
     OR (SELECT md5(regexp_replace(prosrc, '\s+', ' ', 'g')) FROM pg_proc WHERE oid = 'public.social_signaler(text,text,text)'::regprocedure) <> 'ec2ec4206807f9bd808e113a6194a761' THEN
    RAISE EXCEPTION 'v2_187 : une fonction a changé, relire la migration'; END IF;
END $$;

SET LOCAL lock_timeout = '3s';

-- 1. Lire : l'identifiant en plus, 100 messages au lieu de 30, et rien d'avant mon arrivée. Une fonction ne change pas ses colonnes sans
--    être recréée : le DROP ne touche aucune donnée.
DROP FUNCTION public.groupe_messages_lire();
CREATE FUNCTION public.groupe_messages_lire()
  RETURNS TABLE(id uuid, pseudo text, moi boolean, texte text, cree_le timestamptz)
  LANGUAGE sql SECURITY DEFINER SET search_path TO 'public' AS $function$
  SELECT groupe_entretien();
  SELECT x.id, x.pseudo, x.moi, x.texte, x.cree_le FROM (
    SELECT g.id, p.username AS pseudo, g.user_id = auth.uid() AS moi, g.texte, g.cree_le
    FROM groupe_membres m JOIN groupe_messages g ON g.groupe_id = m.groupe_id AND g.cree_le >= m.entre_le
      JOIN profiles p ON p.id = g.user_id
    WHERE m.user_id = auth.uid() AND NOT m.ferme AND p.deleted_at IS NULL AND NOT social_bloque(auth.uid(), g.user_id)
    ORDER BY g.cree_le DESC LIMIT 100) x
  ORDER BY x.cree_le $function$;
REVOKE ALL ON FUNCTION public.groupe_messages_lire() FROM PUBLIC, anon;
GRANT EXECUTE ON FUNCTION public.groupe_messages_lire() TO authenticated, service_role;

-- 2. Supprimer le mien, pour tout le monde. Déjà parti ou pas le mien : rien, sans erreur.
CREATE FUNCTION public.groupe_message_supprimer(p_id uuid) RETURNS void
  LANGUAGE sql SECURITY DEFINER SET search_path TO 'public' AS $function$
  DELETE FROM groupe_messages WHERE id = p_id AND user_id = auth.uid() $function$;
REVOKE ALL ON FUNCTION public.groupe_message_supprimer(uuid) FROM PUBLIC, anon;
GRANT EXECUTE ON FUNCTION public.groupe_message_supprimer(uuid) TO authenticated, service_role;

-- 3. Signaler un message : le texte est copié dans le signalement (le message, lui, s'efface), comme pour un commentaire.
ALTER TABLE public.signalements ADD COLUMN message_id uuid, ADD COLUMN message_texte text;
ALTER TABLE public.signalements ADD CONSTRAINT signalements_message_coherent CHECK (
  (message_id IS NULL AND message_texte IS NULL)
  OR (message_id IS NOT NULL AND message_texte IS NOT NULL AND length(message_texte) <= 500 AND commentaire_id IS NULL AND media_id IS NULL));
CREATE UNIQUE INDEX signalements_message_unique ON public.signalements (auteur, message_id) WHERE message_id IS NOT NULL;
-- L'unicité « un compte, un motif » ne doit pas compter les messages : sans cela, le second message signalé pour le même motif serait refusé.
DROP INDEX public.signalements_compte_unique;
CREATE UNIQUE INDEX signalements_compte_unique ON public.signalements (auteur, signale, motif)
  WHERE commentaire_id IS NULL AND media_id IS NULL AND message_id IS NULL;

CREATE OR REPLACE FUNCTION public.social_signaler(p_pseudo text, p_motif text, p_mot text DEFAULT NULL::text) RETURNS text
  LANGUAGE plpgsql SECURITY DEFINER SET search_path TO 'public' AS $function$
  DECLARE moi uuid := auth.uid(); cible uuid;
  BEGIN
    IF moi IS NULL THEN RAISE EXCEPTION 'signalement_session' USING ERRCODE = '28000'; END IF;
    SELECT id INTO cible FROM profiles WHERE username = btrim(p_pseudo) AND deleted_at IS NULL;
    IF cible IS NULL OR cible = moi THEN RAISE EXCEPTION 'signalement_cible' USING ERRCODE = 'P0002'; END IF;
    IF (SELECT count(*) FROM signalements WHERE auteur = moi AND cree_le > now() - interval '24 hours') >= 10 THEN
      RAISE EXCEPTION 'signalement_plafond' USING ERRCODE = 'P0001';
    END IF;
    INSERT INTO signalements (auteur, signale, motif, mot)
    VALUES (moi, cible, p_motif, NULLIF(left(btrim(coalesce(p_mot, '')), 300), ''))
    ON CONFLICT (auteur, signale, motif) WHERE commentaire_id IS NULL AND media_id IS NULL AND message_id IS NULL DO NOTHING;
    RETURN 'ok';
  END $function$;

CREATE FUNCTION public.social_signaler_message(p_message uuid, p_motif text, p_mot text DEFAULT NULL::text) RETURNS text
  LANGUAGE plpgsql SECURITY DEFINER SET search_path TO 'public' AS $function$
  DECLARE moi uuid := auth.uid(); m record;
  BEGIN
    IF moi IS NULL THEN RAISE EXCEPTION 'signalement_session' USING ERRCODE = '28000'; END IF;
    -- Seulement un message que je peux lire : mon groupe, depuis mon arrivée, un auteur que je n'ai pas bloqué et qui existe encore.
    SELECT g.id, g.user_id, g.texte INTO m
    FROM groupe_messages g JOIN groupe_membres x ON x.groupe_id = g.groupe_id AND x.user_id = moi AND NOT x.ferme AND g.cree_le >= x.entre_le
      JOIN profiles p ON p.id = g.user_id AND p.deleted_at IS NULL
    WHERE g.id = p_message AND g.user_id <> moi AND NOT social_bloque(moi, g.user_id);
    IF NOT FOUND THEN RAISE EXCEPTION 'signalement_cible' USING ERRCODE = 'P0002'; END IF;
    IF (SELECT count(*) FROM signalements WHERE auteur = moi AND cree_le > now() - interval '24 hours') >= 10 THEN
      RAISE EXCEPTION 'signalement_plafond' USING ERRCODE = 'P0001';
    END IF;
    INSERT INTO signalements (auteur, signale, motif, mot, message_id, message_texte)
    VALUES (moi, m.user_id, p_motif, NULLIF(left(btrim(coalesce(p_mot, '')), 300), ''), m.id, m.texte)
    ON CONFLICT (auteur, message_id) WHERE message_id IS NOT NULL DO NOTHING;
    RETURN 'ok';
  END $function$;
REVOKE ALL ON FUNCTION public.social_signaler_message(uuid,text,text) FROM PUBLIC, anon;
GRANT EXECUTE ON FUNCTION public.social_signaler_message(uuid,text,text) TO authenticated, service_role;

-- 4. L'effacement ne dépend plus de quelqu'un qui ouvre l'app : l'entretien du groupe (inchangé) passe toutes les heures.
SELECT cron.schedule('groupe-entretien', '41 * * * *', $cron$ SELECT public.groupe_entretien() $cron$);

-- 5. Un signalement, et la copie du texte qu'il porte, est gardé un an au plus (aucune durée n'existait). Rien à effacer aujourd'hui.
SELECT cron.schedule('signalements-menage', '23 3 * * *', $cron$ DELETE FROM public.signalements WHERE cree_le < now() - interval '1 year' $cron$);

DO $$
DECLARE f text;
BEGIN
  FOREACH f IN ARRAY ARRAY['public.groupe_messages_lire()','public.groupe_message_supprimer(uuid)','public.social_signaler_message(uuid,text,text)'] LOOP
    IF has_function_privilege('anon', f, 'EXECUTE') OR NOT has_function_privilege('authenticated', f, 'EXECUTE') THEN
      RAISE EXCEPTION 'v2_187 : droits inattendus sur %', f; END IF;
  END LOOP;
  IF (SELECT count(*) FROM cron.job WHERE jobname IN ('groupe-entretien','signalements-menage')) <> 2 THEN RAISE EXCEPTION 'v2_187 : un entretien programmé manque'; END IF;
END $$;

-- Retour arrière : SELECT cron.unschedule('groupe-entretien'), cron.unschedule('signalements-menage') ; DROP de groupe_message_supprimer et social_signaler_message ; recréer
-- groupe_messages_lire depuis v2_087, puis l'index signalements_compte_unique et social_signaler depuis v2_177. Les deux colonnes de
-- signalements peuvent rester (vides, elles ne gênent rien).
