-- v2_164 — correctif de v2_162 : la politique de lecture de `commentaires` appelait `social_bloque`, que le rôle « authenticated »
-- n'a pas le droit d'exécuter (permission denied, constaté le 20/12/2026 par un essai sous ce rôle). La lecture directe échouait donc
-- (fermée, jamais ouverte) ; l'app lit par `commentaires_seance` (v2_163), qui était juste. On passe par une fonction qui s'exécute
-- avec les droits de son propriétaire, comme `social_peut_voir_seance`.
CREATE FUNCTION public.commentaire_visible(p_session uuid, p_auteur uuid) RETURNS boolean
LANGUAGE sql STABLE SECURITY DEFINER SET search_path = public AS $f$
  SELECT social_peut_voir_seance(p_session) AND NOT social_bloque(auth.uid(), p_auteur) $f$;
REVOKE ALL ON FUNCTION public.commentaire_visible(uuid, uuid) FROM PUBLIC, anon;
GRANT EXECUTE ON FUNCTION public.commentaire_visible(uuid, uuid) TO authenticated;
DROP POLICY commentaires_lecture ON public.commentaires;
CREATE POLICY commentaires_lecture ON public.commentaires FOR SELECT USING (commentaire_visible(session_id, auteur));
