/** @jest-environment node */
//
// 27/12/2026 — LA RECHERCHE CONTINUE À TOUTE ANCIENNETÉ, ET DESCEND FRANCHEMENT (specs/deltas/2026-12-27-la-recherche-continue-et-la-decharge.md). Séances SYNTHÉTIQUES.
process.env.TZ = 'Europe/Paris';
['modele', 'palier', 'profil', 'periode', 'generateur'].forEach((f) => require('../../v2/js/' + f + '.js'));
const M = require('../../v2/js/moteur.js');

const jour = (n) => new Date(Date.UTC(2026, 10, 1 + n * 7, 17)).toISOString();
const seance = (i, series, vise) => ({ seance: { id: 'S' + i, debut: jour(i), routine_id: 'R', gestes: vise ? [{ geste: 'calage_question', slug: 'x', vise }] : [] },
  series: series.map(([kg, r, e], k) => ({ id: i + '-' + k, session_id: 'S' + i, exercise_slug: 'x', rang: k + 1, type_serie: 'travail', charge_kg: kg, reps: r, ressenti: e || null, validee_a: jour(i) })) });
const rouvert = (groupes, o) => (M.consigneDExercice(groupes, {}, (o && o.le) || jour(groupes.length), Object.assign({ slug: 'x', mesure: 'charge_reps', equipement: 'machine', reglage: 'normal', intention: 'progresser',
  edition: false, objectif: 'muscle', debutant: false, anciennete: '1_3_ans', seancesSousConsigne: groupes.map((g) => g.seance.id) }, o || {})).consigne.fondement || {}).rouvert;

describe('« Pas encore ta charge », parce que trop légère : la recherche reprend la fois d’après', () => {
  const LEGER = [[20, 10, 'reste_10_plus'], [30, 10, 'reste_6_9'], [40, 12, 'reste_3_5']];
  test('⚠️ DISCRIMINANT — à un an et plus, et à 65 ans et plus, comme chez le débutant', () => {
    [{}, { plus65: true }, { debutant: true, anciennete: 'moins_1_an' }].forEach((o) => expect(rouvert([seance(0, LEGER, 10)], o)).toMatchObject({ verdict: 'trop_legere', charge: 40 }));
  });
  test('⚠️ DISCRIMINANT — seulement si l’écran l’a dit : sans effort noté, trouvée, ou sans recherche, rien ne se rouvre à un an et plus', () => {
    expect(rouvert([seance(0, [[40, 10], [40, 10], [40, 10]], 10)])).toBeUndefined();
    expect(rouvert([seance(0, [[40, 10, 'reste_1'], [40, 10, 'reste_1']], 10)])).toBeUndefined();
    expect(rouvert([seance(0, LEGER)])).toBeUndefined();
  });
});

describe('loin sous la fourchette, la série suivante descend franchement', () => {
  const s = (charge, reps, ressenti) => ({ charge, reps, ressenti: ressenti || null, chauffe: false });
  const suite = (series, o) => M.calagePremiereFois(Object.assign({ equipement: 'machine', reps: 10, debutant: false, habituelle: null, prochain: 'travail', series }, o || {})).suivante.charge;
  test('⚠️ DISCRIMINANT — 0 rep : 100 → 80 au lieu de 95 ; 3 reps : 85 au lieu de 90', () => {
    expect([suite([s(100, 0)]), suite([s(100, 3)])]).toEqual([80, 85]);
  });
  test('un peu sous la fourchette (100 × 8, la fatigue) : un seul cran', () => {
    expect([suite([s(100, 8)]), suite([s(100, 10), s(100, 10), s(100, 8)])]).toEqual([95, 95]);
  });
  test('⚠️ DISCRIMINANT — une charge qui vient de tenir n’est jamais sautée : au plus la descente ordinaire', () => {
    expect(suite([s(95, 10, 'reste_3_plus'), s(120, 0)])).toBeGreaterThanOrEqual(95);
    expect(suite([s(100, 10), s(100, 4)])).toBe(95);
    expect(suite([s(100, 6)], { depart: { charge: 100, reps: 10, tenue: 100, echec: 120, verdict: 'inconnue' } })).toBe(95);
  });
  test('jamais sous le plus petit cran du matériel', () => {
    expect(M.calagePremiereFois({ equipement: 'barre', reps: 8, debutant: false, prochain: 'travail', series: [s(20, 3)] }).suivante.charge).toBe(20);
  });
});
