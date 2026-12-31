/** @jest-environment node */
// 31/12/2026 — « je fais 3 tractions d’affilée », et le programme en demandait 9 par série, à tous les buts sauf la calisthénie (specs/deltas/2026-12-31-tractions-dites-tous-buts.md).
process.env.TZ = 'Europe/Paris';
['modele', 'profil', 'semaine', 'moteur', 'palier', 'equilibres', 'routines'].forEach((f) => require('../../v2/js/' + f + '.js'));
const G = require('../../v2/js/generateur.js');
require('../../v2/js/construction-par-cibles.js');
const C = require('../../v2/js/construction.js');
const M = globalThis.THModele, Mo = globalThis.THMoteur;
const CAT = M.indexerExercices(require('./fixtures/catalogue-fiches-2026-12-11.json'));
const AIDES = M.RELAIS.traction_negative;

const entree = (o) => Object.assign({ jours: 3, objectif: 'muscle', materiel: 'salle_complete', barre_traction: true, anciennete: '1_a_3_ans', plus65: null,
  faits: {}, priorites: [], ecartes: [], depart_calisthenie: null }, o);
const structureDe = (rt) => Mo.structureDeRoutine(rt.exercices.map((l) => ({ exercise_slug: l.exercise_slug, groupe_superset: l.groupe_superset || null, repos_cible_s: null,
  series: Array.from({ length: l.series + (l.reculs || 0) }, () => ({ type: 'travail' })) })), CAT);
const seances = (o) => G.generer(CAT, entree(o)).map((rt) => rt.exercices);
const avecTractions = (o) => seances(o).filter((ex) => ex.some((l) => l.exercise_slug === 'tractions'));
const de = (ex, slugs) => ex.filter((l) => slugs.includes(l.exercise_slug)).map((l) => [l.exercise_slug, l.series, l.reps]);

describe('les reps du programme ne dépassent pas ce que le maximum dit permet', () => {
  test.each([['muscle', 3, 2, 1], ['les_deux', 3, 2, 1], ['forme', 3, 2, 1], ['force', 3, 2, 1], [null, 3, 2, 1], ['muscle', 5, 2, 2], ['muscle', 7, 3, 5], ['muscle', 10, 3, 7], ['muscle', 14, 3, 9]])(
    '%s, %s tractions dites : %s × %s', (objectif, tractions, series, reps) => {
      const s = avecTractions({ objectif, depart_calisthenie: { tractions } });
      expect(s.length).toBeGreaterThan(0);
      s.forEach((ex) => expect(de(ex, ['tractions'])).toEqual([['tractions', series, reps]]));
    });
  test('rien de dit : le programme ne change pas ; déjà faites : le questionnaire ne parle plus', () => {
    expect(avecTractions({})).toEqual([]);
    const deja = avecTractions({ faits: { tractions: 6 }, depart_calisthenie: { tractions: 3 } });
    expect(deja.length).toBeGreaterThan(0);
    deja.forEach((ex) => expect(de(ex, ['tractions'].concat(AIDES))).toEqual([['tractions', 3, 9]]));
  });
});

describe('peu de tractions : une aide derrière, dans la même séance', () => {
  test('en salle la machine, juste après ; à la maison l’élastique', () => {
    const suite = (o) => avecTractions(o).map((ex) => { const i = ex.findIndex((l) => l.exercise_slug === 'tractions'); return [ex[i + 1].exercise_slug, ex[i + 1].series]; });
    expect(suite({ depart_calisthenie: { tractions: 3 } })).toEqual([['traction_assistee', 2]]);
    expect(suite({ materiel: 'poids_du_corps', depart_calisthenie: { tractions: 3 } })).toEqual([['tractions_elastique', 2]]);
  });
  test('7 tractions : aucune aide ; aides refusées : les trois séries restent', () => {
    avecTractions({ depart_calisthenie: { tractions: 7 } }).forEach((ex) => expect(de(ex, AIDES)).toEqual([]));
    avecTractions({ depart_calisthenie: { tractions: 3 }, ecartes: AIDES.concat('traction_negative') }).forEach((ex) => expect(de(ex, ['tractions'].concat(AIDES))).toEqual([['tractions', 3, 1]]));
  });
  test('aides refusées : les négatives, jamais d’office à 65 ans et plus', () => {
    const o = { depart_calisthenie: { tractions: 3 }, ecartes: AIDES }, neg = (x) => avecTractions(Object.assign({}, o, x)).map((ex) => de(ex, ['traction_negative']));
    expect(neg({})).toEqual([[['traction_negative', 2, 5]]]);
    expect(neg({ plus65: true })).toEqual([[]]);
  });
});

test('la construction entière, tous buts, matériels et durées : jamais plus que le maximum, aucun bloquant nouveau', () => {
  const fautes = [], bloquants = (prog, e) => C.valider(prog, { catalogue: CAT, entree: e, structureDe }, { avecTests: true })
    .filter((f) => f.statut === 'bloquant' || f.id === 'I320').map((f) => f.id + ' ' + f.texte);
  ['muscle', 'les_deux', 'force', 'forme', 'calisthenie'].forEach((objectif) => [2, 4].forEach((jours) => ['salle_complete', 'maison_minimal', 'poids_du_corps'].forEach((materiel) =>
    ['moins_1_an', '3_5_ans'].forEach((anciennete) => [null, 45].forEach((cible) => {
      const faire = (tractions) => {
        const e = entree({ objectif, jours, materiel, anciennete, depart_calisthenie: { tractions } });
        const prog = C.construireLeProgramme(CAT, JSON.parse(JSON.stringify(e)), { cible, priorites: [], catalogue: CAT, refusPaires: [], structureDe });
        return { e, prog, bloquants: bloquants(prog, e) };
      };
      const avant = faire(14).bloquants.length;
      [3, 5].forEach((tractions) => {
        const r = faire(tractions), trop = [].concat(...r.prog.map((rt) => rt.exercices)).filter((l) => l.exercise_slug === 'tractions' && l.reps > tractions);
        if (trop.length || r.bloquants.length > avant) fautes.push([objectif, jours, materiel, anciennete, cible, tractions, r.bloquants]);
      });
    })))));
  expect(fautes).toEqual([]);
});

