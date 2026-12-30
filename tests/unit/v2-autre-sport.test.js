/**
 * « Mon sport principal » (26/12/2026, specs/deltas/2026-12-26-mon-sport-principal.md) : le sport reconnu, la séance du jour, les séances de jambes et leur inverse, le renfort, les deux séances.
 */
process.env.TZ = 'Europe/Paris';
['modele', 'semaine', 'palier', 'moteur', 'profil', 'routines', 'deraille', 'equilibres', 'generateur', 'construction', 'construction-par-cibles'].forEach((f) => require('../../v2/js/' + f + '.js'));
const J = require('../../v2/js/journal-seances.js');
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
const carte = (o) => ({ autre_sport: Object.assign({ sport: 'trail', jours: [3, 7], dabord: 'sport', le: '2026-12-26' }, o) });
const sport = (o) => A.reponse(carte(o));
const dites = (r) => r.exercices.map((e) => e.exercise_slug + ' ' + e.series.map((s) => s.reps).join('/') + (e.zone ? ' ' + e.zone : ''));
const poser = (rts, c) => rts.map((r) => { const s = c.seances.find((x) => x.routine_id === r.id); return s ? Object.assign({}, r, { exercices: s.voulues }) : r; });
const faits = (o) => Object.assign({ sport: sport(), catalogue: cat, protegee: false, priorites: [], rang: 1 }, o);

describe('le sport tapé', () => {
  test.each([['Judo', 'judo', 'tout'], ['je fais du judo', 'judo', 'tout'], ['Badmington', 'badminton', 'jambes'], ['jjb', 'JJB', 'tout'], ['lutte', 'lutte', 'tout'], ['Jiu-jitsu brésilien', 'jiu-jitsu brésilien', 'tout'],
    ['boxe thaïlandaise', 'boxe thaïlandaise', 'tout'], ['VTT', 'VTT', 'jambes'], ['tenis', 'tennis', 'jambes'], ['pêche', 'pêche', 'peu'], ['tennis de table', 'tennis de table', 'peu'], ['Escalade en salle', 'escalade', 'haut']])('%s', (t, nom, zone) => {
    expect(A.lire(t)).toEqual({ nom, zone });
  });
  test('« Autre » rejoint le renfort de sa famille ; un sport sans renfort écrit n’en a pas', () => {
    const b = (nom) => sport({ sport: 'autre', nom }).besoins.map((x) => x.cle);
    expect([b('Marathon'), b('tennis'), b('hockey'), b('VTT'), b('volley'), b('escrime'), b('judo'), b('danse')]).toEqual([['mollets', 'une_jambe'], ['cote', 'une_jambe'], ['genou', 'cote'], ['une_jambe', 'mollets'], ['une_jambe'], ['une_jambe'], [], []]);
  });
  test.each(['capoeira', 'plongée', 'salsa', 'spéléo', '', '  ', '12', '<b>', null])('« %s » : inconnu, jamais deviné', (t) => expect(A.lire(t)).toBeNull());
});

