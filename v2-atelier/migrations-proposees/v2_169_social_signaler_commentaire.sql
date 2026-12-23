-- v2_169 : signaler UN COMMENTAIRE (et pas seulement un compte)
-- Pourquoi : pour modérer il faut savoir quel commentaire est visé, et deux commentaires
-- du même compte ne doivent pas se fondre en un seul signalement.
-- Aucune donnée existante touchée : signalements est vide au moment de l'écriture (0 ligne),
-- et le signalement d'un COMPTE garde sa règle (une fois par personne, compte et motif).
-- Vie des données : signalements.auteur et .signale sont ON DELETE CASCADE vers auth.users.
-- Donc la copie du texte disparaît avec le compte signalé (effacement) ou avec le signaleur ;
-- `commentaire_id` n'a volontairement PAS de clé étrangère : le commentaire peut être effacé
-- (texte vidé, ligne supprimée avec sa séance) sans perdre la preuve du signalement.

BEGIN;

-- Pré-contrôle : rien à perdre
DO $$ BEGIN
  IF (SELECT count(*) FROM signalements) > 0 THEN
    RAISE NOTICE 'signalements non vide : % lignes (gardées telles quelles, commentaire_id NULL)', (SELECT count(*) FROM signalements);
  END IF;
END $$;

ALTER TABLE signalements
  ADD COLUMN IF NOT EXISTS commentaire_id    uuid,
  ADD COLUMN IF NOT EXISTS commentaire_texte text;

ALTER TABLE signalements
  DROP CONSTRAINT IF EXISTS signalements_commentaire_coherent,
  ADD  CONSTRAINT signalements_commentaire_coherent
    CHECK ((commentaire_id IS NULL AND commentaire_texte IS NULL)
        OR (commentaire_id IS NOT NULL AND commentaire_texte IS NOT NULL AND length(commentaire_texte) <= 500));

-- L'ancienne unicité (auteur, signale, motif) devient celle des signalements de COMPTE seulement ;
-- un signalement de commentaire est unique par personne et par commentaire.
ALTER TABLE signalements DROP CONSTRAINT IF EXISTS signalements_auteur_signale_motif_key;
CREATE UNIQUE INDEX IF NOT EXISTS signalements_compte_unique
  ON signalements (auteur, signale, motif) WHERE commentaire_id IS NULL;
CREATE UNIQUE INDEX IF NOT EXISTS signalements_commentaire_unique
  ON signalements (auteur, commentaire_id) WHERE commentaire_id IS NOT NULL;

-- social_signaler (compte) : même corps, seule la cible du ON CONFLICT suit l'index partiel.
CREATE OR REPLACE FUNCTION public.social_signaler(p_pseudo text, p_motif text, p_mot text DEFAULT NULL)
RETURNS text LANGUAGE plpgsql SECURITY DEFINER SET search_path TO 'public' AS $f$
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
    ON CONFLICT (auteur, signale, motif) WHERE commentaire_id IS NULL DO NOTHING;
    RETURN 'ok';
  END $f$;

-- Signaler un commentaire : le serveur retrouve l'auteur et COPIE le texte lui-même
-- (le client n'envoie que l'identifiant, le motif et le mot).
CREATE OR REPLACE FUNCTION public.social_signaler_commentaire(p_commentaire uuid, p_motif text, p_mot text DEFAULT NULL)
RETURNS text LANGUAGE plpgsql SECURITY DEFINER SET search_path TO 'public' AS $f$
  DECLARE moi uuid := auth.uid(); c commentaires%ROWTYPE;
  BEGIN
    IF moi IS NULL THEN RAISE EXCEPTION 'signalement_session' USING ERRCODE = '28000'; END IF;
    SELECT * INTO c FROM commentaires WHERE id = p_commentaire;
    -- introuvable, déjà supprimé, ou séance que je ne peux pas voir : même réponse, rien ne fuit
    IF c.id IS NULL OR c.supprime OR c.auteur = moi OR NOT social_peut_voir_seance(c.session_id)
       OR NOT EXISTS (SELECT 1 FROM profiles WHERE id = c.auteur AND deleted_at IS NULL) THEN
      RAISE EXCEPTION 'signalement_cible' USING ERRCODE = 'P0002';
    END IF;
    IF (SELECT count(*) FROM signalements WHERE auteur = moi AND cree_le > now() - interval '24 hours') >= 10 THEN
      RAISE EXCEPTION 'signalement_plafond' USING ERRCODE = 'P0001';
    END IF;
    INSERT INTO signalements (auteur, signale, motif, mot, commentaire_id, commentaire_texte)
    VALUES (moi, c.auteur, p_motif, NULLIF(left(btrim(coalesce(p_mot, '')), 300), ''), c.id, left(c.texte, 500))
    ON CONFLICT (auteur, commentaire_id) WHERE commentaire_id IS NOT NULL DO NOTHING;
    RETURN 'ok';
  END $f$;

REVOKE ALL ON FUNCTION public.social_signaler_commentaire(uuid, text, text) FROM PUBLIC, anon;
GRANT EXECUTE ON FUNCTION public.social_signaler_commentaire(uuid, text, text) TO authenticated;

-- Post-contrôles
DO $$ BEGIN
  IF NOT EXISTS (SELECT 1 FROM pg_indexes WHERE indexname = 'signalements_compte_unique')
     OR NOT EXISTS (SELECT 1 FROM pg_indexes WHERE indexname = 'signalements_commentaire_unique')
     OR NOT EXISTS (SELECT 1 FROM pg_proc WHERE proname = 'social_signaler_commentaire') THEN
    RAISE EXCEPTION 'v2_169 incomplète';
  END IF;
END $$;

COMMIT;
