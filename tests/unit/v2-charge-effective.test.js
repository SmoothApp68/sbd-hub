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
  // 23/12/2026 — ces cas donnaient une aide POSITIVE, que l'app n'écrit jamais : `rangerAide` range −30, et −30 comptait tout le corps.
  test('⚠️ DISCRIMINANT — assistée : poids du corps − l’aide RANGÉE EN NÉGATIF (30 kg d’aide à 80 kg : 50, jamais 80)', () => {
    expect(M.chargeEffective({ charge_kg: M.rangerAide(30) }, ASSISTEE, 80)).toEqual({ kg: 50, raison: null });
    expect(M.chargeEffective({ charge_kg: -22.5 }, ASSISTEE, 80).kg).toBe(57.5);
    expect(M.chargeEffective({ charge_kg: 0 }, ASSISTEE, 80).kg).toBe(80);   // plus d'aide du tout
  });
  test('⚠️ DISCRIMINANT — une aide VIDE n’est pas une aide de 0 kg : la série n’est pas comptée (avant : tout le poids du corps)', () => {
    [null, undefined, ''].forEach((kg) => expect(M.chargeEffective({ charge_kg: kg }, ASSISTEE, 80)).toEqual({ kg: null, raison: 'aide' }));
    expect(M.chargeEffective({ charge_kg: null }, TRACTION, 80).kg).toBe(80);   // un lest vide, lui, c'est zéro lest : la traction compte
    expect(B.volumeDetail([serie('tractions_assistees', null, 8), serie('tractions_assistees', -30, 8)], ctx(80))).toEqual({ kg: 400, halteres: 0, nonComptees: 0, corps: 1 });
  });
  test('assistée : une ancienne aide positive se lit pareil ; une aide qui dépasse le corps ne compte pas', () => {
    expect(M.chargeEffective({ charge_kg: 30 }, ASSISTEE, 80).kg).toBe(50);
    expect(M.chargeEffective({ charge_kg: 90 }, ASSISTEE, 80).kg).toBeNull();
    expect(M.chargeEffective({ charge_kg: -90 }, ASSISTEE, 80)).toEqual({ kg: null, raison: 'poids' });
  });
  test('⚠️ DISCRIMINANT — un élastique qui aide n’a pas de kilos fiables : pas comptée (avant : tout le poids du corps)', () => {
    // La fiche du catalogue (V2-102) : `tractions_elastique` se note en charge × reps, aide, à l'élastique.
    const fiche = { slug: 'tractions_elastique', mesure: 'charge_reps', charge: 'assistance', equipement: 'elastique', type_elastique: 'grand', coef_pdc: 1 };
    [null, -23, 0].forEach((kg) => expect(M.chargeEffective({ charge_kg: kg }, fiche, 80)).toEqual({ kg: null, raison: 'elastique' }));
    expect(M.chargeEffective({ charge_kg: null }, Object.assign({}, POMPES, { charge: 'elastique', equipement: 'elastique' }), 80).raison).toBe('elastique');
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
    [30, -30].forEach((kg) => expect(M.chargeEffective({ charge_kg: kg }, Object.assign({}, ASSISTEE, { coef_pdc: null }), 80).kg).toBeNull());
  });
});

describe('la base compte comme l’app (v2_184, la copie de `chargeEffective` en SQL)', () => {
  const SQL = require('fs').readFileSync(require('path').join(__dirname, '../../v2-atelier/migrations-proposees/v2_184_poids_du_corps.sql'), 'utf8');
  test('l’aide se retranche en valeur absolue, l’élastique qui aide sort du tonnage, le search_path est fixé', () => {
    expect(SQL).toContain("CASE WHEN p_nature = 'assistance' THEN abs(coalesce(p_charge, 0)) ELSE 0 END");
    expect(SQL).toContain("CASE WHEN e.equipement = 'elastique' AND e.coef_pdc > 0 THEN 'elastique' ELSE e.charge END");
    expect(SQL).toMatch(/charge_effective\([^)]*\) RETURNS numeric\nLANGUAGE sql IMMUTABLE SET search_path TO ''/);
  });
  test('ses contrôles d’arrivée disent les mêmes nombres que `chargeEffective`', () => {
    // `charge_effective(charge, coef, nature, poids) IS DISTINCT FROM attendu` : chaque ligne du contrôle, rejouée par l'app.
    const lus = [...SQL.split('Contrôle d’arrivée').join('Contrôle d\'arrivée').split("Contrôle d'arrivée")[1]
      .matchAll(/charge_effective\(([^)]*)\) (?:IS DISTINCT FROM ([\d.]+)|IS NOT NULL)/g)];
    expect(lus.length).toBeGreaterThanOrEqual(11);
    lus.forEach((l) => {
      const [charge, coef, nature, poids] = l[1].split(',').map((x) => x.trim()).map((x) => (x === 'NULL' ? null : x.charAt(0) === "'" ? x.slice(1, -1) : Number(x)));
      expect([l[1], M.chargeEffective({ charge_kg: charge }, { coef_pdc: coef, charge: nature }, poids).kg]).toEqual([l[1], l[2] === undefined ? null : Number(l[2])]);
    });
  });
});

