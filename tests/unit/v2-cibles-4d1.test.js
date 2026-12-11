/** @jest-environment node */
//
// PR 4d-1 « création de programme » — correctif à la source de `THCibles.remplir` : le retrait journalisé (jamais une ligne P), la tolérance
// quand un groupe dépasse son maximum de plus d'une série, et le candidat « mollets sans matériel » du motif.
const fs = require('fs');
const path = require('path');
const ROWS = JSON.parse(fs.readFileSync(path.join(__dirname, 'fixtures/catalogue-reel-extrait.json'), 'utf8'));
let T, G, Sem, cat, catMollets;
beforeAll(() => {
  ['modele', 'semaine', 'palier', 'moteur', 'profil', 'routines', 'equilibres', 'generateur', 'construction', 'construction-par-cibles']
    .forEach((f) => require('../../v2/js/' + f + '.js'));
  T = global.THCibles; G = global.THGenerateur; Sem = global.THSemaine;
  cat = global.THModele.indexerExercices(ROWS);
  const machine = ROWS.find((r) => r.slug === 'extension_mollets_debout_machine');
  catMollets = global.THModele.indexerExercices(ROWS.concat([Object.assign({}, machine, {
    slug: 'extension_mollets_debout_poids_du_corps', nom: 'extension_mollets_debout_poids_du_corps', mesure: 'reps', charge: 'aucune', equipement: 'aucun' })]));
});
const entree = (o) => Object.assign({ jours: 4, objectif: 'muscle', materiel: 'salle_complete', anciennete: '3_5_ans', plus65: null,
  faits: {}, priorites: [], menager: [], ecartes: [] }, o || {});
const fait = (e, c) => {
  const brut = G.generer(c || cat, JSON.parse(JSON.stringify(e)));
  const cibles = T.ciblesPour({ objectif: 'muscle', reglage: e.reglage, priorites: e.priorites });
  return { brut, cibles, res: T.remplir(brut, cibles, { catalogue: c || cat, entree: e, dureeMin: 999 }) };
};
const slugs = (rts) => [].concat(...rts.map((rt) => rt.exercices.map((l) => l.exercise_slug)));

describe('4d-1 — le retrait', () => {
  test('4 séances, standard : les fessiers (13 avant retrait) tiennent leur plage à une demi-série près', () => {
    const { res, cibles } = fait(entree());
    expect(res.volume.fessiers).toBeLessThanOrEqual(cibles.groupes.fessiers.max + T.TOLERANCE);
  });
  test('une ligne principale (rôle P) n\'est jamais retirée ni réduite', () => {
    [2, 3, 4, 5, 6].forEach((jours) => ['salle_complete', 'salle_basique', 'maison_minimal'].forEach((materiel) => {
      const { brut, res } = fait(entree({ jours, materiel }));
      const P = (rts) => [].concat(...rts.map((rt) => rt.exercices.filter((l) => l.role === 'P').map((l) => l.exercise_slug + '×' + l.series)));
      expect(P(res.routines).filter((x) => P(brut).indexOf(x) < 0).length).toBe(0);
      expect(P(res.routines).length).toBe(P(brut).length);
    }));
  });
  test('chaque retrait et chaque ajout est journalisé', () => {
    let retraits = 0;
    [2, 3, 4, 5, 6].forEach((jours) => ['salle_complete', 'salle_basique', 'maison_minimal'].forEach((materiel) => {
      const { brut, res } = fait(entree({ jours, materiel }));
      const avant = slugs(brut), apres = slugs(res.routines);
      avant.filter((s) => apres.indexOf(s) < 0).forEach((s) => {
        retraits++;
        expect(res.journal.some((j) => j.action === 'retire' && j.exercise_slug === s)).toBe(true);
      });
      apres.filter((s) => avant.indexOf(s) < 0).forEach((s) => expect(res.journal.some((j) => j.action === 'ajoute' && j.exercise_slug === s)).toBe(true));
      res.journal.forEach((j) => expect(['ajoute', 'retire', 'reduit', 'monte']).toContain(j.action));
    }));
    expect(retraits).toBeGreaterThan(0);
  });
});

describe('4d-1 — les mollets', () => {
  test('le motif « mollets » porte le candidat sans matériel', () => {
    expect(G.MOTIFS.mollets).toContain('extension_mollets_debout_poids_du_corps');
  });
  test('à la maison sans machine, un programme Muscle a des mollets quand l\'exercice existe au catalogue', () => {
    const e = entree({ materiel: 'poids_du_corps', jours: 3 });
    const sans = fait(e, cat).res.volume.mollets || 0;
    const avec = fait(e, catMollets).res.volume.mollets || 0;
    expect(avec).toBeGreaterThan(sans);
    expect(avec).toBeGreaterThanOrEqual(T.ciblesPour({ objectif: 'muscle' }).groupes.mollets.min - T.TOLERANCE);
  });
});
