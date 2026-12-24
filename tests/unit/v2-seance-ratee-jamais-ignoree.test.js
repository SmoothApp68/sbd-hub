/** @jest-environment node */
// 24/12/2026 — une séance ratée n'est pas une séance absente (delta `2026-12-24-seance-ratee-jamais-ignoree.md`).
require('../../v2/js/palier.js');
require('../../v2/js/modele.js');
require('../../v2/js/profil.js');
require('../../v2/js/periode.js');
const M = require('../../v2/js/moteur.js');

const JOUR = 86400000, DEPART = Date.parse('2026-01-06T17:00:00Z');
const seance = (i, series) => {
  const d = new Date(DEPART + i * 7 * JOUR).toISOString();
  return { seance: { debut: d, id: 's' + i, routine_id: 'r' }, series: series.map(([kg, reps], j) => ({ charge_kg: kg, reps, type_serie: 'travail', ressenti: null, validee_a: d, rang: j + 1 })) };
};
const tenue = (kg, reps) => [[kg, reps], [kg, reps], [kg, reps], [kg, reps]];
const RATEE = [[56, 11], [54, 11], [52, 10], [48, 12]];   // 56 kg demandés, 13 reps au moins : la première série à la charge demandée, les suivantes plus légères
function consigne(groupes, options) {
  return M.consigneDExercice(groupes, {}, new Date(DEPART + groupes.length * 7 * JOUR).toISOString(), Object.assign({
    slug: 'x', mesure: 'charge_reps', reglage: 'normal', equipement: 'haltere', objectif: 'muscle', debutant: false,
    zonePlan: 'series_longues', zonesDeRoutine: { r: 'series_longues' }, seancesSousConsigne: groupes.map((g) => g.seance.id) }, options));
}
const dateDe = (g) => g.seance.debut;

describe('une séance ratée à la charge demandée compte', () => {
  const avant = [seance(0, tenue(56, 13)), seance(1, tenue(56, 13))];
  test('⚠️ simulation 31017 : la consigne repart de la séance ratée, pas de celle d’avant', () => {
    const g = avant.concat([seance(2, RATEE)]);
    const r = consigne(g);
    expect(r.consigne.fondement.date).toBe(dateDe(g[2]));
    expect(r.nonLues).toBeUndefined();
  });
  test('⚠️ ratée deux fois de suite, la charge baisse : le coach ne redemande pas la même chose sans fin', () => {
    const g = avant.concat([seance(2, RATEE), seance(3, RATEE)]);
    expect(consigne(g).consigne.ligne.charge).toBeLessThan(56);
  });
  test('une séance sans consigne (importée) garde la règle du §7.6 : neutre', () => {
    const g = avant.concat([seance(2, RATEE)]);
    expect(consigne(g, { seancesSousConsigne: ['s0', 's1'] }).consigne.fondement.date).toBe(dateDe(g[1]));
  });
  test('une séance faite sans jamais toucher la charge demandée reste neutre, et le coach le dit', () => {
    const g = avant.concat([seance(2, [[52, 11], [50, 11], [48, 10], [46, 12]])]);
    const r = consigne(g);
    expect(r.consigne.fondement.date).toBe(dateDe(g[1]));
    expect(r.nonLues).toEqual([{ debut: dateDe(g[2]), jour: dateDe(g[2]).slice(0, 10), cause: 'sans_serie' }]);
  });
});

describe('le coach dit la séance qu’il n’a pas lue', () => {
  test('⚠️ neutre dans la zone de la routine alors qu’elle comptait dans l’histoire mêlée : elle est annoncée', () => {
    // Deux séances d'une routine sans zone longue : jugée avec toute l'histoire, la seconde compte ; relue pour la zone longue, aucune de ses séries n'y est.
    const g = [seance(0, [[56, 5], [56, 5], [52, 8], [50, 8]]), seance(1, [[50, 5], [48, 7], [46, 4]])];
    g.forEach((x) => { x.seance.routine_id = 'q'; });
    const r = consigne(g, { zonesDeRoutine: { r: 'series_longues', q: 'mix' } });
    expect(r.consigne.fondement.date).toBe(dateDe(g[0]));
    expect(r.nonLues).toEqual([{ debut: dateDe(g[1]), jour: dateDe(g[1]).slice(0, 10), cause: 'sans_serie' }]);
  });
});

describe('la toute première séance d’un exercice, bien trop lourde', () => {
  // Pendant la recherche, le coach ne donne aucune charge : la séance n'a pas de pari, elle n'est pas « suivie ».
  const premiere = (series, options) => consigne([seance(0, series)], Object.assign({ equipement: 'barre', zonePlan: undefined, correction: 'hypertrophie', seancesSousConsigne: undefined }, options)).consigne;
  test('⚠️ simulation 31007 : 37,5 kg × 1 en 9-12 redescend à une charge faisable, jamais « 37,5 kg × 2 »', () => {
    const k = premiere([[25, 9], [37.5, 1], [32.5, 5]]);
    expect(k.ligne.charge).toBeLessThan(32.5);
    expect(k.ligne.vise).toBe(9);
    expect(k.fondement.recul).toMatchObject({ cause: 'hors_zone', depuis: 37.5 });
  });
  test('à 2 reps du bas de la zone, la charge reste : le seuil est celui de la zone', () => {
    expect(premiere([[32.5, 7], [32.5, 7]]).ligne).toMatchObject({ charge: 32.5, vise: 8 });
  });
  test('dès la deuxième séance, une séance que le coach ne suivait pas n’est plus jugée', () => {
    const k = consigne([seance(0, [[37.5, 1], [37.5, 1]]), seance(1, [[37.5, 2], [37.5, 2]])], { equipement: 'barre', zonePlan: undefined, correction: 'hypertrophie', seancesSousConsigne: undefined }).consigne;
    expect(k.fondement.recul).toBeUndefined();
  });
});
