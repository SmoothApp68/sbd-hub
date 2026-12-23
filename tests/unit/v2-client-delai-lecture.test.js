//
// 17/12/2026 — une LECTURE Supabase qui pend est coupée au bout de `DELAI_LECTURE_MS` ; les écritures ne sont pas touchées.
// Voir v2/js/client.js (`fetchBorne`). Le SDK reçoit la fonction par `global.fetch`.
const fs = require('fs');
const path = require('path');
const SOURCE = fs.readFileSync(path.join(__dirname, '../../v2/js/client.js'), 'utf8');

describe('client.js : le délai des lectures', () => {
  let appels, options;
  beforeEach(() => {
    jest.useFakeTimers();
    delete window.THClient;
    appels = [];
    options = null;
    window.THConfig = { URL: 'https://x.supabase.co', CLE_PUBLISHABLE: 'k' };
    window.supabase = { createClient: (u, k, o) => { options = o; return {}; } };
    // Un fetch qui ne répond que si on le laisse : il rejette quand son signal est coupé, sinon il pend.
    window.fetch = jest.fn((entree, init) => new Promise((resoudre, rejeter) => {
      appels.push({ entree, init });
      if (init && init.signal) init.signal.addEventListener('abort', () => rejeter(new Error('AbortError')));
      if (init && init.repondre) resoudre({ status: 200 });
    }));
    // eslint-disable-next-line no-new-func
    new Function('self', 'globalThis', SOURCE)(window, window);
    window.THClient.obtenir();
  });
  afterEach(() => { jest.useRealTimers(); });

  test('le client reçoit la fonction par global.fetch', () => {
    expect(typeof options.global.fetch).toBe('function');
    expect(options.global.fetch).toBe(window.THClient.fetchBorne);
  });
  test('une lecture qui pend est coupée au délai, pas avant', async () => {
    const lecture = options.global.fetch('https://x.supabase.co/rest/v1/sessions', { method: 'GET' });
    const verdict = lecture.then(() => 'repondu', (e) => String(e.message));
    jest.advanceTimersByTime(window.THClient.DELAI_LECTURE_MS - 1);
    await Promise.resolve();
    expect(appels[0].init.signal.aborted).toBe(false);
    jest.advanceTimersByTime(1);
    expect(await verdict).toBe('AbortError');
  });
  test('une lecture qui répond à temps n’est pas coupée, et son minuteur est éteint', async () => {
    const lecture = options.global.fetch('https://x.supabase.co/rest/v1/sets', { method: 'GET', repondre: true });
    expect(await lecture).toEqual({ status: 200 });
    jest.advanceTimersByTime(60000);
    expect(appels[0].init.signal.aborted).toBe(false);
  });
  test('sans méthode, c’est une lecture (GET par défaut) ; HEAD aussi', () => {
    options.global.fetch('https://x.supabase.co/a').catch(() => {});
    options.global.fetch('https://x.supabase.co/b', { method: 'HEAD' }).catch(() => {});
    expect(appels[0].init.signal).toBeDefined();
    expect(appels[1].init.signal).toBeDefined();
  });
  test('les écritures ne sont pas touchées : même init, aucun signal ajouté, aucun minuteur', () => {
    ['POST', 'PATCH', 'PUT', 'DELETE'].forEach((m) => {
      const init = { method: m, body: '{}' };
      options.global.fetch('https://x.supabase.co/rest/v1/sets', init);
      expect(appels[appels.length - 1].init).toBe(init);
    });
    expect(jest.getTimerCount()).toBe(0);
  });
  test('un signal du SDK déjà en place reste honoré (le sien coupe aussi)', () => {
    const amont = new AbortController();
    options.global.fetch('https://x.supabase.co/c', { method: 'GET', signal: amont.signal }).catch(() => {});
    amont.abort();
    expect(appels[0].init.signal.aborted).toBe(true);
  });

  // DON-4 (23/12/2026) — service de connexion en panne : le SDK envoie la clé publique à la place du jeton de la personne.
  describe('une personne connectée n’est jamais lue comme un inconnu', () => {
    const anonyme = { headers: new Headers({ Authorization: 'Bearer k' }) };
    const url = 'https://x.supabase.co/rest/v1/sessions';
    afterEach(() => window.localStorage.removeItem('th-v2-auth'));
    test('session rangée, clé publique : rien ne part, et la file le lit comme une panne', async () => {
      window.localStorage.setItem('th-v2-auth', '{}');
      for (const method of ['GET', 'DELETE', 'POST']) {
        const e = await options.global.fetch(url, Object.assign({ method }, anonyme)).catch((x) => x);
        expect(e).toBeInstanceOf(TypeError);
        expect(require('../../v2/js/attente.js').classerLErreur({ message: String(e), code: '' }, {})).toBe('panne');
      }
      expect(appels).toHaveLength(0);
    });
    test('avec son jeton, sans session, ou vers la connexion elle-même : ça part', () => {
      options.global.fetch(url, Object.assign({ method: 'POST' }, anonyme));
      window.localStorage.setItem('th-v2-auth', '{}');
      options.global.fetch(url, { method: 'POST', headers: { Authorization: 'Bearer jeton' } });
      options.global.fetch('https://x.supabase.co/auth/v1/token', Object.assign({ method: 'POST' }, anonyme));
      expect(appels).toHaveLength(3);
    });
  });
});
