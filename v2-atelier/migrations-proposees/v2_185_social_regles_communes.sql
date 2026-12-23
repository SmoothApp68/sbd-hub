-- v2_185 — Social : une règle, un seul endroit (relecture du 23/12 : FAI-2, FAI-7, FAI-8, SEC-7, SEC-12, invitation rouverte).
-- Le numéro se prend au moment de passer. ADDITIVE : aucune ligne modifiée ni supprimée. Tout ou rien.
BEGIN;
SET LOCAL lock_timeout = '3s';

DO $$ BEGIN
  IF EXISTS (SELECT 1 FROM exercises WHERE char_length(nom) > 120 OR char_length(slug) > 120) THEN RAISE EXCEPTION 'pré-contrôle : un nom d''exercice trop long'; END IF;
  IF EXISTS (SELECT 1 FROM groupe_membres m WHERE octet_length(to_jsonb(m.exercices)::text) > 20000) THEN RAISE EXCEPTION 'pré-contrôle : une liste d''exercices de groupe trop longue'; END IF;
  -- Les fonctions recréées ci-dessous partent de leur version du 23/12/2026 : si l'une a changé, on s'arrête plutôt que de l'écraser.
  IF (SELECT md5(string_agg(regexp_replace(prosrc, '\s+', ' ', 'g'), '|' ORDER BY proname)) FROM pg_proc
      WHERE oid IN ('public.guilde_semaine()'::regprocedure, 'public.groupe_recap_de(uuid,uuid)'::regprocedure,
                    'public.invitation_lire(text)'::regprocedure, 'public.invitation_utiliser(text,text)'::regprocedure,
                    'public.social_decouvrir()'::regprocedure, 'public.social_detail_seance(uuid)'::regprocedure)) <> 'eb4dc53c9ec4a58fe3013154939b5778' THEN
    RAISE EXCEPTION 'une fonction sociale a changé, relire la migration'; END IF;
END $$;

-- 1. SEC-7. Tout texte qu'une autre personne lira a une longueur bornée, la même que dans l'app (titre : `Seance.TITRE_MAX`, bio : 280).
--    Une séance et un profil viennent du téléphone, parfois écrits il y a des jours par une ancienne version : un refus (23514) y est définitif
--    et bloquerait la séance entière. Le texte trop long est donc RACCOURCI, jamais refusé.
CREATE FUNCTION public.raccourcir_textes_partages() RETURNS trigger
LANGUAGE plpgsql SET search_path TO '' AS $f$
BEGIN
  IF TG_TABLE_NAME = 'sessions' THEN NEW.titre := left(NEW.titre, 120);
  ELSE NEW.bio := left(NEW.bio, 280); NEW.jeu_titre := left(NEW.jeu_titre, 40); END IF;
  RETURN NEW;
END $f$;
REVOKE ALL ON FUNCTION public.raccourcir_textes_partages() FROM PUBLIC, anon, authenticated;
CREATE TRIGGER raccourcir_textes_partages BEFORE INSERT OR UPDATE OF titre ON public.sessions
  FOR EACH ROW WHEN (char_length(NEW.titre) > 120) EXECUTE FUNCTION public.raccourcir_textes_partages();
CREATE TRIGGER raccourcir_textes_partages BEFORE INSERT OR UPDATE OF bio, jeu_titre ON public.profiles
  FOR EACH ROW WHEN (char_length(NEW.bio) > 280 OR char_length(NEW.jeu_titre) > 40) EXECUTE FUNCTION public.raccourcir_textes_partages();
--    L'app n'écrit jamais `exercises` (elle les lit), et ne publie au groupe que des noms du catalogue, 60 au plus : ici, une borne ferme.
ALTER TABLE public.exercises ADD CONSTRAINT exercises_nom_longueur CHECK (char_length(nom) <= 120 AND char_length(slug) <= 120);
ALTER TABLE public.groupe_membres ADD CONSTRAINT groupe_membres_exercices_taille CHECK (octet_length(to_jsonb(exercices)::text) <= 20000);

-- 2. FAI-2. Les médailles d'une séance : UNE par exercice, la même lecture que l'app (`Modele.medaillesDuJournal`), la guilde et le groupe.
CREATE FUNCTION public.medailles_de_seance(p_session uuid) RETURNS integer
LANGUAGE sql STABLE SECURITY DEFINER SET search_path TO 'public' AS $f$
  SELECT count(DISTINCT r.exercise_slug)::int FROM records r WHERE r.session_id = p_session
    AND r.type IN ('charge_a_reps','reps_a_charge','charge_max','cap','volume_seance','duree_s','distance_m','allure','marche','denivele_m','etages')
    AND NOT (r.type = 'volume_seance' AND r.battu_le >= timestamptz '2026-12-11 00:00 Europe/Paris') $f$;
