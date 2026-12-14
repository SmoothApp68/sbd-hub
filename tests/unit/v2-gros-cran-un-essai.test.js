/** @jest-environment node */
//
// 02/12/2026 — Q4, décisions 105 et 125 (MOTEUR §9.7 delta, I293) : UN GROS CRAN NE SE TESTE QU'UNE FOIS pour une personne de 65 ans et plus, en « Me ménager »
// ou sur une zone à ménager. Raté, le coach monte les reps jusqu'au haut + 6 (sans nouveau test), tient, et propose tout de suite la carte des leviers, dont
// « Retenter » (une série au cran, une seule fois, avec « Annuler »). Hors de cette population, rien ne change (deux essais, l'étirement d'avant).

process.env.TZ = 'Europe/Paris';
global.self = global;

require('../../v2/js/modele.js');
require('../../v2/js/profil.js');
require('../../v2/js/palier.js');
require('../../v2/js/periode.js');
const M = require('../../v2/js/moteur.js');
const T = require('../../v2/js/plan.js');
const S = require('../../v2/js/seance.js');

const esp = (t) => String(t || '').replace(/[\u00a0\u202f]/g, ' ');
const serie = (kg, reps, role) => ({ charge_kg: kg, reps: reps, rpe: null, ressenti: null, role: role });
const seance = (debut, palier, ...series) => ({ debut: debut, palier: palier, series: series });
const au = (kg, reps, n) => Array.from({ length: n }, () => serie(kg, reps, 'palier'));
// 13/12/2026 (C6, I68 amendé) : 4 → 5 kg (+25 %, 10 reps d'écart) n'est plus un test tenable à 12 reps sur une isolation (12 − 9 < 8) : le coach ne le proposerait plus, et la fixture
// n'atteindrait plus ce que ce fichier garde (un seul essai à 65 ans et plus). Le même scénario se joue donc sur un cran de 9 à 10 kg (+11 %, 4 reps d'écart : 12 − 4 = 8, le plancher
// d'une isolation) ; au-delà de 10 %, il reste « gros » pour la population protégée (un seul essai).
const SALLE = { materiel: 'machine', charges: [5, 7, 9, 10, 12, 14] };
const OPT = { reglage: 'franc', equipement: 'machine', correction: null, salle: SALLE, mesure: 'charge_reps', isolation: true };
const jour = (i) => new Date(Date.UTC(2026, 9, 1 + i * 3, 18)).toISOString();
const avant = (s) => new Date(Date.parse(s[s.length - 1].debut) + 2 * 864e5).toISOString();
const pour = (s, o) => M.consignePour(s, avant(s), Object.assign({}, OPT, o || {}));
// 72 ans, élévations latérales : trois séances à 9 kg × 12 (zone Hypertrophie 9-12), puis l'essai à 10 kg : +11 %, 4 reps d'écart.
const trois = () => [0, 1, 2].map((i) => seance(jour(i), 9, ...au(9, 12, 3)));
const essaiRate = (i, reps) => seance(jour(i), 9, ...au(9, 12, 2), serie(10, reps === undefined ? 4 : reps, 'exploration'));
const SENIOR = { plus65: true };

// La personne fait ce que la consigne demande à sa ligne ; à une ligne haute, elle fait `repsAuCran` reps. Rend les consignes de chaque séance.
function jouer(histoire, nSeances, o, repsAuCran) {
  const h = histoire.slice();
  const vues = [];
  for (let i = 0; i < nSeances; i++) {
    const r = pour(h, o);
    vues.push(r);
    const n = h.length;
    const series = au(r.ligne.charge, r.ligne.vise, 3);
    if (r.haut) series[series.length - 1] = serie(r.haut.charge, repsAuCran, 'exploration');
    h.push(seance(jour(n), 9, ...series));
  }
  return vues;
}
const testsAuCran = (vues) => vues.filter((r) => r.haut && r.haut.charge === 10).length;

