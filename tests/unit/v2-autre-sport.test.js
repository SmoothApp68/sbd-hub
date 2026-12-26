/**
 * « Un autre sport à côté » (26/12/2026, specs/deltas/2026-12-26-un-autre-sport-a-cote.md) : le sport reconnu, la séance du jour, « Mon sport d'abord » et son inverse.
 */
process.env.TZ = 'Europe/Paris';
['modele', 'semaine', 'palier', 'moteur', 'profil', 'routines', 'deraille', 'equilibres', 'generateur', 'construction', 'construction-par-cibles'].forEach((f) => require('../../v2/js/' + f + '.js'));
const P = require('../../v2/js/priorite.js');
const A = require('../../v2/js/autre-sport.js');
const { THModele: M, THRoutines: R, THMoteur: Mo, THConstruction: C } = globalThis;
const cat = M.indexerExercices(require('./fixtures/catalogue-reel-extrait.json'));

const ligne = (slug, n, reps, plus) => Object.assign({ exercise_slug: slug, groupe_superset: null, repos_cible_s: 120, note: null, zone: null,
  series: Array.from({ length: n }, () => R.enSaisie({ type_serie: 'travail', reps_visees: reps })) }, plus);
const routine = (id, exercices, plus) => Object.assign({ id, nom: id, dossier: 'Prog', jours: null, exercices: R.renumeroter(exercices) }, plus);
const HAUT_A = () => routine('Haut A', [ligne('developpe_couche_barre', 4, 6), ligne('tirage_vertical_large', 3, 10), ligne('curl_barre', 3, 10)]);
const HAUT_B = () => routine('Haut B', [ligne('developpe_couche_barre', 3, 8), ligne('tirage_vertical_large', 4, 10), ligne('curl_barre', 2, 12)]);
const BAS_A = () => routine('Bas A', [ligne('squat_barre', 3, 8), ligne('leg_curl_allonge_machine', 3, 10), ligne('presse_a_cuisses', 3, 10), ligne('extension_jambes', 3, 12)]);
const BAS_B = () => routine('Bas B', [ligne('hip_thrust_barre', 3, 9), ligne('split_squat_bulgare', 3, 10), ligne('leg_curl_assis', 3, 10), ligne('presse_a_cuisses', 2, 12)]);
const PROG = () => [HAUT_A(), BAS_A(), HAUT_B(), BAS_B()].map((r, i) => Object.assign(r, { rang: i + 1 }));
const carte = (o) => ({ autre_sport: Object.assign({ sport: 'trail', jours: [3, 7], dabord: 'muscu', le: '2026-12-26' }, o) });
const sport = (o) => A.reponse(carte(o));
const dites = (r) => r.exercices.map((e) => e.exercise_slug + ' ' + e.series.map((s) => s.reps).join('/') + (e.zone ? ' ' + e.zone : ''));
const poser = (rts, c) => rts.map((r) => { const s = c.seances.find((x) => x.routine_id === r.id); return s ? Object.assign({}, r, { exercices: s.voulues }) : r; });
const faits = (o) => Object.assign({ sport: sport(), catalogue: cat, protegee: false, priorites: [], rang: 1 }, o);

describe('le sport tapé', () => {
  test.each([['Judo', 'judo', 'haut'], ['je fais du judo', 'judo', 'haut'], ['Badmington', 'badminton', 'jambes'], ['jjb', 'JJB', 'haut'], ['Jiu-jitsu brésilien', 'jiu-jitsu brésilien', 'haut'],
    ['boxe thaïlandaise', 'boxe thaïlandaise', 'tout'], ['VTT', 'VTT', 'jambes'], ['tenis', 'tennis', 'jambes'], ['pêche', 'pêche', 'peu'], ['tennis de table', 'tennis de table', 'peu'], ['Escalade en salle', 'escalade', 'haut']])('%s', (t, nom, zone) => {
    expect(A.lire(t)).toEqual({ nom, zone });
  });
  test.each(['capoeira', 'plongée', 'salsa', 'spéléo', '', '  ', '12', '<b>', null])('« %s » : inconnu, jamais deviné', (t) => expect(A.lire(t)).toBeNull());
});

