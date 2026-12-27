/** @jest-environment node */
//
// 191 — LA PRUDENCE DE MONTÉE, SELON L'ÂGE ET L'EXPÉRIENCE (MOTEUR §9.1.2, delta 191, décision d'Aurélien du 30/10/2026).
//   · plafond des sauts de plusieurs crans à +10 % POUR TOUS (12/12/2026 : l'ancien plafond de 15 % est supprimé, l'âge ne change plus le plafond) ;
//   · TOUT débutant : un cran à la fois (dépassement, calage ; décision 142, 03/12/2026, plus de seuil d'âge) ;
//   · un cran seul reste permis ; l'année de naissance absente : aucune de ces règles, jamais un âge deviné ;
//   · un seul prédicat, lu par le plafond, le calage, le dépassement et I71 / I73.

process.env.TZ = 'Europe/Paris';
const fs = require('fs');
const path = require('path');
require('../../v2/js/modele.js');
require('../../v2/js/palier.js');
require('../../v2/js/profil.js');
require('../../v2/js/periode.js');   // MOTEUR §9.51 ter : le moteur lit `THPeriode` (comme index.html, qui le charge avant lui)
const M = require('../../v2/js/moteur.js');
const P = require('../../v2/js/profil.js');
const T = require('../../v2/js/plan.js');

const AUJOURDHUI = new Date(2026, 9, 30);           // 30/10/2026
const profilNe = (annee, anciennete) => ({ anciennete: anciennete || null, date_naissance: annee === null ? null : annee + '-01-01' });
const ans = (n) => 2026 - n;                         // né le 1er janvier : l'âge au 30/10/2026

// ── 1. Le prédicat ────────────────────────────────────────────────────────────────────────────────────────────────────
describe('191 — prudenceDeMontee : un seul prédicat', () => {
  test('⚠️ décision 142 (03/12/2026) : débutant à 30, 49, 50 et 55 ans, le même : plafond à 10 % et « un cran à la fois »', () => {
    [30, 49, 50, 55].forEach((a) => {
      expect(P.prudenceDuProfil(profilNe(ans(a), 'moins_1_an'), AUJOURDHUI)).toEqual({ plafond: 0.10, unCran: true, raison: 'debutant', parSeance: false, chargeAvantLesReps: { barre: false, autre: false } });
    });
  });
  test('⚠️ 64 et 65 ans, intermédiaire : le même plafond à 10 % que tout le monde, JAMAIS « un cran à la fois », aucune raison', () => {
    [64, 65, 80].forEach((a) => expect(P.prudenceDuProfil(profilNe(ans(a), '1_a_3_ans'), AUJOURDHUI)).toEqual({ plafond: 0.10, unCran: false, raison: null, parSeance: false, chargeAvantLesReps: { barre: false, autre: false } }));
  });
  test('l’âge ne change plus le plafond : 64 ans, 65 ans, 40 ans, le même 10 %', () => {
    expect(P.prudenceDuProfil({ anciennete: '1_a_3_ans', date_naissance: '1961-12-31' }, AUJOURDHUI).plafond).toBe(0.10);
    expect(P.prudenceDuProfil({ anciennete: '1_a_3_ans', date_naissance: '1961-10-30' }, AUJOURDHUI).plafond).toBe(0.10);
    expect(P.prudenceDuProfil({ anciennete: '1_a_3_ans', date_naissance: '1986-01-01' }, AUJOURDHUI).plafond).toBe(0.10);
  });
  test('⚠️ année absente : aucune règle d’âge — jamais un âge deviné (le débutant garde son plafond, rien de plus)', () => {
    expect(P.prudenceDuProfil(profilNe(null, 'moins_1_an'), AUJOURDHUI)).toEqual({ plafond: 0.10, unCran: true, raison: 'debutant', parSeance: false, chargeAvantLesReps: { barre: false, autre: false } });
    expect(P.prudenceDuProfil(profilNe(null, 'plus_5_ans'), AUJOURDHUI)).toEqual({ plafond: 0.10, unCran: false, raison: null, parSeance: false, chargeAvantLesReps: { barre: false, autre: false } });
    expect(P.prudenceDuProfil({}, AUJOURDHUI).raison).toBeNull();
    expect(P.prudenceDuProfil(null, AUJOURDHUI).raison).toBeNull();
    expect(P.prudenceDuProfil({ anciennete: 'moins_1_an', date_naissance: 'pas-une-date' }, AUJOURDHUI).unCran).toBe(true);   // le débutant, sans âge
    expect(P.prudenceDuProfil({ anciennete: '1_a_3_ans', date_naissance: 'pas-une-date' }, AUJOURDHUI).unCran).toBe(false);   // témoin : un non-débutant
    // Sans date de référence : l'âge reste inconnu.
    expect(P.prudenceDuProfil(profilNe(ans(70), '1_a_3_ans'), undefined).plafond).toBe(0.10);
  });
  test('prudenceEffective : une prudence donnée l’emporte ; sans elle, le seul débutant (sans âge)', () => {
    expect(M.prudenceEffective(true, undefined)).toEqual({ plafond: 0.10, unCran: true, raison: 'debutant', parSeance: false, chargeAvantLesReps: { barre: false, autre: false } });
    expect(M.prudenceEffective(false, undefined)).toEqual({ plafond: 0.10, unCran: false, raison: null, parSeance: false, chargeAvantLesReps: { barre: false, autre: false } });
    expect(M.prudenceEffective(false, { plafond: 0.10, unCran: true, raison: 'debutant' })).toEqual({ plafond: 0.10, unCran: true, raison: 'debutant', parSeance: false, chargeAvantLesReps: { barre: false, autre: false } });
    expect(M.prudenceEffective(true, { plafond: 'x' }).plafond).toBe(0.10);
  });
});

