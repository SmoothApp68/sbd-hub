/** @jest-environment node */
//
// 24/12/2026 — LA TENUE MAX D'UNE FIGURE, ENVIRON TOUTES LES DEUX SEMAINES OU À LA DEMANDE (réponse d'Aurélien, T02 Q37 B ;
// v2-atelier/specs/deltas/2026-12-24-tenue-max-espacee.md). A la règle, B le geste de la séance, C les faits, D le plan et ses invariants, E l'app.

process.env.TZ = 'Europe/Paris';
const fs = require('fs');
const path = require('path');
const Mo = require('../../v2/js/modele.js');
require('../../v2/js/profil.js');
require('../../v2/js/palier.js');
require('../../v2/js/periode.js');
const M = require('../../v2/js/moteur.js');
const S = require('../../v2/js/seance.js');
const T = require('../../v2/js/plan.js');
const Faits = require('../../v2/js/faits.js');

const JOUR = '2026-12-24';
const midi = (j) => j + 'T10:00:00Z';
const clone = (o) => JSON.parse(JSON.stringify(o));
const sp = (t) => String(t).replace(/[\u00a0\u202f]/g, ' ');

describe('A — la tenue max est-elle due ?', () => {
  const due = (tenues, jours, plus) => M.tenueMaxDue(Object.assign({ tenues, jours, jour: midi(JOUR), seuil: 20, suivante: true, reglage: 'normal' }, plus));
  test('aucun max connu, ou un max sans jour : due', () => {
    expect(due([], [])).toBe(true);
    expect(due([10], undefined)).toBe(true);
    expect(due([10], [null])).toBe(true);
  });
  test('DISCRIMINANT — treize jours : pas encore ; quatorze jours civils : due', () => {
    expect(due([10], ['2026-12-11T20:00:00Z'])).toBe(false);
    expect(due([10], ['2026-12-10T20:00:00Z'])).toBe(true);
    expect(M.JOURS_ENTRE_TENUES_MAX).toBe(14);
  });
  test('le seuil vient d’être atteint pour la première fois : un second max à la séance d’après (la carte de la marche suivante en lit deux)', () => {
    expect(due([15, 21], [midi('2026-12-01'), midi('2026-12-21')])).toBe(true);
    expect(due([21], [midi('2026-12-21')])).toBe(true);
    expect(due([20, 21], [midi('2026-12-18'), midi('2026-12-21')])).toBe(false);          // deux maxs au seuil : la carte a eu ce qu'il lui faut
    expect(due([15, 21], [midi('2026-12-01'), midi('2026-12-21')], { reglage: 'franc' })).toBe(false);   // en Franc, un seul suffit
    expect(due([15, 21], [midi('2026-12-01'), midi('2026-12-21')], { suivante: false })).toBe(false);    // le haut de l'échelle
    expect(due([15, 21], [midi('2026-12-01'), midi('2026-12-21')], { seuil: null })).toBe(false);
  });
  test('jamais en semaine allégée, sauf sans aucun max connu', () => {
    expect(due([10], [midi('2026-11-01')], { allegee: true })).toBe(false);
    expect(due([], [], { allegee: true })).toBe(true);
  });
});

describe('B — le choix écrit dans la séance', () => {
  test('le dernier geste fait foi, par exercice ; le même choix ne s’écrit pas deux fois', () => {
    const s0 = { gestes: [] };
    expect(S.choixDeLaTenueMax(s0, 'fl')).toBeNull();
    const s1 = S.choisirLaTenueMax(s0, 'fl', 'sans');
    expect(s1.gestes).toEqual([{ geste: 'tenues_sans_max', slug: 'fl' }]);
    expect(S.choisirLaTenueMax(s1, 'fl', 'sans')).toBe(s1);
    const s2 = S.choisirLaTenueMax(s1, 'fl', 'max');
    expect(S.choixDeLaTenueMax(s2, 'fl')).toBe('max');
    expect(S.choixDeLaTenueMax(s2, 'planche')).toBeNull();
    expect(s0.gestes).toEqual([]);
  });
});

