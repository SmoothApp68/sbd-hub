/** @jest-environment node */
//
// Lot « câblage » repos, D1 et D2 — l'estimation de durée d'une routine lit le repos CONSEILLÉ (`reposConseilleDeBase`) pour un exercice sans repos
// réglé, au lieu de ses 90 s propres : la durée annoncée est celle que le minuteur arme. Un repos réglé (même 0) ne change pas ; le superset prend
// le conseil du TOUR ; sans reps ni muscle, le repli reste `reposSansReglage`. La garde de routine est UNE valeur, lue par les repos par défaut.

process.env.TZ = 'Europe/Paris';
global.self = global;
require('../../v2/js/modele.js');
const M = require('../../v2/js/moteur.js');
const R = require('../../v2/js/routines.js');

const CAT = {
  squat: { muscles_primaires: ['quadriceps', 'fessiers'], muscles_secondaires: ['ischio_jambiers'], muscles_stabilisateurs: [], equipement: 'barre' },
  curl: { muscles_primaires: ['biceps'], muscles_secondaires: [], muscles_stabilisateurs: [], equipement: 'haltères' },
  triceps: { muscles_primaires: ['triceps'], muscles_secondaires: [], muscles_stabilisateurs: [], equipement: 'poulie' },
  vide: { muscles_primaires: [], muscles_secondaires: [], muscles_stabilisateurs: [], equipement: null }
};
const serie = (reps) => ({ type_serie: 'travail', reps_visees: reps });
const ex = (slug, reps, extra) => Object.assign({ exercise_slug: slug, series: [serie(reps), serie(reps), serie(reps)], repos_cible_s: null, groupe_superset: null }, extra || {});
const S = (exos) => M.structureDeRoutine(exos, CAT);

describe('repos sans réglage = le conseil', () => {
  test('un exercice seul prend le conseil de base (garde de routine)', () => {
    const conseil = (f, reps) => M.reposConseilleDeBase({ famille: f, reps, garde: M.GARDE_DE_ROUTINE }).s;
    const s = S([ex('squat', 5), ex('curl', 12)]);
    expect(s[0].repos).toBe(conseil('grand', 5));
    expect(s[1].repos).toBe(conseil('isolation', 12));
    expect(s[0].repos).toBeGreaterThan(M.DUREE_PAR_DEFAUT.reposSansReglage);
  });
  test('un repos réglé ne change pas, 0 compris', () => {
    const s = S([ex('squat', 5, { repos_cible_s: 200 }), ex('curl', 12, { repos_cible_s: 0 })]);
    expect(s.map((x) => x.repos)).toEqual([200, 0]);
  });
  test('sans reps visées ou sans muscle : le repli, une seule valeur', () => {
    const s = S([{ exercise_slug: 'squat', series: [{ type_serie: 'travail' }], repos_cible_s: null, groupe_superset: null }, ex('vide', 10)]);
    expect(s.map((x) => x.repos)).toEqual([M.DUREE_PAR_DEFAUT.reposSansReglage, M.DUREE_PAR_DEFAUT.reposSansReglage]);
  });
  test('la durée annoncée suit le conseil', () => {
    const exos = [ex('squat', 5)];
    const avant = M.dureeEstimee(S(exos.map((e) => Object.assign({}, e, { repos_cible_s: 90 }))));
    const apres = M.dureeEstimee(S(exos));
    expect(apres).toBeGreaterThan(avant);
  });
});

describe('superset : le dernier membre porte le conseil du tour', () => {
  test('le premier membre porte null, le dernier le conseil du superset', () => {
    const s = S([ex('curl', 12, { groupe_superset: 1 }), ex('triceps', 12, { groupe_superset: 1 })]);
    const tour = M.reposConseilleDeBase({ membres: [
      { famille: 'isolation', reps: 12, garde: M.GARDE_DE_ROUTINE }, { famille: 'isolation', reps: 12, garde: M.GARDE_DE_ROUTINE }] });
    expect(s[0].repos).toBeNull();
    expect(s[1].repos).toBe(tour.s);
  });
  test('un repos réglé sur le dernier membre gagne', () => {
    const s = S([ex('curl', 12, { groupe_superset: 1 }), ex('triceps', 12, { groupe_superset: 1, repos_cible_s: 75 })]);
    expect(s[1].repos).toBe(75);
  });
});

describe('une seule garde de routine', () => {
  test('Routines et Moteur lisent la même valeur', () => {
    expect(R.GARDE_DE_ROUTINE).toBe(M.GARDE_DE_ROUTINE);
    expect(M.GARDE_DE_ROUTINE).toBe(2);
  });
});
