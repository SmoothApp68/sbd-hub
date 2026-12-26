/** @jest-environment node */
//
// 27/12/2026 — UNE RECHERCHE DE CHARGE COMPTE DANS LA ZONE DES REPS QU'ELLE CHERCHAIT (specs/deltas/2026-12-27-une-recherche-parle-dans-sa-zone.md). Le VRAI chemin (`consigneDExercice`),
// séances SYNTHÉTIQUES.
process.env.TZ = 'Europe/Paris';
const fs = require('fs'), path = require('path'), vm = require('vm');
['modele', 'palier', 'profil', 'periode', 'generateur'].forEach((f) => require('../../v2/js/' + f + '.js'));
const M = require('../../v2/js/moteur.js');
const Mo = require('../../v2/js/modele.js');

const jour = (n) => new Date(Date.UTC(2026, 10, 1 + n * 7, 17)).toISOString();
const seance = (i, series, vise) => ({ seance: { id: 'S' + i, debut: jour(i), routine_id: 'R', gestes: vise ? [{ geste: 'calage_question', slug: 'x', vise }] : [] },
  series: series.map(([kg, r, e], k) => ({ id: i + '-' + k, session_id: 'S' + i, exercise_slug: 'x', rang: k + 1, type_serie: 'travail', charge_kg: kg, reps: r, ressenti: e || null, validee_a: jour(i) })) });
const consigne = (groupes, o) => M.consigneDExercice(groupes, {}, jour(groupes.length), Object.assign({ slug: 'x', mesure: 'charge_reps', equipement: 'barre', reglage: 'normal', intention: 'progresser',
  edition: false, objectif: 'muscle', debutant: false, anciennete: '1_3_ans', seancesSousConsigne: groupes.map((g) => g.seance.id) }, o || {})).consigne;

describe('un essai trop lourd du coach n’est pas une habitude', () => {
  const LOURD = [[60, 8, 'reste_10_plus'], [82.5, 5, 'reste_0'], [82.5, 4, 'reste_0']];
  test('⚠️ DISCRIMINANT — 82,5 × 5 pour 8 reps cherchées : la zone reste Mix ; sans recherche, les mêmes séries disent Lourd', () => {
    expect(consigne([seance(0, LOURD, 8)]).zone).toBe('mix');
    expect(consigne([seance(0, LOURD)]).zone).toBe('lourd');
  });
  test('⚠️ DISCRIMINANT — un choix reste un choix : 5 reps faites pour 8 cherchées alors qu’il en restait 3, la zone suit la personne', () => {
    const choix = [[60, 5, 'reste_3_5'], [60, 5, 'reste_3_5'], [60, 5, 'reste_3_5']];
    expect(consigne([seance(0, choix, 8)]).zone).toBe('lourd');
    // La même, sans marge pour atteindre la zone : ce n'est plus un choix.
    expect(consigne([seance(0, choix.map(([k, r]) => [k, r, 'reste_0']), 8)]).zone).toBe('mix');
  });
});

describe('une recherche pas finie reprend de ce qui a été fait', () => {
  const rouvert = (groupes, o) => (consigne(groupes, o).fondement || {}).rouvert;
  test('⚠️ DISCRIMINANT — trois charges différentes, aucune zone choisie : pour les reps écrites sur la routine', () => {
    const r = rouvert([seance(0, [[55, 1], [50, 3], [47.5, 4]], 8)], { zoneEcrite: 'mix' });
    expect(r).toMatchObject({ verdict: 'trop_lourde', zone: 'mix' });
    expect(r.retour).toBeLessThan(47.5);
  });
  test('⚠️ DISCRIMINANT — deux séries, deux charges, dont une à 0 rep : plus de séance muette', () => {
    [true, false].forEach((debutant) => {
      const k = consigne([seance(0, [[78, 0], [62, 3]], 10)], { debutant, equipement: 'machine', zoneEcrite: 'hypertrophie' });
      expect([k.etat, k.raison]).toEqual(['silence', 'premiere_fois']);
      expect(k.fondement.rouvert).toMatchObject({ verdict: 'trop_lourde', charge: 62 });
      expect(k.fondement.rouvert.retour).toBeLessThan(62);
    });
  });
  test('sans routine, la recherche garde les reps qu’elle cherchait ; une séance qui n’était pas une recherche ne s’invente pas de zone', () => {
    expect(rouvert([seance(0, [[78, 0], [62, 3]], 10)], { equipement: 'machine' })).toMatchObject({ zone: 'hypertrophie' });
    expect(consigne([seance(0, [[78, 0], [62, 3]])], { equipement: 'machine' }).raison).toBe('pas_de_palier');
  });
});

test('⚠️ DISCRIMINANT — la charge demandée et faite passe avant une charge plus légère tenue dans la zone : 100 × 8, puis 80 × 10 et 60 × 12, la charge de travail reste 100', () => {
  const avant = [0, 1, 2].map((i) => seance(i, [[100, 10, 'reste_1'], [100, 10, 'reste_1'], [100, 9, 'reste_0']]));
  const k = consigne(avant.concat([seance(3, [[100, 8, 'reste_0'], [80, 10, null], [60, 12, null]])]), { correction: 'hypertrophie', correctionsDeZone: [] });
  expect(k.palier).toBe(100);
});

test('l’app donne la zone des reps que la séance du jour demande, et rien pour un exercice sans visée', () => {
  const src = fs.readFileSync(path.join(__dirname, '../../v2/js/app.js'), 'utf8');
  const d = src.indexOf('  function zoneEcriteDe(slug) {'), f = src.indexOf('\n  }\n', d);
  const ctx = { Moteur: M, Modele: Mo, rejeuEnCours: null, seance: { exercices: [
    { exercise_slug: 'a', series: [{ type_serie: 'echauffement', reps_visees: 15 }, { type_serie: 'travail', reps_visees: 8 }] }, { exercise_slug: 'b', series: [{ type_serie: 'travail' }] }] } };
  vm.createContext(ctx);
  vm.runInContext(src.slice(d, f + 4), ctx);
  expect(['a', 'b', 'c'].map((s) => vm.runInContext('zoneEcriteDe(' + JSON.stringify(s) + ')', ctx))).toEqual(['mix', null, null]);
});
