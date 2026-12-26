/** @jest-environment jsdom */
'use strict';
// 26/12/2026 — une figure en priorité (delta 2026-12-26-figure-en-priorite.md). Séances et chiffres inventés ; les échelles sont celles du catalogue.
const { catalogue } = require('./helpers-programmes-de-reference.js');
['modele', 'semaine', 'periode', 'palier', 'moteur', 'profil', 'routines', 'deraille', 'equilibres', 'generateur', 'construction', 'construction-par-cibles', 'journal-seances', 'autre-sport', 'priorite', 'figure'].forEach((m) => require('../../v2/js/' + m + '.js'));
const F = window.THFigure, P = window.THPriorite, J = window.THJournalSeances, M = window.THModele, R = window.THRoutines;
const cat = Object.assign({}, catalogue());
require('./fixtures/echelles-de-figures.json').forEach((x) => { cat[x.slug] = Object.assign({}, cat[x.slug], x); });

const ligne = (slug, n, reps) => ({ exercise_slug: slug, series: Array.from({ length: n }, () => R.enSaisie({ type_serie: 'travail', reps_visees: reps })), repos_cible_s: 90, groupe_superset: null, note: null, zone: null });
const rt = (id, ...l) => ({ id, nom: id, dossier: 'P', exercices: R.renumeroter(l.map((x) => ligne(...x))) });
const semaine = () => [
  rt('Haut A', ['developpe_couche_barre', 4, 8], ['tirage_poitrine_poulie', 3, 10], ['rowing_poulie_assis', 3, 10], ['curl_biceps_haltere', 3, 12]),
  rt('Bas A', ['squat_barre', 4, 8], ['leg_curl_assis', 3, 12]),
  rt('Haut B', ['developpe_militaire_barre', 4, 8], ['rowing_barre', 3, 10], ['tirage_poitrine_poulie', 3, 12], ['elevation_laterale_haltere', 3, 15]),
  rt('Bas B', ['souleve_de_terre_barre', 3, 6], ['presse_a_cuisses', 3, 12])];
// `faits` : `{ slug: { reps, duree, tenue } }`, ce que rendent `faits.faitsDesMarches`.
const chemin = (cle, faits, depart) => M.ouEnEstPourFigure(cat, cle, (s) => (faits && faits[s]) || null, { depart }).chemins[0];
const f = (o) => Object.assign({ n: 8, barre: true, protegee: false, plus65: false, possible: (s) => !!cat[s], catalogue: cat, priorites: [], barreDevant: false, limiteS: null, dureeDe: null, seche: false, tenues: () => 0 }, o);
const pose = (v) => v.seances.map((s) => [s.routine_id].concat(P.comparer(semaine().filter((r) => r.id === s.routine_id)[0].exercices, s.voulues).map((l) => (l.sens === 'moins' ? '-' : '+') + l.slug + ' ' + l.fois.replace(/\s/g, ' '))));
const bases = { tractions: { reps: 8 }, dips_torse: { reps: 10 } };

const net = (t) => t.replace(/\u00a0/g, ' ');

