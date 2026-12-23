-- v2_174 — LE POIDS DU CORPS, LA CHARGE EFFECTIVE (23/12/2026). ⚠️ PROPOSÉE : pas encore lancée. Aucune donnée n'est lue ni réécrite :
-- seules deux fonctions de LECTURE changent (ni DELETE, ni DROP, ni RLS, ni colonne).
--
-- 1. UNE AIDE EST RANGÉE EN NÉGATIF (−30 kg, `Modele.rangerAide`). `charge_effective` ne retranchait que les aides POSITIVES : une traction
--    assistée de 30 kg, à 80 kg de poids du corps, comptait 80 kg soulevés au lieu de 50. C'est la valeur ABSOLUE de l'aide qui se retranche.
-- 2. UN ÉLASTIQUE QUI AIDE N'A PAS DE KILOS FIABLES : la série comptait tout le poids du corps, elle n'entre plus dans le tonnage. La fonction
--    ne connaît pas l'équipement ; `tonnage_seance` lui dit « elastique » quand la fiche l'est (`Modele.estALElastique`), sa signature ne bouge pas.
-- 3. `charge_effective` fixe son `search_path` (vide : elle ne lit aucune table), comme `serie_de_travail`.
--
-- Miroir de `Modele.chargeEffective` (v2/js/modele.js) : changer l'une, c'est changer l'autre. ORDRE : sans effet sur l'app installée (le
-- tonnage social seul) ; peut se lancer avant ou après la mise en ligne du code.
-- RETOUR ARRIÈRE : relancer les deux définitions de v2_165 (§1), avec CREATE OR REPLACE.

-- ── Contrôle d'avant ─────────────────────────────────────────────────────────────────────────────────────────────────────
DO $c$
BEGIN
  IF to_regprocedure('public.charge_effective(numeric,numeric,text,numeric)') IS NULL OR to_regprocedure('public.tonnage_seance(uuid)') IS NULL THEN
    RAISE EXCEPTION 'v2_174 arrêt : charge_effective ou tonnage_seance n''existe pas (v2_165 d''abord)';
  END IF;
  IF public.charge_effective(-30, 1, 'assistance', 80) = 50 THEN RAISE EXCEPTION 'v2_174 arrêt : déjà faite'; END IF;
  IF public.charge_effective(-30, 1, 'assistance', 80) IS DISTINCT FROM 80 THEN
    RAISE EXCEPTION 'v2_174 arrêt : charge_effective n''est plus celle de v2_165, à relire';
  END IF;
  IF NOT EXISTS (SELECT 1 FROM information_schema.columns WHERE table_schema = 'public' AND table_name = 'exercises' AND column_name = 'equipement') THEN
    RAISE EXCEPTION 'v2_174 arrêt : exercises.equipement n''existe pas';
  END IF;
END $c$;

BEGIN;
SET LOCAL lock_timeout = '5s';

-- La charge soulevée PAR REP d'une série (le miroir exact de `Modele.chargeEffective`) ; NULL = la série n'entre pas dans le tonnage.
CREATE OR REPLACE FUNCTION public.charge_effective(p_charge numeric, p_coef numeric, p_nature text, p_poids numeric) RETURNS numeric
LANGUAGE sql IMMUTABLE SET search_path TO '' AS $f$
  SELECT CASE
    WHEN coalesce(p_coef, 0) > 0 THEN
      CASE WHEN p_nature = 'elastique' THEN NULL
           WHEN coalesce(p_poids, 0) <= 0 THEN NULL
           ELSE nullif(greatest(p_coef * p_poids
                  + CASE WHEN p_nature = 'ajoutee' THEN greatest(coalesce(p_charge, 0), 0) ELSE 0 END
                  - CASE WHEN p_nature = 'assistance' THEN abs(coalesce(p_charge, 0)) ELSE 0 END, 0), 0) END
    WHEN p_nature = 'assistance' THEN NULL
    WHEN coalesce(p_charge, 0) > 0 THEN p_charge
    ELSE NULL END $f$;

