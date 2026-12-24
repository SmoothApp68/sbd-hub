// 24/12/2026 — un exercice du tronc commun du débutant revient à plusieurs séances : « Je n'en veux pas » le change partout où il revient.
const H = require('./helpers-programmes-de-reference.js');
const G = require('../../v2/js/generateur.js');

const cat = H.catalogue();
const clone = (x) => JSON.parse(JSON.stringify(x));

describe('« Je n’en veux pas » sur un exercice qui revient (débutant)', () => {
  [2, 3, 4, 5, 6].forEach((jours) => {
    test(jours + ' séances : toutes les places du même exercice changent ensemble', () => {
      const p = { objectif: 'muscle', jours, materiel: 'salle_complete', anciennete: 'moins_1_an' };
      const rs = G.generer(cat, clone(p));
      let vus = 0;
      rs.forEach((rt, r) => rt.exercices.forEach((x, k) => {
        const revient = rs.filter((s) => s.exercices.some((l) => l.exercise_slug === x.exercise_slug)).length > 1;
        if (!revient) return;
        const res = G.neVeuxPas(cat, clone(rs), clone(p), r, k);
        vus++;
        res.routines.forEach((s) => expect(s.exercices.map((l) => l.exercise_slug)).not.toContain(x.exercise_slug));
      }));
      expect(vus).toBeGreaterThan(0);
    });
  });
});

describe('une priorité servie en fin de construction ne se dit pas « rien ajouté »', () => {
  ['modele', 'semaine', 'palier', 'moteur', 'profil', 'routines', 'equilibres', 'construction', 'construction-par-cibles'].forEach((f) => require('../../v2/js/' + f + '.js'));
  const C = global.THConstruction, Mo = global.THMoteur;
  const structureDe = (rt) => Mo.structureDeRoutine(rt.exercices.map((l) => ({ exercise_slug: l.exercise_slug, groupe_superset: null, repos_cible_s: null,
    series: Array.from({ length: l.series + (l.reculs || 0) }, () => ({ type: 'travail' })) })), cat);
  test('débutant, 5 séances, priorités bras et abdos : la phrase ne parle pas de séances pleines', () => {
    const e = { jours: 5, objectif: 'muscle', materiel: 'salle_complete', anciennete: 'moins_1_an', plus65: null, faits: {}, priorites: ['bras', 'tronc'], ecartes: [] };
    const r = C.construireAvecFaits(cat, clone(e), { cible: 60, declaree: 60, priorites: e.priorites, catalogue: cat, refusPaires: [], structureDe, Generateur: global.THGenerateur || G, Moteur: Mo });
    expect(C.phraseDesPriorites(r.faits) || '').not.toContain('déjà pleines');
  });
});
