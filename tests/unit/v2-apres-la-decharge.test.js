/** @jest-environment node */
//
// 165 — APRÈS UNE DÉCHARGE, le coach reprend sur la dernière séance NORMALE (MOTEUR §9.22, §14.4, §9.26).
// Décisions d'Aurélien, 24/10/2026. Une séance allégée (décharge planifiée ou semaine allégée acceptée) ne sert
// jamais de référence : consigne, palier, niveau validé, effort visé. Ses séries restent dans l'historique.

process.env.TZ = 'Europe/Paris';

require('../../v2/js/modele.js');
require('../../v2/js/profil.js');
require('../../v2/js/palier.js');
require('../../v2/js/periode.js');   // MOTEUR §9.51 ter : le moteur lit `THPeriode` (comme index.html, qui le charge avant lui)
const M = require('../../v2/js/moteur.js');

// Lundis : 5, 12, 19 oct. (normales), 26 oct. (décharge), 2 nov. (la reprise).
const jour = (m, d) => new Date(Date.UTC(2026, m - 1, d, 17)).toISOString();
const groupe = (id, debut, reps, extra) => ({
  seance: { id: id, debut: debut },
  series: reps.map((r, j) => Object.assign({ id: id + '-' + j, charge_kg: 80, reps: r, rpe: null, ressenti: null,
    type_serie: 'travail', validee_a: debut }, extra || {}))
});
const NORMALES = [
  groupe('A', jour(10, 5), [8, 8, 8, 8]), groupe('B', jour(10, 12), [8, 8, 8, 8]), groupe('C', jour(10, 19), [8, 8, 8, 8])
];
const DECHARGE = groupe('D', jour(10, 26), [6, 6]);
const AVANT = jour(11, 2);
const BASE = { mesure: 'charge_reps', reglage: 'normal', equipement: 'barre', intention: 'progresser' };
const PERIODE = [{ debut: '2026-10-26', fin: '2026-11-01' }];
const consigne = (groupes, plus) => M.consigneDExercice(groupes, null, AVANT, Object.assign({}, BASE, plus || {})).consigne;

describe('165 — la reprise après la décharge', () => {
  test('DISCRIMINANT — sans la période, la décharge sert de référence (le défaut mesuré)', () => {
    const k = consigne(NORMALES.concat([DECHARGE]));
    expect(k.n).toBe(2);
  });

  test('80 × 8 × 4, puis une décharge 80 × 6 × 2 : le lundi d’après repart de 80 × 8 (un cran de plus), sur 4 séries', () => {
    const avec = consigne(NORMALES.concat([DECHARGE]), { periodesAllegees: PERIODE });
    const sans = consigne(NORMALES);
    expect(avec).toEqual(sans);
    expect(avec.n).toBe(4);
    expect(avec.palier).toBe(80);
    expect(avec.ligne).toMatchObject({ charge: 82.5, vise: 6 });
  });

  test('une semaine allégée acceptée : même reprise', () => {
    const allegee = groupe('E', jour(10, 26), [6, 6]);
    expect(consigne(NORMALES.concat([allegee]), { periodesAllegees: [{ debut: '2026-10-25', fin: '2026-10-31' }] }))
      .toEqual(consigne(NORMALES));
  });

  test('« 3 et + » noté pendant la décharge : jamais compté, aucun test ensuite', () => {
    const facile = groupe('D', jour(10, 26), [6, 6], { rpe: 5, ressenti: null });
    facile.series.forEach((s) => { s.reserve = 3; });
    const k = consigne(NORMALES.concat([facile]), { periodesAllegees: PERIODE, reglage: 'franc' });
    expect(k.fondement && k.fondement.effortVise).toBeFalsy();
    expect(k.etat).not.toBe('test_propose_par_la_reserve');
    expect(k).toEqual(consigne(NORMALES, { reglage: 'franc' }));
  });

  test('les séries de la décharge restent dans les faits : la séance reste une présence', () => {
    const r = M.consigneDExercice(NORMALES.concat([DECHARGE]), null, AVANT, Object.assign({ periodesAllegees: PERIODE }, BASE));
    expect(r.consigne.etat).not.toBe('silence');
  });
});

