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
  test('la place du squat est une machine, la poussée une machine, le tirage une poulie ou une machine', () => {
    const tous = slugs(G.generer(cat, entree({ jours: 3 })));
    expect(tous).toContain('hack_squat_machine');
    expect(tous).toContain('chest_press_machine');
    expect(tous.filter((s) => ['machine', 'poulie'].indexOf(cat[s].equipement) >= 0).length).toBeGreaterThan(tous.length / 2);
  });
  test('⚠️ DISCRIMINANT — le même profil, déjà plus d\'un an : la barre revient', () => {
    const barres = slugs(G.generer(cat, entree({ anciennete: 'plus_1_an' }))).filter((s) => cat[s].equipement === 'barre');
    expect(barres.length).toBeGreaterThan(0);
  });
  test('un exercice déjà fait à la barre n\'est jamais écarté (60-1)', () => {
    const tous = slugs(G.generer(cat, entree({ faits: { squat_barre: 5 } })));
    expect(tous).toContain('squat_barre');
  });
});

describe('Force et « Force et muscle » gardent la barre', () => {
  ['force', 'les_deux'].forEach((objectif) => {
    test(`${objectif} : le squat à la barre reste au programme du débutant`, () => {
      expect(slugs(G.generer(cat, entree({ objectif })))).toContain('squat_barre');
    });
  });
});
