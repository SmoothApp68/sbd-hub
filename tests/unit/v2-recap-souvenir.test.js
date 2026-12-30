/** @jest-environment jsdom */
//
// 26/12/2026 — LE RÉCAP EST UN SOUVENIR (specs/deltas/2026-12-26-recap-souvenir.md) : ce qu'il faut lire est ailleurs. Ce qui revient se dit sous « Démarrer », le point de départ sur « Terminer ».
global.self = global;
const fs = require('fs');
const path = require('path');
const Modele = require('../../v2/js/modele.js');
const F = require('../../v2/js/fiches-machines.js');
require('../../v2/js/routines.js');
require('../../v2/js/rendu.js');
const Rendu = window.THRendu;
const app = fs.readFileSync(path.join(__dirname, '../../v2/js/app.js'), 'utf8');

const dire = (exercices, o) => F.phraseDeCeQuiRevient(Object.assign({ debutant: true, sansCoach: false, dejaFaite: false, exercices }, o));
const O = true, N = false;

describe('ce qui revient, dit à un débutant', () => {
  test('les deux nombres font le total de la carte, singulier et pluriel', () => {
    expect(dire([O, O, O, N, N, N])).toBe('3 exercices reviennent, 3 sont nouveaux.');
    expect(dire([O, N, N])).toBe('1 exercice revient, 2 sont nouveaux.');
    expect(dire([O, O, N])).toBe('2 exercices reviennent, 1 est nouveau.');
    expect(dire([O, O])).toBe('Tous les exercices reviennent.');
    expect(dire([O])).toBe('1 exercice revient.');
  });
  test('silence : rien ne revient, pas débutant, coach muet, séance déjà faite une fois, routine vide', () => {
    expect(dire([N, N])).toBeNull();
    expect(dire([O, N], { debutant: false })).toBeNull();
    expect(dire([O, N], { sansCoach: true })).toBeNull();
    expect(dire([O, N], { dejaFaite: true })).toBeNull();
    expect(dire([])).toBeNull();
    expect(F.phraseDeCeQuiRevient(null)).toBeNull();
  });

  // Les faits, par la vraie fonction d'app.js.
  const src = app.slice(app.indexOf('  function ceQuiRevientDans(routine) {'), app.indexOf('  function ouvrirPremiereSeance('));
  const lire = (o) => {
    const v = Object.assign({ seance: null, lu: true, series: [], tenue: null }, o);
    const deps = { seance: v.seance, lectureDuCompte: { faite: v.lu }, corpus: () => ({ seances: [{ id: 's1', routine_id: v.tenue }], seriesDe: () => v.series }), FichesMachines: F,
      Profil: { estDebutant: () => true }, profil: {}, Moteur: { coachSeTait: () => false }, Modele, faits: require('../../v2/js/faits.js').creer() };
    return new Function(...Object.keys(deps), src + '\nreturn ceQuiRevientDans;')(...Object.values(deps))({ id: 'r2', exercices: [{ exercise_slug: 'a' }, { exercise_slug: 'b' }] });
  };
  const serie = (x) => Object.assign({ exercise_slug: 'a', type_serie: 'travail', reps: 10, charge_kg: 20, validee_a: '2026-12-20T10:00:00Z' }, x);
  test('⚠️ un échauffement seul ou une série à 0 rep n’est pas un exercice déjà fait', () => {
    expect(lire({ series: [serie()] })).toBe('1 exercice revient, 1 est nouveau.');
    expect(lire({ series: [serie({ type_serie: 'echauffement' })] })).toBeNull();
    expect(lire({ series: [serie({ reps: 0 })] })).toBeNull();
  });
  test('rien tant que l’historique n’est pas lu en entier, ni pendant une séance, ni après avoir fait cette séance', () => {
    expect(lire({ series: [serie()], lu: false })).toBeNull();
    expect(lire({ series: [serie()], seance: {} })).toBeNull();
    expect(lire({ series: [serie()], tenue: 'r2' })).toBeNull();
  });
});

describe('le récap ne porte plus rien à lire ni à décider', () => {
  const recap = { titre: 'A', debut: '2026-11-21T14:27:00Z', fin: '2026-11-21T15:39:00Z', duree_min: 72, series: 3, volume_kg: 1000, volume_texte: '1 t',
    exercices: 1, muscles: { premiers: [], autres: null }, cardio: [], records: [], note: null, premiere: true };
  test('l’écran « Terminer » dit « Point de départ » quand l’app le donne, à la place du compte des séries', () => {
    const fin = (pointDeDepart) => {
      const c = document.createElement('div');
      Rendu.rendreFeuilleFin(c, { vide: false, remplies: 0, recap, pointDeDepart, compte: { travail: 3, prevues: 3 }, ecarts: [], photos: [], photosMax: 3, finsMarche: [] });
      return c.textContent.replace(/\u00a0/g, ' ');
    };
    expect(fin('Au début.')).toMatch(/Point de départAu début\./);
    expect(fin('Au début.')).not.toMatch(/séries de travail enregistrées/);
    expect(fin(null)).not.toMatch(/Point de départ/);
    expect(fin(null)).toMatch(/3 séries de travail enregistrées/);
  });
  test('⚠️ l’app ne donne au récap ni phrase de la suite, ni point de départ, ni question sur le jeu', () => {
    const vue = app.slice(app.indexOf('Rendu.rendreRecap('), app.indexOf('surPlacePouls', app.indexOf('Rendu.rendreRecap(')));
    expect(vue).toMatch(/recap: r/);
    expect(vue).not.toMatch(/pointDeDepart|revient|suite|jeuAllume/);
    expect(app).toMatch(/lectureDuCompte\.faite && !Moteur\.coachSeTait\(profil && profil\.intention\) \? recapDeFin\(\) : null;\s+var plan = r && r\.premiere \? planActuel\(\) : null;/);
  });
});
