// Câblage P3 (12/12/2026) : le filet « colonne facultative absente de la base » n'est écrit qu'une fois (donnees.js, `facultatives`).
const fs = require('fs');
const path = require('path');
const SRC = fs.readFileSync(path.join(__dirname, '../../v2/js/donnees.js'), 'utf8');

describe('colonnes facultatives : une fabrique', () => {
  test('les codes de schéma ne se testent qu\'à un endroit', () => {
    expect(SRC.match(/CODES_COLONNE_ABSENTE = \[/g).length).toBe(1);
    expect(SRC).not.toMatch(/err\.code !== '42703'/);
    expect(SRC).not.toMatch(/\.code !== 'PGRST204'/);
  });
  test('les quatre tables passent par la fabrique, listes nommées gardées', () => {
    ['COLONNES_SERIE_FACULTATIVES', 'COLONNES_ROUTINE_EXO_FACULTATIVES', 'COLONNES_BLOC_FACULTATIVES', 'COLONNES_FACULTATIVES'].forEach((n) => {
      expect(SRC).toMatch(new RegExp('var ' + n + ' = \\['));
    });
    expect((SRC.match(/= facultatives\(/g) || []).length).toBe(4);
  });
  test('plus aucune boucle de rejeu écrite à la main', () => {
    expect(SRC).not.toMatch(/Absentes\[absente\] = true/);
  });
});
