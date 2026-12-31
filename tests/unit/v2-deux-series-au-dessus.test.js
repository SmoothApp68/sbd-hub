/** @jest-environment node */
// 31/12/2026 — deux séries au-dessus de la cible relèvent les reps de la suite, jamais la charge ; un test déclaré dit le fait (I330).
// specs/deltas/2026-12-31-deux-series-au-dessus.md. Le vrai chemin : une séance de `seance.js`, chaque validation écrit son pari, `verifierPlan` à chaque étape.
require('../../v2/js/modele.js');
require('../../v2/js/palier.js');
require('../../v2/js/profil.js');
require('../../v2/js/periode.js');
const M = require('../../v2/js/moteur.js');
const S = require('../../v2/js/seance.js');
const T = require('../../v2/js/plan.js');

const LOURD = { etat: 'progression', zone: 'lourd', palier: 62.5, n: 6, ligne: { charge: 65, vise: 4 }, haut: null };
const MIX = { etat: 'progression', zone: 'mix', palier: 40, n: 5, ligne: { charge: 40, vise: 6 }, haut: null };
const f = (charge, reps, ressenti, type) => ({ charge, reps, ressenti, type });

function jouer(consigne, faites, plus) {
  let k = 0;
  const id = () => 's' + (++k);
  let se = S.ajouterExercice(S.creer({ id: 'S', userId: 'u', idSerie: id }), 'x', id, { series: consigne.n });
  const paris = [];
  const entrees = () => Object.assign({ seance: { id: 'S', debut: '2026-12-31T10:00:00Z', edition: false, exercices: se.exercices },
    consignes: { x: { consigne, contexte: { cran: null, haut: null } } }, reglage: 'normal', objectif: 'les_deux', paris: paris.slice() }, plus);
  const etapes = [];
  let avant;
  for (let t = 0; t <= faites.length; t++) {
    const e = entrees(), p = T.planDeSeance(e), x = p.exercices[0];
    expect(T.verifierPlan(p, e, avant).erreurs).toEqual([]);
    etapes.push({ x, paris: paris.slice(), message: x.message ? x.message.phrase.replace(/\u00a0/g, ' ') : null, rate: x.rate ? x.rate.phrase : null,
      suite: x.lignes.filter((l) => !l.validee).map((l) => l.fantome.charge + '×' + l.fantome.reps), titre: x.demande && x.demande.vise });
    avant = p;
    if (t === faites.length) break;
    const q = faites[t];
    if (q.type) se = S.changerType(se, 0, t, q.type);
    se = S.modifierSerie(se, 0, t, { charge_kg: q.charge, reps: q.reps });
    if (q.ressenti) se = S.definirEffort(se, 0, t, { ressenti: q.ressenti });
    se = S.valider(se, 0, t, new Date(Date.UTC(2026, 11, 31, 10, 4 * t)));
    const pari = T.planDeSeance(entrees()).exercices[0].paris[t];
    if (pari) paris.push(Object.assign({}, pari, { set_observe: se.exercices[0].series[t].id }));
  }
  return etapes[etapes.length - 1];
}

