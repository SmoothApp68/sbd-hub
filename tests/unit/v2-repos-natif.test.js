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
const MOTS = { texte: 'Ensuite : Squat, série 3 sur 5, 100 kg × 5', valeur: '100 kg × 5', nom: 'Squat' };
const repos = (cible) => ({ depuis: T0, cible: cible });
function bac(o) {
  const vivantes = {}, journal = [];
  const titres = [], reg = {
    showNotification: async (titre, opt) => { titres.push(titre); journal.push('pose ' + opt.tag + ' ' + (opt.timestamp ? (opt.timestamp - T0) / 1000 : titre + ' | ' + opt.body)); vivantes[opt.tag] = { close: () => { journal.push('retire ' + opt.tag); delete vivantes[opt.tag]; } }; },
    getNotifications: async ({ tag }) => (vivantes[tag] ? [vivantes[tag]] : [])
  };
  const env = Object.assign({ version: 2, Notification: { permission: 'granted', requestPermission: async () => 'granted' }, serviceWorker: { ready: Promise.resolve(reg) } }, o);
  const n = N.creer(env);
  const suivre = async (c, visible, s, muet) => { n.suivre(c, !!muet, visible, () => MOTS, 15, T0 + s * 1000); for (let i = 0; i < 20; i++) await null; };
  return { n, env, journal, titres, vivantes, suivre };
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
    expect(b.titres).toEqual(['100 kg × 5']);   // l'app lit la série dans le titre, « Repos » s'il n'y en a pas
    expect(lire('android/app/src/main/res/values/strings.xml')).toContain('<string name="repos_en_cours">Repos</string>');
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
    const tic = async (s) => { b.n.suivre(repos(90), false, true, () => { lus++; return { texte: mots, valeur: '', nom: '' }; }, 15, T0 + s * 1000); for (let i = 0; i < 20; i++) await null; };
    await tic(0); await tic(1); mots = 'Squat, 100 kg'; b.n.relire(); await tic(2); await tic(3); b.n.relire(); await tic(4);
    expect([b.journal.length, lus]).toEqual([2, 3]);
    b.n.dejaDit(repos(105), false, T0 + 5000);
    b.n.suivre(repos(105), false, true, () => ({ texte: mots }), 15, T0 + 5000); for (let i = 0; i < 20; i++) await null;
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
    b.n.dejaDit(repos(105), false, T0 + 1000); await b.suivre(repos(105), false, 1);
    expect(b.journal).toEqual(['pose repos 90']);
  });
  test('la question d’Android se pose tant qu’elle n’a pas de réponse, jamais après un refus', async () => {
    let n = 0; const Q = { permission: 'default', requestPermission: async () => { n++; return 'denied'; } };
    const b = bac({ Notification: Q });
    await b.n.demander(); Q.permission = 'denied'; await b.n.demander();
    expect(n).toBe(1);
  });
});

