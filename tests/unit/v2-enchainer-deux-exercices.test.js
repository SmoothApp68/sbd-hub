/** @jest-environment node */
//
// 25/12/2026 — ENCHAÎNER DEUX EXERCICES : quand le temps manque, les muscles opposés d'abord, puis deux petits exercices sans rapport ; jamais deux exercices qui se gênent, jamais une
// barre lourde, jamais un mouvement en priorité ; « Non », un débutant et 65 ans et plus sans « Oui » : aucune paire du coach. Le vrai catalogue, les cinq buts.

process.env.TZ = 'Europe/Paris';
const ROWS = require('./fixtures/catalogue-reel-extrait.json');
['modele', 'semaine', 'palier', 'moteur', 'profil', 'routines', 'equilibres', 'generateur', 'construction', 'construction-par-cibles'].forEach((f) => require('../../v2/js/' + f + '.js'));
const { THGenerateur: G, THConstruction: C, THMoteur: Mo, THRoutines: R, THModele: M } = globalThis;
const cat = M.indexerExercices(ROWS);

const structureDe = (rt) => {
  const st = R.routineDeduite({ nom: rt.nom, exercices: rt.exercices.map((l) => Object.assign({}, l, { chauffes: 2, groupe_superset: l.groupe_superset || null })) },
    { exercices: ROWS, routines: [], existants: [] });
  return Mo.structureDeRoutine(R.renumeroter(st.exercices.map((e) => ({ id: null, exercise_slug: e.exercise_slug, series: e.series.map(R.enSaisie),
    repos_cible_s: e.repos_cible_s, groupe_superset: e.groupe_superset, note: null, zone: e.zone || null }))), cat);
};
const construire = (x, cible) => {
  const e = Object.assign({ materiel: 'salle_complete', anciennete: '3_a_5_ans', plus65: null, faits: {}, priorites: [], ecartes: [], reglage: 'standard', sexe: 'homme', supersets: null, refus_stables: [] }, x);
  return C.construireAvecFaits(cat, e, { cible, declaree: cible, priorites: e.priorites, supersets: e.supersets, refusStables: e.refus_stables, catalogue: cat, refusPaires: [], structureDe, Generateur: G, Moteur: Mo });
};
const muscles = (slug, ...cles) => [].concat(...cles.map((c) => (cat[slug] || {})['muscles_' + c] || []));
const tousLesCas = (plus) => [].concat(...['force', 'les_deux', 'muscle', 'forme'].map((objectif) => [].concat(...[2, 3, 4, 5].map((jours) => [30, 45, 60].map((cible) =>
  Object.assign({ objectif, jours, cible }, construire(Object.assign({ objectif, jours }, plus), cible)))))));

