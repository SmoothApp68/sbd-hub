// « Écrire à l'équipe » (18/12/2026) : le module pur, la feuille et les deux portes (Profil › À propos, tête du Profil en bêta).
const R = require('../../v2/js/retours.js');
const fs = require('fs');
const path = require('path');

function stockage() {
  const m = {};
  return { getItem: (k) => (k in m ? m[k] : null), setItem: (k, v) => { m[k] = String(v); }, removeItem: (k) => { delete m[k]; } };
}

describe('THRetours — la ligne à écrire', () => {
  test('catégorie connue et texte non vide, texte rogné et coupé à 2000', () => {
    expect(R.ligne('bug', '  ça plante  ', 'seance', 'abc')).toEqual({ categorie: 'bug', texte: 'ça plante', ecran: 'seance', version: 'abc' });
    expect(R.ligne('idee', 'x'.repeat(3000)).texte.length).toBe(2000);
  });
  test('refuse une catégorie inconnue ou un texte vide', () => {
    expect(R.ligne('insulte', 'a')).toBeNull();
    expect(R.ligne('bug', '   ')).toBeNull();
    expect(R.ligne(null, 'a')).toBeNull();
  });
  test('les catégories sont celles que la base accepte (migration v2_161)', () => {
    const sql = fs.readFileSync(path.join(__dirname, '../../v2-atelier/migrations-proposees/v2_161-erreurs-et-retours-testeurs.sql'), 'utf8');
    R.CATEGORIES.forEach((c) => expect(sql).toContain("'" + c.cle + "'"));
    expect(R.LONGUEUR_MAX).toBe(2000);
  });
});

describe('THRetours — le brouillon et le plafond du jour', () => {
  test('le brouillon survit jusqu’à l’effacement', () => {
    const s = stockage();
    expect(R.lireBrouillon(s)).toEqual({ categorie: null, texte: '' });
    R.ecrireBrouillon(s, { categorie: 'bug', texte: 'début' });
    expect(R.lireBrouillon(s)).toEqual({ categorie: 'bug', texte: 'début' });
    R.effacerBrouillon(s);
    expect(R.lireBrouillon(s)).toEqual({ categorie: null, texte: '' });
  });
  test('un brouillon abîmé ne casse rien', () => {
    const s = stockage(); s.setItem(R.CLE_BROUILLON, '{pas du json');
    expect(R.lireBrouillon(s)).toEqual({ categorie: null, texte: '' });
  });
  test('le plafond est dit à 10 envois sur 24 h glissantes', () => {
    const s = stockage(); const t0 = 1000000000000;
    for (let i = 0; i < R.PAR_JOUR - 1; i++) R.noterEnvoi(s, t0 + i);
    expect(R.plafondAtteint(s, t0 + 100)).toBe(false);
    R.noterEnvoi(s, t0 + 50);
    expect(R.plafondAtteint(s, t0 + 100)).toBe(true);
    expect(R.plafondAtteint(s, t0 + 25 * 3600 * 1000)).toBe(false);
  });
  test('le plafond du module est celui de la base', () => {
    const sql = fs.readFileSync(path.join(__dirname, '../../v2-atelier/migrations-proposees/v2_161-erreurs-et-retours-testeurs.sql'), 'utf8');
    expect(sql).toMatch(new RegExp('>= ' + R.PAR_JOUR + ' THEN'));
  });
});

describe('la feuille et les portes', () => {
  const app = fs.readFileSync(path.join(__dirname, '../../v2/js/app.js'), 'utf8');
  test('une seule feuille, deux portes : la tête du Profil (bêta) et À propos', () => {
    expect((app.match(/function ouvrirEcrireALEquipe/g) || []).length).toBe(1);
    expect((app.match(/surChoix: ouvrirEcrireALEquipe/g) || []).length).toBe(2);
    expect(app).toMatch(/function ligneEcrireALEquipeEnTete\(\) \{\s+if \(!\(racine\.THConfig && racine\.THConfig\.BETA_OUVERTE\)\) return null;/);
    expect(app).toMatch(/ecrire: ligneEcrireALEquipeEnTete\(\)/);
  });
  test('la feuille renvoie vers « Signaler » et dit ce qui est joint', () => {
    expect(R.PHRASES.signaler).toMatch(/Signaler/);
    expect(R.PHRASES.joint).toMatch(/santé/);
  });
});

describe('la feuille : « Envoyer » suit ce qui est tapé', () => {
  require('../../v2/js/modele.js');
  require('../../v2/js/rendu.js');
  function feuille(choisie, texte) {
    const cible = document.createElement('div');
    window.THRendu.rendreFeuilleRetour(cible, {
      phrases: R.PHRASES, categories: R.CATEGORIES, choisie, texte, etat: 'saisie', message: null,
      surChoisir() {}, surTexte() {}, surEnvoyer() {}
    });
    return cible;
  }
  test('catégorie choisie PUIS texte tapé : le bouton s’allume sans redessiner', () => {
    const c = feuille('bug', '');
    const bouton = c.querySelector('#retour-envoyer'), champ = c.querySelector('#retour-texte');
    expect(bouton.disabled).toBe(true);
    champ.value = 'ça plante'; champ.dispatchEvent(new window.Event('input'));
    expect(bouton.disabled).toBe(false);
    champ.value = '   '; champ.dispatchEvent(new window.Event('input'));
    expect(bouton.disabled).toBe(true);
  });
  test('L41 — après l’envoi : la phrase seule, « Fermer » est celui de la feuille commune', () => {
    const cible = document.createElement('div');
    window.THRendu.rendreFeuilleRetour(cible, { phrases: R.PHRASES, categories: R.CATEGORIES, etat: 'envoye' });
    expect(cible.querySelectorAll('button')).toHaveLength(0);
    expect(cible.textContent).toContain('Tu peux continuer.');
  });
  test('sans catégorie, le bouton reste éteint même avec du texte', () => {
    const c = feuille(null, 'bonjour');
    expect(c.querySelector('#retour-envoyer').disabled).toBe(true);
  });
  test('brouillon repris : texte et catégorie présents, bouton allumé', () => {
    expect(feuille('idee', 'une idée').querySelector('#retour-envoyer').disabled).toBe(false);
  });
});
