-- v2_203 — la notification « Ton film de l'année est prêt. » (27/12/2026, delta 2026-12-27-importer-avant-le-film.md)
-- Ce qu'elle fait : UN type de plus dans `notifs_types`, `notifs_encore_vrai` accepte ce type (il n'a pas d'acteur : c'est l'app qui parle), UNE fonction interne
-- `notifs_film(an)` et UN passage programmé, le 1er janvier à 10 h, 11 h et 12 h à Paris (9 h, 10 h, 11 h UTC ; les deux derniers ne rattrapent que ce que le premier a manqué).
-- Aucun DELETE, aucun DROP, aucune règle d'accès (RLS) touchée. Aucune donnée d'une personne n'est lue ni changée à la pose.
-- Ordre : la base AVANT le code (sans le type, l'app ne montre pas « Me prévenir » : l'inverse ne casse rien non plus).
-- Retour arrière : v2_203_retour_arriere.sql.
-- Effet à dire : `defaut = true`. Un compte dont les notifications sont déjà allumées reçoit celle-ci, et peut la couper dans Réglages.

DO $$
BEGIN
  IF EXISTS (SELECT 1 FROM public.notifs_types WHERE type = 'film') THEN RAISE EXCEPTION 'v2_203 : déjà appliquée'; END IF;
  IF (SELECT count(*) FROM public.notifs_types) <> 6 THEN RAISE EXCEPTION 'v2_203 : six types attendus'; END IF;
  -- L'état de départ : la fonction telle que v2_174 l'a posée (elle est récrite entière plus bas).
  IF (SELECT count(*) FROM pg_proc WHERE oid = 'public.notifs_encore_vrai(public.notifs_file)'::regprocedure AND prosrc LIKE '%f.acteur IS NULL OR public.social_bloque%'
      AND prosrc LIKE '%guilde_montre_seance_de%' AND length(regexp_replace(prosrc, '\s', '', 'g')) = 1361) <> 1 THEN
    RAISE EXCEPTION 'v2_203 : notifs_encore_vrai n''est pas celle attendue';
  END IF;
  IF to_regprocedure('public.serie_de_travail(text,integer,boolean)') IS NULL THEN RAISE EXCEPTION 'v2_203 : serie_de_travail absente'; END IF;
END $$;

INSERT INTO public.notifs_types (type, libelle, modele, modele_n, defaut, ordre, ouvre)
VALUES ('film', 'Mon film de l’année', 'Ton film de l’année est prêt.', 'Ton film de l’année est prêt.', true, 7, '/progression/bilans');

-- Un film à montrer : au moins une série de musculation dans l'année (la règle de `Semaine.estSerieDeMusculation`, qui dit si le bilan est vide), et pas encore vu
-- (`bilans_annonces`, écrit par l'app quand la personne ouvre le film ou répond à son annonce). Les jours sont ceux de Paris.
CREATE FUNCTION public.notifs_film_a_montrer(p_user uuid, p_an integer) RETURNS boolean
LANGUAGE sql STABLE SECURITY DEFINER SET search_path = '' AS $$
  SELECT NOT EXISTS (SELECT 1 FROM public.profiles p WHERE p.id = p_user AND p_an::text = ANY (p.bilans_annonces))
     AND EXISTS (SELECT 1 FROM public.sessions s JOIN public.sets x ON x.session_id = s.id JOIN public.exercises e ON e.slug = x.exercise_slug
                  WHERE s.user_id = p_user AND s.statut = 'terminee'
                    AND s.debut >= (make_date(p_an, 1, 1)::timestamp AT TIME ZONE 'Europe/Paris') AND s.debut < (make_date(p_an + 1, 1, 1)::timestamp AT TIME ZONE 'Europe/Paris')
                    AND public.serie_de_travail(x.type_serie::text, x.reps::integer, x.hors_calcul) AND (x.reps IS DISTINCT FROM 0 OR x.duree_s > 0)
                    AND cardinality(e.muscles_primaires) > 0);
$$;

CREATE OR REPLACE FUNCTION public.notifs_encore_vrai(f public.notifs_file) RETURNS boolean
LANGUAGE sql STABLE SECURITY DEFINER SET search_path = '' AS $$
  SELECT CASE WHEN f.type = 'film' THEN public.notifs_film_a_montrer(f.destinataire, extract(year FROM f.cree_le AT TIME ZONE 'Europe/Paris')::integer - 1)
    WHEN f.acteur IS NULL OR public.social_bloque(f.destinataire, f.acteur) THEN false ELSE CASE f.type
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

-- Pose dans la file une ligne par personne qui a un appareil allumé et un film à montrer ; jamais deux en sept jours (les trois passages du 1er janvier n'en font qu'une).
-- Le réglage de la personne, ses heures calmes et l'envoi restent à `push_a_envoyer`.
CREATE FUNCTION public.notifs_film(p_an integer) RETURNS integer
LANGUAGE sql SECURITY DEFINER SET search_path = '' AS $$
  WITH poses AS (
    INSERT INTO public.notifs_file (destinataire, type, acteur, cle, ref)
    SELECT d.user_id, 'film', NULL, d.user_id, NULL FROM (SELECT DISTINCT user_id FROM public.push_abonnements) d
     WHERE public.notifs_film_a_montrer(d.user_id, p_an)
       AND NOT EXISTS (SELECT 1 FROM public.notifs_file f WHERE f.destinataire = d.user_id AND f.type = 'film' AND f.cree_le > now() - interval '7 days')
    RETURNING 1)
  SELECT count(*)::integer FROM poses;
$$;

REVOKE ALL ON FUNCTION public.notifs_film_a_montrer(uuid, integer), public.notifs_film(integer), public.notifs_encore_vrai(public.notifs_file) FROM PUBLIC, anon, authenticated;

SELECT cron.schedule('notif-film', '0 9-11 1 1 *', $c$ SELECT public.notifs_film(extract(year FROM now() AT TIME ZONE 'Europe/Paris')::integer - 1) $c$);

DO $$
BEGIN
  IF (SELECT count(*) FROM public.notifs_types) <> 7 THEN RAISE EXCEPTION 'v2_203 : type absent'; END IF;
  IF (SELECT count(*) FROM cron.job WHERE jobname = 'notif-film' AND active) <> 1 THEN RAISE EXCEPTION 'v2_203 : passage absent'; END IF;
  IF has_function_privilege('anon', 'public.notifs_film(integer)', 'EXECUTE') OR has_function_privilege('authenticated', 'public.notifs_film(integer)', 'EXECUTE')
     OR has_function_privilege('anon', 'public.notifs_film_a_montrer(uuid,integer)', 'EXECUTE') OR has_function_privilege('authenticated', 'public.notifs_film_a_montrer(uuid,integer)', 'EXECUTE')
     OR has_function_privilege('authenticated', 'public.notifs_encore_vrai(public.notifs_file)', 'EXECUTE') THEN
    RAISE EXCEPTION 'v2_203 : une fonction interne est ouverte';
  END IF;
END $$;
