// 24/12/2026 — chaque but dit pour qui il est et ce qu'il change. Une seule source (la fiche du but), deux lecteurs.
require('../../v2/js/modele.js');
require('../../v2/js/moteur.js');
const fs = require('fs');
const path = require('path');
require('../../v2/js/profil.js');

const Modele = globalThis.THModele;
const Profil = globalThis.THProfil;
const lire = (f) => fs.readFileSync(path.join(__dirname, '../../v2', f), 'utf8');

test('chaque but proposé a ses deux phrases, lues dans sa fiche', () => {
  const options = Profil.optionsDesButs();
  expect(options.map((o) => o.cle)).toEqual(Profil.OBJECTIFS.map((o) => o.cle));
  options.forEach((o) => {
    const e = Modele.specialiteDe(o.cle).explique;
    expect(o.sous).toBe(e.qui);
    expect(o.detail).toBe(e.programme);
    expect(e.qui.length).toBeGreaterThan(20);
    expect(e.programme.length).toBeGreaterThan(40);
  });
});

test('les fourchettes dites restent celles du programme : le lourd seulement en Force et en « Force et muscle »', () => {
  const dit = (cle) => Modele.specialiteDe(cle).explique.programme;
  expect(dit('force')).toContain('3 à 5 reps');
  expect(dit('les_deux')).toContain('3 à 5 reps');
  expect(dit('muscle')).toContain('8 à 15 reps');
  expect(dit('muscle')).not.toContain('3 à 5');
});

// Sans matériel, aucune barre, machine ni haltère dans le programme : les phrases ne les promettent pas.
test('Force et Forme restent vraies sans matériel', () => {
  expect(Modele.specialiteDe('force').explique.programme.startsWith('Si tu as une barre,')).toBe(true);
  expect(Modele.specialiteDe('forme').explique.programme).toContain('selon ton matériel');
  expect(Modele.specialiteDe('forme').explique.qui).not.toContain('à la salle');
});

test('le questionnaire et la feuille du Profil lisent la même source, sans phrase recopiée', () => {
  expect(lire('js/questionnaire.js')).toContain('Profil().optionsDesButs()');
  expect(lire('js/questionnaire.js')).not.toContain('.explique');
  expect(lire('js/questionnaire.js')).not.toContain('SOUS_OBJECTIF');
  expect(lire('js/app.js')).toContain('Profil.optionsDesButs()');
  expect(lire('js/rendu.js')).not.toContain('Tu veux prendre du muscle');
});