// ── 2. Le dépassement (186) ───────────────────────────────────────────────────────────────────────────────────────────
let n = 0;
const brute = (kg, reps) => ({ id: 'r' + (++n), rang: n, charge_kg: kg, reps, rpe: null, ressenti: null, type_serie: 'travail', exercise_slug: 'dc' });
const OPTIONS = { mesure: 'charge_reps', equipement: 'barre', intention: 'progresser', reglage: 'franc', edition: false };
const jourN = (i) => new Date(Date.UTC(2026, 8, 1 + i * 3, 18)).toISOString();
const groupes = (liste) => liste.map(([kg, reps], i) => ({ seance: { id: 'H' + i, debut: jourN(i) },
  series: (Array.isArray(reps) ? reps : [reps, reps, reps]).map((r) => brute(kg, r)) }));
const avantDe = (liste) => new Date(Date.parse(jourN(liste.length - 1)) + 3 * 864e5).toISOString();
const toutes = (liste) => liste.map((_, i) => 'H' + i);
const SEANCES = [[60, [11, 10, 10]], [60, [11, 10, 10]], [60, [11, 10, 10]], [60, [11, 10, 10]], [60, 15]];
const consigne = (o) => M.consigneDExercice(groupes(SEANCES), undefined, avantDe(SEANCES),
  Object.assign({}, OPTIONS, { seancesSousConsigne: toutes(SEANCES) }, o || {}));
const haut = (c) => (c.consigne.haut ? c.consigne.haut.charge : null);
const prudence = (annee, anciennete) => P.prudenceDuProfil(profilNe(annee === null ? null : ans(annee), anciennete), AUJOURDHUI);

