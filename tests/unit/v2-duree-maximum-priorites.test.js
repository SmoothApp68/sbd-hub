/** @jest-environment node */
//
// 23/12/2026 — « 60 minutes maximum » avec deux priorités donnait une séance de 67 minutes : les exercices d'une priorité étaient exemptés de la
// coupe, même quand il ne restait qu'eux. La durée maximum gagne, et l'aperçu le dit (delta 2026-12-23-duree-maximum-priorites).
const fs = require('fs');
const path = require('path');
const ROWS = JSON.parse(fs.readFileSync(path.join(__dirname, 'fixtures/catalogue-reel-extrait.json'), 'utf8'));

let M, Mo, S, C, G, cat;
beforeAll(() => {
  ['modele', 'semaine', 'palier', 'moteur', 'profil', 'routines', 'equilibres', 'generateur', 'construction', 'construction-par-cibles']
    .forEach((f) => require('../../v2/js/' + f + '.js'));
  M = global.THModele; Mo = global.THMoteur; S = global.THSemaine; C = global.THConstruction; G = global.THGenerateur;
  cat = M.indexerExercices(ROWS);
});

// La structure avec ses chauffes de coach (2 sur chaque barre) et ses repos conseillés : ce que l'aperçu compte.
const structureDe = (rt) => Mo.structureDeRoutine(rt.exercices.map((l) => ({
  exercise_slug: l.exercise_slug, groupe_superset: l.groupe_superset === undefined ? null : l.groupe_superset, repos_cible_s: null,
  series: (/_barre$/.test(l.exercise_slug) ? [{ type: 'echauffement' }, { type: 'echauffement' }] : [])
    .concat(Array.from({ length: l.series + (l.reculs || 0) }, () => ({ type: 'travail' })))
})), cat);
const construire = (priorites, cible) => {
  const e = { jours: 4, objectif: 'muscle', materiel: 'salle_complete', anciennete: '1_a_3_ans', plus65: null, faits: {}, priorites, ecartes: [] };
  return C.construireAvecFaits(cat, JSON.parse(JSON.stringify(e)),
    { cible, declaree: cible, priorites, catalogue: cat, refusPaires: [], structureDe, Generateur: G, Moteur: Mo });
};
const durees = (r) => r.routines.map((rt) => Mo.dureeEstimee(structureDe(rt)) / 60);

describe('« maximum » : une priorité ne fait pas déborder la séance', () => {
  // La tolérance de 3 min : une coupe s'arrête à des séries entières et aux planchers. Avant la correction, l'écart allait jusqu'à 10 min.
  test.each([[45, ['poitrine', 'bras']], [45, ['dos', 'epaules']], [60, ['dos', 'epaules']]])('%d min, priorités %j : aucune séance ne s’allonge à cause d’elles', (cible, priorites) => {
    const sans = durees(construire([], cible)), avec = durees(construire(priorites, cible));
    avec.forEach((d, i) => expect(d).toBeLessThanOrEqual(Math.max(cible, sans[i]) + 3));
  });

  test('ce que la limite a repris à une priorité se dit, avec les minutes', () => {
    const r = construire(['poitrine', 'bras'], 45);
    expect(r.faits.priorites.coupees.length).toBeGreaterThan(0);
    expect(r.faits.priorites.minutes).toBe(45);
    // 30/12/2026 — la limite tient, chauffes comprises, même avec deux priorités : la phrase le dit.
    expect(Math.max(...durees(r).map(Math.round))).toBeLessThanOrEqual(45);
    expect(C.phraseDesPriorites(r.faits)).toMatch(/Priorité pectoraux et bras : tout ne tient pas en 45\smin, j’ai gardé ta limite et retiré des séries\./);
    // La priorité garde plus de séries que sans elle.
    const poitrine = (p) => [].concat(...p.routines.map((rt) => rt.exercices))
      .filter((l) => cat[l.exercise_slug].muscles_primaires.some((m) => S.ZONES.find((z) => z.cle === 'poitrine').muscles.includes(m)))
      .reduce((a, l) => a + l.series, 0);
    expect(poitrine(r)).toBeGreaterThan(poitrine(construire([], 45)));
  });

  test('une semaine qui dépasse quand même ne dit pas que la limite est gardée', () => {
    const faits = (depasse) => ({ priorites: { manques: [], coupees: ['dos'], minutes: 45, depasse } });
    expect(C.phraseDesPriorites(faits(false))).toMatch(/j’ai gardé ta limite/);
    expect(C.phraseDesPriorites(faits(true))).toBe('Priorité dos : j’ai déjà retiré des séries.');
    // La semaine finie décide : le fait posé par la construction est celui de ses propres durées.
    const r = construire(['poitrine', 'bras'], 45);
    expect(r.faits.priorites.depasse).toBe(durees(r).some((d) => Math.round(d) > 45));
  });

  test('rien de coupé : aucune phrase de plus', () => {
    expect(C.phraseDesPriorites({ priorites: { manques: [], coupees: [] } })).toBeNull();
  });
});
