/** @jest-environment node */
//
// 27/12/2026 — PENDANT LA RECHERCHE, UN BLOC TROP LOURD NE SE PREND PAS (specs/deltas/2026-12-27-bloc-tenable.md) : la même charge, plus de reps, puis le bloc quand les reps le permettent.
process.env.TZ = 'Europe/Paris';
['modele', 'palier', 'profil', 'periode', 'generateur'].forEach((f) => require('../../v2/js/' + f + '.js'));
const M = require('../../v2/js/moteur.js');
const S = require('../../v2/js/seance.js');
const T = require('../../v2/js/plan.js');
const sain = (t) => String(t || '').replace(/[\u00a0\u202f]/g, ' ');
const apres = (charge, reps, ressenti, extra) => M.calagePremiereFois(Object.assign({ equipement: 'machine', reps: 10, debutant: true, corps: 0, series: [{ charge, reps, ressenti }] }, extra || {})).suivante;

// Une séance jouée série après série, par le plan ; `faites` : [charge, reps, ressenti].
let n = 0; const id = () => 'b' + (++n);
const jouer = (faites, avant) => {
  const debut = '2026-12-05T17:00:00.000Z';
  let se = S.ajouterExercice(S.creer({ id: 'S', userId: 'u', idSerie: id }), 'x', id, { series: 3, reps_visees: 10 });
  faites.forEach(([c, r, e], i) => {
    se = S.modifierSerie(se, 0, i, { charge_kg: c, reps: r });
    if (e) se = S.definirEffort(se, 0, i, { rpe: null, ressenti: e });
    se = S.valider(se, 0, i, new Date(Date.parse(debut) + (i + 1) * 24e4));
  });
  const consigne = M.consigneDExercice(avant || [], {}, debut, { slug: 'x', mesure: 'charge_reps', equipement: 'machine', reglage: 'normal', intention: 'progresser', edition: false, objectif: 'muscle', debutant: true, anciennete: 'moins_1_an', seancesSousConsigne: [] });
  const e = { seance: { id: 'S', debut, edition: false, exercices: se.exercices, gestes: [] }, consignes: { x: consigne }, reglage: 'normal', paris: [], objectif: 'muscle', suites: {}, debutant: true,
    catalogue: { x: { slug: 'x', nom: 'Machine', equipement: 'machine', polyarticulaire: true, muscles_primaires: ['pectoraux'] } } };
  const p = T.planDeSeance(e);
  return { x: p.exercices[0], consigne, erreurs: T.verifierPlan(p, e).erreurs };
};

describe('un bloc trop lourd pendant la recherche', () => {
  test('⚠️ DISCRIMINANT — l’exemple validé : 10 kg × 9, 2 en réserve → 10 kg, 10 reps', () => {
    const s = apres(10, 9, 'reste_2');
    expect([s.charge, s.reps, s.pourquoi, s.loin]).toEqual([10, 10, 'bloc_loin', 15]);
  });
  test('plus il en restait, plus on vise haut', () => {
    expect(['reste_2', 'reste_3_5', 'reste_6_9'].map((r) => { const s = apres(10, 10, r); return [s.charge, s.reps]; })).toEqual([[10, 11], [10, 12], [10, 15]]);
  });
  test('⚠️ le bloc se prend dès que les reps le permettent', () => {
    expect([apres(20, 10, 'reste_2'), apres(20, 11, 'reste_3_5'), apres(20, 12, 'reste_6_9')].map((s) => s.charge)).toEqual([20, 20, 25]);
    expect(apres(10, 15, 'reste_10_plus').charge).toBeGreaterThan(10);
  });
  test('⚠️ « 10 ou plus », « 3 ou plus » ou rien : la réponse ne dit pas jusqu’où, le saut garde sa règle', () => {
    expect(['reste_10_plus', 'reste_3_plus'].map((r) => apres(10, 10, r).charge)).toEqual([20, 20]);
    expect(apres(10, 14, null).charge).toBeGreaterThan(10);
  });
  test('un petit cran ne change pas : 40 kg à la machine, et la barre', () => {
    expect(apres(40, 10, 'reste_3_5').charge).toBeGreaterThan(40);
    expect(apres(40, 10, 'reste_3_5', { equipement: 'barre' }).charge).toBeGreaterThan(40);
  });
  test('⚠️ lest : le pourcentage se lit corps compris ; sans corps connu, aucun pourcentage, le saut garde sa règle', () => {
    expect([80, null].map((corps) => apres(2.5, 10, 'reste_3_5', { equipement: 'lest', corps }).charge > 2.5)).toEqual([true, true]);
  });
  test('un saut de plusieurs crans s’arrête au dernier cran tenable', () => {
    const s = apres(20, 10, 'reste_6_9');
    expect([s.charge, s.crans]).toEqual([25, 1]);
  });
});

