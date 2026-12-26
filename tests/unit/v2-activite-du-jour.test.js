//
// Un sport, un cours ou des étirements notés ne sont pas la séance du jour (26/12/2026, v2-atelier/specs/deltas/2026-12-26-une-activite-n-est-pas-la-seance-du-jour.md).
//
// Environnement jsdom (PAS de docblock `node`) : `rendu.js` se termine par `this`.
const Modele = require('../../v2/js/modele.js');
require('../../v2/js/semaine.js');
require('../../v2/js/moteur.js');
const Faits = require('../../v2/js/faits.js');
const Deraille = require('../../v2/js/deraille.js');
const Routines = require('../../v2/js/routines.js');
const fs = require('fs');

const JOUR = '2026-10-21';   // un mercredi
const CAT = {
  football: { slug: 'football', nature: 'cardio', mesure: 'temps', hors_salle: true, muscles_primaires: [] },
  tapis: { slug: 'tapis', nature: 'cardio', mesure: 'distance_temps', muscles_primaires: [] },
  yoga: { slug: 'yoga', nature: 'mobilite', mesure: 'temps', famille: 'conditionnement', muscles_primaires: [] },
  etirement: { slug: 'etirement', nature: 'mobilite', mesure: 'temps', famille: 'etirement', muscles_primaires: ['ischio_jambiers'] },
  squat: { slug: 'squat', nature: 'force', mesure: 'charge_reps', muscles_primaires: ['quadriceps'] },
  planche: { slug: 'planche', nature: 'habilete', mesure: 'temps', muscles_primaires: ['deltoide_anterieur'] }
};
const seance = (id, plus) => Object.assign({ id, debut: JOUR + 'T08:00:00', statut: 'terminee', routine_id: null }, plus);
const corpus = (seances, slugs) => {
  const series = seances.reduce((l, s) => l.concat((slugs[s.id] || []).map((x, i) => ({ id: s.id + i, session_id: s.id, exercise_slug: x, type_serie: 'travail', duree_s: 600, reps: 8, charge_kg: 60 }))), []);
  return { seances, series, exercices: Object.values(CAT), catalogue: () => CAT, seriesDe: (id) => series.filter((x) => x.session_id === id) };
};
const compte = (slugs, plus) => { const s = seance('a', plus); return Faits.creer().seancesDEntrainement(corpus([s], { a: slugs })).length === 1; };

describe('les séances d’entraînement (`faits.seancesDEntrainement`)', () => {
  test.each([['football'], ['tapis'], ['yoga'], ['etirement']])('%s seul : ce n’en est pas une', (slug) => { expect(compte([slug])).toBe(false); });
  test('une série de force ou une figure suffit, même après un tapis', () => {
    expect(compte(['squat'])).toBe(true);
    expect(compte(['planche'])).toBe(true);
    expect(compte(['tapis', 'squat'])).toBe(true);
  });
  test('la séance du programme en est toujours une, cardio compris ; ce qu’on ne sait pas aussi', () => {
    expect(compte(['tapis'], { routine_id: 'r' })).toBe(true);
    expect(compte([])).toBe(true);
    expect(compte(['un-slug-inconnu'])).toBe(true);
  });
  test('la mémoire suit les données : la même séance, une fois sa série de squat arrivée', () => {
    const F = Faits.creer(), s = [seance('a')];
    expect(F.seancesDEntrainement(corpus(s, { a: ['yoga'] }))).toHaveLength(0);
    expect(F.seancesDEntrainement(corpus(s, { a: ['yoga', 'squat'] }))).toHaveLength(1);
  });
});

describe('la séance du jour, la semaine, le choix qui s’annule', () => {
  const R = { id: 'r', nom: 'Bas', archivee_a: null, dossier: null, exercices: [] };
  const etat = { lundi: '2026-10-19', planning: [{ routine: 'r', jour: 3 }] };
  const duJour = (slugs) => { const c = corpus([seance('a')], { a: slugs }); return Deraille.routineDuJour(etat, [R], Faits.creer().seancesDEntrainement(c), JOUR); };
  test('DISCRIMINANT — la routine placée aujourd’hui reste celle du jour après un football ; plus après un squat', () => {
    expect(duJour(['football'])).toBe('r');
    expect(duJour(['squat'])).toBeNull();
  });
  test('des étirements la veille ne « fatiguent » pas les ischios de la semaine, et un sport ne bloque pas « Annuler »', () => {
    const F = Faits.creer();
    expect(F.semaineDuProgramme(corpus([seance('a')], { a: ['etirement'] }), JOUR, null).seances).toEqual([]);
    expect(F.semaineDuProgramme(corpus([seance('a')], { a: ['squat'] }), JOUR, null).seances).toHaveLength(1);
  });
  test('app.js ne demande jamais « la séance du jour est-elle faite » sur toutes les séances', () => {
    const app = fs.readFileSync(require('path').join(__dirname, '../../v2/js/app.js'), 'utf8');
    const appels = app.match(/Deraille\.seanceFaiteLe\([^,]*/g);
    expect(appels.length).toBeGreaterThan(0);
    appels.forEach((a) => expect(a).toContain('faits.seancesDEntrainement(corpus())'));
  });
});