describe('191 — le dépassement : 60 kg × 15 en Franc (deux crans : 65 kg, soit 8,3 %)', () => {
  test('prémisse — sans prudence, deux crans : 65 kg', () => {
    expect(haut(consigne())).toBe(65);
    expect(consigne().consigne.fondement.crans).toBe(2);
  });
  test('⚠️ DISCRIMINANT — le plafond est le même à 64 et à 65 ans : deux crans, 65 kg, aucune phrase de prudence', () => {
    [64, 65].forEach((a) => {
      const c = consigne({ prudence: prudence(a, '1_a_3_ans'), debutant: false });
      expect(haut(c)).toBe(65);
      expect(c.consigne.fondement.prudence).toBeUndefined();
    });
  });
  test('⚠️ DISCRIMINANT — le plafond de 10 % pour tous : 40 kg × 15 (deux crans = 45 kg, +12,5 %) monte d\'un seul cran, 42,5 kg, sans phrase de prudence', () => {
    const l = [[40, [11, 10, 10]], [40, [11, 10, 10]], [40, [11, 10, 10]], [40, [11, 10, 10]], [40, 15]];
    const c = M.consigneDExercice(groupes(l), undefined, avantDe(l), Object.assign({}, OPTIONS, { seancesSousConsigne: toutes(l) }));
    expect(haut(c)).toBe(42.5);
    expect(c.consigne.fondement.prudence).toBeUndefined();
  });
  test('⚠️ DISCRIMINANT (décision 142) — tout débutant : UN cran, quel que soit le plafond ni l\'âge (même quand deux crans passeraient sous 10 %)', () => {
    // 100 kg × 24 : deux crans = 105 kg (5 %), passent même à 10 % — le débutant de 50 ans n'en prend qu'un.
    const l = [[100, [11, 10, 10]], [100, [11, 10, 10]], [100, [11, 10, 10]], [100, [11, 10, 10]], [100, [24, 24, 24]]];
    const o = { reglage: 'normal', seancesSousConsigne: toutes(l) };
    const f = (p, d) => M.consigneDExercice(groupes(l), undefined, avantDe(l), Object.assign({}, OPTIONS, o, { prudence: p, debutant: d }));
    expect(haut(f(prudence(30, 'moins_1_an'), true))).toBe(102.5);          // débutant de 30 ans : UN cran (sur main : 107.5, trois crans sous 10 %)
    expect(haut(f(prudence(55, 'moins_1_an'), true))).toBe(102.5);          // débutant de 55 ans : inchangé
    expect(haut(f(prudence(30, '1_a_3_ans'), false))).toBe(107.5);          // témoin : un non-débutant ne change pas
    const c = f(prudence(50, 'moins_1_an'), true);
    expect(haut(c)).toBe(102.5);
    expect(c.consigne.fondement.prudence).toEqual({ quoi: 'un_cran', raison: 'debutant' });
    expect(M.pourquoiConsigne(c.consigne, 'normal', avantDe(l)).etat.replace(/[  ]/g, ' ')).toContain('Un cran à la fois : les coachs montent petit au début, pour que la charge continue de monter.');
    expect(haut(f(prudence(49, 'moins_1_an'), true))).toBe(102.5);          // 49 ans : le même
  });
  test('un cran seul reste TOUJOURS permis : la prudence ralentit la montée, elle ne la bloque pas', () => {
    const l = SEANCES.slice(0, 4).concat([[60, 13]]);                        // +1 à +2 reps au-dessus du haut : un cran de toute façon
    const c = M.consigneDExercice(groupes(l), undefined, avantDe(l), Object.assign({}, OPTIONS, { seancesSousConsigne: toutes(l),
      prudence: prudence(60, 'moins_1_an'), debutant: true }));
    expect(c.consigne.haut && M.ligneQuiEssaie(c.consigne).charge).toBe(62.5);
    expect(c.consigne.fondement.prudence).toBeUndefined();                    // rien n'a été ralenti : pas de phrase
  });
  test('année absente : le débutant garde son plafond à 10 % ET monte d\'un cran à la fois (décision 142 : aucun âge requis)', () => {
    const c = consigne({ prudence: prudence(null, 'moins_1_an'), debutant: true });
    expect(haut(c)).toBe(62.5);                                              // un cran seul, même si deux passeraient sous 10 %
    const l = [[100, [11, 10, 10]], [100, [11, 10, 10]], [100, [11, 10, 10]], [100, [11, 10, 10]], [100, [24, 24, 24]]];
    const d = M.consigneDExercice(groupes(l), undefined, avantDe(l), Object.assign({}, OPTIONS, { reglage: 'normal', seancesSousConsigne: toutes(l),
      prudence: prudence(null, 'moins_1_an'), debutant: true }));
    expect(haut(d)).toBe(102.5);
  });
  test('sans option `prudence`, le seul `debutant` fait comme avant 191 (compatibilité)', () => {
    expect(haut(consigne({ debutant: true }))).toBe(62.5);
    expect(haut(consigne({ debutant: false }))).toBe(65);
  });
});

