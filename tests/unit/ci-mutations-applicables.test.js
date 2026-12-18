/** @jest-environment node */
//
// Une mutation de banc dont « ancien » n'apparaît pas EXACTEMENT une fois dans son fichier ne s'applique pas :
// `muter.js` la signale et ne la compte jamais tuée, donc elle ne protège plus rien et le lot paraît plus fort
// qu'il n'est. Le code a bougé : on réécrit la mutation sur le code d'aujourd'hui, on ne la laisse pas pourrir.
// (18/12/2026 : 88 mutations périmées retirées d'un coup ; cette garde empêche d'en laisser de nouvelles.)

const fs = require('fs');
const path = require('path');

const RACINE = path.join(__dirname, '..', '..');
const DOSSIER = path.join(RACINE, 'tests', 'banc');
const LOTS = fs.readdirSync(DOSSIER).filter((f) => /^mutations.*\.json$/.test(f));

describe('les mutations de banc s’appliquent toutes', () => {
  test('il y a des lots', () => { expect(LOTS.length).toBeGreaterThan(50); });
  LOTS.forEach((lot) => {
    test(lot, () => {
      const mutations = JSON.parse(fs.readFileSync(path.join(DOSSIER, lot), 'utf8'));
      const perimees = [];
      mutations.forEach((m) => {
        const chemin = path.join(RACINE, m.fichier);
        const texte = fs.existsSync(chemin) ? fs.readFileSync(chemin, 'utf8') : '';
        if (texte.split(m.ancien).length - 1 !== 1) perimees.push(m.nom || m.fichier);
      });
      expect(perimees).toEqual([]);
    });
  });
});

describe('les mutations du banc de rejeu du fil s’appliquent toutes', () => {
  test('mutations.json (fichiers relatifs à v2/js)', () => {
    const mutations = JSON.parse(fs.readFileSync(path.join(RACINE, 'v2-atelier', 'banc', 'rejeu-fil', 'mutations.json'), 'utf8'));
    const perimees = mutations.filter((m) => {
      const chemin = path.join(RACINE, 'v2', 'js', m.fichier);
      const texte = fs.existsSync(chemin) ? fs.readFileSync(chemin, 'utf8') : '';
      return texte.split(m.ancien).length - 1 !== 1;
    }).map((m) => m.nom);
    expect(perimees).toEqual([]);
  });
});
