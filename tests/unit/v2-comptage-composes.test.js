'use strict';
// AMENDEMENT-COMPTAGE-DES-COMPOSES (11/12/2026) : un exercice met au plus 2 muscles principaux à 1, les autres à ½ (convention K).
// Une seule règle pour tout compte de séries (24/12/2026) ; le jeu garde `musclesPonderes` (ses points par zone).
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
  test('fente latérale et squat cosaque : les adducteurs, nommés en premier par la fiche, comptent entier', () => {
    const fiche = { slug: 'fente_laterale', muscles_primaires: ['adducteurs', 'quadriceps', 'fessiers'], muscles_secondaires: [] };
    expect(Object.fromEntries(Semaine.musclesDeComptage(fiche).map((x) => [x.muscle, x.poids]))).toEqual({ adducteurs: 1, quadriceps: 1, fessiers: 0.5 });
  });
});

// 24/12/2026 (réponse d'Aurélien du 16/12, Q27 A) : une seule règle, dans le programme construit, à l'écran et dans les bilans.
describe('un seul compte partout', () => {
  const series = ['s1', 's1', 's1', 's1'].map((session_id) => ({ session_id, exercise_slug: 'squat_barre', type_serie: 'travail', charge_kg: 100, reps: 5, validee: true }));
  const fiches = ROWS.filter((r) => r.slug === 'squat_barre');
  test('le volume fait dit le même nombre que le programme qui l’a prévu', () => {
    const prevu = Semaine.sommeDesSeries([{ exo: cat.squat_barre, n: 4 }]);
    const fait = Object.fromEntries(Semaine.volumeParMuscle(series, fiches).map((x) => [x.muscle, x.series]));
    expect(fait).toEqual(prevu);
    expect(fait).toEqual({ quadriceps: 4, fessiers: 4, adducteurs: 2 });
  });
  test('« d’où vient ce chiffre » rend le même total, et marque le muscle compté à moitié', () => {
    const [a] = Semaine.apportsParMuscle('adducteurs', series, fiches, [{ id: 's1', debut: '2026-12-21T10:00:00Z' }]);
    expect(a).toMatchObject({ seriesReelles: 4, apport: 2, secondaire: false, stabilisateur: false, aMoitie: true });
    const [q] = Semaine.apportsParMuscle('quadriceps', series, fiches, []);
    expect(q).toMatchObject({ apport: 4, aMoitie: false });
  });
  test('⚠️ les points du jeu ne bougent pas : `musclesPonderes` garde 1 à chaque muscle principal', () => {
    const prim = Semaine.musclesPonderes(cat.squat_barre).filter((x) => x.role === 'primaire');
    expect(prim.map((x) => x.poids)).toEqual([1, 1, 1]);
  });
});
