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
    showNotification: async (titre, opt) => { journal.push('pose ' + opt.tag + ' ' + (opt.timestamp ? (opt.timestamp - T0) / 1000 : titre + ' | ' + opt.body)); vivantes[opt.tag] = { close: () => { journal.push('retire ' + opt.tag); delete vivantes[opt.tag]; } }; },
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
  test('⚠️ la charge corrigée pendant le repos : la carte se redit, une fois ; les mêmes mots ne repartent pas', async () => {
    const b = bac(); let mots = 'Squat, 95 kg', lus = 0;
    const tic = async (s) => { b.n.suivre(repos(90), false, true, () => { lus++; return mots; }, 15, T0 + s * 1000); for (let i = 0; i < 20; i++) await null; };
    await tic(0); await tic(1); mots = 'Squat, 100 kg'; b.n.relire(); await tic(2); await tic(3); b.n.relire(); await tic(4);
    expect([b.journal.length, lus]).toEqual([2, 3]);
    b.n.dejaDit(repos(105), false, true, T0 + 5000);
    b.n.suivre(repos(105), false, true, () => mots, 15, T0 + 5000); for (let i = 0; i < 20; i++) await null;
    expect(b.journal).toHaveLength(2);
  });
  test('⚠️ une carte laissée par une page morte, ou par le compte qui part, se retire', async () => {
    const b = bac({ version: 4 }); ['repos', 'repos-muet', 'serie'].forEach((t) => { b.vivantes[t] = { close: () => { delete b.vivantes[t]; } }; });
    b.n.toutRetirer(); for (let i = 0; i < 40; i++) await null;
    expect(Object.keys(b.vivantes)).toEqual([]);
    await b.suivre(repos(90), true, 0); expect(b.journal).toEqual(['pose repos 90']);
    const app = lire('v2/js/app.js');
    expect(app).toMatch(/function oublierLaMemoireDuCompte\(\) \{[\s\S]{0,500}reposNatif\.toutRetirer\(\)/);
    expect(app).toMatch(/function ecouterLeReposNatif\(\) \{[\s\S]{0,120}reposNatif\.toutRetirer\(\)/);
    expect(app).toMatch(/async function sauverSeance\(\) \{\s*reposNatif\.relire\(\)/);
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

describe('la série à faire', () => {
  const dire = async (b, visible, s) => { b.n.suivreSerie(visible, () => s); for (let i = 0; i < 20; i++) await null; };
  const S1 = { titre: 'Squat · série 3 sur 5', texte: '100 kg × 5' };
  test('part page cachée, une fois ; se retire au retour, ou quand tout est fait', async () => {
    const b = bac({ version: 4 });
    await dire(b, true, S1); expect(b.journal).toEqual([]);
    await dire(b, false, S1); await dire(b, false, S1); await dire(b, true, S1);
    expect(b.journal).toEqual(['pose serie Squat · série 3 sur 5 | 100 kg × 5', 'retire serie']);
    await dire(b, false, null); expect(b.journal).toHaveLength(2);
  });
  test('⚠️ une enveloppe qui ne sait pas la montrer ne reçoit rien', async () => {
    const b = bac({ version: 3 }); await dire(b, false, S1); expect(b.journal).toEqual([]);
  });
  test('les mots : série de travail, échauffement, dégressive', () => {
    const M = require('../../v2/js/modele.js'), l = ['echauffement', 'echauffement', 'travail', 'travail', 'degressive'].map((t) => ({ type_serie: t }));
    expect(l.map((_, i) => M.rangEnMots(l, i))).toEqual(['échauffement 1 sur 2', 'échauffement 2 sur 2', 'série 1 sur 2', 'série 2 sur 2', 'dégressive']);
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
  test('la série : même étiquette, même version que l’enveloppe et que le partage', () => {
    expect(repos).toContain('endsWith("#1' + N.ETIQUETTE_SERIE + '")');
    expect(SW.estUneSerie({ tag: N.ETIQUETTE_SERIE })).toBe(true);
    const version = lire(JAVA + 'LauncherActivity.java').match(/ENVELOPPE = "(\d+)"/)[1];
    expect(Number(version)).toBeGreaterThanOrEqual(N.ENVELOPPE_SERIE);
    expect(lire('android/app/src/main/res/values/strings.xml')).toContain('/partage?enveloppe=' + version + '\\"');
  });
  test('repliée, Android cache les boutons : la carte dessine « Passer » elle-même, sauf là où il interdit un dessin', () => {
    expect(repos).toMatch(/if \(!enHautPermis\(\)\) b\.setCustomContentView\(replie\(\)\)/);
    expect(repos).toMatch(/setOnClickPendingIntent\(R\.id\.repos_passer, versNous\(PASSER\)\)/);
    expect(lire('android/app/src/main/res/layout/repos_replie.xml')).toContain('@+id/repos_passer');
  });
  test('−15 d’abord, +15 ensuite : l’ordre que lit Repos.java', () => {
    expect(N.options({ fin: 1, muet: false }, 'x', 15).actions.map((a) => a.action)).toEqual(['moins', 'plus']);
    expect(repos).toMatch(/versMoins = [^;]*actions\[0\]/);
    expect(repos).toMatch(/versPlus = [^;]*actions\[1\]/);
  });
});
