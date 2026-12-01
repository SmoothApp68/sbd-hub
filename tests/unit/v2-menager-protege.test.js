/** @jest-environment node */
//
// 01/12/2026 (déc. 103 et 124, I291, MOTEUR §9.8 delta) — « ME MÉNAGER » PROTÈGE, POUR LA SÉCURITÉ SEULEMENT, PAR UN CHAMP À PART (`menager`), JAMAIS PAR `populationProtegee`.
// Gardes : le saut de plusieurs crans à +10 % au plus (calage compris) · jamais « Passer à 3-5 reps » (schéma ET règle de bord) · aucune dégressive proposée.
// Existait déjà (témoins) : la réserve de 2 sur la ligne, 1 sur la ligne de test (déc. 124), la montée d'un seul cran (déc. 169). Le rythme ne change pas.
// DISCRIMINANT : le scénario « 40 ans, Me ménager, squat bloqué depuis six séances » ÉCHOUE sur origin/main (la carte « Passer à 3-5 reps » y est posée).

process.env.TZ = 'Europe/Paris';

require('../../v2/js/modele.js');
require('../../v2/js/palier.js');
require('../../v2/js/periode.js');
require('../../v2/js/semaine.js');
const P = require('../../v2/js/profil.js');
const M = require('../../v2/js/moteur.js');
const S = require('../../v2/js/seance.js');
const T = require('../../v2/js/plan.js');

// ── 1. LE CHAMP : à côté de `protegee`, jamais dedans ───────────────────────
describe('I291 — `prudence(o).menager` : un champ à part', () => {
  test('le réglage « prudent » pose `menager` et le plafond à 10 % ; `protegee` ne bouge pas', () => {
    const men = M.prudence({ reglage: 'prudent' });
    expect([men.menager, men.protegee, men.plafond, men.raison, men.unCran, men.reservePlancher]).toEqual([true, false, 0.10, 'menager', false, 0]);
    ['normal', 'franc', undefined, null, 'autre'].forEach((r) => {
      const p = M.prudence({ reglage: r });
      expect([p.menager, p.protegee, p.plafond, p.raison]).toEqual([false, false, 0.15, null]);
    });
  });
  test('TABLE DE VÉRITÉ — `protegee` est le même avec ou sans « Me ménager », pour tous les profils', () => {
    [{}, { plus65: true }, { debutant: true }, { objectif: 'forme' }, { objectif: 'force' }].forEach((o) => {
      const a = M.prudence(Object.assign({ age: 40 }, o)), b = M.prudence(Object.assign({ age: 40, reglage: 'prudent' }, o));
      expect(b.protegee).toBe(a.protegee);
      expect(b.reservePlancher).toBe(a.reservePlancher);
      expect(M.populationProtegee(Object.assign({ reglage: 'prudent' }, o))).toBe(M.populationProtegee(o));
    });
  });
  test('la raison d\'âge ou de débutant passe devant : « menager » n\'est que la dernière', () => {
    expect(M.prudence({ reglage: 'prudent', age: 70 }).raison).toBe('age');
    expect(M.prudence({ reglage: 'prudent', debutant: true }).raison).toBe('debutant');
    expect(M.prudence({ reglage: 'prudent', debutant: true, age: 55 }).raison).toBe('debutant_age');
  });
  test('le profil donne le réglage (`rythme_progression`) à la prudence de montée', () => {
    const p = (r) => P.prudenceDuProfil({ rythme_progression: r, anciennete: '3_a_5_ans', date_naissance: '1986-03-04' }, new Date('2026-12-01T10:00:00Z'));
    expect(p('prudent')).toEqual({ plafond: 0.10, unCran: false, raison: 'menager' });
    expect(p('normal')).toEqual({ plafond: 0.15, unCran: false, raison: null });
    expect(p('franc').plafond).toBe(0.15);
    expect(p(undefined).plafond).toBe(0.15);
  });
  test('la phrase du plafond dit la vérité : « tu as choisi de te ménager », pas « les tendons »', () => {
    expect(M.phrasePrudence('plafond', 'menager')).toBe('Le saut reste limité : tu as choisi de te ménager.');
    expect(M.phrasePrudence('plafond', 'age')).toMatch(/tendons/);
    expect(M.phrasePrudence('plafond')).toMatch(/tendons/);
    expect(M.phrasePrudence('un_cran', 'menager')).toMatch(/Un cran à la fois/);
  });
});

