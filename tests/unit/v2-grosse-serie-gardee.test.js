/** @jest-environment node */
//
// 24/12/2026 — v2-atelier/specs/deltas/2026-12-24-grosse-serie-gardee.md : un programme refait d'après l'historique garde la grosse série et ses séries plus légères.
const fs = require('fs');
const path = require('path');
const ROWS = JSON.parse(fs.readFileSync(path.join(__dirname, 'fixtures/catalogue-reel-extrait.json'), 'utf8'));

let M, Mo, C, G, T, R, cat;
beforeAll(() => {
  ['modele', 'semaine', 'periode', 'palier', 'moteur', 'profil', 'seance', 'routines', 'equilibres', 'generateur', 'construction', 'construction-par-cibles']
    .forEach((f) => require('../../v2/js/' + f + '.js'));
  M = global.THModele; Mo = global.THMoteur; C = global.THConstruction; G = global.THGenerateur; T = global.THCibles; R = global.THRoutines;
  cat = M.indexerExercices(ROWS);
});

const COUCHE = 'developpe_couche_barre';
const LES_DEUX = { famille: COUCHE, objectif: 'les_deux' };
const seances = (suites) => suites.map((suite, k) => ({ id: 's' + k, debut: new Date(Date.UTC(2026, 9, 5 + 7 * k, 17)).toISOString(), nom: 'Haut',
  series: suite.map((x, i) => Object.assign({ exercise_slug: COUCHE, rang: i + 1, type_serie: 'travail', charge_kg: x[0], reps: x[1] }, x[2] ? { type_serie: x[2] } : {}))
    .concat([1, 2, 3].map((n) => ({ exercise_slug: 'rowing_haltere', rang: suite.length + n, type_serie: 'travail', charge_kg: 30, reps: 10 }))) }));
const lireSeances = (suites, qui) => {
  const garde = qui === null ? undefined : (slug, forme) => Mo.reculsGardes(qui || LES_DEUX, forme);
  const l = R.seancesQuiReviennent(seances(suites), { [COUCHE]: 'charge_reps', rowing_haltere: 'charge_reps' }, cat, garde)[0].exercices.find((x) => x.exercise_slug === COUCHE);
  return [l.series, l.reps, l.reculs || 0, l.reps_recul || null];
};
const lire = (suite, qui) => lireSeances([0, 1, 2, 3, 4].map(() => suite), qui);
const L = [85, 8], GROSSE = [[100, 4], L, L];

describe('La forme lue dans l’historique', () => {
  test('⚠️ DISCRIMINANT — « 100 × 4, puis 85 × 8, 85 × 8 » reste une grosse série et deux légères, jamais « 3 × 8 »', () => {
    expect(lire(GROSSE)).toEqual([1, 4, 2, 8]);
    expect(lire([[100, 4], L, [85, 3], L])).toEqual([1, 4, 3, 8]);   // une série légère ratée ne défait pas la forme
    expect(lire([[120, 1], [100, 4], L, L])).toEqual([1, 4, 2, 8]);   // un essai à 1 rep n'est pas une série de programme
    expect(lire([[100, 4], [100, 8, 'recul'], [100, 8, 'recul']])).toEqual([1, 4, 2, 8]);   // le type le dit
  });
  test('des séries égales, une montée, une fatigue, un écart d’un cran : une seule médiane, comme avant', () => {
    [[[80, 8], [80, 8], [80, 8]], [[60, 10], [80, 8], [100, 5]], [[100, 6], [90, 6], [80, 6]], [[100, 6], [97.5, 8], [97.5, 8]]].forEach((x) => expect(lire(x)[2]).toBe(0));
  });
  test('⚠️ DISCRIMINANT — deux formes qui alternent : une forme réellement faite (la plus fréquente, la plus récente à égalité), jamais un total inventé', () => {
    const a = [[100, 4], L, L, L], b = [[100, 5], [100, 5], [85, 9], [85, 9]];
    expect(lireSeances([a, b, a, b])).toEqual([2, 5, 2, 9]);
    expect(lireSeances([b, a, b, a])).toEqual([1, 4, 3, 8]);
    expect(lireSeances([a, b, a, a, b])).toEqual([1, 4, 3, 8]);
  });
});

describe('Seulement là où le coach l’admet', () => {
  test('la population et l’exercice : la porte de la proposition', () => {
    expect(lire(GROSSE, null)[2]).toBe(0);
    [{ famille: null, objectif: 'force' }, { famille: COUCHE, objectif: 'force', debutant: true }, { famille: COUCHE, objectif: 'force', plus65: true }, { famille: COUCHE, objectif: 'forme' }, { famille: COUCHE, objectif: 'muscle' }]
      .forEach((qui) => expect(lire(GROSSE, qui)[2]).toBe(0));
  });
  test('⚠️ DISCRIMINANT — la même borne que la proposition pour la grosse série : 9 reps ou plus n’en est pas une', () => {
    expect(lire([[80, 10], [70, 12], [70, 12]])[2]).toBe(0);
    [2, 3, 5, 8, 9, 10].forEach((reps) => {
      const propose = Mo.propositionDeReculs(Object.assign({ nom: 'x', series: [1, 2, 3].map(() => ({ type_serie: 'travail', reps })) }, LES_DEUX)) !== null;
      expect(Mo.reculsGardes(LES_DEUX, { reps, reps_recul: 10, dits: false })).toBe(propose);
    });
  });
  test('⚠️ DISCRIMINANT — une série longue se garde, et sa charge n’est jamais 90 kg × 20 après 100 kg × 5', () => {
    expect(lire([[100, 5], [100, 5], [100, 5], [60, 20]])).toEqual([3, 5, 1, 20]);
    [6, 8, 10, 11, 12, 20].forEach((n) => {
      const charge = Mo.reculSurLeMaxDuJour({ grosse: 100, grosseReps: 5, marge: 2, reps: n, cran: 2.5 });
      expect(Mo.reculsGardes(LES_DEUX, { reps: 5, reps_recul: n, dits: false })).toBe(true);
      expect(charge.charge).toBeLessThan(n >= 20 ? 70 : n >= 11 ? 90 : 100);
    });
    expect(lire([[100, 6], [85, 12, 'recul'], [85, 12, 'recul']])).toEqual([1, 6, 2, 12]);   // marqué par la personne : son écart est déjà appris
  });
});