describe('la réponse', () => {
  test('« non », jamais répondu, et les formes qu’on ne sait pas lire', () => {
    expect(A.reponse(null)).toBeNull();
    expect(A.reponse({})).toBeNull();
    expect(A.reponse(carte({ non: true }))).toEqual({ non: true });
    expect(sport({ jours: [] })).toBeNull();
    expect(sport({ dabord: 'muscu' })).toEqual({ non: true });   // dit avant le 26/12 : « la muscu d'abord »
    expect([sport().aConfirmer, sport({ dabord: undefined }).aConfirmer, sport({ dabord: undefined }).zone]).toEqual([false, true, 'jambes']);   // sans ce mot : le sport compte, la question se pose
    expect(sport({ sport: 'constructor' })).toBeNull();
    expect(sport({ sport: 'autre', nom: 'capoeira' })).toBeNull();
    expect(sport({ jours: [7, 3, 3, 9, 1.5] }).jours).toEqual([3, 7]);
  });
  test('« Autre » : la réponse de la personne passe devant la liste', () => {
    expect(sport({ sport: 'autre', nom: 'judo' })).toMatchObject({ zone: 'tout', besoins: [], mots: { nom: 'judo', titre: 'judo', pour: 'mon sport', ton: 'ton sport' } });
    expect(sport({ sport: 'autre', nom: 'judo', zone: 'haut' })).toMatchObject({ zone: 'haut' });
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
  test('⚠️ huit semaines : la seule séance libre ne passe pas devant à chaque tour, et le soulevé ne fait pas d’une séance de jambes une séance du haut', () => {
    const compte = (rts, s, jours) => {
      const faites = [], n = {};
      for (let d = 0; d < 56; d++) {
        if (!jours.includes(d % 7 + 1)) continue;
        const dt = new Date(2026, 8, 7 + d, 18), suivante = R.routineSuivante(rts, faites, ['Prog']).routine.id;
        const x = A.seanceDuJour(rts, { sport: s, catalogue: cat, jour: Mo.jourCivil(dt), suivante, seances: faites }), id = x ? x.routine.id : suivante;
        n[id] = (n[id] || 0) + 1;
        faites.push({ routine_id: id, debut: dt.toISOString() });
      }
      return Object.keys(n).sort().map((k) => n[k]);
    };
    const jambes = (id, rang) => routine(id, [ligne('squat_barre', 3, 5)], { rang }), foot = [jambes('A', 1), jambes('B', 2), routine('C', [ligne('developpe_couche_barre', 3, 8)], { rang: 3 })];
    expect(Math.max(...compte(foot, sport({ sport: 'equipe', jours: [2, 4, 7] }), [1, 3, 5]))).toBeLessThanOrEqual(10);   // 12 sur 24 avant
    const lombaires = Object.keys(cat).filter((k) => (cat[k].muscles_primaires || []).includes('bas_du_dos') && cat[k].muscles_primaires.includes('fessiers'))[0];
    const haut = (id, rang) => routine(id, [ligne('developpe_couche_barre', 3, 8)], { rang }), grimpe = [haut('Haut A', 1), jambes('Bas A', 2), haut('Haut B', 3), routine('Bas B', [ligne(lombaires, 3, 5)], { rang: 4 })];
    const parts = compte(grimpe, sport({ sport: 'escalade', jours: [2, 6] }), [1, 3, 4, 5]);
    expect(Math.min(...parts)).toBeGreaterThanOrEqual(6);
    expect(Math.max(...parts)).toBeLessThanOrEqual(10);   // 15 sur 32 avant
    expect(quoi([S('Haut A', 1), S('Bas B', 2), S('Bas A', 3), S('Haut B', 5)], 8, { routines: grimpe, f: { sport: sport({ sport: 'escalade' }) } })).toEqual(['Bas B', 'Haut A', 'demain']);
  });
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

describe('son plus gros jour', () => {
  const FOOT = (o) => sport(Object.assign({ sport: 'equipe', jours: [2, 4, 7], gros_jour: 7 }, o));
  test('un de ses jours fixes, dès deux jours, si le sport fatigue quelque chose ; sinon il ne veut rien dire', () => {
    expect([FOOT(), FOOT({ gros_jour: 3 }), FOOT({ jours: [7] }), FOOT({ jours: 'change' }), FOOT({ sport: 'autre', nom: 'yoga' }), FOOT({ gros_jour: '7' }), sport()].map((s) => s.gros)).toEqual([7, null, null, null, null, null, null]);
  });
  test('⚠️ DISCRIMINANT — foot mardi, jeudi, dimanche : seuls samedi et lundi s’évitent, plus les jours de foot ; sans lui, chaque jour garde sa veille', () => {
    expect(A.joursPourLaMuscu(FOOT())).toEqual({ mieux: [3, 5], vont: [1], veille: [6] });
    expect(A.joursPourLaMuscu(FOOT({ gros_jour: undefined }))).toEqual({ mieux: [], vont: [5], veille: [1, 3, 6] });
    expect(A.joursPourLaMuscu(FOOT({ gros_jour: 2 }))).toEqual({ mieux: [5, 6], vont: [3], veille: [1] });   // la semaine tourne : lundi est la veille de mardi
  });
  // Les deux premières semaines servent à retrouver l’ordre.
  test('⚠️ huit semaines, quatre séances : les jambes tombent mercredi et vendredi, le haut lundi et samedi', () => {
    const rts = PROG(), faites = [], vus = {};
    for (let d = 0; d < 56; d++) {
      const j = d % 7 + 1; if (![1, 3, 5, 6].includes(j)) continue;
      const dt = new Date(2026, 8, 7 + d, 18), suivante = R.routineSuivante(rts, faites, ['Prog']).routine.id;
      const id = A.seanceDuJour(rts, { sport: FOOT(), catalogue: cat, jour: Mo.jourCivil(dt), suivante, seances: faites }).routine.id;
      faites.push({ routine_id: id, debut: dt.toISOString() });
      if (d >= 14) vus[j + (/^Bas/.test(id) ? ' bas' : ' haut')] = (vus[j + (/^Bas/.test(id) ? ' bas' : ' haut')] || 0) + 1;
    }
    expect(vus).toEqual({ '1 haut': 6, '3 bas': 6, '5 bas': 6, '6 haut': 6 });
  });
  test('⚠️ DISCRIMINANT — une séance décalée la veille par un autre jour de sport attend encore la veille du plus gros jour', () => {
    const s = FOOT({ jours: [2, 4], gros_jour: 4 }), rts = PROG(), fait = (id, d) => ({ routine_id: id, debut: new Date(2026, 11, d, 18).toISOString() });
    // Mardi 8 (sport) : Bas A a laissé passer Haut B. Mercredi 9 : la veille de jeudi.
    const x = (gros) => A.seanceDuJour(rts, { sport: gros ? s : FOOT({ jours: [2, 4], gros_jour: undefined }), catalogue: cat, jour: '2026-12-09', suivante: 'Bas B', seances: [fait('Bas A', 1), fait('Haut B', 2), fait('Bas B', 4), fait('Haut A', 7), fait('Haut B', 8)] });
    expect([x(true).routine.nom, x(true).attend.nom, x(true).cause, x(false).routine.nom]).toEqual(['Haut A', 'Bas A', 'demain', 'Bas A']);
    const faites = []; let veille = 0, bas = 0;
    for (let d = 0; d < 84; d++) {
      const j = d % 7 + 1; if (![1, 2, 3, 5, 6].includes(j)) continue;
      const dt = new Date(2026, 8, 7 + d, 18), id = A.seanceDuJour(rts, { sport: s, catalogue: cat, jour: Mo.jourCivil(dt), suivante: R.routineSuivante(rts, faites, ['Prog']).routine.id, seances: faites }).routine.id;
      faites.push({ routine_id: id, debut: dt.toISOString() });
      if (d >= 14 && /^Bas/.test(id)) { bas++; if (j === 3) veille++; }
    }
    expect([veille <= 2, bas >= 20]).toEqual([true, true]);   // dix semaines : dix sur dix avant ce correctif
  });
  test('la muscu redevient le sport principal, puis « non » : son plus gros jour revient avec ses jours', () => {
    expect(A.brouillon({ autre_sport: { non: true, sport: 'equipe', jours: [2, 4, 7], gros_jour: 7 } })).toMatchObject({ as_jours: [2, 4, 7], as_gros: 7 });
    expect(A.brouillon({ autre_sport: { non: true, sport: 'equipe', jours: [2, 4], gros_jour: 7 } }).as_gros).toBeNull();
  });
  test('le lendemain se dit sur l’accueil, sans se confondre avec des jambes faites hier', () => {
    const attend = { nom: 'Bas A' };
    expect(['demain', 'aujourdhui', 'lendemain', 'hier'].map((cause) => A.phraseDuDecalage({ attend, cause }, FOOT()))).toEqual(['Sport d’équipe demain', 'Sport d’équipe aujourd’hui', 'Sport d’équipe hier', 'Jambes hier'].map((t) => t + '\u00a0: Bas A attend la prochaine fois.'));
  });
  test('la page : les textes validés, jamais une promesse de décalage à des séances corps entier', () => {
    const page = (s, rts) => [A.phraseDesJours(s, rts, cat), A.phraseDuProgramme(rts, s, cat)], corps = ['A', 'B', 'C'].map((id) => routine(id, [ligne('squat_barre', 3, 8), ligne('developpe_couche_barre', 3, 8)]));
    expect(page(FOOT(), PROG())).toEqual(['Pour les jambes\u00a0: mercredi ou vendredi.', 'Autour de dimanche, ton plus gros jour, le coach propose d’abord le haut du corps.']);
    expect(page(FOOT(), corps)).toEqual(['Les meilleurs jours\u00a0: mercredi et vendredi, puis lundi.', 'Samedi, c’est la veille de ton plus gros jour. Le coach ne décale pas tes séances.']);
    const poses = (l) => corps.map((r, i) => Object.assign({}, r, { jours: [l[i]] }));
    expect(page(FOOT(), poses([1, 3, 5]))[1]).not.toMatch(/tombe/);   // lundi est conseillé : il ne peut pas tomber mal
    expect(page(FOOT(), poses([6, 3, 5]))[1]).toMatch(/^A tombe/);
    expect(page(FOOT({ jours: [6, 7] }), corps)[1]).toBe('Le coach ne décale pas tes séances\u00a0: choisis plutôt ces jours.');   // la veille est un jour de foot
    expect(page(FOOT({ sport: 'escalade' }), PROG())).toEqual(['Pour le haut du corps\u00a0: mercredi ou vendredi.', 'Autour de dimanche, ton plus gros jour, le coach propose d’abord les jambes.']);
    expect(page(FOOT(), PROG().map((r, i) => Object.assign(r, { jours: [[3], [6], [5], [1]][i] })))[1]).toBe('Bas A et Bas B tombent un jour de sport ou autour de dimanche, ton plus gros jour\u00a0: à toi de voir si tu changes de jour.');
  });
});

describe('un sport de tout le corps', () => {
  test('⚠️ les jambes attendent, mais aucune zone n’est conseillée ; sans jour fixe, un jour sans ce sport', () => {
    const judo = (o) => sport(Object.assign({ sport: 'autre', nom: 'judo' }, o));
    expect(A.phraseDuProgramme(PROG(), judo(), cat)).toBe('La veille et le jour même, tes séances de jambes attendent.');
    expect(A.phraseDuProgramme(PROG(), judo({ gros_jour: 7 }), cat)).toBe('Autour de dimanche, ton plus gros jour, tes séances de jambes attendent.');
    expect(A.phraseDesJours(judo({ gros_jour: 7 }), PROG(), cat)).toBe('Les meilleurs jours\u00a0: jeudi et vendredi, puis lundi.'.replace('jeudi et vendredi', 'mardi, jeudi et vendredi'));
    expect(A.phraseDesJours(judo({ jours: 'change' }))).toMatch(/un jour sans ce sport/);
  });
  test('⚠️ DISCRIMINANT — le CrossFit : placé, jamais réglé, ni dans ses séances ni dans un programme neuf ; la boxe, elle, l’est', () => {
    const s = (nom, zone) => sport({ sport: 'autre', nom, zone }), rts = [{ exercices: [{ exercise_slug: 'squat_barre', series: 3, reps: 8 }] }];
    const neuf = (x) => A.programme(rts, faits({ sport: x, peut: () => true, limite: 3600, duree: () => 100 }));
    ['CrossFit', 'cross fit', 'crossfitt'].slice(0, 1).concat('je fais du crossfit').forEach((nom) => {
      expect([A.changeLesSeances(s(nom)), A.changements(PROG(), faits({ sport: s(nom) })).manque, A.changements(PROG(), faits({ sport: s(nom, 'jambes') })).manque]).toEqual([false, 'lourd', 'lourd']);
      expect([neuf(s(nom)).routines, neuf(s(nom)).poses, A.choixDesSeances(s(nom), { protegee: false, dossier: 'P', nombre: 4, priorites: [] })]).toEqual([rts, [], null]);
    });
    expect(A.phraseDuLourd(s('crossfit'))).toMatch(/il ne les change pas/);
    expect(A.seanceDuJour(PROG(), { sport: s('crossfit'), catalogue: cat, jour: '2026-12-08', suivante: 'Bas A', seances: [{ routine_id: 'Haut A', debut: new Date(2026, 11, 7, 18).toISOString() }] }).cause).toBe('demain');
    expect([A.changeLesSeances(s('boxe')), neuf(s('boxe')).routines[0].exercices[0].reps, A.phraseDuLourd(s('boxe'))]).toEqual([true, 5, null]);
    expect(A.aFaire(s('crossfit'), true, 'Prog', null)).toBe('rendre');   // déjà réglé avant : ses séances d'avant se proposent
  });
});

describe('« C’est mon maximum »', () => {
  // Une minute par rep économisée devient deux minutes de repos : une séance alourdie s'allonge.
  const duree = (ex) => ex.reduce((t, e) => t + e.series.length * (Number(e.series[0].reps) <= 6 ? 400 : 200), 0);
  const jouer = (o) => { const rts = PROG(), c = A.changements(rts, faits(Object.assign({ peut: () => false, duree }, o))); return { rts, c, apres: poser(rts, c) }; };
  test('⚠️ DISCRIMINANT — la séance réglée trop longue perd une série, par la fin ; sans ce mot, rien ; et « la muscu redevient » rend tout', () => {
    const libre = jouer(), max = jouer({ maximum: 60 }), reglees = ['squat_barre', 'presse_a_cuisses', 'split_squat_bulgare'];
    const compte = (x, id, s) => x.apres.find((r) => r.id === id).exercices.find((e) => e.exercise_slug === s).series.length;
    expect(reglees.map((s, i) => compte(libre, i === 2 ? 'Bas B' : 'Bas A', s))).toEqual([3, 3, 3]);
    expect(compte(max, 'Bas A', 'presse_a_cuisses')).toBe(2);
    expect(max.c.apres).toBeLessThan(libre.c.apres);
    expect(max.c.apres).toBeGreaterThanOrEqual(max.c.avant * 2 / 3 - 0.01);
    expect(J.defaire(max.apres, max.c.seances.map((x) => x.op), []).routines.map((r) => R.signatureDesExercices(r.exercices))).toEqual(max.rts.map((r) => R.signatureDesExercices(r.exercices)));
    expect(jouer({ maximum: 36000 }).c).toEqual(libre.c);   // elle tient dans son temps
  });
  test('⚠️ jamais sous les deux tiers des séries de jambes, jamais une série de moins qu’une paire, jamais ce qui n’a pas été alourdi', () => {
    const rts = [routine('A', [ligne('squat_barre', 3, 8), ligne('split_squat_bulgare', 3, 8)])], c = A.changements(rts, faits({ peut: () => false, duree: (ex) => duree(ex) * 10, maximum: 60 }));
    expect([c.avant, c.apres]).toEqual([6, 4]);
    const deux = A.changements([routine('A', [ligne('squat_barre', 2, 8), ligne('split_squat_bulgare', 2, 8), ligne('developpe_couche_barre', 4, 8)])], faits({ peut: () => false, duree: (ex) => duree(ex) * 10, maximum: 60 }));
    expect(deux.seances[0].voulues.map((e) => e.series.length)).toEqual([2, 2, 4]);
  });
  test('un programme neuf : la série en moins s’écrit aussi', () => {
    const rts = [{ exercices: [{ exercise_slug: 'squat_barre', series: 3, reps: 8 }, { exercise_slug: 'split_squat_bulgare', series: 3, reps: 8 }] }], d = (rt) => rt.exercices.reduce((t, l) => t + l.series * (l.reps <= 6 ? 3000 : 2000), 0);
    expect(A.programme(rts, faits({ peut: () => false, duree: d, limite: 60, maximum: 60 })).routines[0].exercices.map((l) => l.series)).toEqual([2, 2]);
    expect(A.programme(rts, faits({ peut: () => false, duree: d, limite: 60 })).routines[0].exercices.map((l) => l.series)).toEqual([3, 3]);
  });
});

describe('les jours à préférer', () => {
  test('mercredi et dimanche : vendredi, puis lundi et jeudi ; mardi et samedi sont la veille', () => {
    expect(A.joursPourLaMuscu(sport())).toEqual({ mieux: [5], vont: [1, 4], veille: [2, 6] });
    expect(A.phraseDesJours(sport())).toBe('Le meilleur jour\u00a0: vendredi. Lundi et jeudi vont aussi. Mardi et samedi, c’est la veille.');
  });
  test('tous les jours, un jour sur deux, « ça change » : la phrase ne ment pas', () => {
    expect(A.phraseDesJours(sport({ jours: [1, 2, 3, 4, 5, 6, 7] }))).toMatch(/toute la semaine/);
    expect(A.phraseDesJours(sport({ jours: [1, 3, 5] }))).toBe('Le meilleur jour\u00a0: samedi. Mardi, jeudi et dimanche, c’est la veille.');
    expect(A.phraseDesJours(sport({ jours: 'change' }))).toMatch(/la veille, quand tu la connais/);
  });
});

describe('ses séances de jambes', () => {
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
    expect(A.changements(PROG(), faits({ sport: sport({ sport: 'escalade' }) }))).toMatchObject({ manque: 'sport', seances: [] });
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
      expect(J.defaire(apres, c.seances.map((s) => s.op), []).routines.map((r) => R.signatureDesExercices(r.exercices))).toEqual(rts.map((r) => R.signatureDesExercices(r.exercices)));
      if (c.seances.length) vus++;
    }));
    expect(vus).toBeGreaterThan(10);
  });
});

