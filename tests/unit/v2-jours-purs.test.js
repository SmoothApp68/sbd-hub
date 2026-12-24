/** @jest-environment node */
// « Un jour pousser, un jour tirer » : une place ajoutée par l'équilibrage n'y met jamais l'autre sens (relecture du 24/12, PGM-4).
const fs = require('fs');
const path = require('path');
const ROWS = JSON.parse(fs.readFileSync(path.join(__dirname, 'fixtures/catalogue-reel-extrait.json'), 'utf8'));

test('les jours « Poussée » et « Tirage » ne reçoivent jamais l’autre sens, à 3 et à 5-6 séances', () => {
  ['modele', 'semaine', 'palier', 'moteur', 'profil', 'routines', 'equilibres', 'generateur', 'construction', 'construction-par-cibles']
    .forEach((f) => require('../../v2/js/' + f + '.js'));
  const M = global.THModele, Mo = global.THMoteur, C = global.THConstruction, G = global.THGenerateur, E = global.THEquilibres;
  const cat = M.indexerExercices(ROWS);
  const structureDe = (rt) => Mo.structureDeRoutine(rt.exercices.map((l) => ({ exercise_slug: l.exercise_slug, groupe_superset: null, repos_cible_s: null,
    series: Array.from({ length: l.series + (l.reculs || 0) }, () => ({ type: 'travail' })) })), cat);
  const horsType = [];
  let joursPurs = 0, purs = 0, meles = 0;
  [[3, 'ppl_3'], [5, null], [6, null]].forEach(([jours, format]) => [null, 45, 90].forEach((cible) => ['1_a_3_ans', '3_a_5_ans'].forEach((anciennete) => [[], ['poitrine', 'bras']].forEach((priorites) => {
    const e = { jours, format, objectif: 'muscle', materiel: 'salle_complete', anciennete, plus65: null, faits: {}, priorites, ecartes: [] };
    const rts = C.construireAvecFaits(cat, JSON.parse(JSON.stringify(e)), { cible, declaree: cible, priorites, catalogue: cat, refusPaires: [], structureDe, Generateur: G, Moteur: Mo }).routines;
    // Des jours mêlés ne sortent que quand des jours purs coûteraient des séries (testé plus bas).
    if (!rts.some((rt) => rt.exercices.some((l) => l.jourPur))) { meles++; return; }
    purs++;
    rts.forEach((rt) => {
        const pousser = /^Poussée/.test(rt.nom), tirer = /^Tirage/.test(rt.nom);
        if (!pousser && !tirer) return;
        joursPurs++;
        rt.exercices.forEach((l) => {
          const c = E.classesDe(l.exercise_slug, cat);
          if ((pousser && (c.tirH || c.tirV)) || (tirer && (c.pousH || c.pousV))) horsType.push([jours, rt.nom, l.exercise_slug]);
        });
      });
  }))));
  expect(joursPurs).toBeGreaterThan(20);
  expect(horsType).toEqual([]);
  // À 3 séances (chaque muscle un seul jour) et à 45 min, des jours purs coûtent des séries : ces semaines-là restent mêlées.
  expect(purs).toBeGreaterThan(meles);
});

test('les jours purs ne font sortir aucun muscle de sa plage : sinon le programme garde ses jours mêlés', () => {
  const C = global.THConstruction, G = global.THGenerateur, Mo = global.THMoteur, T = global.THCibles;
  const cat = global.THModele.indexerExercices(ROWS);
  const structureDe = (rt) => Mo.structureDeRoutine(rt.exercices.map((l) => ({ exercise_slug: l.exercise_slug, groupe_superset: null, repos_cible_s: null,
    series: Array.from({ length: l.series + (l.reculs || 0) }, () => ({ type: 'travail' })) })), cat);
  const perdus = [];
  ['muscle', 'les_deux'].forEach((objectif) => [5, 6].forEach((jours) => [45, 60].forEach((cible) => [[], ['bras'], ['epaules'], ['fessiers_ischios']].forEach((priorites) => {
    const e = { jours, objectif, materiel: 'salle_complete', anciennete: '3_a_5_ans', plus65: null, faits: {}, priorites, ecartes: [] };
    const ctx = () => ({ cible, declaree: cible, priorites, catalogue: cat, refusPaires: [], structureDe, Generateur: G, Moteur: Mo });
    const rts = C.construireAvecFaits(cat, JSON.parse(JSON.stringify(e)), ctx()).routines;
    const mele = C.construireAvecFaits(cat, Object.assign(JSON.parse(JSON.stringify(e)), { joursMeles: true }), ctx()).routines;
    const cibles = T.ciblesPour(e);
    const sous = (r) => T.ecartsDe(r, cibles, cat).filter((x) => x.valeur < x.min - 1e-9);
    const avant = sous(mele).reduce((o, x) => Object.assign(o, { [x.groupe]: x.valeur }), {});
    sous(rts).forEach((x) => { if (!(x.groupe in avant) || avant[x.groupe] > x.valeur + 1e-9) perdus.push([objectif, jours, cible, priorites[0], x.groupe, avant[x.groupe], x.valeur]); });
  }))));
  expect(perdus).toEqual([]);
});

test('débutant en Muscle : une priorité ailleurs ne fait jamais tomber les abdos à zéro', () => {
  const C = global.THConstruction, G = global.THGenerateur, Mo = global.THMoteur, S = global.THSemaine;
  const cat = global.THModele.indexerExercices(ROWS);
  const structureDe = (rt) => Mo.structureDeRoutine(rt.exercices.map((l) => ({ exercise_slug: l.exercise_slug, groupe_superset: null, repos_cible_s: null,
    series: Array.from({ length: l.series + (l.reculs || 0) }, () => ({ type: 'travail' })) })), cat);
  [4, 5, 6].forEach((jours) => [['bras'], ['fessiers_ischios']].forEach((priorites) => {
    const e = { jours, objectif: 'muscle', materiel: 'salle_complete', anciennete: 'moins_1_an', plus65: null, faits: {}, priorites, ecartes: [] };
    const rts = C.construireAvecFaits(cat, e, { cible: 60, declaree: 60, priorites, catalogue: cat, refusPaires: [], structureDe, Generateur: G, Moteur: Mo }).routines;
    const lignes = [];
    rts.forEach((rt) => rt.exercices.forEach((l) => lignes.push({ exo: cat[l.exercise_slug], n: l.series })));
    expect([jours, priorites[0], S.sommeDesSeries(lignes).abdominaux > 0]).toEqual([jours, priorites[0], true]);
  }));
});
