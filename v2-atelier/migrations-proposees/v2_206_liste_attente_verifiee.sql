-- v2_206 — LA LISTE D'ATTENTE, la porte vérifiée (specs/deltas/2026-12-30-liste-attente-anti-robot.md).
-- Ajoute UNE fonction : elle inscrit comme `liste_attente_inscrire` (v2_200, inchangée), pour qui porte le secret des ponts (`push_config`).
-- Aucune ligne touchée, ni DELETE, ni DROP, ni règle d'accès (RLS). Ordre : AVANT le code. L'ancienne porte reste ouverte jusqu'à v2_207.
-- Retour arrière : v2_206_retour_arriere.sql.
begin;
set local lock_timeout = '3s';
do $$ begin
  if to_regprocedure('public.liste_attente_inscrire_verifiee(text,uuid,text,text,text,text,text,boolean,text)') is not null then raise exception 'v2_206 : déjà appliquée'; end if;
  if to_regprocedure('public.liste_attente_inscrire(uuid,text,text,text,text,text,boolean,text)') is null then raise exception 'v2_206 : v2_200 absente'; end if;
  if coalesce((select length(secret) from public.push_config), 0) < 16 then raise exception 'v2_206 : pas de secret des ponts'; end if;
end $$;

create function public.liste_attente_inscrire_verifiee(p_secret text, p_cle uuid, p_email text, p_telephone text, p_depuis text, p_frequence text,
  p_outil text, p_majeur boolean, p_piege text default '') returns void language plpgsql security definer set search_path = '' as $f$
begin
  if p_secret is null or p_secret is distinct from (select secret from public.push_config) then raise exception 'refuse'; end if;
  perform public.liste_attente_inscrire(p_cle, p_email, p_telephone, p_depuis, p_frequence, p_outil, p_majeur, p_piege);
end $f$;
revoke all on function public.liste_attente_inscrire_verifiee(text, uuid, text, text, text, text, text, boolean, text) from public, anon, authenticated;
grant execute on function public.liste_attente_inscrire_verifiee(text, uuid, text, text, text, text, text, boolean, text) to anon;

do $$ begin
  if not has_function_privilege('anon', 'public.liste_attente_inscrire_verifiee(text,uuid,text,text,text,text,text,boolean,text)', 'execute')
     or has_function_privilege('authenticated', 'public.liste_attente_inscrire_verifiee(text,uuid,text,text,text,text,text,boolean,text)', 'execute')
     or has_table_privilege('anon', 'public.push_config', 'select')
  then raise exception 'v2_206 : droits inattendus'; end if;
end $$;
commit;
