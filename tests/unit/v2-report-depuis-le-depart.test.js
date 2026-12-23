/** @jest-environment node */
//
// ROU-2 (23/12/2026) — LA QUESTION DE FIN COMPARE LA SÉANCE À LA ROUTINE DE SON DÉPART. La routine a pu changer ailleurs pendant la
// séance (un autre appareil, puis l'app rouverte) : ce changement n'est pas un écart de la séance, et « Reporter sur la routine » le garde.
require('../../v2/js/modele.js');
require('../../v2/js/semaine.js');
const Seance = require('../../v2/js/seance.js');
const Routines = require('../../v2/js/routines.js');
const { progTravail } = require('./aide-routine-programmee.js');

let n = 0;
const ligne = (id, slug, series, extra) => Object.assign({ id, routine_id: 'R', exercise_slug: slug, series: progTravail(series),
  repos_cible_s: 120, note: null, groupe_superset: null, zone: null }, extra);
const DEPART = () => ({ id: 'R', nom: 'Push', exercices: [ligne('a', 'couche', 2), ligne('b', 'squat', 2)] });
const demarrer = (r, sans) => Seance.creer({ id: 'S', userId: 'U', routine: r, routineDepart: sans ? null : r, idSerie: () => 's' + (++n) });
const avec = (extra) => { const r = DEPART(); r.exercices = r.exercices.concat(extra); return r; };
const slugs = (v) => v.voulues.map((x) => x.exercise_slug);
const types = (v) => v.ecarts.map((e) => e.type + ' ' + (e.exercise_slug || ''));

describe('la routine a changé ailleurs pendant la séance', () => {
  test('un exercice ajouté ailleurs n’est pas « retiré »', () => {
    expect(types(Seance.ecartsRoutine(demarrer(DEPART()), avec([ligne('c', 'elevation', 3)])))).toEqual([]);
  });
  test('un vrai écart se reporte, et l’exercice ajouté ailleurs reste avec ses séries', () => {
    const s = demarrer(DEPART());
    s.exercices[0].repos_cible_s = 180;
    const v = Seance.ecartsRoutine(s, avec([ligne('c', 'elevation', 3)]));
    expect(types(v)).toEqual(['repos couche']);
    expect(slugs(v)).toEqual(['couche', 'squat', 'elevation']);
    expect(v.voulues[0].repos_cible_s).toBe(180);
    expect(v.voulues[2].series).toHaveLength(3);
  });
  test('un repos, une zone changés ailleurs restent, et ne sont pas demandés', () => {
    const r = DEPART();
    r.exercices[1].repos_cible_s = 240; r.exercices[1].zone = 'lourd';
    const v = Seance.ecartsRoutine(demarrer(DEPART()), r);
    expect(types(v)).toEqual([]);
    expect([v.voulues[1].repos_cible_s, v.voulues[1].zone]).toEqual([240, 'lourd']);
  });
  test('un exercice retiré ailleurs ne revient pas', () => {
    const r = DEPART(); r.exercices.pop();
    const v = Seance.ecartsRoutine(demarrer(DEPART()), r);
    expect([types(v), slugs(v)]).toEqual([[], ['couche']]);
  });
  test('le même exercice ajouté des deux côtés n’est écrit qu’une fois', () => {
    const s = demarrer(DEPART());
    s.exercices.push(Object.assign({}, s.exercices[1], { exercise_slug: 'elevation', routine_exercise_id: null }));
    const v = Seance.ecartsRoutine(s, avec([ligne('c', 'elevation', 3)]));
    expect([types(v), slugs(v)]).toEqual([[], ['couche', 'squat', 'elevation']]);
  });
});

describe('ce que la séance a changé se dit et s’écrit toujours', () => {
  test('retiré et ajouté en séance ; un exercice neuf part sans identifiant (l’app le fabrique)', () => {
    const s = demarrer(DEPART());
    s.exercices.splice(0, 1);
    s.exercices.push(Object.assign({}, s.exercices[0], { exercise_slug: 'curl', routine_exercise_id: null }));
    const v = Seance.ecartsRoutine(s, avec([ligne('c', 'elevation', 3)]));
    expect(types(v)).toEqual(['retire couche', 'ajoute curl']);
    expect(slugs(v).sort()).toEqual(['curl', 'elevation', 'squat']);
    expect(v.voulues.filter((x) => x.exercise_slug === 'curl')[0].id).toBe(null);
  });
  test('l’ordre et le superset faits en séance', () => {
    const s = demarrer(DEPART());
    s.exercices.reverse();
    expect(types(Seance.ecartsRoutine(s, DEPART()))).toEqual(['ordre ']);
    s.exercices.forEach((e) => { e.groupe_superset = 1; });
    expect(types(Seance.ecartsRoutine(s, DEPART()))).toEqual(['ordre ', 'groupement ']);
  });
  test('sans copie du départ (séance reprise d’un autre appareil), ou routine inchangée : même réponse qu’avant', () => {
    const avant = demarrer(DEPART(), true), apres = demarrer(DEPART());
    [avant, apres].forEach((s) => { s.exercices.pop(); s.exercices[0].note = 'coude'; });
    const a = Seance.ecartsRoutine(avant, DEPART()), b = Seance.ecartsRoutine(apres, DEPART());
    expect(b.ecarts).toEqual(a.ecarts);
    expect(b.voulues).toMatchObject(a.voulues);
  });
});
