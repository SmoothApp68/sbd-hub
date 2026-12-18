/** @jest-environment node */
//
// PR 1 « création de programme » — la chaîne de construction extraite d'app.js (`v2/js/construction.js`) sort OCTET POUR OCTET
// ce que l'ancienne chaîne écrite trois fois dans app.js sortait. L'ancienne chaîne est COPIÉE ICI, figée (app.js à 55b8200) :
// ne la « répare » pas, elle est la référence.
//
// Entrées : les 32 programmes du fichier de cas 60-6 (Muscle, Les deux, Force, Forme ; 2 à 6 jours ; priorités ; l'entrée du fichier
// porte parfois une zone à ménager, ignorée depuis le 18/12/2026) × quatre durées (aucune, 30, 45, 60 min) ; en plus, des paires séparées (`refusPaires`).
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

// ── L'ANCIENNE CHAÎNE, figée (app.js avant la PR 1) : les dépendances de l'IIFE sont des paramètres de fermeture ──────────────
function ancienne(cat, entree, cible, priorites, refusPaires) {
  const construit = { historique: { refusPaires } };
  function fondreLesVoisins(routinesDuProgramme) {
    return routinesDuProgramme.map(function (rt) {
      var sortie = [];
      rt.exercices.forEach(function (l) {
        var avant = sortie[sortie.length - 1];
        if (avant && avant.exercise_slug === l.exercise_slug && !avant.reculs && !l.reculs && !avant.zone && !l.zone &&
            (avant.groupe_superset || null) === (l.groupe_superset || null)) avant.series += l.series;
        else sortie.push(Object.assign({}, l));
      });
      return Object.assign({ nom: rt.nom, exercices: sortie }, rt.hybride ? { hybride: rt.hybride } : {});
    });
  }
  function raccourcirLeProgramme(routinesDuProgramme) {
    if (cible === null) return routinesDuProgramme;
    return routinesDuProgramme.map(function (rt) {
      // 18/12/2026 : `G.exemptsDuRaccourci(rt)` (les places d'une zone à ménager) est retiré de la référence, comme du code : la zone n'existe plus.
      var exemptes = G.exemptsDesPriorites(
        rt.exercices.map(function (l) { return l.exercise_slug; }), priorites, cat);
      var r = M.raccourcirRoutine(structureDe(cat)(rt), cible, exemptes);
      var lignes = [];
      rt.exercices.forEach(function (l, j) {
        var tr = r.exercices[j] ? r.exercices[j].tr : l.series;
        var nl = Object.assign({}, l, { series: tr }, tr < l.series ? { raccourcie: true } : {});
        if (l.reculs > 0 && r.exercices[j] && r.exercices[j].rec < l.reculs) {
          nl.raccourcie = true;
          if (r.exercices[j].rec > 0) nl.reculs = r.exercices[j].rec; else { delete nl.reculs; delete nl.reps_recul; }
        }
        r.journal.forEach(function (t) {
          var separee = ((construit && construit.historique && construit.historique.refusPaires) || []).some(function (p) {
            return p[0] === rt.nom && ((p[1] === t.slug && p[2] === t.avec) || (p[1] === t.avec && p[2] === t.slug));
          });
          if (t.quoi === 'superset' && (t.i === j || t.j === j) && !separee) nl.groupe_superset = t.groupe;
          if (t.quoi === 'repos' && t.i === j) nl.repos_raccourci_s = t.apres;
        });
        if (tr > 0) lignes.push(nl);
      });
      var membres = {};
      lignes.forEach(function (l) {
        if (l.groupe_superset !== null && l.groupe_superset !== undefined) membres[l.groupe_superset] = (membres[l.groupe_superset] || 0) + 1;
      });
      lignes = lignes.map(function (l) {
        var g = l.groupe_superset;
        if (!(g !== null && g !== undefined && membres[g] < 2)) return l;
        var n = Object.assign({}, l, { groupe_superset: null });
        delete n.superset_habituel;
        return n;
      });
      return Object.assign({ nom: rt.nom, exercices: lignes }, rt.hybride ? { hybride: rt.hybride } : {});
    });
  }
  return {
    gabarit: fondreLesVoisins(raccourcirLeProgramme(fondreLesVoisins(G.generer(cat, entree)))),
    historique: fondreLesVoisins(raccourcirLeProgramme(G.generer(cat, entree)))
  };
}

const CIBLES = [null, 30, 45, 60];
const ctxDe = (cat, entree, cible, refusPaires) => ({ cible, priorites: Profil.prioritesDe({ priorites: entree.priorites }),
  catalogue: cat, refusPaires, structureDe: structureDe(cat), Generateur: G, Moteur: M });

