/** @jest-environment node */
//
// 13/12/2026 — C6 (MOTEUR §9.7 bis delta, I68 amendé) : UN TEST N'EST PROPOSÉ QUE S'IL EST TENABLE.
// Le cas : une débutante fait 14 kg × 12 au shrug (machine, plus petit cran connu : 19 kg). 14 → 19 kg = +36 %, 14 reps d'écart : même au
// plancher (8), il faudrait 22 reps à 14 kg, au-delà du haut + 6 (18). Avant : le test à 19 × 8 était proposé et, raté, comptait comme un essai raté.
// Maintenant : aucun test ; les reps montent d'une par séance jusqu'à 18, la consigne tient, la carte des leviers vient au plafond.
// Ce qui ne change pas : un cran gros mais tenable (9 → 11,5 kg, +28 %) se teste comme avant.

process.env.TZ = 'Europe/Paris';
global.self = global;

require('../../v2/js/modele.js');
require('../../v2/js/profil.js');
require('../../v2/js/palier.js');
require('../../v2/js/periode.js');
const M = require('../../v2/js/moteur.js');
const T = require('../../v2/js/plan.js');
const S = require('../../v2/js/seance.js');

const esp = (t) => String(t || '').replace(/[  ]/g, ' ');
const serie = (kg, reps, role) => ({ charge_kg: kg, reps: reps, rpe: null, ressenti: null, role: role });
const seance = (debut, palier, ...series) => ({ debut: debut, palier: palier, series: series });
const au = (kg, reps, n) => Array.from({ length: n }, () => serie(kg, reps, 'palier'));
const jour = (i) => new Date(Date.UTC(2026, 9, 1 + i * 3, 18)).toISOString();
const avant = (s) => new Date(Date.parse(s[s.length - 1].debut) + 2 * 864e5).toISOString();
const OPT = (charges, isolation) => ({ reglage: 'franc', equipement: 'machine', correction: null, salle: { materiel: 'machine', charges: charges }, mesure: 'charge_reps', isolation: isolation });
const pour = (s, charges, isolation) => M.consignePour(s, avant(s), OPT(charges, isolation));
const trois = (kg) => [0, 1, 2].map((i) => seance(jour(i), kg, ...au(kg, 12, 3)));

const ZONE = { bas: 9, haut: 12, cle: 'hypertrophie' };

describe('C6 — grosCranTenable : la règle, sur une zone 9-12', () => {
  const g = (de, vers, iso) => M.grosCran(de, vers, ZONE, iso);
  test('14 → 19 kg à la machine (+36 %) : intenable (8 + 13 = 21 > 18)', () => {
    expect(M.grosCranTenable(g(14, 19, true), ZONE)).toBe(false);
  });
  test('DISCRIMINANT — 9 → 11,5 kg (+28 %, le cas de la décision 175) : tenable (8 + 10 = 18)', () => {
    expect(M.grosCranTenable(g(9, 11.5, true), ZONE)).toBe(true);
  });
  test('14 → 16 kg aux haltères (+14 %) : tenable', () => {
    expect(M.grosCranTenable(g(14, 16, true), ZONE)).toBe(true);
  });
  test('hors isolation le plancher est plus bas (7) : 15 → 20 kg à la barre (+33 %) reste intenable (7 + 12 = 19 > 18)', () => {
    expect(M.grosCranTenable(g(15, 20, false), ZONE)).toBe(false);
  });
  test('un cran qui n’est pas gros ne passe pas par la règle (grosCran rend null) ; sans cran, tenable', () => {
    expect(g(100, 102.5, false)).toBeNull();
    expect(M.grosCranTenable(null, ZONE)).toBe(true);
  });
});

