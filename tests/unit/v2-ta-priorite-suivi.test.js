// tests/unit/v2-ta-priorite-suivi.test.js
//
// « Ta priorité », le suivi (25/12/2026, v2-atelier/specs/deltas/2026-12-25-ta-priorite-suivi.md) : l'essai, les descentes après un essai raté, le point des 8 semaines.
//
// Environnement jsdom (PAS de docblock `node`) : `rendu.js` se termine par `this`.
process.env.TZ = 'Europe/Paris';
const fs = require('fs');
const path = require('path');
const vm = require('vm');
['modele', 'semaine', 'palier', 'periode', 'moteur', 'profil', 'routines', 'equilibres', 'generateur', 'seance', 'point', 'journal-seances', 'priorite'].forEach((m) => require('../../v2/js/' + m + '.js'));
const Plan = require('../../v2/js/plan.js');
const P = window.THPriorite, J = window.THJournalSeances, R = window.THRoutines, S = window.THSeance, M = window.THMoteur, Point = window.THPoint;

const net = (t) => String(t).replace(/\u00a0/g, ' ');
const AUJ = '2027-03-01', T = AUJ + 'T17:00:00.000Z';
const ilYA = (n) => M.ajouterJours(AUJ, -n);
// Une séance avec des tractions, `n` jours avant : `reps` par série ; `gestes`.
const g = (n, reps, gestes) => ({ seance: { id: 's' + n, debut: ilYA(n) + 'T17:00:00.000Z', gestes: gestes || [] }, series: reps.map((r, i) => ({ id: n + '-' + i, type_serie: 'travail', charge_kg: null, reps: r, rang: i + 1, exercise_slug: 'tractions' })) });
const essai = (vise) => [{ geste: 'essai_priorite', slug: 'tractions', vise }], refus = [{ geste: 'essai_priorite_refus', slug: 'tractions' }];
const faits = (groupes, o) => Object.assign({ groupes, seances: groupes.map((x) => x.seance), jours: groupes.map((x) => M.jourCivil(x.seance.debut)).sort(), le: ilYA(40), depart: 1, maintenant: T, declare: null }, o);
const quand = (groupes, o) => P.prochainEssai(faits(groupes, o));
const ouvert = (groupes, o) => { const p = quand(groupes, o); return P.essaiOuvert(p, AUJ) ? p.vise : null; };
const unes = (...jours) => jours.map((n) => g(n, [1, 1, 1]));

describe('l’essai : quand', () => {
  test('⚠️ DISCRIMINANT — quatre semaines sans changement, pas un jour avant, et quatre séances', () => {
    expect(ouvert(unes(27, 20, 13, 6), { le: ilYA(28) })).toBe(2);
    expect(ouvert(unes(26, 20, 13, 6), { le: ilYA(27) })).toBeNull();
    expect(quand(unes(26, 20, 13, 6), { le: ilYA(27) })).toEqual({ vise: 2, le: M.ajouterJours(AUJ, 1), manquent: 0 });
    expect(quand(unes(20, 13, 6), { le: ilYA(28) }).manquent).toBe(1);
  });
  test('⚠️ DISCRIMINANT — son nombre a bougé : quatre semaines repartent de ce jour-là', () => {
    const s = [g(35, [1, 1, 1]), g(20, [2, 1, 1]), g(13, [1, 1, 1]), g(6, [2, 1, 1])];
    expect(quand(s)).toEqual({ vise: 3, le: M.ajouterJours(ilYA(20), 28), manquent: 0 });
  });
  test('partie de zéro, la première réussie il y a peu : pas déjà la deuxième', () => {
    expect(quand(unes(20, 13, 6, 3), { depart: 0 }).le).toBe(M.ajouterJours(ilYA(20), 28));
  });
  test('après un essai, passé ou non : quatre semaines ; un essai annulé ne compte pas', () => {
    const s = (gestes) => [g(38, [1]), g(20, [1], gestes), g(15, [1]), g(10, [1]), g(5, [1])];
    expect(ouvert(s([]))).toBe(2);
    expect(ouvert(s(essai(2)))).toBeNull();
    expect(ouvert(s(essai(2).concat([{ geste: 'essai_priorite_annule', slug: 'tractions' }])))).toBe(2);
  });
  test('« Pas aujourd’hui » : reproposé à la séance suivante, une fois, puis dans quatre semaines', () => {
    const s = (a, b) => [g(39, [1]), g(20, [1]), g(12, [1], a), g(5, [1], b)];
    expect(ouvert(s([], refus))).toBe(2);
    expect(quand(s(refus, refus)).le).toBe(M.ajouterJours(ilYA(5), 28));
  });
  test('une coupure : la reprise d’abord ; six d’affilée : plus rien à essayer ; on ne sait pas : rien', () => {
    expect(quand(unes(59, 50, 45, 29), { le: ilYA(60) })).toBeNull();
    expect(quand(unes(59, 50, 45, 28), { le: ilYA(60) })).not.toBeNull();
    expect(quand([g(39, [6]), g(20, [6]), g(12, [6]), g(5, [6])])).toBeNull();
    expect(quand([], { jours: [ilYA(5)] })).toBeNull();
  });
  test('partie de zéro : une traction, après quatre semaines d’aide', () => {
    expect(ouvert([], { declare: 0, jours: [38, 25, 12, 5].map(ilYA) })).toBe(1);
    expect(quand([], { declare: 0, jours: [12, 5].map(ilYA) }).manquent).toBe(2);
  });
});

