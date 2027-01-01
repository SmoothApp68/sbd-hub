-- v2_215 — les notifications reçues directement par l'app Android (01/01/2027, delta 2027-01-01-notifications-sans-chrome.md)
-- Ce qu'elle fait : UNE fonction interne, `push_hote_permis`, accepte une forme d'adresse de plus : `android:` suivi du jeton que Google donne à l'app.
-- Les adresses des navigateurs restent acceptées exactement comme avant. La même expression est dans functions/api/push.js (comparées par un test).
-- Aucune table, aucune colonne, aucune donnée, aucun droit, aucune règle d'accès (RLS) touchés. Ni DELETE, ni DROP.
-- Ordre : la base AVANT le code (sinon l'app 1.4.0 ne peut pas ranger son adresse). L'ancien code ignore une adresse `android:`.
-- Retour arrière : v2_215_retour_arriere.sql.

DO $$
BEGIN
  IF public.push_hote_permis('android:abcdefghijklmnopqrstuvwxyz') THEN RAISE EXCEPTION 'v2_215 : déjà appliquée'; END IF;
  IF (SELECT md5(regexp_replace(prosrc, '\s', '', 'g')) FROM pg_proc WHERE oid = 'public.push_hote_permis(text)'::regprocedure) <> '125d48dfea0c176fe628b92d4ab46ddd' THEN
    RAISE EXCEPTION 'v2_215 : push_hote_permis n''est pas celle attendue';
  END IF;
END $$;

CREATE OR REPLACE FUNCTION public.push_hote_permis(p_endpoint text) RETURNS boolean
LANGUAGE sql IMMUTABLE SET search_path = '' AS $$
  -- Services d'envoi connus, et l'app Android (même liste dans functions/api/push.js, comparée par un test).
  SELECT p_endpoint ~ '^(https://(fcm\.googleapis\.com|updates\.push\.services\.mozilla\.com|web\.push\.apple\.com|[a-z0-9-]+\.notify\.windows\.com|[a-z0-9-]+\.push\.apple\.com)/[^\s]*|android:[A-Za-z0-9_:-]{20,})$'
$$;

DO $$
BEGIN
  IF NOT public.push_hote_permis('android:abc_DEF-123:APA91bxyzxyzxyzxyz') OR NOT public.push_hote_permis('https://fcm.googleapis.com/fcm/send/abc')
     OR public.push_hote_permis('android:court') OR public.push_hote_permis('android:abcdefghijklmnopqrstuvwxyz https://evil.example.com/')
     OR public.push_hote_permis('https://evil.example.com/android:abcdefghijklmnopqrstuvwxyz') THEN
    RAISE EXCEPTION 'v2_215 : résultat inattendu';
  END IF;
  IF EXISTS (SELECT 1 FROM public.push_abonnements WHERE NOT public.push_hote_permis(endpoint)) THEN RAISE EXCEPTION 'v2_215 : une adresse déjà rangée serait refusée'; END IF;
  IF has_function_privilege('anon', 'public.push_hote_permis(text)', 'EXECUTE') OR has_function_privilege('authenticated', 'public.push_hote_permis(text)', 'EXECUTE') THEN
    RAISE EXCEPTION 'v2_215 : les droits ont changé';
  END IF;
END $$;