describe('Le programme refait', () => {
  const structure = (rt) => Mo.structureDeRoutine(R.routineDeduite(rt, { exercices: ROWS }).exercices, cat);

  test('⚠️ DISCRIMINANT — « Je n’en veux pas » sur la pause ne met jamais la barre à côté de la barre', () => {
    const rts = [{ nom: 'Haut', exercices: [{ exercise_slug: COUCHE, motif: 'couche', series: 1, reps: 4, reculs: 3, reps_recul: 8 },
      { exercise_slug: 'developpe_couche_avec_pause', motif: null, series: 3, reps: 5 }, { exercise_slug: 'rowing_haltere', motif: 'rowing', series: 3, reps: 10 }] }];
    const ex = G.neVeuxPas(cat, rts, { objectif: 'muscle', anciennete: '1_a_3_ans', materiel: 'salle_complete', faits: { [COUCHE]: 9 } }, 0, 1).routines[0].exercices.map((l) => l.exercise_slug);
    expect(ex.filter((s) => s === COUCHE)).toHaveLength(1);
    expect(ex).toHaveLength(3);   // la place garde un exercice du même geste
    expect(cat[ex[1]].muscles_primaires).toContain('pectoraux');
  });
  test('⚠️ DISCRIMINANT — autant d’exercices écrits que de lignes, même quand deux places de la même barre se suivent', () => {
    const lignes = [{ exercise_slug: COUCHE, series: 1, reps: 4, reculs: 3, reps_recul: 8 }, { exercise_slug: COUCHE, series: 3, reps: 8, charge_cible_kg: 80 }, { exercise_slug: 'rowing_haltere', series: 3, reps: 10 }];
    const rt = C.fondreLesVoisins([{ nom: 'Haut', exercices: lignes }])[0], e = R.routineDeduite(rt, { exercices: ROWS }).exercices;
    expect(rt.exercices).toHaveLength(3);
    expect(e.map((x) => [x.exercise_slug, x.series.length])).toEqual([[COUCHE, 4], [COUCHE, 3], ['rowing_haltere', 3]]);
    expect(e[0].series.some((s) => s.charge_cible_kg)).toBe(false);
    expect(e[1].series.every((s) => s.charge_cible_kg === 80)).toBe(true);
  });
  test('⚠️ DISCRIMINANT — le temps manque : la barre ne paie pas seule, les pectoraux gardent leurs quatre séries tant qu’une isolation peut céder', () => {
    const ligne = (slug, series, reps, plus) => Object.assign({ exercise_slug: slug, series, reps }, plus);
    const rts = [{ nom: 'Haut', exercices: [ligne(COUCHE, 1, 4, { reculs: 4, reps_recul: 8 }), ligne('rowing_haltere', 4, 10), ligne('elevation_laterale_haltere', 4, 15), ligne('curl_biceps_haltere', 4, 12),
      ligne('extension_triceps_poulie_haute', 4, 12)] }];
    const st = structure(rts[0]), semaine = M.copieProfonde(rts);
    const total = Mo.dureeEstimee(st) / 60;
    const r = Mo.raccourcirRoutine(st, total - 14, [], Object.assign({ sansSuperset: true }, T.gardienDeLaSemaine(semaine, 0, cat, [])));
    expect(r.exercices[0].tr + r.exercices[0].rec).toBeGreaterThanOrEqual(4);
    expect(r.exercices.slice(2).some((e) => e.tr < 4)).toBe(true);
    // la semaine vivante dit la même chose que la structure rendue
    expect(semaine[0].exercices.map((l) => M.seriesDeLaLigne(l))).toEqual(r.exercices.map((e) => e.tr + e.rec));
    // hors d'un programme (aucune semaine à lire) : l'ordre d'avant, les reculs d'abord
    expect(Mo.raccourcirRoutine(st, total - 6, [], { sansSuperset: true }).journal.map((x) => x.quoi)[0]).toBe('recul');
  });
});

test('⚠️ le plafond de la charnière ramène grosse série et séries longues aux mêmes reps : des séries égales, jamais « 1 × 8 et 1 recul × 8 »', () => {
  const l = (slug, reps, longues) => G.habiller(cat, { exercise_slug: slug, series: 1, reps: reps, reculs: 2, reps_recul: longues }, {});
  const s = l('souleve_de_terre_barre', 8, 15);
  expect([s.series, s.reps, s.reculs]).toEqual([3, 8, undefined]);
  const f = l('souleve_de_terre_barre', 4, 15);
  expect([f.series, f.reps, f.reculs, f.reps_recul]).toEqual([1, 4, 2, 8]);
  expect(l(COUCHE, 8, 15).reculs).toBe(2);
});
