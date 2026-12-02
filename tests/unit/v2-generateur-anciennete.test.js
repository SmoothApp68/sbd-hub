/** @jest-environment node */
//
// Q47 (02/12/2026, MOTEUR §9.37 bis) — L'ANCIENNETÉ DES CANDIDATS : le générateur classe ses candidats d'historique, il n'en
// exclut AUCUN. Ce qui a été fait ces 4 dernières semaines passe avant le reste ; la règle 60-1 (« un exercice déjà fait n'est
// JAMAIS rétrogradé ») tient : quelqu'un qui revient après six semaines garde tous ses exercices.
const fs = require('fs');
const path = require('path');
const F = JSON.parse(fs.readFileSync(path.join(__dirname, 'fixtures/cas-193-2-programmes-force.json'), 'utf8'));
const CAS = JSON.parse(fs.readFileSync(path.join(__dirname, 'fixtures/cas-60-6-generateur.json'), 'utf8'));
process.env.TZ = 'Europe/Paris';
global.self = global;
require('../../v2/js/modele.js');
require('../../v2/js/palier.js');
require('../../v2/js/semaine.js');
require('../../v2/js/profil.js');
require('../../v2/js/moteur.js');
require('../../v2/js/routines.js');
const G = require('../../v2/js/generateur.js');
require('../../v2/js/periode.js');
require('../../v2/js/bilan.js');
require('../../v2/js/parcours.js');
const Modele = require('../../v2/js/modele.js');
const Faits = require('../../v2/js/faits.js');

const cat = (() => {
  const c = {};
  Object.keys(CAS.catalogue).forEach((slug) => {
    const [equipement, primaires, secondaires] = CAS.catalogue[slug];
    c[slug] = { equipement, muscles_primaires: primaires.slice(), muscles_secondaires: secondaires.slice() };
  });
  Object.keys(F.catalogue_ajouts).forEach((slug) => {
    const [equipement, primaires, secondaires, mouvement] = F.catalogue_ajouts[slug];
    c[slug] = { equipement, muscles_primaires: primaires.slice(), muscles_secondaires: secondaires.slice(), mouvement };
  });
  return c;
})();
const BASE = { objectif: 'muscle', jours: 3, materiel: 'salle_complete', anciennete: '3_a_5_ans', phase: 'maintien', priorites: [], menager: [], ecartes: [], faits: {} };
const entree = (o) => Object.assign({}, BASE, o);
const slugs = (rts) => [].concat(...rts.map((rt) => rt.exercices.map((l) => l.exercise_slug)));
const dePlace = (rts, motif) => [].concat(...rts.map((rt) => rt.exercices.filter((l) => l.motif === motif).map((l) => l.exercise_slug)));

describe('Q47 — l’ancienneté classe, elle n’exclut pas', () => {
  // Le squat : le hack squat est le plus fait (9) mais plus depuis 6 semaines ; le split squat bulgare (2) est d'hier.
  const faits = { hack_squat_machine: 9, split_squat_bulgare: 2 };
  test('le plus faite d’abord SANS l’ancienneté (l’état d’avant) ; le récent d’abord AVEC elle', () => {
    const sans = dePlace(G.generer(cat, entree({ faits })), 'squat');
    const avec = dePlace(G.generer(cat, entree({ faits, recents: { split_squat_bulgare: true } })), 'squat');
    expect(sans).toEqual(['hack_squat_machine']);
    expect(avec).toEqual(['split_squat_bulgare']);
  });
  test('⚠️ 60-1 : un exercice déjà fait mais pas récent n’est JAMAIS retiré (retour après six semaines)', () => {
    // maison minimale : la barre est refusée par le matériel, SAUF si elle a été faite ; elle n'a pas été faite ces 4 dernières semaines.
    const e = entree({ materiel: 'maison_minimal', faits: { squat_barre: 6, developpe_couche_barre: 6 }, recents: {} });
    const rts = G.generer(cat, e);
    expect(slugs(rts)).toContain('squat_barre');
    expect(slugs(rts)).toContain('developpe_couche_barre');
    // et rien ne change quand `recents` est vide : le programme est celui d'avant, exercice pour exercice.
    expect(JSON.stringify(rts)).toBe(JSON.stringify(G.generer(cat, Object.assign({}, e, { recents: undefined }))));
  });
  test('⚠️ 60-1 : tout exercice du `faits` reste éligible, récent ou non — la place saute jamais à cause de l’ancienneté', () => {
    const f = { squat_barre: 5, hack_squat_machine: 5, presse_a_cuisses: 5 };
    const a = G.generer(cat, entree({ faits: f, recents: { presse_a_cuisses: true } }));
    const b = G.generer(cat, entree({ faits: f }));
    expect(a.map((rt) => rt.exercices.length)).toEqual(b.map((rt) => rt.exercices.length));
  });
  test('témoin : sans `recents`, ou avec tout récent, le programme est identique', () => {
    const f = { presse_a_cuisses: 9, hack_squat_machine: 2, squat_barre: 4 };
    const base = JSON.stringify(G.generer(cat, entree({ faits: f })));
    expect(JSON.stringify(G.generer(cat, entree({ faits: f, recents: f })))).toBe(base);
  });
});

