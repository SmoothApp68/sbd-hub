-- v2_177 : la vidéo de séance (une par séance, 30 s et 6 Mo au plus, 20 par personne) et le signalement d'une photo ou d'une vidéo.
-- Même table et même règle de lecture que les photos (`social_peut_voir_seance`) : rien n'est recopié.
-- L'app d'avant ne voit pas les vidéos : le fil les donne dans une colonne à part.
-- Aucune donnée modifiée ni supprimée. À appliquer AVANT le code qui l'utilise : l'app d'avant continue de marcher.

BEGIN;
SET LOCAL lock_timeout = '3s';

DO $$
BEGIN
  IF to_regprocedure('public.social_lecteur_voit_seance(uuid,uuid)') IS NULL THEN RAISE EXCEPTION 'v2_177 : appliquer v2_175 d''abord'; END IF;
  IF EXISTS (SELECT 1 FROM information_schema.columns WHERE table_schema='public' AND table_name='seance_photos' AND column_name='genre') THEN
    RAISE EXCEPTION 'v2_177 : déjà appliquée'; END IF;
  IF NOT EXISTS (SELECT 1 FROM storage.buckets WHERE id = 'seances' AND NOT public AND file_size_limit = 1048576 AND allowed_mime_types = ARRAY['image/webp','image/jpeg']) THEN
    RAISE EXCEPTION 'v2_177 : le stockage des photos n''est plus celui que cette migration connaît'; END IF;
  -- Le fil est recréé plus bas à partir de sa version en base le 23/12/2026 : s'il a changé depuis, on s'arrête plutôt que de l'écraser.
  IF (SELECT md5(regexp_replace(prosrc, '\s+', ' ', 'g')) FROM pg_proc WHERE oid = 'public.social_fil_complet()'::regprocedure) <> '06712c6725f9309b1e914ea6c16b065b' THEN
    RAISE EXCEPTION 'v2_177 : social_fil_complet a changé, relire la migration'; END IF;
END $$;

-- 1. Le média porte son genre. Les photos gardent les places 0 à 3 ; la vidéo a la place 4, donc une seule par séance (UNIQUE existant).
ALTER TABLE public.seance_photos ADD COLUMN genre text NOT NULL DEFAULT 'photo' CHECK (genre IN ('photo','video'));
ALTER TABLE public.seance_photos ADD COLUMN duree_s numeric(4,1);
ALTER TABLE public.seance_photos DROP CONSTRAINT seance_photos_ordre_check;
ALTER TABLE public.seance_photos ADD CONSTRAINT seance_photos_place CHECK (
  (genre = 'photo' AND ordre BETWEEN 0 AND 3 AND duree_s IS NULL)
  OR (genre = 'video' AND ordre = 4 AND duree_s IS NOT NULL AND duree_s > 0 AND duree_s <= 30.5 AND NOT selfie));

-- 2. Le même stockage privé que les photos, élargi : 6 Mo au plus par fichier, MP4 accepté. Un seul espace : retirer une séance ou un
--    compte retire déjà tous ses fichiers, même depuis une app pas encore à jour. Les règles d'accès ne changent pas.
UPDATE storage.buckets SET file_size_limit = 6291456, allowed_mime_types = ARRAY['image/webp','image/jpeg','video/mp4'] WHERE id = 'seances';

-- Une ligne dit la vérité sur son fichier : il existe (l'app l'envoie toujours avant la ligne), il est du bon type, une photo garde sa
-- limite de 1 Mo. Puis 20 vidéos par personne : le verrou par personne empêche deux envois simultanés de passer ensemble.
CREATE FUNCTION public.media_controle() RETURNS trigger
  LANGUAGE plpgsql SECURITY DEFINER SET search_path TO 'public' AS $function$
  DECLARE f jsonb;
  BEGIN
    SELECT o.metadata INTO f FROM storage.objects o WHERE o.bucket_id = 'seances' AND o.name = NEW.chemin;
    IF f IS NULL THEN RAISE EXCEPTION 'media_sans_fichier' USING ERRCODE = 'P0001'; END IF;
    IF (NEW.genre = 'video') <> (coalesce(f->>'mimetype', '') = 'video/mp4')
       OR (NEW.genre = 'photo' AND coalesce((f->>'size')::bigint, 0) > 1048576) THEN
      RAISE EXCEPTION 'media_fichier_refuse' USING ERRCODE = 'P0001';
    END IF;
    IF NEW.genre = 'video' THEN
      PERFORM pg_advisory_xact_lock(hashtextextended('media_video:' || NEW.user_id::text, 0));
      IF (SELECT count(*) FROM seance_photos WHERE user_id = NEW.user_id AND genre = 'video') >= 20 THEN
        RAISE EXCEPTION 'video_plafond' USING ERRCODE = 'P0001';
      END IF;
    END IF;
    RETURN NEW;
  END $function$;
