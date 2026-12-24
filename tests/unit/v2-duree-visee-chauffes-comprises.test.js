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

describe('ce que l\'aperçu dit quand la limite ne tient pas', () => {
  require('../../v2/js/semaine.js');
  require('../../v2/js/construction-par-cibles.js');
  require('../../v2/js/construction.js');
  const C = global.THConstruction;
  const s = (sec) => [{ nom: 'Haut A', sec }];

  test('DISCRIMINANT — la plus longue séance au-dessus de la limite : la vraie durée, ce qui n\'est pas coupé, et rien d\'autre sans remède vérifié', () => {
    const t = C.phraseDuDepassement(s(52 * 60), 45, () => null);
    expect(t).toBe('Tu as dit 45 min au maximum, mais Haut A prend environ 52 min, échauffements compris. Je n\u2019ai pas coupé plus : je garde les grands mouvements et un exercice par muscle.');
  });
  test('la séance tient, ou aucune limite : rien, et aucun remède n\'est cherché', () => {
    const remede = jest.fn(() => null);
    expect(C.phraseDuDepassement(s(45 * 60), 45, remede)).toBeNull();
    expect(C.phraseDuDepassement(s(90 * 60), null, remede)).toBeNull();
    expect(remede).not.toHaveBeenCalled();
  });
  test('chaque remède dit où il se règle : la durée dans le Profil, le reste dans « Refaire mon programme »', () => {
    const dit = (r) => C.phraseDuDepassement(s(52 * 60), 45, () => r);
    expect(dit({ cle: 'minutes', valeur: 60 })).toContain('Avec 60 min par séance, tout tient : règle-le dans Profil › Mon coach, puis refais ton programme.');
    expect(dit({ cle: 'seance', valeur: 4 })).toContain('Avec 4 séances par semaine, tout tient en 45 min : ça se choisit dans « Refaire mon programme ».');
    expect(dit({ cle: 'supersets', valeur: null })).toContain('Avec des exercices enchaînés (supersets), tout tient en 45 min : ça se choisit dans « Refaire mon programme ».');
  });
  test('la coupe qui fait passer un muscle sous 4 séries se dit (Force, Forme)', () => {
    expect(C.phraseDesEcarts({ coupe: ['biceps'], cible: 45 }, 3)).toBe('Pour tenir 45 min, les biceps ont moins de 4 séries par semaine.');
  });
});
