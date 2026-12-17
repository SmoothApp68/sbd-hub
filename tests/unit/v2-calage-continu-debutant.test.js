/** @jest-environment node */
//
// 16/12/2026 (décision d'Aurélien, Q21, « Ok ») — LE CALAGE CONTINUE AUX SÉANCES SUIVANTES : un débutant qui note « 3 ou plus » en réserve ne reste pas à sa charge pendant que les reps montent
// (C6 : « reps d'abord » quand le cran n'est pas tenable à 2,7 % par rep). Son signal de réserve propose le test d'un cran ; « 2 » ou moins, ou un autre que le débutant : rien ne change.

process.env.TZ = 'Europe/Paris';
require('../../v2/js/modele.js');
require('../../v2/js/palier.js');
require('../../v2/js/profil.js');
require('../../v2/js/periode.js');
const M = require('../../v2/js/moteur.js');

let n = 0;
const brute = (kg, reps, ressenti) => ({ id: 'r' + (++n), rang: n, charge_kg: kg, reps, rpe: null, ressenti: ressenti || null, type_serie: 'travail', exercise_slug: 'cp' });
const jourN = (i) => new Date(Date.UTC(2026, 8, 1 + i * 3, 18)).toISOString();
const DEBUTANT = { plafond: 0.10, unCran: true, raison: 'debutant' };
const OPTIONS = { mesure: 'charge_reps', equipement: 'barre', intention: 'progresser', reglage: 'franc', edition: false };
const consigne = (kg, reps, ressenti, o) => {
  const g = [{ seance: { id: 'H0', debut: jourN(0) }, series: [0, 1, 2].map(() => brute(kg, reps, ressenti)) }];
  const avant = new Date(Date.parse(jourN(0)) + 3 * 864e5).toISOString();
  return M.consigneDExercice(g, undefined, avant, Object.assign({}, OPTIONS, { seancesSousConsigne: ['H0'] }, o || {})).consigne;
};

describe('le calage continue : un débutant à « 3 ou plus » monte d\'un cran', () => {
  test('⚠️ DISCRIMINANT — débutant, 15 kg × 10, « 3 ou plus » : le test du cran (17,5 kg) est proposé, pas « 11 reps »', () => {
    const c = consigne(15, 10, 'reste_3_plus', { debutant: true, prudence: DEBUTANT });
    expect(c.etat).toBe('test_propose');
    expect(c.haut.charge).toBe(17.5);
  });
  test('témoin — le même, hors débutant : les reps d\'abord (C6), aucun test', () => {
    const c = consigne(15, 10, 'reste_3_plus', { debutant: false, prudence: { plafond: 0.10, unCran: false, raison: null } });
    expect(c.etat).toBe('progression');
    expect(c.haut).toBeNull();
    expect(c.fondement.cranGros.intenable).toBe(true);
  });
  test('témoin — débutant qui note « 2 » : les reps d\'abord, la réserve ne dit pas que la charge est légère', () => {
    const c = consigne(15, 10, 'reste_2', { debutant: true, prudence: DEBUTANT });
    expect(c.etat).toBe('progression');
    expect(c.haut).toBeNull();
  });
  test('témoin — débutant sans réponse : les reps d\'abord', () => {
    const c = consigne(15, 10, null, { debutant: true, prudence: DEBUTANT });
    expect(c.etat).toBe('progression');
  });
});
