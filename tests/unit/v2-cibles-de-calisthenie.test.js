/** @jest-environment node */
// 31/12/2026 — deux défauts d'un programme de calisthénie neuf (specs/deltas/2026-12-31-cibles-de-calisthenie.md) : 22 pompes déclarées, 5 demandées, puis « 21 reps ? La cible : 5 » ;
// et deux fois moins de poussée que de tirage sans barres parallèles. Sur le vrai catalogue.
process.env.TZ = 'Europe/Paris';
['modele', 'profil', 'semaine', 'moteur', 'palier'].forEach((f) => require('../../v2/js/' + f + '.js'));
const G = require('../../v2/js/generateur.js');
const Faits = require('../../v2/js/faits.js').creer();
const M = globalThis.THModele, Mo = globalThis.THMoteur, P = globalThis.THProfil;
const CAT = M.indexerExercices(require('./fixtures/catalogue-fiches-2026-12-11.json'));
// Les parts du corps de la base (`exercises.coef_pdc`, relues le 01/01/2027) : la photo du catalogue ne les a pas.
Object.entries({ pompes_genoux: '0.49', pompes_inclinees: '0.55', pompes_negatives: '0.64', pompes: '0.64', pompes_declinees: '0.70', pompes_lestees: '0.64', pompes_diamant: '0.64', pompes_archer: '0.64',
  tractions: '1.0', tractions_leste: '1.0', dips_torse: '1.0', dips_torse_lestes: '1', rowing_inverse: '0.0' }).forEach(([s, v]) => { CAT[s] = Object.assign({}, CAT[s], { coef_pdc: v }); });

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
  test('rien de dit pour ce geste : le départ prudent', () => {
    expect(reps(generer({}), 'pompes')).toEqual([5]);
    expect(reps(generer({ depart_calisthenie: { pompes: 22 } }), 'rowing_inverse')).toEqual([5]);
  });
  // 01/01/2027 (specs/deltas/2027-01-01-depart-de-la-version-voisine.md)
  test.each([[30, 12], [40, 12], [100, 12]])('%s pompes au sol, pieds surélevés au programme : %s, plus jamais 5', (pompes, att) => {
    expect(reps(generer({ depart_calisthenie: { pompes } }), 'pompes_declinees')).toEqual([att]);
  });
  test.each([[0, 5], [1, 5], [5, 7], [7, 9]])('%s pompes au sol, mains surélevées : %s, jamais moins que sans réponse', (pompes, att) => {
    expect(reps(generer({ depart_calisthenie: { pompes } }), 'pompes_inclinees')).toEqual([att]);
  });
  test('faire plus de pompes ne donne jamais moins de reps quand la version passe du sol aux pieds surélevés', () => {
    const r = [22, 29, 30, 31, 60].map((pompes) => reps(generer({ depart_calisthenie: { pompes } }), pompes < 30 ? 'pompes' : 'pompes_declinees')[0]);
    expect(r).toEqual([12, 12, 12, 12, 12]);
  });
  test.each([[0, 5], [3, 5], [7, 5], [10, 7], [25, 12]])('%s tractions : le rowing inversé, plus facile, part de %s', (tractions, att) => {
    expect(reps(generer({ depart_calisthenie: { tractions } }), 'rowing_inverse')).toEqual([att]);
  });
  test('des pompes essayées sans les tenir contredisent « 40 » ; et trop peu de pompes pour les pieds surélevés : 1, pas 5', () => {
    expect(reps(generer({ faits: { pompes: 5 }, marches_tenues: {}, depart_calisthenie: { pompes: 40 } }), 'pompes_declinees')).toEqual([5]);
    const rowing = (faits, tenues) => reps(generer({ faits, marches_tenues: tenues, depart_calisthenie: { tractions: 25 } }), 'rowing_inverse');
    expect([rowing({ rowing_inverse: 5 }, {}), rowing({ tractions: 5 }, {}), rowing({ tractions: 5 }, { tractions: 5 })]).toEqual([[5], [5], [12]]);
    expect(reps(generer({ faits: { pompes_archer: 5 }, marches_tenues: {}, depart_calisthenie: { pompes: 40 } }), 'pompes_declinees')).toEqual([12]);
    expect(Mo.maxALaPart(2, 0.64, 0.70)).toBe(1);
  });
  test('même part du corps (archer, lest), part inconnue : rien ne se déduit ; le lest se cherche en séance', () => {
    expect(Mo.maxALaPart(40, 0.64, 0.64)).toBeNull();
    expect(Mo.maxALaPart(40, 0.64, null)).toBeNull();
    expect(Mo.maxALaPart(40, 0.64, 0.70)).toBe(34);
    const r = generer({ depart_calisthenie: { tractions: 25, dips: 40 } });
    expect([reps(r, 'tractions_leste'), reps(r, 'dips_torse_lestes')]).toEqual([[5], [5]]);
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
  const slugs = (o) => lignes(generer(Object.assign({ depart_calisthenie: { pompes: 5 } }, o))).map((l) => l.exercise_slug);
  const ELASTIQUE = 'developpe_epaules_elastique';
  test('5 pompes, aucun élastique noté : les dips sur banc, qui ne demandent rien ; jamais les pompes piquées, jamais deux pompes le même jour (I311)', () => {
    const r = generer({ depart_calisthenie: { pompes: 5 } });
    expect(slugs({})).toContain('dips_banc');
    expect(slugs({})).not.toContain(ELASTIQUE);
    expect(slugs({})).not.toContain('pompes_pike');
    r.forEach((rt) => expect(rt.exercices.filter((l) => /^pompes/.test(l.exercise_slug)).length).toBeLessThan(2));
  });
  test('65 ans et plus : jamais les dips sur banc d’office (`pasDOffice`) ; ceux qu’elle fait déjà restent, même l’élastique refusé', () => {
    expect(slugs({ plus65: true })).toContain(ELASTIQUE);
    expect(slugs({ plus65: true })).not.toContain('dips_banc');
    expect(slugs({ plus65: true, ecartes: [ELASTIQUE] })).not.toContain('dips_banc');
    const r = generer({ plus65: true, ecartes: [ELASTIQUE], faits: { dips_banc: 9 }, depart_calisthenie: { pompes: 5 } });
    expect(lignes(r).map((l) => l.exercise_slug)).toContain('dips_banc');
    expect(series(r, POUSSEE)).toBe(18);
  });
  test.each([[{}], [{ plus65: true }]])('ses dips sur banc passent devant l’élastique, sans repartir de 5 (%j)', (q) => {
    const r = generer(Object.assign({ elastiques: true, faits: { dips_banc: 9 }, depart_calisthenie: { pompes: 5 } }, q));
    expect(reps(r, 'dips_banc')).toEqual([8]);
    expect(lignes(r).map((l) => l.exercise_slug)).not.toContain(ELASTIQUE);
  });
  test('des haltères : le développé au-dessus de la tête reste, dips sur banc ou élastique déjà faits ou non (semaine entière)', () => {
    ['maison_minimal', 'maison_equipee'].forEach((materiel) => [null, true].forEach((plus65) => [{}, { dips_banc: 1 }, { [ELASTIQUE]: 1 }, { dips_banc: 9, [ELASTIQUE]: 9 }].forEach((faits) => {
      const r = generer({ materiel, plus65, faits, elastiques: true, depart_calisthenie: { pompes: 5 } }), s = lignes(r).map((l) => l.exercise_slug);
      expect(s).not.toContain('dips_banc');
      // 65 ans et plus : l’élastique qu’elle fait déjà reste, comme avant (`choisir`) ; lui aussi se pousse au-dessus de la tête.
      expect(s).toContain(plus65 && faits[ELASTIQUE] ? ELASTIQUE : 'developpe_militaire_haltere');
      expect(series(r, POUSSEE)).toBe(18);
    })));
  });
  test('5 pompes, un élastique noté ou déjà servi : le développé à l’élastique', () => {
    expect(slugs({ elastiques: true })).toContain(ELASTIQUE);
    expect(slugs({ faits: { rowing_elastique: 3 } })).toContain(ELASTIQUE);
    expect(slugs({ faits: { rowing_elastique: 0 } })).not.toContain(ELASTIQUE);
  });
  test('refusé, l’un laisse la place à l’autre : jamais remis, jamais une place vide', () => {
    expect(slugs({ elastiques: true, ecartes: [ELASTIQUE] })).toContain('dips_banc');
    expect(slugs({ ecartes: ['dips_banc'] })).toContain(ELASTIQUE);
    expect(slugs({ ecartes: ['dips_banc', ELASTIQUE] })).not.toEqual(expect.arrayContaining(['pompes_pike']));
  });
  test('20 pompes : les pompes piquées, comme avant', () => {
    expect(slugs({ depart_calisthenie: { pompes: 20 } })).toContain('pompes_pike');
    expect(slugs({ depart_calisthenie: { pompes: 20 } })).not.toContain(ELASTIQUE);
  });
  test('« Ma salle » : un élastique noté, et rien d’autre, compte', () => {
    expect(P.aDesElastiques({ ma_salle: { elastiques: [{ nom: 'Rouge' }] } })).toBe(true);
    expect(P.aDesElastiques({ ma_salle: { barre_traction: true } })).toBe(false);
    expect(P.aDesElastiques({ materiel: 'poids_du_corps' })).toBe(false);
    expect(P.aDesElastiques(null)).toBe(false);
  });
  test('un maximum de 3 tractions : des séries de 1, et des tractions aidées derrière dans chaque séance', () => {
    generer({ depart_calisthenie: { tractions: 3, pompes: 5 } }).forEach((rt) => {
      const s = rt.exercices.map((l) => l.exercise_slug);
      expect(rt.exercices.find((l) => l.exercise_slug === 'tractions').reps).toBe(1);
      expect(s.indexOf('tractions_elastique')).toBeGreaterThan(s.indexOf('tractions'));
    });
  });
});
