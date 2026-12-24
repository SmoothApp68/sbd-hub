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
const H12 = s4(80, [12, 12, 12, 12]);
const vingtPlus = (k, r) => [H12, s4(80, Array(4 - k).fill(12)).concat(s4(82.5, Array(k).fill(r)))];
const CAS = [
  ['test_propose', 'normal', [H12], 'On teste le cran au-dessus.'],
  ['garde', 'normal', vingtPlus(1, 9), 'est au bas de ta zone : on le garde.'],
  ['etend', 'normal', vingtPlus(1, 11), 'est dans ta zone : on le garde.'],
  ['rejoint', 'normal', vingtPlus(2, 10), 'Ta série passe à 82,5 kg.'],
  ['attend', 'prudent', vingtPlus(2, 10), 'Ta série passe à 82,5 kg.'],
  ['tout_passe', 'franc', vingtPlus(1, 12), 'tout passe à 82,5 kg.'],
  ['progression', 'normal', [s4(80, [10, 8, 7, 6])], 'Ta cible : 80 kg × 8.']
];

test.each(CAS)('⚠️ %s (%s) : une grosse série et trois plus légères, aucune phrase ne parle de plusieurs séries', (etat, reglage, h, fin) => {
  const seule = plan(h, reglage, 4, 3), quatre = plan(h, reglage, 4, 0);
  expect(seule.etat).toBe(etat);
  expect(seule.gris.endsWith(fin)).toBe(true);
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
