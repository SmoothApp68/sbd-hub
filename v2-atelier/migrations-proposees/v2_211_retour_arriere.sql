-- Retour de v2_211. ⚠️ Les DROP sont à Aurélien. À ne passer QUE si le code de « Mon exercice » n'est plus en ligne : l'app lit `ressemble_a`,
-- et sans elle le catalogue ne se lirait plus. Les exercices ajoutés restent (leurs séries les citent) ; seul « il ressemble à » se perd.
-- Le corps d'avant de `social_decouvrir` : celui de v2_209 (`'nom', coalesce(e.nom, x.slug)`), à rejouer depuis son fichier.
BEGIN;
SET LOCAL lock_timeout = '5s';
DROP FUNCTION IF EXISTS public.exercices_a_trier();
ALTER TABLE public.exercises DROP COLUMN IF EXISTS officiel_reponse, DROP COLUMN IF EXISTS officiel_propose, DROP COLUMN IF EXISTS tri, DROP COLUMN IF EXISTS ressemble_a;
COMMIT;