describe('le renfort', () => {
  const duree = (ex) => Mo.dureeEstimee(Mo.structureDeRoutine(R.renumeroter(ex), cat), null);
  const avec = (o, f) => faits(Object.assign({ sport: sport(o), peut: () => true, duree }, f));
  const slugs = (rts) => [].concat(...rts.map((r) => r.exercices.map((e) => e.exercise_slug)));
  const total = (rts) => rts.reduce((n, r) => n + r.exercices.reduce((m, e) => m + e.series.length, 0), 0);
  test('⚠️ un geste manque : un exercice à deux séries, à la place des petits partis ; jamais plus de séries ni de temps ; « arrêter » rend tout', () => {
    const rts = PROG(), c = A.changements(rts, avec()), apres = poser(rts, c);
    expect(c.poses).toHaveLength(1);                                  // le squat bulgare fait déjà « une jambe à la fois »
    expect(c.poses[0]).toMatch(/mollets/);
    const l = [].concat(...apres.map((r) => r.exercices)).find((e) => e.exercise_slug === c.poses[0]);
    expect(l.series.map((x) => Number(x.reps))).toEqual([10, 10]);
    apres.forEach((r, i) => { expect(duree(r.exercices)).toBeLessThanOrEqual(duree(rts[i].exercices)); expect(r.exercices.length && total([r])).toBeLessThanOrEqual(total([rts[i]])); });
    expect(J.defaire(apres, c.seances.map((x) => x.op), []).routines.map((r) => R.signatureDesExercices(r.exercices))).toEqual(rts.map((r) => R.signatureDesExercices(r.exercices)));
    expect(A.phraseDeLaFeuille(c, sport())).toMatch(/, un exercice de renfort\. Le coach recalcule tes charges\.$/);
  });
  test('rien de possible (matériel, exercices écartés) : rien de posé, et la page le dit', () => {
    const c = A.changements(PROG(), avec({}, { peut: () => false }));
    expect(c.poses).toEqual([]);
    expect(A.renfortDe(poser(PROG(), c), sport(), []).manque).toEqual(['les mollets']);
  });
  test('la page : ce qui y était déjà, ce que le coach a posé', () => {
    const rts = PROG(), c = A.changements(rts, avec()), x = A.renfortDe(poser(rts, c), sport(), c.poses);
    expect(x.manque).toEqual([]);
    expect(x.lignes.map((l) => [l.slug, l.neuf, l.valeur])).toEqual([['split_squat_bulgare', false, 'Déjà là'], [c.poses[0], true, '2\u00a0×\u00a010']]);
  });
  describe('⚠️ ses séances gardées sont pleines : le renfort échange sa place avec un petit exercice du coach', () => {
    const COACH = { chauffes_du_coach: true };
    // Rien ne part des jambes : la place ne vient que de l'échange. Le triceps reste travaillé par le développé couché.
    const plein = (plus, dernier) => [routine('A', [ligne('squat_barre', 3, 8, COACH), ligne('developpe_couche_barre', 3, 8, COACH), ligne('split_squat_bulgare', 3, 10, COACH), ligne(dernier || 'extension_triceps_poulie_haute', 3, 12, Object.assign({}, COACH, plus))]),
      routine('B', [ligne('souleve_de_terre_barre', 3, 6, COACH), ligne('tirage_vertical_large', 3, 10, COACH), ligne('developpe_couche_barre', 3, 8, COACH)])];
    const parts = (rts, f, o) => { const c = A.changements(rts, avec(o, f)), l = slugs(poser(rts, c)); return [c.poses.length, slugs(rts).filter((x) => l.indexOf(x) < 0)]; };
    test('le triceps du coach cède la sienne, et « la muscu redevient » le rend', () => {
      const rts = plein(), c = A.changements(rts, avec()), apres = poser(rts, c);
      expect(parts(rts)).toEqual([1, ['extension_triceps_poulie_haute']]);
      expect(c.seances.find((x) => x.routine_id === 'A').op.avant.map((x) => x.e.exercise_slug)).toEqual(['extension_triceps_poulie_haute']);
      expect(J.defaire(apres, c.seances.map((x) => x.op), []).routines.map((r) => R.signatureDesExercices(r.exercices))).toEqual(rts.map((r) => R.signatureDesExercices(r.exercices)));
    });
    test('en superset, son voisin se fait à part, et le lien revient', () => {
      const rts = plein({ groupe_superset: 1 });
      rts[0].exercices[2].groupe_superset = 1;
      const c = A.changements(rts, avec()), apres = poser(rts, c);
      expect([c.poses.length, apres[0].exercices.map((e) => e.groupe_superset)]).toEqual([1, [null, null, null, null]]);
      expect(J.defaire(apres, c.seances.map((x) => x.op), []).routines.map((r) => R.signatureDesExercices(r.exercices))).toEqual(rts.map((r) => R.signatureDesExercices(r.exercices)));
    });
    test('ce que la personne a écrit ou noté, sa priorité, un gros exercice : rien ne part', () => {
      expect(parts(plein({ chauffes_du_coach: null }))).toEqual([0, []]);
      expect(parts(plein({ note: 'coude serré' }))).toEqual([0, []]);
      expect(parts(plein(), { priorites: ['bras'] })).toEqual([0, []]);
      expect(parts(plein({}, 'souleve_de_terre_roumain_barre'))).toEqual([0, []]);
    });
    test('le hip thrust du coach reste, même si un autre exercice travaille les fessiers', () => {
      const seance = (slug) => [routine('A', [ligne('squat_barre', 3, 8, COACH), ligne('split_squat_bulgare', 3, 10, COACH), ligne(slug, 3, 12, COACH)])];
      expect(parts(seance('hip_thrust_barre'))).toEqual([0, []]);
      expect(parts(seance('pont_fessier'))).toEqual([1, ['pont_fessier']]);   // au même endroit, un petit exercice part
    });
    test('jamais plus d’un tiers des séries de jambes en moins, l’allègement compris', () => {
      // Trois exercices : l'allègement n'en retire aucun. Le pont fessier du coach peut partir s'il pèse au plus un tiers des séries de jambes.
      const jouer = (pont) => { const c = A.changements([routine('A', [ligne('squat_barre', 2, 8, COACH), ligne('split_squat_bulgare', 2, 10, COACH), ligne('pont_fessier', pont, 12, COACH)])], avec()); return [c.poses.length, c.avant, c.apres]; };
      expect(jouer(2)).toEqual([1, 6, 4]);
      expect(jouer(3)).toEqual([0, 7, 7]);
    });
    test('jamais plus de séries de jambes qu’avant ; une séance sans jambes ne reçoit rien', () => {
      const fentes = plein().map((r) => Object.assign(r, { exercices: r.exercices.filter((e) => e.exercise_slug !== 'split_squat_bulgare').concat(r.id === 'A' ? [ligne('extension_mollets_debout_machine', 3, 10, COACH)] : []) }));
      expect(parts(fentes)).toEqual([0, []]);                        // une jambe à la fois ajouterait deux séries de jambes
      const rts = plein(), t = rts[0].exercices.pop();
      rts.push(routine('C', [ligne('developpe_couche_barre', 3, 8, COACH), ligne('tirage_vertical_large', 3, 10, COACH), t]));
      expect(parts(rts)).toEqual([0, []]);
    });
  });
  test('le haut du corps, ou une personne protégée : aucun renfort', () => {
    [avec({ sport: 'escalade' }), avec({}, { protegee: true })].forEach((f) => expect(A.changements(PROG(), f).poses).toEqual([]));
  });
  test('aucun mot ne promet : ni blessure, ni prévention, ni vitesse', () => {
    slugs(PROG()).concat('step_up_haltere', 'leg_curl_assis', 'fente_laterale').map(A.motsDuRenfort).filter(Boolean).forEach((m) => expect(m).not.toMatch(/bless|prév|protèg|vite|évite/i));
  });
});

