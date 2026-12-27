/** @jest-environment node */
//
// 01/12/2026 — LA REPRISE À 65 ANS ET PLUS (Q3, MOTEUR §9.9 delta, I290). À 65 ans et plus (âge connu), la reprise est LONGUE quand l'exercice manque depuis
// PLUS DE 28 JOURS (convention prudente, comme les 84 jours) ET depuis PLUS DE 2 FOIS l'écart habituel de l'exercice. Sans rythme connu : plus de 28 jours.
// Pour les autres (moins de 65 ans, âge inconnu), rien ne change. Le réglage n'y joue pas.

process.env.TZ = 'Europe/Paris';
require('../../v2/js/modele.js');
require('../../v2/js/palier.js');
require('../../v2/js/profil.js');
require('../../v2/js/periode.js');
const M = require('../../v2/js/moteur.js');
const F = require('../../v2/js/faits.js');
const fs = require('fs');
const path = require('path');

let n = 0;
const brute = (kg, reps) => ({ id: 'r' + (++n), rang: n, charge_kg: kg, reps, rpe: null, ressenti: null, type_serie: 'travail', exercise_slug: 'presse' });
const JOUR = 86400000;
const AVANT = '2026-12-01T10:00:00Z';
const ilYa = (j) => new Date(Date.parse(AVANT) - j * JOUR).toISOString();
// Une séance toutes les `ecart` jours, `nb` séances, la dernière il y a `absence` jours : 60 kg × 10 × 3.
const histoire = (ecart, nb, absence) => Array.from({ length: nb }, (_, i) => ({
  seance: { id: 'H' + i, debut: ilYa(absence + (nb - 1 - i) * ecart) },
  series: [brute(60, 10), brute(60, 10), brute(60, 10)]
}));
const OPT = { mesure: 'charge_reps', equipement: 'machine', intention: 'progresser', reglage: 'franc', edition: false };
const etat = (g, extra) => M.consigneDExercice(g, undefined, AVANT, Object.assign({}, OPT, extra || {})).consigne.etat;
const reprise = (g, o) => M.repriseDe(g.map((x) => x.seance), AVANT, o);

describe('70 ans, presse toutes les 2 semaines', () => {
  test('29 jours sans : reprise longue (échoue sur origin/main : « aucune » jusqu\'à plus de 42 jours)', () => {
    const g = histoire(14, 6, 29);
    expect(reprise(g, { plus65: true })).toBe(M.REPRISE_LONGUE);
    expect(etat(g, { plus65: true, protegee: true })).toBe('reprise_longue');
  });
  test('15 jours sans : aucune reprise', () => {
    const g = histoire(14, 6, 15);
    expect(reprise(g, { plus65: true })).toBe(M.AUCUNE_REPRISE);
    expect(etat(g, { plus65: true, protegee: true })).not.toBe('reprise_longue');
  });
  test('28 jours sans : pas encore (strictement plus de 28) ; 29 : oui', () => {
    expect(reprise(histoire(14, 6, 28), { plus65: true })).toBe(M.AUCUNE_REPRISE);
    expect(reprise(histoire(14, 6, 29), { plus65: true })).toBe(M.REPRISE_LONGUE);
  });
  test('le réglage ne joue pas : prudent, franc, pousse donnent la même reprise', () => {
    const g = histoire(14, 6, 29);
    ['prudent', 'franc', 'pousse'].forEach((r) => expect(etat(g, { plus65: true, protegee: true, reglage: r })).toBe('reprise_longue'));
  });
});

