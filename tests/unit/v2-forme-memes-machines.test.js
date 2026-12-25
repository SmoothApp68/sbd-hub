/** @jest-environment node */
//
// 25/12/2026 (oui d'Aurélien, specs/deltas/2026-12-25-forme-memes-machines.md) — Forme, débutant, DEUX séances : les jambes, le rowing et la poussée de la séance A reviennent en B.
global.self = global;
['modele', 'semaine', 'palier', 'moteur', 'profil'].forEach((f) => require('../../v2/js/' + f + '.js'));
const G = require('../../v2/js/generateur.js');
const REEL = require('./fixtures/catalogue-reel-extrait.json');

const cat = global.THModele.indexerExercices(REEL);
const REVIENNENT = ['forme_jambes', 'forme_tirage', 'forme_poussee'];
const programme = (o) => G.generer(cat, Object.assign({ objectif: 'forme', famille: true, jours: 2, anciennete: 'moins_1_an', materiel: 'salle_complete' }, o));
const place = (rt, motif) => rt.exercices.filter((x) => x.motif === motif)[0];
const paires = (prog) => REVIENNENT.map((m) => [place(prog[0], m).exercise_slug, place(prog[1], m).exercise_slug]);
const MATERIELS = ['salle_complete', 'halteres', 'poids_du_corps'];

describe('Forme, débutant, deux séances', () => {
  test('⚠️ en salle : la presse, le rowing assis et la chest press reviennent en séance B', () => {
    expect(paires(programme({}))).toEqual([['presse_a_cuisses', 'presse_a_cuisses'], ['rowing_poulie_assis', 'rowing_poulie_assis'], ['chest_press_machine', 'chest_press_machine']]);
  });
  MATERIELS.forEach((materiel) => test('avec ' + materiel + ' : les trois mêmes gestes, chacun une seule fois par séance, et le même nombre de séries qu’avant', () => {
    const prog = programme({ materiel });
    paires(prog).forEach(([a, b]) => expect(b).toBe(a));
    prog.forEach((rt) => { const s = rt.exercices.map((x) => x.exercise_slug); expect(new Set(s).size).toBe(s.length); });
    expect(REVIENNENT.map((m) => place(prog[1], m).series)).toEqual([3, 3, 3]);
  }));
  test('⚠️ « Je n’en veux pas » : un exercice écarté l’est aux deux séances, et son remplaçant revient lui aussi', () => {
    const p = paires(programme({ ecartes: ['chest_press_machine'] }))[2];
    expect(p[0]).not.toBe('chest_press_machine');
    expect(p[1]).toBe(p[0]);
  });
});

describe('ce qui ne change pas', () => {
  test('à trois séances, la C refait la A et la B garde d’autres jambes', () => {
    const prog = programme({ jours: 3 }), j = prog.map((rt) => place(rt, 'forme_jambes').exercise_slug);
    expect(j[2]).toBe(j[0]);
    expect(j[1]).not.toBe(j[0]);
  });
  test('à deux séances, une personne qui n’est pas débutante garde deux exercices de jambes différents', () => {
    const p = paires(programme({ anciennete: 'plus_3_ans' }))[0];
    expect(p[1]).not.toBe(p[0]);
  });
});
