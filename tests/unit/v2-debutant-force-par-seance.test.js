/** @jest-environment node */
//
// 17/12/2026 (décision d'Aurélien, Q22) — LE DÉBUTANT EN FORCE MONTE D'UN CRAN À CHAQUE SÉANCE RÉUSSIE : toutes les séries au haut de la zone, au moins 2 reps gardées sur la dernière
// (Rippetoe, Helms). La ligne monte, sans le test d'une série. Sans réserve notée, hors Force ou hors débutant : le test habituel. Un échec : on répète la charge.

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
const OPTIONS = { famille: global.THModele.BARRES[1], mesure: 'charge_reps', equipement: 'barre', intention: 'progresser', reglage: 'franc', edition: false, debutant: true, zone: 'lourd' };
const S = (kg, reps, ressenti) => [0, 1, 2].map(() => [kg, reps, ressenti]);
const consigne = (seances, prudence) => {
  const g = seances.map((s, i) => ({ seance: { id: 'H' + i, debut: jourN(i) }, series: s.map(([kg, r, res]) => brute(kg, r, res)) }));
  const avant = new Date(Date.parse(jourN(seances.length - 1)) + 3 * 864e5).toISOString();
  return M.consigneDExercice(g, undefined, avant, Object.assign({}, OPTIONS, { prudence, seancesSousConsigne: seances.map((_, i) => 'H' + i) })).consigne;
};

