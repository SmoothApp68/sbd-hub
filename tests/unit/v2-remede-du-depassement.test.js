/** @jest-environment node */
//
// 24/12/2026 (B11-7) — quand une séance dépasse « C'est mon maximum », l'aperçu ne dit un remède que s'il fait VRAIMENT tenir le programme : reconstruit, comme
// `repereBas` et `reglageSansEffet`. Avant, « une séance de plus » et « des exercices enchaînés » se disaient toujours, et ne suffisaient presque jamais.

process.env.TZ = 'Europe/Paris';
const ROWS = require('./fixtures/catalogue-reel-extrait.json');
['modele', 'semaine', 'palier', 'moteur', 'profil', 'routines', 'equilibres', 'generateur', 'construction', 'construction-par-cibles'].forEach((f) => require('../../v2/js/' + f + '.js'));
const { THGenerateur: G, THConstruction: C, THMoteur: Mo, THProfil: P, THRoutines: R, THModele: M } = globalThis;
const cat = M.indexerExercices(ROWS);

// La structure telle qu'elle sera créée (repos écrits, repos raccourcis), comme `structureDuProgramme` de l'app.
const structureDe = (rt) => {
  const st = R.routineDeduite({ nom: rt.nom, exercices: rt.exercices.map((l) => Object.assign({}, l, { chauffes: 2, groupe_superset: l.groupe_superset || null })) },
    { exercices: ROWS, routines: [], existants: [] });
  return Mo.structureDeRoutine(R.renumeroter(st.exercices.map((e) => ({ id: null, exercise_slug: e.exercise_slug, series: e.series.map(R.enSaisie),
    repos_cible_s: e.repos_cible_s, groupe_superset: e.groupe_superset, note: null, zone: e.zone || null }))), cat);
};
const ctx = (e, cible) => ({ cible, declaree: cible, priorites: e.priorites, supersets: e.supersets, refusStables: [], catalogue: cat, refusPaires: [], structureDe, Generateur: G, Moteur: Mo });
const entree = (x) => Object.assign({ materiel: 'salle_complete', anciennete: '3_a_5_ans', plus65: null, faits: {}, priorites: [], menager: [], ecartes: [], reglage: 'standard',
  sexe: 'homme', supersets: null, refus_stables: [] }, x);
const plusLongue = (e, cible) => Math.max(...C.construireLeProgramme(cat, e, ctx(e, cible)).map((rt) => Math.round(Mo.dureeEstimee(structureDe(rt)) / 60)));
const applique = (e, cible, r) => plusLongue(Object.assign({}, e, r.cle === 'seance' ? { jours: r.valeur } : r.cle === 'supersets' ? { supersets: 'oui' } : {}), r.cle === 'minutes' ? r.valeur : cible)
  <= (r.cle === 'minutes' ? r.valeur : cible);

// Le remède : le premier essai qui tient, comme l'aperçu les joue.
const premier = (essais) => { const e = essais.find((x) => x.tient()); return e ? e.remede : null; };
const cas = [];
['force', 'les_deux', 'muscle', 'forme', 'calisthenie'].forEach((objectif) => ['moins_1_an', '3_a_5_ans'].forEach((anciennete) => [2, 3, 4, 6].forEach((jours) => [30, 45, 60].forEach((cible) => {
  const e = entree({ objectif, anciennete, jours });
  if (plusLongue(e, cible) > cible) cas.push({ e, cible, r: premier(C.remedesAEssayer(cat, e, ctx(e, cible))) });
}))));

describe('le remède d\'une limite de temps dépassée', () => {
  test('DISCRIMINANT — chaque remède dit fait tenir le programme reconstruit, pour les cinq buts', () => {
    expect(new Set(cas.map((x) => x.e.objectif)).size).toBe(5);
    const faux = cas.filter((x) => x.r && !applique(x.e, x.cible, x.r)).map((x) => [x.e.objectif, x.e.jours, x.cible, x.r]);
    expect(faux).toEqual([]);
    ['seance', 'minutes'].forEach((cle) => expect(cas.some((x) => x.r && x.r.cle === cle)).toBe(true));
  });
  test('plus de temps ne se dit que si rien ne garde la limite, et c\'est la première durée du Profil où tout tient', () => {
    cas.filter((x) => x.r && x.r.cle === 'minutes').forEach((x) => {
      expect(P.DUREES).toContain(x.r.valeur);
      if (x.e.jours < 6) expect(applique(x.e, x.cible, { cle: 'seance', valeur: x.e.jours + 1 })).toBe(false);
      P.DUREES.filter((n) => n > x.cible && n < x.r.valeur).forEach((n) => expect(applique(x.e, x.cible, { cle: 'minutes', valeur: n })).toBe(false));
    });
  });
  test('les supersets : jamais à un débutant, ni à un but dont la fiche ne pose pas la question, ni à qui a répondu', () => {
    // Une construction où les supersets suffisent toujours : seul le droit de les proposer est jugé.
    const court = (rt) => structureDe(rt).map((l) => Object.assign(l, { tr: 1, ch: 0, deg: 0, rec: 0 }));
    const r = (x) => { const e = entree(Object.assign({ jours: 6 }, x)); return premier(C.remedesAEssayer(cat, e, Object.assign(ctx(e, 45), { structureDe: court }))); };
    expect(r({ objectif: 'muscle' })).toEqual({ cle: 'supersets', valeur: null });
    [{ objectif: 'muscle', anciennete: 'moins_1_an' }, { objectif: 'forme' }, { objectif: 'calisthenie' }, { objectif: 'muscle', supersets: 'non' }, { objectif: 'force', supersets: 'oui' }]
      .forEach((x) => expect(r(x).cle).not.toBe('supersets'));
  });
  test('ses propres séances réassemblées : la première durée du Profil où elles tiennent, ou rien', () => {
    const x = { cible: 45, structureDe: (rt) => rt.exercices, Moteur: { dureeEstimee: (s) => s.sec } };
    const batir = (sec) => (n) => [{ exercices: { sec: Math.max(sec, (n - 5) * 60) } }];
    expect(premier(C.dureesAEssayer(batir(74 * 60), x))).toEqual({ cle: 'minutes', valeur: 75 });
    expect(premier(C.dureesAEssayer((n) => [{ exercices: { sec: n === 75 ? 76 * 60 : 74 * 60 } }], x))).toEqual({ cle: 'minutes', valeur: 90 });
    expect(premier(C.dureesAEssayer(() => [{ exercices: { sec: 400 * 60 } }], x))).toBeNull();
  });
  test('l\'aperçu branche les deux voies : le gabarit reconstruit, les séances de la personne réassemblées', () => {
    const app = require('fs').readFileSync(require('path').join(__dirname, '../../v2/js/app.js'), 'utf8');
    expect(app).toMatch(/h \? Construction\.dureesAEssayer\(function \(n\) \{ return finirLAssemblage\(c, n\)\.routines; \}, ctx\)\s*: Construction\.remedesAEssayer\(/);
  });
});