describe('à l’écran', () => {
  test('⚠️ la carte et « Pourquoi ? » disent la même raison, la charge est trouvée', () => {
    const { x, erreurs } = jouer([[10, 10, 'reste_2']]);
    expect(sain(x.calage.libelles.titre)).toBe('Ta charge : 10 kg × 11');
    expect(sain(x.calage.libelles.pourquoi)).toBe('10 kg × 10, 2 en réserve. À 15 kg, la marche est trop haute : même charge, plus de reps.');
    expect(x.pourquoi.etat).toBe(x.calage.libelles.pourquoi);
    expect(erreurs).toEqual([]);
  });
  test('⚠️ avant la première série, « Rien avant aujourd’hui » reste', () => {
    expect(sain(jouer([]).x.pourquoi.etat)).toMatch(/^Rien avant aujourd'hui/);
  });
  test('⚠️ en montant aussi, « Pourquoi ? » dit la série faite', () => {
    const { x } = jouer([[40, 10, 'reste_3_5']]);
    expect(sain(x.pourquoi.etat)).toMatch(/^40 kg × 10, 3 à 5 en réserve : je monte/);
  });
  test('fin de séance : « Ta charge », pas d’essai de plus vers le bloc trop lourd', () => {
    const { x, erreurs } = jouer([[10, 10, 'reste_3_5'], [10, 12, 'reste_3_5'], [10, 12, 'reste_3_5']]);
    expect(sain(x.calage.libelles.titre)).toBe('Ta charge : 10 kg × 12');
    expect(x.calage.essaiPropose).toBe(null);
    expect(erreurs).toEqual([]);
  });
});

describe('la fois d’après', () => {
  const passe = (kg, r, ordinaire) => { const s = (reps, i) => ({ id: 'a' + i, session_id: 'A', exercise_slug: 'x', charge_kg: kg, reps, type: 'normale', ressenti: r, rang: i + 1, validee_a: '2026-12-01T17:1' + i + ':00.000Z' });
    return [{ seance: { id: 'A', debut: '2026-12-01T17:00:00.000Z', gestes: ordinaire ? [] : [{ geste: 'calage_question', slug: 'x', vise: 10 }] }, series: [0, 1, 2].map((i) => s(ordinaire || 10, i)) }]; };
  test('⚠️ 10 kg × 10, 3 à 5 en réserve : pas d’essai à 15 kg, une rep de plus partout', () => {
    const { x, consigne, erreurs } = jouer([], passe(10, 'reste_3_5'));
    expect(consigne.consigne.etat).toBe('progression');
    expect(x.lignes.map((l) => l.charge)).toEqual([10, 10, 10]);
    expect(erreurs).toEqual([]);
  });
  test('⚠️ après une séance ordinaire aussi : 10 kg × 12, 3 à 5 en réserve, la recherche ne se rouvre pas, et jamais moins de reps', () => {
    const { x, consigne } = jouer([], passe(10, 'reste_3_5', 12));
    expect(consigne.consigne.etat).toBe('progression');
    expect(x.lignes[0].charge).toBe(10);
    expect(consigne.consigne.ligne.vise).toBeGreaterThanOrEqual(12);
  });
});
