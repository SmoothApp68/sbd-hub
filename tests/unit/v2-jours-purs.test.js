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
  let joursPurs = 0;
  [[3, 'ppl_3'], [5, null], [6, null]].forEach(([jours, format]) => [null, 45, 90].forEach((cible) => ['1_a_3_ans', '3_a_5_ans'].forEach((anciennete) => [[], ['poitrine', 'bras']].forEach((priorites) => {
    const e = { jours, format, objectif: 'muscle', materiel: 'salle_complete', anciennete, plus65: null, faits: {}, priorites, ecartes: [] };
    C.construireAvecFaits(cat, JSON.parse(JSON.stringify(e)), { cible, declaree: cible, priorites, catalogue: cat, refusPaires: [], structureDe, Generateur: G, Moteur: Mo })
      .routines.forEach((rt) => {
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
});
