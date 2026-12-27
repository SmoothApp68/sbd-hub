/** @jest-environment node */
//
// 23/12/2026 — L'ÉCART D'UN CRAN DE LEST SE LIT SUR LA CHARGE RÉELLE (MOTEUR, delta du 23/12/2026 ; §9.7 bis, C6 ; plafond d'un saut).
// De 10 à 12,5 kg de lest à 80 kg de poids du corps, la charge monte de 3 %, pas de 25 %. Une seule fonction le dit (`Moteur.partDuCran`), l'app donne la part
// du corps (`options.corps`, `Modele.corpsPorte`) : `0` hors lest, un nombre en kg, `null` quand on ne la connaît pas (aucune pesée récente, pas de `coef_pdc`).

process.env.TZ = 'Europe/Paris';
global.self = global;
const Modele = require('../../v2/js/modele.js');
require('../../v2/js/profil.js');
require('../../v2/js/palier.js');
require('../../v2/js/periode.js');
require('../../v2/js/poids.js');
const M = require('../../v2/js/moteur.js');
const S = require('../../v2/js/seance.js');
const T = require('../../v2/js/plan.js');

const esp = (t) => String(t || '').replace(/[\u00a0\u202f]/g, ' ');
const TRACTIONS = { slug: 'tractions_leste', charge: 'ajoutee', equipement: 'aucun', mesure: 'charge_reps', coef_pdc: 1 };
let n = 0;
const jour = (i) => new Date(Date.UTC(2026, 10, 1 + i * 4, 18)).toISOString();
const g = (i, kg, reps) => ({ seance: { id: 's' + i, debut: jour(i), fin: jour(i) },
  series: reps.map((r, k) => ({ id: 'x' + (++n), rang: k + 1, charge_kg: kg, reps: r, type_serie: 'travail' })) });
const options = (x) => Object.assign({ mesure: 'charge_reps', equipement: 'lest', charge: 'ajoutee', intention: 'progresser', reglage: 'normal', isolation: false }, x);
const consigne = (h, x) => M.consigneDExercice(h, undefined, jour(h.length), options(x));
const quatre = (kg, reps, derniere) => [0, 1, 2, 3].map((i) => g(i, kg, i === 3 && derniere ? derniere : reps));
const pourquoi = (k) => esp(M.pourquoiConsigne(k).etat);

describe('la part du corps d’un exercice lesté', () => {
  test('coef_pdc × le poids du jour ; 0 hors lest ; null sans pesée ou sans coef_pdc', () => {
    expect(Modele.corpsPorte(TRACTIONS, 80)).toBe(80);
    expect(Modele.corpsPorte(Object.assign({}, TRACTIONS, { coef_pdc: 0.64 }), 80)).toBeCloseTo(51.2, 5);
    expect(Modele.corpsPorte(TRACTIONS, null)).toBeNull();
    expect(Modele.corpsPorte(Object.assign({}, TRACTIONS, { coef_pdc: null }), 80)).toBeNull();
    expect(Modele.corpsPorte({ charge: 'absolue', equipement: 'barre' }, 80)).toBe(0);
    expect(Modele.corpsPorte({ charge: 'assistance', equipement: 'machine', coef_pdc: 1 }, 80)).toBe(0);
  });
  test('partDuCran : la charge réelle avec un corps connu, la charge notée hors lest, rien sans corps connu', () => {
    expect(M.partDuCran(10, 12.5, 80)).toBeCloseTo(2.5 / 90, 9);
    expect(M.partDuCran(10, 12.5, 0)).toBe(0.25);
    expect(M.partDuCran(10, 12.5, undefined)).toBe(0.25);
    expect(M.partDuCran(10, 12.5, null)).toBeNull();
  });
});

