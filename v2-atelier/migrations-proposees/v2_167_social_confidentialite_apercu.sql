-- v2_167 — social D (23/12/2026) : « Confidentialité » (ce que voit un inconnu dans Découvrir) et le niveau retiré aux inconnus.
--
-- 1. `profiles.apercu_inconnus` (text NULL ; NULL se lit « resume ») : `resume` · `exercices` (la liste, dans l'ordre) · `charge` (la liste et,
--    par exercice, la charge la plus lourde avec ses reps, sans nombre de séries). Facultative côté app (COLONNES_FACULTATIVES).
-- 2. `social_decouvrir` : UNE carte par personne (sa dernière séance publique) ; rend le niveau d'aperçu et la liste selon le réglage de l'AUTEUR.
-- 3. Le niveau du jeu ne part plus à un inconnu : `social_profil` et `social_rechercher` ne le rendent qu'à soi-même ou à qui suit la personne (accepté).
-- Rien n'est supprimé ; `social_decouvrir` est recréée (le type de retour change).

ALTER TABLE public.profiles ADD COLUMN apercu_inconnus text CHECK (apercu_inconnus IN ('resume', 'exercices', 'charge'));

CREATE OR REPLACE FUNCTION public.social_profil(p_pseudo text)
 RETURNS TABLE(id uuid, pseudo text, niveau integer, titre text, compte_prive boolean, je_suis text, me_suit boolean, bio text)
 LANGUAGE sql STABLE SECURITY DEFINER SET search_path TO 'public' AS $f$
    SELECT p.id, p.username,
      CASE WHEN p.jeu_actif AND (p.id = auth.uid() OR EXISTS (SELECT 1 FROM abonnements a WHERE a.suiveur = auth.uid() AND a.suivi = p.id AND a.statut = 'accepte')) THEN p.jeu_niveau END,
      CASE WHEN p.jeu_actif AND (p.id = auth.uid() OR EXISTS (SELECT 1 FROM abonnements a WHERE a.suiveur = auth.uid() AND a.suivi = p.id AND a.statut = 'accepte')) THEN p.jeu_titre END,
      p.compte_prive,
      (SELECT a.statut FROM abonnements a WHERE a.suiveur = auth.uid() AND a.suivi = p.id),
      social_suit(p.id, auth.uid()),
      CASE WHEN p.id = auth.uid() OR social_suit(auth.uid(), p.id) OR guilde_commune(auth.uid(), p.id)
           THEN NULLIF(btrim(p.bio), '') END
    FROM profiles p
    WHERE p.username = p_pseudo AND p.deleted_at IS NULL AND NOT social_bloque(auth.uid(), p.id)
  $f$;

CREATE OR REPLACE FUNCTION public.social_rechercher(p_debut text)
 RETURNS TABLE(pseudo text, niveau integer, compte_prive boolean)
 LANGUAGE plpgsql SECURITY DEFINER SET search_path TO 'public' AS $f$
  DECLARE moi uuid := auth.uid(); mn timestamptz := date_trunc('minute', now()); k int;
  BEGIN
    IF moi IS NULL THEN RETURN; END IF;
    IF length(btrim(p_debut)) < 2 THEN RETURN; END IF;
    INSERT INTO limite_recherches AS l (uid, minute, n) VALUES (moi, mn, 1)
    ON CONFLICT (uid, minute) DO UPDATE SET n = l.n + 1 RETURNING l.n INTO k;
    IF k > 30 THEN RAISE EXCEPTION 'recherche_limitee' USING ERRCODE = 'P0001'; END IF;
    RETURN QUERY
      SELECT p.username,
        CASE WHEN p.jeu_actif AND EXISTS (SELECT 1 FROM abonnements a WHERE a.suiveur = moi AND a.suivi = p.id AND a.statut = 'accepte') THEN p.jeu_niveau END,
        p.compte_prive FROM profiles p
      WHERE p.username ILIKE replace(replace(btrim(p_debut), '%', ''), '_', '\_') || '%'
        AND p.deleted_at IS NULL AND p.id <> moi AND NOT social_bloque(moi, p.id)
      ORDER BY p.username LIMIT 10;
  END $f$;

