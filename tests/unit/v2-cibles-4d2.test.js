/** @jest-environment node */
//
// PR 4d-2 « création de programme » — le TEMPS devient une contrainte de `THCibles.remplir` : budget `dureeMin` (60 par défaut) + 10 %, repos
// CONSEILLÉS (la source des routines créées), jamais silencieux : « Tes pectoraux montent à N séries (pas M) : 2 séances de 60 min. » + « 3 séances ».
const fs = require('fs');
const path = require('path');
const ROWS = JSON.parse(fs.readFileSync(path.join(__dirname, 'fixtures/catalogue-reel-extrait.json'), 'utf8'));
let T, G, cat;
beforeAll(() => {
  ['modele', 'semaine', 'palier', 'moteur', 'profil', 'routines', 'equilibres', 'generateur', 'construction', 'construction-par-cibles']
    .forEach((f) => require('../../v2/js/' + f + '.js'));
  T = global.THCibles; G = global.THGenerateur;
  cat = global.THModele.indexerExercices(ROWS);
});
const entree = (o) => Object.assign({ jours: 4, objectif: 'muscle', materiel: 'salle_complete', anciennete: '3_5_ans', plus65: null,
  faits: {}, priorites: [], menager: [], ecartes: [] }, o || {});
const fait = (e, dureeMin, reglage) => {
  const brut = G.generer(cat, JSON.parse(JSON.stringify(e)));
  const cibles = T.ciblesPour({ objectif: 'muscle', reglage: reglage || 'standard', priorites: e.priorites });
  return { brut, cibles, res: T.remplir(brut, cibles, { catalogue: cat, entree: e, dureeMin }) };
};

describe('4d-2 — le budget de durée', () => {
  const lignes = [];
  beforeAll(() => {
    [30, 45, 60, 90].forEach((dureeMin) => [2, 3, 4, 5, 6].forEach((jours) => ['salle_complete', 'salle_basique', 'maison_minimal'].forEach((materiel) =>
      ['leger', 'standard', 'charge'].forEach((reglage) => {
        const e = entree({ jours, materiel });
        lignes.push(Object.assign({ id: [dureeMin, jours, materiel, reglage].join(' '), dureeMin, e }, fait(e, dureeMin, reglage)));
      }))));
  });
  test('aucune séance estimée au-delà de durée + 10 % (180 combinaisons : 30, 45, 60, 90 min)', () => {
    const trop = [];
    lignes.forEach((L) => L.res.durees.forEach((d, i) => { if (d > L.dureeMin * 60 * 1.1 + 1e-6) trop.push(L.id + ' séance ' + i + ' : ' + Math.round(d / 60) + ' min'); }));
    expect(trop).toEqual([]);
  });
  test('sans durée donnée : 60 minutes', () => {
    const e = entree();
    const a = fait(e, undefined).res, b = fait(e, 60).res;
    expect(JSON.stringify(a.routines)).toBe(JSON.stringify(b.routines));
  });
  test('une durée plus courte donne un programme plus court, jamais plus long', () => {
    [2, 4, 6].forEach((jours) => {
      const e = entree({ jours });
      const total = (m) => fait(e, m).res.routines.reduce((a, rt) => a + rt.exercices.reduce((b, l) => b + l.series, 0), 0);
      expect(total(30)).toBeLessThan(total(90));   // le glouton n'est pas monotone pas à pas (60 → 90 peut gagner une série de moins) : seuls les extrêmes sont ordonnés
    });
  });
  test('les ancres (P) restent intactes, et chaque séance garde sa ligne P', () => {
    lignes.forEach((L) => L.res.routines.forEach((rt, i) => {
      const P = (r) => r.exercices.filter((l) => l.role === 'P').map((l) => l.exercise_slug + '×' + l.series);
      expect(P(rt)).toEqual(P(L.brut[i]));
    }));
  });
  test('chaque réduction ou retrait pour le temps est journalisé', () => {
    let budget = 0;
    lignes.forEach((L) => {
      const avant = [].concat(...L.brut.map((rt) => rt.exercices.map((l) => l.exercise_slug)));
      const apres = [].concat(...L.res.routines.map((rt) => rt.exercices.map((l) => l.exercise_slug)));
      avant.filter((s) => apres.indexOf(s) < 0).forEach((s) => expect(L.res.journal.some((j) => j.action === 'retire' && j.exercise_slug === s)).toBe(true));
      budget += L.res.journal.filter((j) => j.groupe === 'duree').length;
    });
    expect(budget).toBeGreaterThan(0);
  });
  test('un groupe que le temps seul fait passer sous sa plage est DIT, avec « une séance de plus » proposée, jamais silencieux', () => {
    let dits = 0;
    lignes.forEach((L) => L.res.reduites.forEach((r) => {
      dits++;
      expect(r.texte).toMatch(/^(Tes|Ton) .+ séries? \(pas [\d,]+\) : \d séances de \d+ min\.$/);
      expect(r.tenu).toBeLessThan(r.vise);
      if (r.seances < 6) expect(r.alternative).toBe((r.seances + 1) + ' séances');
    }));
    expect(dits).toBeGreaterThan(0);
    // à 30 min et 2 séances, les plages ne tiennent pas : le fait est dit
    const court = lignes.find((L) => L.id.indexOf('30 2 salle_complete standard') === 0);
    expect(court.res.reduites.length).toBeGreaterThan(0);
    expect(court.res.reduites[0].alternative).toBe('3 séances');
  });
  test('avec 90 minutes, rien n\'est réduit pour le temps à 4 séances ou plus (hors groupes déjà hors plage)', () => {
    lignes.filter((L) => L.dureeMin === 90 && L.e.jours >= 4).forEach((L) => expect({ id: L.id, n: L.res.reduites.length }).toEqual({ id: L.id, n: 0 }));
  });
});
