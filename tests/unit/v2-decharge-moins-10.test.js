/** @jest-environment node */
//
// 14/12/2026 (décision d'Aurélien, PASSE5-DECHARGE-CHARGE) — LA DÉCHARGE PLANIFIÉE D'UNE BARRE PRINCIPALE BAISSE LA CHARGE DE 10 % (au cran, un cran au moins), reps de la semaine
// normale ; un accessoire ou une machine garde sa charge et perd 2 reps ; jamais les deux. Les reculs suivent la grosse série allégée.

process.env.TZ = 'Europe/Paris';
global.self = global;
const fs = require('fs');
const path = require('path');
require('../../v2/js/modele.js');
require('../../v2/js/palier.js');
require('../../v2/js/profil.js');
require('../../v2/js/periode.js');
require('../../v2/js/bilan.js');
require('../../v2/js/generateur.js');
const M = require('../../v2/js/moteur.js');
const S = require('../../v2/js/seance.js');
const T = require('../../v2/js/plan.js');
const Bilan = require('../../v2/js/bilan.js');

const COUCHE = 'developpe_couche_barre';
const esp = (s) => String(s).replace(/[\u00a0\u202f]/g, ' ');
const BLOC = { id: 'b1', dossier: 'Force', zone: 'hypertrophie', grosse_serie: true, debut: '2026-10-12', semaines: 4, decharge: true,
  statut: 'en_cours', exercices: [COUCHE], precedent: null };
const SEMAINE_4 = '2026-11-03T10:00:00+00:00';   // la décharge (semaine 4 sur 4)
const SEMAINE_2 = '2026-10-20T10:00:00+00:00';   // une semaine normale du même bloc

// `types` : les types ENREGISTRÉS ; `reps` : les reps visées ; `routine`/`reculs` : les comptes figés avec la consigne.
function jouer(o) {
  o = Object.assign({ types: ['travail', 'recul', 'recul', 'recul'], reps: [4, 9, 9, 9], routine: 1, reculs: 3, debut: SEMAINE_4, charge: 135, vise: 4, bloc: BLOC }, o);
  let k = 0;
  const id = () => 's' + (++k);
  let se = S.creer({ id: 'S1', userId: 'u', idSerie: id });
  se = S.ajouterExercice(se, COUCHE, id, { series: o.types.length });
  se.exercices[0].series.forEach((s, i) => { s.type_serie = o.types[i]; s.reps_visees = o.reps[i]; });
  const K = { etat: 'progression', zone: 'lourd', palier: o.charge, niveau: o.vise, n: 1, ligne: { charge: o.charge, vise: o.vise }, haut: null,
    fondement: { date: '2026-10-26T17:00:00.000Z', reps: [o.vise] } };
  const escalier = { cartes: [], compteurs: [], noms: { [COUCHE]: 'Développé couché (barre)' }, seriesRoutine: { [COUCHE]: o.routine }, marches: [] };
  if (o.reculs !== undefined) escalier.reculsRoutine = { [COUCHE]: o.reculs };
  const e = { seance: { id: 'S1', debut: o.debut, edition: false, exercices: se.exercices },
    consignes: { [COUCHE]: { consigne: K, libelles: M.libellesConsigne(K), compteur: { compteur: 0, meilleur: null, blocages: [] }, repli: null } },
    reglage: 'franc', paris: [], suites: {}, phase: 'maintien', catalogue: { [COUCHE]: { equipement: 'barre', mesure: 'charge_reps', pas: 2.5 } },
    escalier: escalier, programme: { blocs: [o.bloc], lignes: [], familles: { [COUCHE]: COUCHE } } };
  const p = T.planDeSeance(e);
  return { e: e, p: p, x: p.exercices[0], retirees: T.lignesARetirer(p).map((r) => r.iSerie) };
}
const reculs = (x) => x.lignes.filter((l) => l.type === 'recul').map((l) => [l.recul.charge, l.recul.vise]);
const garde = (r) => r.x.lignes.length - r.retirees.length;

// Les deux enregistrements du même couché : le cas réel (4 `travail`) et le cas à reculs enregistrés.
const ENREGISTREMENTS = [
  ['4 travail (le cas réel)', { types: ['travail', 'travail', 'travail', 'travail'], routine: 4, reculs: 0 }],
  ['1 travail + 3 recul', { types: ['travail', 'recul', 'recul', 'recul'], routine: 1, reculs: 3 }]
];


