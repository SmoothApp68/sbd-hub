/**
 * 26/12/2026 — « OÙ GARDER CETTE VERSION ? » (specs/deltas/2026-12-26-garder-la-version-plus-dure.md) : la question de fin, dans un programme du coach aussi, ses
 * réponses écrites dans les bonnes routines, le retour quand la version ne passe plus, et « Refaire mon programme » qui garde les deux versions.
 */
const fs = require('fs');
const path = require('path');
const Mo = require('../../v2/js/modele.js');
const S = require('../../v2/js/seance.js');
const P = require('../../v2/js/palier.js');
const Pe = require('../../v2/js/periode.js');
const M = require('../../v2/js/moteur.js');
const G = require('../../v2/js/generateur.js');
const R = require('../../v2/js/routines.js');
require('../../v2/js/profil.js');
const Tn = require('../../v2/js/tenues.js');
const F = require('./fixtures/cas-127.json');
void P; void Pe;
const APP = fs.readFileSync(path.join(__dirname, '../../v2/js/app.js'), 'utf8');
const sp = (s) => String(s).replace(/[\u00a0\u202f]/g, ' ');
const INDEX = Mo.indexerExercices(F.echelles.map((e) => Object.assign({ muscles_primaires: ['dos'], equipement: null, actif: true }, e, { echelle_rang: e.rang })));
if (!INDEX.tractions_leste) INDEX.tractions_leste = { slug: 'tractions_leste', nom: 'Tractions Lestées', parent: 'tractions', charge: 'ajoutee', mesure: 'charge_reps' };
const extraire = (nom) => {
  const m = APP.match(new RegExp('^  (async )?function ' + nom + '\\((?:[^\\n]*\\}$|[\\s\\S]*?^  \\}$)', 'm'));
  if (!m) throw new Error('introuvable : ' + nom);
  return m[0];
};
const NOMS = ['programmeDeLaSeance', 'routineAvec', 'dansLeProgramme', 'routinesAChanger', 'retourDeVersionDe', 'finsDeMarcheDuPlan', 'finsDeMarcheMontrees', 'finDeMarcheTouchee', 'cleDeFinDeMarche', 'reponseDeFinDeMarche', 'appliquerFinDeMarche', 'lestReponseDe', 'lestPropre', 'lestReponseDeLExercice'];
function app(o) {
  let n = 0;
  const rt = o.routines;
  const ctx = Object.assign({ routines: rt, seance: { id: 'S', debut: '2026-12-26T10:00:00Z', exercices: [] }, profil: {}, finsDeMarcheVoulues: {}, ecrits: [], gardee: null, passees: [], dates: {},
    Moteur: M, Modele: Mo, Routines: R, Tenues: Tn, uuid: () => 'n' + (++n), demoEscalier: () => false, catalogueIndexe: () => INDEX, corpus: () => ({}), jourAllege: () => false, varianteDe: () => null, marcheReponsesDe: () => ({}),
    routineDeLaSeance: () => rt[0], routinesDuDossier: () => rt, routinesDuProgramme: () => ({ routines: rt }), mesuresDuRemplacement: () => ({ avant: 'reps', apres: 'reps' }) }, o.ctx || {});
  ctx.faits = { versionGardee: () => ctx.gardee, seancesDeLExercice: () => ctx.passees, datesDesExercices: () => ctx.dates };
  ctx.poserRoutineVoulue = async (r, v) => { ctx.ecrits.push(r.nom); r.exercices = v; };
  // eslint-disable-next-line no-new-func
  return { ctx, f: new Function('ctx', 'with (ctx) { ' + NOMS.map(extraire).join('\n') + '; return { ' + NOMS.join(', ') + ' }; }')(ctx) };
}
const routine = (nom, slugs) => ({ id: nom, nom, dossier: 'Mon programme', exercices: slugs.map((s, i) => ({ id: nom + i, exercise_slug: s, zone: 'force', series: [0, 1, 2].map((k) => ({ id: nom + i + k, rang: k, reps: 8, type_serie: 'travail' })), rang: i })) });
const slugs = (r) => r.exercices.map((l) => l.exercise_slug);

