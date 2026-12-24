-- v2_193 : l'annuaire des salles (maquette validée par Aurélien le 24/12/2026 : « Oui, comme sur la maquette », amis mutuels compris).
-- La liste officielle (recensement du ministère des Sports, 5 700 salles) est un FICHIER servi par l'app : elle n'est PAS en base.
-- La base garde seulement : la salle qu'une personne a rattachée à un texte (`salles_perso`), les salles ajoutées à la main (`salles_ajoutees`) et leurs
-- signalements (`salles_signalements`). Aucune colonne ni contrainte sur `sessions` : une séance n'est jamais refusée à cause d'une salle, aucune n'est réécrite.
-- Rien n'est supprimé : aucune donnée existante n'est lue ni modifiée. Ordre : cette migration, puis l'app (l'app marche sans elle).
--
-- Ce qu'un ami voit de NOUVEAU : le nom de la salle choisie dans l'annuaire (ou « Chez moi »), entre amis mutuels seulement, sur les séances partagées seulement, et
-- seulement depuis le jour du choix (`depuis`). Jamais le texte libre d'avant, jamais une position, jamais dans Découvrir.

-- Accès : crée des règles RLS sur trois tables neuves (chacun lit et écrit ses rattachements ; les deux autres tables ne s'ouvrent que par les fonctions).
-- Aucune table existante n'est modifiée. Une salle cachée à tort se remet à la main : UPDATE salles_ajoutees SET cachee_le = NULL WHERE id = '…'.
BEGIN;
SET LOCAL lock_timeout = '5s';

DO $$
BEGIN
  IF to_regclass('public.salles_perso') IS NOT NULL OR to_regclass('public.salles_ajoutees') IS NOT NULL THEN
    RAISE EXCEPTION 'v2_193 : déjà appliquée'; END IF;
  IF (SELECT count(*) FROM regexp_matches(pg_get_functiondef('public.mes_autres_donnees()'::regprocedure), '''erreurs_client'', \(', 'g')) <> 1 THEN
    RAISE EXCEPTION 'v2_193 : mes_autres_donnees a changé de forme'; END IF;
END $$;

-- Le même pliage que `sessions.salle_norme` : les deux se comparent.
CREATE FUNCTION public.salle_pliee(t text) RETURNS text LANGUAGE sql IMMUTABLE SET search_path TO '' AS $f$
  SELECT nullif(translate(lower(btrim(regexp_replace(translate(t, '-''’', '   '), '\s+', ' ', 'g'))), 'àâäéèêëîïôöùûüç', 'aaaeeeeiioouuuc'), '') $f$;
-- Une adresse (numéro et voie, ou code postal) n'entre pas dans l'annuaire. Filtre imparfait, le signalement prend le relais.
CREATE FUNCTION public.salle_est_une_adresse(t text) RETURNS boolean LANGUAGE sql IMMUTABLE SET search_path TO '' AS $f$
  SELECT public.salle_pliee(t) ~ '\m\d+ ?(bis|ter)?,? ?(rue|avenue|av|bd|boulevard|chemin|impasse|allee|place|route|quai|cours)\M' OR t ~ '\m\d{5}\M' $f$;

-- ── Les salles ajoutées à la main ──
CREATE TABLE public.salles_ajoutees (
  id uuid PRIMARY KEY DEFAULT gen_random_uuid(),
  nom text NOT NULL CHECK (char_length(btrim(nom)) BETWEEN 2 AND 40),
  ville text NOT NULL CHECK (char_length(btrim(ville)) BETWEEN 2 AND 40),
  cle text GENERATED ALWAYS AS (public.salle_pliee(nom || ', ' || ville)) STORED UNIQUE,
  auteur uuid REFERENCES auth.users(id) ON DELETE SET NULL,
  cree_le timestamptz NOT NULL DEFAULT now(),
  retiree_le timestamptz,   -- par son auteur
  cachee_le timestamptz,    -- par les signalements
  CHECK (char_length(nom || ', ' || ville) <= 60)   -- `sessions.salle`
);
CREATE INDEX salles_ajoutees_auteur ON public.salles_ajoutees (auteur, cree_le);

-- ── Ce que MES textes veulent dire ── `lien` : 'salle' (de l'annuaire), 'chez_moi', 'autre' (« Non, deux salles différentes »), 'aucun' (rattachement défait).
CREATE TABLE public.salles_perso (
  user_id uuid NOT NULL DEFAULT auth.uid() REFERENCES auth.users(id) ON DELETE CASCADE,
  texte text NOT NULL CHECK (char_length(texte) BETWEEN 1 AND 60),
  cle text GENERATED ALWAYS AS (public.salle_pliee(texte)) STORED NOT NULL,
  lien text NOT NULL CHECK (lien IN ('salle', 'chez_moi', 'autre', 'aucun')),
  reference text CHECK (char_length(reference) <= 40),   -- 'I681560008' (recensement) ou 'A:<id>' (ajoutée)
  libelle text CHECK (char_length(libelle) BETWEEN 1 AND 60),
  depuis timestamptz,   -- posé par le CHOIX d'une salle à la fin d'une séance ; vide pour un texte d'avant (« C'est la même ») : jamais montré aux amis
  modifie_le timestamptz NOT NULL DEFAULT now(),
  PRIMARY KEY (user_id, cle),
  CHECK ((lien = 'salle') = (reference IS NOT NULL AND libelle IS NOT NULL)),
  CHECK (depuis IS NULL OR lien IN ('salle', 'chez_moi'))
);

-- ── Les signalements d'une salle ajoutée ── (`signalements` vise une personne : ici, il n'y en a pas toujours une)
CREATE TABLE public.salles_signalements (
  salle uuid NOT NULL REFERENCES public.salles_ajoutees(id) ON DELETE CASCADE,
  auteur uuid NOT NULL REFERENCES auth.users(id) ON DELETE CASCADE,
  motif text NOT NULL CHECK (motif IN ('chez_quelqu_un', 'n_existe_pas', 'contenu_choquant', 'autre')),
  cree_le timestamptz NOT NULL DEFAULT now(),
  PRIMARY KEY (salle, auteur)
);
CREATE INDEX salles_signalements_auteur ON public.salles_signalements (auteur, cree_le);

ALTER TABLE public.salles_ajoutees ENABLE ROW LEVEL SECURITY;
ALTER TABLE public.salles_perso ENABLE ROW LEVEL SECURITY;
ALTER TABLE public.salles_signalements ENABLE ROW LEVEL SECURITY;
REVOKE ALL ON public.salles_ajoutees, public.salles_perso, public.salles_signalements FROM PUBLIC, anon, authenticated;
-- Chacun lit et écrit SES rattachements, rien d'autre ; les deux autres tables ne se touchent que par les fonctions ci-dessous.
GRANT SELECT ON public.salles_perso TO authenticated;
GRANT INSERT (user_id, texte, lien, reference, libelle, depuis, modifie_le), UPDATE (user_id, texte, lien, reference, libelle, depuis, modifie_le) ON public.salles_perso TO authenticated;
CREATE POLICY salles_perso_lire ON public.salles_perso FOR SELECT TO authenticated USING (user_id = (SELECT auth.uid()));
CREATE POLICY salles_perso_poser ON public.salles_perso FOR INSERT TO authenticated WITH CHECK (user_id = (SELECT auth.uid()));
CREATE POLICY salles_perso_changer ON public.salles_perso FOR UPDATE TO authenticated USING (user_id = (SELECT auth.uid())) WITH CHECK (user_id = (SELECT auth.uid()));

-- Les salles ajoutées, avec « la mienne » ; jamais qui a ajouté. Une salle que J'AI signalée ne m'est plus montrée.
CREATE FUNCTION public.salles_liste() RETURNS TABLE(id uuid, nom text, ville text, mienne boolean)
  LANGUAGE sql STABLE SECURITY DEFINER SET search_path TO '' AS $f$
  SELECT s.id, s.nom, s.ville, s.auteur IS NOT DISTINCT FROM auth.uid() FROM public.salles_ajoutees s
  WHERE auth.uid() IS NOT NULL AND s.cachee_le IS NULL AND s.retiree_le IS NULL
    AND NOT EXISTS (SELECT 1 FROM public.salles_signalements g WHERE g.salle = s.id AND g.auteur = auth.uid())
  ORDER BY s.ville, s.nom LIMIT 1000 $f$;

CREATE FUNCTION public.salle_ajouter(p_nom text, p_ville text) RETURNS uuid LANGUAGE plpgsql SECURITY DEFINER SET search_path TO '' AS $f$
  DECLARE moi uuid := auth.uid(); n text := btrim(regexp_replace(coalesce(p_nom, ''), '\s+', ' ', 'g')); v text := btrim(regexp_replace(coalesce(p_ville, ''), '\s+', ' ', 'g')); s public.salles_ajoutees;
  BEGIN
    IF moi IS NULL THEN RAISE EXCEPTION 'connexion requise' USING ERRCODE = '42501'; END IF;
    IF char_length(n) NOT BETWEEN 2 AND 40 OR char_length(v) NOT BETWEEN 2 AND 40 OR char_length(n || ', ' || v) > 60 THEN RAISE EXCEPTION 'nom ou ville trop long' USING ERRCODE = '22023'; END IF;
    IF public.salle_est_une_adresse(n || ' | ' || v) THEN RAISE EXCEPTION 'adresse refusée' USING ERRCODE = '22023'; END IF;
    PERFORM pg_advisory_xact_lock(hashtextextended('salle_ajouter' || moi::text, 0));
    SELECT * INTO s FROM public.salles_ajoutees x WHERE x.cle = public.salle_pliee(n || ', ' || v);
    IF s.id IS NOT NULL AND s.cachee_le IS NOT NULL THEN RAISE EXCEPTION 'salle retirée après un signalement' USING ERRCODE = '22023'; END IF;
    IF s.id IS NOT NULL AND s.retiree_le IS NULL THEN RETURN s.id; END IF;   -- elle y est déjà
    IF (SELECT count(*) FROM public.salles_ajoutees x WHERE x.auteur = moi AND x.cree_le > now() - interval '24 hours') >= 3
      OR (SELECT count(*) FROM public.salles_ajoutees x WHERE x.auteur = moi AND x.retiree_le IS NULL) >= 10 THEN
      RAISE EXCEPTION 'trop d''ajouts' USING ERRCODE = '54000'; END IF;
    IF s.id IS NOT NULL THEN
      UPDATE public.salles_ajoutees SET retiree_le = NULL, auteur = moi, cree_le = now(), nom = n, ville = v WHERE id = s.id;
      RETURN s.id;
    END IF;
    INSERT INTO public.salles_ajoutees (nom, ville, auteur) VALUES (n, v, moi) ON CONFLICT (cle) DO UPDATE SET nom = public.salles_ajoutees.nom RETURNING * INTO s;
    RETURN s.id;
  END $f$;

-- Son auteur la retire tant que personne d'autre ne l'utilise. Rend vrai si elle est retirée.
CREATE FUNCTION public.salle_retirer(p_salle uuid) RETURNS boolean LANGUAGE plpgsql SECURITY DEFINER SET search_path TO '' AS $f$
  BEGIN
    UPDATE public.salles_ajoutees SET retiree_le = now() WHERE id = p_salle AND auteur = auth.uid() AND retiree_le IS NULL
      AND NOT EXISTS (SELECT 1 FROM public.salles_perso p WHERE p.reference = 'A:' || p_salle::text AND p.user_id <> auth.uid());
    RETURN FOUND;
  END $f$;

-- « C'est chez quelqu'un » cache pour tous dès la première personne ; un autre motif, à deux personnes différentes. 10 signalements par jour, comme ailleurs.
CREATE FUNCTION public.salle_signaler(p_salle uuid, p_motif text) RETURNS void LANGUAGE plpgsql SECURITY DEFINER SET search_path TO '' AS $f$
  DECLARE moi uuid := auth.uid();
  BEGIN
    IF moi IS NULL THEN RAISE EXCEPTION 'connexion requise' USING ERRCODE = '42501'; END IF;
    IF (SELECT count(*) FROM public.salles_signalements g WHERE g.auteur = moi AND g.cree_le > now() - interval '24 hours') >= 10 THEN
      RAISE EXCEPTION 'trop de signalements' USING ERRCODE = '54000'; END IF;
    INSERT INTO public.salles_signalements (salle, auteur, motif) VALUES (p_salle, moi, p_motif)
      ON CONFLICT (salle, auteur) DO UPDATE SET motif = excluded.motif;
    UPDATE public.salles_ajoutees SET cachee_le = now() WHERE id = p_salle AND cachee_le IS NULL
      AND (p_motif = 'chez_quelqu_un' OR (SELECT count(*) FROM public.salles_signalements g WHERE g.salle = p_salle) >= 2);
  END $f$;

-- Ce qu'un ami mutuel voit de la salle de ces séances. Une salle cachée ou retirée ne se montre pas.
CREATE FUNCTION public.social_salles(p_sessions uuid[]) RETURNS TABLE(session_id uuid, libelle text, chez_moi boolean)
  LANGUAGE sql STABLE SECURITY DEFINER SET search_path TO 'public' AS $f$
  SELECT s.id, CASE WHEN p.lien = 'chez_moi' THEN NULL ELSE coalesce(a.nom || ', ' || a.ville, p.libelle) END, p.lien = 'chez_moi'
  FROM sessions s
  JOIN salles_perso p ON p.user_id = s.user_id AND p.cle = s.salle_norme
  LEFT JOIN salles_ajoutees a ON p.reference = 'A:' || a.id::text
  WHERE s.id = ANY (p_sessions[1:300]) AND s.user_id <> auth.uid() AND s.statut = 'terminee' AND s.visibilite <> 'private'
    AND p.lien IN ('salle', 'chez_moi') AND p.depuis IS NOT NULL AND s.debut >= p.depuis
    AND (p.lien = 'chez_moi' OR p.reference NOT LIKE 'A:%' OR (a.id IS NOT NULL AND a.cachee_le IS NULL AND a.retiree_le IS NULL))
    AND social_mutuel(auth.uid(), s.user_id) AND NOT social_bloque(auth.uid(), s.user_id) $f$;

-- « Télécharger mes données » : les trois tables, sans rien changer d'autre à la fonction.
DO $$
DECLARE d text := pg_get_functiondef('public.mes_autres_donnees()'::regprocedure);
BEGIN
  EXECUTE replace(d, '''erreurs_client'', (', '''salles_perso'', (SELECT coalesce(jsonb_agg(to_jsonb(t) ORDER BY t.modifie_le), ''[]'') FROM public.salles_perso t WHERE t.user_id = moi),
      ''salles_ajoutees'', (SELECT coalesce(jsonb_agg(to_jsonb(t) ORDER BY t.cree_le), ''[]'') FROM public.salles_ajoutees t WHERE t.auteur = moi),
      ''salles_signalements'', (SELECT coalesce(jsonb_agg(to_jsonb(t) ORDER BY t.cree_le), ''[]'') FROM public.salles_signalements t WHERE t.auteur = moi),
      ''erreurs_client'', (');
END $$;

-- `salle_pliee` reste à « authenticated » : la colonne calculée de `salles_perso` s'écrit avec les droits de la personne.
REVOKE ALL ON FUNCTION public.salle_pliee(text), public.salle_est_une_adresse(text) FROM PUBLIC, anon, authenticated;
GRANT EXECUTE ON FUNCTION public.salle_pliee(text) TO authenticated;
REVOKE ALL ON FUNCTION public.salles_liste(), public.salle_ajouter(text, text), public.salle_retirer(uuid), public.salle_signaler(uuid, text), public.social_salles(uuid[]) FROM PUBLIC, anon;
GRANT EXECUTE ON FUNCTION public.salles_liste(), public.salle_ajouter(text, text), public.salle_retirer(uuid), public.salle_signaler(uuid, text), public.social_salles(uuid[]) TO authenticated;

DO $$
DECLARE f regprocedure;
BEGIN
  FOREACH f IN ARRAY ARRAY['public.salles_liste()', 'public.salle_ajouter(text,text)', 'public.salle_retirer(uuid)', 'public.salle_signaler(uuid,text)', 'public.social_salles(uuid[])']::regprocedure[] LOOP
    IF has_function_privilege('anon', f, 'EXECUTE') OR NOT has_function_privilege('authenticated', f, 'EXECUTE') THEN RAISE EXCEPTION 'v2_193 : droits inattendus sur %', f; END IF;
  END LOOP;
  IF has_table_privilege('authenticated', 'public.salles_ajoutees', 'SELECT') OR has_table_privilege('authenticated', 'public.salles_signalements', 'SELECT') OR has_table_privilege('anon', 'public.salles_perso', 'SELECT') THEN
    RAISE EXCEPTION 'v2_193 : table trop ouverte'; END IF;
  IF pg_get_functiondef('public.mes_autres_donnees()'::regprocedure) NOT LIKE '%salles_signalements%' THEN RAISE EXCEPTION 'v2_193 : mes données incomplètes'; END IF;
  IF has_function_privilege('anon', 'public.salle_pliee(text)', 'EXECUTE') OR NOT has_function_privilege('authenticated', 'public.salle_pliee(text)', 'EXECUTE')
    OR has_function_privilege('anon', 'public.salle_est_une_adresse(text)', 'EXECUTE') OR has_function_privilege('authenticated', 'public.salle_est_une_adresse(text)', 'EXECUTE') THEN
    RAISE EXCEPTION 'v2_193 : droits inattendus sur le pliage ou le filtre'; END IF;
  IF public.salle_pliee('Basic-Fit, Issenheim') <> 'basic fit, issenheim' OR NOT public.salle_est_une_adresse('12 rue des Lilas') OR public.salle_est_une_adresse('Basic-Fit rue de Pfastatt, Mulhouse') THEN
    RAISE EXCEPTION 'v2_193 : pliage ou filtre inattendu'; END IF;
END $$;

COMMIT;