describe('l’essai : en séance', () => {
  const lu = (seances, o) => M.consigneDExercice(seances, undefined, T, Object.assign({ slug: 'tractions', mesure: 'reps', objectif: 'muscle', equipement: 'aucun', intention: 'progresser', reglage: 'normal' }, o));
  const jaune = (r) => net(r.libelles.jaune.join(''));
  test('la première série seule monte ; une reprise n’essaie rien', () => {
    const r = lu(unes(9, 4), { chemin: { vises: P.avecLEssai([1, 1], 2), essai: true } });
    expect([jaune(r), r.consigne.ligne.vises]).toEqual(['2 reps, à l\'essai', [2, 1]]);
    expect(net(r.libelles.gris)).toMatch(/Un essai sur ta première série seulement\./);
    expect(jaune(lu(unes(60, 55), { chemin: { vises: [2, 1], essai: true } }))).toBe('1 rep par série');
  });
  test('⚠️ DISCRIMINANT — jamais une rep, ou zéro la dernière fois : « 1 rep sans aide, à l’essai », pas « autant que tu peux »', () => {
    [[], [g(30, [0])]].forEach((s) => {
      expect(net(lu(s, { chemin: { vises: [1], essai: true } }).libelles.gris)).toBe('1 rep sans aide, à l\'essai.');
      expect(net(lu(s, {}).libelles.gris)).not.toMatch(/essai\.$/);
    });
  });
  test('les gestes : le dernier fait foi, le nombre visé est gardé', () => {
    let se = { gestes: [] };
    se = S.noterGeste(se, { geste: 'essai_priorite', slug: 'tractions', vise: 2 });
    expect(P.essaiDeLaSeance(se)).toEqual({ vise: 2 });
    se = S.noterGeste(se, { geste: 'essai_priorite_annule', slug: 'tractions' });
    expect(P.essaiDeLaSeance(se)).toBeNull();
    se = S.noterGeste(se, { geste: 'essai_priorite_refus', slug: 'tractions' });
    expect(P.essaiDeLaSeance(se)).toEqual({ refus: true });
  });

  // Le plan : une séance d'un exercice, sa consigne, et l'essai que l'app annonce.
  const seance = (slug, faites) => { let n = 0; const id = () => 'x' + (++n); let se = S.ajouterExercice(S.creer({ id: 'S', userId: 'u', idSerie: id }), slug, id, { series: 3 });
    if (faites) se.exercices[0].series[0] = Object.assign({}, se.exercices[0].series[0], { reps: 2, validee_a: T }); return se; };
  const plan = (o) => {
    const slug = o.slug || 'tractions', c = lu(unes(9, 4), { chemin: { vises: o.pose ? [2, 1] : [1, 1], essai: o.pose === true } });
    const p = Plan.planDeSeance({ seance: Object.assign(seance(slug, o.faite), o.seance), consignes: { [slug]: { consigne: c.consigne, contexte: {}, mesure: 'reps', equipement: 'aucun' } }, reglage: 'normal', intention: 'progresser', paris: [],
      essaiPriorite: o.sans ? null : Object.assign({ slug, devant: false, propose: !o.pose }, P.carteDeLEssai(2, [1, 1])) });
    return p.exercices[0];
  };
  test('⚠️ DISCRIMINANT — la carte se pose avant la première série, est la seule de l’exercice, et part avec la série faite', () => {
    const x = plan({});
    expect([x.carteEssai.vise, x.essaiPose, x.file.carte]).toEqual([2, null, 'autre']);
    expect(plan({ faite: true }).carteEssai).toBeNull();
    expect(plan({ sans: true }).carteEssai).toBeNull();
    expect(plan({ seance: { edition: true } }).carteEssai).toBeNull();
  });
  test('⚠️ DISCRIMINANT — posé : aucun pari sur sa série, les autres gardent le leur ; « Annuler » est là', () => {
    const x = plan({ pose: true });
    expect([x.carteEssai, x.essaiPose.annuler, x.paris.map((q) => q !== null)]).toEqual([null, 'Annuler', [false, true, true]]);
    expect(plan({}).paris.map((q) => q !== null)).toEqual([true, true, true]);
  });
  test('⚠️ DISCRIMINANT — la traction ajoutée pour l’essai ne se propose jamais pour la routine, même réussie', () => {
    let n = 0; const id = () => 'y' + (++n);
    const avec = (gestes) => {
      const se = S.essayerUneRep(Object.assign(seance('traction_assistee'), { gestes }), 0, 'tractions', id, 150);
      se.exercices[0].series[0] = Object.assign({}, se.exercices[0].series[0], { reps: 1, validee_a: T });
      expect(se.exercices[0].repos_cible_s).toBe(150);
      return S.exercicesPourLaRoutine(se).map((e) => e.exercise_slug);
    };
    expect(avec(essai(1))).toEqual(['traction_assistee']);
    expect(avec([])).toEqual(['tractions', 'traction_assistee']);   // « Essayer une rep » hors priorité : inchangé
  });
});

