/** @jest-environment node */
//
// 24/12/2026 — v2-atelier/specs/deltas/2026-12-24-neuf-ecarts-du-programme.md. Lu sur la SORTIE de la chaîne (`Construction.construireAvecFaits`), sur l'extrait du vrai catalogue.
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

const structureDe = (rt) => Mo.structureDeRoutine(rt.exercices.map((l) => ({
  exercise_slug: l.exercise_slug, groupe_superset: l.groupe_superset === undefined ? null : l.groupe_superset, repos_cible_s: null,
  series: Array.from({ length: l.series }, () => ({ type_serie: 'travail', reps_visees: l.reps || null, duree_s: l.duree_s || null }))
})), cat);
const batir = (o, minutes) => {
  const e = Object.assign({ jours: 3, objectif: 'muscle', materiel: 'salle_complete', anciennete: '1_a_3_ans', plus65: null, faits: {}, priorites: [], ecartes: [] }, o);
  return C.construireAvecFaits(cat, e, { cible: minutes, declaree: minutes, priorites: e.priorites, catalogue: cat, refusPaires: [], structureDe }).routines;
};
const lignes = (rts) => [].concat.apply([], rts.map((rt) => rt.exercices));
const prim = (slug) => cat[slug].muscles_primaires;
const directes = (rts, muscles) => lignes(rts).filter((l) => prim(l.exercise_slug).some((m) => muscles.includes(m))).reduce((a, l) => a + l.series, 0);
const MUSCLES = { bras: ['biceps', 'triceps', 'avant_bras'], epaules: ['deltoide_lateral', 'deltoide_posterieur', 'deltoide_anterieur'], fessiers_ischios: ['fessiers', 'ischio_jambiers', 'abducteurs'] };

describe('1.1 — le débutant de « Les deux » garde un exercice direct pour les triceps', () => {
  test('⚠️ DISCRIMINANT — 2 à 4 séances, dès 60 minutes (à 45, les quatre séries de chaque muscle passent d\'abord)', () => {
    [2, 3, 4].forEach((jours) => [60, 90].forEach((min) =>
      expect([jours, min, directes(batir({ objectif: 'les_deux', anciennete: 'moins_1_an', jours }, min), ['triceps']) > 0]).toEqual([jours, min, true])));
  });
});

describe('Les priorités', () => {
  test('⚠️ DISCRIMINANT — jamais moins de séries que sans la choisir', () => {
    const sous = [];
    ['muscle', 'les_deux', 'force'].forEach((objectif) => ['moins_1_an', '1_a_3_ans'].forEach((anciennete) => [2, 3, 4].forEach((jours) => [30, 45, 60].forEach((min) => {
      const sans = batir({ objectif, anciennete, jours }, min);
      Object.keys(MUSCLES).forEach((z) => {
        const n = directes(batir({ objectif, anciennete, jours, priorites: [z] }, min), MUSCLES[z]), avant = directes(sans, MUSCLES[z]);
        if (n < avant) sous.push([objectif, anciennete, jours, min, z, avant, n]);
      });
    }))));
    expect(sous).toEqual([]);
  });
  test('⚠️ DISCRIMINANT — « Bras » en 30 minutes ajoute des séries : un développé incliné peut céder sa place, le développé couché reste', () => {
    const o = { objectif: 'les_deux', jours: 3 };
    expect(directes(batir(Object.assign({ priorites: ['bras'] }, o), 30), MUSCLES.bras)).toBeGreaterThan(directes(batir(o, 30), MUSCLES.bras));
  });
  test('⚠️ DISCRIMINANT — quand « Bras » prend une place, le seul tirage vertical reste, même si un rowing travaille le dos', () => {
    const l = (exercise_slug, motif, role, series) => ({ exercise_slug, motif, role, series, reps: 10 });
    const semaine = [
      { nom: 'A', exercices: [l('developpe_couche_barre', 'couche', 'P', 4), l('squat_barre', 'squat', 'P', 4), l('rowing_haltere', 'rowing', 'S', 4), l('souleve_de_terre_roumain_barre', 'jambes_tendues', 'S', 4)] },
      { nom: 'B', exercices: [l('developpe_couche_haltere', 'incline', 'P', 3), l('tractions', 'tirage_vertical', 'S', 2), l('curl_biceps_haltere', 'curl', 'I', 2)] }];
    const e = { objectif: 'muscle', anciennete: '1_a_3_ans', jours: 2, materiel: 'salle_complete', faits: {}, ecartes: [], priorites: ['bras'] };
    const seriesDe = (rt) => rt.exercices.reduce((a, x) => a + x.series, 0);
    const slugs = lignes(T.servirLeRepereBas(semaine, { catalogue: cat, entree: e, cibles: T.ciblesPour(e), budgetS: 5, dureeDe: seriesDe, exemptes: [] })).map((x) => x.exercise_slug);
    expect(slugs).toContain('tractions');
  });
});