describe('ce qu’une figure met dans les séances', () => {
  test('les bases sont là : tirer les deux jours, pousser un jour, en tête, 3 × 3 en zone 3 à 5', () => {
    const v = F.changements(semaine(), chemin('muscle_up', bases), f());
    expect(v.manque).toBe(null);
    expect(pose(v)).toEqual([['Haut A', '+tractions_explosives 3 × 3'], ['Haut B', '+tractions_explosives 3 × 3', '+dips_barre_droite 3 × 3']]);
    v.seances.forEach((s) => { expect(s.voulues[0]).toMatchObject({ exercise_slug: 'tractions_explosives', zone: 'lourd', repos_cible_s: 150 }); });
    expect(v.etapes).toEqual(['tractions_explosives', 'dips_barre_droite']);
  });
  test('la base manque : les tractions d’abord, jusqu’au seuil de la figure ; les dips connus ne bloquent pas', () => {
    const v = F.changements(semaine(), chemin('muscle_up', { tractions: { reps: 2 }, dips_torse: { reps: 10 } }), f({ n: 2 }));
    expect([v.manque, v.tractions.seuil, v.etapes]).toEqual([null, 5, ['base:tractions:reps', 'dips_barre_droite']]);
    // Douze séries de dos dans la séance A : le rowing en rend une (onze au plus).
    expect(pose(v)).toEqual([['Haut A', '+tractions 3 × 1', '+traction_assistee 3 × 8', '+rowing_poulie_assis 2 × 10'], ['Haut B', '+tractions 3 × 1', '+dips_barre_droite 3 × 3']]);
  });
  test('⚠️ DISCRIMINANT — sept tractions, front lever (il en faut huit) : le chemin continue au-delà de six', () => {
    const v = F.changements(semaine(), chemin('front_lever', { tractions: { reps: 7 } }), f({ n: 7 }));
    expect([v.manque, v.tractions.seuil, v.etapes]).toEqual([null, 8, ['base:tractions:reps']]);
    expect(v.seances[0].voulues[0].series.map((s) => s.reps)).toEqual([4, 3, 3]);
  });
  test('une tenue : trois fois cinq secondes, sans reps ; la planche va où l’on pousse', () => {
    const v = F.changements(semaine(), chemin('planche_street', { pompes: { reps: 30 } }), f());
    expect(v.seances.map((s) => [s.routine_id, s.voulues[0].exercise_slug, s.voulues[0].series.map((x) => [x.reps, x.duree_s])])).toEqual([
      ['Haut A', 'planche_penchee_street', [[null, 5], [null, 5], [null, 5]]], ['Haut B', 'planche_penchee_street', [[null, 5], [null, 5], [null, 5]]]]);
  });
  test('rien dans les séances : le nombre se demande ; pas de barre : c’est dit', () => {
    expect(F.recette(chemin('muscle_up'), f({ n: null }))).toMatchObject({ manque: 'demande', demande: [{ cle: 'tractions', seuil: 5 }, { cle: 'dips', seuil: 5 }] });
    expect(F.recette(chemin('muscle_up', bases), f({ barre: false })).manque).toBe('barre');
    expect(F.recette(chemin('poirier'), f({ barre: false })).manque).toBe(null);
  });
  test('commencer quand même : une version aidée, jamais le geste complet', () => {
    const v = F.changements(semaine(), chemin('muscle_up', { tractions: { reps: 2 }, dips_torse: { reps: 2 } }), f({ n: 2, quandMeme: true, aidees: F.AIDEES.muscle_up }));
    expect(pose(v)).toEqual([['Haut A', '+muscle_up_elastique 3 × 3'], ['Haut B', '+muscle_up_elastique 3 × 3']]);
  });
  test('⚠️ DISCRIMINANT — en sèche, la figure remplace : au plus une série de dos en plus sur la semaine', () => {
    const dos = (rts) => P.seriesDuMuscle(rts, 'dos', cat), c = chemin('muscle_up', bases);
    const apres = (o) => { const v = F.changements(semaine(), c, f(o)); return semaine().map((r) => { const s = v.seances.filter((x) => x.routine_id === r.id)[0]; return s ? { exercices: s.voulues } : r; }); };
    expect(dos(apres())).toBeGreaterThan(dos(semaine()));
    expect(dos(apres({ seche: true }))).toBeLessThanOrEqual(dos(semaine()) + 1);
  });
});

