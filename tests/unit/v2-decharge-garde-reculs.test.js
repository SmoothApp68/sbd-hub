/** @jest-environment node */
//
// 02/12/2026 (décision 134, MOTEUR §9.28 et §14.4, I19 amendé) — LA DÉCHARGE GARDE 60 % DES SÉRIES DE LA ROUTINE, RECULS COMPRIS.
// Le défaut : « 2 séries au lieu de 4 » était dit, 1 série était posée (la coupe retirait TOUS les reculs non validés). Le couché du fondateur,
// 13/12/2026 (zones 9-12) : les reculs du bloc Hypertrophie visent le BAS de la zone (9) : 110 × 9 et non 115 × 8.
// « 1 travail 135 × 4 + 3 reculs 110 × 9 », enregistré en 4 `travail` (le bloc Hypertrophie lit les 3 derniers comme reculs : le cas réel) ou en
// 1 `travail` + 3 `recul`. Après la règle : 2 séries posées, la lourde puis UN recul, à 110 × 9 — le recul d'une semaine NORMALE (charge et marge habituelles).

process.env.TZ = 'Europe/Paris';
global.self = global;
const fs = require('fs');
const path = require('path');
require('../../v2/js/modele.js');
require('../../v2/js/palier.js');
require('../../v2/js/profil.js');
require('../../v2/js/periode.js');
require('../../v2/js/bilan.js');
const M = require('../../v2/js/moteur.js');
const S = require('../../v2/js/seance.js');
const T = require('../../v2/js/plan.js');
const Bilan = require('../../v2/js/bilan.js');

const COUCHE = 'developpe_couche_barre';
const esp = (s) => String(s).replace(/[\u00a0\u202f]/g, ' ');
const BLOC = { id: 'b1', dossier: 'Force', zone: 'hypertrophie', grosse_serie: true, debut: '2026-10-12', semaines: 4, decharge: true,
  statut: 'en_cours', exercices: [COUCHE], precedent: null };
const SEMAINE_4 = '2026-11-03T10:00:00+00:00';   // la décharge (semaine 4 sur 4)
const SEMAINE_2 = '2026-10-20T10:00:00+00:00';   // une semaine normale du même bloc

// `types` : les types ENREGISTRÉS ; `reps` : les reps visées ; `routine`/`reculs` : les comptes figés avec la consigne.
function jouer(o) {
  o = Object.assign({ types: ['travail', 'recul', 'recul', 'recul'], reps: [4, 9, 9, 9], routine: 1, reculs: 3, debut: SEMAINE_4, charge: 135, vise: 4, bloc: BLOC }, o);
  let k = 0;
  const id = () => 's' + (++k);
  let se = S.creer({ id: 'S1', userId: 'u', idSerie: id });
  se = S.ajouterExercice(se, COUCHE, id, { series: o.types.length });
  se.exercices[0].series.forEach((s, i) => { s.type_serie = o.types[i]; s.reps_visees = o.reps[i]; });
  const K = { etat: 'progression', zone: 'lourd', palier: o.charge, niveau: o.vise, n: 1, ligne: { charge: o.charge, vise: o.vise }, haut: null,
    fondement: { date: '2026-10-26T17:00:00.000Z', reps: [o.vise] } };
  const escalier = { cartes: [], compteurs: [], noms: { [COUCHE]: 'Développé couché (barre)' }, seriesRoutine: { [COUCHE]: o.routine }, marches: [] };
  if (o.reculs !== undefined) escalier.reculsRoutine = { [COUCHE]: o.reculs };
  const e = { seance: { id: 'S1', debut: o.debut, edition: false, exercices: se.exercices },
    consignes: { [COUCHE]: { consigne: K, libelles: M.libellesConsigne(K), compteur: { compteur: 0, meilleur: null, blocages: [] }, repli: null } },
    reglage: 'franc', paris: [], suites: {}, phase: 'maintien', catalogue: { [COUCHE]: { equipement: 'barre', mesure: 'charge_reps', pas: 2.5 } },
    escalier: escalier, programme: { blocs: [o.bloc], lignes: [], familles: { [COUCHE]: COUCHE } } };
  const p = T.planDeSeance(e);
  return { e: e, p: p, x: p.exercices[0], retirees: T.lignesARetirer(p).map((r) => r.iSerie) };
}
const reculs = (x) => x.lignes.filter((l) => l.type === 'recul').map((l) => [l.recul.charge, l.recul.vise]);
const garde = (r) => r.x.lignes.length - r.retirees.length;

