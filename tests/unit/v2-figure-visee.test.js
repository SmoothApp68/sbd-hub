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
  test('la carte porte « viser », non visée au départ', () => {
    const a = Parler.actionDe(rep, ctx({ figureVisee: null }));
    expect(a.echelles.viser).toEqual({ cle: 'muscle_up', vise: false, libelle: 'Viser le muscle-up' });
    expect(a.puce).toBeNull();
  });
  test('déjà visée : le bouton propose de retirer', () => {
    const a = Parler.actionDe(rep, ctx({ figureVisee: 'muscle_up' }));
    expect(a.echelles.viser.vise).toBe(true);
  });
  test('l’app n’écrit que par le toucher, et par poserProfil', () => {
    const app = lire('app.js');
    const f = app.slice(app.indexOf('function viserLaFigure'), app.indexOf('function rendreParlerEcran'));
    expect(f).toMatch(/poserProfil\(\{ figure_visee: vise \}\)/);
    expect(app).toMatch(/x\.surViser = function/);
    expect(lire('rendu.js')).toMatch(/addEventListener\('click', b\.surViser\)/);
  });
});