REVOKE ALL ON FUNCTION public.medailles_de_seance(uuid) FROM PUBLIC, anon, authenticated;

-- 3. FAI-7. La guilde additionne `tonnage_seance` (poids du corps compris), comme le fil et le groupe : plus deux tonnages pour une séance.
CREATE OR REPLACE FUNCTION public.guilde_semaine()
 RETURNS TABLE(semaine date, defi text, n integer, defi_modifiable boolean, seances_faites integer, seances_prevues integer, records_semaine integer, exercices integer, seances integer, medailles integer, tonnage_kg numeric, series_faites integer, series_cible integer)
 LANGUAGE sql STABLE SECURITY DEFINER SET search_path TO 'public'
AS $function$
  WITH g AS (SELECT guilde_de(auth.uid()) AS id, guilde_semaine_courante() AS lundi),
  m AS (SELECT gm.user_id FROM guilde_membres gm, g WHERE gm.guilde_id = g.id),
  s AS (SELECT se.id FROM sessions se, g WHERE se.user_id IN (SELECT user_id FROM m) AND se.statut = 'terminee'
          AND se.visibilite <> 'private' AND (se.debut AT TIME ZONE 'Europe/Paris')::date >= g.lundi
          AND (se.debut AT TIME ZONE 'Europe/Paris')::date < g.lundi + 7
          AND EXISTS (SELECT 1 FROM sets t WHERE t.session_id = se.id AND public.serie_de_travail(t.type_serie, t.reps, t.hors_calcul))),
  sc AS (SELECT x.* FROM guilde_scores x, g WHERE x.user_id IN (SELECT user_id FROM m) AND x.semaine = g.lundi)
  SELECT g.lundi, coalesce(d.type, 'series'), d.n, NOT guilde_semaine_lancee(g.id),
    (SELECT coalesce(sum(least(seances, prevues)), 0)::int FROM sc),
    (SELECT coalesce(sum(prevues), 0)::int FROM sc),
    (SELECT coalesce(sum(records_semaine), 0)::int FROM sc),
    (SELECT count(DISTINCT t.exercise_slug)::int FROM sets t WHERE t.session_id IN (SELECT id FROM s)
       AND public.serie_de_travail(t.type_serie, t.reps, t.hors_calcul)),
    (SELECT count(*)::int FROM s),
    (SELECT coalesce(sum(public.medailles_de_seance(id)), 0)::int FROM s),
    (SELECT coalesce(sum(public.tonnage_seance(id)), 0) FROM s),
    (SELECT coalesce(sum(series_semaine), 0)::int FROM sc),
    (SELECT round(coalesce(sum(series_moyenne), 0))::int FROM sc)
  FROM g LEFT JOIN guilde_defis d ON d.guilde_id = g.id AND d.semaine = g.lundi
  WHERE g.id IS NOT NULL $function$;

CREATE OR REPLACE FUNCTION public.groupe_recap_de(p_groupe uuid, p_moi uuid)
 RETURNS TABLE(pseudo text, moi boolean, tonnage_kg numeric, series integer, records integer, xp integer, entre_le timestamp with time zone, user_id uuid)
 LANGUAGE sql STABLE SECURITY DEFINER SET search_path TO 'public'
AS $function$
  SELECT p.username, m.user_id = p_moi,
    CASE WHEN EXISTS (SELECT 1 FROM sessions s WHERE s.id = m.session_id AND s.user_id = m.user_id)
         THEN public.tonnage_seance(m.session_id) ELSE 0 END,
    (SELECT count(*)::int FROM sets t JOIN sessions s ON s.id = t.session_id
       WHERE t.session_id = m.session_id AND s.user_id = m.user_id AND public.serie_de_travail(t.type_serie, t.reps, t.hors_calcul)),
    CASE WHEN EXISTS (SELECT 1 FROM sessions s WHERE s.id = m.session_id AND s.user_id = m.user_id)
         THEN public.medailles_de_seance(m.session_id) ELSE 0 END,
    CASE WHEN p.jeu_actif THEN m.xp END,
    m.entre_le,
    m.user_id
  FROM groupe_membres m JOIN profiles p ON p.id = m.user_id
  WHERE m.groupe_id = p_groupe AND p.deleted_at IS NULL
  ORDER BY m.entre_le, m.user_id $function$;

