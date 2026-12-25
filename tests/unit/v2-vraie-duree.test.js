/** @jest-environment node */
//
// 23/12/2026 (MOTEUR §9.18, delta « la vraie durée ») — LA DURÉE ANNONCÉE LIT LES DERNIÈRES SÉANCES : le temps par série mesuré remplace les 60 s
// par défaut, dans le texte ET dans la coupe que la personne demande. Sur 79 vraies séances, l'app annonçait 73 minutes pour 87 faites.

process.env.TZ = 'Europe/Paris';
const fs = require('fs');
const path = require('path');
const vm = require('vm');
['modele', 'poids', 'profil', 'palier', 'periode', 'semaine', 'moteur', 'bilan', 'routines', 'equilibres', 'generateur', 'faits', 'construction', 'construction-par-cibles']
  .forEach((f) => require('../../v2/js/' + f + '.js'));
const M = global.THMoteur, F = global.THFaits, T = global.THCibles, Mo = global.THModele;
const APP = fs.readFileSync(path.join(__dirname, '../../v2/js/app.js'), 'utf8');
const sp = (t) => String(t).replace(/[\u00a0\u202f]/g, ' ');

const fiche = (slug, prim, sec, mesure) => ({ slug, nom: slug, mesure: mesure || 'charge_reps', equipement: 'machine', muscles_primaires: prim, muscles_secondaires: sec || [], muscles_stabilisateurs: [] });
const CAT = {
  presse: fiche('presse', ['quadriceps'], ['fessiers', 'ischio_jambiers']), poulie: fiche('poulie', ['pectoraux'], ['triceps']),
  mollets: fiche('mollets', ['mollets']), curl: fiche('curl', ['biceps']), planche: fiche('planche', ['abdominaux'], [], 'duree')
};
const ligne = (slug, n, repos, plus) => Object.assign({ id: 'l-' + slug, exercise_slug: slug, repos_cible_s: repos, groupe_superset: null,
  series: Array.from({ length: n }, () => ({ type_serie: 'travail', reps: 10 })) }, plus || {});
const ROUTINE = { id: 'r1', nom: 'Bas', exercices: [ligne('presse', 4, 120), ligne('poulie', 4, 90), ligne('mollets', 4, 60), ligne('curl', 4, 60)] };
const MAINTENANT = new Date('2026-12-23T18:00:00+01:00');
// Une séance il y a `j` jours : `n` séries par exercice, `trop` secondes au-delà du repos prévu entre deux séries.
const seance = (j, trop, o) => {
  const debut = new Date(MAINTENANT.getTime() - j * 86400000);
  const x = Object.assign({ routine: ROUTINE, plus: {}, serie: {} }, o || {});
  let t = debut.getTime();
  const series = [];
  x.routine.exercices.forEach((e) => e.series.forEach((_, i) => {
    t += (i ? (e.repos_cible_s || 0) + trop : 240) * 1000;
    series.push(Object.assign({ id: 's' + j + e.exercise_slug + i, session_id: 'k' + j, exercise_slug: e.exercise_slug, type_serie: 'travail', reps: 10, charge_kg: 50, validee_a: new Date(t).toISOString() }, x.serie));
  }));
  return { s: Object.assign({ id: 'k' + j, routine_id: x.routine.id, debut: debut.toISOString(), fin: new Date(t).toISOString(), gestes: [] }, x.plus), series };
};
const mesure = (liste, o) => {
  const par = {}; liste.forEach((x) => { par[x.s.id] = x.series; });
  return F.creer({}).tempsParSerie({ seances: liste.map((x) => x.s), seriesDe: (id) => par[id], catalogue: CAT },
    Object.assign({ routines: [ROUTINE], allegees: [], maintenant: MAINTENANT }, o || {}));
};
const cinq = (trop, o) => [2, 5, 9, 12, 16].map((j) => seance(j, trop, o));

