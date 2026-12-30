/** @jest-environment node */
//
// 24/12/2026 — LES SÉRIES LONGUES PARTENT DE CE QUE LA PERSONNE A FAIT (delta 2026-12-24-series-longues-depuis-ce-que-tu-as-fait) : après 100 kg × 5, 90 kg × 20 était demandé
// à qui en fait 60. Le vrai chemin : `planDeSeance`, `verifierPlan` (I82), `verifierPhrases` (I26).
process.env.TZ = 'Europe/Paris';
global.self = global;
require('../../v2/js/modele.js');
require('../../v2/js/palier.js');
require('../../v2/js/profil.js');
const M = require('../../v2/js/moteur.js');
const S = require('../../v2/js/seance.js');
const T = require('../../v2/js/plan.js');
const sp = (t) => t.replace(/[\u00a0\u202f]/g, ' ');

const serie = (kg, reps, type, ressenti) => ({ charge_kg: kg, reps, type_serie: type || 'travail', hors_calcul: false, rpe: null, ressenti: ressenti || null });
// La séance du jour : une grosse série (100 kg × 5 par défaut), puis deux séries longues. `faites` : ce qui est déjà validé.
function jour(vise, longues, o) {
  const x = Object.assign({ kg: 100, reps: 5, zone: 'lourd', faites: [] }, o);
  let k = 0;
  let se = S.ajouterExercice(S.creer({ id: 'S', userId: 'u', idSerie: () => 's' + (++k) }), 'sq', () => 's' + (++k), { series: 3 });
  se.exercices[0].series.forEach((s, i) => {
    if (i) { s.type_serie = 'recul'; s.reps_visees = Array.isArray(vise) ? vise[i - 1] : vise; } else s.reps_visees = x.reps;
    if (x.faites[i]) Object.assign(s, x.faites[i], { validee_a: '2026-12-24T10:0' + i + ':00Z' });
  });
  const e = { seance: { id: 'S', debut: '2026-12-24T10:00:00Z', edition: false, exercices: se.exercices }, reglage: 'normal', paris: [],
    consignes: { sq: { consigne: { etat: 'progression', zone: x.zone, palier: x.kg, n: 1, ligne: { charge: x.kg, vise: x.reps }, haut: null }, contexte: { cran: x.kg + 2.5, haut: null } } },
    catalogue: { sq: { equipement: 'barre', mesure: 'charge_reps', pas: 2.5 } } };
  if (longues) e.reculs = { sq: { historique: x.historique || [], longues } };
  const p = T.planDeSeance(e);
  expect(T.verifierPlan(p, e).erreurs).toEqual([]);
  expect(T.verifierPhrases(p)).toEqual([]);
  return p.exercices[0];
}
const charge = (...a) => jour(...a).reculs.charge;
const fois = (series, cible) => ({ cible: cible === undefined ? null : cible, series });

describe('Sans série longue connue : un départ, jamais 10 % sous la grosse série', () => {
  test('⚠️ DISCRIMINANT — 100 kg × 5 : 20 reps à moins de 70 kg, et plus les reps montent, plus la charge baisse', () => {
    const c = [8, 10, 11, 12, 15, 20, 30].map((n) => charge(n));
    c.forEach((v, i) => { if (i) expect(v).toBeLessThanOrEqual(c[i - 1]); });
    expect(c[5]).toBe(67.5);
    expect(c[1] - c[2]).toBeLessThanOrEqual(5);   // aucune marche au bout de la table
  });
  test('le Pourquoi dit que c’est un départ', () => {
    expect(sp(jour(20).reculs.pourquoi)).toMatch(/change beaucoup d’une personne à l’autre : dès que tu en auras fait une, c’est elle qui compte\.$/);
    expect(sp(jour(8).reculs.pourquoi)).not.toMatch(/personne/);
  });
  test('jusqu’à 10 reps, une série longue connue ne change rien', () => {
    expect(charge(8, [fois([serie(100, 5), serie(40, 20, 'recul')], 20)])).toBe(charge(8));
  });
});

