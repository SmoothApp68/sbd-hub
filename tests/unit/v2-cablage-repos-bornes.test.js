/** @jest-environment node */
//
// Lot « câblage » repos, D4 — les bornes d'un repos s'écrivent UNE fois (`Modele.BORNES_DE_REPOS`), lues par Seance, Routines, Moteur
// et l'app, et se confrontent aux CHECK de la base relevés dans SCHEMA-REEL. Le repos de test (240 s) est celui du premier essai.

process.env.TZ = 'Europe/Paris';
global.self = global;
const fs = require('fs');
const path = require('path');
const lire = (p) => fs.readFileSync(path.join(__dirname, '../..', p), 'utf8');
const Modele = require('../../v2/js/modele.js');
const M = require('../../v2/js/moteur.js');

describe('bornes du repos', () => {
  test('valeurs épinglées (CHECK de la base)', () => {
    expect(Modele.BORNES_DE_REPOS).toEqual({ cibleMin: 5, cibleMax: 1800, mesureMax: 3600 });
  });
  test('SCHEMA-REEL porte les mêmes bornes', () => {
    const schema = lire('v2-atelier/specs/SCHEMA-REEL.md');
    const b = Modele.BORNES_DE_REPOS;
    expect(schema).toContain('repos_cible_s IS NULL OR repos_cible_s >= ' + b.cibleMin + ' AND repos_cible_s <= ' + b.cibleMax);
    expect(schema).toContain('repos_s IS NULL OR repos_s >= 0 AND repos_s <= ' + b.mesureMax);
  });
  test('seance.js, routines.js et moteur.js ne recopient aucune borne', () => {
    ['seance.js', 'routines.js', 'moteur.js'].forEach((f) => {
      const code = lire('v2/js/' + f).split('\n').filter((l) => !/^\s*(\/\/|\*)/.test(l)).map((l) => l.replace(/\/\/.*$/, '')).join('\n');
      expect(code).not.toMatch(/REPOS[A-Z_]* = (1800|3600)\b/);
      expect(code).not.toMatch(/REPOS_MIN = 5/);
      expect(code).not.toMatch(/REPOS_CIBLE_MIN = 5/);
    });
  });
  test('les modules lisent la source unique', () => {
    const Seance = require('../../v2/js/seance.js');
    expect(Seance.REPOS_MAX).toBe(Modele.BORNES_DE_REPOS.mesureMax);
    expect(Seance.REPOS_CIBLE_MIN).toBe(Modele.BORNES_DE_REPOS.cibleMin);
    expect(Seance.REPOS_CIBLE_MAX).toBe(Modele.BORNES_DE_REPOS.cibleMax);
  });
});

describe('repos de test', () => {
  test('le premier essai reprend le repos de la semaine de test', () => {
    expect(M.REPOS_DE_TEST_S).toBe(240);
    expect(lire('v2/js/moteur.js')).toMatch(/TEST_REPOS_ESSAI_S = Object\.freeze\(\[REPOS_DE_TEST_S, 300, 300\]\)/);
  });
});