describe('Q4 — essaisDuGrosCran : la portée', () => {
  const base = { de: 4, vers: 6 };
  test('65 ans et plus, « Me ménager » ou zone à ménager : un essai, au-delà de 10 %', () => {
    expect(M.essaisDuGrosCran(Object.assign({ plus65: true }, base))).toBe(1);
    expect(M.essaisDuGrosCran(Object.assign({ reglage: 'prudent' }, base))).toBe(1);
    expect(M.essaisDuGrosCran(Object.assign({ menagee: true }, base))).toBe(1);
  });
  test('DISCRIMINANT — hors population (normal, Franc, débutant, Forme) : deux essais', () => {
    expect(M.essaisDuGrosCran(Object.assign({ reglage: 'normal' }, base))).toBe(2);
    expect(M.essaisDuGrosCran(Object.assign({ reglage: 'franc', plus65: false, menagee: false }, base))).toBe(2);
    expect(M.essaisDuGrosCran(base)).toBe(2);
  });
  test('DISCRIMINANT — la borne de 10 % est écrite pour la liste nommée : 8 % reste à deux essais, 10 % exactement aussi, 10,5 % un seul', () => {
    expect(M.essaisDuGrosCran({ de: 100, vers: 108, plus65: true })).toBe(2);
    expect(M.essaisDuGrosCran({ de: 100, vers: 110, plus65: true })).toBe(2);
    expect(M.essaisDuGrosCran({ de: 100, vers: 110.5, plus65: true })).toBe(1);
    expect(M.essaisDuGrosCran({ de: 100, vers: 112, reglage: 'prudent' })).toBe(1);
  });
});

describe('Q4 — la consigne : un essai raté, puis les reps', () => {
  test('l’essai est proposé comme avant (10 kg × 8, une série)', () => {
    const r = pour(trois(), SENIOR);
    expect(r).toMatchObject({ etat: 'test_propose', ligne: { charge: 9, vise: 12 }, haut: { charge: 10, vise: 8, k: 1 } });
  });
  test('raté : 9 kg × 13, 14 … 18 (haut + 6), jamais un retest d’office, la carte tout de suite', () => {
    const h = trois().concat([essaiRate(3)]);
    const r = pour(h, SENIOR);
    expect(r.etat).toBe('progression');
    expect(r.ligne).toMatchObject({ charge: 9, vise: 13 });
    expect(r.haut).toBeNull();
    expect(r.fondement.cranGros).toMatchObject({ unEssai: true, essais: 1, ratees: 1, carte: true, plafond: 18, retenterPossible: true, de: 9, vers: 10, pct: 11 });
    expect(r.fondement.test).toMatchObject({ charge: 10, reps: 4 });
  });
  test('LE CAS DE LA DÉCISION — 21 séances : un test à 10 kg, puis les reps jusqu’à 18, sans nouveau test', () => {
    const vues = jouer(trois(), 21, SENIOR, 4);
    expect(testsAuCran(vues)).toBe(1);
    expect(vues.slice(1, 7).map((r) => r.ligne.vise)).toEqual([13, 14, 15, 16, 17, 18]);
    vues.slice(1).forEach((r) => { expect(r.etat).toBe('progression'); expect(r.haut).toBeNull(); expect(r.fondement.cranGros.carte).toBe(true); });
    expect(vues[20].ligne.vise).toBe(18);
  });
  test('TÉMOIN — 40 ans en réglage normal : deux essais, l’étirement d’avant (rien ne change)', () => {
    const r = pour(trois().concat([essaiRate(3)]), { reglage: 'normal' });
    expect(r.etat).toBe('etirement');
    expect(r.fondement.cible).toBe(14);
    expect(r.fondement.cranGros).toMatchObject({ ratees: 1, carte: false, plafond: 18 });
    expect(r.fondement.cranGros.unEssai).toBeUndefined();
    const vues = jouer(trois(), 21, { reglage: 'normal' }, 4);
    expect(testsAuCran(vues)).toBeGreaterThanOrEqual(3);   // le retest revient (T1, hors de la portée de Q4)
  });
  test('« Me ménager » (moins de 65 ans) et une zone à ménager : un seul essai aussi', () => {
    const h = trois().concat([essaiRate(3)]);
    expect(pour(h, { reglage: 'prudent' }).fondement.cranGros).toMatchObject({ unEssai: true });
    expect(pour(h, { menagee: true }).fondement.cranGros).toMatchObject({ unEssai: true });
    expect(pour(h, { zoneAMenager: true }).fondement.cranGros).toMatchObject({ unEssai: true });
  });
  test('la phrase du jour dit le test, puis la ligne ; le « Pourquoi » dit le cran et ce que le coach ne fait plus', () => {
    const r = pour(trois().concat([essaiRate(3)]), SENIOR);
    const gris = esp(M.libellesConsigne(r, avant(trois().concat([essaiRate(3)]))).gris);
    expect(gris).toMatch(/10 kg × 4, pas encore dans ta zone\. Une rep de plus : 9 kg × 13\.$/);
    const pq = esp(JSON.stringify(M.pourquoiConsigne(r, 'normal')));
    expect(pq).toMatch(/De 9 à 10 kg, c'est \+11 % : environ 4 reps d'écart\. Je ne le reteste pas de moi-même\./);
  });
  test('au haut + 6, la consigne tient : « Tu restes à 9 kg × 18 »', () => {
    const h = trois().concat([essaiRate(3), ...[13, 14, 15, 16, 17, 18].map((n, i) => seance(jour(4 + i), 9, ...au(9, n, 3)))]);
    const r = pour(h, SENIOR);
    expect(r.etat).toBe('progression');
    expect(r.ligne.vise).toBe(18);
    expect(esp(M.libellesConsigne(r, avant(h)).gris)).toMatch(/Tu restes à 9 kg × 18\.$/);
  });
});

