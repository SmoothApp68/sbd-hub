// Le journal d'erreurs de la bêta (18/12/2026) : nettoyage, plafond du jour, envoi qui ne perd rien.
const E = require('../../v2/js/erreurs.js');

function stockage() {
  const m = {};
  return { getItem: (k) => (k in m ? m[k] : null), setItem: (k, v) => { m[k] = String(v); }, _m: m };
}
let horloge;
function regler(extra) {
  horloge = Date.UTC(2026, 11, 18, 10, 0, 0);
  const s = stockage();
  E._regler(Object.assign({ stockage: s, maintenant: () => horloge, version: 'abc123def4', ecran: () => '/saisie' }, extra));
  return s;
}

describe('nettoyer', () => {
  test('retire identifiants, adresses, nombres longs, jetons et requêtes', () => {
    const t = E.nettoyer('Échec 6e2936e7-1111-2222-3333-444455556666 pour a.b@mail.fr code 1234567 jeton ' +
      'A'.repeat(30) + ' https://x.co/p?token=secret#frag');
    expect(t).not.toMatch(/6e2936e7|@|1234567|AAAAAAAA|secret|frag/);
    expect(t).toMatch(/<id>/); expect(t).toMatch(/<adresse>/); expect(t).toMatch(/<jeton>/);
  });
  test('coupe à 300 caractères', () => { expect(E.nettoyer('x y '.repeat(200)).length).toBe(300); });
  test('une valeur absente donne une chaîne vide', () => { expect(E.nettoyer(null)).toBe(''); });
});

describe('noter', () => {
  test('une ligne porte type, message nettoyé, écran, version et heure', () => {
    regler();
    const l = E.noter('js', { message: 'boom 99999999' });
    expect(l).toMatchObject({ type: 'js', message: 'boom <n>', ecran: '/saisie', version: 'abc123def4' });
    expect(l.quand).toBe('2026-12-18T10:00:00.000Z');
  });
  test('un type inconnu est refusé', () => { regler(); expect(E.noter('autre', { message: 'x' })).toBeNull(); expect(E.enAttente()).toBe(0); });
  test('une entrée refusée de la file garde la table et le code, jamais le contenu', () => {
    regler();
    const l = E.noter('file', { table: 'sets', code: '23514', message: 'entrée refusée' });
    expect(l).toMatchObject({ type: 'file', table_nom: 'sets', code: '23514' });
  });
  test('20 par jour, puis le lendemain repart', () => {
    regler();
    for (let i = 0; i < 25; i++) E.noter('js', { message: 'e' + i });
    expect(E.enAttente()).toBe(20);
    horloge += 24 * 3600 * 1000;
    expect(E.noter('js', { message: 'nouveau' })).not.toBeNull();
  });
  test('sans stockage, rien ne casse', () => { E._regler({}); expect(E.noter('js', { message: 'x' })).toBeNull(); });
});

describe('vider', () => {
  test('un envoi réussi retire les lignes envoyées seulement', async () => {
    regler();
    E.noter('js', { message: 'a' }); E.noter('js', { message: 'b' });
    let vu;
    const n = await E.vider(async (l) => { vu = l; E.noter('js', { message: 'pendant' }); });
    expect(n).toBe(2); expect(vu.map((x) => x.message)).toEqual(['a', 'b']);
    expect(E.enAttente()).toBe(1);
  });
  test('un envoi qui échoue ne perd rien', async () => {
    regler();
    E.noter('js', { message: 'a' });
    await expect(E.vider(async () => { throw new Error('réseau'); })).rejects.toThrow();
    expect(E.enAttente()).toBe(1);
  });
});

describe('installer', () => {
  test('les erreurs de la fenêtre et les promesses rejetées sont notées ; une balise en échec ne l\'est pas', () => {
    const s = stockage();
    const ecouteurs = {};
    const fen = { localStorage: s, location: { pathname: '/progression' }, addEventListener: (n, f) => { ecouteurs[n] = f; } };
    E.installer(fen, { stockage: s, maintenant: () => Date.UTC(2026, 11, 18) });
    ecouteurs.error({ target: fen, message: 'Uncaught TypeError' });
    ecouteurs.error({ target: { tagName: 'SCRIPT' }, message: 'x' });
    ecouteurs.unhandledrejection({ reason: { message: 'refus', code: '42501' } });
    expect(E.enAttente()).toBe(2);
  });
  test('la version est le nom du cache estampé', async () => {
    const v = await E.lireLaVersion({ keys: async () => ['autre', 'trainhub-v2-0a1b2c3d4e'] });
    expect(v).toBe('0a1b2c3d4e');
    expect(await E.lireLaVersion({ keys: async () => { throw new Error('x'); } })).toBe('inconnue');
  });
});