// ── 2. LE CALAGE : +10 % dès la première séance ────────────────────────────
describe('I291 — le calage de la première séance plafonne à +10 % en « Me ménager »', () => {
  const salle = { materiel: 'machine', charges: [90, 100, 107.5, 115], isolation: false };
  const calage = (reglage) => M.calagePremiereFois({ debutant: false, prudence: P.prudenceDuProfil({ rythme_progression: reglage, anciennete: '3_a_5_ans', date_naissance: '1986-03-04' }, new Date('2026-12-01T10:00:00Z')),
    equipement: 'machine', salle, mesure: 'charge_reps', reps: 10, prochain: 'travail', series: [{ charge: 100, reps: 10, ressenti: 'reste_3_plus', chauffe: false }] });
  test('DISCRIMINANT — « 3 ou plus » à 100 kg : normal 115 kg (+15 %), « Me ménager » 107,5 kg (+7,5 %, le cran sous +10 %)', () => {
    expect(calage('normal').plafond).toBe(0.15);
    expect(calage('normal').suivante.charge).toBe(115);
    expect(calage('prudent').plafond).toBe(0.10);
    expect(calage('prudent').suivante.charge).toBe(107.5);
    expect(calage('prudent').prudence).toEqual({ quoi: 'plafond', raison: 'menager' });
  });
});

// ── 3. LES GARDES « EXISTAIT DÉJÀ » : témoins, rien n'est ajouté ────────────
describe('I291 — témoins : la réserve et le rythme de « Me ménager » ne changent pas', () => {
  test('la réserve affichée n\'est jamais sous 2 sur une ligne ; la ligne de test est à 1 (déc. 124)', () => {
    ['lourd', 'mix', 'hypertrophie', 'volume', 'series_longues'].forEach((z) => {
      expect(M.reserveAffichee({ zone: z, role: 'ligne', reglage: 'prudent' })).toBeGreaterThanOrEqual(2);
      expect(M.reserveAffichee({ zone: z, role: 'ligne', reglage: 'prudent' })).toBe(2);
    });
    expect(M.reserveAffichee({ zone: 'mix', role: 'test', reglage: 'prudent' })).toBe(1);
    expect(M.reserveAffichee({ zone: 'volume', role: 'test', reglage: 'prudent' })).toBe(1);
  });
  test('le rythme : le déclencheur de la montée est celui d\'avant (la réserve au seuil, visée + 2)', () => {
    expect(M.reserveAtteintLeSeuil(3, 1, { reglage: 'prudent' })).toBe(true);
    expect(M.reserveAtteintLeSeuil(2, 1, { reglage: 'prudent' })).toBe(false);
  });
});

// ── 4. LE PLAN : « Passer à 3-5 reps » ─────────────────────────────────────
let nb = 0;
const brute = (kg, reps) => ({ id: 'r' + (++nb), rang: nb, charge_kg: kg, reps, rpe: null, ressenti: null, type_serie: 'travail', exercise_slug: 'squat' });
const OPTIONS = { mesure: 'charge_reps', equipement: 'barre', intention: 'progresser', reglage: 'normal', edition: false };
const jourN = (i) => new Date(Date.UTC(2026, 8, 1 + i * 3, 18)).toISOString();
const groupes = (liste) => liste.map(([kg, reps], i) => ({ seance: { id: 'H' + i, debut: jourN(i) },
  series: (Array.isArray(reps) ? reps : [reps, reps, reps]).map((r) => brute(kg, r)) }));
const avantDe = (liste) => new Date(Date.parse(jourN(liste.length - 1)) + 3 * 864e5).toISOString();
// Un squat à 140 kg × 2, puis six séances sans dépasser : la règle de bord (sous 3 reps) propose 3-5 reps.
const HISTOIRE = [[130, 2], [132.5, 2], [135, 2], [137.5, 2], [140, 2], [140, [1, 1, 1]], [137.5, 2], [137.5, 2], [137.5, 2], [137.5, 2], [137.5, 2]];

// En « Me ménager », la règle de bord compte autrement (une vague de plus) : trois séances de plus amènent le sixième compte, comme les autres réglages à onze séances.
const histoireDe = (reglage) => (reglage === 'prudent' ? HISTOIRE.concat([[137.5, 2], [137.5, 2], [137.5, 2]]) : HISTOIRE);
function decorBord(entrees) {
  const HISTOIRE = histoireDe(entrees && entrees.reglage);
  let i = 0;
  const id = () => 's' + (++i);
  let se = S.creer({ id: 'S1', userId: 'u', idSerie: id });
  se = S.ajouterExercice(se, 'squat', id, { series: 3 });
  const c = M.consigneDExercice(groupes(HISTOIRE), undefined, avantDe(HISTOIRE), Object.assign({}, OPTIONS, { reglage: (entrees && entrees.reglage) || 'normal' }));
  const e = Object.assign({ seance: { id: 'S1', debut: avantDe(HISTOIRE), edition: false, exercices: se.exercices },
    consignes: { squat: c }, reglage: 'normal', paris: [], suites: {}, phase: 'maintien', catalogue: null, objectif: 'muscle',
    escalier: { cartes: [], compteurs: [], noms: { squat: 'Squat (Barre)' }, seriesRoutine: { squat: 3 }, marches: [] } }, entrees || {});
  return { e, p: T.planDeSeance(e), c };
}
const erreurs291 = (p, e) => T.verifierPlan(p, e).erreurs.filter((y) => /^I291/.test(y));

