/**
 * 27/12/2026 — REMPLIR UN TROU SANS DOUBLER (delta `2026-12-27-import-strong-et-trou.md`).
 *
 * Une personne a noté dans TrainBase, puis dans une autre app pendant des mois : elle importe TOUT son fichier. Le trou se
 * remplit, les séances notées des deux côtés ne se doublent pas, même si l'heure ou le nom diffère, et rien n'est remplacé.
 */
['modele', 'periode', 'semaine', 'profil', 'palier', 'routines', 'moteur'].forEach((f) => require('../../v2/js/' + f + '.js'));
const I = require('../../v2/js/importhevy.js');

const CATALOGUE = [{ slug: 'squat_barre', nom: 'Squat (Barre)' }, { slug: 'developpe_couche_barre', nom: 'Développé Couché (Barre)' },
  { slug: 'course', nom: 'Course' }];
const serie = (exercise_slug, reps, charge_kg, plus) => Object.assign({ exercise_slug, reps, charge_kg, type_serie: 'travail', duree_s: null, distance_m: null }, plus);
const SERIES = [serie('squat_barre', 5, 100), serie('squat_barre', 5, 100), serie('squat_barre', 4, 100),
  serie('developpe_couche_barre', 8, 70), serie('developpe_couche_barre', 7, 70)];
const deLApp = (debut, fin, series, plus) => Object.assign({ source_ref: null, debut, fin, series,
  slugs: [...new Set(series.map((x) => x.exercise_slug))] }, plus);
// La séance telle que le fichier la rend : heure du mur, noms du catalogue.
const duFichier = (debut_local, fin_local, series) => {
  const exercices = [];
  series.forEach((x) => {
    const nom = CATALOGUE.find((c) => c.slug === x.exercise_slug).nom;
    if (!exercices.length || exercices[exercices.length - 1].nom !== nom) exercices.push({ nom, note: null, groupe_superset: null, series: [] });
    exercices[exercices.length - 1].series.push({ type_serie: x.type_serie, reps: x.reps, charge_kg: x.charge_kg, duree_s: x.duree_s, distance_m: x.distance_m, rpe: null });
  });
  return { titre: 'Un autre nom', debut_local, fin_local, note: null, ref: 'strong:' + debut_local + ':00', exercices };
};
const vu = (lues, base) => I.apercu(lues, { sources: { catalogue: CATALOGUE }, base, fuseau: 'Europe/Paris' }).map((l) => [l.verdict, l.coche]);

describe('le trou se remplit, rien ne se double', () => {
  test('avant, pendant et après le trou : seules les séances absentes sont cochées', () => {
    const base = [
      deLApp('2026-06-01T16:02:00Z', '2026-06-01T17:05:00Z', SERIES),                                            // des deux côtés, 7 min d'écart
      deLApp('2026-06-03T16:00:00Z', '2026-06-03T17:00:00Z', SERIES, { source_ref: 'strong:2026-06-03T18:00:00' }),   // un import d'avant
      deLApp('2026-12-20T17:00:00Z', '2026-12-20T18:00:00Z', SERIES)                                             // après le trou, dans l'app seulement
    ];
    const lues = [duFichier('2026-06-01T17:55', '2026-06-01T19:00', SERIES), duFichier('2026-06-03T18:00', '2026-06-03T19:00', SERIES),
      duFichier('2026-08-10T18:00', '2026-08-10T19:00', SERIES), duFichier('2026-10-10T18:00', '2026-10-10T19:00', SERIES)];
    expect(vu(lues, base)).toEqual([['meme_seance', false], ['deja_la', false], ['nouvelle', true], ['nouvelle', true]]);
  });

  test('⚠️ DISCRIMINANT — retapée le soir dans l’app : aucune heure commune, les mêmes séries, décochée', () => {
    const soir = [deLApp('2026-06-01T20:30:00Z', '2026-06-01T20:36:00Z', SERIES)];
    expect(vu([duFichier('2026-06-01T17:55', '2026-06-01T19:00', SERIES)], soir)).toEqual([['meme_seance', false]]);
    // Un haltère d'un côté, la paire de l'autre ; des échauffements notés d'un seul côté : c'est la même.
    const autrement = [serie('squat_barre', 10, 40, { type_serie: 'echauffement' })].concat(SERIES.map((x) => Object.assign({}, x, { charge_kg: x.charge_kg / 2 })));
    expect(vu([duFichier('2026-06-01T17:55', '2026-06-01T19:00', autrement)], soir)).toEqual([['meme_seance', false]]);
    // Le jour est celui de la personne : 0 h 30 à Paris, c'est le lendemain.
    expect(vu([duFichier('2026-06-02T18:00', '2026-06-02T19:00', SERIES)], [deLApp('2026-06-01T22:30:00Z', '2026-06-01T22:36:00Z', SERIES)])).toEqual([['meme_seance', false]]);
    expect(vu([duFichier('2026-06-01T18:00', '2026-06-01T19:00', SERIES)], [deLApp('2026-06-01T22:30:00Z', '2026-06-01T22:36:00Z', SERIES)])).toEqual([['nouvelle', true]]);
  });

  test('deux vraies séances le même jour restent deux séances', () => {
    const matin = [deLApp('2026-06-01T06:00:00Z', '2026-06-01T07:00:00Z', SERIES)];
    const autres = SERIES.map((x, i) => (i < 2 ? Object.assign({}, x, { reps: 12 }) : x));   // 3 séries pareilles sur 5
    expect(vu([duFichier('2026-06-01T18:00', '2026-06-01T19:00', autres)], matin)).toEqual([['nouvelle', true]]);
    const footing = [serie('course', null, null, { duree_s: 1800 })];
    expect(vu([duFichier('2026-06-01T18:00', '2026-06-01T18:30', footing)], [deLApp('2026-06-01T06:00:00Z', '2026-06-01T06:30:00Z', footing)])).toEqual([['nouvelle', true]]);
  });

  test('l’aperçu refait après un rattachement garde la réponse', () => {
    const base = [deLApp('2026-06-01T20:30:00Z', '2026-06-01T20:36:00Z', SERIES)], c = { sources: { catalogue: CATALOGUE }, base, fuseau: 'Europe/Paris' };
    const l = I.recalculer(I.apercu([duFichier('2026-06-01T17:55', '2026-06-01T19:00', SERIES)], c), c);
    expect([l[0].verdict, l[0].coche]).toEqual(['meme_seance', false]);
    expect(l[0].avec).toBe(base[0]);
  });

  test('l’app donne à l’import les séries de ses séances', () => {
    const app = require('fs').readFileSync(require('path').join(__dirname, '../../v2/js/app.js'), 'utf8');
    const i = app.indexOf('function baseDeLaPersonne()');
    expect(app.slice(i, app.indexOf('\n  }\n', i))).toMatch(/series: series \}/);
  });
});
