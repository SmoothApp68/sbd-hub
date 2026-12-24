/** @jest-environment node */
//
// 24/12/2026 — UNE SÉRIE À 0 REP NE COMPTE PAS AU VOLUME (specs/deltas/2026-12-24-zero-rep-hors-volume.md) : elle reste une ligne de travail (un essai, le coach la lit), pas du travail fait.
process.env.TZ = 'Europe/Paris';
['modele', 'palier', 'profil', 'periode'].forEach((f) => require('../../v2/js/' + f + '.js'));
const Modele = global.THModele;
require('../../v2/js/semaine.js');
const Semaine = global.THSemaine;
require('../../v2/js/jeu.js');
const Jeu = global.THJeu;

const TRACTION = { slug: 'tractions', nom: 'Tractions', nature: 'poids_du_corps', categorie: 'force', muscles_primaires: ['grand_dorsal'], muscles_secondaires: ['biceps'], stabilisateurs: [] };
const s = (reps, plus) => Object.assign({ exercise_slug: 'tractions', session_id: 'S', type_serie: 'travail', charge_kg: null, reps, validee_a: 'v' }, plus || {});
const serie = (l) => Semaine.volumeParMuscle(l, [TRACTION]).filter((m) => m.muscle === 'grand_dorsal').map((m) => m.series)[0] || 0;

describe('une série à 0 rep ne compte pas au volume', () => {
  test('⚠️ essai en ligne du 23/12 : trois tractions à 0 rep comptaient trois séries de dos', () => {
    expect(serie([s(0), s(0), s(0)])).toBe(0);
    expect(serie([s(5), s(0), s(3)])).toBe(2);
  });
  test('le détail d’un muscle, la répartition, le compte des séries et le jeu disent la même chose', () => {
    const l = [s(5), s(0), s(3)], somme = (a) => a.reduce((n, x) => n + (x.series || x.n || 0), 0);
    expect(Semaine.estSerieDeMusculation(s(0), TRACTION)).toBe(false);
    expect(Semaine.estSerieDeMusculation(s(1), TRACTION)).toBe(true);
    expect(JSON.stringify(Semaine.repartitionParGroupe(l, [TRACTION]))).toBe(JSON.stringify(Semaine.repartitionParGroupe([s(5), s(3)], [TRACTION])));
    expect(JSON.stringify(Semaine.apportsParMuscle('grand_dorsal', l, [TRACTION], []))).toBe(JSON.stringify(Semaine.apportsParMuscle('grand_dorsal', [s(5), s(3)], [TRACTION], [])));
    const points = (x) => Jeu.etatDuJeu({ aujourdhui: new Date(2026, 11, 24), seances: [{ id: 'S', debut: '2026-12-23T18:00:00+00:00' }], series: x, catalogue: { tractions: TRACTION }, journal: [] }).muscles;
    expect(points(l)).toEqual(points([s(5), s(3)]));
    expect(somme(Semaine.volumeParMuscle(l, [TRACTION]))).toBe(somme(Semaine.volumeParMuscle([s(5), s(3)], [TRACTION])));
  });
  test('elle reste une ligne de travail (le coach lit l’essai) ; des reps vides et du temps passé comptent comme avant', () => {
    expect(Modele.estTravail(s(0))).toBe(true);
    expect(Modele.compteAuVolume(s(null))).toBe(true);
    expect(Modele.compteAuVolume(s(0, { exercise_slug: 'tapis', duree_s: 600 }))).toBe(true);
    expect(Modele.compteAuVolume(s(5, { type_serie: 'echauffement' }))).toBe(false);
  });
});
