/** @jest-environment node */
//
// La chaîne de construction (`v2/js/construction.js`) sur les 32 entrées du fichier de cas 60-6 : ce que la durée, les paires séparées et les priorités y changent.
// (La copie de l'ancienne chaîne d'app.js, « octet pour octet », est partie le 23/12/2026 : la construction a changé exprès, elle ne décrivait plus rien.)
const fs = require('fs');
const path = require('path');

const CAS = JSON.parse(fs.readFileSync(path.join(__dirname, 'fixtures/cas-60-6-generateur.json'), 'utf8'));

let G, M, C, Profil;
beforeAll(() => {
  require('../../v2/js/modele.js');
  require('../../v2/js/semaine.js');
  require('../../v2/js/palier.js');
  M = require('../../v2/js/moteur.js');
  Profil = require('../../v2/js/profil.js');
  G = require('../../v2/js/generateur.js');
  require('../../v2/js/construction-par-cibles.js');
  require('../../v2/js/equilibres.js');
  C = require('../../v2/js/construction.js');
});

const catalogue = () => {
  const c = {};
  Object.keys(CAS.catalogue).forEach((slug) => {
    const [equipement, primaires, secondaires] = CAS.catalogue[slug];
    c[slug] = { equipement, muscles_primaires: primaires.slice(), muscles_secondaires: secondaires.slice() };
  });
  return c;
};
const clone = (o) => JSON.parse(JSON.stringify(o));
const entreeDe = (c) => Object.assign(clone(c.entree), { famille: false });

// Une structure déterministe : une série de travail par série de la ligne (les mêmes repos pour l'ancienne et la nouvelle chaîne).
const structureDe = (cat) => (rt) => M.structureDeRoutine(rt.exercices.map((l) => ({
  exercise_slug: l.exercise_slug, groupe_superset: l.groupe_superset === undefined ? null : l.groupe_superset, repos_cible_s: null,
  series: Array.from({ length: l.series }, () => ({ type: 'travail' }))
})), cat);

const ctxDe = (cat, entree, cible, refusPaires) => ({ cible, priorites: Profil.prioritesDe({ priorites: entree.priorites }),
  catalogue: cat, refusPaires, structureDe: structureDe(cat), Generateur: G, Moteur: M });

describe('la chaîne de construction : raccourci, paires séparées, priorités', () => {
  test('le raccourci agit vraiment : 30 min coupe des séries sur au moins un cas', () => {
    const cat = catalogue();
    const coupes = CAS.generer.filter((c) => {
      const e = entreeDe(c);
      const sans = C.construireLeProgramme(cat, clone(e), ctxDe(cat, e, null, []));
      const court = C.construireLeProgramme(cat, clone(e), ctxDe(cat, e, 30, []));
      return JSON.stringify(sans) !== JSON.stringify(court);
    });
    expect(coupes.length).toBeGreaterThan(5);
  });

  test('les paires séparées (`refusPaires`) : aucun superset n’est formé sur elles', () => {
    const cat = catalogue();
    let formees = 0;
    CAS.generer.forEach((c) => {
      const e = entreeDe(c), refus = [];
      G.generer(cat, clone(e)).forEach((rt) => rt.exercices.forEach((x) => rt.exercices.forEach((y) => { if (x !== y) refus.push([rt.nom, x.exercise_slug, y.exercise_slug]); })));
      const paires = (rs) => rs.reduce((n, rt) => n + rt.exercices.filter((l, i) => i && l.groupe_superset && l.groupe_superset === rt.exercices[i - 1].groupe_superset &&
        refus.some((p) => p[0] === rt.nom && p[1] === l.exercise_slug && p[2] === rt.exercices[i - 1].exercise_slug)).length, 0);
      [30, 45].forEach((cible) => {
        formees += paires(C.construireLeProgramme(cat, clone(e), ctxDe(cat, e, cible, [])));
        expect(paires(C.construireLeProgramme(cat, clone(e), ctxDe(cat, e, cible, refus)))).toBe(0);
      });
    });
    expect(formees).toBeGreaterThan(0);   // sans refus, des paires se forment : le test discrimine
  });

  test('les priorités exemptent leurs exercices du raccourci : sans elles la sortie change sur au moins un cas', () => {
    const cat = catalogue();
    const diff = CAS.generer.filter((c) => {
      const e = entreeDe(c);
      if (!e.priorites || !e.priorites.length) return false;
      const avec = C.construireLeProgramme(cat, clone(e), ctxDe(cat, e, 30, []));
      const sans = C.construireLeProgramme(cat, clone(e), Object.assign(ctxDe(cat, e, 30, []), { priorites: [] }));
      return JSON.stringify(avec) !== JSON.stringify(sans);
    });
    expect(diff.length).toBeGreaterThan(0);
  });
});

