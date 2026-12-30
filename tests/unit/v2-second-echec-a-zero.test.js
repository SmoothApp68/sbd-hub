/** @jest-environment node */
//
// 27/12/2026 — la réaction à une série à 0 rep lit les deux règles déjà décidées : « réussie » = a tenu ce qui était demandé (19/11), et la charge baisse au second échec de suite (20/12).
// Mesuré sur 460 personnes inventées : 189 fois, plusieurs 0 rep de suite à la même charge sans proposition, dont 116 juste après une série sous la demande.
// Avec elles, deux phrases qui expliquaient une charge que les séries n'avaient pas (« une série de moins », « un cran dessous »).
// specs/deltas/2026-12-27-second-echec-a-zero.md

process.env.TZ = 'Europe/Paris';
global.self = global;
require('../../v2/js/modele.js');
require('../../v2/js/palier.js');
require('../../v2/js/semaine.js');
require('../../v2/js/profil.js');
require('../../v2/js/periode.js');
require('../../v2/js/generateur.js');
const M = require('../../v2/js/moteur.js');
const S = require('../../v2/js/seance.js');
const T = require('../../v2/js/plan.js');

const sp = (t) => String(t).replace(/[\u00a0\u202f]/g, ' ');
let nb = 0;
const jourN = (i) => new Date(Date.UTC(2026, 8, 1 + i * 3, 18)).toISOString();
const seanceN = (i, kg, reps) => ({ seance: { id: 'H' + i, debut: jourN(i) }, series: reps.map((r) => ({ id: 'r' + (++nb), rang: nb, charge_kg: kg, reps: r, rpe: null, ressenti: null, type_serie: 'travail', exercise_slug: 'dc' })) });

function plan(faites, { reglage = 'normal', debutant = false } = {}) {
  let k = 0;
  const id = () => 'q' + (++k);
  let se = S.ajouterExercice(S.creer({ id: 'S', userId: 'u', idSerie: id }), 'dc', id, { series: 5 });
  se.exercices[0].series.forEach((s) => { s.reps_visees = 5; });
  faites.forEach(([kg, r, extra], i) => Object.assign(se.exercices[0].series[i], { charge_kg: kg, reps: r, validee_a: '2026-09-20T10:' + (10 + 4 * i) + ':00.000Z' }, extra || {}));
  const c = M.consigneDExercice([seanceN(0, 100, [5, 5, 5]), seanceN(1, 100, [5, 5, 5])], undefined, jourN(2), { mesure: 'charge_reps', equipement: 'barre', intention: 'progresser', reglage, edition: false, debutant });
  const e = { seance: { id: 'S', debut: jourN(2), edition: false, exercices: se.exercices, gestes: [] }, consignes: { dc: c }, paris: [], suites: {}, reglage, objectif: 'muscle', debutant,
    catalogue: { dc: { nom: 'Développé couché', equipement: 'barre', mesure: 'charge_reps', pas: 2.5, muscles_primaires: ['pectoraux'], muscles_secondaires: ['triceps'], muscles_stabilisateurs: [] } } };
  const p = T.planDeSeance(e);
  return { x: p.exercices[0], erreurs: T.verifierPlan(p, e).erreurs };
}
const cas = (r) => r.x.zeros.map((z) => z.cas);

describe('Une série à 0 rep après un échec propose plus léger', () => {
  ['prudent', 'normal', 'franc'].forEach((reglage) => {
    test('1 rep sur 5, puis 0 : « Prendre » dès le premier 0 (' + reglage + ')', () => {
      const r = plan([[100, 1], [100, 0]], { reglage });
      expect(cas(r)).toEqual(['Z1']);
      expect(r.x.rate.charge.kg).toBeLessThan(100);
      expect(r.x.rate.boutons.map((b) => b.cle)).toEqual(['prendre']);
      expect(r.erreurs).toEqual([]);
    });
  });
  test('5 sur 5, puis 0 : un incident, une phrase ; un second 0 : « Prendre »', () => {
    expect(cas(plan([[100, 5], [100, 0]]))).toEqual(['Z2']);
    const r = plan([[100, 5], [100, 0], [100, 0]]);
    expect(cas(r)).toEqual(['Z2', 'Z1']);
    expect(sp(r.x.rate.phrase)).toMatch(/^100 kg est resté à 0 rep : je propose \d+(,5)? kg pour les séries qui restent\.$/);
    expect(r.erreurs).toEqual([]);
  });
  test('5 sur 5, puis 3 sur 5, puis 0 : deux échecs de suite', () => {
    expect(cas(plan([[100, 5], [100, 3], [100, 0]]))).toEqual(['Z1']);
  });
  test('1 rep à une charge plus lourde n’est pas une réussite : 105 × 1, puis 0 à 100', () => {
    const r = plan([[105, 1], [100, 0]]);
    expect(cas(r)).toEqual(['Z1']);
    expect(r.x.rate.charge.kg).toBeLessThan(100);
    expect(r.erreurs).toEqual([]);
  });
  test('ce qui n’est pas un échec : une série arrêtée avec de la réserve, une série plus légère qui a tenu', () => {
    expect(cas(plan([[100, 3, { ressenti: 'reste_2' }], [100, 0]]))).toEqual(['Z2']);
    const r = plan([[95, 5], [100, 0]]);
    expect(cas(r)).toEqual(['Z1']);
    expect(r.x.rate.charge.kg).toBe(95);
    expect(r.erreurs).toEqual([]);
  });
  test('la dernière série : une phrase, plus rien à proposer', () => {
    const r = plan([[100, 5], [100, 5], [100, 5], [100, 0], [100, 0]]);
    expect(cas(r)).toEqual(['Z2', 'Z2']);
    expect(r.erreurs).toEqual([]);
  });
});

describe('La phrase dit la charge des séries', () => {
  const k = M.consigneDExercice([seanceN(0, 100, [12, 12, 12]), seanceN(1, 100, [12, 12, 12])], undefined, jourN(2), { mesure: 'charge_reps', equipement: 'barre', intention: 'progresser', reglage: 'normal', edition: false, debutant: false }).consigne;
  test('le décor : une charge nouvelle est en vue', () => { expect(M.monteeDe(k)).not.toBeNull(); });
  test('« une série de moins » pendant qu’une charge nouvelle arrive : la consigne le retient', () => {
    const a = M.consigneAlleger(k, { mode: 'serie', routine: 3, series: 2, charge: null, vise: null });
    expect(a.ligne.charge).toBe(100);
    expect(a.alleger.sansEssai).toBe(true);
  });
  test('« un cran dessous » et « plus léger aujourd’hui » : le « Pourquoi ? » ne plante pas et n’explique pas l’ancienne charge', () => {
    const attend = Object.assign({}, k, { etat: 'attend', haut: null, ligne: { charge: 95, vise: 10 } });
    expect(M.pourquoiConsigne(Object.assign({ cranChoisi: { de: 100, vers: 95 } }, attend), 'normal', null).etat).toBe(M.GRIS_CRAN_CHOISI);
    expect(M.pourquoiConsigne(Object.assign({ veilleLegere: { charge: 95, reps: 10 } }, attend), 'normal', null).etat).toBeNull();
  });
});