describe('le programme d\'une personne qui n\'a pas répondu et dont le temps est court', () => {
  const cas = tousLesCas();
  const paires = [].concat(...cas.map((c) => c.paires.map((p) => Object.assign({ c }, p))));
  const seanceDe = (p) => p.c.routines.filter((r) => r.nom === p.routine)[0].exercices;
  const opposee = (p) => G.opposes(p.a, p.b, cat);

  test('⚠️ DISCRIMINANT — les muscles opposés passent d\'abord : une séance n\'enchaîne pas deux petits exercices sans rapport quand deux opposés du même genre restent seuls', () => {
    expect(paires.filter(opposee).length).toBeGreaterThan(paires.length / 3);
    expect(paires.some((p) => !opposee(p))).toBe(true);
    paires.filter((p) => !opposee(p)).forEach((p) => {
      const ex = seanceDe(p), iso = ex.slice(1).filter((l) => ['biceps', 'triceps', 'quadriceps', 'ischio_jambiers'].some((m) => muscles(l.exercise_slug, 'primaires').includes(m)) &&
        Mo.estIsolation({ prim: muscles(l.exercise_slug, 'primaires'), sec: muscles(l.exercise_slug, 'secondaires'), stab: muscles(l.exercise_slug, 'stabilisateurs') }) &&
        (l.groupe_superset === null || l.groupe_superset === undefined || p.a === l.exercise_slug || p.b === l.exercise_slug));
      const rates = [].concat(...iso.map((x, i) => iso.slice(i + 1).filter((y) => G.opposes(x.exercise_slug, y.exercise_slug, cat)).map((y) => [p.routine, x.exercise_slug, y.exercise_slug])));
      expect(rates).toEqual([]);
    });
  });
  test('jamais le même muscle principal, la même prise, le même gainage, une barre lourde, un exercice qui charge le bas du dos, ni le premier exercice', () => {
    expect(paires.length).toBeGreaterThan(10);
    paires.forEach((p) => {
      const tout = (s) => muscles(s, 'primaires', 'secondaires', 'stabilisateurs');
      const commun = muscles(p.a, 'primaires').filter((m) => muscles(p.b, 'primaires').includes(m));
      const tient = opposee(p) ? [] : ['avant_bras', 'abdominaux', 'bas_du_dos'].filter((m) => tout(p.a).includes(m) && tout(p.b).includes(m));
      expect([p.a, p.b, commun, tient]).toEqual([p.a, p.b, [], []]);
      [p.a, p.b].forEach((s) => expect([s, G.estBarreLourde(s, cat), tout(s).includes('bas_du_dos')]).toEqual([s, false, false]));
      expect(seanceDe(p)[0].exercise_slug).not.toBe(p.a);
    });
  });
  test('un groupe, c\'est deux exercices qui se suivent : jamais un exercice resté seul dans son superset ; `paires` dit exactement celles des séances', () => {
    cas.forEach((c) => c.routines.forEach((rt) => {
      const g = {};
      rt.exercices.forEach((l, k) => { if (l.groupe_superset) (g[l.groupe_superset] = g[l.groupe_superset] || []).push(k); });
      Object.keys(g).forEach((n) => expect([rt.nom, g[n]]).toEqual([rt.nom, [g[n][0], g[n][0] + 1]]));
      expect(c.paires.filter((p) => p.routine === rt.nom).length).toBe(Object.keys(g).length);
    }));
  });
  test('« Oui » : pareil, et des paires aussi quand le temps suffit ; « Non » : aucune, pour les quatre buts', () => {
    const oui = tousLesCas({ supersets: 'oui' });
    expect(oui.reduce((n, c) => n + c.paires.length, 0)).toBeGreaterThanOrEqual(paires.length);
    expect(construire({ objectif: 'muscle', jours: 4, supersets: 'oui' }, null).paires.length).toBeGreaterThan(0);
    expect(construire({ objectif: 'muscle', jours: 4 }, null).paires).toEqual([]);
    expect([].concat(...tousLesCas({ supersets: 'non' }).map((c) => c.paires))).toEqual([]);
  });
  test('les tractions en priorité se font seules ; un muscle en priorité s\'enchaîne avec son opposé', () => {
    const avecTractions = (priorites) => [].concat(...[2, 3, 4].map((jours) => construire({ objectif: 'muscle', jours, supersets: 'oui', priorites }, 60).paires))
      .filter((p) => G.exemptsDesPriorites([p.a, p.b], ['tractions'], cat).length);
    expect(avecTractions(['tractions'])).toEqual([]);
    const bras = [].concat(...[2, 3, 4, 5].map((jours) => construire({ objectif: 'muscle', jours, supersets: 'oui', priorites: ['bras'] }, 60).paires));
    expect(bras.some((p) => muscles(p.a, 'primaires').concat(muscles(p.b, 'primaires')).some((m) => m === 'biceps' || m === 'triceps'))).toBe(true);
    const sep = G.separationsDesPaires(cat, [], ['tractions', 'bras']);
    expect([sep('tractions', 'developpe_couche_haltere'), sep('curl_biceps_haltere', 'extension_triceps_poulie_haute')]).toEqual(['priorite', null]);
  });
  test('la calisthénie garde les supersets de sa table, et aucun ne passe pour une paire du coach', () => {
    [2, 3, 4].forEach((jours) => {
      const c = construire({ objectif: 'calisthenie', jours, materiel: 'poids_du_corps', barre_traction: true }, 45);
      expect(c.routines.some((rt) => rt.exercices.some((l) => l.groupe_superset))).toBe(true);
      expect(c.paires).toEqual([]);
    });
  });
});

