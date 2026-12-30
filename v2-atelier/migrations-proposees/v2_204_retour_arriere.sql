-- Retour arrière de v2_204. Sans danger pour l'app : elle relit alors une séance à la fois. Aucune donnée touchée. DROP : au propriétaire.
DROP FUNCTION IF EXISTS public.social_records_seances(uuid[]);
DROP FUNCTION IF EXISTS public.guilde_records_seances(uuid[]);
