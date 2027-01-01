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
  test('⚠️ les reps déjà faites restent, quoi que dise la note : jamais 16 puis 12', () => {
    ['reste_2', 'reste_1', 'reste_0', null].forEach((r) => expect(pour([seance(0, 16, r, 7)]).ligne.vise).toBe(16));
  });
  test('⚠️ après une décharge, on reconfirme : 16 reste 16, et 10 reste 10 dans tous les états, sans lire l\'effort', () => {
    const o = { reconfirme: true };
    expect(pour([seance(0, 16, 'reste_3_plus', 7)], o).ligne.vise).toBe(16);
    expect(pour([seance(0, 10, 'reste_3_plus', 7)], o).ligne.vise).toBe(10);
    const autre = Object.assign({ debutant: false, protegee: false, prudence: { plafond: 0.10, unCran: false, raison: null } }, o);
    expect(pour([seance(0, 10, 'reste_3_plus')], autre).ligne.vise).toBe(10);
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
    expect(mots(c)).toContain('deux reps de plus, 15 kg × 12.');
    expect(mots(c).match(/reps de plus/g)).toHaveLength(1);
    expect(mots(c)).toContain('Il t\'en restait 3 ou plus à 15 kg.');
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

// La personne fait ce qui est demandé tant qu'elle le peut (17 reps au plus à 15 kg) et note ce qu'il lui reste ; aucune zone n'est donnée par la routine.
test('⚠️ une personne honnête, au plus 17 reps à 15 kg : la ligne monte puis tient, sans zigzag, dans la même zone, et l\'essai reste', () => {
  let n = 0;
  const brute = (kg, reps, ressenti) => ({ id: 'r' + (++n), rang: n, charge_kg: kg, reps, rpe: null, ressenti: ressenti || null, type_serie: 'travail', exercise_slug: 'cp' });
  const note = (reste) => (reste >= 3 ? 'reste_3_plus' : 'reste_' + Math.max(0, reste));
  const g = [{ seance: { id: 'H0', debut: jour(0) }, series: [brute(15, 12), brute(15, 12), brute(15, 12, 'reste_3_plus')] }], ids = ['H0'], vus = [];
  for (let i = 1; i <= 9; i++) {
    const c = M.consigneDExercice(g, undefined, jour(i), Object.assign({}, OPT, { zonePlan: undefined, seancesSousConsigne: ids.slice() })).consigne;
    expect(c.zone).toBe('hypertrophie');
    expect(c.haut.charge).toBe(20);
    vus.push(c.ligne.vise);
    const r = Math.min(17, c.ligne.vise);
    g.push({ seance: { id: 'H' + i, debut: jour(i) }, series: [brute(15, r), brute(15, r, note(17 - r)), brute(20, 8, 'reste_0')] });
    ids.push('H' + i);
  }
  expect(vus).toEqual([12, 14, 16, 16, 16, 16, 16, 16, 16]);
});

test('⚠️ essai raté sous un gros cran, l\'ancienne charge pas encore au haut : les deux reps de plus disent leur raison, une seule fois', () => {
  const c = pour([seance(0, 11, 'reste_3_plus', 4)]);
  expect(c.etat).toBe('progression');
  expect(c.ligne.vise).toBe(13);
  expect(mots(c)).toContain('Il t\'en restait 3 ou plus à 15 kg.');
  expect(mots(c).match(/reps de plus/g)).toHaveLength(1);
});
test('la ligne ne dépasse pas ce qui était demandé (« Tu restes à ») : aucune raison ne la contredit', () => {
  const c = pour([seance(0, 10, 'reste_3_plus')], { debutant: false, protegee: false, prudence: { plafond: 0.10, unCran: false, raison: null } });
  const tenue = Object.assign({}, c, { fondement: Object.assign({}, c.fondement, { cibleAvant: 12 }) });
  expect(mots(tenue)).toContain('tu restes à 15 kg × 12');
  expect(mots(tenue)).not.toContain('restait');
});

// 31/12/2026 (delta « prévision et petits défauts ») — 12 reps demandées, 11 faites, « 3 ou plus », puis 13 : le titre comptait depuis la demande (« Une rep de plus »), « Pourquoi ? » depuis
// les reps faites (« deux reps de plus »). Les deux comptent depuis les reps faites.
describe('le titre et « Pourquoi ? » comptent pareil', () => {
  const avecDemande = (c, demande) => Object.assign({}, c, { fondement: Object.assign({}, c.fondement, { cibleAvant: demande }) });
  test('⚠️ DISCRIMINANT — 11 faites sur 12 demandées, 13 maintenant : deux reps de plus aux deux endroits', () => {
    const c = avecDemande(pour([seance(0, 11, 'reste_3_plus', 4)]), 12);
    expect(c.ligne.vise).toBe(13);
    expect(M.verbeDeLaConsigne(c)).toMatchObject({ verbe: 'monte_reps', plus: 2 });
    expect(mots(c).match(/\S+ reps? de plus/g)).toEqual(['deux reps de plus']);
  });
  test('témoin — sans effort noté, la référence reste la demande d\'avant', () => {
    const c = avecDemande(pour([seance(0, 11, 'reste_3_plus', 4)]), 12);
    delete c.fondement.facile;
    expect(M.verbeDeLaConsigne(c)).toMatchObject({ verbe: 'monte_reps', plus: 1 });
  });
});