describe('la mesure : le temps entre deux séries, au-delà du repos prévu', () => {
  test('cinq séances à 95 s au-delà du repos : 95 s par série', () => {
    expect(mesure(cinq(95))).toBe(95);
  });
  test('quatre séances, ou moins de vingt écarts : rien, l’estimation générale reste', () => {
    expect(mesure(cinq(95).slice(0, 4))).toBeNull();
    const courte = { id: 'r1', nom: 'x', exercices: [ligne('curl', 4, 60)] };
    expect(mesure(cinq(95, { routine: courte }))).toBeNull();
  });
  test('bornée de 45 à 150 s, et une pause ne compte que pour 5 minutes', () => {
    expect(mesure(cinq(10))).toBe(45);
    expect(mesure(cinq(280))).toBe(150);
    const l = cinq(60);
    l[0].series.slice(1).forEach((s) => { s.validee_a = new Date(Date.parse(s.validee_a) + 40 * 60000).toISOString(); });   // 40 minutes d'arrêt après la première série
    expect(mesure(l)).toBe(Math.round((59 * 60 + 300) / 60));
  });
  test('les huit dernières séances seulement, sur huit semaines', () => {
    const recentes = [1, 3, 5, 7, 9, 11, 13, 15].map((j) => seance(j, 70)), anciennes = [20, 25, 30].map((j) => seance(j, 140));
    expect(mesure(recentes.concat(anciennes))).toBe(70);
    expect(mesure([60, 65, 70, 75, 80].map((j) => seance(j, 95)))).toBeNull();
  });
  test('ne comptent pas : semaine allégée, « J’ai peu de temps », superset, série sans heure, routine disparue, séance ouverte', () => {
    expect(mesure(cinq(95), { allegees: [{ debut: '2026-12-01', fin: '2026-12-22' }] })).toBeNull();
    expect(mesure(cinq(95, { plus: { gestes: [{ geste: 'raccourci' }] } }))).toBeNull();
    expect(mesure(cinq(95, { serie: { groupe_superset: 1 } }))).toBeNull();
    expect(mesure(cinq(95, { serie: { validee_a: null } }))).toBeNull();
    expect(mesure(cinq(95), { routines: [] })).toBeNull();
    expect(mesure(cinq(95, { plus: { fin: null } }))).toBeNull();
  });
});

describe('la durée et la coupe lisent la même mesure', () => {
  const S = M.structureDeRoutine(ROUTINE.exercices, CAT);
  test('la durée : les séries de travail seulement ; sans mesure, rien ne change', () => {
    expect(M.dureeEstimee(S, 95) - M.dureeEstimee(S)).toBe(16 * 35);
    expect(M.dureeEstimee(S, null)).toBe(M.dureeEstimee(S));
    const chauffe = S.map((e) => Object.assign({}, e, { ch: 3, tr: 0 }));
    expect(M.dureeEstimee(chauffe, 95)).toBe(M.dureeEstimee(chauffe));
  });
  test('le texte dit d’où elle vient, à la place de « (estimation) »', () => {
    expect(sp(M.texteDureeEstimee(5100, true))).toBe('Environ 85 min, d’après tes dernières séances');
    expect(sp(M.texteDureeEstimee(5100))).toBe('Environ 85 min (estimation)');
  });
  test('⚠️ DISCRIMINANT — « tenir en 40 min » tient en 40 vraies minutes ; avec l’estimation générale, elle en durait plus', () => {
    const avant = M.raccourcirRoutine(S, 40, []), apres = M.raccourcirRoutine(S, 40, [], { parSerie: 95 });
    expect(avant.tient).toBe(true);
    expect(M.dureeEstimee(avant.exercices, 95)).toBeGreaterThan(40 * 60);
    expect(apres.tient).toBe(true);
    expect(M.dureeEstimee(apres.exercices, 95)).toBeLessThanOrEqual(40 * 60);
    expect(apres.duree_s).toBe(M.dureeEstimee(apres.exercices, 95));
  });
});