// L'app Android de papier : elle parle la première, répond toujours (sauf `sourde`), et garde les ordres reçus.
function direct(o) {
  const j = { ordres: [], etats: 0, gestes: [], ouvertes: [], raison: '', sourde: false, demandable: true };
  let auMessage, app, reveil = null;
  const port = { addEventListener: (n, f) => { app = f; }, start() {}, postMessage: (t) => { const m = JSON.parse(t); j.ordres.push(m); if (!j.sourde) dire(m.repos === 'demander' ? { question: true } : {}); } };
  const dire = (plus) => app && app({ data: JSON.stringify({ repos: Object.assign({ raison: j.raison, fin: 0, demandable: j.demandable }, plus) }) });
  const b = bac(Object.assign({ version: 6, Notification: { permission: 'denied' }, fenetre: { addEventListener: (n, f) => { auMessage = f; } },
    minuteur: (f) => { reveil = f; return 1; }, arreter: () => { reveil = null; }, ouvrir: (a) => j.ouvertes.push(a), surEtat: () => { j.etats++; }, surGeste: (g, fin) => j.gestes.push([g, fin]) }, o));
  const ouvrir = () => { auMessage({ ports: [port], source: null, data: '{"montre":{}}' }); j.ordres.length = 0; };
  return Object.assign(b, { vide: () => app({ data: '{}' }), j, dire, ouvrir, silence: () => { if (reveil) reveil(); }, auMessage: (e) => auMessage(e), port });
}
describe('la conversation directe (enveloppe 6)', () => {
  test('⚠️ LE CAS DU 24/12 : Chrome refuse le site, Android est d’accord ; le repos et la série partent quand même', async () => {
    const b = direct(); b.ouvrir();
    await b.suivre(repos(90), true, 0); await b.suivre(repos(90), true, 1);
    b.n.suivreSerie(false, () => ({ titre: 'Squat', texte: '100 kg × 5' }));
    expect(b.j.ordres).toEqual([Object.assign({ repos: 'poser', debut: T0, fin: T0 + 90000, muet: false }, MOTS), { repos: 'serie', titre: 'Squat', texte: '100 kg × 5' }]);
    expect([b.journal, b.n.androidSonne(), b.n.pourquoi()]).toEqual([[], true, '']);
  });
  test('un seul chemin : le site autorisé, rien ne part par la notification ; celle d’avant l’ouverture se retire', async () => {
    const b = direct({ Notification: { permission: 'granted' } });
    await b.suivre(repos(90), true, 0); expect(b.journal).toEqual(['pose repos 90']);
    b.ouvrir(); for (let i = 0; i < 20; i++) await null; await b.suivre(repos(90), true, 1);
    expect(b.journal).toEqual(['pose repos 90', 'retire repos']);
    expect(b.j.ordres.map((o) => o.repos)).toEqual(['poser']);
  });
  test('⚠️ l’app n’entend plus : la page le sait, et repasse par la notification si le site l’a', async () => {
    const b = direct({ Notification: { permission: 'granted' } }); b.ouvrir(); b.j.sourde = true;
    await b.suivre(repos(90), true, 0); b.silence();
    await b.suivre(repos(90), true, 4);
    expect([b.j.etats > 0, b.journal.slice(-1)]).toEqual([true, ['pose repos 90']]);
    const c = direct(); c.ouvrir(); c.j.sourde = true; await c.suivre(repos(90), true, 0); c.silence();
    expect([c.n.pourquoi(), c.n.androidSonne()]).toEqual(['fermee', false]);
  });
  test('⚠️ une réponse tardive (page figée un moment) rend la conversation : Android n’est pas laissé seul avec un repos que la page oublie', async () => {
    const b = direct(); b.ouvrir(); b.j.sourde = true; await b.suivre(repos(90), true, 0); b.silence();
    expect(b.n.pourquoi()).toBe('fermee');
    const avant = b.j.etats; b.j.sourde = false; b.dire();
    expect([b.n.pourquoi(), b.j.etats > avant]).toEqual(['', true]);
    await b.suivre(repos(90), true, 88.5);   // la page va sonner : l'app, elle, doit lâcher le repos qu'elle tient encore
    expect([b.j.ordres.slice(-1)[0].repos, b.n.androidSonne()]).toEqual(['retirer', false]);
  });
  test('⚠️ site autorisé, repos posé par lui juste avant la conversation : sa carte retirée, le repos se redit à l’app', async () => {
    const b = direct({ Notification: { permission: 'granted' } });
    b.n.suivre(repos(90), false, true, () => MOTS, 15, T0);   // la notification du site est encore en route
    b.ouvrir(); b.n.suivre(repos(90), false, true, () => MOTS, 15, T0 + 1000);
    const etats = b.j.etats; for (let i = 0; i < 30; i++) await null;
    expect([b.journal, b.j.etats]).toEqual([['pose repos 90', 'retire repos'], etats + 1]);
    await b.suivre(repos(90), true, 2);
    expect(b.j.ordres.map((o) => o.repos)).toEqual(['poser', 'poser']);
  });
  test('⚠️ « −15 s » sur la carte, page visible, moins de 2 s restantes : Android la retire, une seule sonnerie', async () => {
    const b = direct(); b.ouvrir(); await b.suivre(repos(90), true, 0);
    b.n.dejaDit(repos(75), false, T0 + 73500); await b.suivre(repos(75), true, 73.5);
    expect([b.j.ordres.slice(-1)[0].repos, b.n.androidSonne()]).toEqual(['retirer', false]);
  });
  test('⚠️ Chrome refuse et l’app n’a pas encore parlé : rien ne s’accuse avant 3 secondes', () => {
    const b = direct(); expect(b.n.pourquoi()).toBe('');
    b.silence(); expect([b.n.pourquoi(), b.j.etats]).toEqual(['site', 1]);
  });
  test('⚠️ Android refuse : la page sonne elle-même et dit pourquoi ; autorisée, le repos part', async () => {
    const b = direct(); b.j.raison = 'interdit'; b.j.demandable = false; b.ouvrir();
    await b.suivre(repos(90), false, 0);
    expect([b.j.ordres, b.n.androidSonne(), b.n.pourquoi()]).toEqual([[], false, 'interdit']);
    b.n.regler(); expect(b.j.ouvertes).toEqual([N.QUESTION]);
    b.j.raison = ''; b.n.relireLEtat(); await b.suivre(repos(90), true, 2);
    expect([b.j.ordres.slice(-1)[0].repos, b.n.pourquoi()]).toEqual(['poser', '']);
  });
  test('la question d’Android : au premier repos, une fois ; sans demande de la page, rien ne s’ouvre', () => {
    const b = direct(); b.j.raison = 'interdit'; b.ouvrir();
    expect(b.n.pourquoi()).toBe('');
    b.dire({ question: true }); expect(b.j.ouvertes).toEqual([]);
    b.n.demander(); b.dire({ question: true }); expect(b.j.ouvertes).toHaveLength(1);
    b.j.demandable = false; b.dire(); b.n.demander(); expect(b.j.ouvertes).toHaveLength(1);
  });
  test('un geste sur la carte revient avec la nouvelle heure de fin', () => {
    const b = direct(); b.ouvrir(); b.dire({ geste: 'fin', fin: T0 + 105000 }); b.dire({ geste: 'passer' });
    expect(b.j.gestes).toEqual([['fin', T0 + 105000], ['passer', 0]]);
  });
  test('⚠️ un message d’une autre fenêtre n’ouvre rien ; une enveloppe 5 garde la notification', async () => {
    const b = direct({ Notification: { permission: 'granted' } });
    b.auMessage({ ports: [b.port], source: {}, data: '{}' }); b.auMessage({ ports: [], source: null, data: '{}' });
    expect(b.n.reglable()).toBe(false);
    const c = bac({ version: 5, fenetre: { addEventListener: () => { throw new Error('non'); } } }); await c.suivre(repos(90), true, 0);
    expect(c.journal).toEqual(['pose repos 90']);
  });
  test('sans la conversation, « bloqué par Chrome » se dit ; hors de l’app Android, rien', () => {
    expect(bac({ version: 5, Notification: { permission: 'denied' } }).n.pourquoi()).toBe('site');
    expect(bac({ version: 0, Notification: { permission: 'denied' } }).n.pourquoi()).toBe('');
  });
  test('le contrat : les mêmes ordres, les mêmes raisons, la même adresse des deux côtés', () => {
    const java = lire(JAVA + 'Repos.java'), page = lire('v2/js/repos-natif.js');
    expect([...java.matchAll(/case "([a-z-]+)":/g)].map((m) => m[1]).sort()).toEqual([...new Set([...page.matchAll(/envoyer\('([a-z-]+)'/g)].map((m) => m[1]))].sort());
    const raisons = java.match(/private String raison\(\) \{[\s\S]*?\n    \}/)[0];
    expect([...raisons.matchAll(/"([a-z]+)"/g)].map((m) => m[1]).sort()).toEqual(Object.keys(N.POURQUOI).filter((k) => !['site', 'fermee'].includes(k)).sort());
    expect(lire('android/app/src/main/AndroidManifest.xml')).toContain('android:scheme="trainbase" android:host="' + N.QUESTION.match(/intent:\/\/([a-z]+)/)[1] + '"');
    expect(Number(lire(JAVA + 'LauncherActivity.java').match(/ENVELOPPE = "(\d+)"/)[1])).toBeGreaterThanOrEqual(N.ENVELOPPE_DIRECTE);
    expect(java).toMatch(/armer\(\);\s*montrer\(\);[^\n]*\n\s*if \(service == null\) demarrerLeService\(\)/);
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
    expect(repos).toMatch(/if \(dessinee\) b\.setCustomContentView\(carte\(R\.layout\.repos_replie\)\)/);
    expect(repos).toMatch(/setOnClickPendingIntent\(R\.id\.repos_passer, versNous\(PASSER\)\)/);
    expect(lire('android/app/src/main/res/layout/repos_replie.xml')).toContain('@+id/repos_passer');
  });
  test('un seul décompte sur la carte dessinée : celui d’Android, à côté du nom, s’efface (vu en double sur un Honor, 25/12/2026)', () => {
    const java = lire(JAVA + 'Repos.java');
    expect(java).toMatch(/return !simple && !enHautPermis\(\);/);
    expect(java).toMatch(/\.setShowWhen\(!dessinee\)[^\n]*\n\s*\.setUsesChronometer\(!dessinee\)/);
    expect(java).toMatch(/if \(dessinee\) b\.setCustomContentView/);
  });
  test('« L’affiche » : ce que la page envoie à part est lu ; sans lui, la phrase entière ; la jauge n’avance que si la carte se regarde', () => {
    const L = (f) => lire('android/app/src/main/res/layout/' + f + '.xml');
    ['debut', 'fin', 'texte', 'valeur', 'nom'].forEach((c) => expect(repos).toMatch(new RegExp('m\\.opt(Long|String)\\("' + c + '"')));
    expect(repos).toContain('valeur = TextUtils.isEmpty(serieSuivante) ? suite : serieSuivante;');
    expect(repos).toMatch(/private void avancerLaJauge\(\) \{[^}]*!ecran\.isInteractive\(\)\) return;[^}]*serie != null[^}]*affichee\(\)/);
    ['repos_replie', 'repos_deplie'].forEach((f) => ['repos_decompte', 'repos_jauge', 'repos_valeur'].forEach((id) => expect(L(f)).toContain('@+id/' + id)));
    ['repos_fini', 'repos_fini_replie'].forEach((f) => expect(L(f)).toContain('@+id/repos_valeur'));
  });
  test('la conversation coupée par le passage clair / sombre se rouvre ; le message d’essai ne fait rien dans la page', () => {
    const canal = lire(JAVA + 'Canal.java');
    expect(canal).toMatch(/onConfigurationChanged[\s\S]{0,200}postDelayed\(verifier/);
    expect(canal).toMatch(/TAB_SHOWN\) fil\.post\(verifier\)/);
    const b = direct(); b.ouvrir(); const etats = b.j.etats;
    b.vide();
    expect([b.j.etats, b.j.ordres, b.n.pourquoi()]).toEqual([etats, [], '']);
  });
  test('−15 d’abord, +15 ensuite : l’ordre que lit Repos.java', () => {
    expect(N.options({ fin: 1, muet: false }, 'x', 15).actions.map((a) => a.action)).toEqual(['moins', 'plus']);
    expect(repos).toMatch(/versMoins = [^;]*actions\[0\]/);
    expect(repos).toMatch(/versPlus = [^;]*actions\[1\]/);
  });
});
