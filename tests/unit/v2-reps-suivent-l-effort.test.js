/** @jest-environment node */
//
// 31/12/2026 (specs/deltas/2026-12-31-les-reps-suivent-l-effort.md) — QUAND LE CRAN SUIVANT EST TROP GROS, LES REPS SUIVENT L'EFFORT NOTÉ. Une machine passe de 15 à 20 kg ; une série tient 20 kg,
// les autres restent à 15 kg : elles s'arrêtaient à 12 reps, alors que la personne notait « 3 ou plus » pendant des semaines.

process.env.TZ = 'Europe/Paris';
global.self = global;
require('../../v2/js/modele.js');
require('../../v2/js/palier.js');
require('../../v2/js/profil.js');
require('../../v2/js/periode.js');
const M = require('../../v2/js/moteur.js');

const esp = (t) => String(t || '').replace(/[\u00a0\u202f]/g, ' ');
const serie = (kg, reps, role, ressenti) => ({ charge_kg: kg, reps, rpe: null, ressenti: ressenti || null, role });
const jour = (i) => new Date(Date.UTC(2026, 8, 1 + i * 3, 18)).toISOString();
const SALLE = { materiel: 'machine', charges: [10, 15, 20, 25, 30] };
const OPT = { zonePlan: 'hypertrophie', mesure: 'charge_reps', equipement: 'machine', correction: null, salle: SALLE, reglage: 'normal', debutant: true, protegee: true, prudence: { plafond: 0.10, unCran: true, raison: 'debutant' } };
// Une séance : deux séries à 15 kg (la seconde porte l'effort), puis l'essai à 20 kg.
const seance = (i, reps, ressenti, essai) => ({ debut: jour(i), palier: 15,
  series: [serie(15, reps, 'palier'), serie(15, reps, 'palier', ressenti)].concat(essai ? [serie(20, essai, 'exploration')] : []) });
const pour = (s, o) => M.consignePour(s, jour(s.length), Object.assign({}, OPT, o || {}));
const mots = (c) => esp(M.pourquoiConsigne(c, 'normal', null, { sansDonc: true }).etat);

describe('l\'essai est gardé, les autres séries ne s\'arrêtent plus au haut de la zone', () => {
  test('⚠️ DISCRIMINANT — 15 kg × 12, « 3 ou plus », essai 20 kg × 7 gardé : 15 kg × 14, et l\'essai reste', () => {
    const c = pour([seance(0, 12, 'reste_3_plus', 7)]);
    expect(c.etat).toBe('garde');
    expect(c.ligne).toMatchObject({ charge: 15, vise: 14 });
    expect(c.haut).toMatchObject({ charge: 20, vise: 8, k: 1 });
    expect(mots(c)).toContain('Il t\'en restait 3 ou plus à 15 kg : deux reps de plus.');
  });
  test('l\'essai gagne une série (20 kg × 10) : même lecture', () => {
    const c = pour([seance(0, 12, 'reste_3_plus', 10)]);
    expect(c.etat).toBe('etend');
    expect(c.ligne.vise).toBe(14);
  });
  test('jamais au-delà du haut de la zone + 6 : 17 puis 18, et 18 reste 18', () => {
    expect(pour([seance(0, 17, 'reste_3_plus', 7)]).ligne.vise).toBe(18);
    const c = pour([seance(0, 18, 'reste_3_plus', 7)]);
    expect(c.ligne.vise).toBe(18);
    expect(mots(c)).not.toContain('reps de plus.');
  });
  test('la visée tenue (2 en réserve) : 16 reste 16, pas de retour à 12', () => {
    expect(pour([seance(0, 16, 'reste_2', 7)]).ligne.vise).toBe(16);
  });
  test('témoins — sans réponse, ou sans marge : le haut de la zone, comme avant', () => {
    [null, 'reste_0'].forEach((r) => expect(pour([seance(0, 12, r, 7)]).ligne.vise).toBe(12));
    expect(pour([seance(0, 10, 'reste_2', 7)]).ligne.vise).toBe(11);
  });
});

describe('la zone étirée, le cran pas tenable et l\'essai unique lisent la même fonction', () => {
  test('⚠️ essai raté (20 kg × 3) à 15 kg × 12 : 14 avec « 3 ou plus », 13 sans réponse', () => {
    const c = pour([seance(0, 12, 'reste_3_plus', 3)]);
    expect(c.etat).toBe('etirement');
    expect(c.ligne.vise).toBe(14);
    expect(pour([seance(0, 12, null, 3)]).ligne.vise).toBe(13);
  });
  test('jamais au-delà des reps où l\'essai revient', () => {
    const c = pour([seance(0, 13, 'reste_3_plus', 3)]);
    expect(c.ligne.vise).toBeLessThanOrEqual(c.fondement.cible);
  });
  test('⚠️ cran pas tenable (hors débutant) : 15 kg × 10, « 3 ou plus » : deux reps, dites avec leur raison ; sans réponse, une', () => {
    const o = { debutant: false, protegee: false, prudence: { plafond: 0.10, unCran: false, raison: null } };
    const c = pour([seance(0, 10, 'reste_3_plus')], o);
    expect(c.fondement.cranGros.intenable).toBe(true);
    expect(c.ligne.vise).toBe(12);
    expect(mots(c)).toContain('deux reps de plus.');
    expect(pour([seance(0, 10, null)], o).ligne.vise).toBe(11);
  });
  test('⚠️ essai unique (65 ans et plus) : deux reps avec « 3 ou plus », une sans réponse', () => {
    const o = { plus65: true };
    const c = pour([seance(0, 12, 'reste_3_plus', 3)], o);
    expect(c.fondement.cranGros.unEssai).toBe(true);
    expect(c.ligne.vise).toBe(14);
    expect(pour([seance(0, 12, null, 3)], o).ligne.vise).toBe(13);
  });
});

test('⚠️ une vie de débutant à 15 kg, une série tenue à 20 kg : plus de semaines bloquées à 12 reps', () => {
  const h = [seance(0, 12, 'reste_3_plus', 7)];
  const vus = [];
  for (let i = 1; i <= 4; i++) {
    const c = pour(h);
    vus.push(c.ligne.vise);
    h.push(seance(i, c.ligne.vise, 'reste_3_plus', 7));
  }
  expect(vus).toEqual([14, 16, 18, 18]);
});
