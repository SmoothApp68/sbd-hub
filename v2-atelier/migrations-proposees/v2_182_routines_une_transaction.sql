-- v2_182 — UNE ROUTINE S'ÉCRIT EN UNE SEULE FOIS (23/12/2026, relecture GEN-1, GEN-2, GEN-3, GEN-6, DON-7, APP3-6)
--
-- Avant : supprimer les exercices retirés, déplacer, insérer, puis remplacer les séries exercice par exercice, chaque étape dans sa
-- propre requête. Une coupure au milieu laissait en base des exercices sans série, et deux appareils s'écrasaient l'un l'autre.
-- Après : trois fonctions, chacune une transaction. Aucune table ni aucune donnée ne change ici.
--
-- SECURITY INVOKER : les règles d'accès des trois tables s'appliquent (chacun ses routines), rien n'est contourné.
-- ADDITIVE : à passer AVANT l'app ; l'app d'avant n'appelle pas ces fonctions. Retour en arrière : supprimer les trois fonctions.

-- Contrôle AVANT (attendu : 0 fonction ; noter les trois comptes).
select (select count(*) from pg_proc where pronamespace = 'public'::regnamespace and proname in ('routine_etat', 'routine_enregistrer', 'routines_ranger')) as fonctions_attendu_0,
       (select count(*) from public.routines) as routines, (select count(*) from public.routine_exercises) as exercices, (select count(*) from public.routine_sets) as series;

begin;

-- L'état d'une routine, et sa VERSION : l'empreinte de ses exercices et de leurs séries. Pas `modifiee_a` : les versions d'avant de l'app
-- ne la tiennent pas à jour quand un exercice change. `null` : cette routine n'existe pas (ou plus).
create or replace function public.routine_etat(p_id uuid)
returns jsonb language sql stable security invoker set search_path = public, pg_temp as $$
  select jsonb_build_object(
    'routine', to_jsonb(r) || jsonb_build_object('routine_exercises', x.exos),
    'version', md5(x.exos::text))
  from routines r
  cross join lateral (
    select coalesce(jsonb_agg(to_jsonb(e) || jsonb_build_object('routine_sets', (
        select coalesce(jsonb_agg(to_jsonb(s) order by s.rang, s.id), '[]'::jsonb)
        from routine_sets s where s.routine_exercise_id = e.id)) order by e.rang), '[]'::jsonb) as exos
    from routine_exercises e where e.routine_id = r.id) x
  where r.id = p_id;
$$;

-- Écrit la routine ENTIÈRE, ou rien.
--   p_champs     : `nom`, `dossier`, `jours` ; seules les clés présentes s'écrivent. Les autres colonnes (`note`, `archivee_a`, `rang`,
--                  `created_at`) ne bougent jamais ici ; `modifiee_a` prend l'heure de l'écriture.
--   p_exercices  : la liste complète, dans l'ordre (la place dans la liste est le rang). Chaque exercice porte son `id`, fabriqué par
--                  l'app. `series` absente : les séries en base restent telles quelles. Une clé absente garde la valeur en base.
--                  NULL : les exercices ne changent pas.
--   p_version    : celle que `routine_etat` a rendue. La base a bougé depuis : rien n'est écrit, `conflit` rend le nouvel état.
--   p_creer      : la routine peut ne pas exister encore. Rejouée après une réponse perdue, elle retrouve la même (même `p_id`).
-- Rend `{absente: true}`, `{conflit: true, etat}` ou `{etat}`.
create or replace function public.routine_enregistrer(
  p_id uuid, p_champs jsonb, p_exercices jsonb, p_version text default null, p_creer boolean default false)
returns jsonb language plpgsql security invoker set search_path = public, pg_temp as $$
declare
  moi uuid := auth.uid();
  etat jsonb;
