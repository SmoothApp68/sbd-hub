// 16/12/2026 — passe visuelle : les finitions de CSS qui tiennent à une règle précise.
const fs = require('fs'), path = require('path');
const CSS = fs.readFileSync(path.join(__dirname, '../../v2/styles.css'), 'utf8');

describe('passe visuelle (16/12/2026)', () => {
  test('une ligne élastique dans un tour a sa grille à 7 colonnes (la coche ne passe plus dessous)', () => {
    expect(CSS).toMatch(/\.serie\.grille\.en-tours\.g-elastique,\.cols-seance\.en-tours\.g-elastique\{grid-template-columns:28px minmax\(0,1fr\) 40px 76px 30px 46px 46px/);
  });
  test('la ligne d\'une séance : le titre se coupe, la date, la durée et la pastille de records ne bougent pas (PR 3)', () => {
    expect(CSS).toMatch(/\.seance-haut \.seance-titre\{flex:1;white-space:nowrap;overflow:hidden;text-overflow:ellipsis\}/);
    expect(CSS).toMatch(/\.seance-records\{flex:none;[^}]*border-radius:999px/);
  });
  test('la liste des routines est à plat : un filet par ligne, pas de carte grise', () => {
    expect(CSS).toMatch(/\.routine-rangee\{[^}]*border-top:1px solid var\(--trait\)/);
  });
  test('un seul « Démarrer » ambre, sur la prochaine routine, et le record en violet', () => {
    const RENDU = fs.readFileSync(path.join(__dirname, '../../v2/js/rendu.js'), 'utf8');
    const APP = fs.readFileSync(path.join(__dirname, '../../v2/js/app.js'), 'utf8');
    expect(CSS).toMatch(/\.routine-rangee\.prochaine-routine \.demarrer\{background:var\(--accent\)/);
    expect(CSS).toMatch(/\.exo-li\.record \.exo-li-v\{color:var\(--record\)/);
    expect(RENDU).toMatch(/v\.idProchaine === r\.id/);
    expect(APP).toMatch(/idProchaine: \(function/);
  });
  test('les points de record de la courbe d\'un exercice sont violets', () => {
    expect(CSS).toMatch(/\.courbe-rec\{fill:var\(--record\)\}/);
    expect(CSS).toMatch(/\.courbe-note-rec\{color:var\(--record\)\}/);
  });
});
