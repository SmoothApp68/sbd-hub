/** @jest-environment node */
//
// 13/12/2026 — C6 « reps d'abord » (MOTEUR §9.7 bis delta, I68 amendé) : UN TEST AU GROS CRAN N'EST PROPOSÉ QUE S'IL EST TENABLE.
// La règle (`Moteur.grosCranTenable(g, zone, niveau)`) : depuis le niveau de reps atteint à la charge de travail, `niveau − round(écart % ÷ 2,7) ≥ plancher` ;
// 2,7 % de charge par rep est la borne haute de la fourchette lue (Epley, Nuzzo / Stronger By Science) : un test n'est écarté que s'il est intenable MÊME avec la constante
// la plus généreuse. Intenable : l'état est « progression » (les reps montent d'abord), aucune ligne haute, `cranGros.intenable`, et la phrase :
// « De 14 à 19 kg, c'est +36 % : environ 14 reps d'écart. Je ne propose pas de test à ce cran : les reps montent d'abord. »
// (Le N de la phrase est l'écart ÷ 2,5 % : 14 ; la règle compte avec 2,7 % : 13. Deux constantes, deux usages : l'une dit, l'autre écarte.)
// Ce qui ne change pas : un cran gros mais tenable (9 → 10 kg, +11 %, 4 reps d'écart) se teste comme avant, au plancher.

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

describe('C6 — grosCranTenable : la règle, sur une zone 9-12 (plancher 7, 8 sur une isolation)', () => {
  const g = (de, vers, iso) => M.grosCran(de, vers, ZONE, iso);
  test('14 → 19 kg à la machine (+36 %, 13 reps d’écart) à 12 reps : intenable (12 − 13 < 8)', () => {
    expect(M.grosCranTenable(g(14, 19, true), ZONE, 12)).toBe(false);
  });
  test('9 → 11,5 kg (+28 %, 10 reps d’écart) à 12 reps : intenable, le cas de la décision 175 ne se teste plus à 12 reps', () => {
    expect(M.grosCranTenable(g(9, 11.5, true), ZONE, 12)).toBe(false);
    expect(M.grosCranTenable(g(9, 11.5, false), ZONE, 12)).toBe(false);
  });
  test('DISCRIMINANT — 9 → 10 kg (+11 %, 4 reps d’écart) à 12 reps : tenable (12 − 4 = 8, le plancher d’une isolation)', () => {
    expect(M.grosCranTenable(g(9, 10, true), ZONE, 12)).toBe(true);
    expect(M.grosCranTenable(g(9, 10, false), ZONE, 12)).toBe(true);
  });
  test('DISCRIMINANT — le niveau compte : le même cran de 9 à 11,5 kg est tenable à 18 reps (18 − 10 = 8), pas à 17', () => {
    expect(M.grosCranTenable(g(9, 11.5, true), ZONE, 18)).toBe(true);
    expect(M.grosCranTenable(g(9, 11.5, true), ZONE, 17)).toBe(false);
  });
  test('DISCRIMINANT — le plancher compte : 14 → 16 kg (+14 %, 5 reps d’écart) à 12 reps : tenable hors isolation (7), intenable en isolation (8)', () => {
    expect(M.grosCranTenable(g(14, 16, false), ZONE, 12)).toBe(true);
    expect(M.grosCranTenable(g(14, 16, true), ZONE, 12)).toBe(false);
  });
  test('le cas réel d’Aurélien : développé incliné haltères 64 × 11 → 72 kg (+12,5 %, 5 reps d’écart) : intenable (11 − 5 = 6 < 7) ; à 12 reps, tenable (7)', () => {
    expect(M.grosCranTenable(g(64, 72, false), ZONE, 11)).toBe(false);
    expect(M.grosCranTenable(g(64, 72, false), ZONE, 12)).toBe(true);
  });
  test('la constante : 2,7 % par rep ; sans cran ou sans niveau connu, tenable ; un cran qui n’est pas gros ne passe pas par la règle (grosCran rend null)', () => {
    expect(M.GROS_CRAN_PAR_REP_HAUT).toBe(2.7);
    expect(M.grosCranTenable(null, ZONE, 12)).toBe(true);
    expect(M.grosCranTenable(g(14, 19, true), ZONE, null)).toBe(true);
    expect(g(100, 102.5, false)).toBeNull();
  });
});