begin
  if moi is null then raise exception 'session absente' using errcode = '42501'; end if;

  perform 1 from routines where id = p_id for update;
  if not found then
    if not p_creer then return jsonb_build_object('absente', true); end if;
    -- Le rang suivant se lit EN BASE, un écrivain à la fois : calculé par l'app, il se prenait sur une liste peut-être périmée.
    perform pg_advisory_xact_lock(hashtextextended('routines:' || moi::text, 0));
    insert into routines (id, user_id, nom, dossier, jours, rang)
    values (p_id, moi, p_champs->>'nom', p_champs->>'dossier',
      case when jsonb_typeof(p_champs->'jours') = 'array'
        then array(select v::smallint from jsonb_array_elements_text(p_champs->'jours') v) end,
      (select coalesce(max(rang), -1) + 1 from routines where user_id = moi and archivee_a is null));
  elsif p_version is not null then
    etat := routine_etat(p_id);
    if etat->>'version' is distinct from p_version then
      return jsonb_build_object('conflit', true, 'etat', etat);
    end if;
  end if;

  update routines set
    nom = case when p_champs ? 'nom' then p_champs->>'nom' else nom end,
    dossier = case when p_champs ? 'dossier' then p_champs->>'dossier' else dossier end,
    jours = case when p_champs ? 'jours' then case when jsonb_typeof(p_champs->'jours') = 'array'
      then array(select v::smallint from jsonb_array_elements_text(p_champs->'jours') v) end else jours end,
    modifiee_a = now()
  where id = p_id;

  if p_exercices is not null then
    delete from routine_exercises e where e.routine_id = p_id
      and not exists (select 1 from jsonb_array_elements(p_exercices) v where (v->>'id')::uuid = e.id);
    -- `routine_exos_rang_uniq` n'attend pas la fin de la transaction : tout passe d'abord sur des rangs libres.
    update routine_exercises set rang = rang + 1000000 where routine_id = p_id;

    insert into routine_exercises as e (id, routine_id, rang, exercise_slug, repos_cible_s, groupe_superset, note, zone, chauffes_du_coach)
    select (v->>'id')::uuid, p_id, (o - 1)::integer, v->>'exercise_slug', (v->>'repos_cible_s')::integer,
      (v->>'groupe_superset')::integer, v->>'note', v->>'zone', (v->>'chauffes_du_coach')::boolean
    from jsonb_array_elements(p_exercices) with ordinality t(v, o)
    where not exists (select 1 from routine_exercises d where d.id = (v->>'id')::uuid and d.routine_id = p_id);

    update routine_exercises e set
      rang = (t.o - 1)::integer,
      exercise_slug = coalesce(t.v->>'exercise_slug', e.exercise_slug),
      repos_cible_s = case when t.v ? 'repos_cible_s' then (t.v->>'repos_cible_s')::integer else e.repos_cible_s end,
      groupe_superset = case when t.v ? 'groupe_superset' then (t.v->>'groupe_superset')::integer else e.groupe_superset end,
      note = case when t.v ? 'note' then t.v->>'note' else e.note end,
      zone = case when t.v ? 'zone' then t.v->>'zone' else e.zone end,
      chauffes_du_coach = case when t.v ? 'chauffes_du_coach' then (t.v->>'chauffes_du_coach')::boolean else e.chauffes_du_coach end
    from jsonb_array_elements(p_exercices) with ordinality t(v, o)
    where e.id = (t.v->>'id')::uuid and e.routine_id = p_id;

    -- Les séries se mettent à jour SUR PLACE, par rang : une colonne que l'app n'envoie pas (`au_max`) garde sa valeur.
    delete from routine_sets s using jsonb_array_elements(p_exercices) v
    where s.routine_exercise_id = (v->>'id')::uuid and jsonb_typeof(v->'series') = 'array' and s.rang > jsonb_array_length(v->'series');
    update routine_sets s set
      type_serie = coalesce(x.s->>'type_serie', 'travail'), reps_visees = (x.s->>'reps_visees')::integer,
      charge_cible_kg = (x.s->>'charge_cible_kg')::numeric, duree_cible_s = (x.s->>'duree_cible_s')::integer,
      distance_cible_m = (x.s->>'distance_cible_m')::numeric, au_max = coalesce((x.s->>'au_max')::boolean, s.au_max)
    from jsonb_array_elements(p_exercices) v
    cross join lateral jsonb_array_elements(case when jsonb_typeof(v->'series') = 'array' then v->'series' else '[]'::jsonb end)
      with ordinality x(s, o)
    where s.routine_exercise_id = (v->>'id')::uuid and s.rang = x.o;
    insert into routine_sets (routine_exercise_id, user_id, rang, type_serie, reps_visees, charge_cible_kg, duree_cible_s, distance_cible_m, au_max)
    select (v->>'id')::uuid, moi, x.o::integer, coalesce(x.s->>'type_serie', 'travail'), (x.s->>'reps_visees')::integer,
      (x.s->>'charge_cible_kg')::numeric, (x.s->>'duree_cible_s')::integer, (x.s->>'distance_cible_m')::numeric,
      coalesce((x.s->>'au_max')::boolean, false)
    from jsonb_array_elements(p_exercices) v
    cross join lateral jsonb_array_elements(case when jsonb_typeof(v->'series') = 'array' then v->'series' else '[]'::jsonb end)
      with ordinality x(s, o)
    where not exists (select 1 from routine_sets d where d.routine_exercise_id = (v->>'id')::uuid and d.rang = x.o);
  end if;

  return jsonb_build_object('etat', routine_etat(p_id));
end $$;

-- « Ranger » : l'ordre de la bibliothèque, en une fois. Une routine active absente de la liste (créée entre-temps ailleurs) garde sa place
-- relative, après les autres.
create or replace function public.routines_ranger(p_ids uuid[])
returns void language plpgsql security invoker set search_path = public, pg_temp as $$
declare
  moi uuid := auth.uid();
begin
  if moi is null then raise exception 'session absente' using errcode = '42501'; end if;
  perform pg_advisory_xact_lock(hashtextextended('routines:' || moi::text, 0));
  -- Deux temps : `routines_user_rang_uniq` n'attend pas la fin de la transaction.
  update routines r set rang = 1000000 + t.place from (
    select id, row_number() over (order by array_position(p_ids, id) nulls last, rang nulls last, nom, id) - 1 as place
    from routines where user_id = moi and archivee_a is null) t
  where r.id = t.id;
  update routines set rang = rang - 1000000 where user_id = moi and archivee_a is null;
end $$;

revoke all on function public.routine_etat(uuid) from public, anon;
revoke all on function public.routine_enregistrer(uuid, jsonb, jsonb, text, boolean) from public, anon;
revoke all on function public.routines_ranger(uuid[]) from public, anon;
grant execute on function public.routine_etat(uuid) to authenticated;
grant execute on function public.routine_enregistrer(uuid, jsonb, jsonb, text, boolean) to authenticated;
grant execute on function public.routines_ranger(uuid[]) to authenticated;

notify pgrst, 'reload schema';
commit;

-- Contrôle APRÈS (attendu : 3 fonctions, aucune ouverte à `anon`, les trois comptes inchangés).
select (select count(*) from pg_proc where pronamespace = 'public'::regnamespace and proname in ('routine_etat', 'routine_enregistrer', 'routines_ranger')) as fonctions_attendu_3,
       has_function_privilege('anon', 'public.routine_enregistrer(uuid,jsonb,jsonb,text,boolean)', 'execute') as anon_attendu_faux,
       (select count(*) from public.routines) as routines, (select count(*) from public.routine_exercises) as exercices, (select count(*) from public.routine_sets) as series;
