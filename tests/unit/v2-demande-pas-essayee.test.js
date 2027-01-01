/** @jest-environment node */
// 01/01/2027 — une demande pas essayée reste la demande (delta `2027-01-01-la-demande-pas-essayee-reste.md`).
// Plus lourd que la demande, raté, puis plus léger : la séance suivante redonne la demande, jamais la charge ratée.
['palier', 'modele', 'profil', 'periode', 'tours', 'semaine', 'generateur', 'seance'].forEach((f) => require('../../v2/js/' + f + '.js'));
const M = require('../../v2/js/moteur.js'), S = require('../../v2/js/seance.js'), T = require('../../v2/js/plan.js'), P = require('../../v2/js/pourquoi.js');

const JOUR = 86400000, DEPART = Date.parse('2026-06-01T17:00:00Z');
const RESSENTI = { 0: 'reste_0', 1: 'reste_1', 2: 'reste_2' };
const le = (j) => new Date(DEPART + j * JOUR).toISOString();
const sp = (t) => String(t).replace(/[\u00a0\u202f]/g, ' ');
const fois = (kg, reps, r, n) => Array.from({ length: n || 3 }, () => [kg, reps, r]);
// Une histoire : `[[jour, [[kg, reps, réserve], …]], …]`, et le jour de la séance qui s'ouvre.
const options = (h, o) => Object.assign({ slug: 'x', mesure: 'charge_reps', reglage: 'normal', equipement: 'barre', objectif: 'muscle', debutant: false, intention: 'progresser',
  seancesSousConsigne: h.map((x, i) => 's' + i), zoneEcrite: 'mix', correction: 'mix' }, o);
const groupes = (h) => h.map(([j, series], i) => ({ seance: { debut: le(j), id: 's' + i },
    series: series.map(([kg, reps, r], k) => ({ id: i + '-' + k, charge_kg: kg, reps, type_serie: 'travail', ressenti: RESSENTI[r] || null, validee_a: le(j), rang: k + 1 })) }));
const lire = (h, jour, o) => M.consigneDExercice(groupes(h), {}, le(jour), options(h, o));
const demande = (h, jour, o) => { const l = lire(h, jour, o).consigne.ligne; return l && [l.charge, l.vise]; };

const REPLIS = [[75, 8, 1], [75, 8, 1]];
const RATE = [[90, 2, 0]].concat(REPLIS);
const HAUT = [[0, fois(87.5, 7, 2)], [7, fois(87.5, 8, 2)], [14, fois(87.5, 8, 2)]];       // le haut de la zone : 90 kg × 6 viendrait ensuite
const TENUE = [[0, fois(87.5, 8, 2)], [7, fois(90, 6, 2)], [14, fois(90, 6, 2)]];          // 90 kg, la charge de travail
const ZERO = TENUE.concat([[21, [[90, 0, 0]].concat(REPLIS)]]);

