-- v2_162 — SOCIAL : légende, photos, commentaires, fil complet (19-20/12/2026, fil « Améliorer le social »).
-- Additive seulement : aucune donnée n'est modifiée ni supprimée. Maquette validée par Aurélien (artefact LdFhagsajU2r5meBEsTNf2).
-- Règles : commentaires et photos ne se lisent que par qui peut voir la séance (social_peut_voir_seance) ; un blocage cache
-- tout dans les deux sens ; on n'écrit un commentaire que par commenter() ; aucun lien cliquable ; 280 caractères.

DO $$ BEGIN
  IF to_regclass('public.commentaires') IS NOT NULL OR to_regclass('public.seance_photos') IS NOT NULL THEN
    RAISE EXCEPTION 'v2_162 déjà appliquée';
  END IF;
END $$;

-- 1. La légende : le texte VISIBLE de la séance, à part de la note (privée pour toujours).
ALTER TABLE public.sessions ADD COLUMN legende text
  CHECK (legende IS NULL OR char_length(legende) BETWEEN 1 AND 280);

-- 2. Qui peut voir une séance dans le social : son auteur, qui la suit (compte accepté, sans blocage), la guilde commune.
CREATE FUNCTION public.social_peut_voir_seance(p_session uuid) RETURNS boolean
LANGUAGE sql STABLE SECURITY DEFINER SET search_path = public AS $f$
  SELECT EXISTS (SELECT 1 FROM sessions s WHERE s.id = p_session AND s.statut = 'terminee'
    AND (s.user_id = auth.uid()
         OR (s.visibilite <> 'private' AND (social_suit(auth.uid(), s.user_id) OR guilde_commune(auth.uid(), s.user_id))))) $f$;

