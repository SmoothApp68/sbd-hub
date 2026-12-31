/** @jest-environment node */
// 30/12/2026 — la porte de la liste d'attente (`functions/api/liste.js`, delta 2026-12-30-liste-attente-anti-robot) : personne n'entre sans
// une vérification réussie, une panne ne passe jamais pour un robot, et aucun secret ne sort.
const fs = require('fs');
const path = require('path');
const lire = (f) => fs.readFileSync(path.join(__dirname, '../..', f), 'utf8');

describe('/api/liste', () => {
  let pont, fetchAvant;
  const ENV = { TURNSTILE_SECRET: 'secret-turnstile', PUSH_SECRET: 'secret-des-ponts', SUPABASE_URL: 'https://base.exemple', SUPABASE_CLE_PUBLIQUE: 'cle-x' };
  const R = { cle: 'c', email: 'a@exemple.fr', telephone: 'android', objectif: 'force', depuis: 'commence', frequence: '1', outil: 'aucun', majeur: true, preuve: 'j' };
  beforeAll(() => { pont = require('../../functions/api/liste.js'); });
  beforeEach(() => { fetchAvant = global.fetch; });
  afterEach(() => { global.fetch = fetchAvant; });
  const jouer = async (corps, env, verdict, base) => {
    const appels = global.fetch = jest.fn(async (url) => {
      const x = /siteverify/.test(url) ? verdict : base;
      if (x instanceof Error) throw x;
      return x;
    });
    const r = await pont.onRequestPost({ env, request: { text: async () => (typeof corps === 'string' ? corps : JSON.stringify(corps)) } });
    const texte = await r.text();
    expect(texte).not.toMatch(/secret/);
    return { statut: r.status, erreur: texte ? JSON.parse(texte).erreur : null, appels: appels.mock.calls };
  };
  const OUI = { json: async () => ({ success: true }) }, non = (...codes) => ({ json: async () => ({ success: false, 'error-codes': codes }) });
  const INSCRIT = { ok: true }, refus = (message) => ({ ok: false, text: async () => JSON.stringify({ code: 'P0001', message }) });

  test('vérifié : le jeton va à Cloudflare, puis l’inscription à la base avec le secret des ponts', async () => {
    const x = await jouer(R, ENV, OUI, INSCRIT);
    expect(x.statut).toBe(204);
    expect(JSON.parse(x.appels[0][1].body)).toEqual({ secret: 'secret-turnstile', response: 'j' });
    expect(x.appels[1][0]).toBe('https://base.exemple/rest/v1/rpc/liste_attente_inscrire_verifiee');
    expect(JSON.parse(x.appels[1][1].body)).toEqual({ p_secret: 'secret-des-ponts', p_cle: 'c', p_email: 'a@exemple.fr', p_telephone: 'android', p_depuis: 'commence', p_frequence: '1', p_outil: 'aucun', p_majeur: true, p_piege: '', p_objectif: 'force' });
  });
  test('31/12 : une page restée en cache, son champ caché rempli par le téléphone : inscrite, jamais jetée en silence', async () => {
    const x = await jouer(Object.assign({}, R, { piege: 'a@exemple.fr' }), ENV, OUI, INSCRIT);
    expect(x.statut).toBe(204);
    expect(JSON.parse(x.appels[1][1].body).p_piege).toBe('');
  });
  test('une page restée en cache, sans objectif : l’appel ne le nomme pas, donc l’ancienne fonction', async () => {
    const x = await jouer(Object.assign({}, R, { objectif: undefined }), ENV, OUI, INSCRIT);
    expect(x.statut).toBe(204);
    expect(JSON.parse(x.appels[1][1].body)).not.toHaveProperty('p_objectif');
  });
  test.each([
    ['sans jeton', Object.assign({}, R, { preuve: null }), ENV, OUI, 403, 'robot', 0],
    ['jeton refusé ou déjà servi', R, ENV, non('timeout-or-duplicate'), 403, 'robot', 1],
    ['secret Turnstile faux : une panne, pas un robot', R, ENV, non('invalid-input-secret'), 503, 'indisponible', 1],
    ['Cloudflare muet', R, ENV, new Error('secret délai'), 502, 'indisponible', 1],
    ['secret Turnstile absent', R, { PUSH_SECRET: 'x' }, OUI, 503, 'indisponible', 0],
    ['secret des ponts absent', R, { TURNSTILE_SECRET: 'x' }, OUI, 503, 'indisponible', 0],
    ['corps illisible', '{', ENV, OUI, 400, 'illisible', 0],
    ['corps trop long', JSON.stringify(Object.assign({}, R, { email: 'a'.repeat(9000) })), ENV, OUI, 400, 'illisible', 0]
  ])('%s : jamais inscrit', async (_nom, corps, env, verdict, statut, erreur, appels) => {
    const x = await jouer(corps, env, verdict, INSCRIT);
    expect([x.statut, x.erreur, x.appels.length]).toEqual([statut, erreur, appels]);
  });
  test('les plafonds de la base se redisent à l’écran ; tout autre refus reste muet', async () => {
    expect((await jouer(R, ENV, OUI, refus('liste_pleine'))).erreur).toBe('liste_pleine');
    expect((await jouer(R, ENV, OUI, refus('liste_trop_vite'))).erreur).toBe('liste_trop_vite');
    expect((await jouer(R, ENV, OUI, refus('secret mauvais'))).erreur).toBe('refuse');
    expect((await jouer(R, ENV, OUI, new Error('secret réseau'))).erreur).toBe('indisponible');
  });
  test('rien dans un journal', () => { expect(lire('functions/api/liste.js')).not.toMatch(/console\./); });
});

test('l’app n’appelle plus l’inscription directe, que v2_207 ferme', () => {
  expect(lire('v2/js/donnees.js')).not.toMatch(/rpc\('liste_attente_inscrire'/);
  expect(lire('v2-atelier/migrations-proposees/v2_207_liste_attente_porte_fermee.sql')).toMatch(/revoke all on function public\.liste_attente_inscrire\([^)]*\) from public, anon, authenticated;/);
});
test('ce que lit la personne quand l’anti-robot ne passe pas', () => {
  const Liste = require('../../v2/js/liste-attente.js');
  expect(Liste.phraseDErreur({ captcha: 'script', message: 'x' })).toMatch(/Chrome ou Safari/);
  [{ captcha: 'refus' }, { message: 'robot' }].forEach((e) => expect(Liste.phraseDErreur(e)).toMatch(/anti-robot[\s\S]*restent à l’écran[\s\S]*Chrome ou Safari/));
  expect(Liste.phraseDErreur({ captcha: 'delai' })).toMatch(/pas finie[\s\S]*case[\s\S]*coche-la[\s\S]*réessaie/);
});