describe('C — « ton dernier max » dans l’historique', () => {
  const F = Faits.creer();
  const corpus = (l) => ({ seances: l.map((s) => ({ id: s.id, debut: midi(s.jour), statut: 'terminee', gestes: s.gestes || [] })), catalogue: () => ({}),
    seriesDe: (id) => l.filter((s) => s.id === id)[0].series.map((d, k) => ({ exercise_slug: 'fl', duree_s: d, type_serie: 'travail', validee_a: midi('2026-01-01'), rang: k })) });
  const SANS = [{ geste: 'tenues_sans_max', slug: 'fl' }];
  test('DISCRIMINANT — une séance sans tenue max n’est pas un max ; une plus longue que le dernier max en est un', () => {
    const c = corpus([
      { id: 'd', jour: '2026-12-20', gestes: SANS, series: [7, 14] },
      { id: 'c', jour: '2026-12-17', gestes: SANS, series: [7, 7] },
      { id: 'b', jour: '2026-12-14', series: [12, 7] }, { id: 'a', jour: '2026-12-01', series: [10] }]);
    expect(F.tenuesDeLExercice(c, 'fl').map((t) => [t.seance, t.max])).toEqual([['a', 10], ['b', 12], ['d', 14]]);
  });
  test('avant le 24/12/2026, chaque séance portait un max : rien ne change pour elles', () => {
    expect(F.tenuesDeLExercice(corpus([{ id: 'b', jour: '2026-12-10', series: [8] }, { id: 'a', jour: '2026-12-01', series: [10] }]), 'fl').map((t) => t.max)).toEqual([10, 8]);
  });
});

