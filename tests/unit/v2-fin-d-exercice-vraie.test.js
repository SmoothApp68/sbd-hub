/** @jest-environment node */
//
// 24/12/2026 — LA PHRASE DE FIN D'EXERCICE NE DIT QUE CE QUI A ÉTÉ FAIT : un test tenté n'est jamais dit « pas fait », « toutes tes séries » compte celle
// qui est restée plus légère, une charge restée à 0 rep ne « tient » pas (recompté sur 120 vies simulées).

process.env.TZ = 'Europe/Paris';
require('../../v2/js/modele.js');
require('../../v2/js/palier.js');
require('../../v2/js/profil.js');
require('../../v2/js/periode.js');
const M = require('../../v2/js/moteur.js');

const sp = (t) => String(t).replace(/[\u00a0\u202f]/g, ' ');
const sr = (kg, reps) => ({ id: kg + 'x' + reps, type_serie: 'travail', role: 'palier', charge_kg: kg, reps });
// `avant` : la consigne du jour ; `votantes` : les séries que la consigne d'après a comptées ; `faites` : toutes les séries de travail du jour.
function verdict(avant, votantes, faites, apres) {
  const cAvant = Object.assign({ etat: 'test_propose', zone: 'hypertrophie', palier: 25, niveau: 10, n: 3 }, avant);
  const cApres = Object.assign({ etat: 'progression', zone: 'hypertrophie', palier: 25, niveau: 10, ligne: { charge: 25, vise: 10 }, haut: null, n: 3,
    fondement: { seance: votantes, reps: votantes.map((s) => s.reps), date: '2026-10-08T10:00:00Z' } }, apres);
  return sp(M.constatDuJour(cAvant, cApres, 'normal', 27.5, { series: faites.map((q) => ({ charge_kg: q[0], reps: q[1] })) }, '2026-10-08T10:00:00Z').verdict);
}
const TEST = { ligne: { charge: 25, vise: 10 }, haut: { charge: 27.5, vise: 7, k: 1 },
  fondement: { seance: [sr(25, 10), sr(25, 10), sr(25, 10)], reps: [10, 10, 10], date: '2026-10-01T10:00:00Z' } };
const MONTEE = { etat: 'etend', ligne: { charge: 25, vise: 10 }, haut: { charge: 27.5, vise: 9, k: 2 },
  fondement: { seance: [sr(25, 10), sr(25, 10), sr(27.5, 9)], reps: [10, 10], date: '2026-10-01T10:00:00Z' } };

test.each([[0], [2], [7]])('⚠️ un test tenté (%i reps) n’est jamais dit « pas fait » : la séance se dit en entier', (reps) => {
  const v = verdict(TEST, [sr(25, 10), sr(25, 10)], [[25, 10], [25, 10], [27.5, reps]]);
  expect(v).toBe('Aujourd\'hui : 25 kg × 10, 10, 27,5 kg × ' + reps + '.');
});
test('un test laissé de côté se nomme toujours', () => {
  expect(verdict(TEST, [sr(25, 10), sr(25, 10), sr(25, 10)], [[25, 10], [25, 10], [25, 10]]))
    .toBe('Aujourd\'hui : 25 kg × 10, 10, 10. Le test à 27,5 kg n\'a pas été fait.');
});
test('⚠️ une série restée à l’ancienne charge : « sur 2 séries », jamais « sur toutes tes séries »', () => {
  const v = [sr(27.5, 9), sr(27.5, 9)], ap = { palier: 27.5, niveau: 9, ligne: { charge: 27.5, vise: 10 } };
  expect(verdict(MONTEE, v, [[25, 10], [27.5, 9], [27.5, 9]], ap)).toBe('27,5 kg × 9, 9 : ta nouvelle charge tient sur 2 séries, au bas de ta zone.');
  expect(verdict(MONTEE, v, [[27.5, 9], [27.5, 9]], ap)).toBe('27,5 kg × 9, 9 : ta nouvelle charge tient sur toutes tes séries.');
});
test('⚠️ deux séries à 0 rep ne « tiennent » pas', () => {
  const v = verdict(MONTEE, [sr(27.5, 0), sr(27.5, 0)], [[27.5, 0], [27.5, 0]], { etat: 'zero_rep', zone: null, palier: 27.5, niveau: null });
  expect(v).not.toMatch(/tient/);
  expect(v).toBe('Aujourd\'hui : 27,5 kg × 0, 0.');
});
test('⚠️ une série à 0 rep en plus : la séance se dit, jamais « Cible faite »', () => {
  const l = { etat: 'progression', ligne: { charge: 25, vise: 10 }, haut: null, n: 2, niveau: 10, fondement: { seance: [sr(25, 10), sr(25, 10)], reps: [10, 10], date: '2026-10-01T10:00:00Z' } };
  expect(verdict(l, [sr(25, 10), sr(25, 10)], [[25, 10], [25, 10], [25, 0]])).toBe('Aujourd\'hui : 25 kg × 10, 10, 0.');
  expect(verdict(l, [sr(25, 10), sr(25, 10)], [[25, 10], [25, 10]])).toBe('Cible faite : 25 kg × 10, 10.');
});
test('⚠️ une seule série, et c’était le test : jamais « Pas encore … pour une cible » que l’écran n’a pas montrée', () => {
  const fait = [sr(25, 8)], ap = { niveau: 8 };
  expect(verdict(Object.assign({ n: 2 }, TEST), fait, [[25, 8]], ap)).toBe('Aujourd\'hui : 25 kg × 8.');
  expect(verdict(Object.assign({ n: 2, uneSerie: true }, TEST), fait, [[25, 8]], ap)).toBe('Aujourd\'hui : 25 kg × 8.');
});
