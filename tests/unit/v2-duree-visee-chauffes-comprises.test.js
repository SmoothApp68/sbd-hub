/** @jest-environment node */
//
// 23/12/2026 (décision d'Aurélien : « 60 minutes maximum, c'est avec l'échauffement ») — quand une limite de temps est déclarée, le programme se
// CONSTRUIT avec les chauffes que le coach posera et avec le temps par série mesuré. Sans charge connue (compte neuf), le plan d'aperçu les
// compte quand même (`chauffesSansCharge`, un NOMBRE, jamais une charge).

process.env.TZ = 'Europe/Paris';
global.self = global;
['modele', 'palier', 'profil', 'periode', 'generateur', 'moteur'].forEach((f) => require('../../v2/js/' + f + '.js'));
const T = require('../../v2/js/plan.js');
const S = require('../../v2/js/seance.js');
const M = require('../../v2/js/moteur.js');
const fs = require('fs');
const path = require('path');

const CAT = { chest_press: { equipement: 'machine', muscles_primaires: ['pectoraux'], muscles_secondaires: ['triceps', 'epaules_avant'], mesure: 'charge_reps' } };
let n = 0;
const id = () => 'q' + (++n);

function planDe(extra) {
  let se = S.ajouterExercice(S.creer({ id: 'S', userId: 'u', idSerie: id }), 'chest_press', id, { series: 3, reps_visees: 10 });
  return T.planDeSeance(Object.assign({ seance: { id: 'S', debut: '2026-12-23T10:00:00+01:00', edition: false, exercices: se.exercices, gestes: [] },
    consignes: { chest_press: { consigne: { etat: 'silence', raison: 'premiere_fois', fondement: {} }, pas: 5 } }, catalogue: CAT, paris: [], suites: {},
    debutant: false, habituelles: {}, chauffesDuCoach: { chest_press: true } }, extra)).exercices[0];
}

describe('la durée visée compte les chauffes', () => {
  test('DISCRIMINANT — sans charge connue, le plan annonce les chauffes attendues seulement avec une limite de temps', () => {
    expect(planDe({ chauffesSansCharge: true }).chauffesAttendues).toBeGreaterThan(0);
    expect(planDe({}).chauffesAttendues).toBeUndefined();
  });

  test('le compte est celui de la règle unique, jamais une charge', () => {
    const e = { equipement: 'machine', isolation: false, premier: true, deja_sollicite: false, dejaTravaille: false, premierExercice: true, reps: 10, duCoach: true };
    const n10 = M.chauffesSansCharge(e);
    expect(n10).toBe(M.propositionDeChauffes(Object.assign({}, e, { reference: 100, e1rm: null, peuDeTemps: true })).lignes.length);
    expect(typeof n10).toBe('number');
  });

  test('la construction reçoit le temps par série seulement avec une limite, et une seule lecture de la durée avec chauffes', () => {
    const app = fs.readFileSync(path.join(__dirname, '../../v2/js/app.js'), 'utf8');
    expect(app).toMatch(/function parSerieDeConstruction\(\) \{\s*return cibleDuProgrammeConstruit\(\) !== null \? parSerieDeLaPersonne\(\) : null;/);
    expect(app).toMatch(/function structureDuProgramme\(rt\)[\s\S]{0,1200}structureDuBrouillon\(st, catalogueIndexe\(\)\)/);
  });
});
