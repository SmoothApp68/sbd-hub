/** @jest-environment node */
//
// 16/12/2026 (décision d'Aurélien : le muscle principal décide) — la boucle du remplissage ne se défait plus elle-même : une montée ne passe que par les lignes
// dont le groupe est le muscle principal, et elle est refusée si elle ferait dépasser la borne de descente d'un groupe dont la ligne est le muscle principal.
// Avant : 52 configurations sur 120 atteignaient la limite de 400 tours (montée à la cible, baisse au maximum + 0,5 : un va-et-vient sur la même ligne).
global.self = global;
['modele', 'semaine', 'palier', 'moteur', 'profil', 'routines', 'equilibres', 'generateur', 'construction', 'construction-par-cibles'].forEach((f) => require(`../../v2/js/${f}.js`));
const G = global.THGenerateur, C = global.THConstruction, Mo = global.THMoteur, M = global.THModele;
const reel = M.indexerExercices(require('./fixtures/catalogue-reel-extrait.json'));
const structureDe = (rt) => Mo.structureDeRoutine(rt.exercices.map((l) => ({ exercise_slug: l.exercise_slug, groupe_superset: null, repos_cible_s: null, series: Array.from({ length: l.series + (l.reculs || 0) }, () => ({ type: 'travail' })) })), reel);
const construire = (anciennete, jours, priorites) => C.construireAvecFaits(reel, { jours, objectif: 'muscle', materiel: 'salle_complete', anciennete, plus65: null, faits: {}, priorites: priorites || [], menager: [], ecartes: [] },
  { cible: null, priorites: priorites || [], catalogue: reel, refusPaires: [], structureDe, Generateur: G, Moteur: Mo });
const va_et_vient = (r) => { const c = {}; r.faits.journal.forEach((x) => { const k = x.exercise_slug; c[k] = (c[k] || 0) + 1; }); return Math.max.apply(null, Object.keys(c).map((k) => c[k]).concat([0])); };

describe('le remplissage ne tourne plus en rond', () => {
  [['3_5_ans', 4, []], ['moins_1_an', 6, ['bras']], ['moins_1_an', 3, ['jambes']], ['3_5_ans', 6, ['dos']], ['3_5_ans', 6, ['epaules']]].forEach(([a, j, p]) => {
    test(`${a}, ${j} séances, priorité ${p.join() || 'aucune'} : aucune ligne n'est montée et baissée des dizaines de fois`, () => {
      expect(va_et_vient(construire(a, j, p))).toBeLessThan(30);
    });
  });
});
