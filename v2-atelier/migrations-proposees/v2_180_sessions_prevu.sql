-- v2_180 (23/12/2026, relecture complète FAI-3) — ce que la routine prévoyait quand la séance a commencé.
-- `[{ slug, n }]` (séries de musculation), écrit une fois par l'app au démarrage ; NULL = séance vide, importée, ou d'avant cette colonne.
-- ADDITIVE : une colonne facultative, aucune ligne touchée. À passer AVANT l'app. Aucun DELETE, aucun DROP de donnée, aucun RLS.

-- Contrôle AVANT.
select (select count(*) from information_schema.columns where table_schema='public' and table_name='sessions' and column_name='prevu') as colonne_deja_la,
       (select count(*) from public.sessions) as seances_avant;

alter table public.sessions add column if not exists prevu jsonb null;
alter table public.sessions add constraint sessions_prevu_tableau check (prevu is null or jsonb_typeof(prevu) = 'array');
comment on column public.sessions.prevu is 'v2_180 : ce que la routine prévoyait au démarrage, [{slug, n}] séries de musculation. NULL = séance vide, importée ou antérieure.';
notify pgrst, 'reload schema';

-- Contrôle APRÈS : la colonne est là, tout est NULL, le nombre de séances n'a pas bougé.
select (select count(*) from information_schema.columns where table_schema='public' and table_name='sessions' and column_name='prevu') as colonne_la,
       (select count(*) from public.sessions) as seances_apres,
       (select count(*) from public.sessions where prevu is not null) as non_nuls_attendu_0;