describe('le raccourci d\'une séance (`Moteur.raccourcirRoutine`, étape 4)', () => {
  const ligne = (slug) => ({ slug, mesure: 'charge_reps', tr: 3, ch: 0, deg: 0, rec: 0, duree: null, repos: 90, groupe: null, equipement: cat[slug].equipement,
    prim: muscles(slug, 'primaires'), sec: muscles(slug, 'secondaires'), stab: muscles(slug, 'stabilisateurs') });
  const premiere = (slugs, options) => {
    const j = Mo.raccourcirRoutine(slugs.map(ligne), 1, [], options).journal.filter((x) => x.quoi === 'superset')[0];
    return j ? [j.slug, j.avec] : null;
  };
  const opposes = (a, b) => G.opposes(a, b, cat);
  test('⚠️ DISCRIMINANT — à temps gagné égal, les opposés avant deux exercices sans rapport placés plus haut', () => {
    const l = ['elevation_laterale_haltere', 'curl_biceps_haltere', 'extension_triceps_poulie_haute'];
    expect(premiere(l, { opposes })).toEqual(['curl_biceps_haltere', 'extension_triceps_poulie_haute']);
    expect(premiere(l)).toEqual(['elevation_laterale_haltere', 'curl_biceps_haltere']);
  });
  test('⚠️ DISCRIMINANT — le curl et les relevés de genoux suspendu demandent la même prise : jamais ensemble ; au sol, oui', () => {
    expect(premiere(['curl_biceps_haltere', 'releve_de_genoux_suspendu'])).toBeNull();
    expect(premiere(['extension_mollets_debout_machine', 'releve_de_genoux_suspendu'])).not.toBeNull();
  });
});