describe('la séance d’après redonne la demande, jamais la charge ratée', () => {
  const CAS = [
    ['une pause (87,5 demandés)', HAUT, 41, 87.5],
    ['plus de douze semaines (85 demandés)', HAUT, 104, 85],
    ['plus de douze semaines, à la charge de travail', TENUE, 134, 87.5],
    ['plus d’un an', TENUE, 420, 72.5],
    ['la séance plus légère après un 0 rep', ZERO, 24, 85]
  ];
  const cas = [];
  CAS.forEach((c) => [[90, 0], [90, 2], [90, 5], [92.5, 2], [100, 1]].forEach((s) => cas.push(c.concat([s]))));
  test.each(cas)('⚠️ %s, essai %#', (nom, h, jour, attendue, [kg, reps]) => {
    const avant = demande(h, jour);
    expect(avant[0]).toBe(attendue);
    expect(demande(h.concat([[jour, [[kg, reps, 0]].concat(REPLIS)]]), jour + 4)).toEqual(avant);
  });
  test('⚠️ deux fois de suite : la même demande', () => {
    const rate = [[90, 2, 0]].concat(REPLIS);
    expect(demande(HAUT.concat([[41, rate], [44, rate]]), 47)).toEqual([87.5, 8]);
  });
  // Une nouvelle pause se compte depuis la dernière séance FAITE, même restée sans réponse, et jamais plus lourd que la demande.
  test.each([['59 jours', 41, 100], ['190 jours', 200, 390]])('⚠️ une nouvelle pause de %s : comme si la demande avait été tenue', (nom, j, apres) => {
    const d = demande(HAUT, j);
    expect(demande(HAUT.concat([[j, RATE]]), apres)[0]).toBeGreaterThanOrEqual(demande(HAUT.concat([[j, fois(d[0], d[1], 2)]]), apres)[0]);
    expect(demande(HAUT.concat([[j, RATE]]), apres)[0]).toBeLessThanOrEqual(d[0]);
  });
  test('⚠️ une nouvelle pause de plus de douze semaines compte : un cran de moins', () => {
    expect(demande(HAUT.concat([[41, RATE]]), 131)[0]).toBe(85);
  });
  test('⚠️ une nouvelle pause ne ramène pas la charge ratée', () => {
    expect(demande(TENUE.concat([[134, RATE]]), 160)[0]).toBe(87.5);
  });
  test('⚠️ une séance tous les 35 jours : jamais lue comme un an d’absence', () => {
    let h = HAUT;
    for (let j = 49; j < 399; j += 35) h = h.concat([[j, RATE]]);
    expect(demande(h, 399)[0]).toBe(87.5);
  });
  test.each([['sans coach', { sans_coach: true }, 87.5, 6], ['un test seul', { type_serie: 'test' }, 90, 1]])('⚠️ %s entre les deux : la demande reste', (nom, champs, kg, reps) => {
    const g = groupes(HAUT.concat([[41, RATE], [45, [[kg, reps, 0]]]]));
    g[g.length - 1].series.forEach((s) => Object.assign(s, champs));
    const l = M.consigneDExercice(g, {}, le(49), options(g)).consigne.ligne;
    expect([l.charge, l.vise]).toEqual([87.5, 8]);
  });
  test('⚠️ les séries plus légères ratées aussi : la demande reste', () => {
    expect(demande(HAUT.concat([[41, [[90, 2, 0], [75, 3, 0]]]]), 45)).toEqual([87.5, 8]);
  });
  const enRecul = [];
  CAS.forEach((c) => [[90, 2], [90, 5]].forEach((s) => enRecul.push(c.slice(0, 3).concat([s]))));
  test.each(enRecul)('⚠️ les séries plus légères notées « recul », %s, essai %#', (nom, h, jour, [kg, reps]) => {
    const g = groupes(h.concat([[jour, [[kg, reps, 0]].concat(REPLIS)]]));
    g[g.length - 1].series.slice(1).forEach((s) => { s.type_serie = 'recul'; });
    const l = M.consigneDExercice(g, {}, le(jour + 4), options(g)).consigne.ligne;
    expect([l.charge, l.vise]).toEqual(demande(h, jour));
  });
  describe('au lest (10 kg demandés, 15 kg × 3 raté)', () => {
    const lest = { equipement: 'poids_du_corps', charge: 'lest', poidsCorps: 80 }, L = [[0, fois(10, 8, 2)], [7, fois(10, 8, 2)]];
    test.each([5, 0])('⚠️ finie à %s kg : la demande reste ; cent jours après, la pause compte', (repli) => {
      const h = L.concat([[14, [[15, 3, 0], [repli, 8, 1], [repli, 8, 1]]]]);
      expect(demande(h, 18, lest)).toEqual(demande(L, 14, lest));
      expect(demande(h, 114, lest)).toEqual(demande(L.concat([[14, fois(10, 8, 2)]]), 114, lest));
    });
  });
  test.each([['normal', false], ['prudent', false], ['franc', false], ['normal', true]])('⚠️ rythme %s, débutant %s', (reglage, debutant) => {
    const o = { reglage, debutant }, avant = demande(TENUE, 134, o);
    expect(demande(TENUE.concat([[134, [[90, 2, 0]].concat(REPLIS)]]), 138, o)).toEqual(avant);
  });
});

test('⚠️ une nouvelle zone juste après : jamais plus lourd que ce qui vient de rater', () => {
  expect(demande(HAUT.concat([[41, RATE]]), 48, { zoneEcrite: 'lourd', correction: 'lourd' })).toEqual([87.5, 5]);
});

describe('la demande essayée ensuite reprend le cours ordinaire', () => {
  test('⚠️ 0 rep, puis 90 raté, puis 85 tenu : retour à 90, comme sans la séance du milieu', () => {
    const tenu = fois(85, 7, 1);
    expect(demande(ZERO.concat([[24, tenu]]), 28)).toEqual([90, 6]);
    expect(demande(ZERO.concat([[24, [[90, 1, 0]].concat(REPLIS)], [28, tenu]]), 31)).toEqual([90, 6]);
  });
  test('la demande ratée à son tour : la charge baisse', () => {
    expect(demande(TENUE.concat([[134, [[90, 2, 0]].concat(REPLIS)], [138, [[87.5, 2, 0]].concat(REPLIS)]]), 141)[0]).toBeLessThan(87.5);
  });
});

describe('ce qui ne change pas', () => {
  test('plus lourd et TENU dans la zone après la pause : la pause est finie, 90 revient', () => {
    expect(demande(TENUE.concat([[134, [[90, 6, 1]].concat(REPLIS)]]), 138)[0]).toBe(90);
  });
  test('la demande ratée, sans rien de plus lourd : la séance la juge', () => {
    expect(demande(TENUE.concat([[17, [[90, 2, 0]].concat(REPLIS)]]), 21)).toEqual([85, 7]);
  });
  test('travailler toute la séance plus lourd n’est pas un essai abandonné', () => {
    expect(lire(TENUE.concat([[134, fois(90, 5, 0)]]), 138).consigne.fondement.demandeIntacte).toBeUndefined();
  });
  test('une séance importée n’a rien reçu : lecture d’avant', () => {
    expect(demande(HAUT.concat([[41, [[90, 2, 0]].concat(REPLIS)]]), 45, { seancesSousConsigne: ['s0', 's1', 's2'] })[0]).toBe(75);
  });
});

