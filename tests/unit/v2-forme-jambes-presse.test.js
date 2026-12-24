/** @jest-environment node */
//
// 16/12/2026 (décision d'Aurélien : « Oui aux 3 ») — LA PRESSE À CUISSES EST LE PREMIER EXERCICE DE JAMBES DU DÉBUTANT EN FORME. L'échelle du débutant (machines d'abord) la choisit ; les autres niveaux gardent le goblet en tête.
// 24/12/2026 (B11-5) — la presse passe au deuxième rang de `forme_jambes` (au lieu du dernier) : la deuxième séance reçoit un exercice vraiment différent, plus le même goblet à la kettlebell.
global.self = global;
require('../../v2/js/modele.js');
require('../../v2/js/semaine.js');
require('../../v2/js/palier.js');
require('../../v2/js/moteur.js');
require('../../v2/js/profil.js');
const G = require('../../v2/js/generateur.js');
const CAS = require('./fixtures/cas-60-6-generateur.json');

const cat = {};
Object.keys(CAS.catalogue).forEach((slug) => {
  const [equipement, primaires, secondaires] = CAS.catalogue[slug];
  cat[slug] = { equipement, muscles_primaires: primaires.slice(), muscles_secondaires: secondaires.slice() };
});
cat.presse_a_cuisses = { equipement: 'machine', muscles_primaires: ['quadriceps'], muscles_secondaires: ['fessiers'], mouvement: 'presse_a_cuisses' };
cat.squat_goblet_haltere = cat.squat_goblet_haltere || { equipement: 'haltere', muscles_primaires: ['quadriceps', 'fessiers'], muscles_secondaires: [] };

const slugs = (routines) => [].concat.apply([], routines.map((r) => r.exercices.map((x) => x.exercise_slug)));
const entree = (o) => Object.assign({ objectif: 'forme', jours: 3, anciennete: 'moins_1_an', materiel: 'salle' }, o);

describe('Forme : la presse à cuisses pour le débutant', () => {
  test('le goblet ouvre la liste des jambes de Forme, la presse vient juste après', () => {
    expect(G.MOTIFS.forme_jambes.slice(0, 2)).toEqual(['squat_goblet_haltere', 'presse_a_cuisses']);
  });
  test('le débutant en salle reçoit la presse', () => {
    expect(slugs(G.generer(cat, entree({})))).toContain('presse_a_cuisses');
  });
  test('⚠️ DISCRIMINANT — le débutant ouvre sur la presse, le même profil à plus d\'un an ouvre sur le goblet', () => {
    const premier = (a) => slugs(G.generer(cat, entree({ anciennete: a }))).filter((s) => /presse_a_cuisses|squat_goblet/.test(s))[0];
    expect(premier('moins_1_an')).toBe('presse_a_cuisses');
    expect(premier('plus_1_an')).toBe('squat_goblet_haltere');
  });
});
