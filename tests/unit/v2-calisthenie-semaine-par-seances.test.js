/** @jest-environment node */
//
// 24/12/2026 — LA SEMAINE DE CALISTHÉNIE SELON LE NOMBRE DE SÉANCES (v2-atelier/specs/deltas/2026-12-24-calisthenie-semaine-par-seances.md) :
// une séance de plus répartit le travail, elle n'en retire pas ; la figure garde sa place ; une priorité agit toujours. Lu sur la SORTIE de la chaîne, vrai catalogue.
const fs = require('fs');
const path = require('path');
const ROWS = JSON.parse(fs.readFileSync(path.join(__dirname, 'fixtures/catalogue-reel-extrait.json'), 'utf8'));

let M, Mo, S, C, G, T, cat;
beforeAll(() => {
  ['modele', 'semaine', 'palier', 'moteur', 'profil', 'routines', 'equilibres', 'generateur', 'construction', 'construction-par-cibles']
    .forEach((f) => require('../../v2/js/' + f + '.js'));
  M = global.THModele; Mo = global.THMoteur; S = global.THSemaine; C = global.THConstruction; G = global.THGenerateur; T = global.THCibles;
  // L'extrait n'a aucun mollet au poids du corps : la ligne du vrai catalogue.
  cat = M.indexerExercices(ROWS.concat({ slug: 'extension_mollets_debout_poids_du_corps', nom: 'Extension mollets debout au poids du corps', equipement: 'aucun', mesure: 'reps',
    charge: 'aucune', nature: 'force', muscles_primaires: ['mollets'], muscles_secondaires: [], muscles_stabilisateurs: [] }));
});

const DEPART = { tractions: 8, pompes: 20, dips: 8, pistol: false };
const entree = (o) => Object.assign({ jours: 4, objectif: 'calisthenie', materiel: 'salle_complete', barre_traction: true, anciennete: '1_a_3_ans', plus65: null,
  faits: {}, priorites: [], ecartes: [], depart_calisthenie: DEPART }, o || {});
const structureDe = (rt) => Mo.structureDeRoutine(rt.exercices.map((l) => ({
  exercise_slug: l.exercise_slug, groupe_superset: l.groupe_superset === undefined ? null : l.groupe_superset, repos_cible_s: null,
  series: Array.from({ length: l.series }, () => ({ type: 'travail' }))
})), cat);
const construire = (o, min) => {
  const e = entree(o);
  return C.construireAvecFaits(cat, JSON.parse(JSON.stringify(e)), { cible: null, declaree: min || 60, priorites: e.priorites, catalogue: cat, refusPaires: [], structureDe });
};
const lignes = (rts) => [].concat.apply([], rts.map((rt) => rt.exercices));
const series = (rts, motifs) => lignes(rts).filter((l) => motifs.includes(l.motif)).reduce((a, l) => a + l.series, 0);
const TIRAGE = ['cal_tirage', 'cal_rowing'], POUSSEE = ['cal_poussee', 'cal_pompes'], JAMBES = ['cal_jambes', 'cal_charniere'];
const minutes = (rt) => Mo.dureeEstimee(structureDe(rt)) / 60;

describe('une séance de plus répartit le travail, elle n’en retire pas', () => {
  [['débutant', { anciennete: 'moins_1_an' }], ['plus d’un an', {}], ['65 ans et plus', { plus65: true }], ['« Me ménager »', { menager_prudent: true }],
    ['sans barre, à la maison', { materiel: 'poids_du_corps', barre_traction: false }]].forEach(([nom, o]) => {
    test(nom + ' : de 3 à 6 séances, tirage et poussée restent à 18 séries environ, les jambes à 18 ou plus', () => {
      [3, 4, 5, 6].forEach((jours) => {
        const r = G.generer(cat, entree(Object.assign({ jours }, o)));
        [TIRAGE, POUSSEE].forEach((m) => { expect(series(r, m)).toBeGreaterThanOrEqual(18); expect(series(r, m)).toBeLessThanOrEqual(19); });
        expect(series(r, JAMBES)).toBeGreaterThanOrEqual(18);
      });
    });
  });
  test('plus aucune séance de dix minutes à 5 séances (10 à 19 min avant)', () => {
    construire({ jours: 5 }).routines.forEach((rt) => expect(minutes(rt)).toBeGreaterThan(25));
  });
  test('1 séance se construit comme 2, 7 comme 6', () => {
    expect(G.generer(cat, entree({ jours: 1 }))).toEqual(G.generer(cat, entree({ jours: 2 })));
    expect(G.generer(cat, entree({ jours: 7 }))).toEqual(G.generer(cat, entree({ jours: 6 })));
  });
});