describe('I291 — la règle de bord : « Passer à 3-5 reps » ne vient jamais en « Me ménager »', () => {
  test('TÉMOIN — réglage normal, 40 ans : la carte est posée comme avant', () => {
    const { e, p } = decorBord({});
    expect(p.exercices[0].escalier.marche).toBe('schema');
    expect(p.exercices[0].escalier.carte.oui).toBe('Passer à 3-5 reps');
    expect(T.verifierPlan(p, e).erreurs).toEqual([]);
  });
  test('TÉMOIN — « Me pousser » : inchangé', () => {
    const { e, p } = decorBord({ reglage: 'franc' });
    expect(p.exercices[0].escalier.carte.oui).toBe('Passer à 3-5 reps');
    expect(T.verifierPlan(p, e).erreurs).toEqual([]);
  });
  test('DISCRIMINANT (échoue sur origin/main) — 40 ans, « Me ménager », squat bloqué depuis six séances : aucune carte', () => {
    const { e, p, c } = decorBord({ reglage: 'prudent' });
    expect(c.bord).toBeTruthy();                           // la fixture déclenche bien la règle de bord
    expect(p.exercices[0].escalier == null || !p.exercices[0].escalier.carte).toBe(true);
    expect(T.verifierPlan(p, e).erreurs).toEqual([]);
  });
  test('I291 DISCRIMINANT — un plan qui poserait la carte en « Me ménager » est refusé ; I282 ne dit rien (hors règle d\'âge)', () => {
    const { e, p } = decorBord({});                        // plan ordinaire : la carte est posée
    expect(erreurs291(p, e)).toEqual([]);
    const lu = erreurs291(p, Object.assign({}, e, { reglage: 'prudent' }));
    expect(lu.length).toBe(1);
    expect(lu[0]).toMatch(/Passer à 3-5 reps/);
    expect(T.verifierPlan(p, Object.assign({}, e, { reglage: 'prudent' })).erreurs.filter((y) => /^I282/.test(y))).toEqual([]);
  });
  test('la protégée garde la carte de bord (I282 : moins lourd), même en « Me ménager »… qui, lui, la ferme', () => {
    const sans = decorBord({ plus65: true });
    expect(sans.p.exercices[0].escalier.carte.oui).toBe('Passer à 3-5 reps');
    const men = decorBord({ plus65: true, reglage: 'prudent' });
    expect(men.p.exercices[0].escalier == null || !men.p.exercices[0].escalier.carte).toBe(true);
  });
});

describe('I291 — le schéma Mix → Lourd', () => {
  const CMIX = { etat: 'test_propose', zone: 'mix', palier: 100, niveau: 7, n: 4, ligne: { charge: 100, vise: 7 }, haut: { charge: 102.5, vise: 6, k: 1 }, fondement: {} };
  const MEILLEUR = { palier: 100, niveau: 7 };
  const REPLI = { palier: 95, niveau: 6, debut: '2026-09-20T10:00:00+00:00', reps: [6, 6, 6, 6], ligne: [95, 6] };
  function decorMix(k0, compteur, entrees) {
    let n = 0;
    const id = () => 's' + (++n);
    let se = S.creer({ id: 'S1', userId: 'u', idSerie: id });
    se = S.ajouterExercice(se, 'couche', id, { series: 4 });
    const k = Object.assign({}, CMIX, k0 || {});
    const c = { consigne: k, libelles: M.libellesConsigne(k), compteur: { compteur: compteur || 4, meilleur: MEILLEUR, blocages: [] }, repli: REPLI };
    const e = Object.assign({ seance: { id: 'S1', debut: '2026-10-01T10:00:00+00:00', edition: false, exercices: se.exercices }, consignes: { couche: c },
      reglage: 'normal', paris: [], suites: {}, phase: 'maintien', catalogue: null, objectif: 'muscle',
      escalier: { cartes: [], compteurs: [], noms: { couche: 'Développé Couché (Barre)' }, seriesRoutine: { couche: 4 }, marches: [] } }, entrees || {});
    return { e, p: T.planDeSeance(e) };
  }
  test('TÉMOIN normal : la carte est posée ; « Me ménager » : aucune carte, I282 et I291 se taisent', () => {
    expect(decorMix().p.exercices[0].escalier.carte.nouvelle_zone).toBe('lourd');
    const d = decorMix(null, 4, { reglage: 'prudent' });
    expect(d.p.exercices[0].escalier).toBeNull();
    expect(T.verifierPlan(d.p, d.e).erreurs).toEqual([]);
  });
  test('la marche suivante (le repli, au 2e déclenchement) et « Passer à 6-8 reps » (Lourd → Mix) restent ouverts', () => {
    const r = decorMix(null, 8, { reglage: 'prudent' });
    expect(r.p.exercices[0].escalier.marche).toBe('repli');
    const l = decorMix({ zone: 'lourd', palier: 125, niveau: 5, ligne: { charge: 125, vise: 5 } }, 4, { reglage: 'prudent' });
    expect(l.p.exercices[0].escalier.carte.nouvelle_zone).toBe('mix');
    expect(T.verifierPlan(l.p, l.e).erreurs).toEqual([]);
  });
  test('la fonction du moteur : « menager » est la dernière raison, et seule elle ferme la carte de bord', () => {
    expect(M.versLourdInterdit({ menager: true })).toBe('menager');
    expect(M.versLourdInterdit({ menagee: true, menager: true })).toBe('menagee');
    expect(M.versLourdInterdit({ protegee: true, menager: true })).toBe('protegee');
    expect(M.versLourdInterdit({ menager: false })).toBeNull();
  });
});

