// 19/12/2026 (Aurélien) — « Terminer la séance » est une PAGE plein écran, et la phrase de volume ne passe plus sous la
// bordure du bouton « Détail ».
const fs = require('fs');
const path = require('path');
const css = fs.readFileSync(path.join(__dirname, '../../v2/styles.css'), 'utf8');
const app = fs.readFileSync(path.join(__dirname, '../../v2/js/app.js'), 'utf8');

describe('fin de séance en page', () => {
  test('la phrase de volume n a plus de marge négative de base ; elle ne se rapproche que sous les quatre chiffres', () => {
    expect(css).toMatch(/\.recap-comp\{[^}]*margin:0 0 14px\}/);
    expect(css).toMatch(/\.recap-tuiles \+ \.recap-comp:not\(\.detail-comp\)\{margin-top:-8px\}/);
    expect(css).not.toMatch(/\.recap-comp\{[^}]*margin:-8px/);
  });
  test('le voile de fin est plein écran, opaque, et défile', () => {
    expect(css).toMatch(/\.voile\.voile-page\{[^}]*overflow-y:auto[^}]*background:var\(--fond\)/);
  });
  test('seule la feuille « fin » prend la classe page ; la fermeture la retire', () => {
    expect(app).toMatch(/classList\.toggle\('voile-page', feuille\.quoi === 'fin'\)/);
    expect(app).toMatch(/classList\.remove\('voile-page'\)/);
  });
});
