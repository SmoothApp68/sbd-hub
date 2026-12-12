/** @jest-environment node */
//
// 198 → 12/12/2026 — LA BAISSE EN SÈCHE (MOTEUR §9.34, I108) : la phrase « baisse attendue de 2 à 5 % » est retirée (aucune source) ; au-delà de 5 %,
// la carte habituelle. Aucune règle ne baisse le volume d'office.

process.env.TZ = 'Europe/Paris';

require('../../v2/js/modele.js');
require('../../v2/js/profil.js');
require('../../v2/js/palier.js');
const M = require('../../v2/js/moteur.js');
const S = require('../../v2/js/seance.js');
const T = require('../../v2/js/plan.js');

// ── LA MATIÈRE : six semaines actives, deux séances par semaine (mardi, vendredi), le lundi 2026-08-31 pour base ──
const BASE = Date.UTC(2026, 7, 31);
const jourN = (n) => new Date(BASE + n * 86400000).toISOString().slice(0, 10);
// Les séances de la semaine w : le mardi (w*7+1) et le vendredi (w*7+4).
const JOURS = [0, 1, 2, 3, 4, 5].reduce((l, w) => l.concat([jourN(w * 7 + 1), jourN(w * 7 + 4)]), []);
const J = jourN(6 * 7 + 1);                       // le mardi de la 7ᵉ semaine : la séance qui s'ouvre
const debuts = (jours) => jours.map((j) => j + 'T10:00:00+02:00');
const serie = (charge, reps, plus) => Object.assign({ charge_kg: charge, reps: reps, type_serie: 'travail' }, plus || {});
// Un exercice : `avant` = la charge de ses séances des 3 premières semaines, `apres` = celle des 3 dernières (6 séances en tout).
function exo(slug, avant, apres, plus) {
  const o = plus || {};
  const seances = JOURS.map((j, i) => ({ jour: j, series: [serie(i < 6 ? avant : apres, o.reps || 5, o.serie)] }));
  return Object.assign({ slug: slug, nom: o.nom || slug, seances: seances, douleurs: [], zones: [], blocs: [] }, o.champs || {});
}
const donnees = (exercices, plus) => Object.assign({ jour: J, seances: debuts(JOURS), periodesAllegees: [], exercices: exercices, pesees: [] }, plus || {});
// n exercices qui baissent de 10 %, m stables.
const lot = (n, m, pas) => {
  const l = [];
  for (let i = 0; i < n; i++) l.push(exo('bas' + i, 100, pas === undefined ? 90 : pas, { nom: ['Aa', 'Bb', 'Cc', 'Dd', 'Ee', 'Ff', 'Gg', 'Hh', 'Ii'][i % 9] + (i >= 9 ? 'x' : '') }));
  for (let i = 0; i < m; i++) l.push(exo('tient' + i, 100, 100, { nom: 'Tient' + 'abcdefghijklmnopqrstuvwxyz'.charAt(i % 26) }));
  return l;
};

const NOMS = { couche: 'Développé couché', squat: 'Squat', rowing: 'Rowing', curl: 'Curl' };
const C = (zone) => ({ etat: 'test_propose', zone: zone || 'hypertrophie', palier: 100, niveau: 8, n: 4,
  ligne: { charge: 100, vise: 8 }, haut: { charge: 105, vise: 6, k: 1 }, fondement: {} });
function decor(o) {
  const opt = o || {};
  let n = 0;
  const id = () => 'f' + (++n);
  let se = S.creer({ id: 'S1', userId: 'u', idSerie: id });
  const series = opt.series || { couche: 4 };
  Object.keys(series).forEach((slug) => { se = S.ajouterExercice(se, slug, id, { series: series[slug] }); });
  if (opt.geste) se = opt.geste(se, id);
  const consignes = {};
  Object.keys(series).forEach((slug) => {
    const k = C();
    consignes[slug] = { consigne: k, libelles: M.libellesConsigne(k),
      compteur: { compteur: 1, meilleur: { palier: 100, niveau: 8 }, blocages: [] } };
  });
  const rout = {};
  Object.keys(series).forEach((slug) => { rout[slug] = series[slug]; });
  const e = { seance: { id: 'S1', debut: J + 'T10:00:00+02:00', edition: opt.edition === true, exercices: se.exercices },
    consignes: consignes, reglage: 'normal', paris: [], suites: {}, phase: opt.phase || 'recomposition',
    intention: opt.intention || null, priorites: opt.priorites || [],
    escalier: Object.assign({ cartes: opt.cartes || [], compteurs: [], noms: NOMS, seriesRoutine: rout,
      baisse: opt.baisse === undefined ? donnees(lot(5, 4), { pesees: [{ date: jourN(2), poids: 84.2 }, { date: jourN(30), poids: 82.6 }] }) : opt.baisse,
      serieDeMoins: { active: opt.moins === true }, prioritaires: opt.prioritaires || [] }, opt.escalier || {}) };
  return { e: e, p: T.planDeSeance(e) };
}


const NOMS_ = ['Couché', 'Squat', 'Rowing', 'Curl'];
// n exercices qui baissent d'un pourcentage donné (nommés), m stables.
const lotPct = (n, pct, m) => {
  const l = [];
  for (let i = 0; i < n; i++) l.push(exo('b' + i, 100, 100 - pct, { nom: NOMS_[i % 4] + (i >= 4 ? 'x' + i : '') }));
  for (let i = 0; i < (m || 0); i++) l.push(exo('t' + i, 100, 100, { nom: 'Tient' + i }));
  return l;
};
const seche = (pct, o) => decor(Object.assign({ phase: 'seche', baisse: donnees(lotPct(4, pct, 2)) }, o || {}));

describe('12/12/2026 — la phrase « baisse attendue en sèche » est retirée, sans remplacement', () => {
  test('DISCRIMINANT — 3 % en sèche (4 exercices) : ni carte ni phrase, le plan ne porte plus de baisseAttendue', () => {
    const { e, p } = seche(3);
    expect(p.carte).toBeNull();
    expect(p.baisseAttendue).toBeUndefined();
    expect(T.verifierPlan(p, e).erreurs).toEqual([]);
  });
  test('le moteur n\u2019exporte plus la phrase ni sa source (aucune étude ne porte « 2 à 5 % »)', () => {
    expect(M.baisseAttendue).toBeUndefined();
    expect(M.phraseBaisseAttendue).toBeUndefined();
    expect(M.sourcesDeRegles(['seche.baisse'])).toEqual([]);
  });
  test('DISCRIMINANT — 8 % en sèche : la carte habituelle de baisse reste', () => {
    const { e, p } = seche(8);
    expect(p.carte.source).toBe('baisse');
    expect(T.verifierPlan(p, e).erreurs).toEqual([]);
  });
  test('hors sèche, 3 % : ni carte ni phrase', () => {
    const { p } = decor({ phase: 'recomposition', baisse: donnees(lotPct(4, 3, 2)) });
    expect(p.carte).toBeNull(); expect(p.baisseAttendue).toBeUndefined();
  });
  test('aucun volume baissé d\'office : le plan garde toutes les séries en sèche', () => {
    const { p } = seche(3);
    expect(p.exercices[0].lignes.filter((l) => l.type === 'travail').length).toBe(4);
  });
  test('I108 voit une carte de baisse en sèche sous 5 %', () => {
    const r2 = []; T.verifierBaisseEnSeche({ phase: 'seche', carte: { source: 'baisse', fait: { moyenne: 3 } } }, r2);
    expect(r2.some((x) => /^I108/.test(x))).toBe(true);
  });
});