-- 4. Rouvrir SON lien d'invitation (page rechargée, réponse perdue) : il a servi, mais à moi. Il se relit, sans rien refaire.
CREATE OR REPLACE FUNCTION public.invitation_lire(p_code text) RETURNS TABLE(pseudo text, valide boolean)
 LANGUAGE sql STABLE SECURITY DEFINER SET search_path TO 'public'
AS $function$
  SELECT p.username,
    (p.deleted_at IS NULL AND i.auteur <> auth.uid() AND NOT social_bloque(auth.uid(), i.auteur)
       AND ((NOT i.revoque AND i.utilise_par IS NULL AND i.expire_le > now())
         OR (i.utilise_par = auth.uid() AND EXISTS (SELECT 1 FROM abonnements a WHERE a.suiveur = auth.uid() AND a.suivi = i.auteur))))
  FROM invitations i JOIN profiles p ON p.id = i.auteur WHERE i.jeton = p_code $function$;

CREATE OR REPLACE FUNCTION public.invitation_utiliser(p_code text, p_choix text DEFAULT 'suivre'::text) RETURNS text
 LANGUAGE plpgsql SECURITY DEFINER SET search_path TO 'public'
AS $function$
DECLARE moi uuid := auth.uid(); inv invitations%ROWTYPE; st text;
BEGIN
  IF moi IS NULL THEN RAISE EXCEPTION 'non_connecte'; END IF;
  IF p_choix NOT IN ('suivre', 'mutuel') THEN RAISE EXCEPTION 'choix_inconnu'; END IF;
  SELECT * INTO inv FROM invitations WHERE jeton = p_code FOR UPDATE;
  IF NOT FOUND OR inv.auteur = moi OR social_bloque(moi, inv.auteur) THEN RETURN NULL; END IF;
  -- Déjà utilisé par MOI : l'état d'aujourd'hui (NULL si je ne le suis plus). Le premier choix reste, aucune demande n'est refaite.
  IF inv.utilise_par = moi THEN
    SELECT statut INTO st FROM abonnements WHERE suiveur = moi AND suivi = inv.auteur;
    RETURN st;
  END IF;
  IF inv.revoque OR inv.utilise_par IS NOT NULL OR inv.expire_le <= now() THEN RETURN NULL; END IF;
  UPDATE invitations SET utilise_par = moi, utilise_le = now(), choix = p_choix WHERE jeton = p_code;
  IF NOT EXISTS (SELECT 1 FROM abonnements WHERE suiveur = moi AND suivi = inv.auteur) THEN
    INSERT INTO abonnements (suiveur, suivi, statut) VALUES (moi, inv.auteur, 'demande');
  END IF;
  SELECT statut INTO st FROM abonnements WHERE suiveur = moi AND suivi = inv.auteur;
  IF st = 'accepte' THEN PERFORM public.invitation_rendre_le_suivi(inv.auteur, moi); END IF;
  RETURN st;
END $function$;

-- 5. SEC-12. L'app envoie un fichier, puis sa ligne `seance_photos` : il n'y a jamais que quelques fichiers sans ligne. Au-delà de 20, la porte
--    se ferme, donc personne ne remplit le stockage de tous avec des fichiers que rien ne montre.
CREATE FUNCTION public.media_place_libre() RETURNS boolean
LANGUAGE sql STABLE SECURITY DEFINER SET search_path TO 'public' AS $f$
  SELECT count(*) < 20 FROM (SELECT 1 FROM storage.objects o WHERE o.bucket_id = 'seances' AND o.name LIKE auth.uid()::text || '/%'
    AND NOT EXISTS (SELECT 1 FROM seance_photos p WHERE p.chemin = o.name) LIMIT 20) x $f$;
REVOKE ALL ON FUNCTION public.media_place_libre() FROM PUBLIC, anon;
GRANT EXECUTE ON FUNCTION public.media_place_libre() TO authenticated;
ALTER POLICY seances_envoi ON storage.objects WITH CHECK (bucket_id = 'seances' AND (storage.foldername(name))[1] = (SELECT auth.uid())::text
  AND (SELECT public.media_place_libre()));

-- 6. FAI-8. Une série écartée (« Non, ne compte pas ») ne se montre plus aux autres : Découvrir et le détail lisent la règle commune.
CREATE OR REPLACE FUNCTION public.social_decouvrir()
 RETURNS TABLE(session_id uuid, user_id uuid, pseudo text, titre text, legende text, debut timestamp with time zone, duree_min integer, nb_exercices integer, apercu text, exercices jsonb)
 LANGUAGE sql STABLE SECURITY DEFINER SET search_path TO 'public'