describe('le débutant en Force monte d\'un cran par séance réussie', () => {
  test('la prudence porte `parSeance` pour le seul débutant en Force', () => {
    expect(FORCE.parSeance).toBe(true);
    expect(MUSCLE.parSeance).toBe(false);
    expect(M.prudenceDeMontee({ debutant: false, objectif: 'force' }).parSeance).toBe(false);
    expect(M.prudenceDeMontee({ debutant: true }).parSeance).toBe(false);
  });
  test('⚠️ DISCRIMINANT — 3 × 5 à 60 kg, « 2 » en réserve : la ligne monte à 62,5 kg, aucun test', () => {
    const c = consigne([S(60, 5, 'reste_2')], FORCE);
    expect(c.etat).toBe('progression');
    expect(c.ligne.charge).toBe(62.5);
    expect(c.haut).toBeNull();
  });
  test('⚠️ DISCRIMINANT — barre à vide : 3 × 5 à 20 kg, « 2 » en réserve → 22,5 kg (un cran, +12,5 %, n\'est pas un saut) ; sans réserve notée, les reps d\'abord', () => {
    expect(consigne([S(20, 5, 'reste_2')], FORCE).ligne.charge).toBe(22.5);
    expect(consigne([S(20, 5, null)], FORCE).ligne.charge).toBe(20);
  });
  test('« 3 ou plus » : un seul cran, jamais deux', () => {
    const c = consigne([S(60, 5, 'reste_3_plus')], FORCE);
    expect(c.ligne.charge).toBe(62.5);
  });
  test('et à la séance suivante, encore un cran', () => {
    const c = consigne([S(60, 5, 'reste_2'), S(62.5, 5, 'reste_2')], FORCE);
    expect(c.ligne.charge).toBe(65);
  });
  test('témoin — « 1 » en réserve : le test habituel, la ligne ne monte pas', () => {
    const c = consigne([S(60, 5, 'reste_1')], FORCE);
    expect(c.fondement.monte).toMatchObject({ de: 60, cause: 'haut' });   // 27/12/2026 : la même charge, à toutes les séries, avec le retour à 60 kg
  });
  test('témoin — réserve non notée : le test habituel', () => {
    const c = consigne([S(60, 5, null)], FORCE);
    expect(M.ligneQuiEssaie(c)).not.toBeNull();
  });
  test('⚠️ DISCRIMINANT (19/12) — barre à vide sans réserve ou à « 1 » : la Force progresse par la charge (le test du cran), pas par les reps d\'abord (C6)', () => {
    for (const res of [null, 'reste_1']) {
      const c = consigne([S(20, 5, res)], FORCE);
      expect(c.etat).toBe('test_propose');
      expect(c.ligne).toEqual({ charge: 20, vise: 5 });
      expect(c.haut.charge).toBe(22.5);
    }
  });
  test('⚠️ DISCRIMINANT (19/12) — le confirmé en Force, barre à vide sans réserve : le test du cran aussi, jamais les reps d\'abord ; le confirmé en Muscle garde C6', () => {
    const CF = M.prudenceDeMontee({ debutant: false, objectif: 'force' });
    const CM = M.prudenceDeMontee({ debutant: false, objectif: 'muscle' });
    expect(CF.chargeAvantLesReps).toEqual({ barre: true, autre: false });
    expect(CM.chargeAvantLesReps).toEqual({ barre: false, autre: false });
    const sans = (p) => { const g = [{ seance: { id: 'H0', debut: jourN(0) }, series: S(20, 5, null).map(([kg, r]) => brute(kg, r, null)) }];
      return M.consigneDExercice(g, undefined, new Date(Date.parse(jourN(0)) + 3 * 864e5).toISOString(), Object.assign({}, OPTIONS, { debutant: false, prudence: p, seancesSousConsigne: ['H0'] })).consigne; };
    expect(sans(CF).etat).toBe('test_propose');
    expect(sans(CM).ligne.vise).toBe(6);
  });
  test('⚠️ DISCRIMINANT (19/12) — la fiche dit QUELS exercices : Force et Les deux = la barre principale ; un accessoire garde C6 ; Muscle jamais', () => {
    const base = (obj, famille) => { const g = [{ seance: { id: 'H0', debut: jourN(0) }, series: S(20, 5, null).map(([kg, r]) => brute(kg, r, null)) }];
      return M.consigneDExercice(g, undefined, new Date(Date.parse(jourN(0)) + 3 * 864e5).toISOString(), Object.assign({}, OPTIONS, { famille, debutant: false, prudence: M.prudenceDeMontee({ debutant: false, objectif: obj }), seancesSousConsigne: ['H0'] })).consigne; };
    const COUCHE = global.THModele.BARRES[1];
    expect(base('les_deux', COUCHE).etat).toBe('test_propose');
    expect(base('force', COUCHE).etat).toBe('test_propose');
    expect(base('muscle', COUCHE).ligne.vise).toBe(6);
    expect(base('force', null).ligne.vise).toBe(6);
  });
  test('⚠️ DISCRIMINANT (19/12) — la règle suit le BLOC : un profil Force en zone Hypertrophie (9-12) sur la barre retrouve les reps d\'abord ; en zone Lourd ou Mix, la charge', () => {
    const run = (zone, reps) => { const g = [{ seance: { id: 'H0', debut: jourN(0) }, series: S(20, reps, null).map(([kg, r]) => brute(kg, r, null)) }];
      return M.consigneDExercice(g, undefined, new Date(Date.parse(jourN(0)) + 3 * 864e5).toISOString(), Object.assign({}, OPTIONS, { zone, debutant: false, prudence: M.prudenceDeMontee({ debutant: false, objectif: 'force' }), seancesSousConsigne: ['H0'] })).consigne; };
    expect(run('hypertrophie', 9).etat).toBe('progression');
    expect(run('hypertrophie', 9).ligne.vise).toBe(10);
    expect(run('lourd', 5).etat).toBe('test_propose');
    expect(run('mix', 8).etat).toBe('test_propose');
  });
  test('témoin (19/12) — le même débutant en Muscle : les reps d\'abord (C6), la règle se lit par la fiche', () => {
    const c = consigne([S(20, 5, null)], MUSCLE);
    expect(c.etat).toBe('progression');
    expect(c.ligne).toEqual({ charge: 20, vise: 6 });
  });
  test('témoin — débutant en Muscle : le test habituel, même avec « 2 »', () => {
    const c = consigne([S(60, 5, 'reste_2')], MUSCLE);
    expect(c.fondement.monte).toMatchObject({ de: 60, cause: 'haut' });
  });
  test('un échec à la charge montée : on répète la même charge (pas de recul)', () => {
    const rate = [[62.5, 4, 'reste_1'], [62.5, 3, 'reste_0'], [62.5, 3, 'reste_0']];
    const c = consigne([S(60, 5, 'reste_2'), rate], FORCE);
    expect(c.ligne.charge).toBe(62.5);
  });
});