describe('la réponse', () => {
  test('« non », jamais répondu, et les formes qu’on ne sait pas lire', () => {
    expect(A.reponse(null)).toBeNull();
    expect(A.reponse({})).toBeNull();
    expect(A.reponse(carte({ non: true }))).toEqual({ non: true });
    expect(sport({ jours: [] })).toBeNull();
    expect(sport({ sport: 'constructor' })).toBeNull();
    expect(sport({ sport: 'autre', nom: 'capoeira' })).toBeNull();
    expect(sport({ jours: [7, 3, 3, 9, 1.5] }).jours).toEqual([3, 7]);
  });
  test('« Autre » : la réponse de la personne passe devant la liste ; « d’abord » seulement pour les jambes ou tout le corps', () => {
    expect(sport({ sport: 'autre', nom: 'judo' })).toMatchObject({ zone: 'haut', dabord: 'muscu', mots: { nom: 'judo', mon: 'Mon sport', ton: 'ton sport' } });
    expect(sport({ sport: 'autre', nom: 'judo', zone: 'tout', dabord: 'sport' })).toMatchObject({ zone: 'tout', dabord: 'sport' });
    expect(sport({ sport: 'escalade', dabord: 'sport' }).dabord).toBe('muscu');
  });
});

describe('la séance du jour', () => {
  // 2026-12-01 est un mardi : la veille du mercredi.
  const S = (id, j) => ({ routine_id: id, debut: new Date(2026, 11, j, 18).toISOString() });
  const jour = (j) => '2026-12-' + String(j).padStart(2, '0');
  const quoi = (seances, j, o) => {
    const rts = (o && o.routines) || PROG(), suite = R.routineSuivante(rts, seances, ['Prog']);
    const x = A.seanceDuJour(rts, Object.assign({ sport: sport(), catalogue: cat, jour: jour(j), suivante: suite.routine.id, seances }, o && o.f));
    return x && [x.routine.id, x.attend && x.attend.id, x.cause];
  };
  test('la veille et le jour même : la séance de jambes attend ; les autres jours, elle se fait', () => {
    expect(quoi([S('Haut A', 7)], 8)).toEqual(['Haut B', 'Bas A', 'demain']);
    expect(quoi([S('Haut A', 7)], 9)).toEqual(['Haut B', 'Bas A', 'aujourdhui']);
    expect(quoi([S('Haut A', 7)], 10)).toEqual(['Bas A', null, null]);
  });
  test('⚠️ une fois, pas deux, et la séance décalée ne se perd pas', () => {
    expect(quoi([S('Haut A', 7), S('Haut B', 8)], 9)).toEqual(['Bas A', null, null]);
    expect(quoi([S('Haut A', 7), S('Haut B', 8), S('Bas A', 10)], 14)).toEqual(['Bas B', null, null]);
  });
  test('la même zone chargée hier : un jour de plus', () => {
    expect(quoi([S('Bas B', 1), S('Haut A', 2), S('Haut B', 3), S('Bas A', 10)], 11)[0]).toBe('Haut A');
    expect(quoi([S('Haut A', 3), S('Haut B', 4), S('Bas A', 10)], 11)).toEqual(['Haut A', 'Bas B', 'hier']);
  });
  test('la séance du jour est faite : la suivante, sans rien décaler', () => expect(quoi([S('Haut A', 8)], 8)).toEqual(['Bas A', null, null]));
  test('ne joue pas : « ça change », quatre jours, rien de fatigué, des jours prévus, que des séances de jambes', () => {
    const f = (o) => quoi([S('Haut A', 7)], 8, { f: { sport: sport(o) } });
    expect([f({ jours: 'change' }), f({ jours: [1, 3, 5, 7] }), f({ sport: 'autre', nom: 'yoga' })]).toEqual([null, null, null]);
    expect(quoi([S('Haut A', 7)], 8, { routines: PROG().map((r, i) => Object.assign(r, { jours: [i + 1] })) })).toBeNull();
    expect(quoi([S('Bas A', 7)], 8, { routines: [BAS_A(), BAS_B()] })).toBeNull();
    expect(quoi([S('Haut A', 7)], 8, { f: { sport: { non: true } } })).toBeNull();
  });
  test('l’escalade : le haut du corps attend', () => expect(quoi([S('Haut A', 1), S('Bas A', 3), S('Haut B', 5), S('Bas B', 7)], 8, { f: { sport: sport({ sport: 'escalade' }) } })).toEqual(['Bas A', 'Haut A', 'demain']));
  test('⚠️ une séance que la personne ne fait jamais ne revient pas à chaque fois', () => {
    const rts = PROG().concat(routine('Jamais', [ligne('curl_barre', 3, 10)], { rang: 5 })), faites = ['Haut A', 'Bas A', 'Haut B', 'Bas B', 'Haut A', 'Bas A'].map((id, i) => S(id, 1 + 2 * i));
    expect(quoi(faites, 14, { routines: rts })[0]).toBe('Haut B');
    expect(quoi(faites.concat(S('Haut B', 13), S('Bas B', 15)), 17, { routines: rts })[0]).toBe('Jamais');   // à sa place dans l'ordre, comme avant
  });
  test('⚠️ douze semaines, tous les emplois du temps : au moins deux fois moins de jambes près du sport, jamais deux jours de suite de plus, et toujours des séances de jambes', () => {
    const tous = [...Array(128).keys()].map((m) => [...Array(7).keys()].filter((i) => (m >> i) & 1));
    const rts = PROG(), bas = ['Bas A', 'Bas B'];
    let avant = 0, apres = 0, mini = 99, suite = 0;
    tous.filter((x) => x.length === 4).forEach((jours) => tous.filter((x) => x.length >= 1 && x.length <= 3).filter((_, i) => i % 7 === 0).forEach((sp) => {
      const s = sport({ jours: sp.map((x) => x + 1) }), pres = (d) => sp.includes(d % 7) || sp.includes((d + 1) % 7);
      [false, true].forEach((avec) => {
        const faites = []; let n = 0;
        for (let d = 0; d < 84; d++) {
          if (!jours.includes(d % 7)) continue;
          const dt = new Date(2026, 8, 7 + d, 18), suivante = R.routineSuivante(rts, faites, ['Prog']).routine.id;
          const x = avec ? A.seanceDuJour(rts, { sport: s, catalogue: cat, jour: Mo.jourCivil(dt), suivante, seances: faites }) : null, id = x ? x.routine.id : suivante;
          if (bas.includes(id)) { n++; if (pres(d)) avec ? apres++ : avant++; if (avec && faites.length && bas.includes(faites[faites.length - 1].routine_id) && d - faites[faites.length - 1].d === 1) suite++; }
          faites.push({ routine_id: id, debut: dt.toISOString(), d });
        }
        if (avec) mini = Math.min(mini, n);
      });
    }));
    expect(apres / avant).toBeLessThan(0.55);
    expect(mini).toBeGreaterThanOrEqual(18);
    expect(suite).toBe(0);
  });
});