describe('le critère « au moins une séance sautée »', () => {
  test('un exercice fait tous les 21 jours, 35 jours sans : aucune (2 × 21 = 42)', () => {
    expect(reprise(histoire(21, 6, 35), { plus65: true })).toBe(M.AUCUNE_REPRISE);
  });
  test('un exercice mensuel (35 jours d\'écart, 36 jours sans) : aucune, pas une reprise à chaque séance', () => {
    expect(reprise(histoire(35, 6, 36), { plus65: true })).toBe(M.AUCUNE_REPRISE);
  });
  test('hebdomadaire, 22 jours sans : courte (3 × 7 = 21), jamais longue (22 ≤ 28)', () => {
    expect(reprise(histoire(7, 6, 22), { plus65: true })).toBe(M.REPRISE_COURTE);
  });
  test('deux fois par semaine (3,5 jours), 30 jours sans : longue', () => {
    expect(reprise(histoire(3.5, 8, 30), { plus65: true })).toBe(M.REPRISE_LONGUE);
  });
  test('sans rythme (une seule séance antérieure) : plus de 28 jours suffit, 28 non', () => {
    expect(reprise(histoire(14, 1, 28), { plus65: true })).toBe(M.AUCUNE_REPRISE);
    expect(reprise(histoire(14, 1, 29), { plus65: true })).toBe(M.REPRISE_LONGUE);
  });
});

describe('témoins : rien ne change pour les autres', () => {
  test('40 ans (plus65 faux) : presse toutes les 2 semaines, 29 jours sans, aucune reprise ; 43 jours : courte', () => {
    expect(reprise(histoire(14, 6, 29), { plus65: false })).toBe(M.AUCUNE_REPRISE);
    expect(etat(histoire(14, 6, 29), { plus65: false })).not.toBe('reprise_longue');
    expect(reprise(histoire(14, 6, 43), { plus65: false })).toBe(M.REPRISE_COURTE);
  });
  test('âge inconnu (option absente) : la règle d\'aujourd\'hui', () => {
    expect(reprise(histoire(14, 6, 29))).toBe(M.AUCUNE_REPRISE);
    expect(reprise(histoire(14, 1, 85))).toBe(M.REPRISE_LONGUE);
    expect(reprise(histoire(14, 1, 84))).toBe(M.AUCUNE_REPRISE);
  });
  test('au-delà de 84 jours, la reprise est longue pour tous', () => {
    expect(reprise(histoire(14, 6, 90), { plus65: false })).toBe(M.REPRISE_LONGUE);
    expect(reprise(histoire(14, 6, 90), { plus65: true })).toBe(M.REPRISE_LONGUE);
  });
});

describe('les lecteurs de la notion', () => {
  test('coupureDansLaFatigue = repriseDe, à 65 ans et plus aussi (une notion, un prédicat)', () => {
    const debuts = (g) => g.map((x) => x.seance.debut).concat([AVANT]);
    const g = histoire(14, 6, 29);
    expect(M.coupureDansLaFatigue(debuts(g), '2026-12-01', '2026-12-01', { plus65: true })).toBe(true);
    expect(M.coupureDansLaFatigue(debuts(g), '2026-12-01', '2026-12-01', { plus65: false })).toBe(false);
    expect(M.coupureDansLaFatigue(debuts(g), '2026-12-01', '2026-12-01')).toBe(false);
  });
  test('faits.reprisesAvantLeTest reçoit plus65 (gelé par l\'appelant) et le donne à repriseDe', () => {
    const src = fs.readFileSync(path.join(__dirname, '../../v2/js/faits.js'), 'utf8');
    expect(src).toMatch(/function reprisesAvantLeTest\(c, slugs, debut, plus65\)/);
    expect(src).toMatch(/Moteur\.repriseDe\(seancesDuSlug\(c, slug\), avant, \{ plus65: plus65 === true \}\)/);
    const app = fs.readFileSync(path.join(__dirname, '../../v2/js/app.js'), 'utf8');
    expect((app.match(/faits\.reprisesAvantLeTest\(corpus\(\), [^)]*, p65\)/g) || []).length).toBe(3);   // le troisième : « Je tente mon max »
    expect(F).toBeTruthy();
  });
  test('la table de prudence porte les deux seuils, écrits comme une convention', () => {
    expect(M.PRUDENCE.repriseAgeJours).toBe(28);
    expect(M.PRUDENCE.repriseAgeFacteur).toBe(2);
  });
});