describe('Une série longue faite est le repère', () => {
  test('⚠️ DISCRIMINANT — 60 kg × 20 fait : 60 kg redemandé, marqué « recul » ou non', () => {
    const x = jour(20, [fois([serie(100, 5, null, 'reste_2'), serie(60, 20, 'recul', 'reste_2')], 20)]);
    expect(x.reculs.charge).toBe(60);
    expect(sp(x.reculs.phrase)).toBe('Série plus légère : 60 kg, d’après tes séries longues.');
    expect(sp(x.reculs.pourquoi)).toBe('Ton repère : 60 kg × 20 avec 2 en réserve, après 100 kg × 5. Aujourd’hui, ta grosse série est 100 kg × 5. Pour 20 reps avec 2 en réserve : 60 kg.');
    expect(charge(20, [fois([serie(100, 5, null, 'reste_2'), serie(60, 20)])])).toBe(60);
  });
  test('⚠️ DISCRIMINANT — 80 kg demandé, 13 reps faites sur 20 : la charge baisse assez pour en faire 20', () => {
    const c = charge(20, [fois([serie(100, 5, null, 'reste_2'), serie(80, 13, 'recul', 'reste_0')], 20)]);
    expect(c).toBeLessThanOrEqual(70);
    expect(c).toBeGreaterThanOrEqual(62.5);
  });
  test('45 kg × 12 demandé, 7 puis 6 faites : la fois d’après est plus légère (la vie 1082), et c’est la plus faible qui compte', () => {
    const f = (b) => charge(12, [fois([serie(50, 5, null, 'reste_2'), serie(45, 9, 'recul', 'reste_0'), serie(45, b, 'recul', 'reste_0')], 12)], { kg: 50, reps: 8, zone: 'mix' });
    expect(f(6)).toBeLessThan(f(9));
    expect(f(9)).toBeLessThan(45);
  });
  test('la charge suit la grosse série du jour', () => {
    const h = [fois([serie(100, 5, null, 'reste_2'), serie(60, 20, 'recul', 'reste_2')], 20)];
    expect(charge(20, h, { kg: 110 })).toBe(65);
    expect(charge(20, h, { kg: 90 })).toBe(55);
  });
  test('effort non noté : une ou deux reps de plus ne font pas monter, huit oui ; une cible manquée fait baisser', () => {
    const f = (n) => charge(20, [fois([serie(100, 5, null, 'reste_2'), serie(60, n, 'recul')], 20)]);
    expect([f(20), f(22), f(28)]).toEqual([60, 60, 65]);
    expect(f(16)).toBeLessThan(60);
  });
  test('jamais plus de 10 % de plus que la dernière fois, sauf un seul cran', () => {
    expect(charge(20, [fois([serie(100, 5, null, 'reste_2'), serie(50, 40, 'recul', 'reste_0')], 20)])).toBe(55);
    expect(charge(20, [fois([serie(100, 5, null, 'reste_2'), serie(10, 60, 'recul', 'reste_0')], 20)])).toBe(12.5);
  });
  test('⚠️ DISCRIMINANT — une cible tenue sans effort noté dit « au moins » : une charge tapée de travers ne rabaisse pas la suite ; une mesure exacte, si', () => {
    const avant = fois([serie(100, 5, null, 'reste_2'), serie(60, 20, 'recul', 'reste_2')], 20);
    const legere = (r) => fois([serie(100, 5, null, 'reste_2'), serie(10, 24, 'recul', r)], 20);
    expect(charge(20, [legere(null), avant])).toBe(60);
    expect(charge(20, [legere('reste_3_plus'), avant])).toBe(60);
    expect(charge(20, [legere('reste_1'), avant])).toBeLessThan(20);
    expect(charge(20, [fois([serie(100, 5, null, 'reste_2'), serie(50, 20, 'recul', 'reste_2')], 20), avant])).toBe(50);
  });
  test('⚠️ une « grosse série » à plus de reps que la série longue n’en est pas une : 30 kg × 88 tapé pour 8 (la vie 1025) ne sert pas de repère', () => {
    const avant = fois([serie(30, 7), serie(25, 14, 'recul'), serie(25, 12, 'recul')], 12);
    const faute = fois([serie(30, 88), serie(27.5, 11, 'recul'), serie(27.5, 8, 'recul')], 12);
    expect(charge(12, [faute, avant], { kg: 32.5 })).toBe(charge(12, [avant], { kg: 32.5 }));
    expect(charge(12, [faute], { kg: 32.5 })).toBe(charge(12, null, { kg: 32.5 }));
  });
  test('⚠️ DISCRIMINANT — une montée « travail », avant la grosse série, n’est jamais le repère ; une finition plus longue non plus', () => {
    const G = serie(100, 5, null, 'reste_2'), L = serie(60, 20, 'recul', 'reste_2');
    expect(charge(20, [fois([serie(20, 15), G, L], 20)])).toBe(60);
    expect(charge(20, [fois([serie(20, 15), G], 20)])).toBe(charge(20));
    expect(charge(20, [fois([G, L, serie(30, 30)], 20)])).toBe(60);
    expect(charge(20, [fois([serie(20, 15), G, serie(60, 20), serie(30, 30)])])).toBe(60);
    expect(charge(12, [fois([serie(20, 12), serie(60, 8, null, 'reste_2'), serie(45, 12, 'recul'), serie(45, 12, 'recul')], 12)], { kg: 60, reps: 8, zone: 'mix' })).toBe(45);
  });
  test('⚠️ DISCRIMINANT — « 3 ou plus » noté sur la dernière série seulement fait monter, comme noté sur les deux', () => {
    const suite = (premiere) => {
      const h = [], c = [];
      for (let i = 0; i < 6; i++) {
        const k = charge(20, h.length ? h : null);
        c.push(k);
        h.unshift(fois([serie(100, 5, null, 'reste_2'), serie(k, 20, 'recul', premiere), serie(k, 20, 'recul', 'reste_3_plus')], 20));
      }
      return c;
    };
    expect(suite(null)).toEqual(suite('reste_3_plus'));
    expect(suite(null)[5]).toBeGreaterThan(suite(null)[0]);
  });
  test('une séance restée à 0 rep ne dit pas de combien : on lit celle d’avant', () => {
    const bonne = fois([serie(100, 5, null, 'reste_2'), serie(60, 20, 'recul', 'reste_2')], 20);
    expect(charge(20, [fois([serie(110, 0), serie(100, 1, 'recul', 'reste_0')], 20), bonne])).toBe(60);
    expect(charge(20, [fois([serie(100, 5), serie(90, 0, 'recul')], 20), bonne])).toBe(60);
  });
});

