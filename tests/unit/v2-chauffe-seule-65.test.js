/** @jest-environment node */
//
// 15/12/2026 (décision d'Aurélien, MOTEUR « Delta du 15/12/2026 — la chauffe seule ») — « + Chauffe » sur un exercice dont le muscle est déjà chaud
// (aucune chauffe d'avant) : UNE ligne à 65 % de la charge de travail × 6 (celles de la visée, au plus 6), au cran le plus proche, jamais au-dessus de
// la charge de travail moins un pas. Avant : le milieu du saut depuis zéro (79 kg → 37,5 kg × 6, 47 %), arrondi vers le bas. Convention [K], calée sur
// les chauffes d'une seule série des comptes (62 à 67 %). Avec une chauffe d'avant, le milieu du dernier saut (I247) ne change pas.
process.env.TZ = 'Europe/Paris';
global.self = global;
require('../../v2/js/modele.js');
require('../../v2/js/palier.js');
require('../../v2/js/profil.js');
require('../../v2/js/periode.js');
const M = require('../../v2/js/moteur.js');

const seule = (e) => M.chauffesDe(Object.assign({ routine: [null], plus: [true] }, e)).lignes[0];

describe('la chauffe seule : 65 % × 6, au plus proche cran', () => {
  test('DISCRIMINANT — tirage poulie à 79 kg, visée 10 : 52,5 kg × 6 (avant : 37,5 kg × 6, 47 %)', () => {
    const l = seule({ equipement: 'poulie', reference: 79, cran: 2.5, reps: 10 });
    expect(l.charge).toBe(52.5);
    expect(l.reps).toBe(6);
  });
  test('DISCRIMINANT — machine à 100 kg : 65 kg × 6 ; haltère à 24 kg : 16 kg × 6', () => {
    expect(seule({ equipement: 'machine', reference: 100, cran: 5, reps: 10 }).charge).toBe(65);
    expect(seule({ equipement: 'haltere', reference: 24, cran: 2, reps: 10 }).charge).toBe(16);
  });
  test('les reps suivent la visée, au plus 6 : visée 4 → 4 reps', () => {
    expect(seule({ equipement: 'barre', reference: 135, reps: 4 }).reps).toBe(4);
    expect(seule({ equipement: 'poulie', reference: 79, cran: 2.5, reps: 15 }).reps).toBe(6);
  });
  test('jamais au-dessus de la charge de travail moins un pas : une petite charge (20 kg, pas 2,5) reste sous 20', () => {
    const l = seule({ equipement: 'poulie', reference: 20, cran: 2.5, reps: 12 });
    expect(l.charge).toBe(12.5);
    expect(l.charge).toBeLessThanOrEqual(17.5);
  });
  test('avec une chauffe d\'avant, le milieu du dernier saut ne change pas (I247)', () => {
    const r = M.chauffesDe({ equipement: 'barre', reference: 135, deja_sollicite: false, routine: [10, 6, 3, 1, null], plus: [false, false, false, false, true], reps: 4 });
    expect(r.lignes.map((l) => l.charge)).toEqual([20, 70, 100, 120, 125]);
  });
  test('la ligne dit « sous 79 kg », sans citer un saut', () => {
    const r = M.chauffesDe({ equipement: 'poulie', reference: 79, cran: 2.5, routine: [null], plus: [true], reps: 10 });
    expect(String(r.phrase).replace(/[\u00a0\u202f]/g, ' ')).toBe('Chauffe ajoutée : 52,5 kg × 6, sous 79 kg.');
  });
});
