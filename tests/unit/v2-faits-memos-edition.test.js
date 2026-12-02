/** @jest-environment node */
//
// D4 (02/12/2026) — LES MÉMOS DE `faits.js` SUIVENT UNE ÉDITION.
//
// Une séance passée corrigée (une charge, un exercice remplacé) RÉASSIGNE `c.series` / `c.seances` (jamais de
// modification en place) : la clé des mémos porte la RÉFÉRENCE de ces tableaux, comme celle du catalogue. Avant :
// la clé n'était que « nombre de séances | nombre de séries » — une correction à comptes égaux laissait la courbe,
// les records, la liste des exercices faits sur l'ancienne valeur. Témoin : sans correction, le mémo sert.

process.env.TZ = 'Europe/Paris';

global.self = global;
const Modele = require('../../v2/js/modele.js');
require('../../v2/js/semaine.js');
require('../../v2/js/bilan.js');
require('../../v2/js/profil.js');
require('../../v2/js/palier.js');
require('../../v2/js/moteur.js');
require('../../v2/js/seance.js');
require('../../v2/js/periode.js');
const Faits = require('../../v2/js/faits.js');

const EXOS = [
  { slug: 'dc', nom: 'dc', equipement: 'barre', mesure: 'charge_reps', muscles_primaires: ['pectoraux'], muscles_secondaires: [] },
  { slug: 'dev_incline', nom: 'incl', equipement: 'barre', mesure: 'charge_reps', muscles_primaires: ['pectoraux'], muscles_secondaires: [] },
];
function etat(slug, kg) {
  const seances = [
    { id: 's2', debut: '2026-11-10T10:00:00Z', fin: '2026-11-10T11:00:00Z' },
    { id: 's1', debut: '2026-11-03T10:00:00Z', fin: '2026-11-03T11:00:00Z' },
  ];
  const series = [
    { id: 'a1', session_id: 's1', exercise_slug: 'dc', type_serie: 'travail', charge_kg: 90, reps: 5, rang: 1 },
    { id: 'b1', session_id: 's2', exercise_slug: slug, type_serie: 'travail', charge_kg: kg, reps: 5, rang: 1 },
  ];
  return { seances, series };
}
function corpusDe(e) {
  const par = new Map();
  e.series.forEach((s) => { const l = par.get(s.session_id); if (l) l.push(s); else par.set(s.session_id, [s]); });
  const index = Modele.indexerExercices(EXOS);
  return { seances: e.seances, series: e.series, exercices: EXOS, seriesDe: (id) => par.get(id) || [], catalogue: () => index };
}
const lire = (F, c) => ({
  seancesDe: F.seancesDuSlug(c, 'dc').map((s) => s.series.map((x) => x.charge_kg).join()).join('/'),
  parExo: F.seancesParExercice(c),
  faites: F.exercicesFaitsParSeance(c).map((s) => s.slugs.join()).join('/'),
});

test('une charge corrigée (100 → 110 kg) à comptes égaux : les mémos suivent', () => {
  const F = Faits.creer();
  const avant = corpusDe(etat('dc', 100));
  expect(lire(F, avant).seancesDe).toBe('100/90');
  const apres = corpusDe(etat('dc', 110)); // l'Édition réassigne les tableaux
  expect(lire(F, apres).seancesDe).toBe('110/90');
});

test('un exercice remplacé à comptes égaux : le slug, la liste des faits et le compte suivent', () => {
  const F = Faits.creer();
  const avant = corpusDe(etat('dc', 100));
  expect(lire(F, avant).faites).toBe('dc/dc');
  expect(lire(F, avant).parExo).toEqual({ dc: 2 });
  const apres = corpusDe(etat('dev_incline', 100));
  const l = lire(F, apres);
  expect(l.faites).toBe('dev_incline/dc');
  expect(l.parExo).toEqual({ dev_incline: 1, dc: 1 });
  expect(F.seancesDuSlug(apres, 'dev_incline').length).toBeGreaterThan(0);
});

test('témoin : sans Édition, le mémo sert (même objet rendu)', () => {
  const F = Faits.creer();
  const c = corpusDe(etat('dc', 100));
  expect(F.seancesParExercice(c)).toBe(F.seancesParExercice(c));
  expect(F.exercicesFaitsParSeance(c)).toBe(F.exercicesFaitsParSeance(c));
  expect(F.seancesDuSlug(c, 'dc')).toBe(F.seancesDuSlug(c, 'dc'));
  // un corpus rendu par une nouvelle lecture des MÊMES tableaux garde le mémo
  const bis = Object.assign({}, c);
  expect(F.seancesParExercice(bis)).toBe(F.seancesParExercice(c));
});

test('le record et le bilan suivent aussi', () => {
  const F = Faits.creer();
  const rec = (c) => JSON.stringify(F.dernierRecord(c));
  const avant = rec(corpusDe(etat('dc', 100)));
  const apres = rec(corpusDe(etat('dc', 110)));
  expect(apres).not.toBe(avant);
});

test('seules les séries sont réassignées (les séances gardent leur référence) : les mémos suivent', () => {
  const F = Faits.creer();
  const e = etat('dc', 100);
  expect(lire(F, corpusDe(e)).seancesDe).toBe('100/90');
  const e2 = { seances: e.seances, series: e.series.map((s) => (s.id === 'b1' ? Object.assign({}, s, { charge_kg: 110 }) : s)) };
  expect(lire(F, corpusDe(e2)).seancesDe).toBe('110/90');
});
