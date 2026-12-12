'use strict';
// AMENDEMENT-COMPTAGE-DES-COMPOSES (11/12/2026) : un exercice met au plus 2 muscles principaux à 1, les autres à ½ (convention K).
// `musclesPonderes` (volume affiché, bilans, jeu) NE CHANGE PAS ; le constructeur lit `musclesDeComptage` / `sommeDesSeries(l, { compose: true })`.
const fs = require('fs');
const Semaine = require('../../v2/js/semaine.js');
const Modele = require('../../v2/js/modele.js');
const ROWS = JSON.parse(fs.readFileSync(__dirname + '/fixtures/catalogue-reel-extrait.json', 'utf8'));
const cat = Modele.indexerExercices(ROWS);
const poids = (slug) => Object.fromEntries(Semaine.musclesDeComptage(cat[slug]).map((x) => [x.muscle, x.poids]));

describe('le comptage des composés', () => {
  test('squat : quadriceps et fessiers 1, adducteurs ½', () => {
    expect(poids('squat_barre')).toMatchObject({ quadriceps: 1, fessiers: 1, adducteurs: 0.5 });
  });
  test('soulevé : ischios et fessiers 1, bas du dos ½, quadriceps ½ (secondaire)', () => {
    expect(poids('souleve_de_terre_barre')).toMatchObject({ ischio_jambiers: 1, fessiers: 1, bas_du_dos: 0.5, quadriceps: 0.5 });
  });
  test('soulevé hex : quadriceps et fessiers 1, ischios et bas du dos ½', () => {
    expect(poids('souleve_de_terre_barre_hex')).toMatchObject({ quadriceps: 1, fessiers: 1, ischio_jambiers: 0.5, bas_du_dos: 0.5 });
  });
  test('⚠️ aucun exercice du catalogue ne met plus de 2 muscles principaux à 1', () => {
    Object.keys(cat).forEach((slug) => {
      const n = Semaine.musclesDeComptage(cat[slug]).filter((x) => x.role === 'primaire' && x.poids === 1).length;
      expect(n).toBeLessThanOrEqual(2);
    });
  });
  test('une isolation et un exercice à ≤ 2 principaux ne changent pas', () => {
    Object.keys(cat).forEach((slug) => {
      if ((cat[slug].muscles_primaires || []).length <= 2) expect(Semaine.musclesDeComptage(cat[slug])).toEqual(Semaine.musclesPonderes(cat[slug]));
    });
  });
  test('⚠️ `musclesPonderes` et la somme par défaut ne changent pas (le volume affiché reste celui d’hier)', () => {
    const l = [{ exo: cat.squat_barre, n: 4 }];
    expect(Semaine.sommeDesSeries(l).adducteurs).toBe(4);
    expect(Semaine.sommeDesSeries(l, { compose: true }).adducteurs).toBe(2);
  });
});