describe('la forme de la semaine', () => {
  const noms = (o) => G.generer(cat, entree(o)).map((rt) => rt.nom);
  test('4 séances : haut et bas avec plus d’un an de pratique, corps entier sinon', () => {
    expect(noms({})).toEqual(['Haut A', 'Bas A', 'Haut B', 'Bas B']);
    [{ anciennete: 'moins_1_an' }, { plus65: true }, { menager_prudent: true }].forEach((o) => noms(o).forEach((n) => expect(n).toMatch(/^Corps entier/)));
  });
  test('la figure ouvre les séances 1 et 3, jamais de suite ; le tronc seulement les autres jours', () => {
    [2, 3, 4, 5, 6].forEach((jours) => ['moins_1_an', '1_a_3_ans'].forEach((anciennete) => {
      const e = entree({ jours, anciennete }), r = G.generer(cat, e);
      r.forEach((rt, k) => {
        expect(rt.exercices.findIndex((l) => l.motif === 'cal_figure')).toBe(k === 0 || k === 2 ? 0 : -1);
        expect(rt.exercices.some((l) => l.motif === 'cal_tronc') && rt.exercices.some((l) => l.motif === 'cal_figure')).toBe(false);
      });
      expect(G.verifierCalisthenie(Object.assign({ catalogue: cat }, e), r)).toEqual([]);
    }));
  });
  test('aucun tirage faisable : jamais un jour « haut » de poussée seule, quatre séances au plus, et l’app le dit', () => {
    const e = entree({ jours: 6, materiel: 'poids_du_corps', barre_traction: false, ecartes: ['tirage_vertical_elastique', 'rowing_elastique', 'rowing_inverse'] });
    const r = G.generer(cat, e);
    if (series(r, TIRAGE) === 0) {
      expect(r).toHaveLength(4);
      r.forEach((rt) => expect(rt.nom).toMatch(/^Corps entier/));
      expect(G.phraseDeLaSemaineDeCalisthenie(e, 4)).toBe('Ta semaine compte 4 séances : sans aucun exercice de tirage, une de plus n’ajouterait que de la poussée.');
    } else throw new Error('la fixture ne déclenche pas le cas');
  });
  test('la place de volume reprend les pompes quand la poussée est déjà une pompe pike, jamais la marche suivante', () => {
    const r = G.generer(cat, entree({ jours: 5, materiel: 'poids_du_corps', barre_traction: false, depart_calisthenie: { tractions: 0, pompes: 20, dips: 0 } }));
    expect(lignes(r).map((l) => l.exercise_slug)).not.toContain('pompes_pike_surelevees');
  });
});

