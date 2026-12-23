/** @jest-environment node */
//
// 16/12/2026 — « Tester l'alerte de repos » (Profil › AFFICHAGE) : la ligne existe, sonne et fait vibrer par les MÊMES
// fonctions que l'échéance, et dit ce que le téléphone a vraiment fait (24/12/2026, L29 : jamais « Son joué » sur un moteur muet).
const fs = require('fs');
const path = require('path');
const { phraseDuTest, aideDuTest } = require('../../v2/js/cloche.js');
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
  test('les trois réponses de la vibration, et le son dit seulement s’il est parti', () => {
    expect(phraseDuTest(true, true, false)).toBe('Vibration envoyée : le téléphone l’a acceptée. Si tu ne sens rien, vérifie son réglage de vibration. Son joué.');
    expect(phraseDuTest(false, 'coupe', false)).toBe('Le téléphone a refusé la vibration. Son coupé.');
    expect(phraseDuTest(null, false, false)).toBe('Ce navigateur ne sait pas faire vibrer. Le son n’a pas pu partir. Réessaie.');
  });
  test('⚠️ iPhone : ni vibration ni cloche écran verrouillé promises, le mode silencieux est dit', () => {
    expect(phraseDuTest(null, true, true)).toBe('L’iPhone ne laisse pas l’app vibrer. Son joué. Rien entendu ? Regarde le mode silencieux.');
    expect(aideDuTest(true)).toMatch(/L’iPhone verrouillé arrête l’app/);
    expect(aideDuTest(true)).not.toMatch(/vibre/);
    expect(aideDuTest(false)).toMatch(/vibre/);
  });
});