describe('⚠️ DISCRIMINANT R140-1 — à 0 rep, aucune « première fois »', () => {
  const Modele = window.THModele, w = (slug, reps) => ({ exercise_slug: slug, type_serie: 'travail', reps, charge_kg: 0 }), h = (n, ...series) => ({ debut: ilYA(n) + 'T17:00:00.000Z', series });
  const index = { traction_assistee: { slug: 'traction_assistee', echelle: 'tractions', echelle_rang: 1, nature: 'force' }, tractions: { slug: 'tractions', echelle: 'tractions', echelle_rang: 3, nature: 'force' }, haut: { slug: 'haut', echelle: 'tractions', echelle_rang: 4, nature: 'force' } };
  const marche = (histo, series, i) => Modele.recordsBattus(histo, { debut: T, series }, i || 0, { marche: { index, passees: histo } }).records.filter((x) => x.type === 'marche');
  test('ni aujourd’hui, ni en effaçant la vraie, plus tard ou à la série suivante', () => {
    const avant = h(30, w('traction_assistee', 8));
    expect(marche([avant], [w('tractions', 0)])).toEqual([]);
    expect(marche([avant, h(10, w('tractions', 0))], [w('tractions', 1)])).toMatchObject([{ valeur: 3, ancien: 1 }]);
    expect(marche([avant], [w('tractions', 0), w('tractions', 1)], 1)).toHaveLength(1);
    expect(marche([avant, h(10, w('tractions', 1))], [w('tractions', 1)])).toEqual([]);
    expect(marche([avant, h(10, w('tractions', 0))], [w('haut', 1)])).toMatchObject([{ ancien: 1, ancien_slug: 'traction_assistee' }]);
  });
  test('une tenue en secondes, sans reps, reste une première fois', () => {
    expect(marche([h(30, w('traction_assistee', 8))], [{ exercise_slug: 'tractions', type_serie: 'travail', duree_s: 10 }])).toHaveLength(1);
  });
});

