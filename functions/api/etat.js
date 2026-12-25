// functions/api/etat.js — « la base répond-elle ? », pour le surveillant extérieur (Cloudflare Pages Function).
//
// GET ou HEAD /api/etat → 200 { base: 'ok' } si une VRAIE lecture de la base aboutit, 503 { base: 'panne' } sinon. L'état affiché par Supabase ne
// suffit pas : le 23/12/2026 il disait « sain » pendant la panne. La lecture passe par `widget_lire` avec un jeton qui n'existe pas :
// déjà ouverte aux visiteurs, elle interroge une table et rend NULL. Rien n'est lu sur personne, rien n'est écrit.
//
// GET et HEAD répondent pareil : une méthode non traitée ici tomberait sur la page d'accueil (`v2/_redirects`), donc sur 200 même en
// panne, et beaucoup de surveillants demandent en HEAD.
//
// Deux essais avant de dire « panne » : un raté de réseau d'une seconde ne réveille personne.

import { URL_PAR_DEFAUT, CLE_PAR_DEFAUT } from './widget.js';

const JETON_ABSENT = 'surveillance-aucun-jeton-ne-porte-ce-nom';
const DELAI_MS = 8000;

async function baseRepond(env, chercher) {
  const base = String(env.SUPABASE_URL || URL_PAR_DEFAUT).replace(/\/+$/, '');
  const cle = env.SUPABASE_CLE_PUBLIQUE || CLE_PAR_DEFAUT;
  try {
    const r = await chercher(base + '/rest/v1/rpc/widget_lire', {
      method: 'POST',
      headers: { apikey: cle, Authorization: 'Bearer ' + cle, 'Content-Type': 'application/json' },
      body: JSON.stringify({ p_jeton: JETON_ABSENT }),
      signal: AbortSignal.timeout(DELAI_MS)
    });
    return r.ok && (await r.json()) === null;
  } catch (e) { return false; }
}

function reponse(corps, statut, methode) {
  return new Response(methode === 'HEAD' ? null : JSON.stringify(corps), {
    status: statut,
    headers: { 'Content-Type': 'application/json; charset=utf-8', 'Cache-Control': 'no-store', 'X-Content-Type-Options': 'nosniff' }
  });
}

export async function onRequest(contexte) {
  const methode = contexte.request.method;
  if (methode !== 'GET' && methode !== 'HEAD') return reponse({ erreur: 'méthode non permise' }, 405, methode);
  const env = contexte.env || {};
  const ok = (await baseRepond(env, fetch)) || (await baseRepond(env, fetch));
  return reponse({ base: ok ? 'ok' : 'panne' }, ok ? 200 : 503, methode);
}
