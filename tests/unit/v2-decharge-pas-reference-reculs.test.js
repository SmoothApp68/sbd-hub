/** @jest-environment node */
//
// 01/12/2026 (I60 étendu, MOTEUR §9.28) — UNE DÉCHARGE NE SERT JAMAIS DE RÉFÉRENCE AUX RECULS.
// Le défaut : la séance de décharge du 01/12 (grosse série 135 × 3, recul ajouté 115 × 8 noté facile, `type_serie = 'recul'`) était lue par
// `seancesAReculs` et poussait la correction des reculs à +2,5 % pour la prochaine séance normale. Une décharge est volontairement plus facile.

process.env.TZ = 'Europe/Paris';
global.self = global;
require('../../v2/js/modele.js');
require('../../v2/js/palier.js');
require('../../v2/js/profil.js');
require('../../v2/js/periode.js');
const M = require('../../v2/js/moteur.js');
const S = require('../../v2/js/seance.js');
const T = require('../../v2/js/plan.js');

const jour = (m, d) => new Date(Date.UTC(2026, m - 1, d, 17)).toISOString();
const NORMALE = { id: 'N', debut: jour(11, 24) };
const DECHARGE = { id: 'D', debut: jour(12, 1) };
const PERIODES = [{ debut: '2026-11-30', fin: '2026-12-06' }];
const serie = (id, charge, reps, type, rpe) => ({ id: id, exercise_slug: 'sq', charge_kg: charge, reps: reps, type_serie: type, rpe: rpe, ressenti: null, rang: 0 });
const SERIES = {
  // normale : grosse 135 × 4 (1 en réserve), recul 112,5 × 8 à 2 en réserve : la prévision, rien à corriger
  N: [serie('n0', 135, 4, 'travail', 9), serie('n1', 112.5, 8, 'recul', 8)],
  // décharge : grosse 135 × 3, recul 115 × 8 noté facile (4 en réserve)
  D: [serie('d0', 135, 3, 'travail', null), serie('d1', 115, 8, 'recul', 6)]
};
const seriesDe = (id) => SERIES[id].map((s, i) => Object.assign({}, s, { rang: i }));
const seances = [DECHARGE, NORMALE];   // la plus récente d'abord
const pool = (liste) => liste.map((p) => Object.assign({}, p, { cible: 8 }));
const correction = (liste) => M.correctionDeRecul(pool(S.seancesAReculs('sq', liste, seriesDe, null, 12))).valeur;

describe('la décharge ne sert pas de référence aux reculs', () => {
  test('DISCRIMINANT — la décharge lue telle quelle pousse la correction à +2,5 % (le défaut)', () => {
    expect(correction(seances)).toBe(0.025);
  });

  test('avec les périodes allégées : la décharge est écartée, la correction ne monte pas', () => {
    expect(correction(S.sansPeriodesAllegees(seances, PERIODES))).toBe(0);
  });

  test('le filtre passe AVANT la limite : les séances écartées ne mangent pas les lues', () => {
    const toutes = [DECHARGE, DECHARGE, NORMALE];
    const lues = S.seancesAReculs('sq', S.sansPeriodesAllegees(toutes, PERIODES), seriesDe, null, 1);
    expect(lues.map((p) => p.seance.id)).toEqual(['N']);
  });

  test('TÉMOIN — sans décharge (aucune période), la liste et la correction sont inchangées', () => {
    expect(S.sansPeriodesAllegees(seances, [])).toBe(seances);
    const sans = [NORMALE];
    expect(correction(S.sansPeriodesAllegees(sans, PERIODES))).toBe(correction(sans));
    expect(correction(S.sansPeriodesAllegees(seances, [{ debut: '2026-01-01', fin: '2026-01-07' }]))).toBe(correction(seances));
  });

  test('I60 : le plan qui lit une séance allégée comme référence de recul est refusé ; sans elle, non', () => {
    const lues = S.seancesAReculs('sq', seances, seriesDe, null, 12);
    const entrees = (liste) => ({ periodesAllegees: PERIODES, reculs: { sq: Object.assign({}, liste[0], { historique: liste }) } });
    const plan = { exercices: [] };
    const horsPeriodes = S.seancesAReculs('sq', S.sansPeriodesAllegees(seances, PERIODES), seriesDe, null, 12);
    const avec = T.verifierPlan(plan, entrees(lues)).erreurs.filter((x) => /^I60/.test(x));
    const sans = T.verifierPlan(plan, entrees(horsPeriodes)).erreurs.filter((x) => /^I60/.test(x));
    expect(avec.length).toBe(1);
    expect(avec[0]).toMatch(/2026-12-01/);
    expect(sans).toEqual([]);
  });

  test('le câblage : `reculsDeLaSeance` ne lit que les séances hors périodes allégées, filtrées AVANT seancesAReculs', () => {
    const src = require('fs').readFileSync(require('path').join(__dirname, '../../v2/js/app.js'), 'utf8');
    const f = src.slice(src.indexOf('function reculsDeLaSeance('));
    const corps = f.slice(0, f.indexOf('function entreesDuPlan('));
    expect(corps).toMatch(/Seance\.sansPeriodesAllegees\(local\.seances, periodesAllegees\(\)\)/);
    expect(corps).not.toMatch(/seancesAReculs\(slug, local\.seances/);
    expect(corps.indexOf('sansPeriodesAllegees')).toBeLessThan(corps.indexOf('seancesAReculs('));
  });
});
