/** @jest-environment node */
//
// Carnet (11/12/2026, PR « Améliorations », relevé du carnet) — ce qui se lit plus vite, sans rien changer à ce qui est écrit.
//   · la note de la personne reste seule sur sa ligne « TA NOTE » ; la note d'une autre fois vient dessous, datée (accord d'Aurélien) ;
//   · « Séance libre » en haut de la liste des routines ;
//   · pendant « Réorganiser », pas de « Terminer » à côté de « Terminé » (test de la barre : v2-barre-seance.test.js) ;
//   · une routine sans série de travail ne dit pas « 0 série ».
const fs = require('fs');
const path = require('path');
const RENDU = fs.readFileSync(path.join(__dirname, '../../v2/js/rendu.js'), 'utf8');

describe('Carnet — améliorations', () => {
  test('DISCRIMINANT — la note de la personne et celle d’une autre fois : deux éléments, jamais « Ta note · Ta note du … »', () => {
    expect(RENDU).toMatch(/encadre\.appendChild\(perso \? ligneTaNote\(x, vue\) : ligneConsigne\(x, vue\)\);\s+if \(nsn\) encadre\.appendChild\(encadreDeNote\(x, nsn, vue, bloc\)\)/);
  });
  test('« Séance libre » se pose AVANT les dossiers et les routines', () => {
    const i = RENDU.indexOf("'discret bloc-large seance-libre-haut', 'Séance libre'");
    const j = RENDU.indexOf('// §7 duodecies.3 (52-1) — LES DOSSIERS : la bibliothèque regroupée,');
    expect(i).toBeGreaterThan(0);
    expect(i).toBeLessThan(j);
  });
  test('une routine sans série de travail : pas de « 0 série »', () => {
    const m = RENDU.match(/function seriesDeLApercu\(a, temps\) \{[\s\S]*?\n  \}/)[0];
    const seriesDeLApercu = new Function(m + '; return seriesDeLApercu;')();
    expect(seriesDeLApercu({ nbSeries: 0 })).toBe('');
    expect(seriesDeLApercu({ nbSeries: 1 })).toBe(' · 1 série');
    expect(seriesDeLApercu({ nbSeries: 12 })).toBe(' · 12 séries');
  });
});
