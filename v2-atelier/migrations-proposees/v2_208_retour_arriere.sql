-- Retour arrière de v2_208 : le déclencheur et sa fonction partent (deux DROP, aucune donnée). Un lien arrêté entre-temps le reste.
BEGIN;
SET LOCAL lock_timeout = '3s';
DROP TRIGGER invitation_servie_reste_servie ON public.invitations;
DROP FUNCTION public.invitation_servie_reste_servie();
COMMIT;
