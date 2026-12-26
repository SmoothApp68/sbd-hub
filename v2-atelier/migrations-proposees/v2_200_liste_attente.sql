-- v2_200 — LA LISTE D'ATTENTE des futurs testeurs (specs/deltas/2026-12-26-liste-attente.md).
-- Ajoute UNE table, DEUX fonctions et UNE tâche quotidienne. Aucune donnée existante touchée.
-- La table a les règles d'accès activées SANS AUCUNE règle : personne ne la lit ni ne l'écrit, sauf les deux fonctions.
-- ⚠️ EFFACEMENTS (DELETE), dans cette seule table : la personne qui corrige ou retire SON inscription (par la clé de son écran), et la
-- tâche quotidienne qui efface les inscriptions de plus de 12 mois, même si plus personne ne s'inscrit.
-- Ordre : la base d'abord, le code ensuite. Retour arrière : v2_200_retour_arriere.sql.
do $$ begin
  if to_regclass('public.liste_attente') is not null then raise exception 'v2_200 : déjà appliquée'; end if;
  if to_regprocedure('cron.schedule(text,text,text)') is null then raise exception 'v2_200 : pg_cron absent, la purge des 12 mois ne tournerait pas'; end if;
end $$;

begin;
set local lock_timeout = '3s';

create table public.liste_attente (
  email text primary key check (email = lower(email) and length(email) between 6 and 254 and email ~ '^[^@[:space:]]+@[^@[:space:]]+\.[^@[:space:]]+$'),
  cle uuid not null unique,
  telephone text not null check (telephone in ('android', 'iphone')),
  depuis text not null check (depuis in ('commence', 'moins_1_an', '1_a_3_ans', '3_a_5_ans', 'plus_5_ans')),
  frequence text not null check (frequence in ('1', '2', '3', '4_et_plus')),
  outil text not null check (outil in ('aucun', 'papier', 'hevy_strong', 'autre')),
  majeur boolean not null check (majeur),
  cree_a timestamptz not null default now()
);
alter table public.liste_attente enable row level security;
revoke all on public.liste_attente from public, anon, authenticated;

create function public.liste_attente_inscrire(p_cle uuid, p_email text, p_telephone text, p_depuis text, p_frequence text, p_outil text,
  p_majeur boolean, p_piege text default '') returns void language plpgsql security definer set search_path = '' as $f$
declare v_email text := lower(btrim(p_email));
begin
  if coalesce(p_piege, '') <> '' then return; end if;   -- un robot : on ne lui dit rien
  -- La correction : même écran, autre adresse. Seule SA ligne (sa clé) peut partir.
  delete from public.liste_attente where cle = p_cle and email <> v_email;
  -- Deux bornes contre une inondation (l'écran n'a pas de test anti-robot). Seule la mise à jour de sa propre ligne y échappe : une
  -- adresse inscrite par quelqu'un d'autre répond comme une neuve, même liste pleine.
  if not exists (select 1 from public.liste_attente where email = v_email and cle = p_cle) then
    if (select count(*) from public.liste_attente) >= 5000 then raise exception 'liste_pleine'; end if;
    if (select count(*) from public.liste_attente where cree_a > now() - interval '1 hour') >= 500 then raise exception 'liste_trop_vite'; end if;
  end if;
  -- Une adresse déjà inscrite ne change QUE depuis l'écran qui l'a inscrite (même clé). Sinon rien ne bouge, et la réponse est la
  -- même : connaître une adresse ne permet ni de la modifier, ni de la retirer, ni de savoir qu'elle est là.
  insert into public.liste_attente (email, cle, telephone, depuis, frequence, outil, majeur)
  values (v_email, p_cle, p_telephone, p_depuis, p_frequence, p_outil, p_majeur)
  on conflict (email) do update set telephone = excluded.telephone, depuis = excluded.depuis,
    frequence = excluded.frequence, outil = excluded.outil
    where liste_attente.cle = excluded.cle;
end $f$;

create function public.liste_attente_retirer(p_cle uuid) returns void language sql security definer set search_path = '' as $f$
  delete from public.liste_attente where cle = p_cle;
$f$;

revoke all on function public.liste_attente_inscrire(uuid, text, text, text, text, text, boolean, text) from public, anon, authenticated;
revoke all on function public.liste_attente_retirer(uuid) from public, anon, authenticated;
grant execute on function public.liste_attente_inscrire(uuid, text, text, text, text, text, boolean, text) to anon, authenticated;
grant execute on function public.liste_attente_retirer(uuid) to anon, authenticated;

-- La purge des 12 mois, chaque nuit (elle ne dépend d'aucune inscription).
select cron.schedule('liste-attente-purge', '41 3 * * *', $$ delete from public.liste_attente where cree_a < now() - interval '12 months' $$);

do $$ begin
  if not (select relrowsecurity from pg_class where oid = 'public.liste_attente'::regclass)
     or has_table_privilege('anon', 'public.liste_attente', 'select,insert,update,delete')
     or has_table_privilege('authenticated', 'public.liste_attente', 'select,insert,update,delete')
  then raise exception 'v2_200 : la table est ouverte'; end if;
end $$;
commit;