describe('la coupe se juge sur la semaine : le repère de 4 séries par muscle', () => {
  const PLANCHER = Mo.PLANCHER_DE_SERIES;
  const S = (l) => M.structureDeRoutine(l, CAT);
  const jour = S([ligne('presse', 4, 120), ligne('mollets', 4, 60), ligne('curl', 4, 60)]);
  const minutes = (s) => M.dureeEstimee(s) / 60;
  const couper = (semaine, rang, cible, faites) => {
    const lignes = semaine.map((x, i) => T.lignesDeLaStructure(x, i === rang ? faites : null));
    return M.raccourcirRoutine(semaine[rang], cible, [], Object.assign({ sansRepos: true }, T.gardienDeLaSemaine(lignes, rang, CAT, []))).exercices.map((e) => e.tr);
  };
  test('⚠️ DISCRIMINANT — les mollets n’ont que cette séance, les biceps en ont une autre : la série part des biceps', () => {
    const bas = S([ligne('presse', 4, 120), ligne('curl', 4, 60), ligne('mollets', 4, 60)]), cible = minutes(bas) - 2;   // une série de trop
    expect(M.raccourcirRoutine(bas, cible, [], { sansRepos: true }).exercices.map((e) => e.tr)).toEqual([4, 4, 3]);        // la séance seule : la dernière
    expect(couper([bas, S([ligne('curl', 4, 60)])], 0, cible)).toEqual([4, 3, 4]);
    expect(couper([bas, S([ligne('mollets', 4, 60)])], 0, cible)).toEqual([4, 4, 3]);
  });
  test('pendant la séance, les séries déjà faites comptent dans la semaine', () => {
    const degat = (faites) => T.gardienDeLaSemaine([T.lignesDeLaStructure(S([ligne('mollets', 3, 60)]), faites)], 0, CAT, []).degat(0, 2);
    expect([degat([{ slug: 'mollets', n: 2 }]), degat(null)]).toEqual([0, 1]);   // 2 faites + 2 = 4 ; sans elles, 2
  });
  test('une coupe notée compte pour la suivante', () => {
    const g = T.gardienDeLaSemaine([T.lignesDeLaStructure(S([ligne('curl', 3, 60), ligne('curl', 2, 60)]))], 0, CAT, []);
    expect(g.degat(1, 1)).toBe(0);   // 5 → 4
    g.noter(0, 2);
    expect(g.degat(1, 1)).toBe(1);   // 4 → 3
  });
  test('les reculs comptent, sur la même ligne : les retirer se juge comme retirer une série', () => {
    const l = T.lignesDeLaStructure([{ slug: 'curl', tr: 3, rec: 2 }], [{ slug: 'mollets', n: 0 }]);
    expect(l.exercices).toEqual([{ exercise_slug: 'curl', series: 3, reculs: 2 }]);
    const g = T.gardienDeLaSemaine([l], 0, CAT, []);
    expect(g.degat(0, 3, 1)).toBe(0);   // 5 → 4
    expect(g.degat(0, 3, 0)).toBe(1);   // 5 → 3
  });
  const coupe = (tr) => jour.map((e) => Object.assign({}, e, { tr }));
  test('un muscle passe sous le repère : la phrase le nomme, avec le nombre lu à sa source', () => {
    const g = T.groupesSousLePlancher([jour], 0, coupe(3), CAT);
    expect(g).toEqual(['quadriceps', 'biceps', 'mollets']);
    expect(T.phraseDeLaCoupe(['mollets', 'biceps'])).toBe('Avec cette coupe, ta semaine compte moins de ' + PLANCHER + ' séries pour les mollets et les biceps.');
    expect(T.phraseDeLaCoupe(['dos'])).toBe('Avec cette coupe, ta semaine compte moins de ' + PLANCHER + ' séries pour le dos.');
  });
  test('entre le repère et la plage, ou déjà dessous avant la coupe : rien', () => {
    const bras = S([ligne('mollets', 4, 60), ligne('curl', 4, 60)]);
    expect(T.phraseDeLaCoupe(T.groupesSousLePlancher([bras, bras], 0, bras.map((e) => Object.assign({}, e, { tr: 2 })), CAT))).toBeNull();     // 8 → 6
    const peu = S([ligne('mollets', 3, 60)]);
    expect(T.phraseDeLaCoupe(T.groupesSousLePlancher([peu], 0, peu.map((e) => Object.assign({}, e, { tr: 2 })), CAT))).toBeNull();   // 3 → 2
  });
  test('la carte la porte, et rien d’autre ne change', () => {
    const carte = (x) => M.carteRaccourcir(jour, { exercices: jour, tient: true, duree_s: 0 }, 45, null, false, x).semaine;
    expect([carte('x'), carte(undefined)]).toEqual(['x', null]);
  });
});

