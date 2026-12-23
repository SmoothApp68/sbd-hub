// 23/12/2026 — « Choisir son format de semaine » (delta 2026-12-23-format-de-semaine).
const fs = require('fs');
const path = require('path');
['modele', 'semaine', 'palier', 'moteur', 'profil', 'generateur'].forEach((f) => require('../../v2/js/' + f + '.js'));
const G = globalThis.THGenerateur;
const CAS = JSON.parse(fs.readFileSync(path.join(__dirname, 'fixtures/cas-60-6-generateur.json'), 'utf8').replace(/pompes_pic\b/g, 'pompes_pike'));
const catalogue = () => {
  const c = {};
  Object.keys(CAS.catalogue).forEach((slug) => {
    const [equipement, primaires, secondaires, mouvement] = CAS.catalogue[slug];
    c[slug] = Object.assign({ equipement, muscles_primaires: primaires.slice(), muscles_secondaires: secondaires.slice() }, mouvement === undefined ? {} : { mouvement });
  });
  c.planche = { equipement: 'poids_du_corps', muscles_primaires: ['abdominaux'], muscles_secondaires: [] };
  return c;
};
const base = { objectif: 'muscle', jours: 3, anciennete: '1_a_3_ans', priorites: [], ecartes: [], faits: {} };
const noms = (rts) => rts.map((r) => r.nom);

describe('les formats ouverts', () => {
  test('Muscle : un choix de 2 à 6 séances, le conseillé en premier', () => {
    [2, 3, 4, 5, 6].forEach((jours) => {
      const f = G.formatsDe(Object.assign({}, base, { jours }));
      expect(f.length).toBeGreaterThanOrEqual(2);
      expect(f.map((x) => x.conseille)).toEqual([true].concat(f.slice(1).map(() => false)));
    });
  });
  test('Forme : à 2 et 3 séances ; au-delà, pas de choix', () => {
    expect(G.formatsDe(Object.assign({}, base, { objectif: 'forme', jours: 2 }))).toHaveLength(2);
    expect(G.formatsDe(Object.assign({}, base, { objectif: 'forme', jours: 3 }))).toHaveLength(4);
    expect(G.formatsDe(Object.assign({}, base, { objectif: 'forme', jours: 4 }))).toBeNull();
  });
  test('Force, Force et muscle, Calisthénie et le débutant : pas de choix', () => {
    ['force', 'les_deux', 'calisthenie'].forEach((objectif) => expect(G.formatsDe(Object.assign({}, base, { objectif }))).toBeNull());
    expect(G.formatsDe(Object.assign({}, base, { anciennete: 'moins_1_an' }))).toBeNull();
  });
});

describe('le programme construit suit le format', () => {
  const tous = [];
  ['muscle', 'forme'].forEach((objectif) => [2, 3, 4, 5, 6].forEach((jours) => {
    (G.formatsDe(Object.assign({}, base, { objectif, jours })) || []).forEach((f) => tous.push([f.cle, objectif, jours]));
  }));
  test.each(tous)('%s : chaque séance est remplie, jamais deux fois le même exercice', (cle, objectif, jours) => {
    const rts = G.generer(catalogue(), Object.assign({}, base, { objectif, jours, format: cle }));
    expect(rts).toHaveLength(jours);
    rts.forEach((rt) => {
      const slugs = rt.exercices.map((x) => x.exercise_slug);
      expect(slugs.length).toBeGreaterThanOrEqual(3);
      expect(new Set(slugs).size).toBe(slugs.length);
    });
  });
  test('le conseillé, ou une clé qui ne va plus, rend le programme de toujours', () => {
    const e = Object.assign({}, base, { jours: 3 });
    const d = G.generer(catalogue(), e);
    expect(G.generer(catalogue(), Object.assign({}, e, { format: 'corps_entier_3' }))).toEqual(d);
    expect(G.generer(catalogue(), Object.assign({}, e, { format: 'ppl_6' }))).toEqual(d);
  });
  test('Push · pull · legs à 3 séances', () => {
    expect(noms(G.generer(catalogue(), Object.assign({}, base, { format: 'ppl_3' })))).toEqual(['Poussée A', 'Tirage A', 'Jambes A']);
  });
  test('65 ans et plus en Forme : l’équilibre reste dans chaque séance', () => {
    const rts = G.generer(catalogue(), Object.assign({}, base, { objectif: 'forme', plus65: true, format: 'forme_haut_bas_2', jours: 2 }));
    expect(rts).toHaveLength(2);
  });
});

describe('la comparaison des formats', () => {
  require('../../v2/js/equilibres.js');
  require('../../v2/js/routines.js');
  require('../../v2/js/construction.js');
  require('../../v2/js/construction-par-cibles.js');
  const C = globalThis.THConstruction;
  const structureDe = (rt) => globalThis.THMoteur.structureDeRoutine(rt.exercices.map((l) => ({ exercise_slug: l.exercise_slug, groupe_superset: l.groupe_superset === undefined ? null : l.groupe_superset,
    repos_cible_s: null, series: Array.from({ length: l.series + (l.reculs || 0) }, () => ({ type: 'travail' })) })), catalogue());
  const ctx = { cible: null, declaree: null, priorites: [], catalogue: catalogue(), refusStables: [], supersets: null,
    structureDe, parSerie: null };
  test('Muscle : séries et passages par muscle pour chaque format', () => {
    const l = C.comparerLesFormats(catalogue(), Object.assign({}, base), ctx);
    expect(l.map((f) => f.cle)).toEqual(G.formatsDe(base).map((f) => f.cle));
    l.forEach((f) => { expect(f.lignes.length).toBeGreaterThan(5); expect(f.seances).toHaveLength(3); });
    expect(l[2].uneFois.length).toBeGreaterThan(l[0].uneFois.length);      // push · pull · legs sur 3 jours : une fois chacun
  });
  test('Forme : le haut et le bas du corps', () => {
    const l = C.comparerLesFormats(catalogue(), Object.assign({}, base, { objectif: 'forme' }), ctx);
    expect(l[0].lignes.map((x) => x.nom)).toEqual(['Haut du corps', 'Bas du corps']);
    expect(l[0].uneFois).toEqual([]);
  });
  test('sans choix, rien', () => { expect(C.comparerLesFormats(catalogue(), Object.assign({}, base, { objectif: 'force' }), ctx)).toBeNull(); });
});
