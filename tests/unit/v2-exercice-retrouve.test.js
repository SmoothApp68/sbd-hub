/** @jest-environment node */
//
// 14/12/2026 (décision d'Aurélien, MOTEUR §9.9 delta) — UN EXERCICE RETROUVÉ : absent plus d'un an, il repart à 80 % de la charge de
// travail d'alors, sans rep de plus ; ni sous un corps, une aide ni un élastique.
// 23/12/2026 : un lest aussi, sur la charge réelle ; sans aucune pesée, sur le lest seul.
// Entre 84 jours et un an, sans « Oui » à la carte : la reprise longue d'avant (un cran en dessous, 10 % au plus), inchangée.
// 23/12/2026 (delta « la reprise dès quatre semaines ») : la part se lit dans `Moteur.DOSES_DE_REPRISE`, l'arrondi est le cran le plus PROCHE
// (un cran au moins sous la charge d'avant), la phrase ne dit plus de pourcentage. Les marches sur « Oui » : `v2-reprise-en-douceur.test.js`.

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
    expect(k.fondement.retrouve).toEqual({ depuis: 100, part: 0.8, remontee: 'cran', suivante: 90 });
  });

  test('le cran le plus proche de 80 %, un cran au moins sous la charge d’avant', () => {
    const a = (kg, plus) => consigne(jour(2026, 12, 14), plus, [g('a', jour(2025, 9, 14), [[kg, 8], [kg, 8], [kg, 8]])]).ligne.charge;
    expect(a(97.5)).toBe(77.5);   // 78 : 77,5 est plus près que 80
    expect(a(92.5)).toBe(75);     // 74 : 75 est plus près que 72,5 (le cran d'en dessous rendait 72,5)
    expect(a(5, { equipement: 'haltere' })).toBeLessThan(5);   // 4 kg : jamais la charge d'avant, un cran au moins dessous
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

  test('la phrase dit la ligne, jamais un pourcentage ni la durée de l’absence', () => {
    const r = M.consigneDExercice(HISTOIRE, null, jour(2026, 12, 14), Object.assign({}, BASE));
    expect(r.libelles.gris.replace(/[\u00a0\u202f]/g, ' ')).toBe('Exercice retrouvé : je pars plus léger, 80 kg × 8.');
  });

  describe('avec un lest', () => {
    const lest = (kg) => ['a', 'b'].map((id, i) => g(id, jour(2025, 9, 14 + 7 * i), [[kg, 5], [kg, 5], [kg, 5]]));
    const k = (kg, corps) => M.consigneDExercice(lest(kg), null, jour(2026, 12, 14), Object.assign({}, BASE, { equipement: 'lest', corps: corps }));
    test('le corps connu : 80 % de la charge réelle (60 kg à 80 kg de corps : 112 kg, soit 32 kg de lest, au cran le plus proche : 32,5 kg)', () => {
      expect(k(60, 80).consigne.ligne.charge).toBe(32.5);
      expect(k(20, 80).consigne.ligne.charge).toBe(2.5);
    });
    test('⚠️ DISCRIMINANT — sans aucune pesée : 80 % du lest seul, jamais le lest d’avant, et jamais sous le bon chiffre', () => {
      [20, 60, 5].forEach((kg) => {
        const sans = k(kg, null).consigne.ligne.charge;
        expect(sans).toBeLessThanOrEqual(kg * 0.8 + 1e-9);
        expect(sans).toBeGreaterThanOrEqual(k(kg, 80).consigne.ligne.charge);
      });
      expect(k(20, null).consigne.ligne.charge).toBe(15);
      expect(k(20, null).libelles.gris.replace(/[\u00a0\u202f]/g, ' ')).toBe('Exercice retrouvé : je pars plus léger, 15 kg × 5.');
    });
    test('déjà au plus petit lest : il reste', () => {
      expect(k(2.5, null).consigne.ligne.charge).toBe(2.5);
    });
  });
});
