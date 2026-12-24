-- Retour arrière de v2_194. Il EFFACE ce que chacun a gagné (DROP TABLE) : c'est à Aurélien de le décider, et rien ne presse, la table ne gêne personne.
-- Avant : plus aucune version installée ne doit écrire dans la table. Une version de l'app qui ne la connaît plus garderait ses envois « refusés » pour toujours
-- (`TH001`, `PGRST205`) : la version qui retire les écrans garde donc la branche de la file, et la fait jeter ces envois.
BEGIN;
SET LOCAL lock_timeout = '5s';
DO $$
DECLARE d text := pg_get_functiondef('public.mes_autres_donnees()'::regprocedure);
BEGIN
  EXECUTE regexp_replace(d, '\n\s*''insolites'', \(SELECT [^\n]*', '');
  IF position('public.insolites' IN pg_get_functiondef('public.mes_autres_donnees()'::regprocedure)) > 0 THEN RAISE EXCEPTION 'v2_194 : la fonction lit encore la table'; END IF;
END $$;
DROP TABLE public.insolites;
COMMIT;
