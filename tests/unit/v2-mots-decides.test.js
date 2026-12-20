// Mots décidés par Aurélien (02/12/2026) : déc. 127 (l'onglet), 131 (la phrase d'entrée). 129 est dans v2-guilde.test.js.
const fs = require('fs');
const path = require('path');
const html = fs.readFileSync(path.join(__dirname, '../../v2/index.html'), 'utf8');

// Navigation PR 1 (20/12/2026) : l'onglet `saisie` s'appelle « Programme » ; « S’entraîner » est l'onglet `racine` (ex-« Séances »).
describe('déc. 127 — l’onglet « Saisie » (devenu « Programme » le 20/12), les identifiants gardés', () => {
  test('le libellé de l’onglet et le titre de l’écran, les identifiants gardés', () => {
    expect(html).toMatch(/<button id="onglet-saisie"[^>]*>.*<span class="onglet-nom">Programme<\/span><\/button>/);
    expect(html).toMatch(/<button id="onglet-seances"[^>]*>.*<span class="onglet-nom">S’entraîner<\/span><\/button>/);
    expect(html).toMatch(/<section id="vue-saisie" hidden>[\s\S]*?<h1>Programme<\/h1>/);
    expect(html).not.toMatch(/<span class="onglet-nom">Saisie<\/span>/);
    expect(html).not.toMatch(/<h1>Saisie<\/h1>/);
  });
});

describe('déc. 131 — la phrase sous la marque', () => {
  test('l’écran d’entrée dit « Le coach qui s’explique. » (connexion), l’ancienne phrase a disparu', () => {
    const src = fs.readFileSync(path.join(__dirname, '../../v2/js/rendu.js'), 'utf8');
    expect(src).toContain('Le coach qui s’explique.');
    expect(src).not.toContain('Le carnet qui ne raconte pas d’histoires.');
  });
});
