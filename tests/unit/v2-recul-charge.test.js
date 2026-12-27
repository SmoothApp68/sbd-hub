/** @jest-environment node */
//
// 193-1 (commit 3) — LA CHARGE D'UN RECUL (MOTEUR §9.28) : la grosse série du jour − un écart, arrondie au cran le plus proche
// du matériel, VERS LE BAS à égalité, jamais au niveau de la grosse ; l'écart se lit sur la dernière séance à reculs.

process.env.TZ = 'Europe/Paris';
global.self = global;
require('../../v2/js/modele.js');
require('../../v2/js/palier.js');
require('../../v2/js/profil.js');
const M = require('../../v2/js/moteur.js');

const g = (kg, reps) => ({ charge_kg: kg, reps: reps, type_serie: 'travail' });
const r = (kg, reps) => ({ charge_kg: kg, reps: reps, type_serie: 'recul' });
const charge = (grosse, ecart, extra) => M.reculDe(Object.assign({ grosse: grosse, ecart: ecart, cran: 2.5 }, extra || {})).charge;

describe('193-1 — la charge : le cran le plus proche, vers le bas à égalité', () => {
  test('150 − 10 % = 135 (cran 2,5)', () => { expect(charge(150, 0.10)).toBe(135); });
  test('152,5 − 10 % = 137,25 → 137,5 (le plus proche), et non 135 : la grosse monte, les reculs suivent', () => {
    expect(charge(152.5, 0.10)).toBe(137.5);
  });
  test('ÉGALITÉ : 150 − 7,5 % = 138,75, à égale distance de 137,5 et 140 → 137,5 (vers le bas)', () => {
    expect(charge(150, 0.075)).toBe(137.5);
  });
  test('cranLePlusProche garde le plus lourd à égalité dans cranSousProcheDe, pas ici : 140 ≠ 137,5', () => {
    const voisine = (c, s) => (s < 0 ? Math.ceil(c / 2.5 - 1e-9) * 2.5 - 2.5 : null);
    expect(M.cranLePlusProche(voisine, 150, 138.75)).toBe(137.5);
  });
  test('pas de 1 kg (disque de 0,5) : 150 → 135 ; 152 − 10 % = 136,8 → 137', () => {
    expect(charge(150, 0.10, { cran: 1 })).toBe(135);
    expect(charge(152, 0.10, { cran: 1 })).toBe(137);
  });
  test('jamais la charge de la grosse ni plus lourd, quel que soit l’écart (borné 5 %)', () => {
    expect(charge(150, 0.05)).toBe(142.5);
    expect(charge(150, 0.001)).toBe(142.5);          // l’écart est borné à 5 %
    expect(charge(150, 0.0)).toBeLessThan(150);
  });
  test('l’écart est borné à 20 %', () => { expect(charge(150, 0.9)).toBe(120); });
  test('haltères : une charge que la salle fait, jamais au-dessus de la grosse', () => {
    const salle = { materiel: 'halteres', charges: [10, 12, 14, 16, 18, 20, 22, 24, 26, 28, 30, 32] };
    const x = M.reculDe({ grosse: 30, ecart: 0.10, cran: 2, salle: salle });
    expect(x.charge).toBe(26);                        // 27 : à égalité entre 26 et 28 → vers le bas
    const y = M.reculDe({ grosse: 10, ecart: 0.10, salle: salle });
    expect(y.charge).toBe(null);                      // rien de plus léger que la plus petite paire
    expect(y.phrase).toMatch(/Rien de plus léger/);
  });
  test('sans grosse série : une ligne vide et une phrase, jamais une charge devinée', () => {
    const x = M.reculDe({ grosse: null, ecart: 0.10 });
    expect(x.charge).toBe(null);
    expect(x.phrase).toBe('Pas de grosse série pour caler tes séries plus légères.');
  });
});

