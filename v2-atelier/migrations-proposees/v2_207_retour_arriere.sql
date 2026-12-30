-- Retour arrière de v2_207 : l'ancienne porte, sans anti-robot, se rouvre. À jouer seul si les inscriptions n'entrent plus, puis remettre l'ancien code.
grant execute on function public.liste_attente_inscrire(uuid, text, text, text, text, text, boolean, text) to anon, authenticated;