describe('les jours à préférer', () => {
  test('mercredi et dimanche : vendredi, puis lundi et jeudi ; mardi et samedi sont la veille', () => {
    expect(A.joursPourLaMuscu([3, 7])).toEqual({ mieux: [5], vont: [1, 4], veille: [2, 6] });
    expect(A.phraseDesJours(sport())).toBe('Le meilleur jour\u00a0: vendredi. Lundi et jeudi vont aussi. Mardi et samedi, c’est la veille de ton trail.');
  });
  test('tous les jours, un jour sur deux, « ça change » : la phrase ne ment pas', () => {
    expect(A.phraseDesJours(sport({ jours: [1, 2, 3, 4, 5, 6, 7] }))).toMatch(/toute la semaine/);
    expect(A.phraseDesJours(sport({ jours: [1, 3, 5] }))).toBe('Le meilleur jour\u00a0: samedi va.'.replace(' va.', '.') + ' Mardi, jeudi et dimanche, c’est la veille de ton trail.');
    expect(A.phraseDesJours(sport({ jours: 'change' }))).toMatch(/la veille, quand tu la connais/);
  });
});

describe('« Mon trail d’abord »', () => {
  test('gros mouvements : mêmes séries, 5 ou 6 reps ; petits exercices en moins, un tiers au plus ; le haut intact', () => {
    const rts = PROG(), c = A.changements(rts, faits()), apres = poser(rts, c);
    expect([c.manque, c.avant, c.apres, c.seances.map((s) => s.routine_id)]).toEqual([null, 23, 17, ['Bas A', 'Bas B']]);
    expect(dites(apres[1])).toEqual(['squat_barre 5/5/5', 'leg_curl_allonge_machine 10/10/10', 'presse_a_cuisses 5/5/5']);
    expect(dites(apres[3])).toEqual(['hip_thrust_barre 9/9/9', 'split_squat_bulgare 6/6/6', 'presse_a_cuisses 5/5']);
    expect(A.phraseDeLaFeuille(c, sport())).toBe('Deux séances changent\u00a0: plus lourd, 17 séries de jambes par semaine au lieu de 23. Le coach recalcule tes charges.');
  });
  test('⚠️ le dernier leg curl reste, même avec un soulevé qui travaille les ischios', () => {
    const bas = (id, curl) => routine(id, [ligne('souleve_de_terre_barre', 3, 8), ligne('presse_a_cuisses', 3, 9), ligne('extension_jambes', 3, 12), ligne(curl, 2, 12)]);
    const slugs = (rts) => [].concat(...poser(rts, A.changements(rts, faits())).map((r) => r.exercices.map((e) => e.exercise_slug))).filter((x) => /leg_curl/.test(x));
    expect(slugs([bas('a', 'leg_curl_assis'), bas('b', 'leg_curl_allonge_machine')])).toEqual(['leg_curl_assis']);
    expect(slugs([bas('a', 'leg_curl_assis')])).toEqual(['leg_curl_assis']);
  });
  test('débutant, 65 ans et plus : rien ; pas de jambes : rien ; déjà fait : rien', () => {
    expect(A.changements(PROG(), faits({ protegee: true }))).toMatchObject({ manque: 'protegee', seances: [] });
    expect(A.changements([HAUT_A()], faits())).toMatchObject({ manque: 'seances', seances: [] });
    const rts = PROG(), une = poser(rts, A.changements(rts, faits()));
    expect(A.changements(une, faits()).seances.every((s) => !s.op.reps.length)).toBe(true);
  });
  test('un muscle en priorité garde ses exercices et ses reps', () => {
    const rts = PROG(), apres = poser(rts, A.changements(rts, faits({ priorites: ['quadriceps'] })));
    expect(dites(apres[1]).filter((x) => /squat|presse|extension/.test(x))).toEqual(dites(rts[1]).filter((x) => /squat|presse|extension/.test(x)));
  });
  test('la zone de la ligne suit ; sans charge, les reps restent ; jamais plus de reps', () => {
    const rts = [routine('x', [ligne('squat_barre', 4, 8, { zone: 'mix' }), ligne('squat_poids_du_corps', 3, 15), ligne('souleve_de_terre_barre', 3, 3, { zone: 'lourd' })])];
    expect(dites(poser(rts, A.changements(rts, faits()))[0])).toEqual(['squat_barre 5/5/5/5 lourd', 'squat_poids_du_corps 15/15/15', 'souleve_de_terre_barre 3/3/3 lourd']);
  });
  test('⚠️ sur les programmes du coach : un tiers au plus, trois exercices, chaque muscle garde le sien, et « Arrêter » rend tout', () => {
    const structureDe = (rt) => Mo.structureDeRoutine(rt.exercices.map((l) => ({ exercise_slug: l.exercise_slug, series: Array.from({ length: l.series + (l.reculs || 0) }, () => ({ type: 'travail' })) })), cat);
    let vus = 0;
    ['muscle', 'force', 'les_deux', 'forme', 'calisthenie'].forEach((objectif) => [2, 3, 4, 5].forEach((jours) => {
      const p = C.construireLeProgramme(cat, { jours, objectif, materiel: 'salle_complete', anciennete: '3_5_ans', plus65: null, faits: {}, priorites: [], ecartes: [], cible: 60 }, { cible: 60, priorites: [], catalogue: cat, refusPaires: [], structureDe });
      const rts = (p.routines || p).map((rt, i) => routine('r' + i, rt.exercices.map((l) => ligne(l.exercise_slug, l.series, l.reps_cible || l.reps || 10, { zone: l.zone || null }))));
      const c = A.changements(rts, faits()), apres = poser(rts, c), direct = (l, m) => l.some((r) => r.exercices.some((e) => cat[e.exercise_slug].muscles_primaires.includes(m)));
      expect(c.apres).toBeGreaterThanOrEqual(c.avant * 2 / 3 - 0.02);
      apres.forEach((r, i) => expect(r.exercices.length).toBeGreaterThanOrEqual(Math.min(3, rts[i].exercices.length)));
      ['quadriceps', 'ischio_jambiers', 'fessiers'].forEach((m) => expect(direct(apres, m)).toBe(direct(rts, m)));
      expect(P.defaire(apres, c.seances.map((s) => s.op), []).routines.map((r) => R.signatureDesExercices(r.exercices))).toEqual(rts.map((r) => R.signatureDesExercices(r.exercices)));
      if (c.seances.length) vus++;
    }));
    expect(vus).toBeGreaterThan(10);
  });
});

