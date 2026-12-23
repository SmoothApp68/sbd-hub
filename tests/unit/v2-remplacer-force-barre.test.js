/** @jest-environment node */
//
// 20/12/2026 — « Remplacer » en Force : pour le squat, le couché et le soulevé, les exercices JAMAIS faits se rangent barre, puis haltère, puis le reste
// (la fiche du but, `remplacerParLeMateriel`, jamais un nom de but dans le tri) ; ce que la personne a déjà fait garde la priorité (X08) ; les autres
// buts et les autres mouvements n'ont pas ce rang (l'ordre complet : `Generateur.rangDuRemplacant`, v2-remplacer-ordre-du-coach).
const fs = require('fs');
const path = require('path');
const ROWS = JSON.parse(fs.readFileSync(path.join(__dirname, 'fixtures/catalogue-reel-extrait.json'), 'utf8'));
let M, S, cat;
beforeAll(() => {
  ['modele', 'seance'].forEach((f) => require('../../v2/js/' + f + '.js'));
  M = global.THModele; S = global.THSeance; cat = M.indexerExercices(ROWS);
});
const ordre = (slug, objectif, faits) => {
  const rang = M.rangDuMaterielDeRemplacement(cat, slug, objectif);
  return S.exercicesProposes(M.cousinsDe(cat, slug).concat(M.freresDe(cat, slug)), cat, faits || {}, [], null, {}, rang).map((x) => x.slug);
};
const equip = (s) => cat[s].equipement;

describe('Remplacer — la barre d\'abord en Force', () => {
  test.each(['squat_barre', 'developpe_couche_barre', 'souleve_de_terre_barre'])('Force, %s : aucune machine ni aucun haltère devant une barre jamais faite', (slug) => {
    const o = ordre(slug, 'force').filter((s) => s !== slug);
    const rangs = o.map((s) => ({ barre: 0, haltere: 1 }[equip(s)] === undefined ? 2 : { barre: 0, haltere: 1 }[equip(s)]));
    expect(rangs).toEqual(rangs.slice().sort((a, b) => a - b));
  });
  test('un autre but garde l\'ordre d\'avant (aucun rang)', () => {
    expect(M.rangDuMaterielDeRemplacement(cat, 'developpe_couche_barre', 'muscle')).toBeNull();
    expect(M.rangDuMaterielDeRemplacement(cat, 'developpe_couche_barre', 'forme')).toBeNull();
  });
  test('un mouvement hors de la fiche n\'a aucun rang, même en Force', () => {
    expect(M.rangDuMaterielDeRemplacement(cat, 'presse_a_cuisses', 'force')).toBeNull();
  });
  test('ce que la personne a déjà fait passe avant (X08) : une machine déjà faite reste devant une barre jamais faite', () => {
    const faits = { chest_press_machine: { date: '2026-12-10', charge: 60, reps: 8 } };
    const o = ordre('developpe_couche_barre', 'force', faits);
    expect(o.indexOf('chest_press_machine')).toBeLessThan(o.indexOf('developpe_couche_haltere'));
  });
  test('la règle est une DONNÉE de la fiche : aucun nom de but ni de mouvement dans le tri', () => {
    const src = fs.readFileSync(path.join(__dirname, '../../v2/js/seance.js'), 'utf8');
    expect(src).not.toMatch(/objectif === 'force'|'souleve_de_terre'/);
  });
});
