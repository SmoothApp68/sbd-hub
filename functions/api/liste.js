// functions/api/liste.js — la porte de la LISTE D'ATTENTE (30/12/2026, Cloudflare Pages Function).
//
// POST /api/liste { cle, email, telephone, objectif, depuis, frequence, outil, majeur, preuve } → 204, ou { erreur }. Elle fait vérifier le jeton
// anti-robot (Turnstile) par Cloudflare, puis inscrit par `liste_attente_inscrire_verifiee`, que la base n'ouvre qu'à qui porte le secret des
// ponts (le même que `push.js` : `push_config.secret`). Elle ne juge aucune réponse, ne garde rien, n'écrit aucune adresse dans un journal.
//
// Secrets (variables du projet Pages, jamais dans le dépôt) : TURNSTILE_SECRET (la clé secrète du widget), PUSH_SECRET. S'il en manque un,
// personne n'est inscrit (503) : jamais une inscription sans vérification.

import { URL_PAR_DEFAUT, CLE_PAR_DEFAUT } from './widget.js';

const VERIFICATION = 'https://challenges.cloudflare.com/turnstile/v0/siteverify';
const CORPS_MAX = 8192;      // un jeton fait 2 048 caractères au plus, le reste tient en 500
const DELAI_MS = 8000;
const REFUS_DE_LA_BASE = /liste_pleine|liste_trop_vite/;

const reponse = (erreur, statut) => new Response(erreur ? JSON.stringify({ erreur }) : null, {
  status: statut, headers: { 'Content-Type': 'application/json; charset=utf-8', 'Cache-Control': 'no-store', 'X-Content-Type-Options': 'nosniff' }
});
const poster = (url, entetes, corps) => fetch(url, {
  method: 'POST', headers: Object.assign({ 'Content-Type': 'application/json' }, entetes), body: JSON.stringify(corps), signal: AbortSignal.timeout(DELAI_MS)
});

async function lire(requete) {
  try {
    const brut = await requete.text();
    const r = brut.length <= CORPS_MAX ? JSON.parse(brut) : null;
    return r && typeof r === 'object' ? r : null;
  } catch (e) { return null; }
}

export async function onRequestPost(contexte) {
  const env = contexte.env || {};
  if (!env.TURNSTILE_SECRET || !env.PUSH_SECRET) return reponse('indisponible', 503);
  const r = await lire(contexte.request);
  if (!r) return reponse('illisible', 400);
  if (typeof r.preuve !== 'string' || !r.preuve) return reponse('robot', 403);

  try {
    const verdict = await (await poster(VERIFICATION, {}, { secret: env.TURNSTILE_SECRET, response: r.preuve })).json();
    if (verdict.success !== true) {
      // Un secret faux ou une panne de Cloudflare n'est pas la faute de la personne : ce n'est pas « robot ».
      const panne = (verdict['error-codes'] || []).some((c) => /-secret$|^internal-error$/.test(c));
      return panne ? reponse('indisponible', 503) : reponse('robot', 403);
    }
    const base = String(env.SUPABASE_URL || URL_PAR_DEFAUT).replace(/\/+$/, '');
    const cle = env.SUPABASE_CLE_PUBLIQUE || CLE_PAR_DEFAUT;
    const x = await poster(base + '/rest/v1/rpc/liste_attente_inscrire_verifiee', { apikey: cle, Authorization: 'Bearer ' + cle }, {
      p_secret: env.PUSH_SECRET, p_cle: r.cle, p_email: r.email, p_telephone: r.telephone, p_depuis: r.depuis, p_frequence: r.frequence,
      p_outil: r.outil, p_majeur: r.majeur === true,
      // Toujours vide : rempli, la base jette l'inscription sans rien dire (v2_200). Une page restée en cache a encore ce champ caché, que le
      // téléphone remplit tout seul (31/12/2026) ; qui arrive ici a déjà passé l'anti-robot.
      p_piege: '',
      // Une page restée en cache ne connaît pas l'objectif : sans lui, la base prend l'ancienne fonction (v2_206), jamais un refus.
      p_objectif: r.objectif || undefined
    });
    if (x.ok) return reponse(null, 204);
    const refus = REFUS_DE_LA_BASE.exec(await x.text());
    return refus ? reponse(refus[0], 429) : reponse('refuse', 400);
  } catch (e) { return reponse('indisponible', 502); }
}

// Toute autre méthode : refusée.
export async function onRequest() { return reponse('méthode non permise', 405); }