describe('C6 — la consigne', () => {
  const CHARGES = [9, 14, 19, 24];
  test('14 × 12, cran connu à 19 kg : aucun test ; 14 kg × 13, aucune ligne haute ; le fondement dit le cran', () => {
    const r = pour(trois(14), CHARGES, true);
    expect(r.etat).toBe('progression');
    expect(r.ligne).toMatchObject({ charge: 14, vise: 13 });
    expect(r.haut).toBeNull();
    expect(r.fondement.cranGros).toMatchObject({ intenable: true, essais: 0, ratees: 0, carte: false, de: 14, vers: 19, pct: 36, reps: 14, plafond: 18 });
  });
  test('les reps montent d’une par séance ; tant que le cran reste intenable, aucun test ; il redevient tenable quand 14 − 13 atteint le plancher de la zone atteinte, et le test revient', () => {
    const h = trois(14);
    const vues = [];
    for (let i = 0; i < 13; i++) {
      const r = pour(h, CHARGES, true);
      vues.push(r);
      h.push(seance(jour(h.length), 14, ...au(14, r.ligne.vise, 3)));
    }
    expect(vues.slice(0, 8).map((r) => r.ligne.vise)).toEqual([13, 14, 15, 16, 17, 18, 19, 20]);
    vues.slice(0, 12).forEach((r) => { expect(r.etat).toBe('progression'); expect(r.haut).toBeNull(); });
    expect(vues[0].fondement.cranGros).toMatchObject({ intenable: true, carte: false, plafond: 18 });
    // Au-delà de 12 reps, la zone devient Séries longues (13-20, plancher 11) : à 24 reps, 24 − 13 = 11, le cran est tenable, le test est proposé au plancher.
    expect(vues[8].fondement.cranGros).toMatchObject({ intenable: true, plafond: 26, plancher: 11 });
    expect(vues[12]).toMatchObject({ etat: 'test_propose', haut: { charge: 19, vise: 11, k: 1 } });
    expect(vues[12].fondement.cranGros.intenable).toBeUndefined();
  });
  test('DISCRIMINANT — un cran gros mais tenable (9 → 10 kg) se teste comme avant, au plancher', () => {
    const r = pour(trois(9), [7, 9, 10, 14], true);
    expect(r).toMatchObject({ etat: 'test_propose', haut: { charge: 10, vise: 8, k: 1 } });
    expect(r.fondement.cranGros).toMatchObject({ de: 9, vers: 10, pct: 11, reps: 4, plancher: 8 });
    expect(r.fondement.cranGros.intenable).toBeUndefined();
  });
  test('DISCRIMINANT — le même cran de 9 à 11,5 kg, à 12 reps : aucun test (le cas de la décision 175, devenu intenable)', () => {
    const r = pour(trois(9), [7, 9, 11.5, 14], true);
    expect(r).toMatchObject({ etat: 'progression', ligne: { charge: 9, vise: 13 }, haut: null });
    expect(r.fondement.cranGros).toMatchObject({ intenable: true, de: 9, vers: 11.5, pct: 28 });
  });
  test('la phrase dit l’écart et ce que le coach fait à la place ; aucun jugement', () => {
    const r = pour(trois(14), CHARGES, true);
    const pq = esp(JSON.stringify(M.pourquoiConsigne(r, 'normal')));
    expect(pq).toMatch(/De 14 à 19 kg, c'est \+36 % : environ 14 reps d'écart\. Je ne propose pas de test à ce cran : les reps montent d'abord\./);
    expect(pq).not.toMatch(/échec|bravo/i);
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
    c.compteur = { compteur: 3, meilleur: { palier: 14, niveau: 12 }, blocages: [] };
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
  const I68 = (p, e) => T.verifierPlan(p, e).erreurs.filter((m) => /I68/.test(m));
  test('le plan d’un cran intenable passe I68 (aucun test, aucune ligne haute)', () => {
    const { p, c, e } = planDe(TROIS);
    expect(c.consigne.fondement.cranGros).toMatchObject({ intenable: true });
    expect(T.verifierPlan(p, e).erreurs).toEqual([]);
  });
  test('DISCRIMINANT — un test forgé pour ce cran fait échouer I68 (test proposé pour un cran intenable)', () => {
    const { p, e } = planDe(TROIS);
    const mal = JSON.parse(JSON.stringify(p));
    mal.exercices[0].consigne.etat = 'test_propose';
    mal.exercices[0].consigne.haut = { charge: 19, vise: 8, k: 1 };
    delete mal.exercices[0].consigne.fondement.cranGros.intenable;
    expect(I68(mal, e).join(' ')).toMatch(/test proposé pour un cran intenable/);
  });
  test('DISCRIMINANT — un cran dit « intenable » alors qu’il est tenable fait échouer I68', () => {
    const { p, e } = planDe(TROIS);
    const mal = JSON.parse(JSON.stringify(p));
    const g = mal.exercices[0].consigne.fondement.cranGros;
    g.vers = 15.5; g.pct = 11; g.reps = 4;   // 14 → 15,5 kg : 4 reps d'écart, 12 − 4 = 8 ≥ 8
    expect(I68(mal, e).join(' ')).toMatch(/dit intenable alors que/);
  });
  test('DISCRIMINANT — un cran intenable qui garde une ligne haute (ou un état de test) fait échouer I68', () => {
    const { p, e } = planDe(TROIS);
    const mal = JSON.parse(JSON.stringify(p));
    mal.exercices[0].consigne.haut = { charge: 19, vise: 8, k: 1 };
    expect(I68(mal, e).join(' ')).toMatch(/un cran intenable ne propose aucun test/);
  });
});
