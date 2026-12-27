// 26/12/2026 — LE PREMIER LEST SE CHERCHE DANS LA SÉANCE (specs/deltas/2026-12-26-le-premier-lest-se-cherche.md).
// Avant : 2,5 kg, aux reps faites SANS lest, puis une rep de plus par séance. Vingt dips donnaient 2,5 kg pendant dix séances.
process.env.TZ = 'Europe/Paris';
require('../../v2/js/modele.js');
require('../../v2/js/profil.js');
require('../../v2/js/palier.js');
require('../../v2/js/periode.js');
const M = require('../../v2/js/moteur.js');
require('../../v2/js/seance.js');
const fs = require('fs');
const path = require('path');

const cal = (o) => M.calagePremiereFois(Object.assign({ equipement: M.EQUIPEMENT_LEST, reps: 8, debutant: false, corps: 75, prochain: 'travail', series: [] }, o));
const faite = (charge, reps, ressenti) => ({ charge, reps, ressenti: ressenti || null, chauffe: false });

describe('le premier lest', () => {
  test('part du plus petit lest, sans série d’approche, et le dit', () => {
    const r = cal({});
    expect(r.suivante).toMatchObject({ charge: 2.5, reps: 8, pourquoi: 'premier_lest' });
    expect(cal({ prochain: 'chauffe' }).suivante).toBeNull();
    expect(M.libellesCalage(Object.assign({}, r, { essai: 1 })).pourquoi).toMatch(/Tape-le/);
  });
  test('très facile : le saut se lit corps compris, bien plus qu’un cran, jamais plus de 10 % de ce qui est soulevé', () => {
    const r = cal({ series: [faite(2.5, 8, 'reste_10_plus')] });
    expect(r.suivante.charge).toBe(10);
    [50, 75, 100].forEach((corps) => {
      const c = cal({ corps, series: [faite(2.5, 8, 'reste_10_plus')] }).suivante.charge;
      expect(c).toBeGreaterThan(2.5);
      expect(c + corps).toBeLessThanOrEqual((corps + 2.5) * 1.1 + 1e-9);
    });
  });
  test('« 2 » en réserve : un cran ; trop lourd : on redescend', () => {
    expect(cal({ series: [faite(2.5, 8, 'reste_2')] }).suivante.charge).toBe(5);
    const r = cal({ series: [faite(2.5, 8, 'reste_10_plus'), faite(10, 5, 'reste_0')] });
    expect(r.suivante.charge).toBeLessThan(10);
    expect(r.suivante.charge).toBeGreaterThanOrEqual(2.5);
  });
  test('moins de réserve ne propose jamais plus lourd', () => {
    const c = ['reste_0', 'reste_1', 'reste_2', 'reste_3_5', 'reste_6_9', 'reste_10_plus'].map((q) => cal({ series: [faite(2.5, 8, q)] }).suivante.charge);
    c.forEach((x, i) => { if (i) expect(x).toBeGreaterThanOrEqual(c[i - 1]); });
  });
  test('corps inconnu : les crans seulement, aucun pourcentage', () => {
    [null, 0, undefined].forEach((corps) => expect(cal({ corps, series: [faite(2.5, 8, 'reste_10_plus')] }).suivante.charge).toBe(7.5));
  });
  test('la personne tape son lest : on part de là', () => {
    expect(cal({ habituelle: 15 }).suivante).toMatchObject({ charge: 15, pourquoi: 'habituelle' });
  });
  test('une barre ne bouge pas d’un kilo : la part du corps ne se lit que sur un lest', () => {
    const b = (corps) => cal({ equipement: 'barre', corps, series: [faite(60, 8, 'reste_6_9')] }).suivante;
    expect(b(75)).toEqual(b(null));
  });
});

describe('le moteur ne pose plus de départ figé', () => {
  test('jamais fait : « première fois », même avec l’ancienne entrée `libre`', () => {
    const r = M.consigneDExercice([], undefined, '2026-12-26T18:00:00Z', { mesure: 'charge_reps', equipement: M.EQUIPEMENT_LEST, corps: 75, intention: 'progresser', reglage: 'normal', libre: () => { throw new Error('ne se lit plus'); } });
    expect(r.consigne).toMatchObject({ etat: 'silence', raison: 'premiere_fois' });
    expect(r.corps).toBe(75);
  });
  test('sans reps écrites : la zone choisie pour l’exercice d’abord, sinon le milieu du but', () => {
    const reps = (o) => M.consigneDExercice([], undefined, '2026-12-26T18:00:00Z', Object.assign({ mesure: 'charge_reps', equipement: M.EQUIPEMENT_LEST, corps: 75, intention: 'progresser', reglage: 'normal' }, o)).repsDuPremierLest;
    expect(reps({ objectif: 'prendre_du_muscle' })).toBe(8);
    expect(reps({ objectif: 'prendre_du_muscle', correction: 'lourd' })).toBe(4);
    expect(reps({ objectif: 'prendre_du_muscle', equipement: 'machine' })).toBeUndefined();
  });
  test('la carte ne promet plus les reps faites sans lest', () => {
    [{}, { variante: 'Pompes Déclinées' }].forEach((e) => {
      const t = M.carteLestDetail(Object.assign({ niveau: 20, bas: 13 }, e));
      expect(t).not.toMatch(/13|revenant/);
      expect(t.replace(/[\u00a0\u202f]/g, ' ')).toMatch(/2,5 kg/);
    });
  });
  test('« Ajouter du lest » en séance : les 20 reps écrites pour la version sans lest ne suivent pas', () => {
    const S = globalThis.THSeance, ligne = () => ({ id: 'a', type_serie: 'travail', reps_visees: 20, charge_kg: null, reps: null, validee_a: null });
    let n = 0;
    const apres = S.remplacerExercice({ exercices: [{ exercise_slug: 'dips_torse', series: [ligne(), ligne(), ligne()] }] }, 0, 'dips_torse_lestes', () => 'n' + (n++));
    expect(apres.exercices[0].exercise_slug).toBe('dips_torse_lestes');
    expect(apres.exercices[0].series.map((x) => x.reps_visees)).toEqual([null, null, null]);
  });
  test('aucun `depart_leste` ne reste dans l’app', () => {
    ['moteur.js', 'plan.js', 'app.js', 'assistant.js', 'modele.js'].forEach((f) => expect(fs.readFileSync(path.join(__dirname, '../../v2/js', f), 'utf8')).not.toMatch(/depart_?leste/i));
  });
});
