/** @jest-environment node */
//
// 14/12/2026 (décision d'Aurélien, MOTEUR §9.9 delta) — UN EXERCICE RETROUVÉ : absent plus d'un an, il repart à 80 % de la charge de
// travail d'alors, au cran en dessous ou égal, sans rep de plus ; jamais plus haut ; ni sous un corps, une aide, un lest ni un élastique.
// Entre 84 jours et un an : la reprise longue d'avant (un cran en dessous, 10 % au plus), inchangée.

process.env.TZ = 'Europe/Paris';

require('../../v2/js/modele.js');
require('../../v2/js/profil.js');
require('../../v2/js/palier.js');
require('../../v2/js/periode.js');
const M = require('../../v2/js/moteur.js');

const jour = (a, m, d) => new Date(Date.UTC(a, m - 1, d, 17)).toISOString();
const g = (id, debut, sets) => ({
  seance: { id: id, debut: debut },
  series: sets.map((s, j) => ({ id: id + j, charge_kg: s[0], reps: s[1], rpe: null, type_serie: 'travail', validee_a: debut }))
});
const HISTOIRE = [g('a', jour(2025, 9, 14), [[100, 8], [100, 8], [100, 8]]), g('b', jour(2025, 9, 21), [[100, 8], [100, 8], [100, 8]])];
const BASE = { mesure: 'charge_reps', reglage: 'normal', equipement: 'barre', intention: 'progresser' };
const consigne = (avant, plus, h) => M.consigneDExercice(h || HISTOIRE, null, avant, Object.assign({}, BASE, plus || {})).consigne;

describe('14/12 — l’exercice retrouvé', () => {
  test('DISCRIMINANT — plus d’un an : 80 % de 100 kg, 80 kg (la reprise longue d’avant gardait 100 kg)', () => {
    const k = consigne(jour(2026, 12, 14));
    expect(k.etat).toBe('reprise_longue');
    expect(k.ligne.charge).toBe(80);
    expect(k.fondement.retrouve).toEqual({ depuis: 100, part: 0.8 });
  });

  test('jamais plus haut que 80 % : le cran en dessous ou égal', () => {
    const k = consigne(jour(2026, 12, 14), null, [g('a', jour(2025, 9, 14), [[97.5, 8], [97.5, 8], [97.5, 8]])]);
    expect(k.ligne.charge).toBeLessThanOrEqual(97.5 * 0.8 + 1e-9);
    expect(k.ligne.charge).toBeGreaterThan(97.5 * 0.8 - 5);
  });

  test('exactement un an (365 jours) : pas retrouvé, la reprise longue d’avant', () => {
    const k = consigne(jour(2026, 9, 21), null, [g('a', jour(2025, 9, 21), [[100, 8], [100, 8], [100, 8]])]);
    expect(k.etat).toBe('reprise_longue');
    expect(k.fondement && k.fondement.retrouve).toBeFalsy();
  });

  test('de 12 semaines à un an : la reprise longue d’avant, 100 kg sans rep de plus', () => {
    const k = consigne(jour(2026, 3, 1));
    expect(k.etat).toBe('reprise_longue');
    expect(k.fondement && k.fondement.retrouve).toBeFalsy();
    expect(k.ligne.charge).toBeGreaterThanOrEqual(90);
  });

  test('la phrase dit la part et la ligne, jamais la durée de l’absence', () => {
    const r = M.consigneDExercice(HISTOIRE, null, jour(2026, 12, 14), Object.assign({}, BASE));
    expect(r.libelles.gris.replace(/[\u00a0\u202f]/g, ' ')).toBe('Exercice retrouvé : je pars à 80 % de ta charge de travail, 80 kg × 8.');
  });
});
