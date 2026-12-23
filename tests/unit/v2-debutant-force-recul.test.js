/** @jest-environment node */
//
// 17/12/2026 (décision d'Aurélien, Q22 : 5 %) — LE RECUL APRÈS DEUX ÉCHECS DE SUITE : un débutant en Force qui a manqué ses reps deux séances de suite à la même charge recule d'environ 5 %,
// au cran, d'au moins un cran (Starting Strength : « training stall »). Un seul échec : la même charge. Hors Force ou hors débutant : rien ne change.

process.env.TZ = 'Europe/Paris';
require('../../v2/js/modele.js');
require('../../v2/js/palier.js');
require('../../v2/js/profil.js');
require('../../v2/js/periode.js');
const M = require('../../v2/js/moteur.js');

let n = 0;
const brute = (kg, reps, ressenti) => ({ id: 'r' + (++n), rang: n, charge_kg: kg, reps, rpe: null, ressenti: ressenti || null, type_serie: 'travail', exercise_slug: 'cp' });
const jourN = (i) => new Date(Date.UTC(2026, 8, 1 + i * 3, 18)).toISOString();
const FORCE = M.prudenceDeMontee({ debutant: true, objectif: 'force' });
const MUSCLE = M.prudenceDeMontee({ debutant: true, objectif: 'muscle' });
const OPTIONS = { mesure: 'charge_reps', equipement: 'barre', intention: 'progresser', reglage: 'franc', edition: false, debutant: true, zone: 'lourd' };
const reussi = (kg) => [[kg, 5, 'reste_2'], [kg, 5, 'reste_2'], [kg, 5, 'reste_2']];
const rate = (kg) => [[kg, 4, 'reste_1'], [kg, 3, 'reste_0'], [kg, 3, 'reste_0']];
const consigne = (seances, prudence) => {
  const g = seances.map((s, i) => ({ seance: { id: 'H' + i, debut: jourN(i) }, series: s.map(([kg, r, res]) => brute(kg, r, res)) }));
  const avant = new Date(Date.parse(jourN(seances.length - 1)) + 3 * 864e5).toISOString();
  return M.consigneDExercice(g, undefined, avant, Object.assign({}, OPTIONS, { prudence, seancesSousConsigne: seances.map((_, i) => 'H' + i) })).consigne;
};

describe('le recul de 5 % après deux échecs de suite (débutant en Force)', () => {
  test('⚠️ DISCRIMINANT — deux échecs à 62,5 kg : la ligne recule à 60 kg, aux reps visées', () => {
    const c = consigne([reussi(60), rate(62.5), rate(62.5)], FORCE);
    expect(c.ligne.charge).toBe(60);
    expect(c.ligne.vise).toBe(5);
    expect(c.fondement.recul).toEqual({ cause: 'deux_rates', depuis: 62.5, vers: 60, seances: 2 });
  });
  test('à 120 kg : environ 5 %, soit deux crans (115 kg)', () => {
    const c = consigne([reussi(117.5), rate(120), rate(120)], FORCE);
    expect(c.ligne.charge).toBe(115);
  });
  test('un seul échec : la même charge', () => {
    const c = consigne([reussi(60), rate(62.5)], FORCE);
    expect(c.ligne.charge).toBe(62.5);
  });
  test('après le recul réussi, la montée d\'un cran par séance reprend', () => {
    const c = consigne([reussi(60), rate(62.5), rate(62.5), reussi(60)], FORCE);
    expect(c.ligne.charge).toBe(62.5);
  });
  test('témoin — débutant en Muscle : pas de recul', () => {
    const c = consigne([reussi(60), rate(62.5), rate(62.5)], MUSCLE);
    expect(c.fondement && c.fondement.recul).toBeFalsy();
  });
});
