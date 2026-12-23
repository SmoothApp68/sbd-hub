/** @jest-environment node */
//
// 60-5 — LE BOUTON PRINCIPAL DE L'APERÇU EST À L'AMBRE DE LA FORGE (constat d'Aurélien, sur téléphone : « Créer ces N
// routines » passait inaperçu).
//
// LA CAUSE : le bouton porte `.principal` (l'ambre, les capitales condensées), mais il vit dans un `.feuille-menu`, dont
// la règle des lignes de menu (fond transparent, texte à gauche, police héritée) est PLUS SPÉCIFIQUE que `.principal`.
// 23/12/2026 (revue des écrans) : corrigé à la racine. La règle du menu ne vise plus que ce qui n'est PAS une action
// principale ; la règle particulière de ce seul bouton est supprimée, et toutes les feuilles en profitent.
//
// Le style CALCULÉ, la couleur réelle et le contraste mesuré dans la page se prouvent au banc (`seance-ecran.js`,
// « [R60] G »). Ici : le menu n'aplatit plus une action principale, `.principal` ne parle que par les jetons, et l'état
// « Création… » reste lisible.

const fs = require('fs');
const path = require('path');

const CSS = fs.readFileSync(path.join(__dirname, '../../v2/styles.css'), 'utf8');
const regle = (selecteur) => {
  const i = CSS.indexOf(selecteur + '{');
  if (i < 0) return null;
  return CSS.slice(i + selecteur.length + 1, CSS.indexOf('}', i));
};

const lum = (hex) => {
  const [r, g, b] = [1, 3, 5].map((k) => parseInt(hex.slice(k, k + 2), 16) / 255)
    .map((c) => (c <= 0.03928 ? c / 12.92 : Math.pow((c + 0.055) / 1.055, 2.4)));
  return 0.2126 * r + 0.7152 * g + 0.0722 * b;
};
const contraste = (a, b) => (Math.max(lum(a), lum(b)) + 0.05) / (Math.min(lum(a), lum(b)) + 0.05);
const jeton = (nom) => new RegExp('--' + nom + ':\\s*(#[0-9a-fA-F]{6})').exec(CSS)[1];

describe('« Créer ces N routines » : l’ambre de la forge, par les jetons', () => {
  // `.principal` se dit en trois règles (la forme, l'ambre, la police des titres) : on les lit ensemble.
  const PRINCIPAL = [...CSS.matchAll(/(^|\n)\.principal(?:,[^{]*)?\{([^}]*)\}/g)].map((m) => m[2]).join(';');

  test('⚠️ DISCRIMINANT — aucune règle du menu ne redessine une action principale', () => {
    expect(CSS).toContain('.feuille-menu button:where(:not(.principal)){width:100%;text-align:left');
    expect(CSS).toContain('.feuille-menu button.inerte:where(:not(.principal)){opacity:.38}');
    expect(CSS).not.toMatch(/\.feuille-menu button(\.inerte)?\{/);
  });

  test('`.principal` : fond `--accent`, texte `--sur-accent`, capitales condensées, 44 px au moins — par les jetons', () => {
    expect(PRINCIPAL).toContain('background:var(--accent)');
    expect(PRINCIPAL).toContain('color:var(--sur-accent)');
    expect(PRINCIPAL).toContain('min-height:44px');
    expect(PRINCIPAL).toContain('font-family:var(--pile-c)');
    expect(PRINCIPAL).toContain('text-transform:uppercase');
    expect(PRINCIPAL).not.toMatch(/#[0-9a-fA-F]{3,8}\b|rgba?\(/);
  });

  test('plus aucune règle particulière pour ce bouton', () => {
    expect(CSS).not.toContain('apercu-creer');
  });

  test('le contraste du texte sur l’ambre est d’au moins 4,5:1 — les jetons eux-mêmes', () => {
    expect(contraste(jeton('sur-accent'), jeton('accent'))).toBeGreaterThanOrEqual(4.5);
  });

  test('« Création… » (désactivé) reste lisible : l’opacité de `.principal:disabled` tient 4,5:1 sur les panneaux et sur le fond', () => {
    const a = Number(/opacity:(\.\d+)/.exec(regle('.principal:disabled'))[1]);
    ['panneau', 'panneau-2', 'fond'].forEach((f) => {
      const fond = jeton(f);
      const m = (fg) => '#' + [1, 3, 5].map((k) => Math.round(a * parseInt(fg.slice(k, k + 2), 16) + (1 - a) * parseInt(fond.slice(k, k + 2), 16))
        .toString(16).padStart(2, '0')).join('');
      expect(contraste(m(jeton('sur-accent')), m(jeton('accent')))).toBeGreaterThanOrEqual(4.5);
    });
  });

  test('(revue 60-5) « Valider » d’une feuille de saisie a un état désactivé visible (il attend la vérification du pseudo)', () => {
    const r = regle('.feuille-pied .pri:disabled');
    expect(r).not.toBeNull();
    expect(r).toContain('opacity:.6');
    expect(r).not.toMatch(/#[0-9a-fA-F]{3,8}\b|rgba?\(/);
  });

  test('le bouton du rendu porte bien les deux classes (`principal apercu-creer`) dans un `.feuille-menu`', () => {
    const RENDU = fs.readFileSync(path.join(__dirname, '../../v2/js/rendu.js'), 'utf8');
    expect(RENDU).toMatch(/classe: 'principal apercu-creer'/);
  });
});
