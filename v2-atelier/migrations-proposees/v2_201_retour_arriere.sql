-- Retour en arrière de v2_201 : l'échelle est retirée des trois fiches d'avant ; les quatre nouvelles sont DÉSACTIVÉES, jamais supprimées (une séance peut déjà les porter).
BEGIN;
SET LOCAL lock_timeout = '5s';
UPDATE public.exercises SET echelle = NULL, echelle_rang = NULL, echelle_seuil_s = NULL WHERE echelle IN ('planche','planche_laterale');
UPDATE public.exercises SET actif = false WHERE slug IN ('planche_mains_surelevees','planche_genoux','gainage_coudes_en_avant','planche_laterale_jambe_levee');
COMMIT;