// ── 3. Le calage (187) ────────────────────────────────────────────────────────────────────────────────────────────────
describe('191 — le calage : réserve 3 ou plus → +2 crans, +1 cran pour tout débutant', () => {
  const calage = (p, debutant, serie) => M.calagePremiereFois({ debutant, prudence: p, equipement: 'machine', salle: null, mesure: 'charge_reps', reps: 10,
    prochain: 'travail', series: [serie || { charge: 100, reps: 10, ressenti: 'reste_3_plus', chauffe: false }] });
  test('⚠️ DISCRIMINANT (18/12/2026) — tout débutant cherche par un saut franc : « 3 ou plus » → +25 % au cran (une machine à 100 kg : 125, pas un cran) ; un non-débutant : deux crans sous +10 %', () => {
    [30, 49, 55].forEach((a) => expect(calage(prudence(a, 'moins_1_an'), true).suivante.charge).toBeGreaterThanOrEqual(125 - 1e-9));
    const jeune = calage(prudence(30, '1_a_3_ans'), false), vieux = calage(prudence(30, 'moins_1_an'), true);
    expect(jeune.suivante.crans).toBeGreaterThan(1);   // 22/12/2026 : le saut de recherche vaut pour tous
    expect(vieux.recherche).toBe('large');
    expect(vieux.suivante.pourquoi).toBe('facile');
    expect(vieux.suivante.precedente).toBeLessThan(125);
    expect(M.libellesCalage(vieux).pourquoi).toMatch(/^100.kg.×.10, 3 ou \+ en réserve : je monte de 25.kg\.$/);
    expect(jeune.recherche).toBe('large');
    expect(jeune.suivante.pourquoi).toBe('facile');
  });
  test('un cran seul reste permis : « il en restait 2 » → un cran, avec ou sans prudence', () => {
    const s = { charge: 100, reps: 12, ressenti: 'reste_2', chauffe: false };
    expect(calage(prudence(60, 'moins_1_an'), true, s).suivante.crans).toBe(1);
    expect(calage(prudence(60, 'moins_1_an'), true, s).prudence).toBeNull();
  });
  test('année absente : le débutant cherche par un saut franc au calage, sans âge requis (« un cran à la fois » reste entre les séances)', () => {
    const c = calage(prudence(null, 'moins_1_an'), true);
    expect(c.suivante.crans).toBeGreaterThan(1);
    expect(c.unCran).toBe(true);                                   // la prudence de PROGRESSION reste celle du débutant
    expect(c.recherche).toBe('large');
  });
  test('65 ans ou non, intermédiaire : le plafond du calage est 10 % pour tous (la proposition est ramenée sous le plafond), les approches restent', () => {
    const p = prudence(65, '1_a_3_ans');
    const c = M.calagePremiereFois({ debutant: false, prudence: p, equipement: 'machine', salle: { materiel: 'machine', charges: [10, 12, 14, 16, 18, 20, 30], isolation: false },
      mesure: 'charge_reps', reps: 10, prochain: 'travail', series: [{ charge: 20, reps: 10, ressenti: 'reste_3_plus', chauffe: false }] });
    expect(c.plafond).toBe(0.10);
    // 20 kg + 10 % = 22 kg : un cran (30 kg) dépasse ; la salle n'a rien entre 20 et 30 → un seul cran permis, ramené à la même charge ou au cran.
    expect(c.suivante.charge).toBeLessThanOrEqual(30);
    const ordinaire = M.calagePremiereFois({ debutant: false, prudence: prudence(64, '1_a_3_ans'), equipement: 'machine', salle: null,
      mesure: 'charge_reps', reps: 10, prochain: 'travail', series: [{ charge: 20, reps: 10, ressenti: 'reste_3_plus', chauffe: false }] });
    expect(ordinaire.plafond).toBe(0.10);
  });
});