describe('D — le plan', () => {
  const FICHE = { slug: 'fl', nom: 'Front Lever Groupé', mesure: 'temps', charge: 'aucune', nature: 'habilete' };
  function plan(o) {
    let n = 0;
    let se = S.ajouterExercice(S.creer({ id: 'S', userId: 'u', idSerie: () => 's' + (++n) }), 'fl', () => 's' + (++n), { series: 4 });
    (o.faites || []).forEach((d, i) => { se.exercices[0].series[i] = Object.assign({}, se.exercices[0].series[i], { duree_s: d, validee_a: midi(JOUR) }); });
    const e = { seance: { id: 'S', debut: midi(JOUR), edition: false, exercices: se.exercices, gestes: o.gestes || [] },
      consignes: {}, reglage: 'normal', paris: [], suites: {}, catalogue: { fl: FICHE }, intention: 'progresser', modes: {}, lestReponse: null, echelles: {},
      figures: { fl: { souplesse: o.souplesse === true, tenues: o.tenues, jours: o.jours, seuil: 20, suivante: true, dessous: null } }, marcheReponses: {} };
    const p = T.planDeSeance(e);
    return { e, p, x: p.exercices[0], erreurs: T.verifierPlan(p, e).erreurs };
  }
  const RECENT = { tenues: [12], jours: [midi('2026-12-18')] };
  test('six jours après un max : quatre tenues à la part du max, une phrase, « Tester mon max »', () => {
    const { x, erreurs } = plan(RECENT);
    expect(erreurs).toEqual([]);
    expect(x.lignes.map((l) => [l.tenue, l.vise, l.prerempli.duree_s])).toEqual([['tenue', 7, 7], ['tenue', 7, 7], ['tenue', 7, 7], ['tenue', 7, 7]]);
    expect(sp(x.lignes[0].phraseAvant)).toBe('Pas de max aujourd\'hui. Tes tenues : 7 s, d\'après ton dernier max, 12 s.');
    expect(x.figure).toMatchObject({ sansMax: true, reprise: null, max: null, autre: { choix: 'max', mot: 'Tester mon max' } });
  });
  test('la personne demande son max ; et un jour de max, elle peut le passer', () => {
    const m = plan(Object.assign({ gestes: [{ geste: 'tenue_max', slug: 'fl' }] }, RECENT));
    expect(m.erreurs).toEqual([]);
    expect(m.x.lignes[0].tenue).toBe('max');
    expect(m.x.figure.autre).toEqual({ choix: 'sans', mot: 'Pas de max aujourd\'hui' });
    const VIEUX = { tenues: [12], jours: [midi('2026-12-01')] };
    expect(plan(VIEUX).x.lignes[0].tenue).toBe('max');
    const p = plan(Object.assign({ gestes: [{ geste: 'tenues_sans_max', slug: 'fl' }] }, VIEUX));
    expect(p.erreurs).toEqual([]);
    expect(p.x.figure.sansMax).toBe(true);
  });
  test('DISCRIMINANT — un étirement (pancake) garde sa tenue max à chaque séance, sans bouton', () => {
    const { x, erreurs } = plan(Object.assign({ souplesse: true }, RECENT));
    expect(erreurs).toEqual([]);
    expect(x.lignes[0].tenue).toBe('max');
    expect(x.figure).toMatchObject({ sansMax: false, autre: null });
  });
  test('la première fois : la tenue max, sans bouton', () => {
    const { x, erreurs } = plan({ tenues: [], jours: [] });
    expect(erreurs).toEqual([]);
    expect(x.lignes[0].tenue).toBe('max');
    expect(x.figure.autre).toBeNull();
  });
  test('une tenue faite : la séance garde ce que son geste dit, et le bouton s’en va', () => {
    const sans = plan(Object.assign({ faites: [9], gestes: [{ geste: 'tenues_sans_max', slug: 'fl' }] }, RECENT));
    expect(sans.erreurs).toEqual([]);
    expect(sans.x.figure).toMatchObject({ sansMax: true, max: null, vise: 7, autre: null });
    // Une séance commencée avant la mise à jour, sans geste : sa première tenue était un max, elle le reste.
    const avant = plan(Object.assign({ faites: [11] }, RECENT));
    expect(avant.erreurs).toEqual([]);
    expect(avant.x.figure).toMatchObject({ sansMax: false, max: 11 });
  });
  test('les invariants voient un jour de travers', () => {
    const r = plan(RECENT);
    const f = clone(r.p); f.exercices[0].figure.sansMax = false;
    expect(T.verifierPlan(f, r.e).erreurs.some((q) => /I53 .*tenue max/.test(q))).toBe(true);
    const g = clone(r.p); g.exercices[0].figure.autre = { choix: 'sans', mot: 'x' };
    expect(T.verifierPlan(g, r.e).erreurs.some((q) => /I53 .*hors de propos/.test(q))).toBe(true);
  });
});

describe('E — l’app', () => {
  const APP = fs.readFileSync(path.join(__dirname, '../../v2/js/app.js'), 'utf8');
  test('l’app dit au plan ce qui est de la souplesse, par la même lecture que la reprise', () => {
    expect(APP).toContain('souplesse: !Modele.figureQuiSeReprend(index, slug)');
    const m = (slug, echelle, nature) => ({ slug, echelle, echelle_rang: 1, mesure: 'temps', nature });
    const ix = { pancake: m('pancake', 'pancake', 'mobilite'), front_lever_groupe: m('front_lever_groupe', 'front_lever', 'habilete') };
    expect(['pancake', 'front_lever_groupe'].map((s) => [Mo.estUneFigure(ix, s), Mo.figureQuiSeReprend(ix, s)])).toEqual([[true, false], [true, true]]);
  });
  test('le choix du coach s’écrit AVANT la validation (après, le plan lirait une séance commencée sans choix)', () => {
    const v = APP.slice(APP.indexOf('  async function validerSerie('));
    const i = v.indexOf("Seance.choisirLaTenueMax(seance, exo.exercise_slug, 'sans')");
    expect(i).toBeGreaterThan(0);
    expect(i).toBeLessThan(v.indexOf('seance = Seance.valider(seance, iExo, iSerie,'));
  });
});