describe('une priorité agit toujours', () => {
  test('débutant : mollets, tronc et poitrine reçoivent des séries (« je n’ai pas trouvé d’exercice » avant)', () => {
    [2, 3, 4].forEach((jours) => ['mollets', 'tronc', 'poitrine'].forEach((z) => {
      const p = construire({ jours, anciennete: 'moins_1_an', priorites: [z] });
      expect([jours, z, p.faits.priorites.servies[z] > 0]).toEqual([jours, z, true]);
    }));
  });
  test('dos déjà à son plafond : aucune série de plus, le tirage passe en tête de chaque séance, et la phrase dit le compte', () => {
    const p = construire({ jours: 3, priorites: ['dos'] }), dos = S.ZONES.find((z) => z.cle === 'dos');
    const base = construire({ jours: 3 }).routines.flatMap((rt) => rt.exercices), compte = base.filter((l) => cat[l.exercise_slug].muscles_primaires.some((m) => dos.muscles.includes(m))).reduce((a, l) => a + l.series, 0);
    const reps = base.filter((l) => TIRAGE.includes(l.motif)).reduce((a, l) => a + l.series, 0);
    expect(reps).toBe(18);   // le tirage en reps ne dépend pas du nombre de tenues de la figure, qui s'ajoute
    expect(compte).toBeGreaterThan(reps);
    expect(p.faits.priorites.manques).toEqual([{ zone: 'dos', cause: 'plein', enTete: true, series: compte }]);
    p.routines.forEach((rt) => {
      const premier = rt.exercices.filter((l) => l.motif !== 'cal_figure')[0];
      expect(cat[premier.exercise_slug].muscles_primaires.some((m) => dos.muscles.includes(m))).toBe(true);
    });
    expect(C.phraseDesPriorites(p.faits)).toBe('Priorité dos : ta semaine compte déjà ' + compte + ' séries, je n’en ajoute pas. Je les place en début de séance.');
  });
});

test('Force, Les deux, Forme, Muscle : une priorité au plafond ne change jamais l’ordre des exercices', () => {
  let pleins = 0;
  ['force', 'les_deux', 'forme', 'muscle'].forEach((objectif) => ['moins_1_an', '1_a_3_ans'].forEach((anciennete) => [2, 3, 4, 5, 6].forEach((jours) => S.ZONES.forEach((z) => {
    const base = construire({ objectif, anciennete, jours, depart_calisthenie: null }).routines;
    const p = construire({ objectif, anciennete, jours, depart_calisthenie: null, priorites: [z.cle] }), m = p.faits && p.faits.priorites && p.faits.priorites.manques[0];
    if (!m || m.cause !== 'plein') return;
    pleins++;
    expect(p.routines.map((rt) => rt.exercices.map((l) => l.exercise_slug))).toEqual(base.map((rt) => rt.exercices.map((l) => l.exercise_slug)));
  }))));
  expect(pleins).toBeGreaterThan(0);
});

test('une séance pleine ne se dit plus « pas trouvé d’exercice » : la cause suit l’existence d’un exercice', () => {
  expect(T.unExerciceExiste(['mollets'], cat, entree({ materiel: 'poids_du_corps' }))).toBe(true);
  expect(T.unExerciceExiste(['mollets'], cat, entree({ materiel: 'poids_du_corps', ecartes: G.MOTIFS.mollets }))).toBe(false);
});

// NPG-5 (relecture du 24/12) : le raccourci numérote ses supersets sur la structure ; la routine, elle, peut porter les numéros 2 et 3 après une fusion.
test('un superset ajouté par le raccourci ne rejoint jamais un superset déjà là : deux exercices par groupe, jamais quatre', () => {
  const l = (slug, g) => ({ exercise_slug: slug, role: 'S', series: 3, reps: 8, groupe_superset: g });
  const rt = { nom: 'Corps entier A', exercices: [l('rowing_elastique', 2), l('pompes', 2), l('squat_poids_du_corps', 3), l('pont_fessier', 3),
    l('extension_mollets_debout_poids_du_corps', null), l('elevation_laterale_haltere', null)] };
  rt.exercices.forEach((x) => expect([x.exercise_slug, !!cat[x.exercise_slug]]).toEqual([x.exercise_slug, true]));
  // Comme dans l'app : la structure renumérote les groupes dans l'ordre (2 et 3 deviennent 1 et 2).
  const renumerotee = (x) => structureDe({ exercices: global.THRoutines.renumeroter(x.exercices) });
  const r = C.enchainerPuisRaccourcir([rt], { cible: 25, priorites: ['mollets', 'epaules'], catalogue: cat, refusPaires: [], structureDe: renumerotee })[0];
  const g = r.exercices.map((x) => x.groupe_superset);
  expect(g[4]).not.toBeNull();   // le raccourci a bien enchaîné les deux derniers
  expect(g[4]).toBe(g[5]);
  expect(g.slice(0, 4)).not.toContain(g[4]);
});
