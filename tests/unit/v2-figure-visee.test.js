'use strict';
// 14/12/2026 — LA FIGURE VISÉE (tranche A) : une colonne facultative `profiles.figure_visee` (text NULL), écrite à UN toucher depuis « Parler au
// coach », retirée par `null`. Rien dans le programme ne la lit encore (tranche B).
const fs = require('fs');
const path = require('path');
const Profil = require('../../v2/js/profil.js');
const racine = path.join(__dirname, '..', '..', 'v2', 'js');
const lire = (f) => fs.readFileSync(path.join(racine, f), 'utf8');

describe('figure visée : profil', () => {
  test('un slug valide part, null la retire, le reste ne part pas', () => {
    expect(Profil.champsEcrits({ figure_visee: 'muscle_up' })).toEqual({ figure_visee: 'muscle_up' });
    expect(Profil.champsEcrits({ figure_visee: null })).toEqual({ figure_visee: null });
    expect(Profil.champsEcrits({ figure_visee: 'Muscle Up; drop' })).not.toHaveProperty('figure_visee');
    expect(Profil.champsEcrits({ figure_visee: 12 })).not.toHaveProperty('figure_visee');
    expect(Profil.champsEcrits({ figure_visee: '' })).not.toHaveProperty('figure_visee');
  });
  test('l’accesseur lit un slug, sinon null', () => {
    expect(Profil.figureViseeDe({ figure_visee: 'front_lever' })).toBe('front_lever');
    expect(Profil.figureViseeDe({ figure_visee: 'x y' })).toBeNull();
    expect(Profil.figureViseeDe(null)).toBeNull();
    expect(Profil.figureViseeDe({})).toBeNull();
  });
  test('la colonne est facultative en lecture et en écriture', () => {
    const d = lire('donnees.js');
    expect(d).toMatch(/'figure_visee, ' +/);
    expect(d).toMatch(/COLONNES_FACULTATIVES = \[[^\]]*'figure_visee'/);
  });
});

describe('figure visée : la carte du chat', () => {
  const Parler = require('../../v2/js/parler.js');
  const Modele = require('../../v2/js/modele.js');
  const index = { muscle_up: { slug: 'muscle_up', nom: 'Muscle-Up', echelle: 'muscle_up', echelle_rang: 4, mesure: 'reps' } };
  const ouEnEst = (cle) => Modele.ouEnEstPourFigure(index, cle, () => null);
  const ctx = (extra) => Object.assign({ ouEnEst, jourEnTexte: String }, extra);
  const rep = { intention: 'competence', cle: 'muscle_up' };
  test('la carte propose d’en faire sa priorité ; déjà choisie, le bouton le dit ; à 65 ans et plus, aucun bouton', () => {
    const a = Parler.actionDe(rep, ctx({ figureVisee: null }));
    expect(a.echelles.viser).toEqual({ cle: 'muscle_up', libelle: 'En faire ma priorité' });
    expect(a.puce).toBeNull();
    expect(Parler.actionDe(rep, ctx({ figureVisee: 'muscle_up' })).echelles.viser.libelle).toBe('Ma priorité');
    expect(Parler.actionDe(rep, ctx({ figureVisee: null, muet: true })).echelles.viser).toBeNull();
  });
  // 26/12/2026 — le chat n'écrit plus la figure : il ouvre l'écran « Ma priorité », cochée, et « Valider » montre l'avant / après.
  test('⚠️ DISCRIMINANT — le bouton ouvre « Ma priorité », il n’écrit rien', () => {
    const app = lire('app.js');
    expect(app).not.toMatch(/viserLaFigure|poserProfil\(\{ figure_visee/);
    expect(app).toMatch(/x\.surViser = function \(\) \{ ouvrirPrioritesProfil\(\{ cle: b\.echelles\.viser\.cle \}\); \}/);
    expect(lire('rendu.js')).toMatch(/addEventListener\('click', b\.surViser\)/);
  });
});
