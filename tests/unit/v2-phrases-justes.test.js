// Trois phrases rendues vraies : aucune décision du coach ne change.
const fs = require('fs');
const path = require('path');
require('../../v2/js/modele.js');
require('../../v2/js/palier.js');
const M = require('../../v2/js/moteur.js');
const lire = (f) => fs.readFileSync(path.join(__dirname, '../..', f), 'utf8');

describe('la puissance : la source parle de fonction physique, pas de chutes', () => {
  test('le « pourquoi » ne promet pas de protéger des chutes', () => {
    expect(M.FORME_PUISSANCE_POURQUOI).not.toMatch(/chute/i);
    expect(M.FORME_PUISSANCE_POURQUOI).toMatch(/fonction physique \(ACSM 2026\)/);
  });
  test('la charge est celle que l\u2019ACSM 2026 écrit : modérée (30 à 70 % du max), jamais « légère »', () => {
    expect(M.FORME_PUISSANCE_POURQUOI).toMatch(/charge modérée \(30 à 70 % de ton max\)/);
    expect(M.FORME_PUISSANCE_POURQUOI).not.toMatch(/légère/);
  });
  test('la spec ne le dit plus non plus', () => {
    expect(lire('v2-atelier/specs/MOTEUR-PROGRESSION-V2.md')).not.toMatch(/protège des chutes/);
  });
});

describe('la douleur : enregistrée avec la séance, jamais envoyée à l’IA', () => {
  const faux = /reste sur ton téléphone|elle reste sur ton téléphone/;
  test.each(['v2/confidentialite.html', 'v2/js/mentions.js'])('%s ne dit pas le faux', (f) => {
    expect(lire(f)).not.toMatch(faux);
  });
  // Le bloc de l'IA (où figure la phrase sur la douleur) n'est publié que quand « Lire mes notes » est ouverte (éteinte le 12/12/2026) :
  // la phrase reste exigée dans la source, qui la sert dès qu'on rallume.
  test('v2/js/mentions.js garde la phrase vraie sur la douleur pour le jour où le bloc de l’IA revient', () => {
    const s = lire('v2/js/mentions.js');
    expect(s).toMatch(/n’est jamais envoyée à l’IA|elle n’est jamais envoyée à l’IA/);
    expect(s).toMatch(/enregistrée avec ta séance/);
  });
  test('v2/js/notes-ia.js ne dit pas le faux (la marque douleur n’existe plus : la phrase n’y est plus requise)', () => {
    expect(lire('v2/js/notes-ia.js')).not.toMatch(faux);
  });
});
