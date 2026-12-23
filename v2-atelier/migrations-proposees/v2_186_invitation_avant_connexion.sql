-- v2_186 — Un lien d'invitation ouvert sans être connecté dit qui invite. ADDITIVE : une fonction de lecture, aucune donnée touchée.
-- Le jeton fait 128 bits (il ne se devine pas). Sans session, la base ne rend que le pseudo, et seulement si le lien est encore bon :
-- un lien servi, retiré ou expiré ne dit plus rien à un inconnu. Avec une session, rien ne change.
BEGIN;
SET LOCAL lock_timeout = '3s';
DO $$ BEGIN
  IF (SELECT md5(regexp_replace(prosrc, '\s+', ' ', 'g')) FROM pg_proc WHERE oid = 'public.invitation_lire(text)'::regprocedure) <> '99a8e13c101bc7469290fcd71d6968ac' THEN
    RAISE EXCEPTION 'invitation_lire a changé, relire la migration'; END IF;
END $$;

CREATE OR REPLACE FUNCTION public.invitation_lire(p_code text) RETURNS TABLE(pseudo text, valide boolean)
 LANGUAGE sql STABLE SECURITY DEFINER SET search_path TO 'public'
AS $function$
  SELECT x.pseudo, x.valide FROM (
    SELECT p.username AS pseudo,
      (p.deleted_at IS NULL AND i.auteur IS DISTINCT FROM auth.uid() AND NOT social_bloque(auth.uid(), i.auteur)
         AND ((NOT i.revoque AND i.utilise_par IS NULL AND i.expire_le > now())
           OR EXISTS (SELECT 1 FROM abonnements a WHERE i.utilise_par = auth.uid() AND a.suiveur = auth.uid() AND a.suivi = i.auteur))) AS valide
    FROM invitations i JOIN profiles p ON p.id = i.auteur WHERE i.jeton = p_code) x
  WHERE auth.uid() IS NOT NULL OR x.valide $function$;
GRANT EXECUTE ON FUNCTION public.invitation_lire(text) TO anon;

DO $$ BEGIN
  IF NOT has_function_privilege('anon', 'public.invitation_lire(text)', 'EXECUTE') OR has_function_privilege('anon', 'public.invitation_utiliser(text,text)', 'EXECUTE')
     OR has_function_privilege('anon', 'public.invitation_creer()', 'EXECUTE') THEN RAISE EXCEPTION 'après : droits inattendus'; END IF;
END $$;
COMMIT;
