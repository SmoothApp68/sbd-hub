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
// 26/12/2026 — une figure prend la ligne d'un muscle, puis le muscle s'arrête.
const semaineDe = (...l) => [{ id: 'a', nom: 'a', exercices: R.renumeroter(l.map(([slug, n]) => ({ exercise_slug: slug, groupe_superset: null, note: null, zone: null, repos_cible_s: 90, series: Array.from({ length: n }, () => serie(10)) }))) }];
const lignes = (rts) => rts[0].exercices.map((e) => e.exercise_slug + ' ' + e.series.length);
test('⚠️ DISCRIMINANT — la série du muscle sort de la ligne gardée, jamais de celle que la figure a posée à sa place', () => {
  const ex = semaineDe(['front_lever_groupe', 3], ['curl_barre', 3])[0].exercices.slice(), o = J.nouvelOp('a', 2);
  J.retirerUneLigne(ex, 0, o); o.plus.push('front_lever_groupe');
  const cartes = { ta_priorite_muscles: { dos: { le: 'j', ops: [{ r: 'a', o: 1, plus: [], avant: [], moins: [], monte: [{ s: 'front_lever_groupe', de: 2, a: 3 }] }] }, front_lever: { le: 'j', ops: [o] } } };
  const d = J.arreter(semaineDe(['front_lever_groupe', 3], ['curl_barre', 3]), cartes, 'muscle:dos');
  expect(lignes(d.routines)).toEqual(['front_lever_groupe 3', 'curl_barre 3']);
  expect(lignes(J.arreter(d.routines, d.cartes, 'muscle:front_lever').routines)).toEqual(['front_lever_groupe 2', 'curl_barre 3']);
});
test('⚠️ DISCRIMINANT — un exercice pris juste après une ligne posée du même geste revient à sa place', () => {
  const ex = semaineDe(['tractions', 3], ['dips_torse', 3], ['rowing_barre', 3])[0].exercices.slice(), o = J.nouvelOp('a', 1);
  o.plus.push('tractions'); J.retirerUneLigne(ex, 1, o);
  expect(lignes(J.arreter(semaineDe(['tractions', 3], ['rowing_barre', 3]), { ta_priorite_muscles: { muscle_up: { le: 'j', ops: [o] } } }, 'muscle:muscle_up').routines)).toEqual(['dips_torse 3', 'rowing_barre 3']);
});
test('⚠️ DISCRIMINANT — la ligne d’avant revient : ce qu’une priorité suivante avait ajouté à celle qui la remplaçait ne lui prend rien', () => {
  // Le sport retire le curl (4 séries), une priorité le remet (2), une autre le monte à 4.
  const ex = semaineDe(['curl_barre', 4], ['rowing_barre', 3])[0].exercices.slice(), o = J.nouvelOp('a', 1);
  J.retirerUneLigne(ex, 0, o);
  const cartes = { autre_sport: { sport: 'trail', ops: [o] }, ta_priorite_muscles: {
    bras: { le: 'j', ops: [Object.assign(J.nouvelOp('a', 2), { plus: ['curl_barre'] })] },
    dos: { le: 'j', ops: [Object.assign(J.nouvelOp('a', 3), { monte: [{ s: 'curl_barre', de: 2, a: 4 }] })] } } };
  const d = J.arreter(semaineDe(['rowing_barre', 3], ['curl_barre', 4]), cartes, 'sport');
  expect(lignes(d.routines)).toEqual(['curl_barre 4', 'rowing_barre 3']);
  expect(lignes(J.arreter(d.routines, d.cartes, 'muscle:dos').routines)).toEqual(['curl_barre 4', 'rowing_barre 3']);
});