describe('le coach le dit', () => {
  const h = HAUT.concat([[41, [[90, 2, 0]].concat(REPLIS)]]);
  test('⚠️ la ligne grise et « Pourquoi ? » nomment le raté, et le plan tient ses invariants', () => {
    const lue = lire(h, 45);
    expect(sp(lue.libelles.gris)).toBe('Dimanche : 90 kg × 2, pas encore. On garde 87,5 kg × 8.');
    let n = 0;
    const s = S.ajouterExercice(S.creer({ id: 'S', userId: 'u', idSerie: () => 'i' + (++n) }), 'x', () => 'i' + (++n), { series: 3 });
    const e = { seance: { id: 'S', debut: le(45), edition: false, exercices: s.exercices, gestes: [] }, consignes: { x: lue }, reglage: 'normal', objectif: 'muscle', debutant: false, paris: [],
      suites: {}, precedents: {}, reculs: {}, catalogue: { x: { nom: 'Couché', equipement: 'barre', mesure: 'charge_reps', pas: 2.5, famille: null, muscles_primaires: ['pectoraux'], muscles_secondaires: [], muscles_stabilisateurs: [] } } };
    const p = T.planDeSeance(e);
    expect(T.verifierPlan(p, e).erreurs).toEqual([]);
    expect(p.exercices[0].lignes.every((l) => l.charge === 87.5 && l.vise === 8)).toBe(true);
  });
  test('⚠️ la feuille « Pourquoi ? » dit la même chose', () => {
    const c = lire(h, 45), lecture = M.lectureDuPourquoi(groupes(h), {}, le(45), options(h), c.consigne, {});
    const f = P.feuille({ slug: 'x', consigne: c.consigne, lecture, plan: { zone: 'mix', origine: 'routine' }, pourquoi: M.pourquoiConsigne(c.consigne, 'normal', le(45), { sansDonc: true }), exercice: null, reglage: 'normal', debut: le(45), fini: false, premierPari: null });
    expect(sp(JSON.stringify(f))).toContain('90 kg × 2, ce n’est pas encore passé. Je garde 87,5 kg.');
    expect(sp(JSON.stringify(f))).not.toContain('undefined');
  });
  test('⚠️ la séance citée n’est pas dite « laissée de côté » ; une séance sans coach entre les deux, si', () => {
    expect(lire(h, 45).nonLues).toBeUndefined();
    const g = groupes(h.concat([[43, [[87.5, 6, 0]]]]));
    g[g.length - 1].series.forEach((s) => { s.sans_coach = true; });
    expect(M.consigneDExercice(g, {}, le(47), options(g)).nonLues.map((x) => x.cause)).toEqual(['sans_coach']);
  });
  test('⚠️ l’annonce de fin d’exercice est écrite sur la séance du jour (I167), et le plan d’après n’a rien à redire (I280)', () => {
    const avant = groupes(HAUT), jour = groupes(h)[3], opt = options(HAUT), consigne = M.consigneDExercice(avant, {}, le(41), opt);
    const s = M.suiteDExercice(avant, jour, {}, le(41.1), Object.assign({}, options(h), { sousConsigne: true }));
    const series = jour.series.map((q) => Object.assign({ source: 'app' }, q));
    const e = { seance: { id: 's3', debut: le(41), edition: false, exercices: [{ exercise_slug: 'x', series }], gestes: [] }, consignes: { x: consigne }, reglage: 'normal', objectif: 'muscle', debutant: false, paris: [], reculs: {},
      suites: { x: { consigne: s.apres.consigne, cranSuivant: s.cranSuivant, cranSuivantApprochee: s.cranSuivantApprochee === true, testConfirme: s.testConfirme === true } } };
    const p = T.planDeSeance(e), c = p.exercices[0].constat;
    expect(sp(c.suite)).toMatch(/87,5 kg × 8/);
    expect([c.chargeRepetee, c.suiteDate]).toEqual([true, c.jourDuConstat]);
    expect(T.verifierPlan(p, e).erreurs.filter((x) => /^I167/.test(x))).toEqual([]);
    const s2 = S.ajouterExercice(S.creer({ id: 'S2', userId: 'u', idSerie: () => 'k' }), 'x', () => 'k1', { series: 3 });
    const e2 = { seance: { id: 'S2', debut: le(45), edition: false, exercices: s2.exercices, gestes: [] }, consignes: { x: lire(h, 45) }, reglage: 'normal', objectif: 'muscle', debutant: false, paris: [], suites: {}, reculs: {}, precedents: { x: jour } };
    expect(T.verifierPlan(T.planDeSeance(e2), e2).erreurs.filter((x) => /^I280/.test(x))).toEqual([]);
  });
});