describe('Q4 — « Retenter » : une série au cran, une seule fois', () => {
  const h = () => trois().concat([essaiRate(3), seance(jour(4), 9, ...au(9, 13, 3))]);
  test('pose UNE série à 10 kg (au plancher), la ligne des reps continue', () => {
    const r = pour(h(), Object.assign({ retenter: true }, SENIOR));
    expect(r.etat).toBe('test_propose');
    expect(r.haut).toMatchObject({ charge: 10, vise: 8, k: 1 });
    expect(r.ligne).toMatchObject({ charge: 9, vise: 14 });
    expect(r.fondement.cranGros).toMatchObject({ retente: true, de: 9, vers: 10 });
  });
  test('sans le geste, rien n’est posé', () => {
    expect(pour(h(), SENIOR).haut).toBeNull();
  });
  test('ratée : le coach revient aux reps, plus de « Retenter » (un seul essai de plus par épisode)', () => {
    const apres = h().concat([seance(jour(5), 9, ...au(9, 14, 2), serie(10, 5, 'exploration'))]);
    const r = pour(apres, Object.assign({ retenter: true }, SENIOR));
    expect(r.etat).toBe('progression');
    expect(r.haut).toBeNull();
    expect(r.fondement.cranGros).toMatchObject({ unEssai: true, ratees: 2, retenterPossible: false, carte: true });
    expect(r.ligne.vise).toBe(15);
  });
  test('réussie (8 reps à 10 kg) : le cran est gardé, la double progression reprend à 10 kg', () => {
    const apres = h().concat([seance(jour(5), 9, ...au(9, 14, 2), serie(10, 8, 'exploration'))]);
    const r = pour(apres, SENIOR);
    expect(r.etat).toBe('garde');
    expect(r.haut).toMatchObject({ charge: 10 });
  });
  test('hors population, « Retenter » ne change rien (le retest d’avant)', () => {
    const a = pour(trois().concat([essaiRate(3)]), { reglage: 'normal', retenter: true });
    expect(a.etat).toBe('etirement');
  });
  test('les leviers : « Retenter 10 kg : une série, à ta place » est le dernier, et seulement s’il est permis', () => {
    const l = M.leviersDuGros({ nom: 'machine', retenter: { charge: 10 } });
    expect(l.map((x) => x.cle)).toEqual(['salle', 'tempo', 'retenter']);
    expect(esp(l[2].texte)).toBe('Retenter 10 kg : une série, à ta place');
    expect(M.leviersDuGros({ nom: 'machine' }).map((x) => x.cle)).toEqual(['salle', 'tempo']);
  });
  test('retenteDe : le dernier geste fait foi (« Annuler » le retire)', () => {
    const g = (geste, slug) => ({ geste: geste, slug: slug });
    expect(T.retenteDe([g('gros_retente', 'a')], 'a')).toBe(true);
    expect(T.retenteDe([g('gros_retente', 'a'), g('gros_retente_annulee', 'a')], 'a')).toBe(false);
    expect(T.retenteDe([g('gros_retente', 'a')], 'b')).toBe(false);
    expect(T.retenteDe([g('gros_retente', 'a'), g('gros_retente_annulee', 'a'), g('gros_retente', 'a')], 'a')).toBe(true);
    const s = S.noterGeste(S.creer({ id: 'S', userId: 'u', idSerie: () => 'x' }), { geste: 'gros_retente', slug: 'a' });
    expect(T.retenteDe(s.gestes, 'a')).toBe(true);
  });
});

