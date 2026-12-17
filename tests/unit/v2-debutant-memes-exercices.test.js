/** @jest-environment node */
//
// 17/12/2026 (décision d'Aurélien, Q19 A) — LE DÉBUTANT REFAIT LES MÊMES EXERCICES : un motif qui revient dans la semaine reprend l'exercice déjà choisi (la même machine), au lieu d'un autre.
// Les autres profils gardent la non-répétition.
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
const slugs = (routines) => [].concat.apply([], routines.map((r) => r.exercices.map((x) => x.exercise_slug)));
const distincts = (o) => { const s = slugs(G.generer(cat, Object.assign({ objectif: 'muscle', jours: 4, anciennete: 'moins_1_an', materiel: 'salle' }, o))); return { total: s.length, distincts: new Set(s).size }; };

describe('le débutant refait les mêmes exercices', () => {
  test('⚠️ DISCRIMINANT — à 4 séances, des exercices reviennent (moins d\'exercices distincts que de places)', () => {
    const d = distincts({});
    expect(d.distincts).toBeLessThan(d.total);
  });
  test('à 2, 5 et 6 séances aussi', () => {
    [2, 5, 6].forEach((j) => { const d = distincts({ jours: j }); expect(d.distincts).toBeLessThan(d.total); });
  });
  test('témoin — à plus d\'un an, aucun exercice ne revient à 4 séances', () => {
    const d = distincts({ anciennete: 'plus_1_an' });
    expect(d.distincts).toBe(d.total);
  });
});