describe('deux séances pour tout le corps', () => {
  const structureDe = (rt) => Mo.structureDeRoutine(rt.exercices.map((l) => ({ exercise_slug: l.exercise_slug, series: Array.from({ length: l.series + (l.reculs || 0) }, () => ({ type: 'travail' })) })), cat);
  const duree = (rt) => Mo.dureeEstimee(structureDe(rt), null);
  test('⚠️ sur les programmes du coach : les deux gestes y sont, aucun muscle de jambes ne sort, la durée tient', () => {
    const manques = [];
    ['muscle', 'force', 'les_deux', 'forme'].forEach((objectif) => ['trail', 'velo', 'equipe'].forEach((s) => {
      const p = C.construireLeProgramme(cat, { jours: 2, objectif, materiel: 'salle_complete', anciennete: '3_5_ans', plus65: null, faits: {}, priorites: [], ecartes: [], cible: 45 }, { cible: 45, priorites: [], catalogue: cat, refusPaires: [], structureDe });
      const rts = p.routines || p, x = A.programme(rts, faits({ sport: sport({ sport: s }), peut: () => true, duree, limite: 45 * 60 }));
      const vus = [].concat(...x.routines.map((r) => r.exercices));
      expect(x.routines).toHaveLength(rts.length);
      vus.forEach((l) => { expect(l.exercise_slug in cat).toBe(true); expect(l.series).toBeGreaterThan(0); });
      const direct = (l, m) => l.some((r) => r.exercices.some((e) => cat[e.exercise_slug].muscles_primaires.includes(m)));
      ['quadriceps', 'ischio_jambiers', 'fessiers'].forEach((m) => { if (direct(rts, m)) expect([objectif, s, m, direct(x.routines, m)]).toEqual([objectif, s, m, true]); });
      const r = A.renfortDe(x.routines, sport({ sport: s }), x.poses);
      x.routines.forEach((rt, i) => expect(duree(rt)).toBeLessThanOrEqual(Math.max(45 * 60, duree(rts[i])) + 180));
      expect(r.lignes.length + r.manque.length).toBe(2);
      expect(r.lignes.length).toBeGreaterThan(0);
      if (r.manque.length) manques.push(objectif + ' ' + s);
      expect(x.series).toBe(vus.reduce((n, l) => n + l.series + (l.reculs || 0), 0));
    }));
    expect(manques).toEqual(['muscle equipe', 'force equipe', 'les_deux equipe', 'forme equipe']);   // le pas de côté : aucune fente latérale dans ce catalogue d'essai
  });
  test('⚠️ DISCRIMINANT — le curl et l’écarté enchaînés cèdent aux deux gestes ; les bras en priorité restent ; seul, le voisin n’est plus lié', () => {
    const l = (exercise_slug, series, reps, g) => ({ exercise_slug, series, reps, groupe_superset: g || null });
    const rts = () => [{ exercices: [l('squat_barre', 3, 4), l('tirage_poitrine_poulie', 4, 9), l('developpe_militaire_barre', 4, 9), l('leg_curl_assis', 2, 12)] },
      { exercices: [l('developpe_couche_barre', 3, 4), l('souleve_de_terre_barre', 3, 4), l('rowing_poulie_assis', 3, 10), l('ecarte_haltere', 3, 12, 1), l('curl_biceps_barre_ez', 2, 12, 1)] }];
    const jouer = (o) => A.programme(rts(), faits(Object.assign({ peut: () => true, duree: (rt) => rt.exercices.length * 60, limite: 60 }, o)));
    const noms = (x) => x.routines[1].exercices.map((e) => e.exercise_slug), deux = jouer();
    expect(deux.poses).toHaveLength(2);
    expect(noms(deux)).toEqual(['developpe_couche_barre', 'souleve_de_terre_barre'].concat(deux.poses, 'rowing_poulie_assis'));
    const bras = jouer({ priorites: ['bras'] });
    expect(noms(bras)).toContain('curl_biceps_barre_ez');
    expect(bras.routines[1].exercices.filter((e) => e.groupe_superset)).toEqual([]);
  });
  test('le choix : quatre séances ou plus, un sport de jambes, un dossier à retrouver ; pas conseillé avec un seul jour de sport ou une priorité', () => {
    const f = (o) => Object.assign({ protegee: false, dossier: 'Prog', nombre: 4, priorites: [] }, o);
    expect(A.choixDesSeances(sport(), f())).toEqual({ conseille: true });
    expect(A.choixDesSeances(sport({ jours: 'change' }), f())).toEqual({ conseille: true });
    expect([A.choixDesSeances(sport({ jours: [7] }), f()), A.choixDesSeances(sport(), f({ priorites: ['dos'] }))]).toEqual([{ conseille: false }, { conseille: false }]);
    expect([f({ nombre: 3 }), f({ dossier: null }), f({ protegee: true })].map((x) => A.choixDesSeances(sport(), x))).toEqual([null, null, null]);
    expect([A.choixDesSeances(sport({ sport: 'escalade' }), f()), A.choixDesSeances({ non: true }, f())]).toEqual([null, null]);
  });
  test('ce qui reste à faire : poser une fois ; rendre quand la muscu redevient principale ; rien tant que la question n’est pas répondue', () => {
    const deux = { neuf: 'Muscu pour le trail', dossier: 'Prog' }, non = { non: true };
    expect([A.aFaire(sport(), false, 'Prog', null), A.aFaire(sport(), true, 'Prog', null), A.aFaire(sport(), false, deux.neuf, deux), A.aFaire(sport({ garde: 'Prog' }), false, 'Prog', null), A.aFaire(sport({ dabord: undefined }), false, 'Prog', null)]).toEqual(['poser', null, null, null, null]);
    expect([A.aFaire(non, false, 'Prog', deux), A.aFaire(non, true, 'Prog', null), A.aFaire(non, false, deux.neuf, deux), A.aFaire(null, true, 'Prog', null)]).toEqual([null, 'rendre', 'rendre', null]);
  });
});

