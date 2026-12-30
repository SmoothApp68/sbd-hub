/** @jest-environment node */
//
// 24/12/2026 — UNE SEULE GROSSE SÉRIE : LES PHRASES NE PARLENT PAS DE SÉRIES QUI N'EXISTENT PAS. La consigne se calcule sur les séries de la
// dernière séance ; aujourd'hui, l'exercice peut n'avoir qu'une série de travail (une grosse série puis des séries plus légères). « Sur la dernière
// série », « à toutes tes séries », « une à une », « la dernière sans marge » y sont faux.

process.env.TZ = 'Europe/Paris';
require('../../v2/js/modele.js');
require('../../v2/js/palier.js');
require('../../v2/js/profil.js');
require('../../v2/js/periode.js');
const M = require('../../v2/js/moteur.js');
const S = require('../../v2/js/seance.js');
const T = require('../../v2/js/plan.js');

const sp = (t) => String(t).replace(/[\u00a0\u202f]/g, ' ');
const JOURS = ['2026-12-03', '2026-12-08', '2026-12-13', '2026-12-18'];
// `seances` : pour chaque jour, des `[charge, reps, ressenti]`. `legeres` : séries plus légères de la séance du jour ; le reste est du travail.
function plan(seances, reglage, lignes, legeres) {
  const contrat = seances.map((q, i) => ({ seance: { id: 'h' + i, debut: JOURS[JOURS.length - seances.length + i] + 'T10:00:00Z', fin: JOURS[JOURS.length - seances.length + i] + 'T11:00:00Z' },
    series: q.map((x, k) => ({ id: 'h' + i + '_' + k, rang: k + 1, type_serie: 'travail', charge_kg: x[0], reps: x[1], rpe: null, ressenti: x[2] || null, douleur: null, validee_a: '2026-12-01T10:00:00Z' })) }));
  const debut = '2026-12-23T10:00:00Z', c = M.consigneDExercice(contrat, null, debut, { mesure: 'charge_reps', equipement: 'barre', reglage: reglage || 'normal' });
  let n = 0;
  const id = () => 's' + (++n);
  const se = S.ajouterExercice(S.creer({ id: 'S1', userId: 'u', idSerie: id }), 'x', id, { series: lignes });
  se.exercices[0].series.forEach((s, i) => { if (i >= lignes - legeres) { s.type_serie = 'recul'; s.reps_visees = 12; } });
  const e = { seance: { id: 'S1', debut, edition: false, exercices: se.exercices }, consignes: { x: c }, reglage: reglage || 'normal', paris: [], suites: {},
    catalogue: { x: { equipement: 'barre', mesure: 'charge_reps', pas: 2.5 } } };
  const p = T.planDeSeance(e), x = p.exercices[0];
  expect(T.verifierPlan(p, e).erreurs).toEqual([]);
  return { etat: c.consigne.etat, gris: sp(x.entete.gris), court: sp(x.entete.court || ''), pourquoi: sp(JSON.stringify(x.pourquoi)), entete: sp(x.entete.jaune.join(' ')) };
}
const PLURIEL = /dernière série|toutes tes séries|une à une|gagne une série|gagnera une série|série d['’]avant|une par séance|la dernière sans marge/;
const s4 = (kg, r) => r.map((q) => [kg, q]);
// 27/12/2026 : l'échelle des séries (un cran testé à la dernière) ne vaut plus que pour un gros cran : haltères, 20 → 24 kg.
const H12 = s4(20, [12, 12, 12, 12]);
const vingtPlus = (k, r) => [H12, s4(20, Array(4 - k).fill(12)).concat(s4(24, Array(k).fill(r)))];
const CAS = [
  ['test_propose', 'normal', [H12], "t'y installer."],
  ['garde', 'normal', vingtPlus(1, 9), 'est au bas de ta zone : on le garde.'],
  ['etend', 'normal', vingtPlus(1, 11), 'est dans ta zone : on le garde.'],
  ['rejoint', 'normal', vingtPlus(2, 10), 'Ta série passe à 24 kg.'],
  ['attend', 'prudent', vingtPlus(2, 10), 'Ta série passe à 24 kg.'],
  ['tout_passe', 'franc', vingtPlus(1, 12), 'tout passe à 24 kg.'],
  ['progression', 'normal', [s4(20, [10, 8, 7, 6])], 'Ta cible : 20 kg × 8.']
];

test.each(CAS)('⚠️ %s (%s) : une grosse série et trois plus légères, aucune phrase ne parle de plusieurs séries', (etat, reglage, h, fin) => {
  const seule = plan(h, reglage, 4, 3), quatre = plan(h, reglage, 4, 0);
  expect(seule.etat).toBe(etat);
  expect(seule.gris.slice(-fin.length)).toBe(fin);
  [seule.gris, seule.court, seule.pourquoi, seule.entete].forEach((t) => expect(t).not.toMatch(PLURIEL));
  expect(quatre.gris + quatre.pourquoi).toMatch(/séries?/);   // quatre séries : la consigne garde ses mots
  if (etat !== 'rejoint') expect(quatre.gris + quatre.pourquoi).toMatch(PLURIEL);
});

test('une seule série faite la fois d’avant, à fond : « sans marge », jamais « la dernière »', () => {
  const r = plan([[[80, 9]], [[80, 9, 'reste_0']]], 'normal', 4, 3);
  expect(r.gris).toMatch(/80 kg × 9, sans marge\. (Tu restes|Ta cible)/);
  const dix = plan([[[80, 10, 'reste_0']]], 'normal', 4, 3);
  expect(dix.gris).toMatch(/80 kg × 10, sans marge\. Tu restes/);
  expect(dix.pourquoi).toMatch(/[Tt]a série était sans marge/);
  expect(dix.pourquoi).toContain('Ta série y a fait 10.');
  const deux = plan([[[80, 10], [80, 10, 'reste_0']]], 'normal', 4, 3);
  expect(deux.gris).toContain('10, 10, la dernière sans marge');
});

test('deux visées à égale distance (8 et 12, pour 10 aujourd’hui) : une séance ne se lit que sur une des deux', () => {
  const s = (kg, reps, t) => ({ charge_kg: kg, reps, type_serie: t, hors_calcul: false, rpe: null, ressenti: null });
  const l = M.seanceAuxReps({ cible: 12, cibles: [12, 8], series: [s(100, 5, 'travail'), s(70, 12, 'recul'), s(80, 8, 'recul')] }, 10);
  expect(l.cible).toBe(8);
  expect(l.series.filter((x) => x.type_serie === 'recul').map((x) => x.reps)).toEqual([8]);
});

// L'annonce de fin d'exercice : la série du jour est faite, la prochaine fois n'en a qu'une (hors routine : le compte du jour ; sinon celui de la routine).
function annonce(seances, faite, deRoutine) {
  const contrat = seances.map((q, i) => ({ seance: { id: 'h' + i, debut: JOURS[JOURS.length - seances.length + i] + 'T10:00:00Z', fin: JOURS[JOURS.length - seances.length + i] + 'T11:00:00Z' },
    series: q.map((x, k) => ({ id: 'h' + i + '_' + k, rang: k + 1, type_serie: 'travail', charge_kg: x[0], reps: x[1], rpe: null, ressenti: x[2] || null, douleur: null, validee_a: '2026-12-01T10:00:00Z' })) }));
  const debut = '2026-12-23T10:00:00Z', opt = { mesure: 'charge_reps', equipement: 'barre', reglage: 'normal' };
  const c = M.consigneDExercice(contrat, null, debut, opt);
  let n = 0;
  const id = () => 's' + (++n);
  const se = S.ajouterExercice(S.creer({ id: 'S1', userId: 'u', idSerie: id }), 'x', id, { series: 1 }), exo = se.exercices[0];
  Object.assign(exo.series[0], { charge_kg: faite[0], reps: faite[1], ressenti: faite[2] || null, validee_a: '2026-12-23T10:05:00Z' });
  if (deRoutine) exo.routine_exercise_id = 'r1';
  const u = M.suiteDExercice(contrat, { seance: { id: 'S1', debut }, series: [Object.assign({}, exo.series[0], { rang: 1 })] }, null, '2026-12-23T11:00:00Z', opt);
  const e = { seance: { id: 'S1', debut, edition: false, exercices: se.exercices }, consignes: { x: c }, reglage: 'normal', paris: [],
    suites: { x: { consigne: u.apres.consigne, cranSuivant: u.cranSuivant } }, escalier: { seriesRoutine: deRoutine ? { x: deRoutine } : {} },
    catalogue: { x: { equipement: 'barre', mesure: 'charge_reps', pas: 2.5 } } };
  const p = T.planDeSeance(e);
  expect(T.verifierPlan(p, e).erreurs.filter((t) => /I16[24]|I26/.test(t))).toEqual([]);
  return sp(p.exercices[0].constat.suite);
}

test('⚠️ l’annonce ne demande jamais une série « sans marge » : c’est la série d’aujourd’hui qui l’était', () => {
  expect(annonce([[[80, 9]]], [80, 10, 'reste_0'])).toBe('La prochaine fois : tu restes à 80 kg × 10, ta série était sans marge.');
});

test('⚠️ l’annonce d’un test ne parle que de la série qui viendra ; la routine qui en compte trois garde ses mots', () => {
  const h = [[[20, 12]]], fait = [20, 12, 'reste_2'];
  const une = annonce(h, fait);
  expect(une).toMatch(/^La prochaine fois : (?:≈ )?22,5 kg × \d+\.$/);
  expect(annonce(h, fait, 1)).toBe(une);
  expect(annonce(h, fait, 3)).toMatch(/puis (?:≈ )?22,5 kg × \d+ sur une série\.$/);
});

test('⚠️ « Pourquoi » : « Ta série … laissait 3 en réserve », « ta série passe à » sans majuscule au milieu de la phrase', () => {
  const une = plan([[[80, 10, 'reste_3_plus']]], 'normal', 4, 3);
  expect(une.pourquoi).toContain('Ta série, 80 kg × 10, laissait 3 en réserve');
  expect(plan([[[80, 10], [80, 10, 'reste_3_plus']]], 'normal', 4, 3).pourquoi).toContain('Ta dernière série, 80 kg × 10, laissait 3 en réserve');
  expect(plan(vingtPlus(2, 10), 'normal', 4, 3).pourquoi).toContain('24 kg est maintenant ta charge de travail : ta série passe à 24 kg.');
});