// ── 09/12/2026 — LA DÉCHARGE RESTE UNE PRÉSENCE, AUSSI AVEC UNE ZONE DE PLAN (MOTEUR §9.22, §9.9) ────────────────
// Une séance neutre n'a aucune rep retenue : rangée par elles, elle sortait de la sous-histoire de la zone et la 1re séance
// d'après la décharge passait pour une « reprise après une pause » (cas du profil D : squat hebdomadaire, zone « lourd »).
describe('la décharge est une présence pour la reprise, avec une zone de plan', () => {
  const g = (id, debut, sets) => ({
    seance: { id: id, debut: debut, routine_id: 'R' },
    series: sets.map((s, k) => ({ id: id + k, charge_kg: s[0], reps: s[1], reserve: s[2], rpe: null, type_serie: 'travail', validee_a: debut }))
  });
  const HEBDO = [
    g('a', jour(10, 13), [[110, 5], [110, 5]]), g('b', jour(10, 20), [[115, 5], [115, 5]]), g('c', jour(10, 27), [[115, 5], [115, 5]]),
    g('d', jour(11, 3), [[120, 5, 0]]), g('e', jour(11, 10), [[120, 5, 0], [120, 5, 0]]), g('f', jour(11, 16), [[120, 3]]),
    g('x', jour(11, 30), [[120, 3]]), g('y', jour(12, 4), [[120, 3]])   // la décharge du 30/11 au 06/12
  ];
  const DEC = [{ debut: '2026-11-30', fin: '2026-12-06' }];
  const lundi = jour(12, 8);
  const calc = (h, avant, plus) => M.consigneDExercice(h, null, avant, Object.assign({}, BASE, { reglage: 'franc' }, plus || {})).consigne;

  test('DISCRIMINANT — avec la zone du plan, la séance d’après la décharge n’est PAS une reprise (comme sans zone)', () => {
    const sans = calc(HEBDO, lundi, { periodesAllegees: DEC });
    const avec = calc(HEBDO, lundi, { periodesAllegees: DEC, zonePlan: 'lourd' });
    expect(sans.etat).toBe('progression');
    expect(avec.etat).toBe('progression');
    expect(avec.ligne).toEqual(sans.ligne);
  });

  test('la décharge n’est jamais la référence de charge (I60) : la consigne reste celle de la dernière séance normale', () => {
    const avec = calc(HEBDO, lundi, { periodesAllegees: DEC, zonePlan: 'lourd' });
    expect(avec.fondement.date).toBe(jour(11, 16));
  });

  test('une vraie reprise (4 semaines sans AUCUNE séance de l’exercice) reste une reprise, avec ou sans zone', () => {
    const vieux = HEBDO.slice(0, 5);
    expect(calc(vieux, jour(12, 14)).etat).toBe('reprise_courte');
    expect(calc(vieux, jour(12, 14), { zonePlan: 'lourd' }).etat).toBe('reprise_courte');
  });

  test('une décharge seule dans la zone ne ferme pas l’historique : première fois dans la zone, comme avant', () => {
    const mix = [g('m1', jour(10, 12), [[80, 9], [80, 9]]), g('m2', jour(10, 19), [[80, 9], [80, 9]]), g('dd', jour(11, 30), [[120, 3]])];
    const r = M.consigneDExercice(mix, null, lundi, Object.assign({}, BASE, { zonePlan: 'lourd', periodesAllegees: DEC }));
    expect(r.consigne.fondement && r.consigne.fondement.zonePlan ? r.consigne.fondement.zonePlan.mode : 'premiere').toBe('premiere');
  });
});

// ── LE PLAN : pendant la décharge, ni « garde-en » ni question ; la feuille dit « Décharge » ────────────────
const S = require('../../v2/js/seance.js');
const T = require('../../v2/js/plan.js');
const esp = (s) => String(s).replace(/[\u00a0\u202f]/g, ' ');
const BLOC = { id: 'b1', dossier: 'Force', zone: 'lourd', debut: '2026-10-12', semaines: 4, decharge: true,
  statut: 'en_cours', exercices: ['couche'], precedent: null };