describe('« Arrêter », avec ce qui a bougé depuis', () => {
  const sig = (l) => l.map((r) => R.signatureDesExercices(r.exercices));
  const pose = (rts) => { const c = A.changements(rts, faits()); return { apres: poser(rts, c), ops: c.seances.map((s) => s.op) }; };
  const change = (rts, id, slug, f) => rts.map((r) => (r.id !== id ? r : Object.assign({}, r, { exercices: r.exercices.map((e) => (e.exercise_slug === slug ? f(e) : e)) })));
  test('les reps changées par la personne restent ; une série ajoutée revient avec les autres', () => {
    const { apres, ops } = pose(PROG());
    const siennes = change(change(apres, 'Bas A', 'squat_barre', (e) => Object.assign({}, e, { series: e.series.map((s) => Object.assign({}, s, { reps: 4 })) })),
      'Bas B', 'split_squat_bulgare', (e) => Object.assign({}, e, { series: e.series.concat(Object.assign({}, e.series[0])) }));
    const r = P.defaire(siennes, ops, []).routines;
    expect(dites(r[1])[0]).toBe('squat_barre 4/4/4');
    expect(dites(r[3])[1]).toBe('split_squat_bulgare 10/10/10/10');
    expect(dites(r[1])[3]).toBe('extension_jambes 12/12/12');
  });
  test('⚠️ une priorité posée après a remis l’exercice retiré : rien ne se perd, dans les deux ordres', () => {
    const rts = PROG(), { apres, ops } = pose(rts);
    const muscle = { r: 'Bas A', o: 2, plus: ['extension_jambes'], avant: [], monte: [], moins: [] };
    const avecMuscle = apres.map((r) => (r.id === 'Bas A' ? Object.assign({}, r, { exercices: R.renumeroter(r.exercices.concat(ligne('extension_jambes', 2, 12))) }) : r));
    const d = P.defaire(avecMuscle, ops, [muscle]);
    expect(sig(P.defaire(d.routines, d.autres, []).routines)).toEqual(sig(rts));
    const e = P.defaire(avecMuscle, [muscle], ops);
    expect(sig(P.defaire(e.routines, e.autres, []).routines)).toEqual(sig(rts));
  });
  test('⚠️ une priorité a raccourci un exercice, le sport l’a retiré : arrêtés dans les deux ordres, toutes ses séries reviennent', () => {
    const rts = PROG(), cinq = change(rts, 'Bas B', 'leg_curl_assis', (e) => Object.assign({}, e, { series: ligne('leg_curl_assis', 5, 10).series }));
    const retirees = [4, 3, 2].map((i) => ({ i, e: { type_serie: 'travail', reps: 10 } }));
    const muscle = { r: 'Bas B', o: 1, plus: [], avant: [], monte: [], moins: [{ s: 'leg_curl_assis', de: 5, a: 2, series: retirees }] };
    const court = change(cinq, 'Bas B', 'leg_curl_assis', (e) => Object.assign({}, e, { series: e.series.slice(0, 2) }));
    const c = A.changements(court, faits({ rang: 2 })), ops = c.seances.map((x) => x.op), apres = poser(court, c);
    expect(dites(apres[3]).join()).not.toMatch(/leg_curl_assis/);
    [[[muscle], ops], [ops, [muscle]]].forEach(([d, reste]) => { const x = P.defaire(apres, d, reste); expect(sig(P.defaire(x.routines, x.autres, []).routines)).toEqual(sig(cinq)); });
  });
  test('une série de plus posée après par un muscle : le compte tient dans les deux ordres', () => {
    const rts = PROG(), { apres, ops } = pose(rts), muscle = { r: 'Bas A', o: 2, plus: [], avant: [], monte: [{ s: 'squat_barre', de: 3, a: 4 }], moins: [] };
    const avec = change(apres, 'Bas A', 'squat_barre', (e) => Object.assign({}, e, { series: e.series.concat(Object.assign({}, e.series[2])) }));
    [[ops, [muscle]], [[muscle], ops]].forEach(([d, reste]) => { const x = P.defaire(avec, d, reste); expect(sig(P.defaire(x.routines, x.autres, []).routines)).toEqual(sig(rts)); });
  });
});

describe('les journaux ensemble', () => {
  test('joindre et séparer rendent à chacun les siens ; une séance réécrite sort du journal du sport, sans toucher « Ta priorité »', () => {
    const cartes = carte({ dabord: 'sport', ops: [{ r: 'a', o: 1 }, { r: 'b', o: 1 }] }), j = P.joindre([{ r: 'a', o: 2 }], cartes);
    expect(j.ops).toHaveLength(3);
    expect(P.rangSuivant(j.ops, {})).toBe(3);
    expect(j.separer(j.ops)).toEqual({ tractions: [{ r: 'a', o: 2 }], autres: { autre_sport: [{ r: 'a', o: 1 }, { r: 'b', o: 1 }] } });
    const apres = P.sansLesSeances(cartes, ['a'], '2026-12-27');
    expect(apres.autre_sport.ops).toEqual([{ r: 'b', o: 1 }]);
    expect(apres.autre_sport.jours).toEqual([3, 7]);
    expect(apres.ta_priorite).toBeUndefined();
    expect(P.sansLesSeances(carte(), null, '2026-12-27').autre_sport.ops).toBeUndefined();
  });
});
