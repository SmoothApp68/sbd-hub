/** @jest-environment node */
// La montre tenue par l'app Android (23/12/2026) : le contrat entre la page et `Montre.java`, joué avec une enveloppe de papier.
const fs = require('fs');
const path = require('path');
const N = require('../../v2/js/montre-native.js');
const lire = (f) => fs.readFileSync(path.join(__dirname, '../..', f), 'utf8');
const JAVA = lire('android/app/src/main/java/app/trainbase/Montre.java');

function bac(version) {
  const ouvertes = [], ecouteurs = [], ordres = [], mesures = [], etats = [], minuteurs = [];
  let depuis = 0;
  const document = { visibilityState: 'visible' };
  const m = N.creer({
    fenetre: { document, addEventListener: (n, f) => { if (n === 'message') ecouteurs.push(f); } }, version: version === undefined ? N.ENVELOPPE_MIN : version,
    minuteur: (f, ms) => { minuteurs.push({ f, ms }); return minuteurs.length - 1; }, arreter: (id) => { minuteurs[id] = null; }, ouvrir: (a) => ouvertes.push(a),
    depuis: () => depuis, surMesures: (l) => mesures.push(...l), surEtat: () => etats.push(m.etat())
  });
  const port = { postMessage: (t) => ordres.push(JSON.parse(t)) };
  const etat = (plus) => JSON.stringify({ montre: Object.assign({ possible: true, etat: 'eteint', raison: '', nom: '', connue: false, liste: [] }, plus) });
  return { m, ouvertes, ordres, mesures, etats, document, etat, ouvrir: (plus, e) => ecouteurs.forEach((f) => f(Object.assign({ data: etat(plus), ports: [port], source: null }, e))),
    dire: (plus) => port.onmessage({ data: etat(plus) }), ranger: (s) => { depuis = s; },
    sonner: (ms) => { const i = minuteurs.findIndex((x) => x && x.ms === ms); const f = minuteurs[i].f; minuteurs[i] = null; f(); }, attentes: () => minuteurs.filter(Boolean).map((x) => x.ms) };
}

test('hors de l’app Android, ou dans une version d’avant : rien n’est possible, rien n’est écouté', () => {
  const b = bac(N.ENVELOPPE_MIN - 1);
  b.ouvrir();
  expect([b.m.possible(), b.m.etat(), b.m.connue()]).toEqual([false, 'eteint', false]);
});
test('⚠️ une autre fenêtre ne peut pas se faire passer pour l’app', () => {
  const b = bac();
  b.ouvrir({}, { source: {} });
  expect(b.m.possible()).toBe(false);
});
test('un téléphone qui ne le permet pas (Android 11) : la montre du navigateur garde la main', () => {
  const b = bac();
  b.ouvrir({ possible: false });
  expect(b.m.possible()).toBe(false);
});
test('⚠️ les mesures : demandées depuis la dernière seconde RANGÉE, au rythme prévu, jamais page cachée', () => {
  const b = bac();
  b.ouvrir({ etat: 'direct', seance: 's', nom: 'Montre A', connue: true });
  b.dire({ etat: 'direct', seance: 's', nom: 'Montre A', connue: true, points: [[100, 120], [101, 121]] });
  expect(b.mesures).toEqual([{ quand: 100000, bpm: 120 }, { quand: 101000, bpm: 121 }]);
  b.ranger(101); b.sonner(N.LECTURE_MS);
  expect(b.ordres.pop()).toEqual({ montre: 'lire', depuis: 101 });
  b.document.visibilityState = 'hidden'; b.sonner(N.LECTURE_MS);
  expect(b.ordres).toEqual([]);
  expect(b.attentes()).toEqual([N.LECTURE_MS]);
});
test('démarrer, choisir, oublier : les mots du contrat, que l’app Android connaît', () => {
  const b = bac();
  b.ouvrir({ etat: 'recherche', seance: 's', liste: [{ adresse: 'AA', nom: 'Montre B' }] });
  b.m.reprendre('s'); b.m.choisir('AA'); b.m.oublier(); b.m.arreter();
  expect(b.ordres).toEqual([{ montre: 'demarrer', depuis: 0, seance: 's' }, { montre: 'choisir', depuis: 0, adresse: 'AA' }, { montre: 'oublier', depuis: 0 }, { montre: 'arreter', depuis: 0 }]);
  expect([b.m.etat(), b.m.liste()]).toEqual(['connexion', [{ adresse: 'AA', nom: 'Montre B' }]]);
  ['demarrer', 'choisir', 'lire', 'arreter', 'oublier'].forEach((o) => expect(JAVA).toContain('case "' + o + '":'));
  ['possible', 'etat', 'raison', 'nom', 'connue', 'seance', 'liste', 'points'].forEach((c) => expect(JAVA).toContain('put("' + c + '"'));
  expect(Number(lire('android/app/src/main/java/app/trainbase/LauncherActivity.java').match(/ENVELOPPE = "(\d+)"/)[1])).toBeGreaterThanOrEqual(N.ENVELOPPE_MIN);
});
test('⚠️ la fin attend les dernières mesures, et jamais une app muette', async () => {
  const b = bac();
  b.ouvrir({ etat: 'direct', seance: 's' });
  let fini = false;
  const f = b.m.finir().then(() => { fini = true; });
  await null; expect(fini).toBe(false);
  b.dire({ etat: 'direct', seance: 's', points: [[200, 140]] });
  await f; expect(b.mesures).toEqual([{ quand: 200000, bpm: 140 }]);
  const g = b.m.finir(); b.sonner(N.ADIEU_MS); await g;
});
test('⚠️ la question d’Android : ouverte par la page, une fois, sur un toucher, jamais toute seule', () => {
  const b = bac();
  b.ouvrir({ connue: true });
  b.m.reprendre('s'); b.dire({ question: true, raison: 'bluetooth' });
  expect(b.ouvertes).toEqual([]);
  b.m.connecter('s'); b.dire({ question: true }); b.dire({ question: true });
  expect(b.ouvertes).toEqual([N.QUESTION]);
  b.m.connecter('s'); b.dire({ etat: 'recherche', seance: 's' }); b.dire({ question: true });
  expect(b.ouvertes).toHaveLength(1);
  const manifeste = lire('android/app/src/main/AndroidManifest.xml');
  const [, hote, schema] = N.QUESTION.match(/^intent:\/\/(\w+)#Intent;scheme=(\w+);/);
  expect(manifeste).toMatch(new RegExp('PermissionMontre"[\\s\\S]{0,600}android:scheme="' + schema + '" android:host="' + hote + '"'));
  expect(JAVA).toContain('put("question", true)');
  expect(JAVA).not.toContain('startActivity(');
});
test('une permission refusée ou le Bluetooth éteint se disent', () => {
  const b = bac();
  b.ouvrir({ raison: 'permission' }); expect(b.m.raison()).toMatch(/réglages du téléphone/);
  b.dire({ raison: 'bluetooth' }); expect(b.m.raison()).toMatch(/Bluetooth du téléphone est éteint/);
});