// Les deux enregistrements du même couché : le cas réel (4 `travail`) et le cas à reculs enregistrés.
const ENREGISTREMENTS = [
  ['4 travail (le cas réel)', { types: ['travail', 'travail', 'travail', 'travail'], routine: 4, reculs: 0 }],
  ['1 travail + 3 recul', { types: ['travail', 'recul', 'recul', 'recul'], routine: 1, reculs: 3 }]
];

describe('décision 134 — 1 travail 135 × 4 + 3 reculs 110 × 9, en décharge', () => {
  test.each(ENREGISTREMENTS)('%s : 2 séries posées, la lourde puis UN recul à 110 × 9, « 2 séries au lieu de 4 »', (_nom, o) => {
    const r = jouer(o);
    expect(r.x.lignes.map((l) => l.type)).toEqual(['travail', 'recul', 'recul', 'recul']);
    expect(r.x.consigne.allegee).toMatchObject({ series: 2, routine: 4, base: 4, decharge: true });
    expect(esp(r.x.entete.gris)).toBe('Décharge, semaine 4 sur 4 : 2 séries au lieu de 4.');
    expect(r.retirees).toEqual([3, 2]);          // les DERNIERS reculs partent : la lourde et le premier recul restent
    expect(garde(r)).toBe(2);
    expect(r.x.lignes[1].recul).toMatchObject({ charge: 115, vise: 9 });
    expect(T.verifierPlan(r.p, r.e).erreurs).toEqual([]);
  });

  test.each(ENREGISTREMENTS)('%s : le recul gardé est celui d’une semaine normale (même charge, même marge dite)', (_nom, o) => {
    const dech = jouer(o);
    const norm = jouer(Object.assign({ debut: SEMAINE_2 }, o));
    expect(norm.p.allegee).toBeFalsy();
    expect(norm.retirees).toEqual([]);
    expect(reculs(norm.x)).toEqual([[115, 9], [115, 9], [115, 9]]);
    expect(reculs(dech.x)).toEqual(reculs(norm.x));
    // la phrase dit la vérité : 135 kg × 2 avec 4 en réserve (la ligne a perdu 2 reps), max d'environ 161 kg — pas « avec 1 en réserve »
    expect(esp(dech.x.reculs.pourquoi)).toContain('135 kg × 2 avec 4 en réserve');
    expect(esp(dech.x.reculs.pourquoi)).toContain('161 kg');
    expect(esp(dech.x.reculs.pourquoi)).not.toContain('avec 1 en réserve');
  });

  test('après la coupe (2 lignes posées), un recalcul dit toujours « 2 séries au lieu de 4 » : `reculsRoutine` est figé, pas relu sur les lignes vivantes', () => {
    const apres = jouer({ types: ['travail', 'recul'], reps: [4, 9], routine: 1, reculs: 3 });
    expect(apres.x.consigne.allegee).toMatchObject({ series: 2, routine: 4 });
    expect(esp(apres.x.entete.gris)).toBe('Décharge, semaine 4 sur 4 : 2 séries au lieu de 4.');
    expect(apres.retirees).toEqual([]);
    expect(T.verifierPlan(apres.p, apres.e).erreurs).toEqual([]);
    // le modèle `degressiveRoutine` (relu sur les lignes vivantes) dirait « 1 série au lieu de 2 » : la valeur relue vaudrait 1
    const relu = jouer({ types: ['travail', 'recul'], reps: [4, 9], routine: 1, reculs: 1 });
    expect(esp(relu.x.entete.gris)).toBe('Décharge, semaine 4 sur 4 : 1 série au lieu de 2.');
  });

  test('sans `reculsRoutine` (une consigne figée avant), la base reste `seriesRoutine` : rien ne casse', () => {
    const r = jouer({ types: ['travail', 'travail', 'travail', 'travail'], routine: 4, reculs: undefined });
    expect(r.x.consigne.allegee).toMatchObject({ series: 2, routine: 4 });
  });
});

