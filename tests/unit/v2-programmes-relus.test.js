/** @jest-environment node */
// 26/12/2026 — deux écarts vus en relisant 1 500 programmes finis comme un coach (recherche/metier-coach/bloc19) : trop de séries pour les fessiers à six séances de « Les deux »,
// et un élastique dans le programme de qui a une salle entière.
const fs = require('fs');
const path = require('path');
const ROWS = JSON.parse(fs.readFileSync(path.join(__dirname, 'fixtures/catalogue-reel-extrait.json'), 'utf8'));
const commeUne = (slug, modele, equipement) => Object.assign({}, ROWS.find((x) => x.slug === modele), { slug, nom: slug, equipement });
// Le catalogue extrait n'a pas ces trois-là ; le vrai les a.
const VRAIES = ROWS.concat([commeUne('elevation_laterale_machine', 'elevation_laterale_poulie', 'machine'),
  commeUne('elevation_laterale_derriere_dos_poulie', 'elevation_laterale_poulie', 'poulie'), commeUne('tirage_poitrine_prise_neutre', 'tirage_poitrine_poulie', 'poulie')]);

let M, Mo, C, G, cat;
beforeAll(() => {
  ['modele', 'semaine', 'palier', 'moteur', 'profil', 'routines', 'equilibres', 'generateur', 'construction', 'construction-par-cibles'].forEach((f) => require('../../v2/js/' + f + '.js'));
  M = global.THModele; Mo = global.THMoteur; C = global.THConstruction; G = global.THGenerateur;
  cat = M.indexerExercices(VRAIES);
});
const structureDe = (rt) => Mo.structureDeRoutine(rt.exercices.map((l) => ({ exercise_slug: l.exercise_slug, groupe_superset: l.groupe_superset === undefined ? null : l.groupe_superset,
  repos_cible_s: null, series: Array.from({ length: l.series + (l.reculs || 0) }, () => ({ type: 'travail' })) })), cat);
const construire = (o, cible) => {
  const e = Object.assign({ jours: 6, objectif: 'les_deux', materiel: 'salle_complete', anciennete: '1_a_3_ans', plus65: null, faits: {}, priorites: [], ecartes: [] }, o);
  return C.construireLeProgramme(cat, e, { cible, priorites: e.priorites, catalogue: cat, refusPaires: [], structureDe });
};
const semaineDe = (rts) => global.THSemaine.sommeDesSeries([].concat(...rts.map((r) => r.exercices.map((l) => ({ exo: cat[l.exercise_slug], n: M.seriesDeLaLigne(l) })))));
const slugs = (rts) => [].concat(...rts.map((r) => r.exercices.map((l) => l.exercise_slug)));
const DUREES = [null, 45, 60, 90];

test('« Les deux » à six séances, salle complète : les fessiers restent au repère de la semaine (20), à toute durée', () => {
  DUREES.forEach((d) => {
    const v = semaineDe(construire({}, d));
    expect([d, v.fessiers <= M.PLAFONDS_DE_SERIES.semaine]).toEqual([d, true]);
    expect(v.fessiers).toBeGreaterThanOrEqual(12);
  });
});
test('… et qui choisit « Fessiers et ischios » garde son hip thrust', () => {
  expect(slugs(construire({ priorites: ['fessiers_ischios'] }, 60)).some((s) => /^hip_thrust/.test(s))).toBe(true);
});
test('en salle, une élévation latérale ou un tirage ne tombe jamais sur l’élastique ; à la maison, si', () => {
  ['muscle', 'les_deux', 'force'].forEach((objectif) => ['moins_1_an', '1_a_3_ans'].forEach((anciennete) => [2, 3, 4, 5, 6].forEach((jours) => DUREES.forEach((d) =>
    ['salle_complete', 'salle_basique'].forEach((materiel) => {
      const vus = slugs(construire({ objectif, anciennete, jours, materiel }, d)).filter((s) => /^(elevation_laterale|tirage_vertical)_elastique$/.test(s));
      expect([objectif, anciennete, jours, d, materiel, vus]).toEqual([objectif, anciennete, jours, d, materiel, []]);
    })))));
  expect(slugs(construire({ objectif: 'muscle', jours: 4, materiel: 'poids_du_corps' }, 60)).some((s) => /elastique/.test(s))).toBe(true);
});
test('la première élévation latérale ne change pas : la poulie, puis l’haltère', () => {
  expect(G.MOTIFS.elev_lat.slice(0, 2)).toEqual(['elevation_laterale_poulie', 'elevation_laterale_haltere']);
});
