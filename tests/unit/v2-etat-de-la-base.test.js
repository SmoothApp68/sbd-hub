/** @jest-environment node */
// tests/unit/v2-etat-de-la-base.test.js — /api/etat, lu toutes les 5 minutes par le surveillant extérieur (alerte de panne, 25/12/2026).
//
// Ce qui compte : une base qui ne répond pas donne 503 (sinon personne n'est prévenu), un raté isolé donne 200 (sinon on réveille
// quelqu'un pour rien), et la réponse ne porte jamais rien d'autre que « ok » ou « panne ».

const fs = require('fs');
const path = require('path');

describe('le témoin /api/etat', () => {
  let etat, fetchAvant;
  beforeAll(() => { etat = require('../../functions/api/etat.js'); });
  beforeEach(() => { fetchAvant = global.fetch; });
  afterEach(() => { global.fetch = fetchAvant; });
  const saine = async () => ({ ok: true, json: async () => null });
  const lire = async (env) => { const r = await etat.onRequestGet({ env }); return { statut: r.status, corps: await r.json(), cache: r.headers.get('Cache-Control') }; };

  test('la base répond : 200, un seul appel, jamais mis en cache', async () => {
    global.fetch = jest.fn(saine);
    expect(await lire()).toEqual({ statut: 200, corps: { base: 'ok' }, cache: 'no-store' });
    expect(global.fetch).toHaveBeenCalledTimes(1);
  });
  test('c’est une vraie lecture : la fonction du widget, avec un jeton de longueur valable qu’aucun lien ne porte, et un délai', async () => {
    global.fetch = jest.fn(saine);
    await lire({ SUPABASE_URL: 'https://autre.exemple/', SUPABASE_CLE_PUBLIQUE: 'cle-x' });
    const [url, opts] = global.fetch.mock.calls[0];
    expect(url).toBe('https://autre.exemple/rest/v1/rpc/widget_lire');
    expect(opts.headers.apikey).toBe('cle-x');
    expect(JSON.parse(opts.body).p_jeton.length).toBeGreaterThanOrEqual(32);   // plus court, la base répondrait sans rien lire
    expect(opts.signal).toBeDefined();
  });
  test.each([
    ['une erreur du serveur', async () => ({ ok: false, status: 503, json: async () => null })],
    ['une base muette', async () => { throw new Error('délai dépassé'); }],
    ['une réponse qui n’est pas celle attendue', async () => ({ ok: true, json: async () => ({ message: 'maintenance' }) })],
    ['une réponse illisible', async () => ({ ok: true, json: async () => { throw new Error('pas du JSON'); } })]
  ])('%s, deux fois de suite : 503', async (_nom, panne) => {
    global.fetch = jest.fn(panne);
    expect(await lire({})).toEqual({ statut: 503, corps: { base: 'panne' }, cache: 'no-store' });
    expect(global.fetch).toHaveBeenCalledTimes(2);
  });
  test('un raté isolé ne réveille personne : 200 au second essai', async () => {
    global.fetch = jest.fn(saine).mockImplementationOnce(async () => { throw new Error('réseau'); });
    expect((await lire({})).statut).toBe(200);
  });
  test('l’adresse et la clé de la base ne sont pas recopiées : elles viennent du pont du widget', () => {
    const src = fs.readFileSync(path.join(__dirname, '../../functions/api/etat.js'), 'utf8');
    expect(src).not.toMatch(/supabase\.co|sb_publishable/);
  });
});