describe('26/12/2026 — un exercice posé au milieu d’une séance (« Où ça lâche ? »)', () => {
  const l = (slug) => ({ exercise_slug: slug, groupe_superset: null, note: null, zone: null, repos_cible_s: 90, series: [serie(10)] });
  const noms = (rts) => rts[0].exercices.map((e) => e.exercise_slug).join(' ');
  // `prend` sort de la séance ; `pose` (s'il y en a un) entre au rang `ou`.
  const oui = (e, qui, prend, pose, ou) => {
    const op = J.nouvelOp('a', J.rangSuivant(e.cartes)), ex = e.routines[0].exercices.slice();
    J.retirerUneLigne(ex, ex.findIndex((x) => x.exercise_slug === prend), op);
    if (pose) { op.plus.push(pose); ex.splice(ou, 0, l(pose)); }
    const x = J.poser(Object.assign({}, e.cartes, { pistes: e.cartes.pistes || {} }), qui, [op]);
    return { routines: [Object.assign({}, e.routines[0], { exercices: R.renumeroter(ex) })], cartes: x };
  };
  const depart = () => ({ routines: [{ id: 'a', nom: 'a', exercices: R.renumeroter(['curl_barre', 'dips', 'rowing_barre', 'squat_barre'].map(l)) }], cartes: {} });
  const arreter = (e, ...qui) => noms(qui.reduce((x, q) => J.arreter(x.routines, x.cartes, q), e).routines);
  test.each([
    ['la ligne prise juste après la variante revient à sa place', 'rowing_barre', 'dips'],
    ['la ligne prise qui suivait celle de l’essai revient après elle', 'dips', 'rowing_barre'],
    ['la première ligne aussi', 'rowing_barre', 'curl_barre']
  ])('⚠️ DISCRIMINANT — %s, dans les deux ordres', (_, essai, autre) => {
    const e = oui(oui(depart(), 'piste:squat_barre', essai, 'squat_avant', 1), 'sport', autre);
    expect(arreter(e, 'piste:squat_barre', 'sport')).toBe('curl_barre dips rowing_barre squat_barre');
    expect(arreter(e, 'sport', 'piste:squat_barre')).toBe('curl_barre dips rowing_barre squat_barre');
  });
  test('`touche` : posé ou changé par un « oui » en cours, dans cette séance seulement', () => {
    const e = oui(depart(), 'piste:squat_barre', 'dips', 'squat_avant', 1), c = J.poser(e.cartes, 'sport', [op(2, 3, 2)]);
    expect(['squat_avant', 'curl_barre', 'dips', 'rowing_barre'].map((s) => J.touche(c, 'a', s))).toEqual([true, true, false, false]);
    expect(J.touche(c, 'b', 'squat_avant')).toBe(false);
  });
});
test('⚠️ DISCRIMINANT — une série ajoutée par l’un et déjà retirée par le suivant ne se retire pas deux fois ; chaque série rendue garde sa place', () => {
  const reps = (rts) => rts[0].exercices[0].series.map((s) => s.reps_visees), garde = (i, r) => ({ i, e: { type_serie: 'travail', reps_visees: r } });
  const avec = (...l) => [{ id: 'a', nom: 'a', exercices: R.renumeroter([{ exercise_slug: 'curl_barre', groupe_superset: null, note: null, zone: null, repos_cible_s: 90, series: l.map(serie) }]) }];
  const cartes = (un, deux) => ({ autre_sport: { sport: 'trail', ops: [Object.assign(J.nouvelOp('a', 1), un)] }, ta_priorite_muscles: { dos: { le: 'j', ops: [Object.assign(J.nouvelOp('a', 2), deux)] } } });
  const fin = (rts, c, ...qui) => qui.reduce((x, q) => J.arreter(x.routines, x.cartes, q), { routines: rts, cartes: c });
  // 12, 10, 8 : l'un ajoute deux séries (3 à 5), l'autre en retire trois (5 à 2).
  const ajout = () => cartes({ monte: [{ s: 'curl_barre', de: 3, a: 5 }] }, { moins: [{ s: 'curl_barre', de: 5, a: 2, series: [garde(4, 8), garde(3, 8), garde(2, 8)] }] });
  // 12, 10, 8, 6 : l'un en retire deux (4 à 2), l'autre en ajoute une puis la reprend.
  const retrait = () => cartes({ moins: [{ s: 'curl_barre', de: 4, a: 2, series: [garde(3, 6), garde(2, 8)] }] }, { monte: [{ s: 'curl_barre', de: 2, a: 3 }], moins: [{ s: 'curl_barre', de: 3, a: 2, series: [garde(2, 10)] }] });
  [['sport', 'muscle:dos'], ['muscle:dos', 'sport']].forEach((ordre) => {
    expect(fin(avec(12, 10), ajout(), ...ordre).routines[0].exercices[0].series.length).toBe(3);
    expect(reps(fin(avec(12, 10), ajout(), ...ordre).routines).slice(2)).toEqual([8]);
    expect(reps(fin(avec(12, 10), retrait(), ...ordre).routines).slice(2)).toEqual([8, 6]);
  });
});
