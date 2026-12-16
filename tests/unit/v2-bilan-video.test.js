/** @jest-environment node */
//
// BILANS — la vidéo de partage (16/12/2026) : un clip de 6 s par écran, choix Image / Vidéo. Le rendu et l'enregistrement se jouent dans un
// navigateur (banc local puis téléphone) ; ici, ce qui se lit dans le source : le protocole `cadre` est câblé dans CHAQUE écran 3D, l'hôte ne
// filme que les écrans 3D, l'hôte et la feuille de style portent le choix, et le calque du texte est celui de la photo.

const fs = require('fs');
const path = require('path');
const V2 = path.join(__dirname, '../../v2');
const lire = (f) => fs.readFileSync(path.join(V2, f), 'utf8');

describe('la vidéo de partage : le protocole et l’hôte', () => {
  ['tonnes', 'muscle', 'avance', 'medailles', 'charge', 'plaque'].forEach((e) => {
    test('l’écran ' + e + ' répond à « cadre » sans se mettre en pause', () => {
      const src = lire('js/bilan-' + e + '.js');
      const m = /d\.bilan\s*===\s*'cadre'\)\s*\{([^}]*)\}/.exec(src);
      expect(m).not.toBeNull();
      expect(m[1]).toMatch(/THBilanEcran\.cadre\(/);
      expect(m[1]).not.toMatch(/paused|enPause|attente/);
    });
  });
  test('le socle transfère l’image (ImageBitmap) à l’hôte', () => {
    const src = lire('js/bilan-socle.js');
    expect(src).toMatch(/createImageBitmap\(cv\)/);
    expect(src).toMatch(/postMessage\(o, '\*', b \? \[b\] : \[\]\)/);
  });
  test('l’hôte ne filme ni l’ouverture ni un écran sans 3D, ni en mouvement réduit', () => {
    const src = lire('js/bilan3d.js');
    expect(src).toMatch(/sequence\[n\]\.cle !== 'ouverture' && pret\[n\] && !sans3d\[n\] && !reduce && formatVideo\(\)/);
    expect(src).toMatch(/DUREE_CLIP = 6/);
  });
  test('un seul texte : le calque de la vidéo est le dessin de la photo, sans fond', () => {
    const src = lire('js/annee.js');
    expect(src).toMatch(/sansFond: true/);
    expect(src).toMatch(/if \(!e\.sansFond\)/);
  });
  test('la feuille de style porte le choix Image / Vidéo', () => {
    expect(lire('styles.css')).toMatch(/\.annee \.menu-partage\{/);
  });
});
