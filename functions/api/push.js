// functions/api/push.js — le PONT des notifications web (23/12/2026, Cloudflare Pages Function).
//
// POST /api/push avec l'en-tête `x-secret` : appelé chaque minute par la base (pg_cron + pg_net). Il demande à la base les envois du
// moment (`push_a_envoyer`, déjà filtrés : réglages, heures calmes, regroupement), les chiffre (Web Push, RFC 8291 « aes128gcm »),
// les signe (VAPID, RFC 8292) et les poste aux services d'envoi des navigateurs. Il ne calcule aucune règle, ne garde rien.
// Un abonnement refusé (404, 410) est retiré par `push_abonnement_retirer`.
//
// Secrets (variables du projet Pages, jamais dans le dépôt) : PUSH_SECRET (le même que `push_config.secret`), PUSH_VAPID_PRIVEE
// (clé privée, 32 octets en base64url). La clé PUBLIQUE est écrite dans l'app (`config.js`) et passée ici par PUSH_VAPID_PUBLIQUE
// (variable publique) ou, à défaut, lue dans les mêmes valeurs par défaut.

const URL_PAR_DEFAUT = 'https://swwygywahfdenyzotrce.supabase.co';
const CLE_PAR_DEFAUT = 'sb_publishable_JDEEN5nMLQjvfWOX0UfBNw_R38Olz-T';
const TTL_S = 3600;
const TTL_PAR_TYPE = { film: 86400 }; // un téléphone éteint à 10 h le 1er janvier : la phrase reste vraie toute la journée
// Chaque envoi s'affiche tout de suite, donc « high » : en « normal », Android peut le retenir tant que le téléphone est en veille, et au bout
// de TTL_S il est jeté sans avoir été vu (delta 2026-12-27-notification-telephone-en-veille).
const URGENCE = 'high';
const ATTENTE_MS = 10000; // par appareil