AS $function$
  SELECT d.* FROM (
    SELECT DISTINCT ON (s.user_id) s.id AS session_id, s.user_id, p.username AS pseudo, s.titre, s.legende, s.debut,
           CASE WHEN s.fin IS NOT NULL AND s.fin > s.debut THEN round(extract(epoch FROM (s.fin - s.debut)) / 60)::int END AS duree_min,
           (SELECT count(DISTINCT t.exercise_slug)::int FROM sets t WHERE t.session_id = s.id AND t.hors_calcul IS NOT TRUE) AS nb_exercices,
           coalesce(p.apercu_inconnus, 'resume') AS apercu,
           CASE WHEN coalesce(p.apercu_inconnus, 'resume') = 'resume' THEN NULL ELSE (
             SELECT jsonb_agg(
                      jsonb_build_object('nom', coalesce(e.nom, x.slug))
                      || CASE WHEN p.apercu_inconnus = 'charge' AND x.charge_kg IS NOT NULL
                              THEN jsonb_build_object('charge_kg', x.charge_kg, 'reps', x.reps) ELSE '{}'::jsonb END
                      ORDER BY x.ordre)
             FROM (SELECT t.exercise_slug AS slug, min(t.rang) AS ordre,
                          (array_agg(t.charge_kg ORDER BY t.charge_kg DESC, t.reps DESC)
                             FILTER (WHERE coalesce(t.type_serie, 'travail') = 'travail' AND t.charge_kg > 0 AND t.reps > 0))[1] AS charge_kg,
                          (array_agg(t.reps ORDER BY t.charge_kg DESC, t.reps DESC)
                             FILTER (WHERE coalesce(t.type_serie, 'travail') = 'travail' AND t.charge_kg > 0 AND t.reps > 0))[1] AS reps
                   FROM sets t WHERE t.session_id = s.id AND t.hors_calcul IS NOT TRUE GROUP BY t.exercise_slug) x
             LEFT JOIN exercises e ON e.slug = x.slug) END AS exercices
    FROM sessions s JOIN profiles p ON p.id = s.user_id
    WHERE auth.uid() IS NOT NULL AND s.statut = 'terminee' AND s.visibilite <> 'private' AND s.debut >= now() - interval '30 days'
      AND NOT p.compte_prive AND p.deleted_at IS NULL AND s.user_id <> auth.uid()
      AND NOT social_bloque(auth.uid(), s.user_id) AND NOT social_bloque(s.user_id, auth.uid())
      AND NOT EXISTS (SELECT 1 FROM abonnements a WHERE a.suiveur = auth.uid() AND a.suivi = s.user_id)
    ORDER BY s.user_id, s.debut DESC
  ) d ORDER BY d.debut DESC LIMIT 50 $function$;

CREATE OR REPLACE FUNCTION public.social_detail_seance(p_session uuid)
 RETURNS TABLE(exercise_slug text, rang integer, charge_kg numeric, reps integer, duree_s integer, distance_m numeric, type_serie text, denivele_m integer, etages integer, elastique text)
 LANGUAGE sql STABLE SECURITY DEFINER SET search_path TO 'public'
AS $function$
  SELECT t.exercise_slug, t.rang, t.charge_kg, t.reps, t.duree_s, t.distance_m, t.type_serie, t.denivele_m, t.etages, t.elastique
  FROM sets t JOIN sessions s ON s.id = t.session_id
  WHERE t.session_id = p_session AND s.statut = 'terminee' AND s.visibilite <> 'private' AND t.hors_calcul IS NOT TRUE
    AND social_mutuel(auth.uid(), s.user_id) ORDER BY t.rang $function$;

DO $$ BEGIN
  IF (SELECT count(*) FROM pg_constraint WHERE conname IN ('exercises_nom_longueur','groupe_membres_exercices_taille') AND convalidated) <> 2
     OR (SELECT count(*) FROM pg_trigger WHERE tgname = 'raccourcir_textes_partages' AND tgenabled = 'O') <> 2 THEN
    RAISE EXCEPTION 'après : une borne manque'; END IF;
  IF has_function_privilege('authenticated','public.medailles_de_seance(uuid)','EXECUTE') OR has_function_privilege('anon','public.media_place_libre()','EXECUTE') THEN
    RAISE EXCEPTION 'après : une fonction est ouverte'; END IF;
END $$;
COMMIT;
