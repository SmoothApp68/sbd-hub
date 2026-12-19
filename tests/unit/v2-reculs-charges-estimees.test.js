/** @jest-environment node */
//
// 19/12/2026 (MOTEUR « Delta du 19/12/2026 — les charges estimées des reculs ») — le plan marque ESTIMÉE la charge d'une ligne de recul à faire tant qu'aucun recul fait
// d'effort noté ne l'a mesurée (`surMesure`) ; la carte « Pourquoi ces charges ? » et ses mots viennent du moteur ; rien ne change aux charges ni aux décisions.

process.env.TZ = 'Europe/Paris';
global.self = global;
require('../../v2/js/modele.js');
require('../../v2/js/palier.js');
require('../../v2/js/profil.js');
require('../../v2/js/periode.js');
const M = require('../../v2/js/moteur.js');
const S = require('../../v2/js/seance.js');
const T = require('../../v2/js/plan.js');
const sp = (t) => String(t).replace(/[\u00a0\u202f]/g, ' ');

function plan(fait, nbReculs, avecReculs) {
  let k = 0;
  const id = () => 'x-s' + (++k);
  let se = S.creer({ id: 'S', userId: 'u', idSerie: id });
  se = S.ajouterExercice(se, 'dc', id, { series: 1 + (nbReculs || 2) });
  se.exercices[0].series.forEach((s, i) => { if (i > 0 && avecReculs !== false) { s.type_serie = 'recul'; s.reps_visees = 5; } else s.reps_visees = avecReculs === false ? 5 : 3; });
  fait.forEach(([kg, reps, extra], i) => Object.assign(se.exercices[0].series[i], { charge_kg: kg, reps, validee_a: '2026-12-14T10:0' + i + ':00.000Z' }, extra || {}));
  const e = {
    seance: { id: 'S', debut: '2026-12-14T10:00:00Z', edition: false, exercices: se.exercices },
    consignes: { dc: { consigne: { etat: 'progression', zone: 'lourd', palier: 135, n: 1, ligne: { charge: 135, vise: 4 }, haut: null }, contexte: { cran: 137.5, haut: null } } },
    reglage: 'franc', paris: [], catalogue: { dc: { equipement: 'barre', mesure: 'charge_reps', pas: 2.5 } }
  };
  const p = T.planDeSeance(e);
  return { p, e, x: p.exercices[0] };
}
const aFaire = (x) => x.lignes.filter((l) => l.type === 'recul' && !l.validee);

describe('les charges estimées des reculs', () => {
  test('avant toute mesure : les deux reculs à faire sont estimés, la grosse série ne l\'est pas', () => {
    const { p, e, x } = plan([[135, 4]]);
    expect(aFaire(x).map((l) => l.estimee)).toEqual([true, true]);
    expect(x.lignes.filter((l) => l.type !== 'recul').every((l) => !l.estimee)).toBe(true);
    expect(x.reculs.estimees.lignes).toEqual(aFaire(x).map((l) => l.iSerie));
    expect(T.verifierPlan(p, e).erreurs).toEqual([]);
  });

  test('un recul déjà fait d\'effort noté, sous la table : les reculs qui restent sont mesurés, plus estimés', () => {
    const { x } = plan([[135, 4], [130, 4, { rpe: 10 }]], 3);
    expect(x.reculs.mesure).toBeTruthy();
    expect(aFaire(x).map((l) => l.estimee)).toEqual([false, false]);
    expect(x.reculs.estimees).toBeNull();
  });

  test('un recul fait qui tient sa cible ne mesure rien : les lignes restantes restent estimées (une seule)', () => {
    const { x } = plan([[135, 4], [130, 5, { rpe: 8 }]], 2);
    expect(x.reculs.mesure).toBeUndefined();
    expect(aFaire(x).map((l) => l.estimee)).toEqual([true]);
    expect(sp(x.reculs.estimees.texte)).toMatch(/^Cette charge est une estimation/);
  });

  test('sans reculs : aucune ligne estimée, aucune carte', () => {
    const { x } = plan([[135, 4]], 2, false);
    expect(x.reculs).toBeNull();
    expect(x.lignes.some((l) => l.estimee)).toBe(false);
  });

  test('les mots viennent du moteur, sans nombre de charge ni mot interdit', () => {
    const c = M.chargesEstimeesDesReculs(2);
    expect(sp(c.texte)).toBe('Ces deux charges sont une estimation, faite avec ta grosse série du jour. Après ta première série légère, je les corrige avec ce que tu as fait.');
    expect(sp(c.doux)).toBe('Pas de série lourde à faire ? Ces deux lignes deviennent des séries égales.');
    expect(c.bouton).toBe('Revenir à des séries égales');
    expect(c.mot).toBe('estimé');
    expect(M.chargesEstimeesDesReculs(0)).toBeNull();
    expect(JSON.stringify(c)).not.toMatch(/prochaine|palier|bravo|\d/);
  });

  test('« revenir à des séries égales » en séance : seules les séries de recul pas faites redeviennent du travail ; la routine suit', () => {
    const { e } = plan([[135, 4], [130, 4, { rpe: 10 }]], 3);
    const apres = S.reculsEnSeriesEgales({ id: 'S', exercices: e.seance.exercices }, 0);
    const types = apres.exercices[0].series.map((s) => s.type_serie);
    expect(types[0]).toBe('travail');
    expect(types[1]).toBe('recul');                          // faite : ne bouge jamais
    expect(types.slice(2)).toEqual(['travail', 'travail']);
    expect(apres.exercices[0].series.slice(2).map((s) => s.reps_visees)).toEqual([3, 3]);
    const sans = S.reculsEnSeriesEgales({ id: 'S', exercices: apres.exercices }, 0);
    expect(sans.exercices[0].series.map((s) => s.type_serie)).toEqual(types.map((t, i) => (i === 1 ? 'recul' : 'travail')));
  });
});