DROP FUNCTION public.social_decouvrir();
CREATE FUNCTION public.social_decouvrir() RETURNS TABLE(session_id uuid, user_id uuid, pseudo text, titre text, legende text, debut timestamptz, duree_min integer, nb_exercices integer, apercu text, exercices jsonb)
LANGUAGE sql STABLE SECURITY DEFINER SET search_path = public AS $f$
  SELECT d.* FROM (
    SELECT DISTINCT ON (s.user_id) s.id AS session_id, s.user_id, p.username AS pseudo, s.titre, s.legende, s.debut,
           CASE WHEN s.fin IS NOT NULL AND s.fin > s.debut THEN round(extract(epoch FROM (s.fin - s.debut)) / 60)::int END AS duree_min,
           (SELECT count(DISTINCT t.exercise_slug)::int FROM sets t WHERE t.session_id = s.id) AS nb_exercices,
           coalesce(p.apercu_inconnus, 'resume') AS apercu,
           CASE WHEN coalesce(p.apercu_inconnus, 'resume') = 'resume' THEN NULL ELSE (
             SELECT jsonb_agg(
                      jsonb_build_object('nom', coalesce(e.nom, x.slug))
                      || CASE WHEN p.apercu_inconnus = 'charge' AND x.charge_kg IS NOT NULL
                              THEN jsonb_build_object('charge_kg', x.charge_kg, 'reps', x.reps) ELSE '{}'::jsonb END
                      ORDER BY x.ordre)
             FROM (SELECT t.exercise_slug AS slug, min(t.rang) AS ordre,
                          (array_agg(t.charge_kg ORDER BY t.charge_kg DESC, t.reps DESC)
                             FILTER (WHERE coalesce(t.type_serie, 'travail') = 'travail' AND t.charge_kg > 0 AND t.reps > 0))[1] AS charge_kg,
                          (array_agg(t.reps ORDER BY t.charge_kg DESC, t.reps DESC)
                             FILTER (WHERE coalesce(t.type_serie, 'travail') = 'travail' AND t.charge_kg > 0 AND t.reps > 0))[1] AS reps
                   FROM sets t WHERE t.session_id = s.id GROUP BY t.exercise_slug) x
             LEFT JOIN exercises e ON e.slug = x.slug) END AS exercices
    FROM sessions s JOIN profiles p ON p.id = s.user_id
    WHERE auth.uid() IS NOT NULL AND s.statut = 'terminee' AND s.visibilite <> 'private' AND s.debut >= now() - interval '30 days'
      AND NOT p.compte_prive AND p.deleted_at IS NULL AND s.user_id <> auth.uid()
      AND NOT social_bloque(auth.uid(), s.user_id) AND NOT social_bloque(s.user_id, auth.uid())
      AND NOT EXISTS (SELECT 1 FROM abonnements a WHERE a.suiveur = auth.uid() AND a.suivi = s.user_id)
    ORDER BY s.user_id, s.debut DESC
  ) d ORDER BY d.debut DESC LIMIT 50 $f$;
REVOKE ALL ON FUNCTION public.social_decouvrir() FROM PUBLIC, anon;
GRANT EXECUTE ON FUNCTION public.social_decouvrir() TO authenticated;

DO $c$
BEGIN
  IF NOT EXISTS (SELECT 1 FROM information_schema.columns WHERE table_name = 'profiles' AND column_name = 'apercu_inconnus') THEN
    RAISE EXCEPTION 'v2_167 : colonne absente';
  END IF;
  IF (SELECT count(*) FROM pg_proc WHERE pronamespace = 'public'::regnamespace AND proname IN ('social_decouvrir', 'social_profil', 'social_rechercher')) <> 3 THEN
    RAISE EXCEPTION 'v2_167 : une fonction manque ou est en double';
  END IF;
END $c$;
