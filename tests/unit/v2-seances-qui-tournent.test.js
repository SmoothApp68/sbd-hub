/** Un carnet importé dont les séances tournent (A / B sur trois jours) : l'aperçu ne dit plus qu'il en manque, et l'accueil propose celle qui suit d'habitude. */
'use strict';
require('../../v2/js/modele.js');
require('../../v2/js/semaine.js');
require('../../v2/js/moteur.js');
const Routines = require('../../v2/js/routines.js');
const Generateur = require('../../v2/js/generateur.js');

const seance = (nom, parSemaine, cochee) => ({ nom, cochee: cochee !== false, par_semaine: parSemaine, exercices: [] });

describe('le rythme de ses séances', () => {
  test('A et B, une fois et demie chacune : trois séances par semaine', () => {
    expect(Generateur.rythmeDe([seance('A', 1.5), seance('B', 1.5)])).toBe(3);
  });
  test('une séance décochée (elle ne se fait plus) ne compte pas', () => {
    expect(Generateur.rythmeDe([seance('A', 1.5), seance('B', 1.5, false)])).toBe(2);
  });
});

describe('la phrase', () => {
  const dit = (n, montrees, garder, faites) => Generateur.nombreDeSeances(3, ['A', 'B', 'C', 'D'].slice(0, n), montrees, garder, false, faites);
  test('elles tournent : le programme neuf d’abord, sans dire qu’il en manque ; les siennes à un toucher', () => {
    expect(dit(2, ['Jour A', 'Jour B', 'Jour C'], false, 3).phrase).toBe('Tu fais 2 séances qui tournent. Je t’en construis 3 différentes.');
    expect(dit(1, ['Jour A', 'Jour B', 'Jour C'], false, 3).phrase).toBe('Tu refais la même séance. Je t’en construis 3 différentes.');
    expect(dit(2, ['A', 'B'], true, 3)).toEqual({ phrase: 'Tes 2 séances tournent sur tes 3 jours : je les garde.', bouton: 'Construire 3 séances' });
    expect(dit(2, ['Jour A', 'Jour B', 'Jour C'], false, 3).bouton).toBe('Garder mes 2 séances');
  });
  test('elles ne remplissent pas ses jours : la phrase d’avant', () => {
    expect(dit(2, ['Jour A', 'Jour B', 'Jour C'], false, 2).phrase).toContain('je n’en lis que 2');
  });
  test('une seule séance reconnue : au singulier', () => {
    expect(dit(1, ['Jour A', 'Jour B', 'Jour C'], false, 1).phrase).toBe('Tu as choisi 3 séances et je n’en lis qu’une qui revient chez toi : j’en construis 3.');
  });
  test('quatre séances sur trois jours tournent : « chaque semaine » serait faux', () => {
    expect(dit(4, ['A', 'B', 'C', 'D'], false, 3)).toEqual({ phrase: 'Tes 4 séances tournent sur tes 3 jours : je les garde.', bouton: null });
    expect(dit(4, ['A', 'B', 'C', 'D'], false, 4).phrase).toContain('reviennent chaque semaine');
  });
});

describe('la première séance proposée après un import', () => {
  const R = (id, slugs) => ({ id, nom: id, dossier: 'Mon programme', rang: 1, exercices: slugs.map((s) => ({ exercise_slug: s })) });
  const A = R('A', ['squat', 'couche', 'rowing']), B = R('B', ['squat', 'militaire', 'souleve']), BRAS = R('Bras', ['curl', 'corde']);
  const fait = (suite) => suite.map((r, i) => ({ debut: new Date(2026, 0, 1 + i * 2).toISOString(), signature: Object.fromEntries(r.exercices.map((x) => [x.exercise_slug, true])) }));
  const suivante = (routines, suite) => Routines.routineSuivante(routines.map((r, i) => Object.assign({}, r, { rang: i + 1 })), [], ['Mon programme'], () => fait(suite)).routine.id;
  test('A et B alternées, finies par B : A, jamais celle qu’elle vient de faire', () => {
    expect(suivante([B, A], [A, B, A, B, A, B, A, B])).toBe('A');
  });
  test('une séance peu faite ne passe pas devant celle qui suit d’habitude', () => {
    expect(suivante([BRAS, B, A], [BRAS, BRAS, BRAS, BRAS, A, B, A, B, A, B, A, B])).toBe('A');
  });
  test('un programme neuf (une de ses séances jamais faite avant) commence par sa première', () => {
    expect(suivante([R('Jour A', ['squat', 'couche', 'curl']), R('Jour B', ['souleve', 'militaire', 'squat']), R('Jour C', ['presse', 'dips'])], [A, B, A, B, A, B, A, B, A])).toBe('Jour A');
  });
  test('dernière séance inconnue du dossier, ou vue trop peu : la première du dossier', () => {
    expect(suivante([B, A], [A, B, A, B, A, B, A, B, BRAS])).toBe('B');
    expect(suivante([B, A], [A, B, A, B])).toBe('B');
  });
  test('une séance faite d’une routine : ses séances d’avant ne sont pas relues', () => {
    const lues = jest.fn(() => []);
    expect(Routines.routineSuivante([B, A], [{ routine_id: 'B', debut: '2026-02-01T10:00:00Z' }], ['Mon programme'], lues).routine.id).toBe('A');
    expect(lues).not.toHaveBeenCalled();
  });
});