const enc = new TextEncoder();
const b64u = {
  vers: (u8) => btoa(String.fromCharCode(...u8)).replace(/\+/g, '-').replace(/\//g, '_').replace(/=+$/, ''),
  depuis: (s) => Uint8Array.from(atob(s.replace(/-/g, '+').replace(/_/g, '/') + '==='.slice((s.length + 3) % 4)), (c) => c.charCodeAt(0))
};
const concat = (...p) => { const o = new Uint8Array(p.reduce((n, x) => n + x.length, 0)); let i = 0; for (const x of p) { o.set(x, i); i += x.length; } return o; };

async function hkdf(sel, ikm, info, octets) {
  const cle = await crypto.subtle.importKey('raw', ikm, 'HKDF', false, ['deriveBits']);
  return new Uint8Array(await crypto.subtle.deriveBits({ name: 'HKDF', hash: 'SHA-256', salt: sel, info }, cle, octets * 8));
}

// RFC 8291 : le contenu chiffré pour UN appareil (p256dh = clé publique de l'appareil, auth = son secret de 16 octets).
export async function chiffrer(texte, p256dh, auth, graine) {
  const publiqueUA = b64u.depuis(p256dh), secretAuth = b64u.depuis(auth);
  const paire = graine || await crypto.subtle.generateKey({ name: 'ECDH', namedCurve: 'P-256' }, true, ['deriveBits']);
  const publiqueAS = new Uint8Array(await crypto.subtle.exportKey('raw', paire.publicKey));
  const cleUA = await crypto.subtle.importKey('raw', publiqueUA, { name: 'ECDH', namedCurve: 'P-256' }, false, []);
  const partage = new Uint8Array(await crypto.subtle.deriveBits({ name: 'ECDH', public: cleUA }, paire.privateKey, 256));
  const sel = crypto.getRandomValues(new Uint8Array(16));
  const prk = await hkdf(secretAuth, partage, concat(enc.encode('WebPush: info\0'), publiqueUA, publiqueAS), 32);
  const cek = await hkdf(sel, prk, enc.encode('Content-Encoding: aes128gcm\0'), 16);
  const nonce = await hkdf(sel, prk, enc.encode('Content-Encoding: nonce\0'), 12);
  const cleAES = await crypto.subtle.importKey('raw', cek, 'AES-GCM', false, ['encrypt']);
  const clair = concat(enc.encode(texte), new Uint8Array([2])); // 0x02 : dernier (et seul) enregistrement
  const chiffre = new Uint8Array(await crypto.subtle.encrypt({ name: 'AES-GCM', iv: nonce }, cleAES, clair));
  const tailleEnr = new Uint8Array([0, 0, 0x10, 0]); // 4096 octets
  return concat(sel, tailleEnr, new Uint8Array([publiqueAS.length]), publiqueAS, chiffre);
}

// RFC 8292 : l'en-tête d'autorisation VAPID (jeton ES256 valable 12 h, au nom du site).
export async function autorisationVapid(endpoint, privee, publique, maintenant) {
  const pub = b64u.depuis(publique);
  const jwk = { kty: 'EC', crv: 'P-256', d: privee, x: b64u.vers(pub.slice(1, 33)), y: b64u.vers(pub.slice(33, 65)), ext: true };
  const cle = await crypto.subtle.importKey('jwk', jwk, { name: 'ECDSA', namedCurve: 'P-256' }, false, ['sign']);
  const entete = b64u.vers(enc.encode(JSON.stringify({ typ: 'JWT', alg: 'ES256' })));
  const revendications = b64u.vers(enc.encode(JSON.stringify({ aud: new URL(endpoint).origin, exp: Math.floor(maintenant / 1000) + 12 * 3600, sub: 'https://trainbase.dev' })));
  const signature = new Uint8Array(await crypto.subtle.sign({ name: 'ECDSA', hash: 'SHA-256' }, cle, enc.encode(entete + '.' + revendications)));
  return 'vapid t=' + entete + '.' + revendications + '.' + b64u.vers(signature) + ', k=' + publique;
}

async function rpc(base, cle, nom, corps) {
  const r = await fetch(base + '/rest/v1/rpc/' + nom, { method: 'POST', headers: { apikey: cle, Authorization: 'Bearer ' + cle, 'Content-Type': 'application/json' }, body: JSON.stringify(corps) });
  if (!r.ok) throw new Error('rpc ' + nom + ' ' + r.status);
  return r.status === 204 ? null : r.json().catch(() => null);
}

// Services d'envoi connus, et rien d'autre (l'adresse vient de l'appareil : sans cette liste, le pont irait où on lui dit).
// MÊME expression que `push_hote_permis` dans la base ; tests/unit/v2-push.test.js compare les deux.
export const HOTES_PERMIS = '^https://(fcm\\.googleapis\\.com|updates\\.push\\.services\\.mozilla\\.com|web\\.push\\.apple\\.com|[a-z0-9-]+\\.notify\\.windows\\.com|[a-z0-9-]+\\.push\\.apple\\.com)/[^\\s]*$';
export const hotePermis = (endpoint) => typeof endpoint === 'string' && endpoint.length <= 600 && new RegExp(HOTES_PERMIS).test(endpoint);

const reponse = (corps, statut) => new Response(JSON.stringify(corps), { status: statut, headers: { 'Content-Type': 'application/json; charset=utf-8', 'Cache-Control': 'no-store' } });

export async function onRequestPost(contexte) {
  const env = contexte.env || {};
  const secret = contexte.request.headers.get('x-secret') || '';
  if (!env.PUSH_SECRET || !env.PUSH_VAPID_PRIVEE || !env.PUSH_VAPID_PUBLIQUE || secret !== env.PUSH_SECRET) return reponse({ erreur: 'refuse' }, 403);
  const base = String(env.SUPABASE_URL || URL_PAR_DEFAUT).replace(/\/+$/, '');
  const cle = env.SUPABASE_CLE_PUBLIQUE || CLE_PAR_DEFAUT;
  let envois;
  try { envois = await rpc(base, cle, 'push_a_envoyer', { p_secret: secret }); } catch (e) { return reponse({ erreur: 'indisponible' }, 502); }
  if (!Array.isArray(envois)) return reponse({ erreur: 'refuse' }, 403);
  // La base a déjà marqué ces envois « faits » (au plus une fois, jamais deux) : le travail va au bout même si l'appelant n'attend plus.
  const travail = envoyerTout(envois, env, base, cle, secret);
  if (contexte.waitUntil) contexte.waitUntil(travail);
  return reponse(await travail, 200);
}

// Tous ensemble, chacun avec son délai : un service lent ne retarde ni ne perd l'envoi des autres. Rend des comptes, aucun texte, aucune adresse.
async function envoyerTout(envois, env, base, cle, secret) {
  const compte = { envoyes: 0, retires: 0, echoues: 0 };
  const unEnvoi = async (contenu, a, ttl) => {
    try {
      const r = await fetch(a.endpoint, { method: 'POST', redirect: 'manual', signal: AbortSignal.timeout(ATTENTE_MS), headers: {
        'Content-Encoding': 'aes128gcm', 'Content-Type': 'application/octet-stream', TTL: String(ttl), Urgency: URGENCE,
        Authorization: await autorisationVapid(a.endpoint, env.PUSH_VAPID_PRIVEE, env.PUSH_VAPID_PUBLIQUE, Date.now())
      }, body: await chiffrer(contenu, a.p256dh, a.auth) });
      if (r.status === 404 || r.status === 410) { compte.retires++; await rpc(base, cle, 'push_abonnement_retirer', { p_secret: secret, p_endpoint: a.endpoint }).catch(() => {}); }
      else if (r.ok) compte.envoyes++;
      else compte.echoues++;
    } catch (err) { compte.echoues++; /* un appareil injoignable ne bloque pas les autres */ }
  };
  await Promise.all(envois.flatMap((e) => {
    const contenu = JSON.stringify({ titre: e.titre, corps: e.corps, tag: e.tag, url: e.url });
    return (e.abonnements || []).filter((a) => hotePermis(a.endpoint)).map((a) => unEnvoi(contenu, a, TTL_PAR_TYPE[e.tag] || TTL_S));
  }));
  return compte;
}
export const onRequest = () => reponse({ erreur: 'methode' }, 405);
