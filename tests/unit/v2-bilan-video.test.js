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
    expect(src).toMatch(/createImageBitmap\(masque\(cv\)\)/);
    expect(src).toMatch(/postMessage\(o, '\*', b \? \[b\] : \[\]\)/);
  });
  test('l’hôte ne filme ni l’ouverture ni un écran sans 3D, ni en mouvement réduit', () => {
    const src = lire('js/bilan3d.js');
    expect(src).toMatch(/sequence\[n\]\.cle !== 'ouverture' && pret\[n\] && !sans3d\[n\] && !reduce && formatVideo\(\)/);
    expect(src).toMatch(/DUREE_CLIP = 8, DUREE_CLIP_MAX = 12, ARRET_SUR_IMAGE = 1\.2/);
    expect(src).toMatch(/duree\[n\] = d\.d/);   // la vidéo dure ce que dure l'écran, plus un arrêt sur l'image
  });
  test('le texte de la photo et de la vidéo est celui de l’écran : rendu par lui, jamais refait par l’hôte', () => {
    const socle = lire('js/bilan-socle.js'), annee = lire('js/annee.js'), hote = lire('js/bilan3d.js');
    expect(socle).toMatch(/function texteEnImage/);
    expect(socle).toMatch(/foreignObject/);
    expect(socle).toMatch(/'texteDebut'/);
    expect(socle).not.toMatch(/setAttribute\('style'/);   // la CSP : jamais un attribut style
    expect(annee).not.toMatch(/sansFond|fond3d|calqueDuTexte/);
    expect(hote).not.toMatch(/opts\.calque/);
    expect(hote).toMatch(/texteFin/);
  });
  test('la feuille de style porte le choix Image / Vidéo', () => {
    expect(lire('styles.css')).toMatch(/\.annee \.menu-partage\{/);
  });
});
