/** @jest-environment node */
//
// 20/12/2026 (décision d'Aurélien : UNE règle d'échauffement, lue partout) — la durée d'une routine compte les chauffes que le coach POSERA sur
// les lignes d'un programme qu'il a construit (`prevues`, un nombre par rang, lu sur le plan). Une chauffe écrite garde son nombre ; sans
// `prevues`, rien ne change ; la durée suit `dureeExercice` (une seule formule).

process.env.TZ = 'Europe/Paris';
global.self = global;
require('../../v2/js/modele.js');
const M = require('../../v2/js/moteur.js');

const CAT = { squat: { muscles_primaires: ['quadriceps'], muscles_secondaires: [], muscles_stabilisateurs: [], equipement: 'barre' },
  curl: { muscles_primaires: ['biceps'], muscles_secondaires: [], muscles_stabilisateurs: [], equipement: 'haltères' } };
const t = (r) => ({ type_serie: 'travail', reps_visees: r });
const ex = (slug, series) => ({ exercise_slug: slug, series, repos_cible_s: 120, groupe_superset: null });

describe('durée avec les chauffes du coach', () => {
  const exos = [ex('squat', [t(5), t(5), t(5)]), ex('curl', [t(10), t(10)])];

  test('sans prévision, la structure est celle d\'avant', () => {
    expect(M.structureDeRoutine(exos, CAT).map((x) => x.ch)).toEqual([0, 0]);
    expect(M.structureDeRoutine(exos, CAT, []).map((x) => x.ch)).toEqual([0, 0]);
  });

  test('la prévision du plan entre dans la durée, par la même formule', () => {
    const sans = M.dureeEstimee(M.structureDeRoutine(exos, CAT));
    const avec = M.dureeEstimee(M.structureDeRoutine(exos, CAT, [3, 0]));
    const D = M.DUREE_PAR_DEFAUT;
    expect(avec).toBeGreaterThan(sans);
    expect(avec - sans).toBe(3 * D.serie + 2 * M.REPOS_ENTRE_CHAUFFES + M.REPOS_APRES_CHAUFFES);
  });

  test('une chauffe écrite dans la routine garde son nombre', () => {
    const ecrit = [ex('squat', [{ type_serie: 'echauffement', reps_visees: 5 }, t(5), t(5)]), exos[1]];
    expect(M.structureDeRoutine(ecrit, CAT, [3, 0]).map((x) => x.ch)).toEqual([1, 0]);
  });
});