REVOKE ALL ON FUNCTION public.media_controle() FROM PUBLIC, anon, authenticated;
CREATE TRIGGER seance_photos_controle BEFORE INSERT ON public.seance_photos FOR EACH ROW EXECUTE FUNCTION public.media_controle();

-- 3. Signaler une photo ou une vidéo. Le chemin est copié par le serveur. Si l'auteur retire le média ensuite, il ne reste que la trace du
--    signalement (qui, quand, motif) : le fichier est parti, donc plus personne ne le voit.
ALTER TABLE public.signalements ADD COLUMN media_id uuid;
ALTER TABLE public.signalements ADD COLUMN media_chemin text;
ALTER TABLE public.signalements ADD CONSTRAINT signalements_media_coherent CHECK (
  (media_id IS NULL AND media_chemin IS NULL)
  OR (media_id IS NOT NULL AND media_chemin IS NOT NULL AND length(media_chemin) <= 300 AND commentaire_id IS NULL));
DROP INDEX public.signalements_compte_unique;
CREATE UNIQUE INDEX signalements_compte_unique ON public.signalements (auteur, signale, motif) WHERE commentaire_id IS NULL AND media_id IS NULL;
CREATE UNIQUE INDEX signalements_media_unique ON public.signalements (auteur, media_id) WHERE media_id IS NOT NULL;

-- Le signalement d'un compte : la même fonction, dont l'unicité suit l'index ci-dessus.
CREATE OR REPLACE FUNCTION public.social_signaler(p_pseudo text, p_motif text, p_mot text DEFAULT NULL::text)
 RETURNS text LANGUAGE plpgsql SECURITY DEFINER SET search_path TO 'public' AS $function$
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
    ON CONFLICT (auteur, signale, motif) WHERE commentaire_id IS NULL AND media_id IS NULL DO NOTHING;
    RETURN 'ok';
  END $function$;

CREATE FUNCTION public.social_signaler_media(p_media uuid, p_motif text, p_mot text DEFAULT NULL::text)
 RETURNS text LANGUAGE plpgsql SECURITY DEFINER SET search_path TO 'public' AS $function$
  DECLARE moi uuid := auth.uid(); m seance_photos%ROWTYPE;
  BEGIN
    IF moi IS NULL THEN RAISE EXCEPTION 'signalement_session' USING ERRCODE = '28000'; END IF;
    SELECT * INTO m FROM seance_photos WHERE id = p_media;
    IF m.id IS NULL OR m.user_id = moi OR NOT social_peut_voir_seance(m.session_id)
       OR NOT EXISTS (SELECT 1 FROM profiles WHERE id = m.user_id AND deleted_at IS NULL) THEN
      RAISE EXCEPTION 'signalement_cible' USING ERRCODE = 'P0002';
    END IF;
    IF (SELECT count(*) FROM signalements WHERE auteur = moi AND cree_le > now() - interval '24 hours') >= 10 THEN
      RAISE EXCEPTION 'signalement_plafond' USING ERRCODE = 'P0001';
    END IF;
    INSERT INTO signalements (auteur, signale, motif, mot, media_id, media_chemin)
    VALUES (moi, m.user_id, p_motif, NULLIF(left(btrim(coalesce(p_mot, '')), 300), ''), m.id, m.chemin)
    ON CONFLICT (auteur, media_id) WHERE media_id IS NOT NULL DO NOTHING;
    RETURN 'ok';
  END $function$;