describe('3.3 — l\'ordre d\'une séance construite', () => {
  test('⚠️ DISCRIMINANT — un petit exercice ne passe jamais avant un gros ; le tronc finit', () => {
    ['muscle', 'les_deux', 'force'].forEach((objectif) => ['moins_1_an', '1_a_3_ans'].forEach((anciennete) => [2, 3, 4, 5].forEach((jours) => ['bras', 'epaules', null].forEach((z) => {
      batir({ objectif, anciennete, jours, priorites: z ? [z] : [] }, 60).forEach((rt) => {
        const seuls = rt.exercices.filter((l) => l.groupe_superset == null && l.role !== 'P').map((l) => l.role === 'T' ? 3 : G.rangDe(l.exercise_slug, cat) >= 2 || prim(l.exercise_slug).every((m) => m === 'deltoide_posterieur') ? 2 : 1);
        expect(seuls).toEqual(seuls.slice().sort((a, b) => a - b));
      });
    }))));
  });
  test('un superset bouge entier', () => {
    const l = (exercise_slug, role, groupe_superset) => ({ exercise_slug, role, series: 3, groupe_superset: groupe_superset || null });
    const rt = { nom: 'A', exercices: [l('curl_biceps_haltere', 'I', 1), l('extension_triceps_poulie_haute', 'I', 1), l('rowing_haltere', 'S'), l('developpe_couche_barre', 'P')] };
    expect(T.ordonnerLesSeances([rt], { catalogue: cat, entree: { objectif: 'muscle' } })[0].exercices.map((x) => x.exercise_slug))
      .toEqual(['developpe_couche_barre', 'rowing_haltere', 'curl_biceps_haltere', 'extension_triceps_poulie_haute']);
  });
});

describe('Un ajout et le bas du dos', () => {
  test('⚠️ DISCRIMINANT — Force, 3 × 45 min, « Mollets » : pas de rowing penché ajouté au squat et au soulevé roumain', () => {
    batir({ objectif: 'force', jours: 3, priorites: ['mollets'] }, 45).forEach((rt) => {
      const charge = rt.exercices.filter((l) => G.chargeLeBasDuDos(l.exercise_slug, cat)).map((l) => l.exercise_slug);
      expect(charge.length).toBeLessThanOrEqual(2);
    });
  });
});

describe('1.17 — un programme refait garde la grosse série et ses séries plus légères', () => {
  const seances = (suite) => [0, 7, 14, 21, 28].map((j) => ({ id: 's' + j, debut: new Date(Date.UTC(2026, 9, 5 + j, 17)).toISOString(), nom: 'Haut',
    series: suite.map((x, i) => Object.assign({ exercise_slug: 'developpe_couche_barre', rang: i + 1, type_serie: 'travail', charge_kg: x[0], reps: x[1] }, x[2] ? { type_serie: x[2] } : {}))
      .concat([1, 2, 3].map((n) => ({ exercise_slug: 'rowing_haltere', rang: suite.length + n, type_serie: 'travail', charge_kg: 30, reps: 10 }))) }));
  const lire = (suite, porte) => {
    const r = R.seancesQuiReviennent(seances(suite), { developpe_couche_barre: 'charge_reps', rowing_haltere: 'charge_reps' }, cat, porte === undefined ? () => true : porte);
    const l = r[0].exercices.find((x) => x.exercise_slug === 'developpe_couche_barre');
    return [l.series, l.reps, l.reculs || 0, l.reps_recul || null];
  };
  const GROSSE = [[100, 4], [85, 8], [85, 8]];
  test('⚠️ DISCRIMINANT — « 100 × 4, puis 85 × 8, 85 × 8 » reste une grosse série et deux légères, jamais « 3 × 8 »', () => {
    expect(lire(GROSSE)).toEqual([1, 4, 2, 8]);
    expect(lire([[100, 4], [85, 8], [85, 3]].concat([[85, 8]]))).toEqual([1, 4, 3, 8]);   // une série légère ratée ne défait pas la forme
    expect(lire([[120, 1], [100, 4], [85, 8], [85, 8]])).toEqual([1, 4, 2, 8]);   // un essai à 1 rep n'est pas une série de programme
    expect(lire([[100, 4], [100, 8, 'recul'], [100, 8, 'recul']])).toEqual([1, 4, 2, 8]);   // le type le dit
  });
  test('des séries égales, une montée, une fatigue, un écart d\'un cran : une seule médiane, comme avant', () => {
    [[[80, 8], [80, 8], [80, 8]], [[60, 10], [80, 8], [100, 5]], [[100, 6], [90, 6], [80, 6]], [[100, 6], [97.5, 8], [97.5, 8]]].forEach((x) => expect(lire(x)[2]).toBe(0));
  });
  test('⚠️ DISCRIMINANT — seulement là où le coach les admet : la porte est celle de la proposition', () => {
    expect(lire(GROSSE, () => false)[2]).toBe(0);
    expect(lire(GROSSE, null)[2]).toBe(0);
    const oui = { famille: 'couche', objectif: 'muscle' };
    expect(Mo.reculsPossibles(oui)).toBe(Mo.propositionDeReculs(Object.assign({ series: [], nom: 'x' }, oui)) !== null);
    expect(Mo.reculsPossibles({ famille: null, objectif: 'force' })).toBe(false);
    ['debutant', 'plus65'].forEach((k) => expect(Mo.reculsPossibles({ famille: 'couche', objectif: 'force', [k]: true })).toBe(false));
    expect(Mo.reculsPossibles({ famille: 'couche', objectif: 'forme' })).toBe(false);
  });
});
