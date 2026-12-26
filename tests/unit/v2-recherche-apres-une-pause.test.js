/** @jest-environment node */
//
// 26/12/2026 (specs/deltas/2026-12-26-recherche-apres-une-pause.md) — la recherche de charge du débutant, rouverte après une pause.

['modele', 'palier', 'profil', 'periode', 'generateur'].forEach((f) => require('../../v2/js/' + f + '.js'));
const M = require('../../v2/js/moteur.js');

const DEPART = Date.UTC(2026, 2, 2, 17);
function lire(series, pause, o) {
  const debut = new Date(DEPART).toISOString();
  const g = [{ seance: { id: 'S0', debut, routine_id: 'R', gestes: [{ geste: 'calage_question', slug: 'x', vise: 7 }] },
    series: series.map(([kg, reps, r], k) => ({ id: 's' + k, session_id: 'S0', exercise_slug: 'x', rang: k + 1, type_serie: 'travail', charge_kg: kg, reps, ressenti: r || null, validee_a: debut })) }];
  return M.consigneDExercice(g, {}, new Date(DEPART + pause * 86400000).toISOString(), Object.assign({ slug: 'x', mesure: 'charge_reps', equipement: 'barre', reglage: 'normal', intention: 'progresser', edition: false,
    objectif: 'les_deux', debutant: true, protegee: true, anciennete: 'moins_1_an', seancesSousConsigne: ['S0'], zonePlan: 'mix', correction: 'mix', zonesDeRoutine: { R: 'mix' }, zonesRecues: { S0: ['mix'] } }, o || {})).consigne;
}
const premiere = (c) => M.calagePremiereFois({ equipement: 'barre', salle: null, mesure: 'charge_reps', reps: c.fondement.rouvert.vise, debutant: true, habituelle: null, prochain: 'travail', chauffes: 0,
  depart: c.fondement.rouvert, series: [] }).suivante.charge;
const FACILE = [[35, 8, 'reste_6_9'], [40, 8, 'reste_6_9'], [40, 8, 'reste_6_9']];

test('TÉMOIN — la semaine d’après, une charge trop légère : la recherche monte', () => {
  const c = lire(FACILE, 7);
  expect(c.fondement.rouvert.verdict).toBe('trop_legere');
  expect(premiere(c)).toBeGreaterThan(40);
});
test('⚠️ DISCRIMINANT — après 28 jours : la charge déjà faite, une rep de plus au mieux, 65 ans et plus compris', () => {
  [29, 60].forEach((j) => {
    const c = lire(FACILE, j);
    expect(c.fondement.rouvert).toMatchObject({ verdict: 'inconnue', charge: 40 });
    expect(premiere(c)).toBe(40);
  });
  expect(premiere(lire(FACILE, 28, { plus65: true }))).toBeGreaterThan(40);
});
test('⚠️ DISCRIMINANT — 80 × 10, 90 × 2, 92,5 × 2, puis 30 jours : 80 kg, plus 105', () => {
  const c = lire([[80, 10, 'reste_6_9'], [90, 2, 'reste_2'], [92.5, 2, 'reste_2']], 30);
  expect(c.fondement.rouvert).toMatchObject({ charge: 80, echec: 90 });
  expect(premiere(c)).toBe(80);
});
test('⚠️ DISCRIMINANT — 25 jours : la charge ratée ce jour-là borne encore la montée', () => {
  const c = lire([[80, 10, 'reste_6_9'], [90, 2, 'reste_2'], [92.5, 2, 'reste_2']], 25);
  expect(c.fondement.rouvert).toMatchObject({ verdict: 'trop_legere', echec: 90 });
  expect(premiere(c)).toBeLessThan(90);
});
test('⚠️ DISCRIMINANT — une consigne qui n’a que sa ligne haute : le « Pourquoi » garde ses paragraphes et dit la charge demandée', () => {
  const s = (i, liste) => { const d = new Date(DEPART + i * 7 * 86400000).toISOString();
    return { seance: { id: 'H' + i, debut: d, routine_id: 'R', gestes: [] }, series: liste.map(([kg, reps, r], k) => ({ id: i + 'h' + k, session_id: 'H' + i, exercise_slug: 'x', rang: k + 1, type_serie: 'travail',
      charge_kg: kg, reps, ressenti: r || null, validee_a: d })) }; };
  const c = M.consigneDExercice([s(0, [[110, 8], [110, 8], [110, 7, 'reste_0']]), s(1, [[110, 8], [112.5, 7, 'reste_0'], [115, 5, 'reste_0']])], {}, new Date(DEPART + 14 * 86400000).toISOString(),
    { slug: 'x', mesure: 'charge_reps', equipement: 'machine', reglage: 'normal', intention: 'progresser', edition: false, objectif: 'muscle', debutant: false, anciennete: '1_3_ans', seancesSousConsigne: ['H0', 'H1'],
      zonePlan: 'mix', zonesDeRoutine: { R: 'mix' }, zonesRecues: { H0: ['mix'], H1: ['mix'] } }).consigne;
  expect(c.ligne).toBe(null);
  expect(c.haut).toMatchObject({ charge: 112.5, vise: 7 });
  const dit = M.pourquoiConsigne(c, 'normal', new Date(DEPART + 14 * 86400000).toISOString());
  const net = (t) => String(t).replace(/[\u00a0\u202f]/g, ' ');
  expect(net(dit.etat)).toMatch(/112,5 kg est maintenant ta charge de travail : ta première série passe de 110 kg à 112,5 kg/);
  // la même consigne, dans un état dont la phrase dit la charge demandée : c'est la ligne haute qu'elle lit
  expect(net(M.pourquoiConsigne(Object.assign({}, c, { etat: 'progression' }), 'normal', new Date(DEPART + 14 * 86400000).toISOString()).etat)).toMatch(/112,5 kg × 7/);
});
