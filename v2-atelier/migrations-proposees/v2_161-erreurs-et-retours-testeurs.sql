-- v2_161 — journal d'erreurs de la bêta (erreurs_client) + retours des testeurs (retours_testeurs)
-- v2_161 : APPLIQUÉ le 18/12/2026 sur accord d'Aurélien (copie du fichier lu par tests/unit/v2-retours.test.js).
-- Insertion seule pour l'utilisateur ; aucune politique de lecture (lecture par l'équipe via le tableau de bord / connecteur).
-- Plafond par jour et par personne : au-delà, la ligne est IGNORÉE sans erreur (le client ne boucle jamais).

DO $$
BEGIN
  IF to_regclass('public.erreurs_client') IS NOT NULL OR to_regclass('public.retours_testeurs') IS NOT NULL THEN
    RAISE EXCEPTION 'v2_161 : une des tables existe déjà, rien n''est fait';
  END IF;

  CREATE TABLE public.erreurs_client (
    id        bigint GENERATED ALWAYS AS IDENTITY PRIMARY KEY,
    user_id   uuid NOT NULL DEFAULT auth.uid() REFERENCES auth.users(id) ON DELETE CASCADE,
    cree_le   timestamptz NOT NULL DEFAULT now(),
    quand     timestamptz,
    type      text NOT NULL CHECK (type IN ('js','promesse','file')),
    message   text NOT NULL CHECK (char_length(message) <= 300),
    ecran     text CHECK (char_length(ecran) <= 120),
    version   text CHECK (char_length(version) <= 40),
    code      text CHECK (char_length(code) <= 40),
    table_nom text CHECK (char_length(table_nom) <= 40)
  );
  CREATE INDEX erreurs_client_user_jour ON public.erreurs_client (user_id, cree_le);

  CREATE TABLE public.retours_testeurs (
    id        bigint GENERATED ALWAYS AS IDENTITY PRIMARY KEY,
    user_id   uuid NOT NULL DEFAULT auth.uid() REFERENCES auth.users(id) ON DELETE CASCADE,
    cree_le   timestamptz NOT NULL DEFAULT now(),
    categorie text NOT NULL CHECK (categorie IN ('bug','idee','question','autre')),
    texte     text NOT NULL CHECK (char_length(texte) BETWEEN 1 AND 2000),
    ecran     text CHECK (char_length(ecran) <= 120),
    version   text CHECK (char_length(version) <= 40),
    traite_le timestamptz,           -- posé par l'équipe quand le retour est trié
    chantier  text                   -- lien ou nom du chantier qui en est né
  );
  CREATE INDEX retours_testeurs_user_jour ON public.retours_testeurs (user_id, cree_le);

  ALTER TABLE public.erreurs_client   ENABLE ROW LEVEL SECURITY;
  ALTER TABLE public.retours_testeurs ENABLE ROW LEVEL SECURITY;
  CREATE POLICY erreurs_client_insert   ON public.erreurs_client   FOR INSERT TO authenticated WITH CHECK (user_id = auth.uid());
  CREATE POLICY retours_testeurs_insert ON public.retours_testeurs FOR INSERT TO authenticated WITH CHECK (user_id = auth.uid());
  REVOKE ALL ON public.erreurs_client, public.retours_testeurs FROM anon;
  REVOKE UPDATE, DELETE, SELECT ON public.erreurs_client, public.retours_testeurs FROM authenticated;

  -- plafonds : 40 erreurs / jour / personne, 10 retours / jour / personne ; au-delà, insertion ignorée
  CREATE FUNCTION public.plafond_erreurs_client() RETURNS trigger LANGUAGE plpgsql SECURITY DEFINER SET search_path = public AS $f$
  BEGIN
    IF (SELECT count(*) FROM public.erreurs_client WHERE user_id = NEW.user_id AND cree_le > now() - interval '1 day') >= 40 THEN
      RETURN NULL;
    END IF;
    RETURN NEW;
  END $f$;
  CREATE TRIGGER erreurs_client_plafond BEFORE INSERT ON public.erreurs_client FOR EACH ROW EXECUTE FUNCTION public.plafond_erreurs_client();

  CREATE FUNCTION public.plafond_retours_testeurs() RETURNS trigger LANGUAGE plpgsql SECURITY DEFINER SET search_path = public AS $f$
  BEGIN
    IF (SELECT count(*) FROM public.retours_testeurs WHERE user_id = NEW.user_id AND cree_le > now() - interval '1 day') >= 10 THEN
      RETURN NULL;
    END IF;
    RETURN NEW;
  END $f$;
  CREATE TRIGGER retours_testeurs_plafond BEFORE INSERT ON public.retours_testeurs FOR EACH ROW EXECUTE FUNCTION public.plafond_retours_testeurs();

  -- post-contrôles
  IF (SELECT count(*) FROM pg_policies WHERE schemaname='public' AND tablename IN ('erreurs_client','retours_testeurs')) <> 2 THEN
    RAISE EXCEPTION 'v2_161 : politiques inattendues';
  END IF;
  IF NOT (SELECT bool_and(relrowsecurity) FROM pg_class WHERE oid IN ('public.erreurs_client'::regclass,'public.retours_testeurs'::regclass)) THEN
    RAISE EXCEPTION 'v2_161 : RLS non actif';
  END IF;
END $$;

-- Conservation : erreurs 3 mois, retours gardés tant que le chantier qui en est né vit.
-- Purge (à lancer par Aurélien, jamais automatique) : DELETE FROM public.erreurs_client WHERE cree_le < now() - interval '3 months';
-- Compte supprimé : ON DELETE CASCADE sur auth.users (à vérifier que delete_user_complete_data supprime bien l'utilisateur Auth).
-- Le triage ne lit JAMAIS texte pour les exports d'analyse « données de santé » (minimisation : voir POINTS-7-8).