test('⚠️ en séance : une première série longue ratée fait baisser la suivante, repère compris', () => {
  const h = [fois([serie(100, 5, null, 'reste_2'), serie(60, 20, 'recul', 'reste_2')], 20)];
  const faites = (n, r) => [serie(100, 5, null, 'reste_2'), serie(60, n, 'recul', r)];
  expect(jour(20, h, { faites: faites(15, 'reste_0') }).lignes[2].fantome.charge).toBe(55);
  expect(jour(20, h, { faites: faites(20, 'reste_2') }).lignes[2].fantome.charge).toBe(60);
  // la mesure du jour EST ce que vaut sa série longue : la part du repère ne s'y ajoute pas (une rep de moins, pas un cran de 7,5 %)
  const bas = [fois([serie(100, 5, null, 'reste_2'), serie(50, 20, 'recul', 'reste_2')], 20)];
  expect(jour(20, bas, { faites: [serie(100, 5, null, 'reste_2'), serie(50, 19, 'recul', 'reste_2')] }).lignes[2].fantome.charge).toBe(50);
});

describe('Des reculs de reps différentes : chacun la charge de ses reps', () => {
  const kg = (vise, h, o) => jour(vise, h, o).lignes.slice(1).map((l) => (l.fantome ? l.fantome.charge : l.recul.charge));
  test('⚠️ DISCRIMINANT — 12 puis 20 reps : la seconde n’a pas la charge de la première, dans les deux sens', () => {
    expect(kg([12, 20])).toEqual([charge(12), charge(20)]);
    expect(kg([20, 12])).toEqual([charge(20), charge(12)]);
    expect(kg([20, 12])[1]).toBeGreaterThan(kg([20, 12])[0]);
    expect(kg([20, 20])).toEqual([charge(20), charge(20)]);
  });
  test('la charge promise avant la première est celle demandée après (sans effort noté)', () => {
    const avant = kg([12, 20], null, { faites: [serie(100, 5, null, 'reste_2')] });
    expect(kg([12, 20], null, { faites: [serie(100, 5, null, 'reste_2'), serie(avant[0], 12, 'recul')] })[1]).toBe(avant[1]);
  });
  test('⚠️ une première faite à fond : la suivante, plus longue, descend de plus de 7,5 % ; plus courte, elle peut remonter', () => {
    const G = serie(100, 5, null, 'reste_2');
    const apres12 = kg([12, 20], null, { faites: [G, serie(75, 12, 'recul', 'reste_0')] })[1];
    expect(apres12).toBeLessThan(75 * 0.925 - 2.5);
    const apres20 = kg([20, 12], null, { faites: [G, serie(62.5, 20, 'recul', 'reste_0')] })[1];
    expect(apres20).toBeGreaterThan(62.5);
    expect(apres20).toBeLessThan(charge(12));
  });
  test('le plan refuse plus lourd pour plus de reps, et une charge qui n’est pas la sienne', () => {
    const e = jour([12, 20]);
    const juge = (f) => { const p = JSON.parse(JSON.stringify({ exercices: [e] })); f(p.exercices[0].lignes[2]); return T.verifierPlan(p, {}).erreurs.filter((m) => /^I78/.test(m)).length; };
    expect(juge(() => {})).toBe(0);
    expect(juge((l) => { l.recul.charge = 85; l.fantome.charge = 85; })).toBe(1);
    expect(juge((l) => { l.fantome.charge = 60; })).toBe(1);
  });
});

