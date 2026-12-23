/** @jest-environment node */
//
// 14/12/2026 (décision d'Aurélien) — LA RÉSERVE SUPPOSÉE DES RECULS et LA QUESTION APRÈS LA GROSSE SÉRIE (MOTEUR « Delta du 14/12/2026 — la réserve
// supposée des reculs », I45, I82).
//
// 1. Une grosse série FAITE dont l'effort n'est pas noté se suppose à 1 en réserve (`RESERVE_SUPPOSEE_DES_RECULS`) pour les reculs seulement.
// 2. Quand des reculs restent à faire, le coach pose « Il t'en restait combien ? » sur la grosse série (motif `recul`), sauf silence de l'exercice.

process.env.TZ = 'Europe/Paris';
global.self = global;
require('../../v2/js/modele.js');
require('../../v2/js/palier.js');
require('../../v2/js/profil.js');
const M = require('../../v2/js/moteur.js');
const R = require('../../v2/js/reserve.js');
const S = require('../../v2/js/seance.js');
const T = require('../../v2/js/plan.js');

const CONSIGNE = { etat: 'progression', zone: 'lourd', palier: 135, n: 1, ligne: { charge: 135, vise: 4 }, haut: null };

function seance(reculs) {
  let k = 0;
  const id = () => 'x-s' + (++k);
  let se = S.creer({ id: 'S', userId: 'u', idSerie: id });
  se = S.ajouterExercice(se, 'bc', id, { series: 1 + reculs });
  se.exercices[0].series.forEach((s, i) => { if (i >= 1) { s.type_serie = 'recul'; } s.reps_visees = i >= 1 ? 5 : 4; });
  return se;
}
function entrees(se, extra) {
  return Object.assign({
    seance: { id: 'S', debut: '2026-12-14T10:00:00Z', edition: false, exercices: se.exercices },
    consignes: { bc: { consigne: Object.assign({}, CONSIGNE), contexte: { cran: 137.5, haut: null } } },
    reglage: 'normal', paris: [],
    catalogue: { bc: { equipement: 'barre', mesure: 'charge_reps', pas: 2.5 } },
    reserve: { lancement: R.LANCEMENT_RESERVE, passes: {} }
  }, extra || {});
}
function grosseFaite(ressenti) {
  let se = seance(2);
  se = S.modifierSerie(se, 0, 0, { charge_kg: 135, reps: 4 });
  se = S.valider(se, 0, 0, new Date('2026-12-14T10:30:00Z'));
  return ressenti ? S.definirEffort(se, 0, 0, { ressenti }) : se;
}
const premierRecul = (p) => p.exercices[0].lignes.find((l) => l.type === 'recul');

describe('la réserve supposée des reculs', () => {
  test('la constante vaut 1 et le plan la lit : 135 × 4 faits sans effort noté → reculs plus légers qu’à la réserve prescrite', () => {
    expect(M.RESERVE_SUPPOSEE_DES_RECULS).toBe(1);
    const p = T.planDeSeance(entrees(grosseFaite(null)));
    expect(p.exercices[0].reculs.marge).toBe(1);
    expect(premierRecul(p).fantome.charge).toBeLessThan(135);
  });

  test('l’effort noté prime sur la supposition : « reste_0 » baisse encore, « reste_2 » monte', () => {
    const c = (r) => premierRecul(T.planDeSeance(entrees(grosseFaite(r)))).fantome.charge;
    expect(c('reste_0')).toBeLessThan(c(null));
    expect(c('reste_2')).toBeGreaterThan(c(null));
  });

  test('plan vérifié : aucun invariant ni phrase en défaut', () => {
    const e = entrees(grosseFaite(null));
    const p = T.planDeSeance(e);
    expect(T.verifierPlan(p, e).erreurs).toEqual([]);
    expect(T.verifierPhrases(p)).toEqual([]);
  });
});

// 23/12/2026 (PLA1-3) — une grosse série à 0 rep : les reculs ne sont jamais plus lourds qu'après 1 rep.
describe('la grosse série restée à 0 rep', () => {
  const faite = (reps) => { let se = S.modifierSerie(seance(2), 0, 0, { charge_kg: 135, reps }); return S.valider(se, 0, 0, new Date('2026-12-14T10:30:00Z')); };
  test('moins de reps à la même charge ne donne jamais un recul plus lourd', () => {
    const charges = [0, 1, 2, 3, 4].map((r) => premierRecul(T.planDeSeance(entrees(faite(r)))).fantome.charge);
    charges.slice(1).forEach((c, i) => expect(charges[i]).toBeLessThanOrEqual(c));
    expect(charges[0]).toBeLessThan(120);
  });
  test('plan vérifié ; le « Pourquoi » dit le fait, sans inventer un max', () => {
    const e = entrees(faite(0)), p = T.planDeSeance(e);
    expect(p.exercices[0].reculs.pourquoi.replace(/\s/g, ' ')).toMatch(/^135 kg est resté à 0 rep : ton max aujourd.hui est en dessous\./);
    expect(T.verifierPlan(p, e).erreurs).toEqual([]);
    expect(T.verifierPhrases(p)).toEqual([]);
  });
});

describe('la question après la grosse série', () => {
  test('des reculs restent : motif « recul » sur la grosse série, même quand la cadence se tait', () => {
    // 4 séances depuis le lancement sans réponse : pas encore le silence (5), et la cadence (rang 4, hors calage de 42 jours dépassé) ne parle pas.
    const passe = [1, 2, 3, 4].map((d) => ({ jour: '2026-11-0' + d, effort: null }));
    const p = T.planDeSeance(entrees(seance(2), { reserve: { lancement: R.LANCEMENT_RESERVE, passes: { bc: passe } } }));
    expect(p.exercices[0].questionReserve).toBe('recul');
    expect(p.exercices[0].serieReserve).toBe(0);
  });

  test('exercice en silence (5 séances sans réponse) : pas de question', () => {
    const passe = [1, 2, 3, 4, 5].map((d) => ({ jour: '2026-11-0' + d, effort: null }));
    const p = T.planDeSeance(entrees(seance(2), { reserve: { lancement: R.LANCEMENT_RESERVE, passes: { bc: passe } } }));
    expect(p.exercices[0].questionReserve).toBeNull();
  });

  test('plus aucun recul à faire : la question ne se pose pas pour ce motif', () => {
    let se = grosseFaite(null);
    se.exercices[0].series.forEach((s, i) => { if (i >= 1) se = S.modifierSerie(se, 0, i, { charge_kg: 125, reps: 5 }); });
    for (let i = 1; i < 3; i++) se = S.valider(se, 0, i, new Date('2026-12-14T10:40:00Z'));
    const passe = [1, 2, 3, 4].map((d) => ({ jour: '2026-11-0' + d, effort: null }));
    const p = T.planDeSeance(entrees(se, { reserve: { lancement: R.LANCEMENT_RESERVE, passes: { bc: passe } } }));
    expect(p.exercices[0].questionReserve).toBeNull();
  });

  test('le plan qui porte la question reste vérifié (I45, I160)', () => {
    const passe = [1, 2, 3, 4].map((d) => ({ jour: '2026-11-0' + d, effort: null }));
    const e = entrees(seance(2), { reserve: { lancement: R.LANCEMENT_RESERVE, passes: { bc: passe } } });
    const p = T.planDeSeance(e);
    expect(T.verifierPlan(p, e).erreurs).toEqual([]);
  });
});
