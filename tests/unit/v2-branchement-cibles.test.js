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
    const attendu = T.remplir(G.generer(cat, clone(e)), T.ciblesPour({ objectif: 'muscle', priorites: [] }), { catalogue: cat, entree: e, dureeMin: null, structureDe }).routines;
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

describe('5b — le budget de temps lit l\'estimation de l\'aperçu quand l\'app la fournit', () => {
  test('une structure plus longue que l\'estimation de base resserre le programme, et chaque séance tient dans le budget ainsi mesuré', () => {
    const e = entreeDe({ jours: 3 });
    const gonflee = (rt) => structureDe({ exercices: rt.exercices.map((l) => Object.assign({}, l, { series: l.series + 1 })) });
    let appels = 0;
    const cibles = T.ciblesPour({ objectif: 'muscle', priorites: [] });
    const brut = () => G.generer(cat, clone(e));
    const base = T.remplir(brut(), cibles, { catalogue: cat, entree: e, dureeMin: 60 });
    const lu = T.remplir(brut(), cibles, { catalogue: cat, entree: e, dureeMin: 60, structureDe: (rt) => { appels++; return gonflee(rt); } });
    const total = (p) => p.routines.reduce((a, rt) => a + rt.exercices.reduce((b, l) => b + l.series, 0), 0);
    expect(appels).toBeGreaterThan(0);
    expect(total(lu)).toBeLessThan(total(base));
    lu.routines.forEach((rt) => expect(Mo.dureeEstimee(gonflee(rt))).toBeLessThanOrEqual(60 * 60 * 1.1 + 60));
  });
});

describe('5c — la phrase de l\'aperçu pour les écarts', () => {
  test('2 séances : une phrase, trois groupes au plus, l\'alternative « 3 séances » ; aucun mot d\'alerte', () => {
    const e = entreeDe({ jours: 2 });
    const r = C.construireAvecFaits(cat, clone(e), ctxDe(e, null));
    const t = C.phraseDesEcarts(r.faits, r.routines.length);
    expect(t).toMatch(/^Avec 2 séances, \d+ muscles restent sous leur plage \(/);
    expect(t.split(' sur ').length - 1).toBeLessThanOrEqual(3);
    expect(t).toMatch(/Avec 3 séances, l’écart se resserre\./);
    expect(t).not.toMatch(/attention|bravo|erreur/i);
  });
  test('un seul muscle sous sa plage : « sous sa plage », jamais « leur »', () => {
    const f = { ecarts: [{ groupe: 'pectoraux', valeur: 10, min: 11, max: 13, texte: 'x', alternative: '4 séances' }] };
    expect(C.phraseDesEcarts(f, 3)).toBe('Avec 3 séances, un muscle reste sous sa plage (pectoraux 10 sur 11 à 13 séries par semaine). Avec 4 séances, l’écart se resserre.');
  });
  test('le réglage de l’entrée arrive aux cibles (chargé > standard > léger), un réglage inconnu = standard', () => {
    const vol = (reglage) => {
      const e = entreeDe({ jours: 5, reglage });
      return C.construireLeProgramme(cat, clone(e), ctxDe(e, null)).reduce((n, rt) => n + rt.exercices.reduce((m, l) => m + l.series, 0), 0);
    };
    expect(vol('leger')).toBeLessThan(vol('standard'));
    expect(vol('standard')).toBeLessThan(vol('charge'));
    expect(vol('inconnu')).toBe(vol('standard'));
    expect(vol(undefined)).toBe(vol('standard'));
  });
  test('rien à dire : null (autre but, ou aucun écart sous la plage)', () => {
    expect(C.phraseDesEcarts(null, 3)).toBeNull();
    expect(C.phraseDesEcarts({ ecarts: [{ groupe: 'fessiers', valeur: 13, min: 7.5, max: 10.5, texte: null, alternative: null }] }, 5)).toBeNull();
    const e = entreeDe({ objectif: 'force', jours: 3 });
    expect(C.phraseDesEcarts(C.construireAvecFaits(cat, clone(e), ctxDe(e, null)).faits, 3)).toBeNull();
  });
});