describe('le même journal que les muscles et les barres', () => {
  const faits = (o) => Object.assign(f(o), { programme: semaine().map((r) => r.id), dossier: 'P', jour: '2026-12-26', entree: { objectif: 'muscle' }, dosees: [], cheminDe: (cle) => chemin(cle, bases), departDe: () => ({ tractions: 8, dips_torse: 10 }) });
  const signature = (rts) => rts.map((r) => R.signatureDesExercices(r.exercices));
  test('⚠️ DISCRIMINANT — une figure et un muscle, arrêtés dans un ordre ou dans l’autre : les séances reviennent à la série près', () => {
    [['muscle_up', 'dos'], ['dos', 'muscle_up']].forEach((ordre) => [0, 1].forEach((premier) => [false, true].forEach((seche) => {
      let m = { routines: semaine(), cartes: {} };
      ordre.forEach((z) => { m = P.muscles(m.routines, m.cartes, { ajouter: [z] }, faits({ seche })); });
      expect(m.cartes.ta_priorite_muscles.muscle_up).toMatchObject({ le: '2026-12-26', etapes: ['tractions_explosives', 'dips_barre_droite'], depart: { tractions: 8, dips_torse: 10 } });
      // Le muscle n'ajoute ni ne prend rien aux étapes de la figure : elles gardent leur dose.
      m.routines.forEach((r) => r.exercices.filter((e) => /explosives|barre_droite/.test(e.exercise_slug)).forEach((e) => expect(e.series.length).toBe(seche ? 2 : 3)));
      [ordre[premier], ordre[1 - premier]].forEach((z) => { m = P.muscles(m.routines, m.cartes, { retirer: [z] }, faits({ seche })); });
      expect(signature(m.routines)).toEqual(signature(semaine()));
    })));
  });
  test('⚠️ DISCRIMINANT — rien ne change, et la figure est suivie quand même ; l’arrêter ne change rien non plus', () => {
    const f1 = { ajouter: ['front_lever'] }, un = P.muscles(semaine(), {}, f1, faits({ n: 3 })), deja = P.muscles(un.routines, {}, f1, faits({ n: 3 }));
    expect([deja.servis, deja.manques, signature(deja.routines)]).toEqual([['front_lever'], [], signature(un.routines)]);
    expect(Object.keys(P.musclesEnCours(deja.cartes, deja.routines))).toEqual(['front_lever']);
    // Un programme refait l'arrête, comme les autres priorités.
    expect(P.musclesEnCours(deja.cartes, [])).toEqual({});
    const fin = P.muscles(deja.routines, deja.cartes, { retirer: ['front_lever'] }, faits({ n: 3 }));
    expect([signature(fin.routines), fin.cartes.ta_priorite_muscles]).toEqual([signature(un.routines), {}]);
  });
});