const fiche = (slug, prim) => ({ slug, nom: slug, mesure: 'reps', charge: 'aucune', equipement: 'aucun', muscles_primaires: prim, muscles_secondaires: [], muscles_stabilisateurs: [], actif: true, parent: null });
const cat = {};
[fiche('tractions', ['grand_dorsal']), fiche('traction_assistee', ['grand_dorsal']), fiche('traction_negative', ['grand_dorsal']), fiche('rowing', ['haut_du_dos']), fiche('curl', ['biceps'])].forEach((x) => { cat[x.slug] = x; });
const l = (slug, n, reps, o) => Object.assign({ exercise_slug: slug, repos_cible_s: 90, groupe_superset: null, note: null, zone: null, series: Array.from({ length: n }, () => R.enSaisie({ type_serie: 'travail', reps_visees: reps })) }, o);
const rt = (id, ...exercices) => ({ id, nom: id, dossier: 'Mon programme', exercices });
const op = (r) => ({ r, o: 1, plus: ['tractions', 'traction_assistee'], avant: [], moins: [], monte: [] });
const dits = (r) => r.exercices.map((e) => e.exercise_slug + ' ' + e.series.map((s) => s.reps).join(','));

describe('après un essai raté', () => {
  test('raté, passé, posé sans être fait, annulé ; seul le dernier compte', () => {
    const lire = (...s) => P.essaiRate(s, s.map((x) => x.seance), ilYA(40));
    expect(lire(g(5, [1, 1], essai(2)))).toEqual({ vise: 2, faites: 1, jour: ilYA(5) });
    expect(lire(g(5, [0], essai(1)))).toEqual({ vise: 1, faites: 0, jour: ilYA(5) });
    expect(lire(g(5, [2, 1], essai(2)))).toBeNull();
    expect(lire(g(35, [1], essai(2)), g(5, [2], essai(2)))).toBeNull();
    expect(P.essaiRate([], [g(5, [1], essai(2)).seance], ilYA(40))).toBeNull();
    expect(lire(g(45, [1], essai(2)))).toBeNull();   // avant cette priorité
    // R140-2 — passé plus tard, un jour ordinaire : la carte se tait ; pas encore : elle dit le meilleur depuis l'essai, jamais celui d'avant.
    expect(lire(g(12, [1], essai(2)), g(5, [2, 1]))).toBeNull();
    expect(lire(g(20, [2], []), g(12, [1], essai(3)), g(5, [2, 1]))).toEqual({ vise: 3, faites: 2, jour: ilYA(12) });
    expect(lire(g(20, [3], []), g(12, [1], essai(3)))).toMatchObject({ faites: 1 });
  });
  const rts = () => [rt('A', l('tractions', 3, 1), l('traction_assistee', 3, 8), l('curl', 3, 12)), rt('B', l('tractions', 3, 1, { groupe_superset: 's' }), l('rowing', 3, 9, { groupe_superset: 's' }), l('traction_assistee', 3, 8)), rt('C', l('curl', 3, 12))];
  const f = (o) => Object.assign({ protegee: false, plus65: false, possible: () => true, catalogue: cat, priorites: ['tractions'], rang: 2, limiteS: null }, o);
  test('⚠️ DISCRIMINANT — 2 × 3 descentes, dans la dernière séance du chemin seulement, jamais au milieu d’un superset ; « Arrêter » les retire', () => {
    const ops = [op('A'), op('B')], avant = rts(), s = P.descentes(avant, ops, f());
    expect(s.map((x) => x.routine_id)).toEqual(['B']);
    expect(dits({ exercices: s[0].voulues })).toEqual(['tractions 1,1,1', 'rowing 9,9,9', 'traction_negative 3,3', 'traction_assistee 8,8,8']);
    const apres = avant.map((r) => (r.id === 'B' ? Object.assign({}, r, { exercices: s[0].voulues }) : r));
    expect(P.descentes(apres, ops.concat(s[0].op), f())).toEqual([]);   // déjà là
    expect(J.defaire(apres, ops.concat(s[0].op), []).routines.map(dits)).toEqual([['curl 12,12,12'], ['rowing 9,9,9'], ['curl 12,12,12']]);
  });
  test('⚠️ DISCRIMINANT — jamais pour un débutant, en but Forme, à 65 ans et plus, ni un mouvement écarté', () => {
    [{ protegee: true }, { plus65: true }, { possible: () => false }].forEach((o) => expect(P.descentes(rts(), [op('A'), op('B')], f(o))).toEqual([]));
  });
  test('les mots', () => {
    expect(net(P.faitDesDescentes({ vise: 2, faites: 1 }))).toBe('Ton essai de 2 d’affilée : 1 pour l’instant. Le coach te propose d’ajouter des descentes lentes, une fois par semaine.');
    expect(net(P.faitDesDescentes({ vise: 1, faites: 0 }))).toMatch(/^Ton essai de 1 : pas encore\./);
  });
});

