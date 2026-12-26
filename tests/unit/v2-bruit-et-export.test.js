/** @jest-environment node */
//
// 23/12/2026 — Q50 B (T03) : le « Pourquoi » de la semaine de mesure dit UNE fois le bruit d'un jour à l'autre (environ 4 %, soit quelques kg), un fait
// de calcul, jamais un avertissement ; Q59 B : la feuille d'export dit « Tu peux donner ce fichier à ton coach » sous ses deux choix.
const fs = require('fs');
const path = require('path');
const sp = (t) => t.replace(/[\u00a0\u202f]/g, ' ');
let M;
beforeAll(() => {
  ['periode', 'modele', 'moteur'].forEach((f) => require('../../v2/js/' + f + '.js'));
  M = global.THMoteur;
});

describe('Q50 — le bruit d\'un jour à l\'autre, au « Pourquoi » de la mesure', () => {
  test.each(['max', 'serie'])('mode %s : une phrase, le chiffre de la source, les kg sur le max cité', (mode) => {
    const t = sp(M.pourquoiTest({ mode, max: 150, pariCharge: 152.5, serie: null }));
    expect(t).toMatch(/^Ton max estimé du moment est d’environ 150 kg\. D’un jour à l’autre, ta force varie d’environ 4 %, soit 6 kg sur 150 kg\./);
    expect(t.match(/D’un jour à l’autre/g)).toHaveLength(1);
  });
  test('un max inconnu : seulement le pourcentage, aucun kg inventé', () => {
    const t = sp(M.pourquoiTest({ mode: 'serie', max: null, pariCharge: null, serie: null }));
    expect(t).toMatch(/D’un jour à l’autre, ta force varie d’environ 4 %\./);
    expect(t).not.toMatch(/soit/);
  });
});

describe('Q59 — la feuille d\'export', () => {
  const R = () => fs.readFileSync(path.join(__dirname, '../../v2/js/rendu.js'), 'utf8');
  const A = () => fs.readFileSync(path.join(__dirname, '../../v2/js/app.js'), 'utf8');
  test('l\'app donne la phrase et le rendu la pose entre le menu et l\'état', () => {
    expect(A()).toMatch(/pourCoach: 'Tu peux donner ce fichier à ton coach\.'/);
    expect(R()).toMatch(/cible\.appendChild\(menu\);\n\s+if \(vue\.pourCoach\)[^\n]+\n\s+if \(vue\.etat\)/);
  });
});

describe('Q26 B — un petit plancher de séries directes pour biceps et arrière d’épaule', () => {
  test('la donnée est dans PLAGES, jamais dans la logique', () => {
    const src = fs.readFileSync(path.join(__dirname, '../../v2/js/construction-par-cibles.js'), 'utf8');
    expect(src).toMatch(/biceps:[^\n]*direct: 2/);
    expect(src).toMatch(/deltoide_posterieur:[^\n]*direct: 2/);
  });
});

describe('Q43/44 — la phrase conditionnelle en sèche', () => {
  test('seulement quand la phase est la sèche, au conditionnel', () => {
    const src = fs.readFileSync(path.join(__dirname, '../../v2/js/questionnaire.js'), 'utf8');
    expect(src).toMatch(/VOIX_PHASE = \{\s+seche: 'Si tu perds du gras, ta muscu aide à garder ton muscle\.'/);
    expect(src).toMatch(/voix: VOIX_PHASE\[rep\.phase\] \|\| null/);
  });
});