describe('décision 134 — le compte de séries posées, selon la routine', () => {
  // [routine enregistrée, séries posées attendues, gris]
  test.each([
    ['1 + 1', ['travail', 'recul'], [4, 8], 1, 1, 1, 'Décharge, semaine 4 sur 4 : 1 série au lieu de 2.'],
    ['1 + 2', ['travail', 'recul', 'recul'], [4, 8, 8], 1, 2, 2, 'Décharge, semaine 4 sur 4 : 2 séries au lieu de 3.'],
    ['1 + 3', ['travail', 'recul', 'recul', 'recul'], [4, 8, 8, 8], 1, 3, 2, 'Décharge, semaine 4 sur 4 : 2 séries au lieu de 4.'],
    ['1 + 4', ['travail', 'recul', 'recul', 'recul', 'recul'], [4, 8, 8, 8, 8], 1, 4, 3, 'Décharge, semaine 4 sur 4 : 3 séries au lieu de 5.']
  ])('%s', (_nom, types, reps, routine, nbReculs, posees, gris) => {
    const r = jouer({ types: types, reps: reps, routine: routine, reculs: nbReculs });
    expect(garde(r)).toBe(posees);
    expect(esp(r.x.entete.gris)).toBe(gris);
    expect(T.verifierPlan(r.p, r.e).erreurs).toEqual([]);
  });

  test('« Les deux » (193-2) : 1 grosse série + 2 reculs enregistrés → 2 séries, « 2 séries au lieu de 3 »', () => {
    const r = jouer({ types: ['travail', 'recul', 'recul'], reps: [4, 6, 6], routine: 1, reculs: 2 });
    expect(garde(r)).toBe(2);
    expect(esp(r.x.entete.gris)).toBe('Décharge, semaine 4 sur 4 : 2 séries au lieu de 3.');
  });

  test('séries égales (4 `travail`, aucun recul, hors bloc à grosse série) : inchangé, 2 séries sur 4', () => {
    const r = jouer({ types: ['travail', 'travail', 'travail', 'travail'], reps: [8, 8, 8, 8], routine: 4, reculs: 0,
      bloc: Object.assign({}, BLOC, { grosse_serie: false }) });
    expect(garde(r)).toBe(2);
    expect(r.retirees).toEqual([3, 2]);
  });

  test('un recul VALIDÉ n’est jamais retiré et compte : 1 + 3, la grosse série non validée et le 1er recul validé → 2 posées', () => {
    const r = jouer();
    r.x.lignes[1].validee = true;
    const retirees = T.lignesARetirer(r.p).map((l) => l.iSerie);
    expect(retirees).toEqual([3, 2]);
    r.x.lignes[2].validee = true;      // un 2e recul validé : il reste, et la coupe n'en retire qu'un de moins
    expect(T.lignesARetirer(r.p).map((l) => l.iSerie)).toEqual([3]);
  });

  test('la carte « Décharge 7 jours » acceptée après 3 reculs validés (grosse série non validée) : rien n’est retiré, I19 reste vert', () => {
    const r = jouer();
    [1, 2, 3].forEach((i) => { r.x.lignes[i].validee = true; });
    expect(T.lignesARetirer(r.p)).toEqual([]);
    expect(T.verifierPlan(r.p, r.e).erreurs.filter((m) => /^I19/.test(m))).toEqual([]);
  });
});

describe('décision 134 — la charge du recul gardé reste celle d’une semaine normale', () => {
  test('reculs aux MÊMES reps que la grosse série (100 × 5, recul × 5) : l’écart appris, pas le max du jour — même charge qu’en semaine normale', () => {
    const o = { types: ['travail', 'recul'], reps: [5, 5], routine: 1, reculs: 1, charge: 100, vise: 5 };
    const dech = jouer(o), norm = jouer(Object.assign({ debut: SEMAINE_2 }, o));
    expect(reculs(dech.x)).toEqual(reculs(norm.x));
    expect(dech.x.reculs.depart).toBe(norm.x.reculs.depart);
  });

  test('visée 5 au couché (135 × 5, reculs × 8) : le recul gardé est celui de la semaine normale', () => {
    const o = { types: ['travail', 'recul', 'recul'], reps: [5, 8, 8], routine: 1, reculs: 2, vise: 5 };
    const dech = jouer(o), norm = jouer(Object.assign({ debut: SEMAINE_2 }, o));
    expect(reculs(dech.x)).toEqual(reculs(norm.x));
  });
});

describe('décision 134 — le pari du recul gardé dit « allégée » (I19) et ne compte pas', () => {
  test('en décharge, chaque pari de recul porte `fondement.allegee === true` ; hors décharge, aucun', () => {
    const dech = jouer();
    [1, 2, 3].forEach((i) => { expect(dech.x.paris[i].fondement.allegee).toBe(true); expect(dech.x.paris[i].fondement.role).toBe('recul'); });
    const norm = jouer({ debut: SEMAINE_2 });
    [1, 2, 3].forEach((i) => { expect(norm.x.paris[i].fondement.allegee).toBeUndefined(); });
    expect(Bilan.compteLe({ allegee: dech.x.paris[1].fondement.allegee === true })).toBe(false);
  });
});

