/** @jest-environment node */
//
// 15/12/2026 (décision d'Aurélien, MOTEUR « Delta du 15/12/2026 — les chauffes du calage ») — à la fin du calage le coach PROPOSE de ranger en chauffe les premières séries :
// la 1re série dont les reps tombent de 2 ou plus sous la cible reste du travail ; les séries d'avant à moins de 85 % de sa charge sont proposées, à partir de 2 séries d'avant.
// Convention [K]. Rien n'est reclassé ici : la fonction rend des POSITIONS.
process.env.TZ = 'Europe/Paris';
global.self = global;
require('../../v2/js/modele.js');
require('../../v2/js/palier.js');
require('../../v2/js/profil.js');
require('../../v2/js/periode.js');
const M = require('../../v2/js/moteur.js');

const s = (charge, reps, chauffe) => ({ charge, reps, chauffe: chauffe === true });

describe('les chauffes du calage', () => {
  test('DISCRIMINANT — 40, 50, 60, 70 × 8, 75 × 6 sur une cible de 10 : 40 et 50 en chauffe, 60 reste du travail (86 % de 70)', () => {
    const r = M.chauffesDuCalage({ cible: 10, series: [s(40, 10), s(50, 10), s(60, 10), s(70, 8), s(75, 6)] });
    expect(r.iRatee).toBe(3);
    expect(r.indices).toEqual([0, 1]);
    expect(r.charge).toBe(70);
  });
  test('cible tenue partout : rien à proposer', () => {
    expect(M.chauffesDuCalage({ cible: 10, series: [s(40, 10), s(50, 10), s(60, 10), s(70, 10)] })).toBeNull();
  });
  test('moins de 2 séries avant la série ratée : rien', () => {
    expect(M.chauffesDuCalage({ cible: 10, series: [s(50, 10), s(70, 8)] })).toBeNull();
    expect(M.chauffesDuCalage({ cible: 10, series: [s(70, 6)] })).toBeNull();
  });
  test('une baisse d\'une seule rep (plateau 10, 10, 9, 10) ne déclenche rien', () => {
    expect(M.chauffesDuCalage({ cible: 10, series: [s(40, 10), s(50, 10), s(60, 9), s(65, 10)] })).toBeNull();
  });
  test('aucune série sous 85 % de la série ratée : rien', () => {
    expect(M.chauffesDuCalage({ cible: 10, series: [s(60, 10), s(64, 10), s(68, 10), s(70, 7)] })).toBeNull();
  });
  test('les chauffes déjà posées et les séries sans charge ne comptent pas ; un zéro rep ne marque pas le début du travail', () => {
    const r = M.chauffesDuCalage({ cible: 10, series: [s(20, 5, true), s(40, 10), s(50, 10), s(70, 7)] });
    expect(r.indices).toEqual([1, 2]);
    expect(M.chauffesDuCalage({ cible: 10, series: [s(40, 10), s(50, 10), s(70, 0)] })).toBeNull();
  });
  test('entrée absente ou cible inconnue : null', () => {
    expect(M.chauffesDuCalage(null)).toBeNull();
    expect(M.chauffesDuCalage({ cible: null, series: [s(40, 10)] })).toBeNull();
  });
});
