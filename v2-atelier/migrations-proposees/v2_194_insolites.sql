-- v2_194 (24/12/2026) — Les succès insolites (maquette validée par Aurélien le 24/12). APPLIQUÉE le 24/12/2026 : relue par le coordinateur, puis oui d’Aurélien sur une carte (10 h 34).
--
-- Ce qu'elle fait : une table neuve, `insolites`. Une ligne par chose gagnée (succès, marche d'heures, titre), une fois pour toutes, et « la carte a été retournée ».
-- Chacun ne lit et n'écrit que SES lignes ; personne ne peut effacer une ligne ni en changer la date. « Télécharger mes données » la rend.
-- Au plus 68 lignes par compte (42 succès + 11 marches + 15 titres). La suppression d'un compte les emporte (cascade sur auth.users).
-- Ni DELETE, ni DROP, aucune donnée existante touchée. Elle POSE des règles d'accès (RLS) sur la table neuve : dit à Aurélien sur la carte.
-- `cle` n'a pas de liste fermée : elle vit dans l'app et grandira ; un refus de la base ferait perdre un gain déjà annoncé.
-- Ordre : cette migration d'abord, l'app ensuite (l'app d'aujourd'hui ne connaît pas la table : rien ne change pour elle).
-- Revenir en arrière : retirer les écrans et le calcul par une nouvelle version de l'app, qui sait encore vider sa file. La table, elle, peut rester.
-- L'effacer (v2_194_retour_arriere.sql, DROP) ne vient qu'après, si Aurélien le décide.
BEGIN;
SET LOCAL lock_timeout = '5s';
DO $$ BEGIN
  IF to_regclass('public.insolites') IS NOT NULL THEN RAISE EXCEPTION 'v2_194 : la table existe déjà'; END IF;
  IF to_regclass('public.salles_perso') IS NULL THEN RAISE EXCEPTION 'v2_194 : passer v2_193 d''abord'; END IF;
END $$;

CREATE TABLE public.insolites (
  user_id  uuid    NOT NULL DEFAULT auth.uid() REFERENCES auth.users(id) ON DELETE CASCADE,
  cle      text    NOT NULL CHECK (cle ~ '^[a-z0-9_]{1,40}$'),
  gagne_le date    NOT NULL,                 -- le jour de la séance, lu sur le téléphone
  lu       boolean NOT NULL DEFAULT false,   -- la carte a été retournée (ou montrée dans le récap)
  PRIMARY KEY (user_id, cle)
);
ALTER TABLE public.insolites ENABLE ROW LEVEL SECURITY;
REVOKE ALL ON TABLE public.insolites FROM PUBLIC, anon, authenticated;
GRANT SELECT, INSERT, UPDATE (lu) ON TABLE public.insolites TO authenticated;
CREATE POLICY insolites_lire ON public.insolites FOR SELECT TO authenticated USING (user_id = (SELECT auth.uid()));
CREATE POLICY insolites_gagner ON public.insolites FOR INSERT TO authenticated WITH CHECK (user_id = (SELECT auth.uid()));
CREATE POLICY insolites_retourner ON public.insolites FOR UPDATE TO authenticated USING (user_id = (SELECT auth.uid())) WITH CHECK (user_id = (SELECT auth.uid()));

-- « Télécharger mes données » : une ligne de plus dans la fonction telle qu'elle est ce jour-là, sans recopier les autres.
DO $$
DECLARE
  d text := pg_get_functiondef('public.mes_autres_donnees()'::regprocedure);
  ancre text := '''erreurs_client'', (SELECT';
BEGIN
  IF (length(d) - length(replace(d, ancre, ''))) <> length(ancre) OR position('public.insolites' IN d) > 0 THEN
    RAISE EXCEPTION 'v2_194 : mes_autres_donnees a changé, relire la migration'; END IF;
  -- La ligne, écrite comme les 29 autres (six espaces, la clé, la personne) : la garde de l'export (`v2-export.test.js`) la lit dans CE fichier.
  EXECUTE replace(d, ancre, ltrim($ligne$
      'insolites', (SELECT coalesce(jsonb_agg(to_jsonb(t) ORDER BY t.gagne_le, t.cle), '[]') FROM public.insolites t WHERE t.user_id = moi),
      $ligne$, E'\n ') || ancre);
END $$;

DO $$
DECLARE t regclass := 'public.insolites'::regclass; f regprocedure := 'public.mes_autres_donnees()'::regprocedure;
BEGIN
  IF NOT (SELECT relrowsecurity FROM pg_class WHERE oid = t) OR (SELECT count(*) FROM pg_policy WHERE polrelid = t) <> 3 THEN
    RAISE EXCEPTION 'v2_194 : règles d''accès inattendues'; END IF;
  IF has_table_privilege('anon', t, 'SELECT') OR has_table_privilege('anon', t, 'INSERT') OR has_table_privilege('authenticated', t, 'DELETE')
     OR has_table_privilege('authenticated', t, 'TRUNCATE') OR has_column_privilege('authenticated', t, 'gagne_le', 'UPDATE')
     OR NOT has_column_privilege('authenticated', t, 'lu', 'UPDATE') OR NOT has_table_privilege('authenticated', t, 'INSERT') THEN
    RAISE EXCEPTION 'v2_194 : droits inattendus'; END IF;
  IF position('public.insolites' IN pg_get_functiondef(f)) = 0 OR has_function_privilege('anon', f, 'EXECUTE') OR NOT has_function_privilege('authenticated', f, 'EXECUTE') THEN
    RAISE EXCEPTION 'v2_194 : mes_autres_donnees inattendue'; END IF;
END $$;

COMMIT;