describe('décision 134 — I19 amendé : le nombre posé est le nombre annoncé (la mutation m1 le fait échouer : la coupe d\u2019avant retire tout)', () => {
  test('le plan juste (1 + 3, 2 annoncées) ne porte aucune erreur I19', () => {
    const r = jouer();
    expect(T.verifierPlan(r.p, r.e).erreurs.filter((m) => /^I19/.test(m))).toEqual([]);
  });
});

describe('décision 134 — I32 : le raccourci lit la routine complète, reculs compris', () => {
  test('la base de la décharge (4) est celle de la routine complète 1 + 3 (tr + rec), même si la séance raccourcie en garde 1 + 2', () => {
    const r = jouer({ types: ['travail', 'recul', 'recul'], reps: [4, 8, 8], routine: 1, reculs: 3 });
    const complet = [{ slug: COUCHE, tr: 1, rec: 3, ch: 0, prim: ['pectoraux'], sec: [], stab: [] }];
    const court = [{ slug: COUCHE, tr: 1, rec: 2, ch: 0, prim: ['pectoraux'], sec: [], stab: [] }];
    const e = Object.assign({}, r.e, { raccourci: { complet: complet, raccourcie: court } });
    expect(T.verifierPlan(r.p, e).erreurs.filter((m) => /^I32/.test(m))).toEqual([]);
    const faux = Object.assign({}, r.e, { raccourci: { complet: [Object.assign({}, complet[0], { rec: 2 })], raccourcie: court } });
    expect(T.verifierPlan(r.p, faux).erreurs.filter((m) => /^I32/.test(m)).join('|')).toMatch(/part de 4 séries, la routine complète en a 3/);
  });
});

describe('décision 134 — l’estimation de durée (`structureAllegee`) garde la même part', () => {
  const struct = (tr, rec) => ({ slug: COUCHE, mesure: 'charge_reps', repos: 120, ch: 0, tr: tr, deg: 0, rec: rec, duree: null,
    prim: ['pectoraux'], sec: [], stab: [], equipement: 'barre', groupe: null });
  test.each([[1, 3, 1, 1], [4, 0, 2, 0], [1, 1, 1, 0], [1, 2, 1, 1], [1, 4, 1, 2]])('tr %i + rec %i → tr %i + rec %i', (tr, rec, trA, recA) => {
    const a = M.structureAllegee([struct(tr, rec)])[0];
    expect([a.tr, a.rec]).toEqual([trA, recA]);
  });
});

describe('décision 134 — le câblage de l’app (`reculsRoutine` figé comme `seriesRoutine`, pas comme `degressiveRoutine`)', () => {
  const src = fs.readFileSync(path.join(__dirname, '../../v2/js/app.js'), 'utf8');
  test('un compte frère, figé à part, relu par l’escalier, hérité par un remplacement et par un raccourci', () => {
    expect(src).toMatch(/function nombreDeReculs\(slug\)/);
    expect(src).toMatch(/var reculsFiges = \{\}/);
    expect(src).toMatch(/calculee\.reculsRoutine = typeof reculsFigesAvant === 'number' \? reculsFigesAvant : reculsAFiger\(slug\)/);
    expect(src).not.toMatch(/calculee\.reculsRoutine = nombreDeReculs/);
    expect(src).toMatch(/reculsRoutine: reculsRoutine, marches: marches/);
    expect(src).toMatch(/reculsHerites\[seance\.id \+ '\|' \+ slug\] = nombreDeReculsRoutine\(x\.slug\)/);
    expect(src).toMatch(/reculsHerites\[cle\] = e\.rec > 0 \? e\.rec : 0/);
    expect(src).toMatch(/reculsFiges\[consignesSauvees\.seanceId \+ '\|' \+ sl\] = c\.reculsRoutine/);
  });
  test('`seriesRoutine` ne change pas de sens (les reculs n’y entrent pas)', () => {
    const f = src.slice(src.indexOf('function nombreDeSeriesDeTravail('));
    expect(f.slice(0, f.indexOf('\n  }'))).toMatch(/Modele\.estTravailPrevu\(s\)/);   // 24/12/2026 : une série prévue à l'échec y entre, un recul jamais
  });
});
