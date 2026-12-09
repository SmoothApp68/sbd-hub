/** @jest-environment node */
//
// DÉCISION 165 (09/12/2026, MOTEUR §9.27 Placement, I289) — OÙ PLACER UN EXERCICE AJOUTÉ PAR UNE CARTE.
// (a) jamais une routine qui porte déjà le MOUVEMENT (le même exercice ou un frère, `Modele.freresDe`) ;
// (b) à égalité du côté, du muscle et de la fréquence : la routine la plus COURTE une fois l'ajout fait (`Moteur.dureeEstimee`) ;
// (c) la carte dit « +N min », par `Modele.dureeEnMinutes`, seulement si l'estimation est fiable.
// Chaque fixture déclenche vraiment le chemin qu'elle nomme (la routine « squat » est la plus fréquentée ET la première).

const H = require('./helpers-equilibres.js');
const { Eq, CAT: CAT0, routine } = H;
const M = require('../../v2/js/moteur.js');

const fiche = (nom, prim, schema, mouvement, equipement) => ({ nom, muscles_primaires: prim, muscles_secondaires: [], muscles_stabilisateurs: [],
  schema_mouvement: schema, mouvement, equipement });
const CAT = Object.assign({}, CAT0, {
  squat_frontal: fiche('Squat avant (barre)', ['quadriceps', 'fessiers'], 'accroupir', 'squat', 'barre'),
  presse: fiche('Presse à cuisses', ['quadriceps', 'fessiers'], 'accroupir', null, 'machine')
});

// Trois routines du bas. SQUAT : la plus fréquentée, la première, elle porte déjà du squat. LONGUE : 4 exercices. COURTE : 2.
const SQUAT = routine('r-sq', 'Bas squat', { squat_barre: 4, leg_curl: 2 });
const LONGUE = routine('r-lo', 'Bas long', { leg_extension: 4, leg_curl: 4, hip_thrust: 4, presse: 4 });
const COURTE = routine('r-co', 'Bas court', { leg_extension: 3, leg_curl: 2 });

const semaines = (parRoutine) => {
  const w = {};
  Object.keys(parRoutine).forEach((id) => { for (let i = 0; i < parRoutine[id]; i++) (w['L' + i] = w['L' + i] || { lundi: 'L' + i, seances: [] }).seances.push({ routine_id: id, lundi: 'L' + i }); });
  return Object.keys(w).map((k) => w[k]);
};
const prep = (routines, freq, cat) => ({
  e: { catalogue: cat || CAT, routines, seances: [{ id: 'x1', debut: '2026-10-01T10:00:00Z' }],
       series: [{ session_id: 'x1', exercise_slug: 'squat_frontal', type_serie: 'travail', reps: 8, charge_kg: 60 }] },
  cat: cat || CAT, semaines: semaines(freq)
});

describe('165 (a) — jamais une routine qui porte déjà le mouvement', () => {
  test('un squat avant ne va pas dans la routine qui a déjà un squat, même la plus fréquentée et la première', () => {
    const a = Eq.ajoutPropose(prep([SQUAT, LONGUE, COURTE], { 'r-sq': 4, 'r-lo': 3, 'r-co': 3 }), 'squat_frontal');
    expect(a.routine_id).not.toBe('r-sq');
  });
  test('le garde-fou est le frère (même `mouvement`), pas la ressemblance : la presse (autre mouvement) n’exclut pas la routine', () => {
    const a = Eq.ajoutPropose(prep([LONGUE], { 'r-lo': 3 }), 'squat_frontal');
    expect(a.routine_id).toBe('r-lo');
  });
  test('si toutes les routines du bon côté portent le mouvement : aucune proposition', () => {
    expect(Eq.ajoutPropose(prep([SQUAT], { 'r-sq': 4 }), 'squat_frontal')).toBeNull();
  });
  test('la fréquence (le 2ᵉ jour) garde son écartement, et le mouvement s’y ajoute', () => {
    const p = prep([SQUAT, COURTE], { 'r-sq': 4, 'r-co': 3 });
    // COURTE est écartée par `portent`, SQUAT par le mouvement : plus aucune routine.
    expect(Eq.ajoutPropose(p, 'squat_frontal', (r) => r.id === 'r-co')).toBeNull();
    expect(Eq.ajoutPropose(p, 'squat_frontal').routine_id).toBe('r-co');
  });
});

