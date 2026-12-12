-- v2_130 — `serie_de_travail` = le miroir EXACT de `Modele.estTravail` (câblage du 12/12/2026).
-- APPLIQUÉE en base le 12/12/2026 par Claude.ai (migration `serie_de_travail_aligne_estTravail`) ; ce fichier la VERSIONNE.
-- Contrôle avant : 0 ligne de `sets` concernée (test ou recul à 0 rep), aucun classement ne bouge.
-- Avant : un test ou un recul à 0 rep comptait ; un type '' était exclu. `estTravail` dit : hors_calcul vrai = non ; type absent ou vide = 'travail'
-- (`typeDe`) ; travail = oui (même à 0 rep) ; test et recul = oui sauf à 0 rep (reps NULL compte) ; echec = oui à 1 rep et plus ; tout autre type = non.
-- Parité JS ↔ SQL : tests/unit/v2-serie-de-travail-parite.test.js lit la TABLE DE VÉRITÉ ci-dessous.
--
-- TABLE DE VÉRITÉ (type | reps | hors_calcul | compte) :
--   travail | 5    | false | oui
--   travail | 0    | false | oui
--   travail | NULL | false | oui
--   NULL    | 5    | false | oui
--   (vide)  | 5    | false | oui
--   test    | 1    | false | oui
--   test    | NULL | false | oui
--   test    | 0    | false | non
--   recul   | 8    | false | oui
--   recul   | NULL | false | oui
--   recul   | 0    | false | non
--   echec   | 1    | false | oui
--   echec   | 0    | false | non
--   echec   | NULL | false | non
--   echauffement | 8 | false | non
--   degressive   | 8 | false | non
--   etirement    | 8 | false | non
--   travail | 5    | true  | non
--   test    | 5    | true  | non
--   NULL    | 5    | true  | non

CREATE OR REPLACE FUNCTION public.serie_de_travail(p_type text, p_reps integer, p_hors_calcul boolean)
RETURNS boolean
LANGUAGE sql
IMMUTABLE
SET search_path TO ''
AS $$
  SELECT coalesce(p_hors_calcul, false) = false AND (
    coalesce(nullif(p_type, ''), 'travail') = 'travail'
    OR (p_type IN ('test', 'recul') AND p_reps IS DISTINCT FROM 0)
    OR (p_type = 'echec' AND coalesce(p_reps, 0) >= 1)
  )
$$;