const K = { etat: 'progression', zone: 'lourd', palier: 125, niveau: 5, n: 4, ligne: { charge: 125, vise: 5 }, haut: null,
  fondement: { date: '2026-10-26T17:00:00.000Z', reps: [5, 5, 5, 5] } };
function decor(debut, extra) {
  let n = 0;
  const id = () => 's' + (++n);
  let se = S.creer({ id: 'S1', userId: 'u', idSerie: id });
  se = S.ajouterExercice(se, 'couche', id, { series: 4 });
  const e = Object.assign({ seance: { id: 'S1', debut: debut, edition: false, exercices: se.exercices },
    consignes: { couche: { consigne: K, libelles: M.libellesConsigne(K), compteur: { compteur: 0, meilleur: null, blocages: [] }, repli: null } },
    reglage: 'franc', paris: [], suites: {}, phase: 'maintien', catalogue: null,
    escalier: { cartes: [], compteurs: [], noms: { couche: 'Développé Couché (Barre)' }, seriesRoutine: { couche: 4 }, marches: [] },
    programme: { blocs: [BLOC], lignes: [] } }, extra || {});
  return { e, p: T.planDeSeance(e) };
}

describe('165 — pendant la décharge, le coach ne demande pas l’effort', () => {
  test('DISCRIMINANT — le même exercice, la semaine d’avant : une réserve visée ; en décharge : aucune', () => {
    const normal = decor('2026-10-28T10:00:00+00:00').p.exercices[0];
    expect(normal.reserveVisee).not.toBeNull();
    const d = decor('2026-11-03T10:00:00+00:00');
    const x = d.p.exercices[0];
    expect(x.consigne.allegee.decharge).toBe(true);
    expect(x.reserveVisee).toBeNull();
    expect(x.effortVise).toBeNull();
    expect(x.questionReserve).toBeNull();
    expect(T.verifierPlan(d.p, d.e).erreurs).toEqual([]);
  });

  test('la feuille « Pourquoi » dit « Décharge », avec sa semaine', () => {
    const x = decor('2026-11-03T10:00:00+00:00').p.exercices[0];
    expect(esp(x.pourquoi.etat)).toBe('Décharge, semaine 4 sur 4 : moins de séries, avec de la marge. ' +
      '2 séries au lieu de 4. 125 kg × 3 au lieu de 125 kg × 5.');
  });

  test('la décharge acceptée s’appelle aussi « Décharge », sans sa semaine', () => {
    const a = M.consigneAllegee(K, 4);
    expect(esp(M.pourquoiConsigne(a, 'normal', '2026-11-03T10:00:00+00:00').etat)).toMatch(/^Décharge : /);
  });

  test('I59 forgé — un effort visé sur une consigne allégée', () => {
    const d = decor('2026-11-03T10:00:00+00:00');
    const f = JSON.parse(JSON.stringify(d.p));
    f.exercices[0].effortVise = { visee: 2, serie: 3, reponse: null, demande: true, effet: null, phrase: null };
    f.exercices[0].reserveVisee = 2;
    expect(T.verifierPlan(f, d.e).erreurs.filter((x) => /^I59/.test(x)).length).toBeGreaterThan(0);
  });

  test('I60 forgé — une consigne qui cite une séance de la décharge comme référence', () => {
    const d = decor('2026-11-03T10:00:00+00:00', { periodesAllegees: [{ debut: '2026-10-26', fin: '2026-11-01' }] });
    expect(T.verifierPlan(d.p, d.e).erreurs.filter((x) => /^I60/.test(x)).length).toBe(1);
    const ok = decor('2026-11-03T10:00:00+00:00', { periodesAllegees: [{ debut: '2026-11-02', fin: '2026-11-08' }] });
    expect(T.verifierPlan(ok.p, ok.e).erreurs.filter((x) => /^I60/.test(x))).toEqual([]);
  });
});