-- Le tonnage d'une séance : la seule définition, lue par le fil, le calendrier, la guilde et le groupe. `sum` ignore les NULL : la charge
-- effective ne se calcule qu'une fois par série.
CREATE OR REPLACE FUNCTION public.tonnage_seance(p_session uuid) RETURNS numeric
LANGUAGE sql STABLE SECURITY DEFINER SET search_path TO 'public' AS $f$
  SELECT coalesce(round(sum(public.charge_effective(t.charge_kg, e.coef_pdc,
      CASE WHEN e.equipement = 'elastique' AND e.coef_pdc > 0 THEN 'elastique' ELSE e.charge END, p.poids_flou_kg) * t.reps), 2), 0)
  FROM sets t
  JOIN sessions s ON s.id = t.session_id
  JOIN profiles p ON p.id = s.user_id
  LEFT JOIN exercises e ON e.slug = t.exercise_slug
  WHERE t.session_id = p_session AND public.serie_de_travail(t.type_serie, t.reps, t.hors_calcul) AND t.reps > 0 $f$;

-- CREATE OR REPLACE garde les droits ; on les redit (fonctions internes, lues par les seules fonctions SECURITY DEFINER).
REVOKE ALL ON FUNCTION public.charge_effective(numeric, numeric, text, numeric) FROM PUBLIC, anon, authenticated;
REVOKE ALL ON FUNCTION public.tonnage_seance(uuid) FROM PUBLIC, anon, authenticated;

-- ── Contrôle d'arrivée (dans la transaction : un écart annule tout) ──────────────────────────────────────────────────────
DO $c$
BEGIN
  -- L'aide, telle qu'elle est rangée (négative), et telle que v2_165 l'essayait (positive).
  IF public.charge_effective(-30, 1, 'assistance', 80) IS DISTINCT FROM 50 OR public.charge_effective(20, 1, 'assistance', 80) IS DISTINCT FROM 60
     OR public.charge_effective(0, 1, 'assistance', 80) IS DISTINCT FROM 80 OR public.charge_effective(-90, 1, 'assistance', 80) IS NOT NULL
     OR public.charge_effective(-30, NULL, 'assistance', 80) IS NOT NULL OR public.charge_effective(-30, 1, 'assistance', NULL) IS NOT NULL
  -- Le lest, le corps seul, la charge extérieure, l'élastique : comme avant.
     OR public.charge_effective(10, 1, 'ajoutee', 80) IS DISTINCT FROM 90 OR public.charge_effective(0, 0.64, NULL, 80) IS DISTINCT FROM 51.2
     OR public.charge_effective(50, NULL, 'absolue', NULL) IS DISTINCT FROM 50 OR public.charge_effective(0, 1, NULL, NULL) IS NOT NULL
     OR public.charge_effective(NULL, 1, 'elastique', 80) IS NOT NULL THEN
    RAISE EXCEPTION 'v2_174 : charge_effective s''écarte de Modele.chargeEffective';
  END IF;
  IF (SELECT count(*) FROM pg_proc WHERE oid IN ('public.charge_effective(numeric,numeric,text,numeric)'::regprocedure, 'public.tonnage_seance(uuid)'::regprocedure)
        AND EXISTS (SELECT 1 FROM unnest(proconfig) x WHERE x LIKE 'search_path=%')) <> 2 THEN
    RAISE EXCEPTION 'v2_174 : une des deux fonctions n''a pas de search_path fixé';
  END IF;
  IF EXISTS (SELECT 1 FROM unnest(ARRAY['anon', 'authenticated']) r
       WHERE has_function_privilege(r, 'public.charge_effective(numeric,numeric,text,numeric)', 'EXECUTE')
          OR has_function_privilege(r, 'public.tonnage_seance(uuid)', 'EXECUTE')) THEN
    RAISE EXCEPTION 'v2_174 : une fonction interne est appelable par l''app';
  END IF;
END $c$;
COMMIT;