describe('Bilan.volumeDetail — le tonnage et ce qu’il ne compte pas', () => {
  const series = [serie('squat', 100, 5), serie('tractions', 0, 10), serie('pompes', null, 20)];
  test('avec le poids : tout compte', () => {
    const v = B.volumeDetail(series, ctx(80));
    expect(v.kg).toBeCloseTo(500 + 800 + 20 * 0.64 * 80, 5);
    expect(v.nonComptees).toBe(0);
    expect(v.corps).toBe(2);
  });
  test('la part soulevée aux haltères : elle seule, et comprise dans le total', () => {
    const v = B.volumeDetail([serie('a', 100, 5), serie('b', 20, 10)], { fiche: (x) => ({ equipement: x === 'b' ? 'haltere' : 'barre' }), poids: null });
    expect([v.kg, v.halteres]).toEqual([700, 200]);
  });
  test('sans poids : le squat compte, les deux autres sont DITES non comptées', () => {
    const v = B.volumeDetail(series, ctx(null));
    expect(v).toEqual({ kg: 500, halteres: 0, nonComptees: 2, corps: 0 });
    expect(M.phraseNonComptees(2)).toMatch(/2 séries au poids du corps ne sont pas comptées/);
    expect(M.phraseNonComptees(1)).toMatch(/1 série au poids du corps n.est pas comptée/);
  });
  test('⚠️ DISCRIMINANT — une aide plus grande que le poids connu : c’est la pesée qui n’est plus la bonne, la série est DITE non comptée', () => {
    const v = B.volumeDetail([serie('tractions_assistees', -59, 8), serie('tractions_assistees', -40, 8)], ctx(58));
    expect(v).toEqual({ kg: 144, halteres: 0, nonComptees: 1, corps: 1 });
  });
  test('une séance de tractions assistées : 3 × 8 à −30 kg, 80 kg de poids du corps, font 1 200 kg (1 920 avant)', () => {
    const aide = [1, 2, 3].map(() => serie('tractions_assistees', -30, 8));
    expect(B.volumeDetail(aide, ctx(80))).toEqual({ kg: 1200, halteres: 0, nonComptees: 0, corps: 3 });
  });
  test('sans contexte : la charge saisie, comme avant', () => {
    expect(B.volumeDetail([serie('squat', 100, 5), serie('tractions', 10, 5)]).kg).toBe(550);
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
    expect(r.pesee_loin).toBeNull();
  });
  test('sans aucune pesée : les tractions ne comptent pas, et le récap le dit', () => {
    const r = faits.recapDeLaSeance(corpus([]), SEANCE);
    expect(r.volume_kg).toBe(1000);
    expect(r.non_comptees).toBe(2);
    expect(r.pesee_loin).toBeNull();
  });
  test('⚠️ DISCRIMINANT — une pesée de six mois compte, et l’écran dit laquelle (avant le 23/12/2026 : 0 dès le 14e jour)', () => {
    const r = faits.recapDeLaSeance(corpus([{ date: '2026-06-01', poids_kg: 80 }]), SEANCE);
    expect([r.volume_kg, r.non_comptees]).toEqual([2600, 0]);
    expect(M.phraseDeLaPesee(r.pesee_loin)).toMatch(/^Tes séries au poids du corps comptent avec ta pesée du 1er.juin(.2026)?\.$/);
    expect(M.phraseDeLaPesee(new Date(new Date().getFullYear(), 11, 17))).toMatch(/ta pesée du 17.déc\.$/);   // « déc. » finit déjà la phrase
  });
  test('⚠️ l’exemple d’Aurélien : pesé le lendemain et un an avant, la séance lit celle du lendemain', () => {
    const r = faits.recapDeLaSeance(corpus([{ date: '2025-12-10', poids_kg: 95 }, { date: '2026-12-11', poids_kg: 80 }]), SEANCE);
    expect(r.volume_kg).toBe(2600);
    expect(r.pesee_loin).toBeNull();
  });
  test('sans série au poids du corps, une vieille pesée ne se dit pas', () => {
    const c = corpus([{ date: '2026-06-01', poids_kg: 80 }]);
    const shrug = Object.assign({}, SEANCE, { exercices: [SEANCE.exercices[1]] });
    expect(faits.recapDeLaSeance(c, shrug).pesee_loin).toBeNull();
  });
});