describe('la question et ses réponses', () => {
  test('une à la fois : le retour d’abord, la suivante sous une réponse touchée ; rien touché = aucune réponse', () => {
    const essai = (slug, depart) => ({ slug, essaiMarche: { depart, fin: { titre: slug } } }), retour = { slug: 'dur', retourDeVersion: { depart: 'facile', fin: { titre: 'retour' } } };
    const a = app({ routines: [], ctx: { planActuel: () => ({ exercices: [essai('a2', 'a1'), { slug: 'x' }, essai('b2', 'b1'), retour] }) } });
    const vues = () => a.f.finsDeMarcheMontrees().map((f) => f.titre);
    expect([vues(), a.f.finsDeMarcheDuPlan().length]).toEqual([['retour'], 3]);
    const r = a.f.finsDeMarcheMontrees()[0];
    expect(a.f.finDeMarcheTouchee(r)).toBe(false);
    a.ctx.finsDeMarcheVoulues[a.f.cleDeFinDeMarche(r)] = 'non';
    expect([vues(), a.f.finDeMarcheTouchee(r), a.f.reponseDeFinDeMarche(r)]).toEqual([['retour', 'a2'], true, 'non']);
  });
  const q = (genre, seances) => { const x = M.questionDeVersion({ nom: 'Tractions Lestées', nomDepart: 'Tractions', fait: '5, 5 et 4 reps', genre, seances });
    return [x.titre, x.note].concat(x.choix.map((c) => c.texte + (c.conseil ? ' *' : ''))).map(sp); };
  test('le lest, dans deux séances : le conseil est « Seulement »', () => {
    expect(q('lest', ['Haut du corps', 'Dos et bras'])).toEqual(['Tractions Lestées à la place de Tractions ?', '5, 5 et 4 reps aujourd’hui. Un jour lourd, un jour avec plus de reps.',
      'Juste aujourd’hui', 'Seulement dans « Haut du corps » *', 'Dans « Haut du corps » et « Dos et bras »']);
  });
  test('une version plus dure : partout ; à trois séances, le compte', () => {
    expect(q('dur', ['A', 'B', 'C']).slice(2)).toEqual(['Juste aujourd’hui', 'Seulement dans « A »', 'Dans les 3 séances qui l’ont *']);
  });
  test('une seule séance : deux réponses, et le lest n’a rien à conseiller', () => {
    expect(q('lest', ['A'])).toEqual(['Tractions Lestées à la place de Tractions ?', '5, 5 et 4 reps aujourd’hui.', 'Juste aujourd’hui', 'Oui, dans « A »']);
    expect(q('dur', ['A'])[3]).toBe('Oui, dans « A » *');
  });
  test('le seuil : deux séries à 5, jamais une seule', () => {
    const f = (reps) => M.finDeLaMarche({ faites: reps.map((r) => ({ reps: r, type_serie: 'travail' })), bas: 8 });
    expect([f([5, 5, 4]) !== null, f([5, 4, 4]), f([12])]).toEqual([true, null, null]);
  });
});

describe('ce que la réponse écrit', () => {
  const trois = () => [routine('A', ['tractions', 'pompes']), routine('B', ['pompes']), routine('C', ['tractions']), routine('D', ['tractions', 'tractions_leste'])];
  const fin = { depart: 'tractions', vers: 'tractions_leste' };
  const jouer = async (rep) => { const rts = trois(), a = app({ routines: rts }); if (rep) a.ctx.finsDeMarcheVoulues[a.f.cleDeFinDeMarche(fin)] = rep; await a.f.appliquerFinDeMarche([fin]); return { a, rts }; };
  test('sans toucher : rien', async () => { expect((await jouer(null)).a.ctx.ecrits).toEqual([]); });
  test('« Seulement dans A » : A seule, à la même place, zone remise à null', async () => {
    const { a, rts } = await jouer('ici');
    expect(a.ctx.ecrits).toEqual(['A']);
    expect(slugs(rts[0])).toEqual(['tractions_leste', 'pompes']);
    expect(rts[0].exercices[0].zone).toBeNull();
    expect(slugs(rts[2])).toEqual(['tractions']);
  });
  test('DISCRIMINANT — « Partout » : A et C ; D a déjà les deux, elle ne bouge pas', async () => {
    const { a, rts } = await jouer('partout');
    expect(a.ctx.ecrits).toEqual(['A', 'C']);
    expect(slugs(rts[3])).toEqual(['tractions', 'tractions_leste']);
  });
  test('la routine du jour n’a pas le départ : aucune séance à changer', () => {
    expect(app({ routines: [routine('B', ['pompes']), routine('A', ['tractions'])] }).f.routinesAChanger('tractions', 'tractions_leste')).toEqual([]);
  });
});