describe('165 (b) — à égalité, la plus courte une fois l’ajout fait', () => {
  test('LONGUE est première de la liste, COURTE gagne', () => {
    const a = Eq.ajoutPropose(prep([LONGUE, COURTE], { 'r-lo': 3, 'r-co': 3 }), 'squat_frontal');
    expect(a.routine_id).toBe('r-co');
  });
  test('la fréquence passe AVANT la durée : la plus fréquentée gagne même si elle est plus longue', () => {
    const a = Eq.ajoutPropose(prep([COURTE, LONGUE], { 'r-co': 2, 'r-lo': 3 }), 'squat_frontal');
    expect(a.routine_id).toBe('r-lo');
  });
  test('le muscle passe AVANT la durée : une routine qui ne travaille pas le muscle ne gagne pas par sa brièveté', () => {
    const SANS = routine('r-sa', 'Bas ischios', { leg_curl: 2 });
    const a = Eq.ajoutPropose(prep([SANS, LONGUE], { 'r-sa': 3, 'r-lo': 3 }), 'squat_frontal');
    expect(a.routine_id).toBe('r-lo');
  });
  test('estimation non fiable sur une routine à égalité : on ne compare pas, la première de la liste reste', () => {
    const INCONNUE = routine('r-in', 'Bas inconnu', { leg_extension: 1, exercice_hors_catalogue: 1 });
    const a = Eq.ajoutPropose(prep([LONGUE, INCONNUE, COURTE], { 'r-lo': 3, 'r-in': 3, 'r-co': 3 }), 'squat_frontal');
    expect(a.routine_id).toBe('r-lo');
  });
});

describe('165 (c) — la carte dit « +N min »', () => {
  // 2 séries de travail d'un exercice seul sans repos programmé : 30 (changement) + 2 × (60 + 90) = 330 s, soit 5,5 → 6 min.
  test('le temps ajouté est celui de `Moteur.dureeEstimee`, au formateur unique', () => {
    const a = Eq.ajoutPropose(prep([LONGUE, COURTE], { 'r-lo': 3, 'r-co': 3 }), 'squat_frontal');
    expect(a.minutes).toBe(Math.round(330 / 60));
    expect(a.libelle).toBe('Ajouter Squat avant (barre), 2 × 8, à « Bas court », après Leg Extension (+6 min).');
    const H2 = require('../../v2/js/modele.js');
    expect(a.libelle).toContain('(+' + H2.dureeEnMinutes(a.minutes) + ')');
  });
  test('la durée de la routine après l’ajout dépasse celle d’avant de ce que la carte dit', () => {
    const a = Eq.ajoutPropose(prep([COURTE], { 'r-co': 3 }), 'squat_frontal');
    const S = (r) => M.dureeEstimee(M.structureDeRoutine(r.exercices, CAT));
    const R = require('../../v2/js/routines.js');
    const apres = { exercices: R.ajoutDExercice(COURTE, 'squat_frontal', 2, { reps: 8, cat: CAT }) };
    expect(Math.round((S(apres) - S(COURTE)) / 60)).toBe(a.minutes);
  });
  test('estimation non fiable (un exercice sans fiche) : aucun « +N min », aucune invention', () => {
    const INCONNUE = routine('r-in', 'Bas inconnu', { leg_extension: 1, exercice_hors_catalogue: 1 });
    const a = Eq.ajoutPropose(prep([INCONNUE], { 'r-in': 3 }), 'squat_frontal');
    expect(a.minutes).toBeNull();
    expect(a.libelle).not.toMatch(/\+\d/);
  });
  test('une durée cible restée au vocabulaire de la base n’est pas lue : pas de « +N min »', () => {
    const CARDIO = { id: 'r-ca', nom: 'Bas cardio', exercices: COURTE.exercices.concat([{ exercise_slug: 'tapis', rang: 9, series: [{ type_serie: 'travail', duree_cible_s: 600 }] }]) };
    expect(Eq.ajoutPropose(prep([CARDIO], { 'r-ca': 3 }), 'squat_frontal').minutes).toBeNull();
  });
  test('la proposition porte les minutes (la carte et l’écriture lisent le même objet)', () => {
    const a = Eq.ajoutPropose(prep([COURTE], { 'r-co': 3 }), 'squat_frontal');
    expect(a.minutes).toBe(6);
  });
});
