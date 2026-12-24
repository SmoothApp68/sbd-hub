/** @jest-environment node */
//
// 16/12/2026 (décision d'Aurélien, maquette « départ du débutant » v6) — LE DÉBUTANT PART DES MACHINES : machines et poulies d'abord, haltères ensuite, la barre après.
// Muscle, Forme et sans objectif ; Force et « Force et muscle » nomment la barre, leur gabarit ne change pas. Un exercice déjà fait n'est jamais écarté (60-1).
global.self = global;
require('../../v2/js/modele.js');
require('../../v2/js/semaine.js');
require('../../v2/js/palier.js');
require('../../v2/js/moteur.js');
require('../../v2/js/profil.js');
const G = require('../../v2/js/generateur.js');
const CAS = require('./fixtures/cas-60-6-generateur.json');

const catalogue = () => {
  const c = {};
  Object.keys(CAS.catalogue).forEach((slug) => {
    const [equipement, primaires, secondaires] = CAS.catalogue[slug];
    c[slug] = { equipement, muscles_primaires: primaires.slice(), muscles_secondaires: secondaires.slice() };
  });
  return c;
};
const cat = catalogue();
const slugs = (routines) => [].concat.apply([], routines.map((r) => r.exercices.map((x) => x.exercise_slug)));
const entree = (o) => Object.assign({ objectif: 'muscle', jours: 3, anciennete: 'moins_1_an', materiel: 'salle' }, o);

describe('le débutant en Muscle part des machines', () => {
  [2, 3, 4, 5, 6].forEach((jours) => {
    test(`${jours} séances : aucune barre chargée`, () => {
      const barres = slugs(G.generer(cat, entree({ jours }))).filter((s) => cat[s].equipement === 'barre');
      expect(barres).toEqual([]);
    });
  });
  test('la place des jambes est une machine, la poussée une machine, le tirage une poulie ou une machine', () => {
    const tous = slugs(G.generer(cat, entree({ jours: 3 })));
    expect(tous).toContain('presse_a_cuisses');   // 17/12/2026 (Q19) : à 3 séances la presse ouvre la séance A, le squat n'a plus de place
    expect(slugs(G.generer(cat, entree({ jours: 4 })))).toContain('presse_a_cuisses');   // 24/12/2026 : la même presse aux deux jours de jambes
    expect(tous).toContain('chest_press_machine');
    expect(tous.filter((s) => ['machine', 'poulie'].indexOf(cat[s].equipement) >= 0).length).toBeGreaterThan(tous.length / 2);
  });
  test('⚠️ DISCRIMINANT — le même profil, déjà plus d\'un an : la barre revient', () => {
    const barres = slugs(G.generer(cat, entree({ anciennete: 'plus_1_an' }))).filter((s) => cat[s].equipement === 'barre');
    expect(barres.length).toBeGreaterThan(0);
  });
  test('un exercice déjà fait à la barre n\'est jamais écarté (60-1), à 3 séances comme ailleurs', () => {
    // Q19 : la presse ouvre la séance A, SAUF pour qui a déjà squatté : la place est un mouvement, l'historique la classe (motif `jambes_tronc`).
    [3, 4].forEach((jours) => expect(slugs(G.generer(cat, entree({ jours, faits: { squat_barre: 5 } })))).toContain('squat_barre'));
  });
});

describe('Force et « Force et muscle » gardent la barre', () => {
  ['force', 'les_deux'].forEach((objectif) => {
    test(`${objectif} : le squat à la barre reste au programme du débutant`, () => {
      expect(slugs(G.generer(cat, entree({ objectif })))).toContain('squat_barre');
    });
  });
});

// 16/12/2026 — le remplissage par cibles (`construireAvecFaits`) ajoutait une barre au débutant (rowing penché à 2 et 6 séances, curl EZ à 4) : il lit la même échelle.
describe('la construction par cibles ne ramène pas la barre au débutant', () => {
  require('../../v2/js/routines.js');
  require('../../v2/js/equilibres.js');
  require('../../v2/js/construction.js');
  require('../../v2/js/construction-par-cibles.js');
  const C = global.THConstruction, Mo = global.THMoteur, M = global.THModele;
  const ROWS = require('./fixtures/catalogue-reel-extrait.json');
  const reel = M.indexerExercices(ROWS);
  const structureDe = (rt) => Mo.structureDeRoutine(rt.exercices.map((l) => ({ exercise_slug: l.exercise_slug, groupe_superset: null, repos_cible_s: null, series: Array.from({ length: l.series + (l.reculs || 0) }, () => ({ type: 'travail' })) })), reel);
  const barres = (anciennete, jours) => {
    const e = { jours, objectif: 'muscle', materiel: 'salle_complete', anciennete, plus65: null, faits: {}, priorites: [], ecartes: [], reglage: null };
    const r = C.construireAvecFaits(reel, e, { cible: null, priorites: [], catalogue: reel, refusPaires: [], structureDe, Generateur: G, Moteur: Mo });
    return slugs(r.routines).filter((s) => reel[s].equipement === 'barre');
  };
  [2, 4, 6].forEach((jours) => test(`${jours} séances : aucune barre`, () => expect(barres('moins_1_an', jours)).toEqual([])));
  test('⚠️ DISCRIMINANT — à 2 séances, qui a plus d\'un an garde le rowing à la barre', () => {
    expect(barres('3_5_ans', 2).length).toBeGreaterThan(0);
  });
});
