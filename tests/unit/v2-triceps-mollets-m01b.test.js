/** @jest-environment node */
//
// M01b (20/12/2026) — l'HYPERTROPHIE RÉGIONALE dans la construction : (1) un plancher de séries DIRECTES de triceps (le chef long ne grossit que par une
// isolation : Brandão 2020, Maeo 2023) ; (2) les mollets DEBOUT avant les assis (Kinoshita 2023) ; (3) à 2 séances, le débutant a une extension du triceps
// à la place des abdos de la séance A, sauf si la zone des abdominaux est en priorité ; (4) `ajouter` passe ses arguments à `Generateur.choisir` dans le
// bon ordre (un `[]` resté de l'ancien paramètre « zone à ménager » décalait l'historique, le muscle étiré et l'échelle).
const fs = require('fs');
const path = require('path');
const ROWS = JSON.parse(fs.readFileSync(path.join(__dirname, 'fixtures/catalogue-reel-extrait.json'), 'utf8'));

let M, Mo, C, S, cat;
beforeAll(() => {
  ['modele', 'semaine', 'palier', 'moteur', 'profil', 'routines', 'equilibres', 'generateur', 'construction', 'construction-par-cibles']
    .forEach((f) => require('../../v2/js/' + f + '.js'));
  M = global.THModele; Mo = global.THMoteur; C = global.THConstruction; S = global.THSemaine;
  cat = M.indexerExercices(ROWS);
});
const clone = (o) => JSON.parse(JSON.stringify(o));
const structureDe = (rt) => Mo.structureDeRoutine(rt.exercices.map((l) => ({
  exercise_slug: l.exercise_slug, groupe_superset: l.groupe_superset === undefined ? null : l.groupe_superset, repos_cible_s: null,
  series: Array.from({ length: l.series + (l.reculs || 0) }, () => ({ type: 'travail' }))
})), cat);
const entreeDe = (o) => Object.assign({ jours: 4, objectif: 'muscle', materiel: 'salle_complete', anciennete: '3_a_5_ans', plus65: null,
  faits: {}, priorites: [], ecartes: [], recents: {}, reglage: null, barre_traction: null }, o || {});
const fabrique = (o, cible) => { const e = entreeDe(o); return C.construireAvecFaits(cat, clone(e), { cible: cible || null, priorites: e.priorites, catalogue: cat, refusPaires: [], structureDe, Generateur: global.THGenerateur, Moteur: Mo }); };
const lignes = (r) => [].concat.apply([], r.routines.map((rt) => rt.exercices));
const mouvementDe = (l) => M.mouvementDe(cat, l.exercise_slug);
const series = (r, f) => lignes(r).filter(f).reduce((a, l) => a + l.series, 0);
const directsTriceps = (r) => series(r, (l) => (cat[l.exercise_slug].muscles_primaires || []).indexOf('triceps') >= 0);
const dessusDeLaTete = (r) => series(r, (l) => mouvementDe(l) === 'extension_triceps_tete');

describe('M01b — le triceps garde ses séries directes', () => {
  test.each([[3], [4], [5], [6]])('confirmé à %i séances : des séries directes (4 au moins dès 4 séances), dont l\'extension au-dessus de la tête', (j) => {
    const r = fabrique({ jours: j }, 60);
    expect(directsTriceps(r)).toBeGreaterThanOrEqual(j >= 4 ? 4 : 3);
    expect(dessusDeLaTete(r)).toBeGreaterThan(0);
  });
  test('confirmé à 2 séances, 60 min : l\'extension au-dessus de la tête est ajoutée (elle n\'existait pas)', () => {
    expect(dessusDeLaTete(fabrique({ jours: 2 }, 60))).toBeGreaterThan(0);
  });
  test('le plancher est une DONNÉE de la plage du groupe, jamais un nom écrit dans la boucle', () => {
    const src = fs.readFileSync(path.join(__dirname, '../../v2/js/construction-par-cibles.js'), 'utf8');
    expect(src).toMatch(/triceps:\s+\{ muscles: \['triceps'\],\s+lo: 6,\s+hi: 14, direct: 4 \}/);
    expect(src).not.toMatch(/g === 'triceps'|\.g === 'triceps'/);
  });
});

describe('M01b — les mollets debout d\'abord', () => {
  test.each([[5], [6]])('confirmé à %i séances, 60 min : aucun mollet assis, des mollets debout', (j) => {
    const r = fabrique({ jours: j }, 60);
    expect(series(r, (l) => mouvementDe(l) === 'mollets_assis')).toBe(0);
    expect(series(r, (l) => mouvementDe(l) === 'mollets_debout')).toBeGreaterThanOrEqual(4);
  });
  test('le débutant garde des mollets debout seulement (4 à 6 séances)', () => {
    [4, 5, 6].forEach((j) => {
      const r = fabrique({ jours: j, anciennete: 'moins_1_an' }, 60);
      expect(series(r, (l) => mouvementDe(l) === 'mollets_assis')).toBe(0);
      expect(series(r, (l) => mouvementDe(l) === 'mollets_debout')).toBeGreaterThan(0);
    });
  });
});

describe('M01b — le débutant à 2 séances (Q1)', () => {
  const abdos = (r) => series(r, (l) => (cat[l.exercise_slug].muscles_primaires || []).indexOf('abdominaux') >= 0);
  test('une extension du triceps au-dessus de la tête, à la place des abdos de la séance A', () => {
    const r = fabrique({ jours: 2, anciennete: 'moins_1_an' }, 60);
    expect(dessusDeLaTete(r)).toBeGreaterThan(0);
    expect(abdos(r)).toBe(0);
    expect(r.routines.map((rt) => rt.exercices.length)).toEqual([6, 6]);
  });
  test('la zone des abdominaux en priorité garde les abdos', () => {
    const cle = S.zoneDuMuscle('abdominaux').cle;
    const r = fabrique({ jours: 2, anciennete: 'moins_1_an', priorites: [cle] }, 60);
    expect(abdos(r)).toBeGreaterThan(0);
  });
  test('3 séances et plus : le gabarit du débutant ne change pas', () => {
    const r = fabrique({ jours: 3, anciennete: 'moins_1_an' }, 60);
    expect(abdos(r)).toBeGreaterThan(0);
  });
});

describe('M01b — `ajouter` appelle `Generateur.choisir` dans l\'ordre de ses paramètres', () => {
  test('aucun argument orphelin entre « pris » et « faits »', () => {
    const src = fs.readFileSync(path.join(__dirname, '../../v2/js/construction-par-cibles.js'), 'utf8');
    expect(src).toContain('semaine, e.faits || {}, e.materiel, racine.THProfil.quiPourLeCoach(e), session, allonge, equipementDe, e.recents');
    expect(src).not.toContain('semaine, [], e.faits');
  });
});
