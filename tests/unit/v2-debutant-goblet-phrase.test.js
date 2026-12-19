/** @jest-environment node */
//
// 16/12/2026 (décision d'Aurélien, maquette v6) — le débutant fait le squat goblet à côté de la presse (3 séances), jamais `squat_haltere`,
// et entend « 2 à 3 séances recommandées » dès 4 séances. Le confirmé, Force, Forme et calisthénie ne changent pas.
global.self = global;
['modele', 'semaine', 'palier', 'moteur', 'profil', 'routines', 'equilibres', 'generateur', 'construction', 'construction-par-cibles'].forEach((f) => require(`../../v2/js/${f}.js`));
const G = global.THGenerateur, C = global.THConstruction, Mo = global.THMoteur, M = global.THModele;
const reel = M.indexerExercices(require('./fixtures/catalogue-reel-extrait.json'));
const structureDe = (rt) => Mo.structureDeRoutine(rt.exercices.map((l) => ({ exercise_slug: l.exercise_slug, groupe_superset: null, repos_cible_s: null, series: Array.from({ length: l.series + (l.reculs || 0) }, () => ({ type: 'travail' })) })), reel);
const entree = (anciennete, jours, objectif) => ({ jours, objectif: objectif || 'muscle', materiel: 'salle_complete', anciennete, plus65: null, faits: {}, priorites: [], ecartes: [] });
const construire = (anciennete, jours) => C.construireAvecFaits(reel, entree(anciennete, jours),
  { cible: null, priorites: [], catalogue: reel, refusPaires: [], structureDe, Generateur: G, Moteur: Mo });
const slugs = (r) => [].concat.apply([], r.routines.map((rt) => rt.exercices.map((l) => l.exercise_slug)));

describe('le goblet du débutant', () => {
  [3].forEach((j) => test(`${j} séances : un goblet, et aucun squat_haltere`, () => {
    const s = slugs(construire('moins_1_an', j));
    expect(s.filter((x) => /^squat_goblet/.test(x)).length).toBe(1);
    expect(s).not.toContain('squat_haltere');
  }));
  [2, 4, 5, 6].forEach((j) => test(`${j} séances : pas de place pour le goblet`, () => {
    expect(slugs(construire('moins_1_an', j)).filter((x) => /goblet/.test(x)).length).toBe(0);
  }));
  test('le confirmé garde l\'extension de jambes, sans goblet', () => {
    const s = slugs(construire('3_5_ans', 4));
    expect(s.filter((x) => /goblet/.test(x)).length).toBe(0);
    expect(s).toContain('extension_jambes');
  });
});

describe('la phrase « 2 à 3 séances recommandées »', () => {
  const e = (a, j, o) => entree(a, j, o);
  test('dès 4 séances pour le débutant, avec le nombre choisi', () => {
    [4, 5, 6].forEach((j) => expect(G.phraseDuDebutantSeances(reel, e('moins_1_an', j))).toBe(
      `Pour débuter, 2 à 3 séances par semaine sont recommandées. Tu en as choisi ${j} : je répartis le même travail sur des séances plus courtes. Ton choix est gardé.`));
  });
  test('Force et Les deux à 4 séances : la phrase dit « 4 séances complètes », jamais « plus courtes »', () => {
    ['force', 'les_deux'].forEach((o) => {
      const t = G.phraseDuDebutantSeances(reel, e('moins_1_an', 4, o));
      expect(t).toBe('Pour débuter, 2 à 3 séances par semaine sont recommandées. Tu en as choisi 4 : je garde 4 séances complètes. Ton choix est gardé.');
      expect(G.phraseDuDebutantSeances(reel, e('3_5_ans', 4, o))).toBeNull();
    });
  });
  test('rien à 2 ou 3 séances, rien pour le confirmé, rien en Force ni en Forme', () => {
    expect(G.phraseDuDebutantSeances(reel, e('moins_1_an', 3))).toBeNull();
    expect(G.phraseDuDebutantSeances(reel, e('3_5_ans', 5))).toBeNull();
    expect(G.phraseDuDebutantSeances(reel, e('moins_1_an', 5, 'force'))).toBeNull();
    expect(G.phraseDuDebutantSeances(reel, e('moins_1_an', 3, 'force'))).toBeNull();
    expect(G.phraseDuDebutantSeances(reel, e('moins_1_an', 5, 'forme'))).toBeNull();
  });
});