describe('Q47 — `faits.recentsDesExercices` : les 4 dernières semaines de SA dernière séance', () => {
  const CATALOGUE = [
    { slug: 'squat_barre', nom: 'Squat', mesure: 'charge_reps', equipement: 'barre', muscles_primaires: ['quadriceps'] },
    { slug: 'presse_a_cuisses', nom: 'Presse', mesure: 'charge_reps', equipement: 'machine', muscles_primaires: ['quadriceps'] },
    { slug: 'curl', nom: 'Curl', mesure: 'charge_reps', equipement: 'haltere', muscles_primaires: ['biceps'] }
  ];
  const jour = (a, m, j) => new Date(a, m, j, 18, 0, 0);
  function corpus(specs) {
    const seances = [], series = [], par = {};
    specs.forEach((sp, i) => {
      const id = 's' + i;
      seances.push({ id, debut: sp.debut.toISOString(), fin: null });
      par[id] = sp.series.map((x, k) => Object.assign({ id: id + '-' + k, session_id: id, type_serie: 'travail', rang: k, charge_kg: 60, reps: 5 }, x));
      par[id].forEach((x) => series.push(x));
    });
    const index = Modele.indexerExercices(CATALOGUE);
    return { seances, series, exercices: CATALOGUE, seriesDe: (id) => par[id] || [], catalogue: () => index, journal: [] };
  }
  test('sans séance : rien', () => { expect(Faits.creer().recentsDesExercices(corpus([]))).toEqual({}); });
  test('28 jours qui finissent à la dernière séance : le récent y est, le plus ancien n’y est pas (mais reste dans l’historique)', () => {
    const c = corpus([
      { debut: jour(2026, 9, 1), series: [{ exercise_slug: 'squat_barre' }] },                 // 8 semaines avant : hors des 4
      { debut: jour(2026, 10, 20), series: [{ exercise_slug: 'presse_a_cuisses' }] },
      { debut: jour(2026, 10, 25), series: [{ exercise_slug: 'curl', type_serie: 'echauffement' }, { exercise_slug: 'presse_a_cuisses' }] }
    ]);
    const f = Faits.creer();
    expect(f.recentsDesExercices(c)).toEqual({ presse_a_cuisses: true });                      // la chauffe ne compte pas
    expect(Object.keys(f.historiqueDesExercices(c)).sort()).toEqual(['presse_a_cuisses', 'squat_barre']);   // 60-1 : l'historique garde tout
  });
  test('la fenêtre finit à SA dernière séance, pas à aujourd’hui (une absence ne vide pas la liste)', () => {
    const c = corpus([{ debut: jour(2025, 0, 10), series: [{ exercise_slug: 'curl' }] }]);
    expect(Faits.creer().recentsDesExercices(c)).toEqual({ curl: true });
  });
});
