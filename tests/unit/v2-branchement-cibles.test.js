/** @jest-environment node */
//
// PR « branchement » (12/12/2026) — `THConstruction.construireLeProgramme` règle les séries par cibles de volume (`THCibles.remplir`)
// pour le but MUSCLE seulement ; tout autre but passe par la chaîne d'avant, octet pour octet. `construireAvecFaits` rend en plus les
// faits (`ecarts`, `journal`, `repere`) pour Muscle, `null` ailleurs.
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
  faits: {}, priorites: [], ecartes: [] }, o || {});
const ctxDe = (e, cible) => ({ cible: cible === undefined ? null : cible, priorites: e.priorites || [], catalogue: cat, refusPaires: [], structureDe, Generateur: G, Moteur: Mo });
const clone = (o) => JSON.parse(JSON.stringify(o));

describe('branchement — Muscle passe par les cibles', () => {
  test.each([2, 3, 4, 5, 6])('Muscle %i séances : la chaîne = generer → remplir → fondre → raccourcir → fondre → équilibrer', (jours) => {
    const e = entreeDe({ jours });
    const ctx = ctxDe(e, null);
    const attendu = T.remplir(G.generer(cat, clone(e)), T.ciblesPour({ objectif: 'muscle', priorites: [] }), { catalogue: cat, entree: e, dureeMin: null, structureDe }).routines;
    expect(JSON.stringify(C.construireLeProgramme(cat, clone(e), ctx)))
      .toBe(JSON.stringify(T.ordonnerLesSeances(T.equilibrerLaSemaine(C.enchainerPuisRaccourcir(C.enchainerPuisRaccourcir(attendu, ctx), ctx),
        { catalogue: cat, entree: e, cibles: T.ciblesPour({ objectif: 'muscle', priorites: [] }), budgetS: null, exemptes: [] }), { catalogue: cat, entree: e })));
  });
  test('construireAvecFaits rend les faits pour Muscle', () => {
    const e = entreeDe({ jours: 2 });
    const r = C.construireAvecFaits(cat, clone(e), ctxDe(e, null));
    expect(r.faits).not.toBeNull();
    expect(Array.isArray(r.faits.repere.sous)).toBe(true);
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
  test.each(['force', 'les_deux', 'forme', 'calisthenie'])('%s : octet pour octet la chaîne d\'avant (Les deux dit seulement ses muscles sous le repère)', (objectif) => {
    [3, 4, 5].forEach((jours) => {
      const e = entreeDe({ objectif, jours });
      const ctx = ctxDe(e, null);
      const vieux = C.enchainerPuisRaccourcir(C.enchainerPuisRaccourcir(G.generer(cat, clone(e)), ctx), ctx);
      const r = C.construireAvecFaits(cat, clone(e), ctx);
      // 24/12/2026 : à 4 séances de calisthénie, la figure du dos s'ajoute aux tractions et au rowing ; le repère par séance (I301) rend des séries de tirage, autant que la figure en prend.
      const attendu = clone(vieux);
      if (objectif === 'calisthenie' && jours === 4) attendu.forEach((rt) => {
        const trop = () => ['haut_du_dos', 'grand_dorsal'].some((m) => rt.exercices.filter((l) => cat[l.exercise_slug].muscles_primaires.includes(m)).reduce((a, l) => a + l.series, 0) > G.PAR_SEANCE);
        const tirage = rt.exercices.filter((l) => ['cal_tirage', 'cal_rowing'].includes(l.motif));
        while (trop()) tirage.reduce((a, l) => (l.series > a.series ? l : a)).series--;   // la plus fournie d'abord
      });
      expect(JSON.stringify(r.routines)).toBe(JSON.stringify(T.ordonnerLesSeances(attendu, { catalogue: cat, entree: e })));   // 24/12/2026 : l'ordre se pose à la fin, partout
      // 24/12/2026 : la Force dit aussi les muscles sans exercice direct (`sans`).
      if (objectif === 'les_deux' || objectif === 'force') expect(Object.keys(r.faits)).toEqual([objectif === 'force' ? 'sans' : 'repere']); else expect(r.faits).toBeNull();
    });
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
  test('rien à dire : null (autre but, ou aucun muscle sous le repère)', () => {
    expect(C.phraseDesEcarts(null, 3)).toBeNull();
    expect(C.phraseDesEcarts({ ecarts: [{ groupe: 'pectoraux', valeur: 10, min: 11, max: 13 }], repere: { minutes: 60, sous: [], sansExercice: [], remede: null } }, 5)).toBeNull();
    const e = entreeDe({ objectif: 'force', jours: 3 });
    expect(C.phraseDesEcarts(C.construireAvecFaits(cat, clone(e), ctxDe(e, null)).faits, 3)).toBeNull();
  });
});
