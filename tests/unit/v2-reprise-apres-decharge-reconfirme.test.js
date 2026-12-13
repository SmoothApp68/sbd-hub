/** @jest-environment node */
//
// 13/12/2026 (décision d'Aurélien, MOTEUR §9.22 delta) — LA PREMIÈRE SÉANCE APRÈS UNE DÉCHARGE RECONFIRME LE NIVEAU D'AVANT.
// La séance allégée reste neutre (elle ne sert jamais de référence), mais la reprise ne vise pas une rep de plus que la dernière
// séance normale : 96 × 10 refait avant de viser 96 × 11. Sous le haut de la zone seulement ; une séance normale faite depuis la
// décharge, ou une décharge sans séance normale avant elle, ne reconfirme rien.

process.env.TZ = 'Europe/Paris';

require('../../v2/js/modele.js');
require('../../v2/js/profil.js');
require('../../v2/js/palier.js');
require('../../v2/js/periode.js');
const M = require('../../v2/js/moteur.js');

const jour = (m, d) => new Date(Date.UTC(2026, m - 1, d, 17)).toISOString();
const g = (id, debut, reps) => ({
  seance: { id: id, debut: debut },
  series: reps.map((r, j) => ({ id: id + j, charge_kg: 96, reps: r, rpe: null, type_serie: 'travail', validee_a: debut }))
});
const NORMALES = [g('a', jour(11, 12), [10, 10, 10]), g('b', jour(11, 19), [10, 10, 10]), g('c', jour(11, 26), [10, 10, 10])];
const DECHARGE = g('d', jour(12, 3), [8, 8]);
const BASE = { mesure: 'charge_reps', reglage: 'normal', equipement: 'barre', intention: 'progresser',
  periodesAllegees: [{ debut: '2026-11-30', fin: '2026-12-06' }] };
const consigne = (gs, avant, plus) => M.consigneDExercice(gs, null, avant, Object.assign({}, BASE, plus || {})).consigne;

describe('13/12 — la reprise après une décharge reconfirme', () => {
  test('DISCRIMINANT — sans décharge la visée monte de 1 ; juste après la décharge elle reste au niveau d’avant', () => {
    const sans = consigne(NORMALES, jour(12, 10));
    const apres = consigne(NORMALES.concat([DECHARGE]), jour(12, 10));
    expect(sans.ligne.vise).toBe(11);
    expect(apres.etat).toBe(sans.etat);
    expect(apres.ligne.charge).toBe(sans.ligne.charge);
    expect(apres.ligne.vise).toBe(sans.ligne.vise - 1);
  });

  test('une séance normale faite depuis la décharge : la reprise est faite, la visée remonte de 1', () => {
    const normale = g('e', jour(12, 10), [10, 10, 10]);
    const k = consigne(NORMALES.concat([DECHARGE, normale]), jour(12, 17));
    expect(k.ligne.vise).toBe(11);
  });

  test('une décharge sans séance normale avant elle : rien à reconfirmer', () => {
    expect(M.consigneDExercice([DECHARGE], null, jour(12, 10), Object.assign({}, BASE)).consigne.etat).not.toBe('progression');
  });

  test('le niveau d’avant déjà au haut de la zone : la montée de charge suit sa règle, rien ne change', () => {
    const haut = [g('a', jour(11, 12), [12, 12, 12]), g('b', jour(11, 19), [12, 12, 12]), g('c', jour(11, 26), [12, 12, 12])];
    expect(consigne(haut.concat([DECHARGE]), jour(12, 10))).toEqual(consigne(haut, jour(12, 10)));
  });
});
