// « Brancher tout ce qui est écrit en dur », PR 3 : les trois niveaux de muscles (18 muscles → 8 groupes ; 14 parties du dessin ;
// 11 cibles de construction) partent de la MÊME liste de muscles, et un muscle qui n'existe pas dans les 18 fait échouer ce test.
/** @jest-environment node */
const fs = require('fs');
const path = require('path');
require('../../v2/js/modele.js');
const Semaine = require('../../v2/js/semaine.js');
const Silhouettes = require('../../v2/js/silhouettes.js');
const Periode = require('../../v2/js/periode.js');
const Cibles = require('../../v2/js/construction-par-cibles.js');

const MUSCLES = Object.keys(Semaine.LIBELLES_MUSCLE);
const lire = (f) => fs.readFileSync(path.join(__dirname, '../../v2/js', f), 'utf8');

describe('les 18 muscles et les 8 groupes', () => {
  test('chaque muscle est dans UN groupe, et aucun groupe ne porte un muscle inconnu', () => {
    const vus = [];
    Semaine.ZONES.forEach((z) => z.muscles.forEach((m) => vus.push(m)));
    expect(vus.slice().sort()).toEqual(MUSCLES.slice().sort());
    expect(new Set(vus).size).toBe(vus.length);
  });
});

describe('le bonhomme (14 parties dessinées)', () => {
  test('ses muscles + ceux sans tracé = les 18, sans doublon', () => {
    const vus = [];
    Silhouettes.PARTIES.forEach((p) => p.muscles.forEach((m) => vus.push(m)));
    Silhouettes.SANS_TRACE.forEach((m) => vus.push(m));
    expect(vus.slice().sort()).toEqual(MUSCLES.slice().sort());
    expect(new Set(vus).size).toBe(vus.length);
  });
  test('une partie à UN muscle prend son nom dans la table des muscles, pas dans une copie', () => {
    const l = Silhouettes.lire({}, { pectoraux: 'NOM TEST' });
    expect(l.parties.filter((p) => p.cle === 'pectoraux')[0].libelle).toBe('NOM TEST');
    expect(l.parties.filter((p) => p.cle === 'epaules')[0].libelle).toBe('Épaules');   // partie groupée : le nom écrit
  });
});

describe('le radar de Volume', () => {
  test('son ordre est une permutation exacte des 8 groupes', () => {
    const c = Periode.comparerZones([], [], Semaine.ZONES);
    expect(c.zones.map((z) => z.cle).sort()).toEqual(Semaine.ZONES.map((z) => z.cle).sort());
  });
});

describe('les équilibres', () => {
  test('les muscles principaux suivis sont des muscles des 18', () => {
    const Equilibres = require('../../v2/js/equilibres.js');
    Equilibres.MUSCLES_PRINCIPAUX.forEach((m) => expect(MUSCLES).toContain(m));
  });
});

describe('les cibles de construction (11 groupes)', () => {
  test('chaque cible ne porte que des muscles des 18, et a un nom', () => {
    Object.keys(Cibles.PLAGES).forEach((g) => {
      Cibles.PLAGES[g].muscles.forEach((m) => expect(MUSCLES).toContain(m));
      expect(typeof Cibles.nomDuGroupe(g)).toBe('string');
    });
  });
  test('un seul tableau de noms de groupes : construction.js ne le recopie plus', () => {
    expect(lire('construction.js')).not.toMatch(/deltoïdes latéraux/);
  });
});
