-- Retour arrière de v2_213. Remettre d'abord le code d'avant (fonction /api/liste), sinon plus personne ne pourrait s'inscrire.
-- ⚠️ DROP de la seule fonction ajoutée. La colonne `objectif` RESTE : la retirer effacerait des réponses.
begin;
set local lock_timeout = '3s';
drop function public.liste_attente_inscrire_verifiee(text, uuid, text, text, text, text, text, text, boolean, text);
notify pgrst, 'reload schema';
commit;
