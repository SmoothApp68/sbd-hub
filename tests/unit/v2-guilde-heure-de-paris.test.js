/** @jest-environment node */
// DAT-3 (23/12/2026) — la base compte la semaine et le mois d'une guilde à l'heure de Paris. Un téléphone à La Réunion ou en Guadeloupe
// doit publier ses nombres sur ce calendrier-là, sinon la personne disparaît du défi commun quelques heures.
const { execFileSync } = require('child_process');
const path = require('path');

const SCRIPT = `
global.self = global;
const racine = ${JSON.stringify(path.join(__dirname, '../../v2/js'))};
['modele', 'semaine', 'moteur'].forEach((m) => require(racine + '/' + m + '.js'));
const Faits = require(racine + '/faits.js');
const Modele = global.THModele;
const index = Modele.indexerExercices([{ slug: 'squat', nom: 'Squat', mesure: 'charge_reps', muscles_primaires: ['quadriceps'] }]);
const debuts = JSON.parse(process.argv[1]);
const seances = debuts.map((d, i) => ({ id: 's' + i, debut: d, statut: 'terminee' }));
const series = {};
seances.forEach((s) => { series[s.id] = [{ id: s.id + 'x', session_id: s.id, exercise_slug: 'squat', rang: 1, type_serie: 'travail', charge_kg: 100, reps: 5 }]; });
const c = { seances: seances, seriesDe: (id) => series[id] || [], records: [], catalogue: () => index };
const s = Faits.creer().scoresDeGuilde(c, [], 3, new Date(process.argv[2]));
process.stdout.write(JSON.stringify([s.semaine, s.seances, s.series_semaine, s.mois]));
`;
const calculer = (tz, debuts, maintenant) => JSON.parse(execFileSync(process.execPath, ['-e', SCRIPT, JSON.stringify(debuts), maintenant],
  { env: Object.assign({}, process.env, { TZ: tz }), encoding: 'utf8' }));

describe('DAT-3 — mes nombres de guilde suivent le calendrier de Paris', () => {
  // Dimanche 27/12, 21 h 30 à Paris : lundi 0 h 30 à La Réunion.
  const dimancheSoir = '2026-12-27T20:30:00Z', semaine = ['2026-12-23T17:00:00Z', '2026-12-27T19:00:00Z'];
  test('La Réunion, lundi 0 h 30 : la guilde est encore dans la semaine du 21, mes deux séances comptent', () => {
    expect(calculer('Indian/Reunion', semaine, dimancheSoir)).toEqual(['2026-12-21', 2, 2, '2026-12-01']);
  });
  test('la Guadeloupe, le 31 à 19 h 30 : à Paris, janvier a commencé', () => {
    expect(calculer('America/Guadeloupe', ['2026-12-31T23:10:00Z'], '2026-12-31T23:30:00Z')).toEqual(['2026-12-28', 1, 1, '2027-01-01']);
  });
  test('le même instant donne les mêmes nombres partout', () => {
    const paris = calculer('Europe/Paris', semaine, dimancheSoir);
    ['Indian/Reunion', 'America/Guadeloupe', 'Pacific/Noumea'].forEach((tz) => expect(calculer(tz, semaine, dimancheSoir)).toEqual(paris));
  });
});