// Le plan : la carte des leviers, « Retenter », I68 / I69 / I293.
const SLUG = 'elevations_laterales';
const brute = (() => { let n = 0; return (kg, reps) => ({ id: 'i' + (++n), rang: n, charge_kg: kg, reps: reps, rpe: null, ressenti: null, type_serie: 'travail', exercise_slug: SLUG }); })();
const groupesDe = (lignes) => lignes.map((l, i) => ({ seance: { id: 'G' + i, debut: '2026-10-' + String(1 + i * 3).padStart(2, '0') + 'T18:00:00+00:00' }, series: l.map(([kg, r]) => brute(kg, r)) }));
const trio = [[[9, 12], [9, 12], [9, 12]], [[9, 12], [9, 12], [9, 12]], [[9, 12], [9, 12], [9, 12]]];
const FIN = '2026-10-13T10:00:00+00:00';
const OPTG = { mesure: 'charge_reps', equipement: 'machine', intention: 'progresser', reglage: 'franc', edition: false, salle: SALLE, isolation: true };
function planDe(lignes, o) {
  const opt = o || {};
  const c = M.consigneDExercice(groupesDe(lignes), undefined, FIN, Object.assign({}, OPTG, opt.opt || {}));
  c.compteur = { compteur: 3, meilleur: { palier: 9, niveau: 13 }, blocages: [] };
  let k = 0;
  const id = () => 's' + (++k);
  let se = S.ajouterExercice(S.creer({ id: 'S1', userId: 'u', idSerie: id }), SLUG, id, { series: 3 });
  (opt.gestes || []).forEach((g) => { se = S.noterGeste(se, g); });
  const e = {
    seance: { id: 'S1', debut: FIN, edition: false, exercices: se.exercices, gestes: se.gestes },
    consignes: { [SLUG]: c },
    catalogue: { [SLUG]: { equipement: 'machine', nom: 'Élévations latérales', muscles_primaires: ['deltoide_lateral'], muscles_secondaires: [], muscles_stabilisateurs: [], mesure: 'charge_reps' } },
    reglage: opt.reglage || 'franc', plus65: opt.plus65 === true, paris: [], suites: {}, phase: 'maintien', debutant: false,
    volume: { deltoide_lateral: { place: true, moyenne: 8, seuil: 10, fenetres: 12 } },
    escalier: { cartes: [], compteurs: [], noms: {}, seriesRoutine: { [SLUG]: 3 }, marches: [], remplacants: {} }
  };
  const p = T.planDeSeance(e);
  return { c, e, p, x: p.exercices[0] };
}
const RATE = trio.concat([[[9, 12], [9, 12], [10, 4]]]);