test('le trail devient l’escalade : des séances encore réglées reviennent, le sport reste', () => {
  const grimpe = sport({ sport: 'escalade', ops: [{ r: 'a', o: 1 }], garde: 'x', deux: { neuf: 'n', dossier: 'd' } });
  expect([A.aFaire(grimpe, true, 'Prog', null), A.aFaire(grimpe, false, 'n', { neuf: 'n', dossier: 'd' })]).toEqual(['rendre', 'rendre']);
  expect(A.sansReglage(carte({ ops: [1], garde: 'x', deux: {} }).autre_sport)).toEqual(carte().autre_sport);
});
test('un dossier renommé : la réponse le suit ; un autre nom ne touche à rien', () => {
  const c = carte({ garde: 'Prog', deux: { neuf: 'Muscu pour le trail', dossier: 'Prog', jours: 4, construit: { dossier: 'Prog', le: 'J' } } }).autre_sport;
  expect(A.dossierRenomme(c, 'Prog', 'Hiver')).toMatchObject({ garde: 'Hiver', deux: { neuf: 'Muscu pour le trail', dossier: 'Hiver', jours: 4, construit: { dossier: 'Hiver', le: 'J' } } });
  expect(A.dossierRenomme(c, 'Muscu pour le trail', 'Trail').deux.neuf).toBe('Trail');
  expect(A.dossierRenomme(c, 'Autre', 'X')).toBe(c);
  expect(A.dossierRenomme(undefined, 'Autre', 'X')).toBeUndefined();
});
test('⚠️ programme neuf plein : le renfort ne prend une place que si la séance tient, à trois minutes près', () => {
  const rts = [{ exercices: [{ exercise_slug: 'squat_barre', series: 3, reps: 8 }, { exercise_slug: 'souleve_de_terre_roumain_barre', series: 2, reps: 8 }] }, { exercices: [{ exercise_slug: 'souleve_de_terre_barre', series: 3, reps: 8 }] }];
  const jouer = (enPlus) => A.programme(rts, faits({ peut: (s) => /^step_up|^split_squat/.test(s), limite: 100, duree: (rt) => (rt.exercices.some((l) => /^step_up|^split_squat/.test(l.exercise_slug)) ? 100 + enPlus : 100) })).poses;
  expect([jouer(180).length, jouer(181).length]).toEqual([1, 0]);
});