describe('266 + 182 — le départ de l’écart : la table, plus 7,5 % de fatigue (MOTEUR §9.28, décision 182)', () => {
  test('les trois cas de la décision : 137,5 × 4 (1 en réserve) → 122,5 ; notée 0 → 120 ; 120 × 5 (1 en réserve) → reculs × 4 à 110', () => {
    expect(M.ecartDeDepartDeRecul(4, 1, 4)).toBeCloseTo(0.105, 9);
    expect(charge(137.5, M.ecartDeDepartDeRecul(4, 1, 4))).toBe(122.5);
    expect(M.ecartDeDepartDeRecul(4, 0, 4)).toBeCloseTo(0.135, 9);
    expect(charge(137.5, M.ecartDeDepartDeRecul(4, 0, 4))).toBe(120);
    expect(M.ecartDeDepartDeRecul(5, 1, 4)).toBeCloseTo(0.075, 9);
    expect(charge(120, M.ecartDeDepartDeRecul(5, 1, 4))).toBe(110);
  });
  test('130 × 3 en gardant 1, reculs × 3 : 3,5 % de la table + 7,5 % = 11 % (et non plus le plancher de 5 %)', () => {
    expect(M.ecartDeDepartDeRecul(3, 1, 3)).toBeCloseTo(0.11, 9);
    expect(charge(130, M.ecartDeDepartDeRecul(3, 1, 3))).toBe(115);
  });
  test('la fatigue est un terme AJOUTÉ : 7,5 % de plus que la table, au demi-point', () => {
    expect(M.RECUL_FATIGUE).toBe(0.075);
    expect(M.ecartDeDepartDeRecul(4, 2, 4)).toBeCloseTo(0.075, 9);       // table à 0 : la fatigue seule
    expect(M.ecartDeDepartDeRecul(4, 0, 4) - M.ecartDeDepartDeRecul(4, 1, 4)).toBeCloseTo(0.03, 9);   // 1 rep de réserve de moins : 3 points de plus
  });
  test('moins de reps au recul : la borne basse du départ (7,5 %), jamais le 5 % d\u2019avant ; donnée absente ou hors table : null (le 10 % reste)', () => {
    expect(M.ecartDeDepartDeRecul(5, 1, 3)).toBeCloseTo(0.075, 9);
    expect(M.ecartDeDepartDeRecul(null, 1, 3)).toBeNull();
    expect(M.ecartDeDepartDeRecul(10, 0, 12)).toBeNull();
  });
  test('la personne protégée, 65 ans et plus, « Me ménager », le débutant : 10 % au moins', () => {
    expect(M.ecartDeDepartDeRecul(5, 1, 4, true)).toBeCloseTo(0.10, 9);
    expect(M.ecartDeDepartDeRecul(4, 1, 4, true)).toBeCloseTo(0.105, 9);   // au-dessus de la borne : la formule
    expect(M.ecartDeDepartDeRecul(4, 1, 4, false)).toBeCloseTo(0.105, 9);
    expect(M.RECUL_DEPART_MIN_PRUDENT).toBe(0.10);
  });
  test('le plafond reste 20 %', () => {
    expect(M.ecartDeDepartDeRecul(1, 0, 8)).toBeCloseTo(0.2, 9);
  });
  test('ecartDeRecul : le 3e argument sert sans séance à reculs, il est ignoré avec une séance à reculs', () => {
    expect(M.ecartDeRecul(null, 3, 0.075)).toMatchObject({ ecart: 0.075, depart: true, deduit: true });
    expect(M.ecartDeRecul(null, 3)).toMatchObject({ ecart: 0.10, depart: true, deduit: false });
    expect(M.ecartDeRecul({ series: [g(150, 4), r(135, 6), r(135, 6)] }, 6, 0.075)).toMatchObject({ ecart: 0.10, reel: 0.10 });
  });
});

describe('193-1 — l’écart : lu sur la dernière séance à reculs', () => {
  test('sans séance antérieure à reculs : 10 %', () => {
    expect(M.ecartDeRecul(null, 6)).toMatchObject({ ecart: 0.10, depart: true });
    expect(M.ecartDeRecul({ series: [g(150, 4)] }, 6)).toMatchObject({ ecart: 0.10, depart: true });
  });
  test('150 × 4 puis 135 × 6-6-6 pour une cible de 6 : l’écart réel (10 %) est gardé', () => {
    expect(M.ecartDeRecul({ series: [g(150, 4), r(135, 6), r(135, 6), r(135, 6)] }, 6)).toMatchObject({ ecart: 0.10, reel: 0.10, sens: null });
  });
  test('TOUS à cible + 2 ou plus (9-8-8 pour 6) : l’écart baisse de 2,5 points → 7,5 %', () => {
    const e = M.ecartDeRecul({ series: [g(150, 4), r(135, 9), r(135, 8), r(135, 8)] }, 6);
    expect(e.ecart).toBeCloseTo(0.075, 6);
    expect(e.sens).toBe('rapproche');
  });
  test('UNE seule facile (9-6-6) : du bruit, l’écart ne bouge pas', () => {
    expect(M.ecartDeRecul({ series: [g(150, 4), r(135, 9), r(135, 6), r(135, 6)] }, 6).ecart).toBeCloseTo(0.10, 6);
  });
  test('UN recul raté (6-6-4 pour 6) : l’écart monte de 2,5 points → 12,5 %', () => {
    const e = M.ecartDeRecul({ series: [g(150, 4), r(135, 6), r(135, 6), r(135, 4)] }, 6);
    expect(e.ecart).toBeCloseTo(0.125, 6);
    expect(e.sens).toBe('eloigne');
  });
  test('borne basse 5 % : depuis un écart réel de 5 %, il ne descend pas', () => {
    const e = M.ecartDeRecul({ series: [g(150, 4), r(142.5, 9), r(142.5, 9)] }, 6);
    expect(e.ecart).toBeCloseTo(0.05, 6);
  });
  test('borne haute 20 % : depuis un écart réel de 20 %, il ne monte pas', () => {
    const e = M.ecartDeRecul({ series: [g(150, 4), r(120, 3)] }, 6);
    expect(e.ecart).toBeCloseTo(0.20, 6);
  });
  test('l’écart réel arrondi au demi-point : 137,5 ÷ 152,5 (9,8 %) se lit 10 %', () => {
    expect(M.ecartDeRecul({ series: [g(152.5, 3), r(137.5, 6)] }, 6).reel).toBeCloseTo(0.10, 6);
  });
  test('sans cible : l’écart réel, sans ajustement', () => {
    expect(M.ecartDeRecul({ series: [g(150, 4), r(135, 12)] }, null).ecart).toBeCloseTo(0.10, 6);
  });
  test('un recul hors calcul n’est pas lu (le modèle le dit)', () => {
    const e = M.ecartDeRecul({ series: [g(150, 4), Object.assign(r(135, 6), { hors_calcul: true })] }, 6);
    expect(e.depart).toBe(true);
  });
});

