-- v2_195 (25/12/2026) — Quatre phrases de fiches d'exercice réécrites. APPLIQUÉE le 25/12/2026, après relecture du coordinateur et accord d'Aurélien sur une carte.
--
-- Pourquoi : l'app ne parle ni de zone à ménager ni d'épaule fragile (décision du 11/12, retrait du 18/12), et n'écrit jamais « palier » à l'écran.
-- Recherche faite dans les 883 fiches (texte de « Comment faire ») : quatre seulement. Le geste demandé reste le même.
-- Une seule règle pour tous les textes : un signal d'arrêt pendant la série (« si l'épaule tire », « si l'épaule pince ») RESTE ; il ne demande et ne garde rien sur la personne.
-- Lu sur la vraie base le 25/12 : aucun déclencheur, aucune règle, aucune colonne calculée sur `exercises`.
-- Ce qu'elle fait : remplace UNE phrase dans la description de quatre exercices, et rien d'autre. Ni DELETE, ni DROP, ni règle d'accès, aucune séance ni routine touchée.
-- Revenir en arrière : v2_195_retour_arriere.sql (les mêmes phrases, dans l'autre sens).
BEGIN;
SET LOCAL lock_timeout = '5s';

CREATE TEMP TABLE _v2_195 (slug text PRIMARY KEY, empreinte text NOT NULL, avant text NOT NULL, apres text NOT NULL) ON COMMIT DROP;
INSERT INTO _v2_195 VALUES
 ('curl_biceps_barre_ez', 'aeb8f3049c974c7eb9191681edbbef0c',
  'La prise coudée ménage les poignets : garde-les dans le prolongement des avant-bras.',
  'Garde les poignets dans le prolongement des avant-bras.'),
 ('rowing_debout_poulie', '1d6f81969e462c5a69549261ac5a8fb2',
  'Prends une prise plutôt large pour ménager l''épaule.',
  'Prends une prise plutôt large, un peu plus que les épaules.'),
 ('developpe_couche_guillotine_barre', '6c1ce63179f4edb7ddabd769499d1ea9',
  'Arrête la descente dès que l''épaule tire, sans rebond ; évite l''exercice si ton épaule est fragile.',
  'Arrête la descente dès que l''épaule tire, sans rebond.'),
 ('grand_ecart_lateral', 'eb2ff82854513c8e068d0e6de554d398',
  'Tiens en respirant calmement, et avance par paliers au fil des semaines, sans forcer.',
  'Tiens en respirant calmement, et descends un peu plus au fil des semaines, sans forcer.');

-- Pré-contrôles : les quatre fiches sont celles relues le 25/12, et chaque phrase y est une seule fois.
DO $$
DECLARE n int;
BEGIN
  SELECT count(*) INTO n FROM _v2_195 c JOIN public.exercises e USING (slug)
   WHERE md5(e.description) = c.empreinte AND length(e.description) - length(replace(e.description, c.avant, '')) = length(c.avant);
  IF n <> 4 THEN RAISE EXCEPTION 'v2_195 : % fiches sur 4 telles que relues, rien n''est écrit', n; END IF;
END $$;

CREATE TEMP TABLE _v2_195_autres ON COMMIT DROP AS
  SELECT md5(string_agg(md5(e::text), '' ORDER BY e.slug)) AS h FROM public.exercises e WHERE e.slug NOT IN (SELECT slug FROM _v2_195);
CREATE TEMP TABLE _v2_195_quatre ON COMMIT DROP AS
  SELECT e.slug, to_jsonb(e) - 'description' AS reste FROM public.exercises e WHERE e.slug IN (SELECT slug FROM _v2_195);

UPDATE public.exercises e SET description = replace(e.description, c.avant, c.apres) FROM _v2_195 c WHERE e.slug = c.slug;

-- Post-contrôles : quatre fiches changées, seulement leur description, aucune autre fiche, plus aucun de ces mots.
DO $$
DECLARE n int;
BEGIN
  SELECT count(*) INTO n FROM _v2_195 c JOIN public.exercises e USING (slug) JOIN _v2_195_quatre s USING (slug)
   WHERE position(c.apres IN e.description) > 0 AND position(c.avant IN e.description) = 0 AND to_jsonb(e) - 'description' = s.reste
     AND array_length(string_to_array(e.description, E'\n'), 1) >= 4;
  IF n <> 4 THEN RAISE EXCEPTION 'v2_195 : % fiches écrites sur 4', n; END IF;
  IF (SELECT h FROM _v2_195_autres) IS DISTINCT FROM
     (SELECT md5(string_agg(md5(e::text), '' ORDER BY e.slug)) FROM public.exercises e WHERE e.slug NOT IN (SELECT slug FROM _v2_195)) THEN
    RAISE EXCEPTION 'v2_195 : une autre fiche a bougé'; END IF;
  SELECT count(*) INTO n FROM public.exercises WHERE description ~* '(\mménag|fragil|\mpalier)';
  IF n <> 0 THEN RAISE EXCEPTION 'v2_195 : % fiches portent encore un de ces mots', n; END IF;
END $$;

COMMIT;
