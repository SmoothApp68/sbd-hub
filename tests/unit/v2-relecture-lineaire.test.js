/** @jest-environment node */
// 23/12/2026 — le travail d'une consigne ne double plus à chaque séance relue (delta `2026-12-23-une-relecture-une-fois.md`).
// On compte les séries LUES par le moteur, pas des millisecondes : le même nombre sur toutes les machines. La mesure en temps, processeur ralenti, est dans `tests/banc/vitesse.js --a-fond`.
const P = require('../../v2/js/palier.js');
require('../../v2/js/modele.js');
require('../../v2/js/profil.js');
require('../../v2/js/periode.js');
const M = require('../../v2/js/moteur.js');
const Palier = globalThis.THPalier || P;

const JOUR = 86400000, DEPART = Date.parse('2024-01-01T10:00:00Z');
// La barre stagne sept séances puis monte, trois séries par séance ; `ressenti` : l'effort noté partout.
const histoire = (n, ressenti) => Array.from({ length: n }, (_, i) => {
  const d = new Date(DEPART + i * 3 * JOUR).toISOString();
  return { seance: { debut: d, id: i }, series: [7, 6, 5].map((r, j) => ({ charge_kg: 60 + 5 * (Math.floor(i / 7) % 6), reps: r - (i % 3 === 0 ? 1 : 0), type_serie: 'travail', ressenti, validee_a: d, rang: j + 1 })) };
});
function lectures(n, ressenti) {
  const espion = jest.spyOn(Palier, 'repsComptees');
  const g = histoire(n, ressenti);
  M.consigneDExercice(g, {}, new Date(DEPART + n * 3 * JOUR).toISOString(),
    { slug: 'x', mesure: 'charge_reps', reglage: 'normal', equipement: 'barre', objectif: 'muscle', debutant: false, seancesSousConsigne: g.map((_, i) => i) });
  const appels = espion.mock.calls.length;
  espion.mockRestore();
  return appels;
}

describe('une relecture ne se calcule qu’une fois', () => {
  test('l’espion voit les lectures (sinon les tests d’après ne prouvent rien)', () => {
    expect(lectures(10, null)).toBeGreaterThan(100);
  });
  test('⚠️ simulation 1048 : finir ses séries à 0 ne coûte pas plus que les finir avec de la marge', () => {
    [10, 20, 40, 300].forEach((n) => expect(lectures(n, 'reste_0')).toBeLessThan(lectures(n, 'reste_2') * 3));
  });
  test('le travail par séance d’historique reste borné : 300 séances', () => {
    expect(lectures(300, 'reste_0') / 300).toBeLessThan(2000);   // relevé : 1 142 ; avant la correction : 13 731
  });
});
