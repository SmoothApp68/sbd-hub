-- v2_170 : retirer les trois règles de stockage héritées du v1 (« 6n1ndk_0 »).
-- Pourquoi : « Public read access » (rôle public, condition true, sans bucket) donnait à N'IMPORTE QUI, même non connecté,
-- la lecture et la liste de TOUS les fichiers de TOUS les buckets, donc du bucket privé « seances » (photos, selfies).
-- Les deux autres (envoi / retrait « de ses propres photos ») ne nomment pas non plus de bucket.
-- Contrôles : plus rien du v2 ne lit ni n'écrit dans « session-photos » (seul archive/v1 le cite), le bucket est vide,
-- aucun fichier n'existe. Aucun fichier touché, aucune ligne de données. Les trois règles seances_* restent.
DO $$ BEGIN
  IF (SELECT count(*) FROM storage.objects) > 0 THEN RAISE EXCEPTION 'des fichiers existent : ne pas retirer sans revue'; END IF;
  IF (SELECT count(*) FROM pg_policies WHERE schemaname='storage' AND tablename='objects' AND policyname LIKE 'seances\_%') <> 3 THEN
    RAISE EXCEPTION 'les trois règles seances_* doivent exister avant de retirer les anciennes';
  END IF;
END $$;

DROP POLICY IF EXISTS "Public read access 6n1ndk_0" ON storage.objects;
DROP POLICY IF EXISTS "Users can upload their own photos 6n1ndk_0" ON storage.objects;
DROP POLICY IF EXISTS "Users can delete their own photos 6n1ndk_0" ON storage.objects;

DO $$ BEGIN
  IF EXISTS (SELECT 1 FROM pg_policies WHERE schemaname='storage' AND tablename='objects' AND policyname LIKE '%6n1ndk_0')
     OR (SELECT count(*) FROM pg_policies WHERE schemaname='storage' AND tablename='objects' AND policyname LIKE 'seances\_%') <> 3 THEN
    RAISE EXCEPTION 'v2_170 incomplète';
  END IF;
END $$;
