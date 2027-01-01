-- Retour arrière de v2_215 : la règle d'avant. Les adresses `android:` déjà rangées restent (la règle ne se relit qu'à l'écriture) ; l'ancien code les ignore.
CREATE OR REPLACE FUNCTION public.push_hote_permis(p_endpoint text) RETURNS boolean
LANGUAGE sql IMMUTABLE SET search_path = '' AS $$
  -- Services d'envoi connus (même liste dans functions/api/push.js, comparée par un test).
  SELECT p_endpoint ~ '^https://(fcm\.googleapis\.com|updates\.push\.services\.mozilla\.com|web\.push\.apple\.com|[a-z0-9-]+\.notify\.windows\.com|[a-z0-9-]+\.push\.apple\.com)/[^\s]*$'
$$;