// La limite de temps coupait l'aide et laissait 2 × 1 traction seules (relecture du 31/12, R265-1) : la coupe voit deux exercices là où il n'y a qu'une place.
describe('avec une limite de temps, la paire reste une seule place', () => {
  // Les muscles et les chauffes de la vraie base : sans muscles, la coupe croit que l'aide ne travaille rien et la retire toujours.
  const lignes = {};
  require('./fixtures/catalogue-fiches-2026-12-11.json').concat(require('./fixtures/catalogue-reel-extrait.json')).forEach((x) => { lignes[x.slug] = Object.assign({}, lignes[x.slug], x); });
  AIDES.concat('traction_negative').forEach((s) => { ['muscles_primaires', 'muscles_secondaires'].forEach((m) => { lignes[s][m] = lignes.tractions[m]; }); });
  const VRAI = M.indexerExercices(Object.values(lignes)), R = globalThis.THRoutines, TOUTES = AIDES.concat('traction_negative');
  const duree = (rt) => {
    const d = R.routineDeduite({ nom: rt.nom, exercices: rt.exercices.map((l, i) => Object.assign({}, l, { chauffes: i ? 0 : 1, groupe_superset: l.groupe_superset || null })) }, { exercices: Object.values(lignes), routines: [], existants: [] });
    return Mo.structureDeRoutine(R.renumeroter(d.exercices.map((e) => ({ id: null, exercise_slug: e.exercise_slug, series: e.series.map(R.enSaisie), repos_cible_s: e.repos_cible_s, groupe_superset: e.groupe_superset, note: null, zone: e.zone || null }))), VRAI);
  };
  const construire = (cible, o) => C.construireLeProgramme(VRAI, entree(o), { cible, priorites: [], catalogue: VRAI, refusPaires: [], structureDe: duree }).map((rt) => rt.exercices);
  const tous = (faire) => ['muscle', 'les_deux', 'force', 'forme'].forEach((objectif) => [2, 4].forEach((jours) => ['salle_complete', 'poids_du_corps'].forEach((materiel) => faire({ objectif, jours, materiel }))));

  test.each([30, 45, 60])('%s min : jamais les tractions raccourcies sans leur aide juste derrière, et toujours un tirage vertical', (cible) => {
    const fautes = [], vus = { paire: 0, seule: 0 };
    tous((o) => {
      const s = construire(cible, Object.assign({ depart_calisthenie: { tractions: 3 } }, o)), nom = JSON.stringify(o);
      const avant = construire(cible, Object.assign({ depart_calisthenie: { tractions: 14 } }, o));
      const vertical = (r) => r.some((ex) => ex.some((l) => ['tractions'].concat(TOUTES, G.MOTIFS.tirage_vertical).includes(l.exercise_slug)));
      if (vertical(avant) && !vertical(s)) fautes.push('plus de tirage vertical ' + nom);
      s.forEach((ex) => {
        const i = ex.findIndex((l) => l.exercise_slug === 'tractions'), a = ex.findIndex((l) => TOUTES.includes(l.exercise_slug));
        if (i < 0) { if (a >= 0) vus.seule++; return; }
        vus.paire++;
        const g = ex[i].groupe_superset, entre = ex.slice(i + 1, a);
        if (a < i || entre.some((l) => !g || l.groupe_superset !== g)) fautes.push(nom + ' ' + ex.map((l) => l.exercise_slug).join(' '));
      });
    });
    expect(fautes).toEqual([]);
    expect(cible === 30 ? vus.seule : vus.paire).toBeGreaterThan(0);
  });
  test('aide seule : aux reps du but, pas à celles du maximum', () => {
    const l = [].concat(...construire(30, { objectif: 'muscle', jours: 2, depart_calisthenie: { tractions: 3 } })).filter((x) => TOUTES.concat('tractions').includes(x.exercise_slug));
    expect(l.length).toBeGreaterThan(0);
    l.forEach((x) => { expect(x.exercise_slug).toBe('traction_assistee'); expect(x.reps).toBeGreaterThanOrEqual(8); });
  });
  test('zéro ou deux tractions, ou les tractions refusées : l’aide seule ne s’impose pas', () => {
    const e = (o) => entree(Object.assign({ jours: 2 }, o));
    [{ depart_calisthenie: { tractions: 0 } }, { depart_calisthenie: { tractions: 2 } }, { depart_calisthenie: { tractions: 3 }, ecartes: ['tractions'] }, {}].forEach((o) => expect(G.paireRompue(VRAI, e(o), [])).toBe(false));
    expect(G.paireRompue(VRAI, e({ depart_calisthenie: { tractions: 3 } }), [])).toBe(true);
  });
  test('aides refusées : les tractions restent, seules', () => {
    const s = construire(45, { depart_calisthenie: { tractions: 3 }, ecartes: TOUTES }).filter((ex) => ex.some((l) => l.exercise_slug === 'tractions'));
    expect(s.length).toBeGreaterThan(0);
    s.forEach((ex) => expect(ex.some((l) => TOUTES.includes(l.exercise_slug))).toBe(false));
  });
});