// ── 182 au plan : la borne des protégés, la décharge identique à la semaine normale, 193-5 inchangé ──────────────────────────────
describe('182 — le départ dans le plan', () => {
  const S = require('../../v2/js/seance.js');
  require('../../v2/js/periode.js');
  require('../../v2/js/bilan.js');
  const T = require('../../v2/js/plan.js');
  const COUCHE = 'developpe_couche_barre';
  const esp = (x) => String(x).replace(/[  ]/g, ' ');
  const BLOC = { id: 'b1', dossier: 'Force', zone: 'hypertrophie', grosse_serie: true, debut: '2026-10-12', semaines: 4, decharge: true, statut: 'en_cours', exercices: [COUCHE], precedent: null };
  const SEMAINE_4 = '2026-11-03T10:00:00+00:00', SEMAINE_2 = '2026-10-20T10:00:00+00:00';
  // Une grosse série (`vise` reps, `charge`) puis trois reculs aux reps `repsRecul` ; `extra` : plus65, reglage…
  function jouer(o) {
    o = Object.assign({ charge: 135, vise: 4, repsRecul: 4, debut: SEMAINE_2, routine: 1, reculs: 3, reglage: 'franc', extra: {} }, o);
    let k = 0;
    const id = () => 's' + (++k);
    let se = S.creer({ id: 'S1', userId: 'u', idSerie: id });
    se = S.ajouterExercice(se, COUCHE, id, { series: 4 });
    se.exercices[0].series.forEach((s, i) => { s.type_serie = i === 0 ? 'travail' : 'recul'; s.reps_visees = i === 0 ? o.vise : o.repsRecul; });
    const K = { etat: 'progression', zone: 'lourd', palier: o.charge, niveau: o.vise, n: 1, ligne: { charge: o.charge, vise: o.vise }, haut: null,
      fondement: { date: '2026-10-26T17:00:00.000Z', reps: [o.vise] } };
    const e = Object.assign({ seance: { id: 'S1', debut: o.debut, edition: false, exercices: se.exercices },
      consignes: { [COUCHE]: { consigne: K, libelles: M.libellesConsigne(K), compteur: { compteur: 0, meilleur: null, blocages: [] }, repli: null } },
      reglage: o.reglage, paris: [], suites: {}, phase: 'maintien', catalogue: { [COUCHE]: { equipement: 'barre', mesure: 'charge_reps', pas: 2.5 } },
      escalier: { cartes: [], compteurs: [], noms: { [COUCHE]: 'Développé couché (barre)' }, seriesRoutine: { [COUCHE]: o.routine }, reculsRoutine: { [COUCHE]: o.reculs }, marches: [] },
      programme: { blocs: [BLOC], lignes: [], familles: { [COUCHE]: COUCHE } } }, o.extra);
    const p = T.planDeSeance(e);
    return { e: e, p: p, x: p.exercices[0] };
  }
  const ecartsDe = (r) => r.x.lignes.filter((l) => l.type === 'recul').map((l) => [l.recul.charge, l.recul.ecart]);

  test('le plan joue la règle : 135 × 4, reculs × 4, le départ vaut la table + 7,5 % et I147 le vérifie', () => {
    const r = jouer({});
    expect(r.x.reculs).toMatchObject({ depart: true, deduit: true, grosseReps: 4, departPrudent: false });
    expect(r.x.reculs.ecart).toBeCloseTo(M.ecartDeDepartDeRecul(4, r.x.reculs.margeGrosse, 4), 9);
    expect(esp(r.x.reculs.pourquoi)).toContain('plus 7,5 % pour la fatigue de ta grosse série');
    expect(esp(r.x.reculs.pourquoi)).not.toContain('jamais moins de');
    expect(T.verifierPlan(r.p, r.e).erreurs).toEqual([]);
    expect(T.verifierPhrases(r.p)).toEqual([]);
  });
  test('la personne protégée (65 ans et plus) : 10 % au moins, dit ; I147 refuse le départ sans la borne', () => {
    const base = jouer({});
    const prot = jouer({ extra: { plus65: true } });
    expect(prot.x.reculs.departPrudent).toBe(true);
    expect(prot.x.reculs.ecart).toBeGreaterThanOrEqual(0.10 - 1e-9);
    expect(M.ecartDeDepartDeRecul(prot.x.reculs.grosseReps, prot.x.reculs.margeGrosse, prot.x.reculs.vise, false)).toBeCloseTo(0.075, 9);   // la table seule : 7,5 %, la borne la relève
    expect(base.x.reculs.ecart).toBeCloseTo(0.075, 9);   // 14/12/2026 : garde 2 sur la grosse série, la table seule donne 7,5 % ; la borne de la protégée la relève à 10 %
    expect(prot.x.reculs.ecart).toBeGreaterThan(base.x.reculs.ecart);
    expect(esp(prot.x.reculs.pourquoi)).toContain('jamais moins de 10 %');
    expect(T.verifierPlan(prot.p, prot.e).erreurs).toEqual([]);
    const f = JSON.parse(JSON.stringify(prot.p));
    f.exercices[0].reculs.ecart = 0.075;
    expect(T.verifierPlan(f, prot.e).erreurs.join('|')).toMatch(/I147/);
  });
  test('« Me ménager » : la même borne de 10 %', () => {
    const m = jouer({ reglage: 'prudent' });
    expect(m.x.reculs.departPrudent).toBe(true);
    expect(m.x.reculs.ecart).toBeGreaterThanOrEqual(0.10 - 1e-9);
  });
  test('la décharge : le recul gardé est celui d’une semaine normale (même charge, même écart)', () => {
    const norm = jouer({});
    const dech = jouer({ debut: SEMAINE_4 });
    expect(dech.p.allegee).toBeTruthy();
    expect(ecartsDe(dech)).toEqual(ecartsDe(norm));
    expect(dech.x.reculs.ecart).toBeCloseTo(norm.x.reculs.ecart, 9);
    expect(T.verifierPlan(dech.p, dech.e).erreurs).toEqual([]);
  });
  test('les reps RÉELLES de la lourde faite, pas ses reps visées : 135 × 5 faite sur 4 visées, marge notée 0', () => {
    let k = 0;
    const id = () => 's' + (++k);
    let se = S.creer({ id: 'S1', userId: 'u', idSerie: id });
    se = S.ajouterExercice(se, COUCHE, id, { series: 4 });
    se.exercices[0].series.forEach((s, i) => { s.type_serie = i === 0 ? 'travail' : 'recul'; s.reps_visees = 4; });
    se = S.modifierSerie(se, 0, 0, { charge_kg: 135, reps: 5 });
    se = S.definirEffort(se, 0, 0, { rpe: 10 });
    se = S.valider(se, 0, 0, new Date('2026-11-03T10:30:00Z'));
    const base = jouer({});
    const K = base.e.consignes[COUCHE];
    const e = Object.assign({}, base.e, { seance: { id: 'S1', debut: SEMAINE_2, edition: false, exercices: se.exercices } });
    const p = T.planDeSeance(e);
    const R = p.exercices[0].reculs;
    expect(K).toBeTruthy();
    expect(R.grosseReps).toBe(5);
    expect(R.margeGrosse).toBe(0);
    expect(R.ecart).toBeCloseTo(M.ecartDeDepartDeRecul(5, 0, 4), 9);
    expect(R.ecart).not.toBeCloseTo(M.ecartDeDepartDeRecul(4, 0, 4), 9);
    expect(T.verifierPlan(p, e).erreurs).toEqual([]);
  });
  test('193-5 inchangé : des reculs à PLUS de reps restent sur le max du jour', () => {
    const r = jouer({ repsRecul: 8 });
    expect(r.x.reculs.mode).toBe('max_du_jour');
    expect(ecartsDe(r)[0][0]).toBe(120);
  });
  test('l’écart APPRIS garde sa borne de 5 % (la fatigue ne concerne que le départ)', () => {
    expect(M.ecartDeRecul({ series: [g(150, 4), r(147.5, 4)] }, 4, 0.105)).toMatchObject({ ecart: 0.05, depart: false });
  });
});