describe('passer à la suite', () => {
  const passees = { tractions: { reps: 9 }, dips_torse: { reps: 12 }, tractions_explosives: { reps: 5, tenue: true } };
  const posees = ['tractions_explosives', 'dips_barre_droite'];
  test('⚠️ DISCRIMINANT — une seule bonne séance ne suffit pas, deux oui', () => {
    const c = chemin('muscle_up', passees);
    expect(F.suite(posees, c, f({ tenues: () => 1 }))).toBe(null);
    expect(F.suite(posees, c, f({ tenues: () => 2 }))).toEqual({ passees: ['tractions_explosives'], etapes: ['tractions_poitrine_barre', 'dips_barre_droite'], neuves: ['tractions_poitrine_barre'] });
    expect(F.suite(posees, chemin('muscle_up', bases), f({ tenues: () => 5 }))).toBe(null);
  });
  test('la base atteinte : la figure prend le relais tout de suite', () => {
    expect(F.suite(['base:tractions:reps', 'dips_barre_droite'], chemin('muscle_up', bases), f())).toEqual({ passees: ['base:tractions:reps'], etapes: posees, neuves: ['tractions_explosives'] });
    expect(F.suite(['base:tractions:aide'], chemin('front_lever', { tractions: { reps: 1 } }), f({ n: 1 }))).toEqual({ passees: ['base:tractions:aide'], etapes: ['base:tractions:reps'], neuves: ['base:tractions:reps'] });
  });
  test('une tenue jamais faite : le premier jour cherche le max, et la feuille le dit ; déjà faite, ou en reps, rien', () => {
    const cat = { front_lever_groupe: { nom: 'Front lever groupé', mesure: 'temps' }, tractions_explosives: { nom: 'Tractions explosives', mesure: 'reps' } };
    expect(net(F.phraseDuPremierJour(['front_lever_groupe'], cat, () => false))).toBe('Front lever groupé : le premier jour, tu tiens autant que tu peux, proprement, et je règle la suite dessus.');
    expect([F.phraseDuPremierJour(['front_lever_groupe'], cat, () => true), F.phraseDuPremierJour(['tractions_explosives', 'base:tractions:reps'], cat, () => false)]).toEqual([null, null]);
  });
  test('⚠️ DISCRIMINANT — une étape plus haute tenue deux fois fait passer celle d’en dessous, jamais faite ; la carte dit ce qui a été tenu', () => {
    const poitrine = { tractions_poitrine_barre: 2 }, s = F.suite(posees, chemin('muscle_up', Object.assign({}, bases, { tractions_explosives: { reps: 5, tenue: true }, tractions_poitrine_barre: { reps: 5, tenue: true }, dips_barre_droite: { reps: 5, tenue: true } })), f({ tenues: (x) => poitrine[x] || (x === 'dips_barre_droite' ? 2 : 0) }));
    expect(s.passees).toEqual(['tractions_poitrine_barre', 'dips_barre_droite']);
  });
  test('⚠️ DISCRIMINANT — une colonne finie sans suite, ou une base perdue : aucune carte', () => {
    expect(F.suite(posees, chemin('muscle_up', Object.assign({}, bases, { dips_barre_droite: { reps: 5, tenue: true } })), f({ tenues: () => 2 }))).toBe(null);
    expect(F.suite(['base:tractions:reps'], chemin('front_lever', {}, { tractions: 0 }), f())).toBe(null);
    expect(F.suite(['front_lever_groupe'], chemin('front_lever', { tractions: { reps: 2 } }), f({ tenues: () => 0 }))).toBe(null);
  });
  test('⚠️ DISCRIMINANT — une descente essayée un soir ne compte pas comme une étape faite', () => {
    const faits = Object.assign({}, bases, { muscle_up_negatif: { reps: 1 } }), vers = (compte) => M.ouEnEstPourFigure(cat, 'muscle_up', (s) => faits[s] || null, { compte }).chemins[0].etapes.map((e) => e.slug);
    expect(vers(() => false)).toEqual(['tractions_explosives', 'dips_barre_droite']);
    expect(vers()).not.toContain('tractions_explosives');   // le chat, lui, dit ce qui a été fait
  });
  test('« passer à la suite » qui ne peut pas se poser ne retire rien', () => {
    const jambes = semaine().filter((r) => r.id === 'Bas A'), o = { programme: jambes.map((r) => r.id), dossier: 'P', jour: '2026-12-26', entree: {}, dosees: [], cheminDe: (c) => chemin(c, bases), departDe: () => ({}) };
    const r = P.muscles(jambes, {}, { retirer: ['muscle_up'], ajouter: ['muscle_up'] }, f(o));
    expect([r.servis, r.manques.map((m) => m.cause), JSON.stringify(r.routines) === JSON.stringify(jambes)]).toEqual([[], ['seances'], true]);
  });
  test('en sèche, la base suit la même dose : deux séries', () => {
    const v = F.changements(semaine(), chemin('front_lever', { tractions: { reps: 7 } }), f({ n: 7, seche: true }));
    v.seances.forEach((s) => expect(s.voulues.filter((e) => e.exercise_slug === 'tractions')[0].series.length).toBe(2));
  });
});