describe('ce que le contradicteur a trouvé (25/12/2026)', () => {
  const auxBarres = (r) => [].concat(...r.routines.map((rt) => rt.exercices)).filter((l) => G.estBarreLourde(l.exercise_slug, cat)).reduce((a, l) => a + l.series, 0);
  test('⚠️ DISCRIMINANT — une priorité servie avant les paires ne prend aucune série aux quatre barres', () => {
    [30, 45, 60].forEach((cible) => [['bras'], ['epaules'], ['bras', 'epaules']].forEach((priorites) => {
      const x = { objectif: 'les_deux', jours: 4, priorites };
      expect([cible, priorites, auxBarres(construire(x, cible)) >= auxBarres(construire(Object.assign({ supersets: 'non' }, x), cible))]).toEqual([cible, priorites, true]);
    }));
  });
  test('⚠️ DISCRIMINANT — « la priorité d\'abord » gagne si elle lui donne plus de séries, sans en prendre à une barre ni faire passer un autre muscle sous 4 séries', () => {
    const e = { objectif: 'les_deux', jours: 3, anciennete: '3_a_5_ans', sexe: 'homme', priorites: ['bras'], reglage: 'standard', faits: {}, ecartes: [] };
    const cibles = globalThis.THCibles.ciblesPour(e), ctx = { catalogue: cat, Generateur: G };
    const semaine = (n) => [{ nom: 'A', exercices: Object.entries(Object.assign({ squat_barre: 5, developpe_couche_barre: 5, extension_mollets_assis: 6, extension_triceps_poulie_haute: 4, curl_biceps_haltere: 3 }, n)).map(([exercise_slug, series]) => ({ exercise_slug, series, reps: 8 })) }];
    const gagne = (n) => C.sertMieuxLaPriorite(semaine(n), semaine({}), cibles, e, ctx);
    expect({ rien: gagne({}), plus: gagne({ curl_biceps_haltere: 4 }), uneBarreEnPaie: gagne({ curl_biceps_haltere: 4, developpe_couche_barre: 4 }),
      lesMolletsGardent4: gagne({ curl_biceps_haltere: 4, extension_mollets_assis: 4 }), lesMolletsPassentSous4: gagne({ curl_biceps_haltere: 4, extension_mollets_assis: 3 }) })
      .toEqual({ rien: false, plus: true, uneBarreEnPaie: false, lesMolletsGardent4: true, lesMolletsPassentSous4: false });
  });
  test('⚠️ DISCRIMINANT — un gros mouvement à la barre se fait seul, le développé incliné compris ; aux haltères, il s\'enchaîne', () => {
    const paires = (incline) => {
      const routines = [{ nom: 'Haut', exercices: ['developpe_couche_barre', incline, 'rowing_haltere', 'curl_biceps_haltere'].map((s) => ({ exercise_slug: s, series: 3, reps: 8, groupe_superset: null })) }];
      return G.pairesDuCoach(G.associer({ routines, structures: routines.map(structureDe), cible_min: 20, catalogue: cat, supersets: null, refus_paires: [], refus_stables: [] }).routines).map((p) => [p.a, p.b]);
    };
    expect(paires('developpe_couche_incline_barre')).toEqual([]);
    expect(paires('developpe_couche_incline_haltere')).toEqual([['developpe_couche_incline_haltere', 'rowing_haltere']]);
  });
  test('⚠️ DISCRIMINANT — la place du couché, c\'est le premier de la séance : le couché aux haltères après la barre s\'enchaîne avec le rowing ; sans la barre avant lui, il se fait seul', () => {
    const paires = (slugs) => {
      const routines = [{ nom: 'Haut', exercices: slugs.map((s) => ({ exercise_slug: s, motif: s.startsWith('developpe_couche') ? 'couche' : s === 'squat_barre' ? 'squat' : null, series: 3, reps: 10, groupe_superset: null })) }];
      const sortie = G.associer({ routines, structures: routines.map(structureDe), cible_min: 20, catalogue: cat, supersets: null, refus_paires: [], refus_stables: [] }).routines;
      return [G.pairesDuCoach(sortie).map((p) => [p.a, p.b]), C.valider(sortie, { catalogue: cat }).filter((f) => f.id === 'I313').length];
    };
    expect(paires(['developpe_couche_barre', 'rowing_poulie_assis', 'developpe_couche_haltere'])).toEqual([[['rowing_poulie_assis', 'developpe_couche_haltere']], 0]);
    expect(paires(['squat_barre', 'rowing_poulie_assis', 'developpe_couche_haltere'])).toEqual([[], 0]);
    // Le second couché ne remonte pas devant le premier.
    expect(paires(['squat_barre', 'rowing_poulie_assis', 'developpe_couche_barre', 'developpe_couche_haltere'])).toEqual([[], 0]);
  });
  test('« Remettre » : le second exercice revient juste après le premier, même quand la séance a été construite sans la paire', () => {
    const l = (exercise_slug) => ({ exercise_slug, series: 3, groupe_superset: null });
    const rts = [{ nom: 'Haut', exercices: [l('curl_biceps_haltere'), l('elevation_laterale_haltere'), l('extension_triceps_poulie_haute')] }];
    const p = [{ routine: 'Haut', a: 'curl_biceps_haltere', b: 'extension_triceps_poulie_haute' }];
    expect(G.accorderAuxSeparations(rts, p, () => null)[0].exercices.map((x) => [x.exercise_slug, x.groupe_superset]))
      .toEqual([['curl_biceps_haltere', 1], ['extension_triceps_poulie_haute', 1], ['elevation_laterale_haltere', null]]);
    expect(G.accorderAuxSeparations(rts, p, () => 'separee')[0].exercices.map((x) => x.groupe_superset)).toEqual([null, null, null]);
  });
});
