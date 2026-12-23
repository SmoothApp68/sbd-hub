-- v2_171 — « Des exercices en plus ? » : le choix de la personne, une colonne FACULTATIVE sur profiles (modèle : volume_programme, v2 du 13/12/2026).
-- NULL = pas répondu (le coach lit sa propre reco selon le profil). 'oui' = la personne veut les exercices en plus que le coach propose ;
-- 'non' = elle n'en veut pas. Aucune donnée existante n'est touchée. Aucun DELETE, aucun DROP, aucun RLS.

-- Contrôle AVANT : la colonne n'existe pas, le nombre de profils est noté.
select (select count(*) from information_schema.columns where table_schema='public' and table_name='profiles' and column_name='isolations_en_plus') as colonne_deja_la,
       (select count(*) from public.profiles) as profils_avant;

alter table public.profiles add column if not exists isolations_en_plus text null;
alter table public.profiles drop constraint if exists profiles_isolations_en_plus_ok;
alter table public.profiles add constraint profiles_isolations_en_plus_ok
  check (isolations_en_plus is null or isolations_en_plus = any (array['oui','non']));

-- Contrôle APRÈS : la colonne existe, tout est NULL, le nombre de profils n'a pas bougé.
select (select count(*) from information_schema.columns where table_schema='public' and table_name='profiles' and column_name='isolations_en_plus') as colonne_la,
       (select count(*) from public.profiles) as profils_apres,
       (select count(*) from public.profiles where isolations_en_plus is not null) as non_nuls_attendu_0;
