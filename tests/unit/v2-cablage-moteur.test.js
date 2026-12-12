/** @jest-environment node */
//
// Lot « câblage » G3 — le moteur exporte, le plan lit : aucun texte, aucun seuil, aucune règle ne change.
//   · les fourchettes de reps des offres (« Passer à 6-8 reps ») se fabriquent depuis `ZONES` (`Moteur.fourchetteDe`) ;
//   · les phrases de chauffe que I16 / I149 cherchent sont celles du moteur ;
//   · les bornes de I78 / I82 (écart 5 à 20 %, correction ± 10 % par pas de 2,5 %) sont les constantes du moteur.
// Les valeurs sont épinglées : en changer une est une décision de produit.

process.env.TZ = 'Europe/Paris';
global.self = global;
const fs = require('fs');
const path = require('path');
const lire = (p) => fs.readFileSync(path.join(__dirname, '../..', p), 'utf8');
require('../../v2/js/modele.js');
require('../../v2/js/palier.js');
const M = require('../../v2/js/moteur.js');

describe('fourchettes de reps', () => {
  test('le texte vient de la table ZONES, identique à avant', () => {
    expect(M.fourchetteDe('lourd')).toBe('3-5');
    expect(M.fourchetteDe('mix')).toBe('6-8');
    expect(M.fourchetteDe('hypertrophie')).toBe('8-10');
    expect(M.fourchetteDe('inconnue')).toBeNull();
    M.ZONES.forEach((z) => expect(M.fourchetteDe(z.cle)).toBe(z.bas + '-' + z.haut));
  });
  test('moteur.js n’écrit plus « 3-5 » ni « 6-8 » en littéral dans ses offres', () => {
    const src = lire('v2/js/moteur.js');
    expect(src).not.toMatch(/'Passer à [0-9]-[0-9] reps'/);
    expect(src).not.toMatch(/'Garder [0-9]-[0-9]'/);
    expect(src).not.toMatch(/Quelques semaines en 3-5 reps/);
  });
});

describe('phrases de chauffe', () => {
  test('les textes sont ceux d’avant', () => {
    expect(M.TROP_LEGER).toBe('Trop léger pour une chauffe de plus.');
    expect(M.TROP_PROCHE).toBe('Trop proche de ta charge de travail pour une chauffe de plus.');
  });
  test('plan.js lit les constantes du moteur', () => {
    const plan = lire('v2/js/plan.js');
    expect(plan).not.toMatch(/'Trop léger pour une chauffe de plus\.'/);
    expect(plan).not.toMatch(/'Trop proche de ta charge de travail pour une chauffe de plus\.'/);
    expect(plan).toMatch(/indexOf\(Moteur\(\)\.TROP_LEGER\)/);
    expect(plan).toMatch(/indexOf\(Moteur\(\)\.TROP_PROCHE\)/);
  });
});

describe('bornes des reculs (I78, I82)', () => {
  test('valeurs épinglées', () => {
    expect(M.RECUL_ECART_MIN).toBe(0.05);
    expect(M.RECUL_ECART_MAX).toBe(0.2);
    expect(M.RECUL_CORRECTION_MAX).toBe(0.1);
    expect(M.RECUL_CORRECTION_PAS).toBe(0.025);
  });
  test('plan.js lit les constantes et n’écrit plus les littéraux 0.025 / 0.10 / 0.05 / 0.2 dans I78 et I82', () => {
    const plan = lire('v2/js/plan.js');
    expect(plan).toMatch(/M\.RECUL_CORRECTION_MAX/);
    expect(plan).toMatch(/M\.RECUL_CORRECTION_PAS/);
    expect(plan).toMatch(/Moteur\(\)\.RECUL_ECART_MIN/);
    expect(plan).toMatch(/Moteur\(\)\.RECUL_ECART_MAX/);
    expect(plan).not.toMatch(/Math\.round\(co \/ 0\.025\)/);
    expect(plan).not.toMatch(/e < 0\.05 - 1e-9/);
  });
});
