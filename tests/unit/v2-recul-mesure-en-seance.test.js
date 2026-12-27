/** @jest-environment node */
//
// 14/12/2026 (décision d'Aurélien, MOTEUR « Delta du 14/12/2026 — les reculs suivent la mesure ») — le cas du développé couché du 14/12 : grosse série 135 × 4 (effort non noté),
// deux reculs à 130 kg × 4 sans marge alors que la visée était 5. Le plan affichait toujours 130 kg × 5 ; il recalcule maintenant la charge des reculs qui restent
// depuis le dernier recul fait (effort noté, sous ce que la table prévoyait) : jamais de hausse, au plus 7,5 % de moins que ce recul. Le vrai chemin : `seance.js`, `planDeSeance`, `verifierPlan`, `verifierPhrases`.

process.env.TZ = 'Europe/Paris';
global.self = global;
require('../../v2/js/modele.js');
require('../../v2/js/palier.js');
require('../../v2/js/profil.js');
require('../../v2/js/periode.js');
const M = require('../../v2/js/moteur.js');
const S = require('../../v2/js/seance.js');
const T = require('../../v2/js/plan.js');
const sp = (t) => String(t).replace(/[  ]/g, ' ');

function plan(fait, nbReculs) {
  let k = 0;
  const id = () => 'x-s' + (++k);
  let se = S.creer({ id: 'S', userId: 'u', idSerie: id });
  se = S.ajouterExercice(se, 'dc', id, { series: 1 + (nbReculs || 4) });
  se.exercices[0].series.forEach((s, i) => { if (i > 0) { s.type_serie = 'recul'; s.reps_visees = 5; } else s.reps_visees = 3; });
  fait.forEach(([kg, reps, extra], i) => Object.assign(se.exercices[0].series[i], { charge_kg: kg, reps, validee_a: '2026-12-14T10:0' + i + ':00.000Z' }, extra || {}));
  const e = {
    seance: { id: 'S', debut: '2026-12-14T10:00:00Z', edition: false, exercices: se.exercices },
    consignes: { dc: { consigne: { etat: 'progression', zone: 'lourd', palier: 135, n: 1, ligne: { charge: 135, vise: 4 }, haut: null }, contexte: { cran: 137.5, haut: null } } },
    reglage: 'franc', paris: [], catalogue: { dc: { equipement: 'barre', mesure: 'charge_reps', pas: 2.5 } }
  };
  const p = T.planDeSeance(e);
  return { p, e, x: p.exercices[0] };
}
const propre = ({ p, e }) => { expect(T.verifierPlan(p, e).erreurs).toEqual([]); expect(T.verifierPhrases(p)).toEqual([]); };
const fantomes = (x) => x.lignes.filter((l) => l.type === 'recul' && !l.validee).map((l) => l.fantome && l.fantome.charge);

describe('les reculs suivent la mesure d\'un recul déjà fait', () => {
  test('135 × 4, puis 130 × 4 sans marge deux fois : les reculs qui restent passent à 120 kg, pas 130', () => {
    const r = plan([[135, 4], [130, 4, { rpe: 10 }], [130, 4, { rpe: 10 }]]);
    expect(fantomes(r.x)).toEqual([120, 120]);
    expect(r.x.reculs.charge).toBe(120);
    expect(r.x.lignes.filter((l) => l.type === 'recul' && !l.validee).map((l) => l.prerempli.charge_kg)).toEqual([120, 120]);   // ce que la ligne affiche en gris
    expect(r.x.reculs.mesure).toMatchObject({ charge: 130, reps: 4, marge: 0 });
    expect(r.x.reculs.mesure.borne).toBe(true);
    expect(sp(r.x.reculs.phrase)).toBe('Série plus légère : 120 kg, d’après la précédente.');
    expect(sp(r.x.reculs.pourquoi)).toContain('Ta dernière série plus légère, 130 kg × 4 sans marge, dit que ta capacité du moment est d’environ 146 kg.');
    expect(sp(r.x.reculs.pourquoi)).toContain('Je ne baisse pas de plus de 7,5 % d’une série à l’autre : 120 kg.');
    expect(r.x.lignes.filter((l) => l.type === 'recul' && l.validee).map((l) => l.recul.charge)).toEqual([127.5, 127.5]);   // une ligne faite garde la charge de base (grosse non notée = 1 en réserve supposé, #939)
    propre(r);
  });

  test('un seul recul à 130 × 4 sans marge suffit : le deuxième passe à 120 kg', () => {
    const r = plan([[135, 4], [130, 4, { rpe: 10 }]]);
    expect(fantomes(r.x)).toEqual([120, 120, 120]);
    propre(r);
  });

  test('un recul qui tient sa cible (130 × 5, 2 en réserve) ne change rien', () => {
    const base = plan([[135, 4]]);
    const r = plan([[135, 4], [130, 5, { rpe: 8 }]]);
    expect(r.x.reculs.mesure).toBeUndefined();
    expect(fantomes(r.x)).toEqual(fantomes(base.x).slice(1));
    propre(r);
  });

  test('un recul sans effort noté ne recalcule rien (aucune mesure)', () => {
    const r = plan([[135, 4], [130, 4]]);
    expect(r.x.reculs.mesure).toBeUndefined();
    expect(fantomes(r.x)).toEqual([127.5, 127.5, 127.5]);   // la base : 1 en réserve supposé (#939)
    propre(r);
  });

  test('jamais de hausse : un recul facile (130 × 5, 4 en réserve) ne remonte pas la charge', () => {
    const base = plan([[135, 4]]);
    const r = plan([[135, 4], [130, 5, { rpe: 6 }]]);
    expect(Math.max.apply(null, fantomes(r.x))).toBeLessThanOrEqual(Math.max.apply(null, fantomes(base.x)));
    propre(r);
  });

  test('la fonction : la mesure plafonne à 7,5 % de moins, sans mesure plus basse rien ne change', () => {
    const sans = M.reculSurLeMaxDuJour({ grosse: 135, grosseReps: 4, marge: 2, reps: 5, correction: 0, cran: 2.5 });
    expect(sans.charge).toBe(130);
    const avec = M.reculSurLeMaxDuJour({ grosse: 135, grosseReps: 4, marge: 2, reps: 5, correction: 0, cran: 2.5, maxMesure: 146, chargePrecedente: 130 });
    expect(avec).toMatchObject({ charge: 120, surMesure: true, borne: true });
    const haute = M.reculSurLeMaxDuJour({ grosse: 135, grosseReps: 4, marge: 2, reps: 5, correction: 0, cran: 2.5, maxMesure: 200, chargePrecedente: 130 });
    expect(haute.charge).toBe(130);
    expect(haute.surMesure).toBeUndefined();
  });
});
