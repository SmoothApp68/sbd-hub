-- v2_168 — la réserve FINE pendant la recherche de charge (23/12/2026, décision d'Aurélien, coach en direct PR 3).
-- Pendant le calage, la question « Il t'en restait combien ? » a six réponses : 0 · 1 · 2 · 3-5 · 6-9 · 10 ou +.
-- `reste_3_plus` GARDE son sens (« 3 ou plus, peut-être 10 ») pour l'historique et les séries hors recherche.
-- Trois valeurs de plus : `reste_3_5`, `reste_6_9`, `reste_10_plus`. Cette migration ÉLARGIT seulement la contrainte : aucune donnée n'est touchée.
-- Autres validateurs de `ressenti` cherchés en base le 23/12/2026 (fonctions, vues, déclencheurs, autres contraintes) : AUCUN
-- (seule `sets_ressenti_ok` ; le texte de `predictions_refuse_modification` ne contient `reste_` que dans un commentaire).
-- À lancer par Claude.ai AVANT la fusion du code qui écrit ces valeurs. Une transaction : un contrôle qui échoue annule tout.
BEGIN;
SET LOCAL lock_timeout = '5s';   -- une requête longue en cours fait échouer la migration proprement au lieu de bloquer les écritures de séries derrière le verrou
DO $$
DECLARE n_avant bigint; n_hors bigint;
BEGIN
  SELECT count(*) INTO n_avant FROM public.sets;
  SELECT count(*) INTO n_hors FROM public.sets WHERE ressenti IS NOT NULL AND ressenti NOT IN ('reste_3_plus', 'reste_2', 'reste_1', 'reste_0');
  IF n_hors <> 0 THEN RAISE EXCEPTION 'v2_168 : % séries ont un ressenti hors des quatre valeurs connues', n_hors; END IF;
  PERFORM set_config('th.v2_168_n', n_avant::text, true);
END $$;

ALTER TABLE public.sets DROP CONSTRAINT IF EXISTS sets_ressenti_ok;
ALTER TABLE public.sets ADD CONSTRAINT sets_ressenti_ok CHECK (
  ressenti IS NULL OR ressenti = ANY (ARRAY['reste_3_plus', 'reste_2', 'reste_1', 'reste_0', 'reste_3_5', 'reste_6_9', 'reste_10_plus'])
);

DO $$
DECLARE def text; n_apres bigint;
BEGIN
  SELECT pg_get_constraintdef(oid) INTO def FROM pg_constraint WHERE conrelid = 'public.sets'::regclass AND conname = 'sets_ressenti_ok';
  IF def IS NULL OR def NOT LIKE '%reste_3_5%' OR def NOT LIKE '%reste_6_9%' OR def NOT LIKE '%reste_10_plus%' OR def NOT LIKE '%reste_3_plus%' THEN
    RAISE EXCEPTION 'v2_168 : la contrainte refaite est incomplète : %', def;
  END IF;
  SELECT count(*) INTO n_apres FROM public.sets;
  IF n_apres::text <> current_setting('th.v2_168_n') THEN RAISE EXCEPTION 'v2_168 : le nombre de séries a changé'; END IF;
END $$;
COMMIT;
