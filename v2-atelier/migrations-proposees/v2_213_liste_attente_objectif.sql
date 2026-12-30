-- v2_213 — LA LISTE D'ATTENTE demande AUSSI l'objectif (six questions). APPLIQUÉE le 30/12/2026 (relue par le coordinateur, oui d'Aurélien sur carte).
-- Pourquoi : choisir des testeurs variés. Sur 18 comptes, aucun n'a choisi « Force » seule ni « Calisthénie » (lu le 30/12).
--   1. une colonne `objectif`, facultative, aux clés du questionnaire de l'app ;
--   2. `outil` ne change pas : toujours demandé, toujours obligatoire (savoir d'avance qui peut essayer l'import Hevy ou Strong) ;
--   3. UNE fonction de plus, même nom que v2_206, avec `p_objectif`. Elle passe par `liste_attente_inscrire` (v2_200, inchangée : pièges, bornes, clé de l'écran).
-- L'ancienne fonction reste : la page d'aujourd'hui marche avant, pendant et après. Elle partira avec un prochain lot.
-- Ni DELETE, ni DROP, ni règle d'accès (RLS). Aucune ligne changée. Ordre : AVANT le code. Retour arrière : v2_213_retour_arriere.sql.
begin;
set local lock_timeout = '3s';
do $$ begin
  if to_regprocedure('public.liste_attente_inscrire_verifiee(text,uuid,text,text,text,text,text,boolean,text)') is null then raise exception 'v2_213 : v2_206 absente'; end if;
  if exists (select 1 from information_schema.columns where table_schema = 'public' and table_name = 'liste_attente' and column_name = 'objectif') then raise exception 'v2_213 : déjà appliquée'; end if;
end $$;

alter table public.liste_attente add column objectif text check (objectif in ('force', 'muscle', 'les_deux', 'calisthenie', 'forme'));

-- `p_objectif` sans valeur par défaut : un appel qui ne nomme pas `p_objectif` ne peut viser que l'ancienne fonction, jamais les deux.
create function public.liste_attente_inscrire_verifiee(p_secret text, p_cle uuid, p_email text, p_telephone text, p_depuis text, p_frequence text,
  p_outil text, p_objectif text, p_majeur boolean, p_piege text default '') returns void language plpgsql security definer set search_path = '' as $f$
begin
  if p_secret is null or p_secret is distinct from (select secret from public.push_config) then raise exception 'refuse'; end if;
  if p_objectif is null then raise exception 'refuse'; end if;   -- une page d'avant n'envoie pas l'objectif : elle passe par l'ancienne fonction
  perform public.liste_attente_inscrire(p_cle, p_email, p_telephone, p_depuis, p_frequence, p_outil, p_majeur, p_piege);
  if coalesce(p_piege, '') <> '' then return; end if;
  -- Sa ligne seulement : la clé de son écran ET son adresse.
  update public.liste_attente set objectif = p_objectif where cle = p_cle and email = lower(btrim(p_email));
end $f$;
revoke all on function public.liste_attente_inscrire_verifiee(text, uuid, text, text, text, text, text, text, boolean, text) from public, anon, authenticated;
grant execute on function public.liste_attente_inscrire_verifiee(text, uuid, text, text, text, text, text, text, boolean, text) to anon;

do $$ begin
  if not has_function_privilege('anon', 'public.liste_attente_inscrire_verifiee(text,uuid,text,text,text,text,text,text,boolean,text)', 'execute')
     or has_function_privilege('authenticated', 'public.liste_attente_inscrire_verifiee(text,uuid,text,text,text,text,text,text,boolean,text)', 'execute')
     or has_function_privilege('anon', 'public.liste_attente_inscrire(uuid,text,text,text,text,text,boolean,text)', 'execute')
     or has_table_privilege('anon', 'public.liste_attente', 'select,insert,update,delete')
     or has_table_privilege('authenticated', 'public.liste_attente', 'select,insert,update,delete')
  then raise exception 'v2_213 : droits inattendus'; end if;
end $$;
notify pgrst, 'reload schema';
commit;