describe('C6 — la consigne', () => {
  const CHARGES = [9, 14, 19, 24];
  test('14 × 12, cran connu à 19 kg : aucun test ; 14 kg × 13, aucune ligne haute', () => {
    const r = pour(trois(14), CHARGES, true);
    expect(r.etat).toBe('progression');
    expect(r.ligne).toMatchObject({ charge: 14, vise: 13 });
    expect(r.haut).toBeNull();
    expect(r.fondement.cranGros).toMatchObject({ intenable: true, essais: 0, ratees: 0, carte: false, de: 14, vers: 19, pct: 36, plafond: 18 });
  });
  test('les reps montent d’une par séance jusqu’à 18, puis la consigne tient et la carte des leviers vient', () => {
    const h = trois(14);
    const vues = [];
    for (let i = 0; i < 10; i++) {
      const r = pour(h, CHARGES, true);
      vues.push(r);
      h.push(seance(jour(h.length), 14, ...au(14, r.ligne.vise, 3)));
    }
    expect(vues.slice(0, 6).map((r) => r.ligne.vise)).toEqual([13, 14, 15, 16, 17, 18]);
    vues.forEach((r) => { expect(r.etat).toBe('progression'); expect(r.haut).toBeNull(); });
    expect(vues[0].fondement.cranGros.carte).toBe(false);
    expect(vues[9].ligne.vise).toBe(18);
    expect(vues[9].fondement.cranGros.carte).toBe(true);
  });
  test('DISCRIMINANT — un cran gros mais tenable (9 → 11,5 kg) se teste comme avant, au plancher', () => {
    const r = pour(trois(9), [7, 9, 11.5, 14], true);
    expect(r).toMatchObject({ etat: 'test_propose', haut: { charge: 11.5, vise: 8, k: 1 } });
    expect(r.fondement.cranGros.intenable).toBeUndefined();
  });
  test('la phrase dit l’écart et ce que le coach fait à la place ; aucun jugement', () => {
    const r = pour(trois(14), CHARGES, true);
    const pq = esp(JSON.stringify(M.pourquoiConsigne(r, 'normal')));
    expect(pq).toMatch(/De 14 à 19 kg, c'est \+36 % : environ 14 reps d'écart\. Je ne propose pas de test à ce cran : les reps montent d'abord\./);
  });
  test('la personne reste maîtresse : si elle monte d’elle-même à 19 kg, le coach repart de 19 (aucun blocage)', () => {
    const h = trois(14).concat([seance(jour(3), 19, ...au(19, 8, 3))]);
    const r = pour(h, CHARGES, true);
    expect(r.ligne.charge).toBe(19);
  });
});

describe('C6 — le plan : I68 relit la règle', () => {
  const SLUG = 'shrug_machine';
  const brute = (() => { let n = 0; return (kg, reps) => ({ id: 'i' + (++n), rang: n, charge_kg: kg, reps: reps, rpe: null, ressenti: null, type_serie: 'travail', exercise_slug: SLUG }); })();
  const groupes = (lignes) => lignes.map((l, i) => ({ seance: { id: 'G' + i, debut: '2026-10-' + String(1 + i * 3).padStart(2, '0') + 'T18:00:00+00:00' }, series: l.map(([kg, r]) => brute(kg, r)) }));
  const FIN = '2026-10-13T10:00:00+00:00';
  const OPTG = { mesure: 'charge_reps', equipement: 'machine', intention: 'progresser', reglage: 'franc', edition: false, salle: { materiel: 'machine', charges: [9, 14, 19, 24] }, isolation: true };
  function planDe(lignes) {
    const c = M.consigneDExercice(groupes(lignes), undefined, FIN, OPTG);
    c.compteur = { compteur: 3, meilleur: { palier: 14, niveau: 13 }, blocages: [] };
    let k = 0;
    const id = () => 's' + (++k);
    const se = S.ajouterExercice(S.creer({ id: 'S1', userId: 'u', idSerie: id }), SLUG, id, { series: 3 });
    const e = {
      seance: { id: 'S1', debut: FIN, edition: false, exercices: se.exercices, gestes: se.gestes },
      consignes: { [SLUG]: c },
      catalogue: { [SLUG]: { equipement: 'machine', nom: 'Shrug machine', muscles_primaires: ['trapeze'], muscles_secondaires: [], muscles_stabilisateurs: [], mesure: 'charge_reps' } },
      reglage: 'franc', plus65: false, paris: [], suites: {}, phase: 'maintien', debutant: false,
      volume: { trapeze: { place: true, moyenne: 8, seuil: 10, fenetres: 12 } },
      escalier: { cartes: [], compteurs: [], noms: {}, seriesRoutine: { [SLUG]: 3 }, marches: [], remplacants: {} }
    };
    return { c, e, p: T.planDeSeance(e) };
  }
  const TROIS = [[[14, 12], [14, 12], [14, 12]], [[14, 12], [14, 12], [14, 12]], [[14, 12], [14, 12], [14, 12]]];
  test('le plan d’un cran intenable passe I68 (aucun test, aucune ligne haute)', () => {
    const { p, c } = planDe(TROIS);
    expect(c.consigne.fondement.cranGros).toMatchObject({ intenable: true });
    expect(T.verifierPlan ? T.verifierPlan(p) : []).toEqual([]);
  });
  test('DISCRIMINANT — un test forgé pour ce cran fait échouer I68', () => {
    const { p, c, e } = planDe(TROIS);
    const mal = JSON.parse(JSON.stringify(p));
    mal.exercices[0].consigne.etat = 'test_propose';
    mal.exercices[0].consigne.haut = { charge: 19, vise: 8, k: 1 };
    mal.exercices[0].consigne.fondement.cranGros.intenable = undefined;
    const erreurs = [];
    T.verifierGrosCran(mal, erreurs, undefined);
    expect(erreurs.join(' ')).toMatch(/I68.*test proposé pour un cran intenable/);
    expect(c.consigne.fondement.cranGros.intenable).toBe(true);
    expect(e).toBeDefined();
  });
  test('DISCRIMINANT — un état « intenable » pour un cran tenable fait échouer I68', () => {
    const { p } = planDe(TROIS);
    const mal = JSON.parse(JSON.stringify(p));
    const g = mal.exercices[0].consigne.fondement.cranGros;
    g.vers = 15.5; g.pct = 11; g.reps = 4;
    const erreurs = [];
    T.verifierGrosCran(mal, erreurs, undefined);
    expect(erreurs.join(' ')).toMatch(/dit intenable alors que/);
  });
});
