/** @jest-environment node */
//
// 16/12/2026 — « Tester l'alerte de repos » (Profil › AFFICHAGE) : la ligne existe, sonne et fait vibrer par les MÊMES
// fonctions que l'échéance (`sonnerCloche`, `vibrer(VIBRATION_ECHEANCE)`), et dit la réponse de la plateforme.
const fs = require('fs');
const path = require('path');
const src = fs.readFileSync(path.join(__dirname, '../../v2/js/app.js'), 'utf8');

describe('Tester l’alerte de repos', () => {
  test('la ligne est au Profil, dans AFFICHAGE, et appelle testerLAlerte', () => {
    expect(src).toMatch(/libelle: 'Tester l’alerte de repos', sansValeur: true,[\s\S]{0,260}surChoix: testerLAlerte/);
  });
  test('le test réutilise la vibration et la cloche de l’échéance, sans second réglage', () => {
    const f = src.match(/function testerLAlerte\(\) \{[\s\S]*?\n  \}/)[0];
    expect(f).toMatch(/sonnerCloche\(\)/);
    expect(f).toMatch(/vibrer\(VIBRATION_ECHEANCE\)/);
    expect(f).not.toMatch(/localStorage|poser|Cache\./);
  });
  test('les trois réponses de la plateforme ont chacune leur phrase', () => {
    expect(src).toMatch(/reponse === true \? 'Vibration envoyée/);
    expect(src).toMatch(/reponse === false \? 'Le téléphone a refusé la vibration\.'/);
    expect(src).toMatch(/'Ce navigateur ne sait pas faire vibrer\.'/);
  });
});