describe('Q4 — le plan', () => {
  test('72 ans, un essai raté : la carte des leviers vient tout de suite, « Retenter » en dernier ; les invariants tiennent', () => {
    const { p, x, c, e } = planDe(RATE, { plus65: true, opt: SENIOR });
    expect(c.consigne.fondement.cranGros).toMatchObject({ unEssai: true, carte: true });
    expect(x.escalier).toMatchObject({ marche: 'leviers', gros: true });
    const cles = x.escalier.carte.leviers.map((l) => l.cle);
    expect(cles[0]).toBe('salle');
    expect(cles[cles.length - 1]).toBe('retenter');
    expect(esp(x.escalier.carte.leviers[cles.length - 1].texte)).toBe('Retenter 10 kg : une série, à ta place');
    expect(T.verifierPlan(p, e).erreurs).toEqual([]);
    expect(x.retente).toBeNull();
  });
  test('TÉMOIN — 40 ans en réglage normal : un essai raté, pas de carte (comme avant)', () => {
    const { p, x, c, e } = planDe(RATE, { opt: { reglage: 'normal' }, reglage: 'normal' });
    expect(c.consigne.etat).toBe('etirement');
    expect(x.escalier && x.escalier.gros).toBeFalsy();
    expect(T.verifierPlan(p, e).erreurs).toEqual([]);
  });
  test('« Retenter » posé : une ligne haute à 10 kg, le plan dit le geste et son « Annuler », plus de carte ; les invariants tiennent', () => {
    const { p, x, c, e } = planDe(RATE, { plus65: true, opt: { plus65: true, retenter: true }, gestes: [{ geste: 'gros_retente', slug: SLUG }] });
    expect(c.consigne.etat).toBe('test_propose');
    expect(c.consigne.fondement.cranGros.retente).toBe(true);
    expect(x.retente).toEqual({ texte: M.PHRASE_RETENTE, annuler: 'Annuler' });
    expect(x.escalier && x.escalier.carte).toBeFalsy();
    expect(T.verifierPlan(p, e).erreurs).toEqual([]);
  });
  test('I293 DISCRIMINANT — un retest d’office à 65 ans et plus, ou un seul essai pour 40 ans, fait échouer le plan', () => {
    const { p, e } = planDe(RATE, { plus65: true, opt: SENIOR });
    const a = JSON.parse(JSON.stringify(p));
    a.exercices[0].consigne.etat = 'retest';
    expect(T.verifierPlan(a, e).erreurs.join('|')).toMatch(/I293/);
    const b = JSON.parse(JSON.stringify(p));
    b.exercices[0].consigne.haut = { charge: 10, vise: 8, k: 1 };
    expect(T.verifierPlan(b, e).erreurs.join('|')).toMatch(/I293.*ligne haute/);
    const e40 = Object.assign({}, e, { plus65: false, reglage: 'normal' });
    expect(T.verifierPlan(p, e40).erreurs.join('|')).toMatch(/I293.*hors de la population/);
    const d = JSON.parse(JSON.stringify(p));
    d.exercices[0].consigne.fondement.cranGros.retente = true;
    expect(T.verifierPlan(d, e).erreurs.join('|')).toMatch(/I293/);
  });
});

describe('Q4 — le câblage de l’app (lu sur le source : le banc ne tourne pas en local)', () => {
  const fs = require('fs');
  const app = fs.readFileSync(require('path').join(__dirname, '../../v2/js/app.js'), 'utf8');
  test('« Retenter » écrit le geste, jamais un pari ni la routine ; « Annuler » écrit son inverse', () => {
    expect(app).toMatch(/cle === Moteur\.LEVIER_RETENTER[\s\S]{0,400}geste: 'gros_retente', slug: x\.slug/);
    expect(app).toMatch(/geste: 'gros_retente_annulee', slug: x\.slug/);
    const bloc = app.slice(app.indexOf('cle === Moteur.LEVIER_RETENTER'), app.indexOf('var acceptee = cle !== \'garder\''));
    expect(bloc).not.toMatch(/ecrirePariDeMarche|poserRoutineVoulue|remplacerAuPlafond/);
  });
  test('la consigne figée se recalcule quand le geste est posé ou annulé, et reçoit `retenter` dans ses options', () => {
    expect(app).toMatch(/retenter: retenteDeLExercice\(slug\)/);
    expect(app).toMatch(/cranGros\.retente === true\) !== retenteDeLExercice\(slug\)/);
    expect(app).toMatch(/function retenteDeLExercice\(slug\) \{\s*return !!seance && Plan\.retenteDe\(seance\.gestes, slug\) === true;/);
  });
  test('le rendu pose « Annuler » sous la carte, lu sur le plan', () => {
    const rendu = fs.readFileSync(require('path').join(__dirname, '../../v2/js/rendu.js'), 'utf8');
    expect(rendu).toMatch(/vue\.retente\(s\._iExo\)[\s\S]{0,500}vue\.surAnnulerRetente\(s\._iExo\)/);
  });
});