describe('une figure et un sport principal, choisis ensemble', () => {
  const cat = Object.assign({}, M.indexerExercices(require('./fixtures/catalogue-reel-extrait.json')));
  require('./fixtures/echelles-de-figures.json').forEach((x) => { cat[x.slug] = Object.assign({}, cat[x.slug], x); });
  const vers = (cle) => M.ouEnEstPourFigure(cat, cle, (s) => bases[s] || null, {}).chemins[0];
  const A = window.THAutreSport, reponse = (jours) => A.reponse({ autre_sport: { sport: 'trail', jours, dabord: 'sport', le: '2026-12-26' } });
  const poser = (rts, v) => rts.map((r) => { const s = v.seances.filter((x) => x.routine_id === r.id)[0]; return s ? Object.assign({}, r, { exercices: s.voulues }) : r; });
  const ops = (v) => v.seances.map((s) => s.op);
  const figure = (rts, rang) => F.changements(rts, vers('muscle_up'), f({ catalogue: cat, possible: (s) => !!cat[s], rang, priorites: ['muscle_up'] }));
  const trail = (rts, rang) => A.changements(rts, { sport: reponse([3, 7]), catalogue: cat, protegee: false, priorites: ['muscle_up'], rang, peut: () => true, duree: () => 0 });
  const slugs = (rts) => [].concat(...rts.map((r) => r.exercices.map((e) => e.exercise_slug)));
  const signes = (rts) => rts.map((r) => R.signatureDesExercices(r.exercices));
  test.each([['la figure d’abord', figure, trail, 'muscle:x', 'sport'], ['le sport d’abord', trail, figure, 'sport', 'muscle:x']])('%s : les deux sont servis, et chacun s’arrête sans toucher à l’autre', (_, un, deux, quiUn, quiDeux) => {
    const a = un(semaine(), 1), milieu = poser(semaine(), a), b = deux(milieu, 2), fin = poser(milieu, b);
    expect([a.manque, b.manque, a.seances.length > 0, b.seances.length > 0]).toEqual([null, null, true, true]);
    expect(slugs(fin)).toEqual(expect.arrayContaining(['tractions_explosives', 'dips_barre_droite']));
    const cartes = J.poser(J.poser({}, quiUn, ops(a)), quiDeux, ops(b));
    expect(signes(J.arreter(fin, cartes, quiDeux).routines)).toEqual(signes(milieu));
    const reste = J.arreter(fin, cartes, quiUn);
    expect(signes(reste.routines)).toEqual(signes(poser(semaine(), deux(semaine(), 1))));
    expect(signes(J.arreter(reste.routines, reste.cartes, quiDeux).routines)).toEqual(signes(semaine()));
  });
  test('⚠️ DISCRIMINANT — un programme neuf déjà plein : le renfort ne prend jamais une étape de la figure ni sa base', () => {
    const l = (slug, reps) => ({ exercise_slug: slug, series: 3, reps, groupe_superset: null });
    const rts = [{ nom: 'A', exercices: [l('squat_barre', 5), l('front_lever_groupe', 5), l('tractions', 5), l('curl_barre', 10), l('curl_biceps_haltere', 10)] }, { nom: 'B', exercices: [l('souleve_de_terre_barre', 5), l('front_lever_groupe_avance', 5), l('rowing_barre', 8)] }];
    const jouer = (priorites) => A.programme(rts, { sport: reponse([3, 7]), catalogue: cat, protegee: false, priorites, rang: 1, peut: () => true, duree: (rt) => rt.exercices.length * 60, limite: 60 });
    const deLaFigure = (x) => slugs(x.routines).filter((s) => /^front_lever|^tractions$/.test(s));
    expect(jouer(['front_lever']).poses.length).toBeGreaterThan(0);
    expect(deLaFigure(jouer(['front_lever']))).toEqual(['front_lever_groupe', 'tractions', 'front_lever_groupe_avance']);
    expect(deLaFigure(jouer([])).length).toBeLessThan(3);   // sans cette priorité, ce sont des exercices comme les autres
  });
});
