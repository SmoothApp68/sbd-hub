/** @jest-environment node */
// 31/12/2026 — deux défauts d'un programme de calisthénie neuf (specs/deltas/2026-12-31-cibles-de-calisthenie.md) : 22 pompes déclarées, 5 demandées, puis « 21 reps ? La cible : 5 » ;
// et deux fois moins de poussée que de tirage sans barres parallèles. Sur le vrai catalogue.
process.env.TZ = 'Europe/Paris';
['modele', 'profil', 'semaine', 'moteur', 'palier'].forEach((f) => require('../../v2/js/' + f + '.js'));
const G = require('../../v2/js/generateur.js');
const Faits = require('../../v2/js/faits.js').creer();
const M = globalThis.THModele, Mo = globalThis.THMoteur, P = globalThis.THProfil;
const CAT = M.indexerExercices(require('./fixtures/catalogue-fiches-2026-12-11.json'));

const generer = (o) => G.generer(CAT, Object.assign({ jours: 3, objectif: 'calisthenie', materiel: 'poids_du_corps', barre_traction: true, anciennete: '1_a_3_ans',
  faits: {}, priorites: [], ecartes: [], depart_calisthenie: null }, o));
const lignes = (rts) => [].concat.apply([], rts.map((rt) => rt.exercices));
const reps = (rts, slug) => Array.from(new Set(lignes(rts).filter((l) => l.exercise_slug === slug).map((l) => l.reps)));
const series = (rts, motifs) => lignes(rts).filter((l) => motifs.includes(l.motif)).reduce((a, l) => a + l.series, 0);
const TIRAGE = ['cal_tirage', 'cal_rowing'], POUSSEE = ['cal_poussee', 'cal_pompes'];

describe('les reps d’un programme neuf suivent le maximum que la personne a dit', () => {
  test('22 pompes, 7 tractions, 8 dips : 12 (le plafond du but), 5 et 6', () => {
    const r = generer({ depart_calisthenie: { tractions: 7, pompes: 22, dips: 8 } });
    expect([reps(r, 'pompes'), reps(r, 'tractions'), reps(r, 'dips_torse')]).toEqual([[12], [5], [6]]);
  });
  test.each([[1, 1], [3, 1], [4, 2], [5, 2], [6, 4], [8, 6], [11, 8], [14, 10], [17, 12], [60, 12]])('un maximum de %s : %s par série, jamais plus que ce qu’elle tient', (max, att) => {
    expect(Mo.repsDepuisLeMax(max, 'calisthenie')).toBe(att);
    expect(att).toBeLessThanOrEqual(max);
  });
  test('un nombre dit pour les pompes au sol ne vaut pas pour une autre version ; rien de dit : le départ prudent', () => {
    expect(reps(generer({ depart_calisthenie: { pompes: 5 } }), 'pompes_inclinees')).toEqual([5]);
    expect(reps(generer({ depart_calisthenie: { pompes: 40 } }), 'pompes_declinees')).toEqual([5]);
    expect(reps(generer({}), 'pompes')).toEqual([5]);
    expect(reps(generer({ depart_calisthenie: { pompes: 22 } }), 'rowing_inverse')).toEqual([5]);
  });
  test('ses séances passent devant : un mouvement déjà tenu ne lit plus le questionnaire', () => {
    expect(reps(generer({ faits: { pompes: 6 }, depart_calisthenie: { pompes: 10 } }), 'pompes')).toEqual([8]);
  });
});

describe('la première fois au poids du corps, « 21 reps ? » ne se demande pas', () => {
  const question = (n, c) => Faits.vraisemblanceDeLaSerie({ charge: null, reps: n, type: 'travail' }, c);
  const depart = Mo.plafondDuDepartAuCorps({ etat: 'depart_routine', fondement: { departRoutine: { charge: 0, reps: 5 } } });
  test('30, à la première fois seulement', () => {
    expect(depart).toBe(30);
    expect(Mo.plafondDuDepartAuCorps({ etat: 'depart_routine', fondement: { departRoutine: { charge: 40 } } })).toBeNull();
    expect(Mo.plafondDuDepartAuCorps({ etat: 'corps_reps', fondement: { auCorps: {} } })).toBeNull();
    expect(Mo.plafondDuDepartAuCorps(null)).toBeNull();
  });
  test('29 passe ; 100, une faute de frappe, se demande toujours et propose 10', () => {
    expect(question(29, { cible: 5, plafondDuDepart: depart })).toBeNull();
    const q = question(100, { cible: 5, plafondDuDepart: depart });
    expect(q.genre).toBe('reps_haut');
    expect(q.boutons.map((b) => b.valeur)).toContain(10);
  });
  test('en Muscle, 10 demandées : 55 se demande toujours, la première fois aussi', () => {
    expect(question(30, { cible: 10, plafondDuDepart: depart })).toBeNull();
    expect(question(55, { cible: 10, plafondDuDepart: depart }).genre).toBe('reps_haut');
  });
  test('ensuite, sa cible est la sienne : la question revient à 2,5 fois', () => {
    expect(question(21, { cible: 5, plafondDuDepart: null }).genre).toBe('reps_haut');
  });
});

describe('sans barres parallèles, autant de poussée que de tirage', () => {
  test('quel que soit le nombre de pompes, l’ancienneté, l’âge, le matériel : 3 à 6 séances', () => {
    const ecarts = [];
    P.MATERIELS.forEach((m) => P.ANCIENNETES.forEach((a) => [{}, { plus65: true }, { menager_prudent: true }].forEach((q) => [true, false].forEach((barre) =>
      [null, 0, 5, 10, 20, 35].forEach((pompes) => [3, 4, 5, 6].forEach((jours) => {
        const e = Object.assign({ materiel: m.cle, anciennete: a.cle, barre_traction: barre, jours, depart_calisthenie: { tractions: 7, pompes } }, q), r = generer(e);
        if (series(r, POUSSEE) < 18 || series(r, POUSSEE) < series(r, TIRAGE) - 1) ecarts.push([e.materiel, e.anciennete, barre, pompes, jours, series(r, TIRAGE), series(r, POUSSEE)]);
      }))))));
    expect(ecarts).toEqual([]);
  });
  test('5 pompes : le développé à l’élastique, jamais les pompes piquées ; 20 : les piquées, comme avant', () => {
    const slugs = (n) => lignes(generer({ depart_calisthenie: { pompes: n } })).map((l) => l.exercise_slug);
    expect(slugs(5)).toContain('developpe_epaules_elastique');
    expect(slugs(5)).not.toContain('pompes_pike');
    expect(slugs(20)).toContain('pompes_pike');
    expect(slugs(20)).not.toContain('developpe_epaules_elastique');
  });
  test('l’élastique refusé n’est jamais remis', () => {
    const r = generer({ depart_calisthenie: { pompes: 5 }, ecartes: ['developpe_epaules_elastique'] });
    expect(lignes(r).map((l) => l.exercise_slug)).not.toContain('developpe_epaules_elastique');
  });
});
