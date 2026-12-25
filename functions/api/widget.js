// functions/api/widget.js — le PONT du widget d'écran d'accueil (17/12/2026, Cloudflare Pages Function).
//
// GET /api/widget?j=<jeton> → l'aperçu de la prochaine séance (JSON), ou 404. Il ne fait qu'appeler la fonction de la base
// `widget_lire(p_jeton)` (SECURITY DEFINER, appelable en anon) avec la clé PUBLIQUE de l'app : il ne calcule rien, ne lit aucune
// autre table, ne garde rien. Le jeton n'est JAMAIS écrit dans un journal (ni ici, ni dans l'URL de la réponse).
//
// Le widget n'est pas un navigateur : pas de CORS. Réponse jamais mise en cache (`no-store`).
//
// La configuration se lit dans les variables d'environnement du projet Pages (`SUPABASE_URL`, `SUPABASE_CLE_PUBLIQUE`) ; à défaut,
// les valeurs PUBLIQUES de l'app (`v2/js/config.js`), qu'un test garde identiques. Une clé « publishable » n'est pas un secret.
//
// Ce dossier est à la RACINE du dépôt, pas dans `v2/` : Cloudflare Pages cherche `functions/` à la racine du projet, et `v2/`
// (le dossier publié) n'accepte que l'app (garde de publication, `tests/unit/v2-publication.test.js`).

export const URL_PAR_DEFAUT = 'https://swwygywahfdenyzotrce.supabase.co';
export const CLE_PAR_DEFAUT = 'sb_publishable_JDEEN5nMLQjvfWOX0UfBNw_R38Olz-T';

// `widget_lire` exige au moins 32 caractères ; un jeton plus long que 200 n'est pas un jeton de l'app (43 caractères).
const LONGUEUR_MIN = 32;
const LONGUEUR_MAX = 200;

function reponse(corps, statut) {
  return new Response(corps === null ? null : JSON.stringify(corps), {
    status: statut,
    headers: {
      'Content-Type': 'application/json; charset=utf-8',
      'Cache-Control': 'no-store',
      'X-Content-Type-Options': 'nosniff'
    }
  });
}

export async function onRequestGet(contexte) {
  const jeton = new URL(contexte.request.url).searchParams.get('j') || '';
  if (jeton.length < LONGUEUR_MIN || jeton.length > LONGUEUR_MAX) return reponse({ erreur: 'introuvable' }, 404);

  const env = contexte.env || {};
  const base = String(env.SUPABASE_URL || URL_PAR_DEFAUT).replace(/\/+$/, '');
  const cle = env.SUPABASE_CLE_PUBLIQUE || CLE_PAR_DEFAUT;

  let r;
  try {
    r = await fetch(base + '/rest/v1/rpc/widget_lire', {
      method: 'POST',
      headers: { apikey: cle, Authorization: 'Bearer ' + cle, 'Content-Type': 'application/json' },
      body: JSON.stringify({ p_jeton: jeton })
    });
  } catch (e) {
    return reponse({ erreur: 'indisponible' }, 502);
  }
  if (!r.ok) return reponse({ erreur: 'indisponible' }, 502);

  let donnees;
  try { donnees = await r.json(); } catch (e) { return reponse({ erreur: 'indisponible' }, 502); }
  // Un jeton inconnu : la fonction rend NULL, PostgREST répond `null`.
  if (donnees === null || typeof donnees !== 'object') return reponse({ erreur: 'introuvable' }, 404);
  return reponse(donnees, 200);
}

// Toute autre méthode : refusée.
export async function onRequest() {
  return reponse({ erreur: 'méthode non permise' }, 405);
}