describe('les reps montent, la charge non', () => {
  test('une seule série au-dessus : rien', () => {
    const r = jouer(LOURD, [f(65, 5)]);
    expect(r.suite).toEqual(Array(5).fill('65×4'));
    expect(r.message).toBeNull();
  });
  test('deux de suite, sans effort noté : la suite et le titre demandent 5, dit une fois', () => {
    const r = jouer(LOURD, [f(65, 5), f(65, 5)]);
    expect(r.suite).toEqual(Array(4).fill('65×5'));
    expect(r.titre).toBe(5);
    expect(r.message).toBe('65 kg × 5, deux séries au-dessus de ta cible : la suite vise 5.');
    const s = jouer(LOURD, [f(65, 5), f(65, 5), f(65, 5)]);
    expect(s.suite).toEqual(Array(3).fill('65×5'));
    expect(s.message).toBeNull();
  });
  test('la plus petite des deux, jamais au-delà du haut de la zone', () => {
    expect(jouer(MIX, [f(40, 8), f(40, 7)]).suite).toEqual(Array(3).fill('40×7'));
    expect(jouer(LOURD, [f(65, 6), f(65, 6)]).suite[0]).toBe('65×5');
  });
  test('refaire la demande d’origine n’est jamais un raté, et le pari la porte', () => {
    const r = jouer(LOURD, [f(65, 5), f(65, 5), f(65, 4)]);
    expect(r.suite).toEqual(Array(3).fill('65×4'));
    expect([r.rate, r.message]).toEqual([null, null]);
    expect(r.paris.map((p) => p.valeur_predite)).toEqual([4, 4, 4]);
  });
  test('7, 7, puis 6 à fond pour 6 demandées : la charge ne baisse pas', () => {
    const r = jouer(MIX, [f(40, 7), f(40, 7), f(40, 6, 'reste_0')]);
    expect(r.suite.every((q) => q.startsWith('40×'))).toBe(true);
    expect(r.rate || '').not.toMatch(/au lieu de|On finit/);
  });
  test('une rep prise sur la réserve ne compte pas ; à fond non plus', () => {
    expect(jouer(LOURD, [f(65, 5, 'reste_1'), f(65, 5, 'reste_1')]).suite[0]).toBe('65×4');
    expect(jouer(LOURD, [f(65, 5, 'reste_2'), f(65, 5, 'reste_2')]).suite[0]).toBe('65×5');
    expect(jouer(LOURD, [f(65, 5), f(65, 5, 'reste_0')]).suite.join()).not.toMatch(/×5/);
  });
  test.each([['débutant', { debutant: true }], ['65 ans et plus', { plus65: true }], ['Forme', { objectif: 'forme' }], ['Me ménager', { reglage: 'prudent' }]])('%s : seulement sur deux efforts notés', (nom, plus) => {
    expect(jouer(MIX, [f(40, 7), f(40, 7)], plus).suite[0]).toBe('40×6');
    expect(jouer(MIX, [f(40, 7, 'reste_2'), f(40, 7)], plus).suite[0]).toBe('40×6');
    expect(jouer(MIX, [f(40, 7, 'reste_1'), f(40, 7, 'reste_1')], plus).suite[0]).toBe('40×6');
    expect(jouer(MIX, [f(40, 7, 'reste_2'), f(40, 7, 'reste_2')], plus).suite[0]).toBe('40×7');
  });
  test('retour de pause et semaine allégée : rien', () => {
    const relevees = (plus) => M.reactionPour(Object.assign({}, LOURD, plus), [{ charge_kg: 65, reps: 5 }, { charge_kg: 65, reps: 5 }], { reserveVisee: 2 }).plan.map((l) => l.relevee || l.vise);
    expect(relevees({}).slice(2)).toEqual([5, 5, 5, 5]);
    expect(relevees({ etat: 'reprise_longue' }).slice(2)).toEqual([4, 4, 4, 4]);
    expect(relevees({ allegee: true }).slice(2)).toEqual([4, 4, 4, 4]);
  });
});

describe('un test déclaré', () => {
  test.each([[2, 'reste_0'], [2, undefined], [3, 'reste_0'], [5, 'reste_3_plus']])('75 kg × %s (%s) : le fait, puis la suite inchangée', (reps, note) => {
    const r = jouer(LOURD, [f(75, reps, note, 'test')]);
    expect(r.message).toBe('75 kg × ' + reps + '. La suite : 65 kg × 4.');
    expect(r.suite).toEqual(Array(5).fill('65×4'));
  });
  test('fait à la charge de travail, il ne compte pas dans les deux séries', () => {
    expect(jouer(MIX, [f(40, 7), f(40, 7, null, 'test')]).suite).toEqual(Array(3).fill('40×6'));
    expect(jouer(MIX, [f(40, 7, null, 'test'), f(40, 7), f(40, 7)]).suite).toEqual(Array(2).fill('40×7'));
  });
  test('la même série rangée en travail garde la règle d’avant', () => {
    expect(jouer(LOURD, [f(75, 2)]).message).toMatch(/pas encore/);
  });
});
