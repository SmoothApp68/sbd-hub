/** @jest-environment node */
// Le journal des séances changées (26/12/2026, specs/deltas/2026-12-26-un-seul-journal.md) : un propriétaire s'arrête, tous les autres suivent.
['modele', 'moteur', 'routines'].forEach((f) => require('../../v2/js/' + f + '.js'));
const J = require('../../v2/js/journal-seances.js');
const R = globalThis.THRoutines;
const serie = (reps) => R.enSaisie({ type_serie: 'travail', reps_visees: reps });
const curl = (n) => [{ id: 'a', nom: 'a', exercices: R.renumeroter([{ exercise_slug: 'curl_barre', groupe_superset: null, note: null, zone: null, repos_cible_s: 90, series: Array.from({ length: n }, () => serie(10)) }]) }];
const compte = (rts) => rts[0].exercices[0].series.length;
const op = (o, de, a) => ({ r: 'a', o, plus: [], avant: [], moins: [], monte: [{ s: 'curl_barre', de, a }] });
const CARTES = () => ({ autre: { r: 'non' }, ta_priorite: { r: 'oui', n: 2, ops: [op(1, 2, 3)] }, ta_priorite_muscles: { bras: { le: 'j', ops: [op(2, 3, 4)] }, dos: { non: 'Prog' } }, autre_sport: { sport: 'trail', ops: [op(3, 4, 5)] } });
const QUI = ['tractions', 'muscle:bras', 'sport'];

test('⚠️ DISCRIMINANT — trois propriétaires sur le même exercice : arrêtés dans les six ordres, la séance de départ revient', () => {
  QUI.forEach((x) => QUI.filter((y) => y !== x).forEach((y) => {
    const z = QUI.find((q) => q !== x && q !== y), vus = [];
    [x, y, z].reduce((e, q) => { const s = J.arreter(e.routines, e.cartes, q); vus.push(compte(s.routines)); return s; }, { routines: curl(5), cartes: CARTES() });
    expect(vus).toEqual([4, 3, 2]);
  }));
});
test('arrêter ne touche ni ce qu’on lui donne, ni le reste des réponses', () => {
  const c = CARTES(), gel = JSON.stringify(c), d = J.arreter(curl(5), c, 'tractions');
  expect(JSON.stringify(c)).toBe(gel);
  expect(d.cartes.ta_priorite).toEqual({ r: 'oui', n: 2, ops: [] });
  expect([d.cartes.autre, d.cartes.ta_priorite_muscles.dos, d.cartes.autre_sport.sport]).toEqual([{ r: 'non' }, { non: 'Prog' }, 'trail']);
  expect(J.lire(d.cartes, 'sport')[0].monte).toEqual([{ s: 'curl_barre', de: 3, a: 4 }]);
});
test('jamais répondu : rien à lire, rien à rendre, aucune carte créée', () => {
  expect([J.lire({}, 'sport'), J.lire(null, 'muscle:dos'), J.rangSuivant({})]).toEqual([[], [], 1]);
  expect(J.arreter(curl(3), {}, 'sport')).toEqual({ routines: curl(3), cartes: {} });
});
test('un journal d’avant les muscles (sans rang, sans `reps` ni `monte`) se rend encore, et il est le premier', () => {
  const vieux = { r: 'a', plus: ['tractions'], avant: [] }, rts = curl(3);
  rts[0].exercices = R.renumeroter([Object.assign({}, rts[0].exercices[0], { exercise_slug: 'tractions' })].concat(rts[0].exercices));
  const d = J.arreter(rts, { ta_priorite: { r: 'oui', ops: [vieux] } }, 'tractions');
  expect(d.routines[0].exercices.map((e) => e.exercise_slug)).toEqual(['curl_barre']);
  expect(J.rangSuivant({ ta_priorite: { r: 'oui', ops: [vieux] } })).toBe(1);
});
test('⚠️ DISCRIMINANT — une réponse donnée pendant que la feuille est ouverte n’est pas perdue', () => {
  const s = J.reporter({ autre: { r: 'oui' }, neuve: 1, ta_priorite: { r: 'tard' } }, CARTES());
  expect([s.autre, s.neuve, s.ta_priorite.r]).toEqual([{ r: 'oui' }, 1, 'oui']);
});
test('une séance réécrite sort de tous les journaux ; un muscle qui n’a plus de séance s’efface, un « non » reste', () => {
  const s = J.sansLesSeances(CARTES(), ['a']);
  expect([s.ta_priorite.ops, s.ta_priorite_muscles, s.autre_sport.ops]).toEqual([[], { dos: { non: 'Prog' } }, []]);
  const c = CARTES();
  expect(J.sansLesSeances(c, ['z'])).toBe(c);
});
test('un programme neuf puis le retour de celui d’avant : ce qui s’était vidé se remet, à la suite de ce qui a été fait depuis', () => {
  const c = CARTES(), retenus = J.retenir(c, 'sport'), vide = J.sansLesSeances(c, null);
  expect(Object.keys(retenus)).toEqual(['tractions', 'muscle:bras']);
  const neuf = Object.assign(op(1, 2, 3), { r: 'neuf' }), s = J.remettre(J.poser(vide, 'tractions', [neuf]), retenus);
  expect([J.lire(s, 'tractions'), J.lire(s, 'muscle:bras'), J.lire(s, 'sport')]).toEqual([[neuf, op(1, 2, 3)], [op(2, 3, 4)], []]);
  expect(J.remettre(c, undefined)).toBe(c);
});
test('⚠️ DISCRIMINANT — la réponse revient entière : le début, le nombre de départ, les étapes ; pas ceux du programme neuf', () => {
  const c = CARTES();
  c.ta_priorite_muscles.bras.n = 6;
  c.ta_priorite.etapes = ['x'];
  const vide = J.sansLesSeances(c, null), neuf = Object.assign(op(1, 2, 3), { r: 'neuf' });
  const s = J.remettre(Object.assign({}, vide, { ta_priorite_muscles: { bras: { le: 'k', n: 8, ops: [neuf] }, dos: { non: 'Prog' } } }), J.retenir(c, 'sport'));
  expect(s.ta_priorite).toEqual(c.ta_priorite);
  expect(s.ta_priorite_muscles).toEqual({ dos: { non: 'Prog' }, bras: { le: 'j', n: 6, ops: [neuf, op(2, 3, 4)] } });
});