describe('le brouillon de la question', () => {
  const b = (o) => Object.assign({ sport_principal: 'non', as_sport: 'trail', as_nom: null, as_zone: null, as_jours: [] }, o);
  test('aucun jour touché : aucun jour fixe ; un sport inconnu attend sa réponse', () => {
    expect(A.carteDuBrouillon(b(), {}, 'J')).toEqual({ sport: 'trail', jours: 'change', dabord: 'sport', le: 'J' });
    expect(A.carteDuBrouillon(b({ as_sport: 'autre', as_nom: 'capoeira' }), {}, 'J')).toBeNull();
    expect(A.carteDuBrouillon(b({ sport_principal: null }), {}, 'J')).toBeNull();
  });
  test('« Oui, la muscu » garde le journal des séances changées, qui les rendra ; rendues, il part', () => {
    const c = carte({ ops: [{ r: 'a', o: 1 }], garde: 'Prog', deux: { neuf: 'n', dossier: 'd' } });
    expect(A.carteDuBrouillon(b({ sport_principal: 'oui' }), c, 'J')).toEqual({ non: true, sport: 'trail', jours: [3, 7], le: 'J', ops: [{ r: 'a', o: 1 }], deux: { neuf: 'n', dossier: 'd' } });
    expect(A.muscuPrincipale(c.autre_sport, 'J', true)).toEqual({ non: true, sport: 'trail', jours: [3, 7], le: 'J' });
  });
  test('la question relue : répondue, ou à confirmer', () => {
    expect([A.brouillon({}), A.brouillon(carte()), A.brouillon(carte({ dabord: undefined })), A.brouillon(carte({ dabord: 'muscu' }))].map((x) => x.sport_principal)).toEqual([null, 'non', null, 'oui']);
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
    const r = J.defaire(siennes, ops, []).routines;
    expect(dites(r[1])[0]).toBe('squat_barre 4/4/4');
    expect(dites(r[3])[1]).toBe('split_squat_bulgare 10/10/10/10');
    expect(dites(r[1])[3]).toBe('extension_jambes 12/12/12');
  });
  test('⚠️ une priorité posée après a remis l’exercice retiré : rien ne se perd, dans les deux ordres', () => {
    const rts = PROG(), { apres, ops } = pose(rts);
    const muscle = { r: 'Bas A', o: 2, plus: ['extension_jambes'], avant: [], monte: [], moins: [] };
    const avecMuscle = apres.map((r) => (r.id === 'Bas A' ? Object.assign({}, r, { exercices: R.renumeroter(r.exercices.concat(ligne('extension_jambes', 2, 12))) }) : r));
    const d = J.defaire(avecMuscle, ops, [muscle]);
    expect(sig(J.defaire(d.routines, d.autres, []).routines)).toEqual(sig(rts));
    const e = J.defaire(avecMuscle, [muscle], ops);
    expect(sig(J.defaire(e.routines, e.autres, []).routines)).toEqual(sig(rts));
  });
  test('⚠️ une priorité a raccourci un exercice, le sport l’a retiré : arrêtés dans les deux ordres, toutes ses séries reviennent', () => {
    const rts = PROG(), cinq = change(rts, 'Bas B', 'leg_curl_assis', (e) => Object.assign({}, e, { series: ligne('leg_curl_assis', 5, 10).series }));
    const retirees = [4, 3, 2].map((i) => ({ i, e: { type_serie: 'travail', reps: 10 } }));
    const muscle = { r: 'Bas B', o: 1, plus: [], avant: [], monte: [], moins: [{ s: 'leg_curl_assis', de: 5, a: 2, series: retirees }] };
    const court = change(cinq, 'Bas B', 'leg_curl_assis', (e) => Object.assign({}, e, { series: e.series.slice(0, 2) }));
    const c = A.changements(court, faits({ rang: 2 })), ops = c.seances.map((x) => x.op), apres = poser(court, c);
    expect(dites(apres[3]).join()).not.toMatch(/leg_curl_assis/);
    [[[muscle], ops], [ops, [muscle]]].forEach(([d, reste]) => { const x = J.defaire(apres, d, reste); expect(sig(J.defaire(x.routines, x.autres, []).routines)).toEqual(sig(cinq)); });
  });
  test('une série de plus posée après par un muscle : le compte tient dans les deux ordres', () => {
    const rts = PROG(), { apres, ops } = pose(rts), muscle = { r: 'Bas A', o: 2, plus: [], avant: [], monte: [{ s: 'squat_barre', de: 3, a: 4 }], moins: [] };
    const avec = change(apres, 'Bas A', 'squat_barre', (e) => Object.assign({}, e, { series: e.series.concat(Object.assign({}, e.series[2])) }));
    [[ops, [muscle]], [[muscle], ops]].forEach(([d, reste]) => { const x = J.defaire(avec, d, reste); expect(sig(J.defaire(x.routines, x.autres, []).routines)).toEqual(sig(rts)); });
  });
});

describe('les journaux ensemble', () => {
  test('le prochain « oui » vient après ceux de tous ; une séance réécrite sort du journal du sport, sans toucher « Ta priorité »', () => {
    const cartes = carte({ dabord: 'sport', ops: [{ r: 'a', o: 1 }, { r: 'b', o: 1 }] });
    expect(J.rangSuivant(Object.assign({ ta_priorite: { r: 'oui', ops: [{ r: 'a', o: 2 }] } }, cartes))).toBe(3);
    expect([J.rangSuivant(cartes), J.rangSuivant({})]).toEqual([2, 1]);
    const apres = P.sansLesSeances(cartes, ['a'], '2026-12-27');
    expect(apres.autre_sport.ops).toEqual([{ r: 'b', o: 1 }]);
    expect(apres.autre_sport.jours).toEqual([3, 7]);
    expect(apres.ta_priorite).toBeUndefined();
    expect(P.sansLesSeances(carte(), null, '2026-12-27').autre_sport.ops).toBeUndefined();
  });
});
