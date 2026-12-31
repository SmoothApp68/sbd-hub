/** @jest-environment node */
//
// 31/12/2026 — LE RECORD SE DIT DÈS LA SÉRIE VALIDÉE (delta `2026-12-31-record-a-la-validation.md`). La règle est celle de la
// médaille (`Modele.recordsBattus`) ; ici, ce qui se dit sous chaque série de la séance. Profil et dates inventés.
process.env.TZ = 'Europe/Paris';
global.self = global;
const fs = require('fs');
const path = require('path');
const Modele = require('../../v2/js/modele.js');
require('../../v2/js/profil.js');
require('../../v2/js/palier.js');
require('../../v2/js/moteur.js');
Modele.indexerExercices([{ slug: 'couche', nom: 'Développé couché (Barre)', metrique: 'charge_reps' }, { slug: 'planche', nom: 'Gainage (Planche)', metrique: 'duree' }]);
const norm = (t) => (t === null ? null : String(t).replace(/[\u00a0\u202f]/g, ' '));
const S = (slug, x) => Object.assign({ exercise_slug: slug, type_serie: 'travail', charge_kg: null, reps: null, duree_s: null, distance_m: null }, x);
const C = (charge_kg, reps, x) => S('couche', Object.assign({ charge_kg, reps }, x));
const JOUR = '2026-11-20T10:00:00.000Z';
const avant = (...series) => [{ id: 'h1', debut: '2026-10-12T10:00:00.000Z', series }];
const dits = (hist, series, nom) => series.map((s, i) => {
  const l = Modele.ligneDuRecord(Modele.recordsDansLaSeance(hist, { id: 'x', debut: JOUR, series }, i), nom || 'Développé couché (Barre)', JOUR);
  return l && [l.medaille, norm(l.gras), norm(l.gris)];
});
const HIST = avant(C(80, 5), C(80, 5));
const MIEUX = avant(C(90, 4), C(70, 4));   // 70 kg × 5 n’y bat ni charge, ni force estimée, ni meilleure série

describe('le record dès la série validée', () => {
  test('la charge la plus lourde : la médaille, l’ancien et sa date', () => {
    expect(dits(HIST, [C(85, 5)])).toEqual([[true, 'Charge la plus lourde.', 'Avant : 80 kg, le 12 oct.']]);
  });
  test('une seule médaille par exercice : elle passe à la série qui fait mieux, l’autre n’a plus rien', () => {
    expect(dits(HIST, [C(85, 3), C(87.5, 3)])).toEqual([null, [true, 'Charge la plus lourde.', 'Avant : 80 kg, le 12 oct.']]);
  });
  test('une rep de plus à un poids, sans record : une phrase, sans médaille, une seule fois même refaite', () => {
    expect(dits(MIEUX, [C(70, 5), C(70, 5), C(70, 5)])).toEqual([[false, 'Une rep de plus à 70 kg.', 'Avant : 4 reps, le 12 oct.'], null, null]);
  });
  test('la phrase sans médaille reste quand une autre série a la médaille', () => {
    const r = dits(MIEUX, [C(92.5, 4), C(70, 5), C(70, 5)]);
    expect(r[0][0]).toBe(true);
    expect(r[1]).toEqual([false, 'Une rep de plus à 70 kg.', 'Avant : 4 reps, le 12 oct.']);
    expect(r[2]).toBeNull();
  });
  test('une force estimée battue sans charge plus lourde : la valeur est écrite, la rangée ne la montre pas', () => {
    const r = dits(HIST, [C(77.5, 8)]);
    expect(r[0][0]).toBe(true);
    expect(r[0][1]).toMatch(/^Force estimée : ≈ ?\d+ kg\.$/);
    expect(r[0][2]).toMatch(/^Avant : ≈ ?\d+ kg, le 12 oct\.$/);
  });
  test('rien : série ordinaire, chauffe, première séance d’un exercice', () => {
    expect(dits(HIST, [C(80, 5), C(90, 5, { type_serie: 'chauffe' })])).toEqual([null, null]);
    expect(dits([], [C(85, 5)])).toEqual([null]);
  });
  test('un gainage garde sa phrase, et prend la médaille', () => {
    expect(dits(avant(S('planche', { duree_s: 115 })), [S('planche', { duree_s: 130 })], 'Gainage (Planche)'))
      .toEqual([[true, 'Gainage : 2:10, ton meilleur.', 'Avant : 1:55, le 12 oct.']]);
  });
  test('jamais un bravo ; le récap garde sa lecture (`mieux` vide dès qu’il y a une médaille)', () => {
    const series = [C(92.5, 4), C(70, 5)];
    expect(JSON.stringify(dits(MIEUX, series))).not.toMatch(/bravo/i);
    expect(Modele.recordsBattus(MIEUX, { id: 'x', debut: JOUR, series }, 1).mieux).toEqual([]);
  });
});

test('l’écran : la médaille prend la place de la coche, garde le toucher, et se tait pendant « Je l’inscris ? »', () => {
  const lire = (f) => fs.readFileSync(path.join(__dirname, '../../v2/js', f), 'utf8');
  expect(lire('rendu.js')).toMatch(/if \(medaille\) ok\.appendChild\(medailleGravee\(\)\);/);
  expect(lire('rendu.js')).toMatch(/\(medaille \? ', record' : ''\)/);
  expect(lire('app.js')).toMatch(/return questionDe\(iExo, iSerie\) \? null : faits\.recordSousLaSerie/);
});