// ── 5. LA DÉGRESSIVE PROPOSÉE ──────────────────────────────────────────────
describe('I291 — aucune dégressive proposée en « Me ménager »', () => {
  const NB = { etat: 'progression', zone: 'volume', palier: 27, niveau: 12, n: 3, ligne: { charge: 27, vise: 12 }, haut: { charge: 29, vise: 12, k: 1 }, fondement: {} };
  const CAT = { curl: { equipement: 'poulie', muscles_primaires: ['biceps'] } };
  const PLACE = { biceps: { place: true, moyenne: 8, seuil: 10, fenetres: 12 } };
  function decor(reglage) {
    let n = 0;
    const id = () => 's' + (++n);
    let se = S.creer({ id: 'S1', userId: 'u', idSerie: id });
    se = S.ajouterExercice(se, 'curl', id, { series: 3 });
    const c = { consigne: NB, libelles: M.libellesConsigne(NB), compteur: { compteur: 8, meilleur: { palier: 27, niveau: 12 }, blocages: [] },
      repli: { palier: 25, niveau: 12, debut: '2026-09-20T10:00:00+00:00', reps: [12, 12, 12], ligne: [25, 12] } };
    const e = { seance: { id: 'S1', debut: '2026-10-15T10:00:00+00:00', edition: false, exercices: se.exercices }, consignes: { curl: c }, reglage, paris: [], suites: {},
      phase: 'maintien', catalogue: CAT, volume: PLACE, debutant: false, intention: null, modes: {},
      escalier: { cartes: [], compteurs: [], noms: {}, seriesRoutine: { curl: 3 },
        marches: [{ seance: 'S0', jour: '2026-10-01', exercice: 'curl', marche: 'serie_de_plus', reponse: 'refusee', compteur: 4, debut: '2026-10-01T10:00:00+00:00', n: 3 }] } };
    return { e, p: T.planDeSeance(e) };
  }
  test('TÉMOIN — réglage normal : la dégressive est proposée au 2e déclenchement', () => {
    const d = decor('normal');
    expect(d.p.exercices[0].escalier.marche).toBe('degressive');
    expect(T.verifierPlan(d.p, d.e).erreurs).toEqual([]);
  });
  test('DISCRIMINANT — « Me ménager » : aucune dégressive (la marche suivante : le repli)', () => {
    const d = decor('prudent');
    expect(d.p.exercices[0].escalier.marche).toBe('repli');
    expect(T.verifierPlan(d.p, d.e).erreurs).toEqual([]);
  });
  test('I291 DISCRIMINANT — un plan qui proposerait la dégressive en « Me ménager » est refusé', () => {
    const d = decor('normal');
    const lu = erreurs291(d.p, Object.assign({}, d.e, { reglage: 'prudent' }));
    expect(lu.length).toBe(1);
    expect(lu[0]).toMatch(/dégressive proposée/);
  });
  test('la fonction du moteur : `menager` la ferme', () => {
    const ok = { polyarticulaire: false, zone: 'volume', phase: 'maintien', allegee: false, entretien: false, debutant: false, aUneDegressive: false };
    expect(M.degressivePossible(ok)).toBe(true);
    expect(M.degressivePossible(Object.assign({}, ok, { menager: true }))).toBe(false);
    expect(M.degressivePossible(Object.assign({}, ok, { menager: false }))).toBe(true);
  });
});