describe('les reculs d\'une décharge de barre', () => {
  test.each([['4 travail', { types: ['travail', 'travail', 'travail', 'travail'], routine: 4, reculs: 0 }], ['1 travail + 3 recul', { types: ['travail', 'recul', 'recul', 'recul'], routine: 1, reculs: 3 }]])('%s : le recul gardé ne dépasse jamais la grosse série allégée', (_n, o) => {
    const r = jouer(o);
    const g = r.x.consigne.ligne.charge;
    expect(g).toBe(120);
    const rec = r.x.lignes.filter((l) => l.type === 'recul').map((l) => l.recul && l.recul.charge);
    rec.forEach((c) => expect(c).toBeLessThanOrEqual(g));
    expect(T.verifierPlan(r.p, r.e).erreurs).toEqual([]);
  });
});
describe('décharge planifiée : barre principale −10 %, accessoire −2 reps', () => {
  test('couché barre 135 × 4 : 120 kg (−10 % arrondi au cran), toujours 4 reps, jamais −2 reps', () => {
    const r = jouer({ types: ['travail', 'travail', 'travail', 'travail'], routine: 4, reculs: 0 });
    expect(r.x.consigne.allegee).toMatchObject({ decharge: true });
    expect(r.x.consigne.ligne).toMatchObject({ charge: 120, vise: 4 });
    expect(r.x.consigne.allegee.avant).toMatchObject({ charge: 135, vise: 4 });
    expect(esp(r.x.reculs.pourquoi)).toContain('Cette semaine, la barre est plus légère');
    expect(T.verifierPlan(r.p, r.e).erreurs).toEqual([]);
  });
  test('l\'arrondi va vers le bas, d\'au moins un cran', () => {
    expect(M.consigneAllegee({ etat: 'progression', zone: 'lourd', palier: 100, n: 3, ligne: { charge: 100, vise: 5 }, fondement: {} }, 3, true, {}, true, 2.5).ligne.charge).toBe(90);
    // 23/12/2026 (MOT1-3) — à la barre vide, rien de plus léger : la charge reste, les reps baissent. Juste au-dessus, on s'arrête à la barre vide.
    expect(M.consigneAllegee({ etat: 'progression', zone: 'lourd', palier: 20, n: 3, ligne: { charge: 20, vise: 5 }, fondement: {} }, 3, true, {}, true, 2.5).ligne).toMatchObject({ charge: 20, vise: 3 });
    expect(M.consigneAllegee({ etat: 'progression', zone: 'lourd', palier: 22.5, n: 3, ligne: { charge: 22.5, vise: 5 }, fondement: {} }, 3, true, {}, true, 2.5).ligne).toMatchObject({ charge: 20, vise: 5 });
    expect(M.consigneAllegee({ etat: 'progression', zone: 'lourd', palier: 22.5, n: 3, ligne: { charge: 22.5, vise: 5 }, fondement: {} }, 3, true, {}, true, 2.5).ligne.charge).toBe(20);
  });
  test('un accessoire (barre = false) garde sa charge et perd 2 reps ; la semaine allégée proposée par l’app aussi, et sa barre baisse de 10 % comme en décharge planifiée', () => {
    const c = { etat: 'progression', zone: 'hypertrophie', palier: 60, n: 3, ligne: { charge: 60, vise: 10 }, fondement: {} };
    expect(M.consigneAllegee(c, 3, true, {}, false, 2.5).ligne).toMatchObject({ charge: 60, vise: 8 });
    expect(M.consigneAllegee(c, 3, false, {}, false, 2.5).ligne).toMatchObject({ charge: 60, vise: 8 });
    // 17/12/2026 (T02 Q9 A, UNE règle pour les barres) : la semaine allégée proposée par l'app baisse AUSSI la barre principale de 10 %, mêmes reps.
    expect(M.consigneAllegee(c, 3, false, {}, true, 2.5).ligne).toMatchObject({ charge: 52.5, vise: 10 });
  });
  test('une charge inconnue ou le poids du corps ne baisse pas', () => {
    const c = { etat: 'progression', zone: 'hypertrophie', palier: 0, n: 3, ligne: { charge: 0, vise: 8 }, fondement: {} };
    expect(M.consigneAllegee(c, 3, true, {}, true, 2.5).ligne.charge).toBe(0);
  });
});