REVOKE ALL ON FUNCTION public.social_signaler_media(uuid, text, text) FROM PUBLIC, anon;
GRANT EXECUTE ON FUNCTION public.social_signaler_media(uuid, text, text) TO authenticated, service_role;

-- 4. Le fil : les photos avec leur identifiant, la vidéo à part (une colonne de plus, d'où la fonction recréée). Un média que J'AI signalé ne m'est plus montré ; les autres le voient jusqu'à la décision.
DROP FUNCTION public.social_fil_complet();
CREATE FUNCTION public.social_fil_complet()
 RETURNS TABLE(session_id uuid, user_id uuid, pseudo text, titre text, legende text, debut timestamp with time zone, fin timestamp with time zone, tonnage_kg numeric, j_ai_reagi boolean, reactions jsonb, photos jsonb, nb_commentaires integer, mienne boolean, video jsonb)
 LANGUAGE sql STABLE SECURITY DEFINER SET search_path TO 'public' AS $function$
  SELECT s.id, s.user_id, p.username, s.titre, s.legende, s.debut, s.fin, public.tonnage_seance(s.id),
    EXISTS (SELECT 1 FROM reactions_seance r WHERE r.session_id = s.id AND r.user_id = auth.uid()),
    coalesce((SELECT jsonb_agg(q.username ORDER BY q.cree_le) FROM (
       SELECT pr.username, r.cree_le FROM reactions_seance r JOIN profiles pr ON pr.id = r.user_id
       WHERE r.session_id = s.id AND (r.user_id = auth.uid() OR r.user_id = s.user_id OR social_suit(auth.uid(), r.user_id))
       LIMIT 20) q), '[]'::jsonb),
    coalesce((SELECT jsonb_agg(jsonb_build_object('id', ph.id, 'chemin', ph.chemin, 'selfie', ph.selfie) ORDER BY ph.ordre)
       FROM seance_photos ph WHERE ph.session_id = s.id AND ph.genre = 'photo'
         AND NOT EXISTS (SELECT 1 FROM signalements g WHERE g.auteur = auth.uid() AND g.media_id = ph.id)), '[]'::jsonb),
    (SELECT count(*)::int FROM commentaires c WHERE c.session_id = s.id AND NOT c.supprime
       AND NOT social_bloque(auth.uid(), c.auteur)),
    (s.user_id = auth.uid()),
    (SELECT jsonb_build_object('id', v.id, 'chemin', v.chemin, 'duree_s', v.duree_s)
       FROM seance_photos v WHERE v.session_id = s.id AND v.genre = 'video'
         AND NOT EXISTS (SELECT 1 FROM signalements g WHERE g.auteur = auth.uid() AND g.media_id = v.id))
  FROM sessions s JOIN profiles p ON p.id = s.user_id
  WHERE s.statut = 'terminee' AND s.debut >= now() - interval '30 days'
    AND (s.user_id = auth.uid() OR (s.visibilite <> 'private' AND social_suit(auth.uid(), s.user_id)))
  ORDER BY s.debut DESC LIMIT 200 $function$;
REVOKE ALL ON FUNCTION public.social_fil_complet() FROM PUBLIC, anon;
GRANT EXECUTE ON FUNCTION public.social_fil_complet() TO authenticated, service_role;

DO $$
DECLARE n int;
BEGIN
  SELECT count(*) INTO n FROM pg_policies WHERE schemaname='storage' AND tablename='objects' AND policyname LIKE 'seances\_%';
  IF n <> 3 THEN RAISE EXCEPTION 'v2_177 après : % règles de stockage au lieu de 3', n; END IF;
  IF NOT EXISTS (SELECT 1 FROM storage.buckets WHERE id='seances' AND NOT public AND file_size_limit = 6291456 AND 'video/mp4' = ANY(allowed_mime_types)) THEN
    RAISE EXCEPTION 'v2_177 après : le stockage n''a pas pris les vidéos'; END IF;
  IF has_function_privilege('anon','public.social_signaler_media(uuid,text,text)','EXECUTE') OR has_function_privilege('anon','public.social_fil_complet()','EXECUTE') THEN
    RAISE EXCEPTION 'v2_177 après : un visiteur peut appeler une fonction'; END IF;
END $$;
COMMIT;
