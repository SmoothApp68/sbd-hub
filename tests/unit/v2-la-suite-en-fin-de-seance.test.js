/** @jest-environment node */
//
// 26/12/2026 — LA SÉANCE D'APRÈS, DITE À UN DÉBUTANT À LA FIN (specs/deltas/2026-12-26-la-suite-en-fin-de-seance.md).
global.self = global;
require('../../v2/js/modele.js');
const F = require('../../v2/js/fiches-machines.js');

const exo = (slug, neuf) => ({ slug, nom: slug.toUpperCase(), neuf: !!neuf });
const dire = (o, suite) => F.phraseDeLaSuite(Object.assign({ debutant: true, sansCoach: false, faits: ['a', 'b', 'c'], notes: [],
  suivante: Object.assign({ nom: 'Corps entier B', dejaFaite: false, exercices: [exo('a'), exo('b'), exo('c'), exo('x', true)] }, suite) }, o));

test('ce qui revient est nommé, avec « tes notes » seulement si un réglage est noté sur l’un d’eux', () => {
  expect(dire()).toBe('A, B et C reviennent dans Corps entier B.');
  expect(dire({ notes: ['b'] })).toBe('A, B et C reviennent dans Corps entier B, avec tes notes.');
  expect(dire({ notes: ['z'] })).toBe('A, B et C reviennent dans Corps entier B.');
});
test('⚠️ un exercice pas fait n’est jamais nommé, ni compté comme manquant', () => {
  expect(dire({ faits: ['b'] })).toBe('B revient dans Corps entier B.');
  expect(dire({ faits: [] })).toBe('Prochaine séance : Corps entier B. Un exercice nouveau.');
});
test('rien ne revient : la séance d’après, et combien d’exercices jamais faits', () => {
  expect(dire({}, { exercices: ['v', 'w', 'x', 'y', 'z'].map((s) => exo(s, true)) })).toBe('Prochaine séance : Corps entier B. Cinq exercices nouveaux.');
  expect(dire({}, { exercices: [exo('v'), exo('w')] })).toBe('Prochaine séance : Corps entier B.');
});
test('trois noms au plus ; deux modèles du même nom ne se disent qu’une fois', () => {
  const l = ['a', 'b', 'c', 'd', 'e'];
  expect(dire({ faits: l }, { exercices: l.map((s) => exo(s)) })).toBe('A, B, C et deux autres reviennent dans Corps entier B.');
  expect(dire({ faits: l }, { exercices: l.slice(0, 4).map((s) => exo(s)) })).toBe('A, B, C et un autre reviennent dans Corps entier B.');
  expect(dire({ faits: ['a', 'a2'] }, { exercices: [exo('a'), { slug: 'a2', nom: 'A' }] })).toBe('A revient dans Corps entier B.');
  // Un homonyme pas fait, placé avant, ne cache pas celui qui a été fait.
  expect(dire({ faits: ['a'] }, { exercices: [{ slug: 'a0', nom: 'A', neuf: true }, exo('a')] })).toBe('A revient dans Corps entier B.');
});
test('silence : pas débutant, coach muet, séance d’après déjà faite, aucune séance d’après', () => {
  expect(dire({ debutant: false })).toBeNull();
  expect(dire({ sansCoach: true })).toBeNull();
  expect(dire({}, { dejaFaite: true })).toBeNull();
  expect(dire({}, { exercices: [] })).toBeNull();
  expect(dire({ suivante: null })).toBeNull();
});
