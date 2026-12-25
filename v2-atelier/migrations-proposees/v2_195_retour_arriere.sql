-- Retour arrière de v2_195 : remet les quatre phrases d'origine. À jouer seulement si Aurélien le décide.
BEGIN;
SET LOCAL lock_timeout = '5s';
CREATE TEMP TABLE _r (slug text PRIMARY KEY, empreinte text NOT NULL, avant text NOT NULL, apres text NOT NULL) ON COMMIT DROP;
INSERT INTO _r VALUES
 ('curl_biceps_barre_ez', 'aeb8f3049c974c7eb9191681edbbef0c', 'La prise coudée ménage les poignets : garde-les dans le prolongement des avant-bras.', 'Garde les poignets dans le prolongement des avant-bras.'),
 ('rowing_debout_poulie', '1d6f81969e462c5a69549261ac5a8fb2', 'Prends une prise plutôt large pour ménager l''épaule.', 'Prends une prise plutôt large, un peu plus que les épaules.'),
 ('developpe_couche_guillotine_barre', '6c1ce63179f4edb7ddabd769499d1ea9', 'Arrête la descente dès que l''épaule tire, sans rebond ; évite l''exercice si ton épaule est fragile.', 'Arrête la descente dès que l''épaule tire, sans rebond.'),
 ('grand_ecart_lateral', 'eb2ff82854513c8e068d0e6de554d398', 'Tiens en respirant calmement, et avance par paliers au fil des semaines, sans forcer.', 'Tiens en respirant calmement, et descends un peu plus au fil des semaines, sans forcer.');
UPDATE public.exercises e SET description = replace(e.description, r.apres, r.avant) FROM _r r WHERE e.slug = r.slug;
DO $$ BEGIN
  IF (SELECT count(*) FROM _r r JOIN public.exercises e USING (slug) WHERE md5(e.description) = r.empreinte) <> 4 THEN
    RAISE EXCEPTION 'retour v2_195 : une fiche a été changée depuis, rien n''est écrit'; END IF;
END $$;
COMMIT;