describe('la carte du lest', () => {
  const rep = (o) => app(Object.assign({ routines: [routine('A', ['tractions'])] }, o)).f.lestReponseDeLExercice('tractions');
  const oui = { profil: { lest_reponse: 'oui' } };
  test('« oui » ne la ferme que si le lest est là : programme, ou fait depuis moins de 28 jours', () => {
    expect(rep({ ctx: oui })).toBeNull();
    expect(rep({ ctx: oui, routines: [routine('A', ['tractions']), routine('B', ['tractions_leste'])] })).toBe('oui');
    expect(rep({ ctx: Object.assign({ dates: { tractions_leste: '2026-12-20T10:00:00Z' } }, oui) })).toBe('oui');
    expect(rep({ ctx: Object.assign({ dates: { tractions_leste: '2026-10-20T10:00:00Z' } }, oui) })).toBeNull();
  });
  test('« Pas de lest » la ferme toujours', () => { expect(rep({ ctx: { profil: { lest_reponse: 'non' } } })).toBe('non'); });
});

describe('le retour', () => {
  const passee = (debut, reps) => ({ seance: { id: debut, debut }, series: reps.map((r) => ({ reps: r, type_serie: 'travail' })) });
  const retour = (o) => app({ routines: [routine('A', ['tractions'])], ctx: Object.assign({ gardee: { depart: 'tractions_elastique', le: '2026-12-01T10:00:00Z', refuseLe: null }, passees: [passee('2026-12-22T10:00:00Z', [2, 1, 1])] }, o || {}) }).f.retourDeVersionDe('tractions', INDEX);
  test('la dernière séance à 2 reps : la version d’avant est connue', () => { expect(retour()).toMatchObject({ depart: 'tractions_elastique', secondes: false }); });
  test('DISCRIMINANT — 3 reps, 0 rep, une séance trop vieille, une séance allégée, un refus récent, jamais gardée : rien', () => {
    expect(retour({ passees: [passee('2026-12-22T10:00:00Z', [3, 1])] })).toBeNull();
    expect(retour({ passees: [passee('2026-12-22T10:00:00Z', [0, 0])] })).toBeNull();
    expect(retour({ gardee: { depart: 'tractions_elastique', le: '2026-10-01T10:00:00Z', refuseLe: null }, passees: [passee('2026-11-01T10:00:00Z', [2])] })).toBeNull();
    expect(retour({ jourAllege: () => true })).toBeNull();
    expect(retour({ gardee: { depart: 'tractions_elastique', le: '2026-12-01T10:00:00Z', refuseLe: '2026-12-22T10:00:00Z' } })).toBeNull();
    expect(retour({ gardee: null })).toBeNull();
  });
  test('la séance où la version a été gardée ne compte pas', () => { expect(retour({ gardee: { depart: 'tractions_elastique', le: '2026-12-22T10:00:00Z', refuseLe: null } })).toBeNull(); });
  test('le geste du refus se garde', () => { expect(S.noterGeste({ gestes: [] }, { geste: 'marche_gardee', slug: 'tractions', vers: 'tractions_elastique' }).gestes.length).toBe(1); });
});

describe('le lest accepté sur sa carte', () => {
  const id = (() => { let n = 0; return () => 'l' + (++n); })();
  const seance = (reps) => {
    let se = S.essayerMarche(S.creer({ id: 'S1', userId: 'u', idSerie: id, routine: routine('A', ['tractions', 'pompes']) }), 0, 'tractions_leste', id, { bas: 5, lest: true });
    reps.forEach((r, i) => { se = S.valider(S.modifierSerie(se, 0, i, { reps: r, charge_kg: 5 }), 0, i, new Date()); });
    return se;
  };
  const vus = (se) => S.ecartsRoutine(se, routine('A', ['tractions', 'pompes'])).ecarts.filter((e) => /tractions/.test(e.exercise_slug || '')).map((e) => e.type);
  test('deux séries au seuil : sa question seule ; sinon la question de la routine revient', () => {
    expect(vus(seance([5, 5, 4]))).toEqual([]);
    expect(vus(seance([3, 2, 2])).length).toBeGreaterThan(0);
  });
});