describe('le point des 8 semaines', () => {
  const dit = (c) => net(P.pointDesTractions(Object.assign({ depuisLePoint: false, aide: null }, c), 8));
  test('les tractions : le fait, comparé au départ ou au dernier point', () => {
    expect(dit({ n: 2, avant: 1 })).toBe('8 semaines sur tes tractions : tu en fais 2 d’affilée, contre 1 au départ.');
    expect(dit({ n: 3, avant: 2, depuisLePoint: true })).toBe('8 semaines sur tes tractions : tu en fais 3 d’affilée, contre 2 au dernier point.');
    expect(dit({ n: 1, avant: 1, aide: { debut: 30, fin: 20 } })).toBe('8 semaines sur tes tractions : tu en fais 1, comme au départ. L’aide est passée de 30 kg à 20 kg.');
    expect(dit({ n: 1, avant: 0 })).toBe('8 semaines sur tes tractions : la première est faite.');
    expect(dit({ n: 2, avant: 0 })).toBe('8 semaines sur tes tractions : tu en fais 2 d’affilée, et aucune au départ.');
    expect(dit({ n: null, avant: 0 })).toBe('8 semaines sur tes tractions : pas encore une sans aide.');
    expect(dit({ n: 6, avant: 1 })).toBe('Tu fais 6 tractions d’affilée, contre 1 au départ. C’est le bout de ce chemin : elles avancent maintenant comme tes autres exercices.');
    expect([1, 0, 4, 6].map(P.continuer)).toEqual(['Continuer vers 3', 'Continuer', 'Continuer vers 6', 'Garder ces séances']);
  });
  test('un muscle : ses exercices qui avancent, et ses séries', () => {
    expect(net(P.pointDuMuscle({ nom: 'Dos', compte: '2 exercices sur 3 avancent', series: 12, avant: 10 }, 8))).toBe('8 semaines avec Dos en priorité : 2 exercices sur 3 avancent, avec 12 séries par semaine, contre 10 avant.');
    expect(net(P.pointDuMuscle({ nom: 'Dos', compte: null, series: 12, avant: 12 }, 8))).toBe('8 semaines avec Dos en priorité : 12 séries par semaine.');
  });

  describe('dans l’app (le vrai code d’app.js)', () => {
    const app = fs.readFileSync(path.join(__dirname, '../../v2/js/app.js'), 'utf8');
    const f = (n) => { const m = new RegExp('^  (async )?function ' + n + '\\(', 'm').exec(app); if (!m) throw new Error(n); const ligne = app.slice(m.index, app.indexOf('\n', m.index)); return / }$/.test(ligne) ? ligne : app.slice(m.index, app.indexOf('\n  }\n', m.index) + 5); };
    // `jours` : les jours des séances du chemin ; `n` : ce qu'elle fait aujourd'hui.
    const bac = (o) => {
      const ctx = Object.assign({ Modele: window.THModele, Priorite: P, Point, Moteur: M, Profil: window.THProfil, Object, Promise, jours: [], n: 1, e: { le: ilYA(70), n: 1 }, muscles: {}, joursM: [], cartes: { ta_priorite: { r: 'oui', le: ilYA(70), n: 1, ops: ['x'] } },
        profil: { intention: 'progresser' }, niveauSeancesCompletes: true, etatRoutines: { code: 'ok' }, premiereLecture: () => false, jourDuJour: () => AUJ, prioriteEnCours: () => ctx.e, musclesEnCours: () => ctx.muscles, musclesMontres: () => Object.keys(ctx.muscles),
        meilleurDeTractions: () => ctx.n, groupesDuChemin: () => [{ slug: 'tractions', groupes: ctx.jours.map((j) => ({ seance: { id: j, debut: j + 'T17:00:00.000Z' }, series: [{ type_serie: 'travail', reps: 1, charge_kg: null }] })) }],
        joursDuMuscle: () => ctx.joursM, compteDuMuscle: () => null, seriesDuMuscle: () => 12, reponsesDesCartes: () => ctx.cartes, noterLesReponses: (c) => { ctx.cartes = c; return Promise.resolve(); } }, o);
      vm.createContext(ctx);
      vm.runInContext([f('pointDeLaPriorite'), f('estUneBarre'), f('continuerLaPriorite')].join('\n'), ctx);
      return ctx;
    };
    const lire = (c) => vm.runInContext('pointDeLaPriorite()', c);
    const semaines = (n) => Array.from({ length: n }, (_, i) => ilYA(7 * (i + 1) + 1));
    test('⚠️ DISCRIMINANT — huit semaines faites, pas sept ; aucune séance : aucun bilan ; en carnet, rien', () => {
      expect(lire(bac({ jours: semaines(8) })).continuer).toBe('Continuer vers 3');
      expect(lire(bac({ jours: semaines(7) }))).toBeNull();
      expect(lire(bac({}))).toBeNull();
      expect(lire(bac({ jours: semaines(8), profil: { intention: 'entretien' } }))).toBeNull();
    });
    test('⚠️ DISCRIMINANT — une coupure fait repartir le compte', () => {
      const c = semaines(9); c.splice(4, 2);   // deux semaines sans rien au milieu
      expect(lire(bac({ jours: c, e: { le: ilYA(80), n: 1 } }))).toBeNull();
    });
    test('⚠️ DISCRIMINANT — « Continuer » note le jour et le nombre, garde le journal, et la carte ne revient qu’après huit autres semaines', () => {
      const c = bac({ jours: semaines(8), n: 2 });
      vm.runInContext('continuerLaPriorite(pointDeLaPriorite())', c);
      expect(c.cartes.ta_priorite).toMatchObject({ r: 'oui', n: 1, ops: ['x'], point: { n: 2 } });
      c.e = Object.assign({}, c.e, { point: c.cartes.ta_priorite.point });
      expect(lire(c)).toBeNull();
    });
    test('six d’affilée : tout de suite, une fois', () => {
      expect(lire(bac({ jours: semaines(3), n: 6 })).continuer).toBe('Garder ces séances');
      expect(lire(bac({ jours: semaines(3), n: 6, e: { le: ilYA(70), n: 1, point: { le: ilYA(30), n: 6 } } }))).toBeNull();
    });
    test('tractions et muscle ensemble : une seule carte, deux faits ; la page répond à l’un sans l’autre', () => {
      const c = bac({ jours: semaines(8), joursM: semaines(8), muscles: { dos: { le: ilYA(70), n: 10, ops: [] } }, cartes: { ta_priorite: { r: 'oui' }, ta_priorite_muscles: { dos: { le: ilYA(70), n: 10, ops: ['y'] } } } });
      expect(Object.keys(lire(c).phrases)).toEqual(['tractions', 'dos']);
      vm.runInContext("continuerLaPriorite(pointDeLaPriorite(), 'dos')", c);
      expect([c.cartes.ta_priorite, c.cartes.ta_priorite_muscles.dos]).toEqual([{ r: 'oui' }, { le: ilYA(70), n: 10, ops: ['y'], point: expect.any(String) }]);
    });
  });
  test('trois jours sur l’accueil, celui-ci compris', () => {
    expect(Point.encoreSurLAccueil(null, 'priorite:x', 'j1')).toBe(true);
    expect(Point.encoreSurLAccueil({ fin: 'priorite:x', jours: ['j1', 'j2', 'j3'] }, 'priorite:x', 'j3')).toBe(true);
    expect(Point.encoreSurLAccueil({ fin: 'priorite:x', jours: ['j1', 'j2', 'j3'] }, 'priorite:x', 'j4')).toBe(false);
  });
});
