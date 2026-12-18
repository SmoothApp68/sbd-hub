/** @jest-environment node */
//
// 18/12/2026 (décision d'Aurélien, MOTEUR « Delta du 18/12/2026 — les séries plus légères se proposent ») — le coach n'écrit plus aucun recul : il le PROPOSE
// (`Moteur.propositionDeReculs`), sur une barre, selon la fiche de spécialité et la population ; « Oui » réécrit l'exercice du brouillon (`Routines.passerEnReculs`),
// « Revenir à des séries égales » le rend (`Routines.revenirAuxSeriesEgales`).
global.self = global;
require('../../v2/js/modele.js');
require('../../v2/js/periode.js');
require('../../v2/js/palier.js');
require('../../v2/js/profil.js');
const M = require('../../v2/js/moteur.js');
const R = require('../../v2/js/routines.js');
const COUCHE = global.THModele.BARRES[1];

const serie = (type, reps) => ({ id: null, type_serie: type, reps, note: null, rpe: null, ressenti: null, validee_a: null });
const trois = (reps) => [serie('travail', reps), serie('travail', reps), serie('travail', reps)];
const base = (o) => Object.assign({ famille: COUCHE, series: trois(4), nom: 'le couché', objectif: 'les_deux', debutant: false, plus65: false }, o || {});

describe('la proposition : qui la reçoit, selon la fiche et la population', () => {
  test('Les deux, 3 × 4 au couché : proposée, 1 grosse série puis 2 séries à 8 reps (le haut de Mix), la reco « conseille »', () => {
    const p = M.propositionDeReculs(base());
    expect(p).toMatchObject({ etat: 'propose', series: 3, reculs: 2, reps: 4, repsReculs: 8, niveau: 'conseille' });
    expect(p.phrase).toBe('Sur le couché : 1 série lourde de 4, puis 2 séries de 8 reps avec moins de charge.');
    expect(p.reco).toMatch(/choix courant/);
    expect(p.aucunGain).toMatch(/Rien ne montre/);
  });
  test('la grosse série en Mix (6 reps) : les séries légères au haut d’Hypertrophie (12)', () => {
    expect(M.propositionDeReculs(base({ series: trois(6) })).repsReculs).toBe(12);
  });
  test('jamais en Hypertrophie ni au-delà, jamais sous trois séries, jamais sans barre', () => {
    expect(M.propositionDeReculs(base({ series: trois(10) }))).toBeNull();
    expect(M.propositionDeReculs(base({ series: [serie('travail', 4), serie('travail', 4)] }))).toBeNull();
    expect(M.propositionDeReculs(base({ famille: null }))).toBeNull();
  });
  test('jamais pour Force, Forme, sans objectif, ni pour un débutant ou 65 ans et plus', () => {
    ['force', 'forme', null, 'sans_reponse'].forEach((objectif) => expect(M.propositionDeReculs(base({ objectif }))).toBeNull());
    expect(M.propositionDeReculs(base({ debutant: true }))).toBeNull();
    expect(M.propositionDeReculs(base({ plus65: true }))).toBeNull();
  });
  test('Muscle et Calisthénie : seulement si Force est gardée en entretien, la reco dit que les séries égales restent la base', () => {
    ['muscle', 'calisthenie'].forEach((objectif) => {
      expect(M.propositionDeReculs(base({ objectif }))).toBeNull();
      const p = M.propositionDeReculs(base({ objectif, objectifsEntretien: ['force'] }));
      expect(p.niveau).toBe('possible');
      expect(p.reco).toMatch(/séries égales restent la base/);
    });
  });
  test('des reculs déjà là : l’état « en place » propose le retour, jamais un second « Oui »', () => {
    const p = M.propositionDeReculs(base({ series: [serie('travail', 4), serie('recul', 8), serie('recul', 8)] }));
    expect(p).toMatchObject({ etat: 'en_place', reculs: 2, oui: null, retour: 'Revenir à 3 séries égales' });
  });
});

describe('les gestes du brouillon', () => {
  const exo = { exercise_slug: 'developpe_couche_barre', series: trois(4) };
  test('« Oui » : la première série reste la grosse série, les suivantes sont des reculs à 8 reps ; l’original est intact', () => {
    const e = R.passerEnReculs(exo, 8);
    expect(e.series.map((s) => [s.type_serie, s.reps])).toEqual([['travail', 4], ['recul', 8], ['recul', 8]]);
    expect(exo.series.every((s) => s.type_serie === 'travail')).toBe(true);
  });
  test('deux fois de suite, ou sous trois séries : rien (null)', () => {
    expect(R.passerEnReculs(R.passerEnReculs(exo, 8), 8)).toBeNull();
    expect(R.passerEnReculs({ series: [serie('travail', 4), serie('travail', 4)] }, 8)).toBeNull();
  });
  test('« Revenir à des séries égales » rend exactement les séries d’avant', () => {
    const e = R.revenirAuxSeriesEgales(R.passerEnReculs(exo, 8));
    expect(e.series.map((s) => [s.type_serie, s.reps])).toEqual([['travail', 4], ['travail', 4], ['travail', 4]]);
    expect(R.revenirAuxSeriesEgales(exo)).toBeNull();
  });
});