test('⚠️ DISCRIMINANT — deux séries longues de charges différentes : la plus haute des « au moins », la plus faible des exactes, l’exacte avant l’« au moins »', () => {
  const f = (a, b) => charge(20, [fois([serie(100, 5, null, 'reste_2'), serie(60, 20, 'recul', a), serie(40, 20, 'recul', b)], 20)]);
  expect(f(null, 'reste_3_plus')).toBe(60);
  expect(f('reste_2', 'reste_2')).toBe(40);
  expect(f('reste_2', 'reste_3_plus')).toBe(60);
  expect(f(null, 'reste_1')).toBeLessThan(45);
});

// 24/12/2026 (R68-1, R68-2) — la fois d'avant, 8 puis 20 (ou 12 puis 20) : chaque série se juge sur SES reps demandées, et se relit pour les reps les plus proches.
test('⚠️ DISCRIMINANT — 20 reps ratées derrière un 8 tenu : la série de 20 descend, la série de 8 ne bouge pas', () => {
  const avant = (c8, c20) => [{ cible: 8, cibles: [8, 20], series: [serie(100, 5, null, 'reste_2'), c8, c20] }];
  const kg = (l) => jour([8, 20], l).lignes.slice(1).map((q) => q.recul.charge);
  const tenu = serie(85, 8, 'recul', 'reste_2');
  const [a8, a20] = kg(avant(tenu, serie(67.5, 17, 'recul', 'reste_0')));
  expect(a20).toBeLessThan(65);
  expect(a8).toBe(kg()[0]);
});
test('⚠️ DISCRIMINANT — 75 kg × 12 et 50 kg × 20 : 12 reps se lisent sur le 12, 20 sur le 20', () => {
  const l = [{ cible: 12, cibles: [12, 20], series: [serie(100, 5, null, 'reste_2'), serie(75, 12, 'recul', 'reste_2'), serie(50, 20, 'recul', 'reste_2')] }];
  expect(jour([12, 20], l).lignes.slice(1).map((q) => q.recul.charge)).toEqual([75, 50]);
});
test('une série de plus que la routine garde la cible de la dernière ; sans `cibles`, celle de la séance', () => {
  const s = [serie(100, 5, null, 'reste_2'), serie(80, 8, 'recul', 'reste_2'), serie(60, 20, 'recul', 'reste_2'), serie(60, 18, 'recul', 'reste_0')];
  expect(M.repereDeSerieLongue([{ cible: 8, cibles: [8, 20], series: s }], 20)).toMatchObject({ reps: 18, vise: 20 });
  expect(M.repereDeSerieLongue([{ cible: 20, series: s }], 20)).toMatchObject({ vise: 20 });
});
test('⚠️ DISCRIMINANT — 20 reps mieux tenues que 15 la fois d’avant : aujourd’hui, jamais plus lourd pour plus de reps, dans les deux ordres, et le Pourquoi le dit', () => {
  const l = (v) => [{ cible: v[0], cibles: v, series: [serie(170, 6, null, 'reste_2')].concat(v.map((n) => (n === 15 ? serie(95, 15, 'recul', 'reste_0') : serie(125, 20, 'recul', 'reste_2')))) }];
  const o = { kg: 170, reps: 6, zone: 'mix' };
  const dans = jour([20, 15], l([20, 15]), o), kg = (x) => x.lignes.slice(1).map((q) => q.recul.charge);
  expect(kg(dans)[0]).toBe(kg(dans)[1]);
  expect(sp(dans.reculs.pourquoi)).toMatch(/Tes séries de 15 reps sont à [\d,]+ kg : je ne demande pas plus lourd pour plus de reps\.$/);
  expect(kg(jour([15, 20], l([15, 20]), o))).toEqual(kg(dans));
});
// 24/12/2026 (R69-1) — l'écart et la correction jugent, eux aussi, chaque série sur les séries aux mêmes reps.
describe('10 puis 15 : le raté de l’une ne déplace pas l’autre', () => {
  const kg = (vises, reculs) => { const h = [{ cible: vises[0], cibles: vises, series: [serie(100, 5, null, 'reste_1')].concat(reculs) }];
    return jour(vises, h, { historique: h }).lignes.slice(1).map((q) => q.recul.charge); };
  const d10 = serie(85, 10, 'recul'), r10 = serie(85, 9, 'recul', 'reste_0'), d15 = serie(75, 15, 'recul', 'reste_1'), r15 = serie(82.5, 13, 'recul');
  test('⚠️ DISCRIMINANT — le 15 raté : le 10 tenu garde sa charge, dans les deux ordres', () => {
    expect(kg([10, 15], [d10, r15])[0]).toBe(kg([10, 15], [d10, d15])[0]);
    expect(kg([15, 10], [r15, d10])[1]).toBe(kg([15, 10], [d15, d10])[1]);
  });
  test('⚠️ DISCRIMINANT — le 10 raté descend, même quand le 15 est tenu', () => {
    expect(kg([10, 15], [r10, d15])[0]).toBeLessThan(kg([10, 15], [d10, d15])[0]);
  });
  test('⚠️ 8 comme la grosse série, puis 12 : le 12 se corrige quand même', () => {
    const l = (n) => [{ cible: 8, cibles: [8, 12], series: [serie(100, 8, null, 'reste_1'), serie(90, 8, 'recul', 'reste_2'), serie(80, n, 'recul', 'reste_0')] }];
    const d = (n) => jour([8, 12], l(n), { reps: 8, zone: 'mix', historique: l(n) }).lignes.map((q) => q.recul && q.recul.charge);
    expect(d(9)[2]).toBeLessThan(d(12)[2]);
    expect(d(9)[1]).toBe(d(12)[1]);
  });
});