describe('l’écran : ce qui lit la mesure, et ce qui garde l’estimation générale (app.js)', () => {
  const corps = (nom) => { const i = APP.indexOf('  function ' + nom + '('); return APP.slice(i, APP.indexOf('\n  }\n', i)); };
  const bac = (ps, profil, allegee) => {
    const ctx = { Moteur: M, profil: profil || null, catalogueIndexe: () => CAT, avecLesAjoutsDeLaSemaine: (r) => ({ routine: r }), chauffesPrevuesDeLaRoutine: () => [], seriesGardeesAuRetour: () => [],
      semaineAllegeeEnCours: () => !!allegee, parSerieDeLaPersonne: () => ps, r: ROUTINE };
    vm.createContext(ctx);
    ['ciblesPlusCourtes', 'structureDeLaRoutine', 'structureDuJour', 'tempsDeLaRoutine'].forEach((n) => vm.runInContext(corps(n) + '\n  }', ctx));
    return vm.runInContext('tempsDeLaRoutine(r)', ctx);
  };
  test('l’accueil et la feuille disent la durée mesurée ; les choix proposés aussi', () => {
    expect(sp(bac(null).texte)).toMatch(/\(estimation\)$/);
    expect(sp(bac(150).texte)).toMatch(/, d’après tes dernières séances$/);
    expect(bac(150).duree_s).toBeGreaterThan(bac(null).duree_s);
    expect(bac(null).peuDeTemps).toBe(false);
    expect(bac(150).peuDeTemps).toBe(true);
  });
  test('⚠️ DISCRIMINANT — l’ouverture d’office et l’ambre ne bougent pas : la mesure n’ouvre aucune carte', () => {
    const p = (t) => ({ temps_reponse: t, duree_seance_min: 60, intention: 'progresser' });
    ['moins', 'varie'].forEach((t) => {
      const sans = bac(null, p(t)), avec = bac(150, p(t));
      expect([avec.ouvrir, avec.ambre]).toEqual([sans.ouvrir, sans.ambre]);
    });
  });
  test('la phrase et le gardien : une routine du programme ; la phrase, un but dont la fiche porte `programme.volume`', () => {
    const jour = { id: 'r1', exercices: [ligne('mollets', 4, 60)] }, S = M.structureDeRoutine(jour.exercices, CAT);
    const bacS = (objectif) => {
      const ctx = { racine: { THCibles: T }, Modele: Mo, Profil: global.THProfil, Generateur: require('../../v2/js/generateur.js'), profil: { objectif }, routinesDuProgramme: () => ({ routines: [jour] }), parSerieDeLaPersonne: () => 95,
        Moteur: M, S, coupe: S.map((e) => Object.assign({}, e, { tr: 2 })), CAT };
      vm.createContext(ctx);
      ['semaineDeLaCoupe', 'optionsDeLaCoupe', 'phraseDeLaSemaineCoupee'].forEach((n) => vm.runInContext(corps(n) + '\n  }', ctx));
      return (code) => vm.runInContext(code, ctx);
    };
    const dire = (o, id) => bacS(o)("phraseDeLaSemaineCoupee(semaineDeLaCoupe('" + id + "', S, CAT), coupe, CAT)");
    Object.keys(Mo.SPECIALITES).forEach((o) => {
      expect([o, dire(o, 'r1') !== null]).toEqual([o, !!Mo.specialiteDe(o).programme.volume]);
    });
    expect(dire('muscle', 'ailleurs')).toBeNull();
    expect(Object.keys(bacS('force')("optionsDeLaCoupe(semaineDeLaCoupe('r1', S, CAT), [], [], CAT)")).sort()).toEqual(['degat', 'noter', 'opposes', 'parSerie', 'sansSuperset', 'separation']);
    const enRoute = (f) => bacS('force')("optionsDeLaCoupe(semaineDeLaCoupe('r1', S, CAT), " + f + ", [], CAT).degat(0, 3)");
    expect([enRoute('null'), enRoute("[{ slug: 'mollets', n: 1 }]")]).toEqual([1, 0]);
    expect(bacS('force')("JSON.stringify(optionsDeLaCoupe(semaineDeLaCoupe('ailleurs', S, CAT), [], [], CAT))")).toBe('{"parSerie":95,"sansSuperset":false}');
  });
  test('le temps restant ne dit rien de la semaine : une séance écourtée en route n’est pas « trop bas »', () => {
    expect(corps('rendreFeuilleTempsRestantApp')).not.toMatch(/phraseDeLaSemaineCoupee/);
  });
  // 23/12/2026 (soir) — la CRÉATION du programme la lit désormais, et seulement quand la personne a une limite de temps ; les fichiers de construction la reçoivent, ils ne la calculent pas.
  test('les cartes d’équilibre et la décharge ne lisent pas la mesure ; la construction la reçoit, seulement avec une limite de temps', () => {
    ['construction.js', 'construction-par-cibles.js', 'generateur.js', 'equilibres.js', 'deraille.js'].forEach((f) => {
      expect(fs.readFileSync(path.join(__dirname, '../../v2/js', f), 'utf8')).not.toMatch(/tempsParSerie/);
    });
    ['equilibres.js', 'deraille.js'].forEach((f) => expect(fs.readFileSync(path.join(__dirname, '../../v2/js', f), 'utf8')).not.toMatch(/parSerie/));
    expect(corps('parSerieDeConstruction')).toMatch(/cibleDuProgrammeConstruit\(\) !== null \? parSerieDeLaPersonne\(\) : null/);
    expect(corps('parSerieDeLaPersonne')).toMatch(/if \(semaineAllegeeEnCours\(\)\) return null;/);
  });
});