describe('« Refaire mon programme » garde les deux versions', () => {
  const CAT = {};
  F.echelles.forEach((e) => { CAT[e.slug] = Object.assign({ muscles_primaires: ['dos'], equipement: null }, e, { echelle_rang: e.rang, actif: true }); });
  const base = { jours: 3, objectif: 'calisthenie', materiel: ['barre_traction'], barre_traction: true, ecartes: [], faits: { tractions_elastique: 6, tractions: 3 }, marches_tenues: { tractions_elastique: 6, tractions: 3 } };
  const tirages = (avant, extra) => G.genererCalisthenie(CAT, Object.assign({}, base, { programme_actuel: avant }, extra || {})).map((r) => r.exercices.filter((l) => l.motif === 'cal_tirage').map((l) => l.exercise_slug).join());
  test('DISCRIMINANT — les deux dans deux séances : un jour sur deux ; une seule version : partout', () => {
    expect(new Set(tirages([['tractions'], ['tractions_elastique']]))).toEqual(new Set(['tractions', 'tractions_elastique']));
    expect(tirages([['tractions'], ['tractions_elastique']])[0]).toBe('tractions');
    expect(new Set(tirages([['tractions'], ['tractions']]))).toEqual(new Set(['tractions']));
    expect(new Set(tirages([]))).toEqual(new Set(['tractions']));
  });
  test('DISCRIMINANT (contradicteur) — les séances ne montrent que la facile (une série trop courte) : la dure gardée reste', () => {
    const facile = { marches_tenues: { tractions_elastique: 6 } };
    expect(new Set(tirages([['tractions'], ['tractions_elastique']], facile))).toEqual(new Set(['tractions', 'tractions_elastique']));
    expect(new Set(tirages([['tractions'], ['tractions']], Object.assign({ versions_gardees: ['tractions'] }, facile)))).toEqual(new Set(['tractions']));
    expect(new Set(tirages([['tractions'], ['tractions']], facile))).toEqual(new Set(['tractions_elastique']));
  });
});

describe('le retour, dans le plan', () => {
  const T = require('../../v2/js/plan.js');
  const id = (() => { let n = 0; return () => 'r' + (++n); })();
  const plan = (reps, fois) => {
    let se = S.creer({ id: 'S1', userId: 'u', idSerie: id, routine: routine('A', fois === 2 ? ['tractions', 'pompes', 'tractions'] : ['tractions']) });
    reps.forEach((liste, i) => liste.forEach((r, k) => { se = S.valider(S.modifierSerie(se, i, k, { reps: r }), i, k, new Date()); }));
    const e = { seance: { id: 'S1', debut: '2026-12-26T10:00:00Z', edition: false, exercices: se.exercices, gestes: [] }, consignes: {}, reglage: 'normal', paris: [], suites: {}, catalogue: INDEX, intention: 'progresser', modes: {},
      lestReponse: null, echelles: {}, marcheReponses: {}, essaisDeMarche: { seances: { 'tractions|tractions_elastique': ['A', 'B'] }, retours: { tractions: { depart: 'tractions_elastique', nom: 'Tractions (Élastique)', nomDepart: 'Tractions', secondes: false } } } };
    return T.planDeSeance(e).exercices.map((x) => x.retourDeVersion);
  };
  test('2 reps encore : la même question, dans l’autre sens', () => {
    const f = plan([[2, 1]])[0].fin;
    expect([f.titre, f.note].concat(f.choix.map((c) => c.texte + (c.conseil ? ' *' : ''))).map(sp)).toEqual(['Tractions (Élastique) à la place de Tractions ?',
      '2 reps à ta première série. La dernière fois aussi, c’était court.', 'Juste aujourd’hui', 'Seulement dans « A »', 'Dans « A » et « B » *']);
  });
  test('DISCRIMINANT — 3 reps : rien ; un second passage court dans la séance ne compte pas', () => {
    expect(plan([[3, 1]])[0]).toBeNull();
    expect(plan([[8, 8], [], [2, 1]], 2)).toEqual([null, null, null]);
  });
});