// ── 4. Les invariants lisent la prudence du plan ─────────────────────────────────────────────────────────────────────────
describe('191 — I71 et I73 lisent la prudence du plan', () => {
  test('⚠️ le plan porte sa prudence : celle qu’on lui donne, sinon celle du seul débutant', () => {
    const src = fs.readFileSync(path.join(__dirname, '../../v2/js/plan.js'), 'utf8');
    expect(src).toMatch(/prudence: prudenceDuPlan\(e\)/);
    expect(src).toMatch(/prudence: prudenceDuPlan\(e\), equipement: cat\.equipement/);
  });
  const S = require('../../v2/js/seance.js');
  function decor(prud) {
    let i = 0;
    const id = () => 's' + (++i);
    let se = S.creer({ id: 'S1', userId: 'u', idSerie: id });
    se = S.ajouterExercice(se, 'dc', id, { series: 3 });
    const c = M.consigneDExercice(groupes(SEANCES), undefined, avantDe(SEANCES), Object.assign({}, OPTIONS, { seancesSousConsigne: toutes(SEANCES) }));
    const e = { seance: { id: 'S1', debut: avantDe(SEANCES), edition: false, exercices: se.exercices }, consignes: { dc: c }, reglage: 'franc', paris: [],
      suites: {}, phase: 'maintien', catalogue: null, prudence: prud,
      escalier: { cartes: [], compteurs: [], noms: { dc: 'Développé Couché (Barre)' }, seriesRoutine: { dc: 3 }, marches: [] } };
    return { e, p: T.planDeSeance(e) };
  }
  const erreursI71 = (d, f) => {
    const g = JSON.parse(JSON.stringify(d.p));
    const k = g.exercices[0].consigne;
    k.fondement = Object.assign({}, k.fondement, f);
    k.ligne = Object.assign({}, k.ligne, { charge: 40 });
    k.haut = { charge: 44, vise: 8, n: 1 };
    return T.verifierPlan(g, d.e).erreurs.filter((x) => /^I71/.test(x)).join('|');
  };
  test('I71 — le plan porte la prudence qu’on lui donne ; sans elle, celle du seul débutant', () => {
    expect(decor({ plafond: 0.10, unCran: true, raison: 'debutant' }).p.prudence).toEqual({ plafond: 0.10, unCran: true, raison: 'debutant', parSeance: false, chargeAvantLesReps: { barre: false, autre: false } });
    expect(decor(undefined).p.prudence).toEqual({ plafond: 0.10, unCran: false, raison: null, parSeance: false, chargeAvantLesReps: { barre: false, autre: false } });
  });
  test('I71 — ⚠️ DISCRIMINANT : un saut de plusieurs crans avec « un cran à la fois », ou un plafond de 15 %, est refusé', () => {
    expect(erreursI71(decor({ plafond: 0.10, unCran: false, raison: null }), { crans: 2, plafond: 0.10 })).toBe('');
    expect(erreursI71(decor({ plafond: 0.10, unCran: false, raison: null }), { crans: 2, plafond: 0.15 })).toMatch(/prudence de montée/);
    expect(erreursI71(decor({ plafond: 0.10, unCran: true, raison: 'debutant' }), { crans: 2, plafond: 0.10 })).toMatch(/un cran à la fois/);
  });
  test('I73 — un plafond de calage plus haut que celui de la prudence, ou deux crans quand elle dit un cran, est refusé', () => {
    const d = decor({ plafond: 0.10, unCran: true, raison: 'debutant' });
    const g = JSON.parse(JSON.stringify(d.p));
    g.exercices[0].calage = { plafond: 0.15, plancher: 20, n: 10, suivante: { charge: 120, reps: 10, role: 'montee', pourquoi: 'facile', crans: 2, depuis: 100 }, iSerie: null };
    g.exercices[0].consigne = Object.assign({}, g.exercices[0].consigne, { etat: 'silence', raison: 'premiere_fois' });
    const e = T.verifierPlan(g, d.e).erreurs.filter((x) => /^I73/.test(x)).join('|');
    expect(e).toMatch(/la prudence de montée dit 10 %/);
    expect(e).toMatch(/2 crans, un seul à la fois/);
  });
});
