/** @jest-environment node */
// Changer de format ne fait rien disparaître de ce que la personne a mis sur ses exercices (relecture du 24/12, NPG-1 et NPG-3).
require('../../v2/js/modele.js');
const R = require('../../v2/js/routines.js');
require('../../v2/js/semaine.js');
const G = require('../../v2/js/generateur.js');

const serie = (type_serie, reps, charge_kg = null) => ({ id: 's', type_serie, reps, charge_kg });
const exo = (slug, champs) => Object.assign({ id: 'x', exercise_slug: slug, series: [serie('travail', 8), serie('travail', 8), serie('travail', 8)],
  repos_cible_s: null, groupe_superset: null, note: null }, champs);
const neuf = (slug) => exo(slug, { id: null, series: [1, 2, 3, 4].map(() => serie('travail', 10)), chauffes_du_coach: true });

const anciennes = [
  { nom: 'Corps entier A', exercices: [
    exo('couche', { note: 'pieds sur le banc', repos_cible_s: 200, groupe_superset: 1,
      series: [serie('echauffement', 10, 40), serie('travail', 8, 80), serie('travail', 8, 82.5), serie('degressive', 10, 60)] }),
    exo('rowing', { groupe_superset: 1 })] },
  { nom: 'Haut A', exercices: [exo('curl', { note: 'coudes fixes' })] },
];
const nouvelles = [{ nom: 'Haut A', exercices: [neuf('curl'), neuf('couche'), neuf('squat'), neuf('rowing')] }];

const reporte = () => R.reprendreLesReglages(nouvelles[0].exercices, R.lignesAReprendre(anciennes, nouvelles)[0]);
const par = (l, slug) => l.filter((e) => e.exercise_slug === slug)[0];

describe('les réglages de la personne suivent l’exercice', () => {
  test('note, repos, charges écrites, échauffements et série en plus', () => {
    const couche = par(reporte(), 'couche');
    expect([couche.note, couche.repos_cible_s]).toEqual(['pieds sur le banc', 200]);
    expect(couche.series.map((s) => [s.type_serie, s.reps, s.charge_kg])).toEqual([
      ['echauffement', 10, 40], ['travail', 10, 80], ['travail', 10, 82.5], ['travail', 10, 82.5], ['travail', 10, 82.5], ['degressive', 10, 60]]);
    expect(couche.series.every((s) => s.type_serie === 'travail' || s.id === null)).toBe(true);
    expect(couche.chauffes_du_coach).toBeUndefined();
    expect(par(reporte(), 'curl').note).toBe('coudes fixes');
  });
  test('le superset revient quand ses deux exercices sont dans la même séance, côte à côte', () => {
    const l = reporte(), i = l.indexOf(par(l, 'couche'));
    expect(l[i + 1].exercise_slug).toBe('rowing');
    expect([l[i].groupe_superset, l[i + 1].groupe_superset]).toEqual([1, 1]);
    expect(par(l, 'curl').groupe_superset).toBeNull();
  });
  test('un superset dont un membre ne suit pas n’est pas recréé, et un exercice neuf reste comme le coach l’a écrit', () => {
    const seul = [{ nom: 'Haut A', exercices: [neuf('couche'), neuf('squat')] }];
    const l = R.reprendreLesReglages(seul[0].exercices, R.lignesAReprendre(anciennes, seul)[0]);
    expect(l[0].groupe_superset).toBeNull();
    expect(l[1]).toEqual(expect.objectContaining({ note: null, chauffes_du_coach: true }));
  });
  test('une ligne d’avant ne sert qu’une fois', () => {
    const deux = [{ nom: 'A', exercices: [neuf('curl')] }, { nom: 'B', exercices: [neuf('curl')] }];
    const r = R.lignesAReprendre(anciennes, deux);
    expect([!!r[0][0], !!r[1][0]]).toEqual([true, false]);
  });
});

describe('ce qui se réécrit, et ce qui ne se réécrit pas', () => {
  test('un nom posé par le coach se reconnaît, avec son accent ou son numéro ; un nom à la personne, non', () => {
    ['Haut A', 'Haut B, surtout dos', 'Corps entier C (2)', 'Bas léger (facultatif)', 'Haut du corps', 'Poussée A'].forEach((n) => expect([n, G.estNomDuCoach(n)]).toEqual([n, true]));
    ['Mes abdos perso', 'Haut du dos', 'Jambes lundi', ''].forEach((n) => expect([n, G.estNomDuCoach(n)]).toEqual([n, false]));
  });
  test('les anciennes séances ne sont jamais proposées comme prochaine séance', () => {
    const r = [{ id: 'a', nom: 'A', dossier: R.DOSSIER_DES_ANCIENNES, rang: 0 }, { id: 'b', nom: 'B', dossier: 'Mon programme', rang: 1 }];
    expect(R.routineSuivante(r, [{ routine_id: 'a', debut: '2026-01-02T10:00:00Z' }], ['Mon programme']).routine.id).toBe('b');
  });
});
