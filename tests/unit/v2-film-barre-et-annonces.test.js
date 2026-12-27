/** @jest-environment node */
//
// 25/12/2026 — LE FILM VU SUR SON TÉLÉPHONE PAR AURÉLIEN (specs/deltas/2026-12-25-la-barre-se-recharge.md) : la barre se recharge comme à la salle, et une page ne
// raconte plus celle qui suit. La toile cachée pendant l'essai de vitesse se joue dans `tests/banc/film-annee.js`.

process.env.TZ = 'Europe/Paris';

const fs = require('fs');
const path = require('path');
global.self = global;
global.window = global;
global.THREE = new Proxy(function () {}, { get: (o, k) => (k === Symbol.toPrimitive ? () => 0 : global.THREE), apply: () => global.THREE, construct: () => global.THREE });
require('../../v2/js/bilan-rendu.js');
['modele', 'semaine', 'periode', 'bilans', 'annee'].forEach((f) => require('../../v2/js/' + f + '.js'));
const F = require('../banc/fixtures/film-annee.js');
const Film = require('../../v2/js/annee-film.js');
const lire = (f) => fs.readFileSync(path.join(__dirname, '../../v2/annee', f), 'utf8');

// la vraie fonction du film, lue par son nom dans depart.js
const recharger = new Function('THRendu', /function recharger\(x\) \{[\s\S]*?\n {2}\}/.exec(lire('depart.js'))[0] + '\nreturn recharger;')(global.THRendu);
const SALLE = [25, 20, 15, 10, 5, 2.5, 1.25];
const somme = (l) => l.reduce((a, b) => a + b, 0);

