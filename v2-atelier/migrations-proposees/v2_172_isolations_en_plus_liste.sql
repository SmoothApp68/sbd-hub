-- v2_172 — « Des exercices en plus ? » : la colonne profiles.isolations_en_plus porte la LISTE choisie (jsonb), une seule source.
-- NULL = pas répondu ; [] = aucun ; ["arriere","abdos"] = les exercices choisis (clés connues seulement).
-- Elle était text oui/non (v2_171, posée ce matin, vide partout) : « oui/non » se déduisait de la liste et pouvait la contredire.
-- Aucun DELETE, aucun DROP de donnée, aucun RLS.

-- Contrôle AVANT : aucune valeur remplie, sinon ARRÊT (rien n'est modifié).
do $$
declare n int;
begin
  select count(*) into n from public.profiles where isolations_en_plus is not null;
  if n <> 0 then raise exception 'arrêt : % valeur(s) déjà remplie(s) dans isolations_en_plus', n; end if;
end $$;

alter table public.profiles drop constraint if exists profiles_isolations_en_plus_ok;
alter table public.profiles alter column isolations_en_plus type jsonb using null;
alter table public.profiles add constraint profiles_isolations_en_plus_ok
  check (isolations_en_plus is null or (jsonb_typeof(isolations_en_plus) = 'array'
         and isolations_en_plus <@ '["abdos","avant_bras","trapezes","arriere"]'::jsonb));

-- Contrôle APRÈS : jsonb, 16 profils, 0 valeur remplie.
select (select data_type from information_schema.columns where table_schema='public' and table_name='profiles' and column_name='isolations_en_plus') as type_attendu_jsonb,
       (select count(*) from public.profiles) as profils,
       (select count(*) from public.profiles where isolations_en_plus is not null) as non_nuls_attendu_0;
