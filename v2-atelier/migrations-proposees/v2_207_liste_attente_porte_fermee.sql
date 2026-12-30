-- v2_207 — LA LISTE D'ATTENTE, l'ancienne porte se ferme (specs/deltas/2026-12-30-liste-attente-anti-robot.md).
-- Retire aux visiteurs le droit d'appeler `liste_attente_inscrire` directement, sans anti-robot. `liste_attente_retirer` reste ouverte.
-- Aucune ligne touchée, ni DELETE, ni DROP, ni règle d'accès (RLS). Ordre : APRÈS la mise en ligne du code et une inscription vue passer par
-- `/api/liste`. Retour arrière, sans effet sur les inscrits : v2_207_retour_arriere.sql.
begin;
set local lock_timeout = '3s';
do $$ begin
  if to_regprocedure('public.liste_attente_inscrire_verifiee(text,uuid,text,text,text,text,text,boolean,text)') is null then raise exception 'v2_207 : v2_206 absente, plus personne ne pourrait s''inscrire'; end if;
end $$;
revoke all on function public.liste_attente_inscrire(uuid, text, text, text, text, text, boolean, text) from public, anon, authenticated;
do $$ begin
  if has_function_privilege('anon', 'public.liste_attente_inscrire(uuid,text,text,text,text,text,boolean,text)', 'execute')
     or has_function_privilege('authenticated', 'public.liste_attente_inscrire(uuid,text,text,text,text,text,boolean,text)', 'execute')
     or not has_function_privilege('anon', 'public.liste_attente_inscrire_verifiee(text,uuid,text,text,text,text,text,boolean,text)', 'execute')
     or not has_function_privilege('anon', 'public.liste_attente_retirer(uuid)', 'execute')
  then raise exception 'v2_207 : droits inattendus'; end if;
end $$;
commit;