describe('« Les reps d’abord » (C6) avec un lest', () => {
  test('⚠️ DISCRIMINANT — 10 kg × 8, 8, 8 à 80 kg : le test de 12,5 kg se propose (avant : « +25 %, les reps montent d’abord »)', () => {
    const lestSeul = consigne(quatre(10, [8, 8, 8]), { corps: 0 }).consigne;
    expect(lestSeul.fondement.cranGros).toMatchObject({ intenable: true, pct: 25 });
    const k = consigne(quatre(10, [8, 8, 8]), { corps: 80 }).consigne;
    expect(M.ligneQuiEssaie(k)).not.toBeNull();
    expect(k.haut).toMatchObject({ charge: 12.5, vise: 6, k: 1 });
    expect(k.fondement).not.toHaveProperty('cranGros');
  });
  test('sans pesée récente : aucun pourcentage, donc aucun gros cran', () => {
    const r = consigne(quatre(10, [8, 8, 8]), { corps: null });
    expect(M.ligneQuiEssaie(r.consigne)).not.toBeNull();
    expect(r.consigne.fondement).not.toHaveProperty('cranGros');
    expect(esp(r.libelles.gris) + pourquoi(r.consigne)).not.toMatch(/%/);
  });
  test('un cran vraiment gros le reste : 20 → 30 kg à 64 % de 80 kg, +14 % ; la phrase dit sur quoi', () => {
    const r = consigne(quatre(20, [5, 5, 5]), { corps: 51.2, salle: { materiel: 'lest', charges: [10, 20, 30, 40] } });
    expect(r.consigne.fondement.cranGros).toMatchObject({ intenable: true, de: 20, vers: 30, pct: 14, reps: 5, corps: 51.2 });
    expect(pourquoi(r.consigne)).toContain('De 20 à 30 kg de lest, ton poids de corps compris, c\'est +14 % : environ 5 reps d\'écart. Je ne propose pas de test à ce cran');
  });
  test('la carte des leviers dit aussi sur quoi se lit le pourcentage', () => {
    const c = M.carteLeviersGros({ palier: 20, niveau: 11 }, { pct: 14, corps: 51.2 });
    expect(esp(c.phrase)).toBe('20 kg × 11, et le cran suivant est de +14 %, ton poids de corps compris. Pour continuer à monter :');
    expect(esp(M.carteLeviersGros({ palier: 9, niveau: 18 }, { pct: 28 }).phrase)).toBe('9 kg × 18, et le cran suivant est de +28 %. Pour continuer à monter :');
  });
  test('un seul essai (Me ménager, 65 ans et plus) : la borne de 10 % se lit aussi sur la charge réelle', () => {
    const o = { de: 10, vers: 15, reglage: 'prudent' };
    expect(M.essaisDuGrosCran(o)).toBe(1);
    expect(M.essaisDuGrosCran(Object.assign({ corps: 80 }, o))).toBe(2);
    expect(M.essaisDuGrosCran(Object.assign({ corps: 30 }, o))).toBe(1);
  });
});

describe('le plafond d’un saut de plusieurs crans (+10 %) avec un lest', () => {
  const h = () => quatre(10, [8, 8, 8], [14, 14, 14]);
  test('⚠️ DISCRIMINANT — 6 reps au-dessus du haut : deux crans, 10 → 15 kg, +5,6 % de la charge réelle', () => {
    const r = consigne(h(), { corps: 80 });
    expect(r.consigne.haut.charge).toBe(15);
    expect(r.consigne.fondement).toMatchObject({ crans: 2, corps: 80 });
    expect(pourquoi(r.consigne)).toContain('deux crans sur ton lest, 5 kg, soit 5,6 % de plus, ton poids de corps compris, dans la limite de 10 %.');
  });
  test('sans corps connu, le plafond reste sur le lest seul (le plus prudent) : un cran', () => {
    const k = consigne(h(), { corps: null }).consigne;
    expect(M.ligneQuiEssaie(k).charge).toBe(12.5);
    expect(k.fondement).not.toHaveProperty('crans');
    expect(k.fondement).not.toHaveProperty('corps');
  });
  test('la seconde charge de la réaction suit le même plafond', () => {
    const o = { palier: 10, cran: 12.5, cranSuivant: 15, sauts: [], charges: [] };
    expect(M.secondeCharge(Object.assign({ corps: 80 }, o))).toEqual({ charge: 15, source: 'preconisation' });
    expect(M.secondeCharge(Object.assign({ corps: null }, o))).toBeNull();
    expect(M.secondeCharge(o)).toBeNull();
  });
  test('la part du corps ne sort pas de son calcul : l’exercice d’après, à la barre, lit sa charge seule', () => {
    consigne(h(), { corps: 80 });
    const barre = M.consigneDExercice(h(), undefined, jour(4), options({ equipement: 'machine', charge: 'machine' })).consigne;
    expect(barre.fondement.corps).toBeUndefined();
    expect(barre.haut === null || barre.haut.charge <= 15).toBe(true);
    expect(M.partDuCran(10, 12.5)).toBe(0.25);
  });
});

