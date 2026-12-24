/** @jest-environment node */
// M57 (24/12/2026) — l'accueil propose ce que la question ouverte de la semaine met en avant.
process.env.TZ = 'Europe/Paris';
['modele', 'palier', 'profil', 'semaine', 'moteur', 'generateur'].forEach((f) => require('../../v2/js/' + f + '.js'));
const D = require('../../v2/js/deraille.js');

const ex = (slug) => ({ exercise_slug: slug, repos_cible_s: 120, series: [1, 2, 3].map(() => ({ type_serie: 'travail', reps: 6 })) });
const CAT = {
  couche: { nom: 'Couché', muscles_primaires: ['pectoraux'] }, squat: { nom: 'Squat', muscles_primaires: ['quadriceps'] },
  rowing: { nom: 'Rowing', muscles_primaires: ['grand_dorsal'] }
};
const routines = [{ id: 'push', nom: 'Push', jours: [1, 5], exercices: [ex('couche')] }, { id: 'jambes', nom: 'Jambes', jours: [2, 6], exercices: [ex('squat')] },
  { id: 'pull', nom: 'Pull', jours: [3], exercices: [ex('rowing')] }];
const carte = (jour) => D.semaineQuiDeraille({ jour, catalogue: CAT, routines, seances: [], volume: {}, etat: null });

test('deux séances sautées, la suite se décale : la proposée est la manquée de la question', () => {
  const c = carte('2026-10-14');
  expect(c.choix.filter((x) => x.avant)[0].cle).toBe('decaler');
  expect(D.routineProposee(c)).toBe(c.manquee.routine);
});
test('autre choix mis en avant, ou fin de semaine : la séance prévue ce jour-là reste', () => {
  const c = carte('2026-10-14');
  const autre = Object.assign({}, c, { choix: c.choix.map((x) => Object.assign({}, x, { avant: x.cle === 'repartir' })) });
  expect(D.routineProposee(autre)).toBe('pull');
  expect(D.routineProposee(Object.assign({}, c, { choix: [{ cle: 'ajouter' }] }))).toBe('pull');
});
test('pas de question, ou aucun jour prévu : rien, la rotation décide', () => {
  expect(D.routineProposee(null)).toBeNull();
  expect(D.routineProposee({ choix: [], duJour: null })).toBeNull();
});
