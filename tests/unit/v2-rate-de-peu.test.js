/** @jest-environment node */
//
// 17/12/2026 (décision d'Aurélien, MOTEUR « Delta du 17/12/2026 — le mauvais jour : le raté de peu », I273) — une séance ratée de peu (la charge reçue tenue une rep sous la visée,
// puis des séries plus légères) ne déplace pas la charge de travail : la consigne suivante reconduit la charge reçue, au plus à ses reps tenues + 1. Rejeu du cas A du 26/11/2026.

process.env.TZ = 'Europe/Paris';
global.self = global;
require('../../v2/js/modele.js');
require('../../v2/js/palier.js');
require('../../v2/js/semaine.js');
require('../../v2/js/profil.js');
require('../../v2/js/periode.js');
require('../../v2/js/generateur.js');
require('../../v2/js/bilan.js');
const M = require('../../v2/js/moteur.js');
require('../../v2/js/seance.js');
require('../../v2/js/plan.js');

const sp = (t) => String(t == null ? '' : t).replace(/[\u00a0\u202f]/g, ' ');
const g = (kg, reps, t) => ({ charge_kg: kg, reps, type_serie: t || 'travail' });
const jour = (i) => new Date(Date.UTC(2026, 10, 2 + i * 3, 18)).toISOString();
const seance = (i, series) => ({ seance: { id: 'H' + i, debut: jour(i) }, series: series.map((s, j) => Object.assign({ id: 'h' + i + '_' + j, rang: j, rpe: null, ressenti: null, exercise_slug: 'squat' }, s)) });
const OPT = { mesure: 'charge_reps', equipement: 'barre', intention: 'progresser', reglage: 'normal', edition: false, debutant: false };
const avantDe = (n, jours) => new Date(Date.parse(jour(n - 1)) + (jours || 3) * 864e5).toISOString();
const R = (liste, opt) => M.consigneDExercice(liste.map((s, i) => seance(i, s)), undefined, avantDe(liste.length), Object.assign({}, OPT, opt || {}));
const K = (liste, opt) => R(liste, opt).consigne;
const ligne = (k) => (k.ligne ? [k.ligne.charge, k.ligne.vise] : null);

const base = () => [[g(150, 4), g(150, 4), g(150, 4)], [g(150, 5), g(150, 5), g(150, 5)], [g(152.5, 3), g(152.5, 3), g(152.5, 3)]];
const A = () => [g(152.5, 3), g(145, 4), g(145, 4)];

describe('le raté de peu (cas A)', () => {
  test('la base : après 152,5 × 3, 3, 3 la ligne est 152,5 kg × 4 (aucune règle en jeu)', () => {
    const k = K(base());
    expect(k.fondement.rateDePeu).toBeUndefined();
    expect(ligne(k)).toEqual([152.5, 4]);
  });
  test('152,5 × 3 puis 145 × 4, 4 : la charge de travail reste 152,5 kg, jamais × 5', () => {
    const k = K([...base(), A()]);
    expect(k.etat).toBe('progression');
    expect(ligne(k)).toEqual([152.5, 4]);
    expect(k.palier).toBe(152.5);
    expect(k.fondement.rateDePeu).toMatchObject({ charge: 152.5, reps: 3, visees: expect.any(Number) });
  });
  test('le Pourquoi le dit, avec des faits datés', () => {
    const p = sp(M.pourquoiConsigne(K([...base(), A()]), 'normal', avantDe(4)).etat || '');
    expect(p).toMatch(/152,5 kg × 3/);
    expect(p).toMatch(/Une seule séance comme celle-là ne change pas ta charge de travail/);
  });
  test('un vrai raté (152,5 × 2, sous la zone) compte tout de suite, comme avant', () => {
    const k = K([...base(), [g(152.5, 2), g(145, 4), g(145, 4)]]);
    expect(k.fondement.rateDePeu).toBeUndefined();
    expect(k.ligne.charge).toBeLessThan(152.5);
  });
  test('une séance entièrement plus légère, sans rien rater (145 × 5, 5, 5) : comme avant (ton choix)', () => {
    const k = K([...base(), [g(145, 5), g(145, 5), g(145, 5)]]);
    expect(k.fondement.rateDePeu).toBeUndefined();
  });
  test('une deuxième séance pareille juste après confirme la baisse', () => {
    const k = K([...base(), A(), A()]);
    expect(k.fondement.rateDePeu).toBeUndefined();
    expect(k.ligne.charge).toBeLessThan(152.5);
  });
  test('le retour : 152,5 × 4, 4, 4 après le mauvais jour repart normalement (un pari tenu)', () => {
    const k = K([...base(), A(), [g(152.5, 4), g(152.5, 4), g(152.5, 4)]]);
    expect(k.ligne.charge).toBeGreaterThanOrEqual(152.5);
  });
  test('les populations protégées et le réglage Prudent gardent leur règle', () => {
    expect(K([...base(), A()], { reglage: 'prudent' }).fondement.rateDePeu).toBeUndefined();
    expect(K([...base(), A()], { debutant: true }).fondement.rateDePeu).toBeUndefined();
  });
  test('une pyramide qui monte (145, 145 puis 152,5 × 3) n\'est pas un mauvais jour : les séries légères viennent avant', () => {
    const k = K([...base(), [g(145, 4), g(145, 4), g(152.5, 3)]]);
    expect(k.fondement.rateDePeu).toBeUndefined();
  });
});