describe('PR 1 — construireLeProgramme = l’ancienne chaîne d’app.js, octet pour octet', () => {
  CAS.generer.forEach((c) => {
    CIBLES.forEach((cible) => {
      test(c.id + ' · ' + (cible === null ? 'sans durée' : cible + ' min'), () => {
        const cat = catalogue(), e = entreeDe(c);
        const priorites = Profil.prioritesDe({ priorites: e.priorites });
        const vieux = ancienne(cat, clone(e), cible, priorites, []);
        const ctx = ctxDe(cat, e, cible, []);
        expect(JSON.stringify(C.construireLeProgramme(cat, clone(e), ctx))).toBe(JSON.stringify(vieux.gabarit));
        // La voie historique : le raccourci puis les voisins fondus, sur des routines déjà assemblées.
        expect(JSON.stringify(C.raccourcirEtFondre(G.generer(cat, clone(e)), ctx))).toBe(JSON.stringify(vieux.historique));
      });
    });
  });

  test('le raccourci agit vraiment (sinon la caractérisation ne prouverait rien) : 30 min coupe des séries sur au moins un cas', () => {
    const cat = catalogue();
    const coupes = CAS.generer.filter((c) => {
      const e = entreeDe(c);
      const sans = C.construireLeProgramme(cat, clone(e), ctxDe(cat, e, null, []));
      const court = C.construireLeProgramme(cat, clone(e), ctxDe(cat, e, 30, []));
      return JSON.stringify(sans) !== JSON.stringify(court);
    });
    expect(coupes.length).toBeGreaterThan(5);
  });

  test('les paires séparées (`refusPaires`) : aucun superset de raccourci n’est reformé sur elles, comme avant', () => {
    const cat = catalogue();
    let pairesVues = 0;
    CAS.generer.forEach((c) => {
      const e = entreeDe(c);
      const base = G.generer(cat, clone(e));
      // Toutes les paires voisines de chaque séance sont déclarées séparées : le résultat doit être celui de l'ancienne chaîne.
      const refus = [];
      base.forEach((rt) => rt.exercices.forEach((l, i) => { if (i) refus.push([rt.nom, rt.exercices[i - 1].exercise_slug, l.exercise_slug]); }));
      [30, 45].forEach((cible) => {
        const priorites = Profil.prioritesDe({ priorites: e.priorites });
        const vieux = ancienne(cat, clone(e), cible, priorites, refus);
        const neuf = C.construireLeProgramme(cat, clone(e), ctxDe(cat, e, cible, refus));
        expect(JSON.stringify(neuf)).toBe(JSON.stringify(vieux.gabarit));
        const sans = C.construireLeProgramme(cat, clone(e), ctxDe(cat, e, cible, []));
        if (JSON.stringify(sans) !== JSON.stringify(neuf)) pairesVues++;
      });
    });
    // Au moins un cas où séparer change la sortie : le test discrimine `refusPaires`.
    expect(pairesVues).toBeGreaterThan(0);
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
  const stub = (routines) => ({ generer: () => clone(routines) });

  test('avant le raccourci : [A, A, B] fondu en [A, B] (ancienne chaîne identique)', () => {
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
    const stubG = { generer: () => clone(rts), exemptsDuRaccourci: G.exemptsDuRaccourci, exemptsDesPriorites: G.exemptsDesPriorites };
    // Un Moteur dont le raccourci coupe la ligne du milieu (déterministe) : le test vise la CHAÎNE, pas le raccourci du moteur.
    const moteurQuiCoupe = { raccourcirRoutine: (st) => ({ exercices: st.map((e, i) => ({ tr: i === 1 ? 0 : e.tr, rec: 0 })), journal: [] }) };
    const ctx = Object.assign(ctxDe(cat, {}, 30, []), { Generateur: stubG, Moteur: moteurQuiCoupe,
      structureDe: (rt) => rt.exercices.map((l) => ({ tr: l.series })) });
    const neuf = C.construireLeProgramme(cat, {}, ctx);
    expect(neuf[0].exercices.map((l) => [l.exercise_slug, l.series])).toEqual([['developpe_couche_barre', 4]]);
  });
});

describe('PR 1 — la première fusion change ce que le raccourci coupe', () => {
  test('voisins identiques + durée serrée : même sortie que l’ancienne chaîne, et la fusion d’AVANT compte', () => {
    const cat = catalogue();
    const l = (slug, series) => ({ exercise_slug: slug, motif: 'x', role: 'principal', series, reps: 8 });
    const rts = [{ nom: 'A', exercices: [l('developpe_couche_barre', 3), l('developpe_couche_barre', 3), l('rowing_poulie_assis', 4),
      l('elevation_laterale_haltere', 4), l('curl_biceps_barre_ez', 4)] }];
    let diff = 0;
    [10, 15, 20, 25, 30, 40].forEach((cible) => {
      const stubG = { generer: () => clone(rts), exemptsDuRaccourci: G.exemptsDuRaccourci, exemptsDesPriorites: G.exemptsDesPriorites };
      const ctx = Object.assign(ctxDe(cat, {}, cible, []), { Generateur: stubG });
      const neuf = C.construireLeProgramme(cat, {}, ctx);
      // Référence : fusion à la main avant le raccourci.
      const fondu = [{ nom: 'A', exercices: [l('developpe_couche_barre', 6), ...rts[0].exercices.slice(2)] }];
      const ref = C.raccourcirEtFondre(fondu, ctx);
      expect(JSON.stringify(neuf)).toBe(JSON.stringify(ref));
      const sansFusion = C.raccourcirEtFondre(rts, ctx);
      if (JSON.stringify(sansFusion) !== JSON.stringify(neuf)) diff++;
    });
    expect(diff).toBeGreaterThan(0);
  });
});
