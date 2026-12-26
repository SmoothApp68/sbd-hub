-- v2_199 — LA LISTE D'ATTENTE des futurs testeurs (specs/deltas/2026-12-26-liste-attente.md).
-- Ajoute UNE table et DEUX fonctions. Aucune donnée existante touchée.
-- La table a les règles d'accès activées SANS AUCUNE règle : personne ne la lit ni ne l'écrit, sauf les deux fonctions.
-- ⚠️ Les fonctions EFFACENT des lignes de cette seule table : l'inscription à corriger ou à retirer (par son cle), et celles de plus de 12 mois.
-- Ordre : la base d'abord, le code ensuite. Retour arrière : v2_199_retour_arriere.sql.
do $$ begin
  if to_regclass('public.liste_attente') is not null then raise exception 'v2_199 : déjà appliquée'; end if;
end $$;

begin;
set local lock_timeout = '3s';

create table public.liste_attente (
  email text primary key check (email = lower(email) and length(email) between 6 and 254 and email ~ '^[^@[:space:]]+@[^@[:space:]]+\.[^@[:space:]]+$'),
  cle uuid not null unique,
  telephone text not null check (length(telephone) between 1 and 20),
  depuis text not null check (length(depuis) between 1 and 20),
  frequence text not null check (length(frequence) between 1 and 20),
  outil text not null check (length(outil) between 1 and 20),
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
  delete from public.liste_attente where cree_a < now() - interval '12 months';
  -- La correction : même écran, autre adresse.
  delete from public.liste_attente where cle = p_cle and email <> v_email;
  -- Deux bornes contre une inondation (l'écran n'a pas de test anti-robot).
  if not exists (select 1 from public.liste_attente where email = v_email)
     and ((select count(*) from public.liste_attente where cree_a > now() - interval '1 hour') >= 60
       or (select count(*) from public.liste_attente) >= 2000) then
    raise exception 'liste_pleine';
  end if;
  -- Une adresse déjà inscrite répond exactement comme une neuve : on n'apprend pas qui est sur la liste.
  insert into public.liste_attente (email, cle, telephone, depuis, frequence, outil, majeur)
  values (v_email, p_cle, p_telephone, p_depuis, p_frequence, p_outil, p_majeur)
  on conflict (email) do update set cle = excluded.cle, telephone = excluded.telephone, depuis = excluded.depuis,
    frequence = excluded.frequence, outil = excluded.outil;
end $f$;

create function public.liste_attente_retirer(p_cle uuid) returns void language sql security definer set search_path = '' as $f$
  delete from public.liste_attente where cle = p_cle;
$f$;

revoke all on function public.liste_attente_inscrire(uuid, text, text, text, text, text, boolean, text) from public, anon, authenticated;
revoke all on function public.liste_attente_retirer(uuid) from public, anon, authenticated;
grant execute on function public.liste_attente_inscrire(uuid, text, text, text, text, text, boolean, text) to anon, authenticated;
grant execute on function public.liste_attente_retirer(uuid) to anon, authenticated;

do $$ begin
  if not (select relrowsecurity from pg_class where oid = 'public.liste_attente'::regclass)
     or has_table_privilege('anon', 'public.liste_attente', 'select,insert,update,delete')
     or has_table_privilege('authenticated', 'public.liste_attente', 'select,insert,update,delete')
  then raise exception 'v2_199 : la table est ouverte'; end if;
end $$;
commit;
