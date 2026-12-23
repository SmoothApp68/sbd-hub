-- v2_173 — « Enchaîner des exercices ? » : la colonne profiles.supersets porte le choix et les paires refusées (jsonb), une seule source.
-- NULL = pas répondu. Sinon un objet : { "choix": "oui" | "non", "refus": [["slug_a","slug_b", "raison"?], ...] }
--   · "refus" : les paires que la personne a séparées, par les DEUX slugs (jamais le nom de la séance, qui se renomme) ; "raison" facultative :
--     "pas_envie" ou "trop_loin" ; au plus 40 paires.
-- Aucun DELETE, aucun DROP de donnée, aucun RLS.

-- Contrôle AVANT : la colonne n'existe pas encore ; sinon ARRÊT.
do $$
begin
  if exists (select 1 from information_schema.columns where table_schema='public' and table_name='profiles' and column_name='supersets') then
    raise exception 'arrêt : profiles.supersets existe déjà';
  end if;
end $$;

alter table public.profiles add column supersets jsonb;
alter table public.profiles add constraint profiles_supersets_ok
  check (supersets is null or (jsonb_typeof(supersets) = 'object'
         and (supersets - 'choix' - 'refus') = '{}'::jsonb
         and coalesce(supersets->>'choix' in ('oui','non'), false)
         and (not (supersets ? 'refus') or (jsonb_typeof(supersets->'refus') = 'array' and jsonb_array_length(supersets->'refus') <= 40))));

-- Contrôle APRÈS : jsonb, 0 valeur remplie.
select (select data_type from information_schema.columns where table_schema='public' and table_name='profiles' and column_name='supersets') as type_attendu_jsonb,
       (select count(*) from public.profiles where supersets is not null) as non_nuls_attendu_0;
