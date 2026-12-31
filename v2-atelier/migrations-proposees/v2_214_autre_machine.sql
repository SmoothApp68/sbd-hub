-- v2_214 — AUTRE MACHINE. APPLIQUÉE le 31/12/2026, 1 h 54 UTC par apply_migration, sans le BEGIN et le COMMIT de ce fichier.
-- Fait : ajoute sets.autre_machine (booléen, faux par défaut). « Cette série a été faite sur une autre machine que la mienne. »
-- Ni DELETE, ni DROP, ni RLS, ni UPDATE : aucune série existante n'est marquée, aucune donnée réécrite.
-- Ordre : LA BASE D'ABORD, le code ensuite. Les versions installées ignorent la colonne.
-- Retour arrière : remettre le code d'avant suffit, la colonne reste à faux. La retirer serait un DROP : jamais sans l'accord écrit du propriétaire.
BEGIN;
SET LOCAL lock_timeout = '3s';
DO $$
BEGIN
  IF EXISTS (SELECT 1 FROM information_schema.columns WHERE table_schema='public' AND table_name='sets' AND column_name='autre_machine') THEN
    RAISE EXCEPTION 'v2_214 : sets.autre_machine existe déjà, rien à faire';
  END IF;
  IF NOT EXISTS (SELECT 1 FROM information_schema.columns WHERE table_schema='public' AND table_name='sets' AND column_name='sans_coach' AND data_type='boolean' AND is_nullable='NO') THEN
    RAISE EXCEPTION 'v2_214 : état de départ inattendu (sets.sans_coach)';
  END IF;
END $$;
ALTER TABLE public.sets ADD COLUMN autre_machine boolean NOT NULL DEFAULT false;
COMMENT ON COLUMN public.sets.autre_machine IS 'Faite sur une autre machine que l''habituelle (dit par la personne). Neutre pour la charge, les records et les paris ; compte dans le volume.';
DO $$
BEGIN
  IF NOT EXISTS (SELECT 1 FROM information_schema.columns WHERE table_schema='public' AND table_name='sets' AND column_name='autre_machine' AND data_type='boolean' AND is_nullable='NO') THEN
    RAISE EXCEPTION 'v2_214 : colonne absente ou de mauvais type';
  END IF;
  IF EXISTS (SELECT 1 FROM public.sets WHERE autre_machine) THEN
    RAISE EXCEPTION 'v2_214 : une série est déjà marquée';
  END IF;
  IF NOT has_column_privilege('authenticated','public.sets','autre_machine','SELECT, INSERT, UPDATE') THEN
    RAISE EXCEPTION 'v2_214 : l''app ne peut pas lire ou écrire la colonne';
  END IF;
END $$;
COMMIT;
