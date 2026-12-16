/** @jest-environment node */
//
// 16/12/2026 — un exercice REMPLACÉ en séance (hack squat à la place du squat) n'a aucune `reps_visees` sur ses lignes : le recul n'affichait aucune rep (case vide).
// Les reps du jour sont alors celles de la grosse série affichée (convention 193-1). Le vrai chemin : `seance.js`, `planDeSeance`, `verifierPlan`.

process.env.TZ = 'Europe/Paris';
global.self = global;
require('../../v2/js/modele.js');
require('../../v2/js/palier.js');
require('../../v2/js/profil.js');
require('../../v2/js/periode.js');
require('../../v2/js/moteur.js');
const S = require('../../v2/js/seance.js');
const T = require('../../v2/js/plan.js');

function plan(visees) {
  let k = 0;
  const id = () => 'x-s' + (++k);
  let se = S.creer({ id: 'S', userId: 'u', idSerie: id });
  se = S.ajouterExercice(se, 'dc', id, { series: 3 });
  se.exercices[0].series.forEach((s, i) => { if (i > 0) s.type_serie = 'recul'; s.reps_visees = visees; });
  const e = {
    seance: { id: 'S', debut: '2026-12-14T10:00:00Z', edition: false, exercices: se.exercices },
    consignes: { dc: { consigne: { etat: 'progression', zone: 'mix', palier: 130, n: 1, ligne: { charge: 130, vise: 6 }, haut: null }, contexte: { cran: 132.5, haut: null } } },
    reglage: 'franc', paris: [], catalogue: { dc: { equipement: 'barre', mesure: 'charge_reps', pas: 2.5 } }
  };
  const p = T.planDeSeance(e);
  return { p, e, x: p.exercices[0] };
}

describe('des reculs sans visée lisent les reps de la grosse série', () => {
  test('lignes sans reps_visees : le recul affiche les reps de la grosse série, plan vérifié', () => {
    const r = plan(null);
    expect(r.x.reculs.vise).toBe(6);
    expect(T.verifierPlan(r.p, r.e).erreurs).toEqual([]);
  });
  test('avec une visée posée sur les lignes, rien ne change : elle est lue', () => {
    expect(plan(5).x.reculs.vise).toBe(5);
  });
});
