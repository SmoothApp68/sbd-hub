-- Retour arrière de v2_193 (efface les rattachements et les salles ajoutées ; les séances gardent leur texte). DROP : Aurélien d'abord.
BEGIN;
SET LOCAL lock_timeout = '5s';
DROP FUNCTION IF EXISTS public.social_salles(uuid[]), public.salle_signaler(uuid, text), public.salle_retirer(uuid), public.salle_ajouter(text, text), public.salles_liste();
DO $$ BEGIN
  EXECUTE regexp_replace(pg_get_functiondef('public.mes_autres_donnees()'::regprocedure), '''salles_perso'', \(.*''erreurs_client'', \(', '''erreurs_client'', (');
END $$;
DROP TABLE IF EXISTS public.salles_signalements, public.salles_perso, public.salles_ajoutees;
DROP FUNCTION IF EXISTS public.salle_est_une_adresse(text), public.salle_pliee(text);
COMMIT;
