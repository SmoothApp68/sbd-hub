-- v2_163 — la lecture des commentaires rend aussi les pseudos (profiles ne se lit que pour soi) ; ajout seulement.
CREATE FUNCTION public.commentaires_seance(p_session uuid) RETURNS TABLE(
  id uuid, auteur uuid, pseudo text, parent_id uuid, repond_a_pseudo text, texte text, supprime boolean, cree_le timestamptz, mien boolean)
LANGUAGE sql STABLE SECURITY DEFINER SET search_path = public AS $f$
  SELECT c.id, c.auteur, p.username, c.parent_id, pr.username, c.texte, c.supprime, c.cree_le, (c.auteur = auth.uid())
  FROM commentaires c JOIN profiles p ON p.id = c.auteur LEFT JOIN profiles pr ON pr.id = c.repond_a
  WHERE c.session_id = p_session AND social_peut_voir_seance(p_session) AND NOT social_bloque(auth.uid(), c.auteur)
  ORDER BY c.cree_le $f$;
REVOKE ALL ON FUNCTION public.commentaires_seance(uuid) FROM PUBLIC, anon;
GRANT EXECUTE ON FUNCTION public.commentaires_seance(uuid) TO authenticated;
