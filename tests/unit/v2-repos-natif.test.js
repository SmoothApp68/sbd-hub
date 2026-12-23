/** @jest-environment node */
// Le repos sur l'écran verrouillé (23/12/2026) : le contrat entre la page (repos-natif.js), le service worker et l'enveloppe Android.
const fs = require('fs');
const path = require('path');
const N = require('../../v2/js/repos-natif.js');
const SW = require('../../v2/service-worker.js');
const S = require('../../v2/js/seance.js');
const lire = (f) => fs.readFileSync(path.join(__dirname, '../..', f), 'utf8');
const JAVA = 'android/app/src/main/java/app/trainbase/';

const T0 = 1000000;
const repos = (cible) => ({ depuis: T0, cible: cible });
function bac(o) {
  const vivantes = {}, journal = [];
  const reg = {
    showNotification: async (titre, opt) => { journal.push('pose ' + opt.tag + ' ' + (opt.timestamp - T0) / 1000); vivantes[opt.tag] = { close: () => { journal.push('retire ' + opt.tag); delete vivantes[opt.tag]; } }; },
    getNotifications: async ({ tag }) => (vivantes[tag] ? [vivantes[tag]] : [])
  };
  const env = Object.assign({ version: 2, Notification: { permission: 'granted', requestPermission: async () => 'granted' }, serviceWorker: { ready: Promise.resolve(reg) } }, o);
  const n = N.creer(env);
  const suivre = async (c, visible, s, muet) => { n.suivre(c, !!muet, visible, () => 'Ensuite : Squat', 15, T0 + s * 1000); for (let i = 0; i < 20; i++) await null; };
  return { n, env, journal, vivantes, suivre };
}

describe('l’enveloppe annoncée', () => {
  test('lue dans l’adresse, retenue pour la session ; ailleurs, zéro', () => {
    const m = {}; const st = { setItem: (k, v) => { m[k] = v; }, getItem: (k) => (k in m ? m[k] : null) };
    expect(N.enveloppe('', st)).toBe(0);
    expect(N.enveloppe('?lancer=demarrer&enveloppe=2', st)).toBe(2);
    expect(N.enveloppe('', st)).toBe(2);
    expect(N.enveloppe('?enveloppe=abc', null)).toBe(0);
  });
  test('⚠️ sans l’enveloppe, sans autorisation : rien ne part, la page sonne', async () => {
    for (const o of [{ version: 0 }, { version: 1 }, { Notification: { permission: 'denied' } }, { serviceWorker: null }]) {
      const b = bac(o); await b.suivre(repos(90), false, 0);
      expect(b.journal).toEqual([]);
      expect(b.n.androidSonne()).toBe(false);
    }
  });
});

describe('un repos', () => {
  test('part une fois, avec son heure de fin ; un rendu par seconde ne renvoie rien', async () => {
    const b = bac(); const c = repos(90);
    for (let s = 0; s < 80; s++) await b.suivre(c, true, s);
    expect(b.journal).toEqual(['pose repos 90']);
  });
  test('⚠️ page visible : retirée avant la fin, la page sonne', async () => {
    const b = bac(); const c = repos(90);
    await b.suivre(c, true, 0); await b.suivre(c, true, 88.5);
    expect(b.journal).toEqual(['pose repos 90', 'retire repos']);
    expect(b.n.androidSonne()).toBe(false);
  });
  test('⚠️ page cachée : Android sonne, la page se tait ; au retour, l’alerte se retire', async () => {
    const b = bac(); const c = repos(90);
    await b.suivre(c, true, 0);
    await b.suivre(c, false, 89); expect(b.n.androidSonne()).toBe(true);
    await b.suivre(null, false, 90);
    expect(b.journal).toEqual(['pose repos 90']);
    await b.suivre(null, true, 200);
    expect(b.journal).toEqual(['pose repos 90', 'retire repos']);
  });
  test('⚠️ page figée puis rouverte après la fin : elle ne sonne pas une seconde fois', async () => {
    const b = bac(); await b.suivre(repos(90), true, 0);
    expect(b.n.androidSonne()).toBe(true);   // lu au premier rendu du retour, avant `suivre`
  });
  test('+15 dans la page : nouvelle heure ; le son coupé change d’étiquette et retire l’ancienne', async () => {
    const b = bac(); await b.suivre(repos(90), true, 0); await b.suivre(repos(105), true, 1); await b.suivre(repos(105), true, 2, true);
    expect(b.journal).toEqual(['pose repos 90', 'pose repos 105', 'pose repos-muet 105', 'retire repos']);
  });
  test('un geste fait sur la notification n’est pas renvoyé', async () => {
    const b = bac(); await b.suivre(repos(90), false, 0);
    b.n.dejaDit(repos(105), false, false, T0 + 1000); await b.suivre(repos(105), false, 1);
    expect(b.journal).toEqual(['pose repos 90']);
  });
  test('la question d’Android se pose tant qu’elle n’a pas de réponse, jamais après un refus', async () => {
    let n = 0; const Q = { permission: 'default', requestPermission: async () => { n++; return 'denied'; } };
    const b = bac({ Notification: Q });
    await b.n.demander(); Q.permission = 'denied'; await b.n.demander();
    expect(n).toBe(1);
  });
});

describe('le service worker', () => {
  const app = lire('v2/service-worker.js');
  test('reconnaît les deux étiquettes, et elles seules', () => {
    expect([N.ETIQUETTE, N.ETIQUETTE_MUETTE].map((tag) => SW.estUnRepos({ tag }))).toEqual([true, true]);
    expect(SW.estUnRepos({ tag: 'reaction' })).toBe(false);
    expect(SW.estUnRepos(null)).toBe(false);
  });
  test('un geste revient à la page, sans naviguer', () => {
    expect(app).toMatch(/if \(estUnRepos\(event\.notification\)\) \{ event\.waitUntil\(direALaPage\(event\.action\)\); return; \}/);
    expect(app).toMatch(/notificationclose[\s\S]{0,120}direALaPage\('passer'\)/);
  });
});

describe('le contrat avec l’enveloppe Android', () => {
  const repos = lire(JAVA + 'Repos.java');
  test('mêmes étiquettes, même pas, même vibration, même version', () => {
    expect(repos).toContain('endsWith("#1' + N.ETIQUETTE + '")');
    expect(repos).toContain('endsWith("#1' + N.ETIQUETTE_MUETTE + '")');
    expect(Number(repos.match(/PAS_MS = ([\d_]+)L/)[1].replace(/_/g, ''))).toBe(S.PAS_REPOS * 1000);
    const page = JSON.parse(lire('v2/js/app.js').match(/VIBRATION_ECHEANCE = (\[[^\]]*\])/)[1]);
    expect(JSON.parse('[' + repos.match(/VIBRATION = \{([^}]*)\}/)[1] + ']')).toEqual([0].concat(page));
    expect(Number(lire(JAVA + 'LauncherActivity.java').match(/ENVELOPPE = "(\d+)"/)[1])).toBeGreaterThanOrEqual(N.ENVELOPPE_MIN);
  });
  test('−15 d’abord, +15 ensuite : l’ordre que lit Repos.java', () => {
    expect(N.options({ fin: 1, muet: false }, 'x', 15).actions.map((a) => a.action)).toEqual(['moins', 'plus']);
    expect(repos).toMatch(/versMoins = [^;]*actions\[0\]/);
    expect(repos).toMatch(/versPlus = [^;]*actions\[1\]/);
  });
});
