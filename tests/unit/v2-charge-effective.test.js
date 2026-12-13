/** @jest-environment node */
//
// 12/12/2026 — LA CHARGE EFFECTIVE (règle d'Aurélien : une seule formule du tonnage au poids du corps).
//   coef_pdc de la fiche × poids du jour + lest − aide ; tractions et dips 1,00, pompes 0,64 (convention) ; sans poids connu, la série
//   n'est pas comptée ET le récap le dit ; un exercice sans coef garde la charge saisie ; une aide n'est jamais un poids soulevé.

process.env.TZ = 'Europe/Paris';

require('../../v2/js/modele.js');
require('../../v2/js/poids.js');
require('../../v2/js/semaine.js');
const M = require('../../v2/js/modele.js');
const B = require('../../v2/js/bilan.js');

const TRACTION = { slug: 'tractions', mesure: 'reps', charge: 'ajoutee', equipement: 'barre', coef_pdc: 1 };
const POMPES = { slug: 'pompes', mesure: 'reps', charge: 'aucune', equipement: 'aucun', coef_pdc: 0.64 };
const ASSISTEE = { slug: 'tractions_assistees', mesure: 'reps', charge: 'assistance', equipement: 'machine', coef_pdc: 1 };
const SQUAT = { slug: 'squat', mesure: 'reps', charge: 'absolue', equipement: 'barre', coef_pdc: null };
const serie = (slug, kg, reps) => ({ exercise_slug: slug, type_serie: 'travail', charge_kg: kg, reps });
const fiches = { tractions: TRACTION, pompes: POMPES, tractions_assistees: ASSISTEE, squat: SQUAT };
const ctx = (poids) => ({ fiche: (s) => fiches[s] || null, poids });

describe('chargeEffective — la formule', () => {
  test('tractions : 100 % du poids du corps, plus le lest', () => {
    expect(M.chargeEffective({ charge_kg: 0 }, TRACTION, 80).kg).toBe(80);
    expect(M.chargeEffective({ charge_kg: 10 }, TRACTION, 80).kg).toBe(90);
  });
  test('pompes : 64 % du poids du corps', () => {
    expect(M.chargeEffective({ charge_kg: null }, POMPES, 100).kg).toBeCloseTo(64, 5);
  });
  test('assistée : poids du corps − assistance ; une aide qui dépasse le corps ne compte pas', () => {
    expect(M.chargeEffective({ charge_kg: 30 }, ASSISTEE, 80).kg).toBe(50);
    expect(M.chargeEffective({ charge_kg: 90 }, ASSISTEE, 80).kg).toBeNull();
  });
  test('sans poids du corps : non comptée, et la raison le dit', () => {
    expect(M.chargeEffective({ charge_kg: 0 }, TRACTION, null)).toEqual({ kg: null, raison: 'poids' });
    expect(M.chargeEffective({ charge_kg: 0 }, TRACTION, 0).raison).toBe('poids');
  });
  test('un exercice sans coef garde la charge saisie ; sans charge, pas de tonnage', () => {
    expect(M.chargeEffective({ charge_kg: 100 }, SQUAT, null).kg).toBe(100);
    expect(M.chargeEffective({ charge_kg: 0 }, SQUAT, 80).kg).toBeNull();
    expect(M.chargeEffective({ charge_kg: 100 }, null, null).kg).toBe(100);
  });
  test('une aide sans coef n’est jamais un poids soulevé', () => {
    expect(M.chargeEffective({ charge_kg: 30 }, Object.assign({}, ASSISTEE, { coef_pdc: null }), 80).kg).toBeNull();
  });
});

describe('Bilan.volumeDetail — le tonnage et ce qu’il ne compte pas', () => {
  const series = [serie('squat', 100, 5), serie('tractions', 0, 10), serie('pompes', null, 20)];
  test('avec le poids : tout compte', () => {
    const v = B.volumeDetail(series, ctx(80));
    expect(v.kg).toBeCloseTo(500 + 800 + 20 * 0.64 * 80, 5);
    expect(v.nonComptees).toBe(0);
  });
  test('sans poids : le squat compte, les deux autres sont DITES non comptées', () => {
    const v = B.volumeDetail(series, ctx(null));
    expect(v).toEqual({ kg: 500, nonComptees: 2 });
    expect(M.phraseNonComptees(2)).toMatch(/2 séries au poids du corps ne sont pas comptées/);
    expect(M.phraseNonComptees(1)).toMatch(/1 série au poids du corps n.est pas comptée/);
  });
  test('sans contexte : la charge saisie, comme avant', () => {
    expect(B.volumeKg([serie('squat', 100, 5), serie('tractions', 10, 5)])).toBe(550);
  });
});

describe('Faits.recapDeLaSeance — le récap lit la charge effective', () => {
  require('../../v2/js/profil.js');
  require('../../v2/js/palier.js');
  require('../../v2/js/moteur.js');
  const Seance = require('../../v2/js/seance.js');
  require('../../v2/js/periode.js');
  const Faits = require('../../v2/js/faits.js');
  const CAT = [
    { slug: 'tractions', nom: 'Tractions', mesure: 'reps', charge: 'aucune', coef_pdc: 1, muscles_primaires: ['grand_dorsal'], muscles_secondaires: [] },
    { slug: 'shrug', nom: 'Shrug', mesure: 'charge_reps', charge: 'externe', muscles_primaires: ['trapezes'], muscles_secondaires: [] }
  ];
  const DEBUT = '2026-12-10T12:00:00Z';
  const ligne = (id, charge, reps) => ({ id, type_serie: 'travail', charge_kg: charge, reps, duree_s: null, distance_m: null, rpe: null,
    ressenti: null, note: null, validee_a: DEBUT, repos_s: null, source: 'app' });
  const SEANCE = { id: 's-pdc', user_id: 'u', debut: DEBUT, fin: '2026-12-10T13:00:00Z', titre: 'Dos', statut: 'terminee', exercices: [
    { exercise_slug: 'tractions', series: [ligne('p1', null, 10), ligne('p2', null, 10)] },
    { exercise_slug: 'shrug', series: [ligne('h1', 100, 10)] } ] };
  const series = Seance.lignes(SEANCE).map((l) => Object.assign({}, l));
  const corpus = (pesees) => ({ seances: [SEANCE], series, exercices: CAT, pesees,
    seriesDe: (id) => series.filter((x) => x.session_id === id),
    catalogue: () => { const i = {}; CAT.forEach((e) => { i[e.slug] = e; }); return i; }, journal: [] });
  const faits = Faits.creer();

  test('avec une pesée de 5 jours : 1 000 kg (shrug) + 2 × 10 × 80 kg (tractions) ; rien de non compté', () => {
    const r = faits.recapDeLaSeance(corpus([{ date: '2026-12-05', poids_kg: 80 }]), SEANCE);
    expect(r.volume_kg).toBe(2600);
    expect(r.non_comptees).toBe(0);
  });
  test('sans pesée (ou une pesée de plus de 14 jours) : les tractions ne comptent pas, et le récap le dit', () => {
    [[], [{ date: '2026-06-01', poids_kg: 80 }]].forEach((pesees) => {
      const r = faits.recapDeLaSeance(corpus(pesees), SEANCE);
      expect(r.volume_kg).toBe(1000);
      expect(r.non_comptees).toBe(2);
    });
  });
});
