// « Haut A, surtout pectoraux » (T02 Q32 A) : l'accent d'une séance, seulement là où il est vrai. Detail : specs/deltas/2026-12-23-accent-des-seances.md.
process.env.TZ = 'Europe/Paris';
const fs = require('fs');
const path = require('path');
const extrait = require('./fixtures/catalogue-reel-extrait.json');

let G, cat;
beforeAll(() => {
  ['modele', 'semaine', 'periode', 'bilan', 'profil', 'poids', 'palier', 'moteur', 'seance', 'reco', 'routines', 'equilibres'].forEach((m) => require(`../../v2/js/${m}.js`));
  G = require('../../v2/js/generateur.js');
  cat = Object.fromEntries((Array.isArray(extrait) ? extrait : Object.values(extrait)).map((x) => [x.slug, x]));
});

const noms = (rts) => rts.map((rt) => G.nomAvecAccent(cat, rts, rt));
const programme = (o) => noms(G.generer(cat, Object.assign({ jours: 4, objectif: 'muscle', anciennete: '1_a_3_ans', materiel: null, priorites: [], ecartes: [], faits: {} }, o)));
const seance = (nom, ...lignes) => ({ nom, exercices: lignes.map(([exercise_slug, series]) => ({ exercise_slug, series, reps: 8 })) });

test('Muscle, 4 séances : chaque séance dit son accent', () => {
  expect(programme({})).toEqual(['Haut A, surtout pectoraux', 'Bas A', 'Haut B, surtout épaules', 'Bas B, surtout fessiers et ischios']);
});
test('6 séances : Poussée A et B, aux séries égales, restent nues', () => {
  const n = programme({ jours: 6 });
  expect(n).toEqual(expect.arrayContaining(['Poussée A', 'Poussée B', 'Jambes A', 'Jambes B, surtout fessiers et ischios']));
});
test('corps entier, « Jour A », ou une séance seule de son nom : jamais d’accent', () => {
  [{ jours: 3 }, { jours: 5 }, { objectif: 'force' }, { objectif: 'forme' }, { objectif: 'calisthenie' }].forEach((o) =>
    expect(programme(o).filter((x) => x.includes('surtout'))).toEqual([]));
});
test('l’accent suit le programme, jamais la lettre : même ouverture ou séries égales, le nom reste nu', () => {
  const couche = 'developpe_couche_barre', militaire = 'developpe_militaire_barre';
  expect([couche, militaire].every((s) => cat[s])).toBe(true);
  expect(noms([seance('Haut A', [militaire, 4]), seance('Haut B', [couche, 4])])).toEqual(['Haut A, surtout épaules', 'Haut B, surtout pectoraux']);
  expect(noms([seance('Haut A', [couche, 4]), seance('Haut B', [couche, 3])])).toEqual(['Haut A', 'Haut B']);
  expect(noms([seance('Haut A', [couche, 3], [militaire, 1]), seance('Haut B', [militaire, 3], [couche, 3])])).toEqual(['Haut A', 'Haut B, surtout épaules']);
});
test('un nom écrit par la personne n’est jamais touché, une séance vide non plus', () => {
  expect(noms([seance('Haut force', ['developpe_couche_barre', 4]), seance('Haut A'), seance('Haut B')])).toEqual(['Haut force', 'Haut A', 'Haut B']);
});
test('l’aperçu et la création écrivent le même nom', () => {
  const app = fs.readFileSync(path.join(__dirname, '../../v2/js/app.js'), 'utf8');
  expect(app.split('deduiteDuProgramme(rt, c.routines)').length - 1).toBe(2);
});