describe('le plan avec un exercice lesté : ses invariants (I68, I71) recalculent l’écart, le corps compris', () => {
  const FICHE = Object.assign({ nom: 'Tractions lestées', muscles_primaires: ['grand_dorsal'], muscles_secondaires: ['biceps'], muscles_stabilisateurs: [] }, TRACTIONS);
  function planDe(h, x, fiche, reglage) {
    const c = consigne(h, Object.assign({ reglage: reglage || 'normal' }, x));
    let k = 0;
    const id = () => 'q' + (++k);
    const se = S.ajouterExercice(S.creer({ id: 'S1', userId: 'u', idSerie: id }), 'tractions_leste', id, { series: 3 });
    const e = { seance: { id: 'S1', debut: jour(h.length), edition: false, exercices: se.exercices, gestes: [] }, consignes: { tractions_leste: c },
      catalogue: { tractions_leste: fiche || FICHE }, reglage: reglage || 'normal', plus65: false, paris: [], suites: {}, phase: 'maintien', debutant: false, volume: {},
      escalier: { cartes: [], compteurs: [], noms: {}, seriesRoutine: { tractions_leste: 3 }, marches: [], remplacants: {} } };
    const p = T.planDeSeance(e);
    return { e, p, fautes: T.verifierPlan(p, e).erreurs };
  }
  const SALLE = { materiel: 'lest', charges: [10, 20, 30, 40] };
  test('le test du cran, le saut de deux crans, le cran intenable (dans les trois réglages) : aucun invariant ne tombe, tous les nombres dits sont cités', () => {
    [[quatre(10, [8, 8, 8]), { corps: 80 }], [quatre(10, [8, 8, 8]), { corps: null }], [quatre(10, [8, 8, 8], [14, 14, 14]), { corps: 80 }],
      [quatre(20, [5, 5, 5]), { corps: 51.2, salle: SALLE }]].forEach(([h, x]) => {
      ['normal', 'franc', 'prudent'].forEach((reglage) => expect([x, reglage, planDe(h, x, null, reglage).fautes]).toEqual([x, reglage, []]));
    });
  });
  test('⚠️ DISCRIMINANT — I68 : un gros cran lu sur le lest seul, ou un corps compté ailleurs que sur du lest, fait échouer le plan', () => {
    expect(planDe(quatre(10, [8, 8, 8]), { corps: 0 }).fautes.join('|')).toMatch(/I68.*lest seul/);
    expect(planDe(quatre(20, [5, 5, 5]), { corps: 51.2, salle: SALLE }, Object.assign({}, FICHE, { charge: 'machine' })).fautes.join('|')).toMatch(/I68.*n’est pas du lest/);
  });
  test('I71 : deux crans au-delà de 10 % de la charge réelle font échouer le plan', () => {
    const { p, e } = planDe(quatre(10, [8, 8, 8], [14, 14, 14]), { corps: 80 });
    const faux = JSON.parse(JSON.stringify(p));
    faux.exercices[0].consigne.fondement.corps = 20;   // 5 kg sur 30 : +17 %
    expect(T.verifierPlan(faux, e).erreurs.join('|')).toMatch(/I71.*dépasse 10 %/);
  });
});
