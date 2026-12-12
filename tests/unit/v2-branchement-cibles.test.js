/** @jest-environment node */
//
// PR « branchement » (12/12/2026) — `THConstruction.construireLeProgramme` règle les séries par cibles de volume (`THCibles.remplir`)
// pour le but MUSCLE seulement ; tout autre but passe par la chaîne d'avant, octet pour octet. `construireAvecFaits` rend en plus les
// faits (`reduites`, `ecarts`, `journal`) pour Muscle, `null` ailleurs.
const fs = require('fs');
const path = require('path');
const ROWS = JSON.parse(fs.readFileSync(path.join(__dirname, 'fixtures/catalogue-reel-extrait.json'), 'utf8'));

let T, G, C, Mo, cat;
beforeAll(() => {
  ['modele', 'semaine', 'palier', 'moteur', 'profil', 'routines', 'equilibres', 'generateur', 'construction', 'construction-par-cibles']
    .forEach((f) => require('../../v2/js/' + f + '.js'));
  T = global.THCibles; G = global.THGenerateur; C = global.THConstruction; Mo = global.THMoteur;
  cat = global.THModele.indexerExercices(ROWS);
});
const structureDe = (rt) => Mo.structureDeRoutine(rt.exercices.map((l) => ({
  exercise_slug: l.exercise_slug, groupe_superset: null, repos_cible_s: null,
  series: Array.from({ length: l.series + (l.reculs || 0) }, () => ({ type: 'travail' }))
})), cat);
const entreeDe = (o) => Object.assign({ jours: 4, objectif: 'muscle', materiel: 'salle_complete', anciennete: '3_5_ans', plus65: null,
  faits: {}, priorites: [], menager: [], ecartes: [] }, o || {});
const ctxDe = (e, cible) => ({ cible: cible === undefined ? null : cible, priorites: e.priorites || [], catalogue: cat, refusPaires: [], structureDe, Generateur: G, Moteur: Mo });
const clone = (o) => JSON.parse(JSON.stringify(o));

describe('branchement — Muscle passe par les cibles', () => {
  test.each([2, 3, 4, 5, 6])('Muscle %i séances : la chaîne = generer → remplir → fondre → raccourcir → fondre', (jours) => {
    const e = entreeDe({ jours });
    const ctx = ctxDe(e, null);
    const attendu = T.remplir(G.generer(cat, clone(e)), T.ciblesPour({ objectif: 'muscle', priorites: [] }), { catalogue: cat, entree: e, dureeMin: null }).routines;
    expect(JSON.stringify(C.construireLeProgramme(cat, clone(e), ctx)))
      .toBe(JSON.stringify(C.raccourcirEtFondre(C.raccourcirEtFondre(attendu, ctx), ctx)));
  });
  test('construireAvecFaits rend les faits pour Muscle', () => {
    const e = entreeDe({ jours: 2 });
    const r = C.construireAvecFaits(cat, clone(e), ctxDe(e, null));
    expect(r.faits).not.toBeNull();
    expect(Array.isArray(r.faits.reduites)).toBe(true);
    expect(Array.isArray(r.faits.ecarts)).toBe(true);
    expect(r.routines.length).toBe(2);
  });
  test('une durée déclarée est la contrainte de temps de remplir', () => {
    const e = entreeDe({ jours: 3 });
    const long = C.construireAvecFaits(cat, clone(e), ctxDe(e, null));
    const court = C.construireAvecFaits(cat, clone(e), ctxDe(e, 30));
    const total = (p) => p.routines.reduce((a, rt) => a + rt.exercices.reduce((b, l) => b + l.series, 0), 0);
    expect(total(court)).toBeLessThanOrEqual(total(long));
  });
});

describe('branchement — les autres buts ne changent pas', () => {
  test.each(['force', 'les_deux', 'forme', 'calisthenie'])('%s : octet pour octet la chaîne d\'avant, aucun fait', (objectif) => {
    [3, 4, 5].forEach((jours) => {
      const e = entreeDe({ objectif, jours });
      const ctx = ctxDe(e, null);
      const vieux = C.raccourcirEtFondre(C.raccourcirEtFondre(G.generer(cat, clone(e)), ctx), ctx);
      const r = C.construireAvecFaits(cat, clone(e), ctx);
      expect(JSON.stringify(r.routines)).toBe(JSON.stringify(vieux));
      expect(r.faits).toBeNull();
    });
  });
});

describe('5a — un écart sous la plage est un fait dit, avec son alternative', () => {
  test('2 séances : chaque groupe sous sa plage porte un texte et propose 3 séances', () => {
    const e = entreeDe({ jours: 2 });
    const { faits } = C.construireAvecFaits(cat, clone(e), ctxDe(e, null));
    const sous = faits.ecarts.filter((x) => x.valeur < x.min - 0.5);
    expect(sous.length).toBeGreaterThan(0);
    sous.forEach((x) => {
      expect(x.texte).toMatch(/séries \(visé/);
      expect(x.texte).not.toMatch(/bravo|attention/i);
      expect(x.alternative).toBe('3 séances');
    });
  });
  test('un écart au-dessus de la plage reste un fait sans phrase', () => {
    const e = entreeDe({ jours: 5 });
    const { faits } = C.construireAvecFaits(cat, clone(e), ctxDe(e, null));
    faits.ecarts.filter((x) => x.valeur > x.max).forEach((x) => { expect(x.texte).toBeNull(); expect(x.alternative).toBeNull(); });
  });
});