describe('la barre se recharge comme à la salle', () => {
  test('une montée retire ce qui gêne : le petit disque sort, le gros se pose contre la barre, le petit revient', () => {
    expect(recharger({ de: 42.5, a: 52.5, barre: 20, disques: [20, 10, 5, 2.5, 1.25] })).toEqual({ avant: [10, 1.25], garde: 1, plus: [5, 1.25], revient: [false, true], cales: false });
  });
  test('rien à retirer : on ajoute, comme avant', () => {
    expect(recharger({ de: 100, a: 105, barre: 20, disques: SALLE })).toMatchObject({ garde: 2, plus: [2.5], revient: [false], cales: false });
  });
  test('la barre attend là où le geste la prend : au sol pour un soulevé de terre ou un arraché, sur un support sinon, dans les deux scènes', () => {
    const auSol = (place) => { const salle = Object.assign({}, F.SALLE, { place }), f = Film.faits(F.vue({ salleCharge: salle, salleAvance: salle })); return [f.charge.auSol, f.avance.auSol]; };
    expect(['sol', 'tete', 'debout', 'banc', 'epaules'].map(auSol)).toEqual([[true, true], [true, true], [false, false], [false, false], [false, false]]);
    // la hauteur : les disques touchent le sol, ou la barre est sur ses crochets
    const src = lire('barres.js'), hauteur = new Function('FAITS', 'Objets', src.slice(src.indexOf('  function rayon'), src.indexOf('  var N =')) + src.slice(src.indexOf('  var HAUTEUR'), src.indexOf('\n', src.indexOf('  var HAUTEUR'))) + '\n' +
      src.slice(src.indexOf('  function hauteur'), src.indexOf('  function attente')) + '\nreturn [S, hauteur];')({ avance: { avant: [10], plus: [5], cales: false } }, { TAILLE: { 20: [2.25], 10: [1.6], 5: [1.2] } });
    expect(hauteur[0]).toBe(-1.6);
    expect(hauteur[1]({ avant: [20], plus: [5], cales: false, auSol: true })).toBeCloseTo(-1.6 + 2.25);
    expect(hauteur[1]({ avant: [10], plus: [20], cales: true, auSol: true })).toBeCloseTo(-1.6 + 2.25 + .22);
    expect(hauteur[1]({ avant: [20], plus: [5], cales: true, auSol: false })).toBeCloseTo(-1.6 + 10.6);
  });
  test('un plus gros disque arrive : la barre attend sur ses cales', () => {
    expect(recharger({ de: 40, a: 60, barre: 20, disques: SALLE })).toMatchObject({ avant: [10], garde: 0, plus: [20], cales: true });
  });
  test('à toute charge, avec tout râtelier : jamais un gros disque devant un plus petit, avant comme après, et le compte est juste', () => {
    [SALLE, [20, 10, 5, 2.5, 1.25], [20, 15, 10, 5, 2.5]].forEach((disques) => {
      const pas = 2 * Math.min(...disques);
      for (let de = 20; de <= 200; de += pas) [1, 2, 3, 4, 8].forEach((n) => {
        const a = de + n * pas, r = recharger({ de, a, barre: 20, disques }), fin = r.avant.slice(0, r.garde).concat(r.plus), dit = de + ' → ' + a + ' : ' + r.avant + ' | ' + fin;
        [r.avant, fin].forEach((l) => expect([dit, l]).toEqual([dit, l.slice().sort((x, y) => y - x)]));
        expect([dit, 20 + 2 * somme(r.avant), 20 + 2 * somme(fin)]).toEqual([dit, de, a]);
        expect([dit, r.plus.length > 0, r.revient.length]).toEqual([dit, true, r.plus.length]);
      });
    });
  });
  test('une charge en livres, plus fine que les disques de la salle : le plus petit disque, jamais un film qui s’arrête', () => {
    expect(recharger({ de: 36.29, a: 38.56, barre: 20, disques: [20, 10, 5, 2.5, 1.25] })).toMatchObject({ plus: [1.25] });
    expect(recharger({ de: 100, a: 101, barre: 20, disques: [20, 10, 5] })).toEqual({ avant: [20, 20], garde: 2, plus: [5], revient: [false], cales: false });
    expect(recharger({ de: 100, a: 100, barre: 20, disques: SALLE }).plus).toEqual([]);
  });
  test('même avec beaucoup de disques à échanger, le collier est serré avant que la barre parte', () => {
    const src = lire('barres.js'), debut = src.indexOf('var DUREE_RETRAIT'), heure = new Function(src.slice(debut, src.indexOf('//  o : pos', debut)) + '\nreturn heureDuChoc;')();
    const l = (n) => new Array(n).fill(5), ecran = (f) => { const s = lire(f), n = (r) => Number(r.exec(s)[1]); return { retrait: n(/ RETRAIT = ([\d.]+)/), part: n(/ (?:SORT|LEVE) = ([\d.]+)/), sans: n(/heureDuChoc\(\w, ([\d.]+)/) }; };
    ['ecran-charge.js', 'ecran-avance.js'].forEach((f) => { const e = ecran(f); for (let sortent = 0; sortent < 9; sortent++) for (let posent = 1; posent < 9; posent++) expect([f, sortent, posent, heure({ avant: l(sortent), garde: 0, plus: l(posent) }, e.sans, e.retrait) + .4 < e.part]).toEqual([f, sortent, posent, true]); });
  });
  test('un seul chemin : plus aucune barre ne se compose en empilant ce qui manque', () => {
    const src = lire('depart.js');
    expect(src.match(/THRendu\.planCharge\(/g)).toHaveLength(1);
    expect(src.match(/THRendu\.disquesPour\([^\n]*?\/ 2/g)).toBeNull();   // `disquesPour` ne sert plus qu'au lest, qui pend d'un seul tenant
  });
});

describe('le tour de table du 25/12/2026', () => {
  const halteres = (sur) => Film.faits(F.vue({ salleCharge: null, salleAvance: Object.assign({ kind: 'halteres', crans: [60, 62.5, 65, 67.5, 70, 72.5] }, sur) }, { charge: null })).avance;
  test('un exercice à un bras se montre avec un seul haltère, les autres avec la paire', () => {
    expect([halteres({ paire: false }).paire, halteres({ paire: true }).paire, halteres({}).paire]).toEqual([false, true, true]);
  });
  test('un exercice s’écrit d’une seule façon dans tout le film', () => {
    const f = Film.faits(F.vue({ salleCharge: null }, { cardio: 90, cardioDeTete: { slug: 'tapis_roulant', nom: 'Tapis Roulant', seul: true } }));
    expect([f.avance.titre, f.cardio.nom]).toEqual(['Développé couché', 'Tapis roulant']);
  });
});

describe('une page ne raconte pas celle qui suit', () => {
  const cardioDit = (slug, sorties) => { const f = Film.faits(F.vue({}, { cardio: 300, cardioDeTete: { slug, nom: slug, seul: true, sorties } })); return [f.genre, !!f.escale, !!f.cardio]; };
  const sortie = { secondes: 3600, distance: 8000, denivele: 600, jour: '2026-05-05' };
  test.each(['randonnee', 'cyclisme', 'natation', 'padel'])('%s : la page cardio suit, les muscles ne l’annoncent plus', (slug) => {
    expect(cardioDit(slug, [sortie, sortie])).toEqual(['charges', true, false]);
  });
  test('sans page cardio derrière, la ligne reste : le cardio ne disparaît pas du film', () => {
    expect(cardioDit('randonnee', [])).toEqual(['charges', false, true]);
  });
});