-- 3. Photos : une ligne par image, le fichier vit dans le bucket privé « seances » (dossier = id de l'auteur).
CREATE TABLE public.seance_photos (
  id         uuid PRIMARY KEY DEFAULT gen_random_uuid(),
  session_id uuid NOT NULL REFERENCES public.sessions(id) ON DELETE CASCADE,
  user_id    uuid NOT NULL REFERENCES auth.users(id) ON DELETE CASCADE,
  chemin     text NOT NULL UNIQUE,
  ordre      smallint NOT NULL DEFAULT 0 CHECK (ordre BETWEEN 0 AND 3),
  selfie     boolean NOT NULL DEFAULT false,
  cree_le    timestamptz NOT NULL DEFAULT now(),
  UNIQUE (session_id, ordre)
);
CREATE INDEX seance_photos_session ON public.seance_photos (session_id);
ALTER TABLE public.seance_photos ENABLE ROW LEVEL SECURITY;
CREATE POLICY photos_lecture ON public.seance_photos FOR SELECT USING (social_peut_voir_seance(session_id));
CREATE POLICY photos_ajout ON public.seance_photos FOR INSERT WITH CHECK (
  user_id = (SELECT auth.uid()) AND chemin LIKE ((SELECT auth.uid())::text || '/%')
  AND EXISTS (SELECT 1 FROM sessions s WHERE s.id = session_id AND s.user_id = (SELECT auth.uid())));
CREATE POLICY photos_retrait ON public.seance_photos FOR DELETE USING (user_id = (SELECT auth.uid()));

INSERT INTO storage.buckets (id, name, public, file_size_limit, allowed_mime_types)
VALUES ('seances', 'seances', false, 1048576, ARRAY['image/webp','image/jpeg'])
ON CONFLICT (id) DO NOTHING;
CREATE POLICY seances_envoi ON storage.objects FOR INSERT TO authenticated
  WITH CHECK (bucket_id = 'seances' AND (storage.foldername(name))[1] = (SELECT auth.uid())::text);
CREATE POLICY seances_lecture ON storage.objects FOR SELECT TO authenticated
  USING (bucket_id = 'seances' AND ((storage.foldername(name))[1] = (SELECT auth.uid())::text
    OR EXISTS (SELECT 1 FROM public.seance_photos p WHERE p.chemin = name AND public.social_peut_voir_seance(p.session_id))));
CREATE POLICY seances_retrait ON storage.objects FOR DELETE TO authenticated
  USING (bucket_id = 'seances' AND (storage.foldername(name))[1] = (SELECT auth.uid())::text);

-- 4. Commentaires : à plat sur deux niveaux (un commentaire, ses réponses). `repond_a` dit À QUI on répond (la ligne
--    « en réponse à X »). Supprimer = vider le texte (le fil des réponses reste lisible : « commentaire supprimé »).
CREATE TABLE public.commentaires (
  id         uuid PRIMARY KEY DEFAULT gen_random_uuid(),
  session_id uuid NOT NULL REFERENCES public.sessions(id) ON DELETE CASCADE,
  auteur     uuid NOT NULL REFERENCES auth.users(id) ON DELETE CASCADE,
  parent_id  uuid REFERENCES public.commentaires(id) ON DELETE CASCADE,
  repond_a   uuid REFERENCES auth.users(id) ON DELETE SET NULL,
  texte      text NOT NULL DEFAULT '' CHECK (char_length(texte) <= 280 AND texte !~* '(https?://|www\.)'),
  supprime   boolean NOT NULL DEFAULT false,
  cree_le    timestamptz NOT NULL DEFAULT now()
);
CREATE INDEX commentaires_session ON public.commentaires (session_id, cree_le);
ALTER TABLE public.commentaires ENABLE ROW LEVEL SECURITY;
-- Lecture seulement : l'écriture passe par commenter() / commentaire_supprimer().
CREATE POLICY commentaires_lecture ON public.commentaires FOR SELECT USING (
  social_peut_voir_seance(session_id) AND NOT social_bloque((SELECT auth.uid()), auteur));

CREATE FUNCTION public.commenter(p_session uuid, p_texte text, p_parent uuid DEFAULT NULL) RETURNS uuid
LANGUAGE plpgsql SECURITY DEFINER SET search_path = public AS $f$
DECLARE moi uuid := auth.uid(); t text := btrim(coalesce(p_texte, '')); haut uuid; cible uuid; autr uuid; nouveau uuid;
BEGIN
  IF moi IS NULL THEN RAISE EXCEPTION 'non connecté'; END IF;
  IF char_length(t) < 1 OR char_length(t) > 280 THEN RAISE EXCEPTION 'texte invalide'; END IF;
  IF t ~* '(https?://|www\.)' THEN RAISE EXCEPTION 'lien refusé'; END IF;
  IF NOT social_peut_voir_seance(p_session) THEN RAISE EXCEPTION 'séance inaccessible'; END IF;
  IF (SELECT count(*) FROM commentaires WHERE auteur = moi AND cree_le > now() - interval '1 minute') >= 10
     OR (SELECT count(*) FROM commentaires WHERE auteur = moi AND cree_le > now() - interval '1 day') >= 100
     OR (SELECT count(*) FROM commentaires WHERE session_id = p_session) >= 200 THEN
    RAISE EXCEPTION 'trop de commentaires';
  END IF;
  IF p_parent IS NOT NULL THEN
    SELECT coalesce(c.parent_id, c.id), c.auteur INTO haut, autr FROM commentaires c
      WHERE c.id = p_parent AND c.session_id = p_session;
    IF haut IS NULL THEN RAISE EXCEPTION 'réponse à un commentaire inconnu'; END IF;
    IF social_bloque(moi, autr) THEN RAISE EXCEPTION 'séance inaccessible'; END IF;
  END IF;
  INSERT INTO commentaires (session_id, auteur, parent_id, repond_a, texte)
    VALUES (p_session, moi, haut, autr, t) RETURNING id INTO nouveau;
  RETURN nouveau;
END $f$;

CREATE FUNCTION public.commentaire_supprimer(p_id uuid) RETURNS void
LANGUAGE sql SECURITY DEFINER SET search_path = public AS $f$
  UPDATE commentaires c SET texte = '', supprime = true
  WHERE c.id = p_id AND (c.auteur = auth.uid()
    OR EXISTS (SELECT 1 FROM sessions s WHERE s.id = c.session_id AND s.user_id = auth.uid())) $f$;

-- 5. Le fil complet : mes séances et celles que je suis, 30 jours, avec légende, photos, noms de ceux qui ont réagi
--    (seulement ceux que je suis, l'auteur, ou moi : aucun inconnu n'est nommé), nombre de commentaires.
CREATE FUNCTION public.social_fil_complet() RETURNS TABLE(
  session_id uuid, user_id uuid, pseudo text, titre text, legende text, debut timestamptz, fin timestamptz,
  tonnage_kg numeric, j_ai_reagi boolean, reactions jsonb, photos jsonb, nb_commentaires integer, mienne boolean)
LANGUAGE sql STABLE SECURITY DEFINER SET search_path = public AS $f$
  SELECT s.id, s.user_id, p.username, s.titre, s.legende, s.debut, s.fin,
    (SELECT coalesce(round(sum(t.charge_kg * t.reps), 2), 0) FROM sets t WHERE t.session_id = s.id
       AND public.serie_de_travail(t.type_serie, t.reps, t.hors_calcul) AND t.charge_kg > 0 AND t.reps > 0),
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

REVOKE ALL ON FUNCTION public.social_peut_voir_seance(uuid), public.commenter(uuid, text, uuid),
  public.commentaire_supprimer(uuid), public.social_fil_complet() FROM PUBLIC, anon;
GRANT EXECUTE ON FUNCTION public.social_peut_voir_seance(uuid), public.commenter(uuid, text, uuid),
  public.commentaire_supprimer(uuid), public.social_fil_complet() TO authenticated;

-- Post-contrôle
DO $$ BEGIN
  IF to_regclass('public.commentaires') IS NULL OR to_regclass('public.seance_photos') IS NULL
     OR NOT EXISTS (SELECT 1 FROM storage.buckets WHERE id = 'seances' AND NOT public) THEN
    RAISE EXCEPTION 'v2_162 incomplète';
  END IF;
END $$;