// Des routines à voisins identiques : le CATALOGUE réel n'en sort pas, il faut les fabriquer pour que les deux
// `fondreLesVoisins` de la chaîne (avant et après le raccourci) soient discriminés.
describe('PR 1 — les deux fusions de voisins de la chaîne', () => {
  const ligne = (slug, series, extra) => Object.assign({ exercise_slug: slug, motif: 'x', role: 'principal', series, reps: 8 }, extra || {});
  const stub = (routines) => Object.assign({}, G, { generer: () => clone(routines) });

  test('avant le raccourci : [A, A, B] fondu en [A, B]', () => {
    const cat = catalogue();
    const rts = [{ nom: 'A', exercices: [ligne('developpe_couche_barre', 2), ligne('developpe_couche_barre', 1), ligne('rowing_poulie_assis', 3)] }];
    const ctx = Object.assign(ctxDe(cat, {}, null, []), { Generateur: stub(rts) });
    const neuf = C.construireLeProgramme(cat, {}, ctx);
    expect(neuf[0].exercices.map((l) => [l.exercise_slug, l.series])).toEqual([['developpe_couche_barre', 3], ['rowing_poulie_assis', 3]]);
  });

  test('après le raccourci : une ligne coupée entre deux voisins identiques les fait fondre', () => {
    const cat = catalogue();
    // [A, X, A] : si le raccourci supprime X (zéro série), A et A deviennent voisins ; la seconde fusion les joint.
    const rts = [{ nom: 'A', exercices: [ligne('developpe_couche_barre', 2), ligne('crunch', 1), ligne('developpe_couche_barre', 2)] }];
    const stubG = Object.assign({}, G, { generer: () => clone(rts) });
    // Un Moteur dont le raccourci coupe la ligne du milieu (déterministe) : le test vise la CHAÎNE, pas le raccourci du moteur.
    const moteurQuiCoupe = Object.assign({}, M, { raccourcirRoutine: (st) => ({ exercices: st.map((e, i) => ({ tr: i === 1 ? 0 : e.tr, rec: 0 })), journal: [] }) });
    const ctx = Object.assign(ctxDe(cat, {}, 30, []), { Generateur: stubG, Moteur: moteurQuiCoupe,
      structureDe: (rt) => rt.exercices.map((l) => ({ tr: l.series })) });
    const neuf = C.construireLeProgramme(cat, {}, ctx);
    expect(neuf[0].exercices.map((l) => [l.exercise_slug, l.series])).toEqual([['developpe_couche_barre', 4]]);
  });
});

describe('PR 1 — la première fusion change ce que le raccourci coupe', () => {
  test('voisins identiques + durée serrée : la fusion d’AVANT compte', () => {
    const cat = catalogue();
    const l = (slug, series) => ({ exercise_slug: slug, motif: 'x', role: 'principal', series, reps: 8 });
    const rts = [{ nom: 'A', exercices: [l('developpe_couche_barre', 3), l('developpe_couche_barre', 3), l('rowing_poulie_assis', 4),
      l('elevation_laterale_haltere', 4), l('curl_biceps_barre_ez', 4)] }];
    let diff = 0;
    [10, 15, 20, 25, 30, 40].forEach((cible) => {
      const stubG = Object.assign({}, G, { generer: () => clone(rts) });
      const ctx = Object.assign(ctxDe(cat, {}, cible, []), { Generateur: stubG });
      const neuf = C.construireLeProgramme(cat, {}, ctx);
      // Référence : fusion à la main avant le raccourci.
      const fondu = [{ nom: 'A', exercices: [l('developpe_couche_barre', 6), ...rts[0].exercices.slice(2)] }];
      const ref = C.enchainerPuisRaccourcir(fondu, ctx);
      // 30/12/2026 : la limite se tient ensuite (`resserrerLaSemaine`), pareil des deux côtés.
      const dejaFondu = C.construireLeProgramme(cat, {}, Object.assign({}, ctx, { Generateur: Object.assign({}, G, { generer: () => clone(fondu) }) }));
      expect(JSON.stringify(neuf)).toBe(JSON.stringify(dejaFondu));
      const sansFusion = C.fondreLesVoisins(C.raccourcirLeProgramme(rts, ctx));
      if (JSON.stringify(sansFusion) !== JSON.stringify(ref)) diff++;
    });
    expect(diff).toBeGreaterThan(0);
  });
});
