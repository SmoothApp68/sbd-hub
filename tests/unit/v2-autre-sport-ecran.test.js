/** @jest-environment node */
// « Mon sport principal » (26/12/2026, specs/deltas/2026-12-26-mon-sport-principal.md) : la question, ce qui s'écrit, et le câblage d'`app.js`. La règle pure : `v2-autre-sport.test.js`.
process.env.TZ = 'Europe/Paris';
const fs = require('fs');
const path = require('path');
const vm = require('vm');
['modele', 'semaine', 'periode', 'palier', 'moteur', 'poids', 'profil', 'routines', 'deraille', 'equilibres', 'generateur', 'reco', 'journal-seances', 'priorite'].forEach((f) => require('../../v2/js/' + f + '.js'));
const A = require('../../v2/js/autre-sport.js');
const Q = require('../../v2/js/questionnaire.js');
const { THModele: Modele, THMoteur: Moteur, THRoutines: Routines, THDeraille: Deraille, THProfil: Profil, THPriorite: Priorite, THJournalSeances: JournalSeances } = globalThis;
const CAT = Modele.indexerExercices(require('./fixtures/catalogue-reel-extrait.json'));
const APP = fs.readFileSync(path.join(__dirname, '../../v2/js/app.js'), 'utf8');
const extraire = (nom) => {
  const m = APP.match(new RegExp('^  (async )?function ' + nom + '\\b(?:.*}$|[\\s\\S]*?^  })', 'm'));
  if (!m) throw new Error('introuvable dans v2/js/app.js : ' + nom);
  return m[0];
};
const JOUR = '2026-12-26';   // un samedi : la veille du dimanche
const PROFIL = (de) => Object.assign({ objectif: 'muscle', anciennete: '3_a_5_ans', intention: 'progresser', sexe: 'homme', supersets: { choix: 'non', refus: [] }, date_naissance: '1990-01-01', cartes_semaine: {} }, de);
const TRAIL = (de) => ({ autre_sport: Object.assign({ sport: 'trail', jours: [3, 7], dabord: 'sport', le: JOUR }, de) });

describe('la question', () => {
  const ouvrir = (p) => Q.reponsesAReposer(p, ['sport_principal']);
  const repondre = (rep, ...choix) => choix.reduce((r, [cle, v]) => Q.appliquerChoix(r, cle, v), rep);
  const ecrit = (rep, p, de) => Q.champsDeLEcran(Q.SPORT, rep, p, Object.assign({ jour: JOUR, maintenant: new Date(JOUR + 'T10:00:00') }, de)).champs;
  test('⚠️ DISCRIMINANT — ouverte depuis la carte de l’accueil, la réponse s’écrit (elle ne vit dans aucune colonne) et garde les autres cartes', () => {
    const p = PROFIL({ cartes_semaine: { autre: { a: 1 } } });
    const rep = repondre(ouvrir(p), ['as_sport', 'trail'], ['as_jour', 3], ['as_jour', 7]);
    expect(Q.ecranRepondu(Q.SPORT, rep)).toBe(true);
    expect(ecrit(rep, p)).toEqual({ cartes_semaine: { autre: { a: 1 }, autre_sport: { sport: 'trail', jours: [3, 7], le: JOUR, dabord: 'sport' } } });
  });
  test('« Oui » se répond sur la carte : écrit, jamais redemandé', () => {
    const p = PROFIL(), champs = ecrit(Q.reponsesDeLaCarte('sport_principal', Q.reponsesAReposer(p)), p);
    expect(champs.cartes_semaine.autre_sport).toEqual({ non: true, le: JOUR });
    expect(Q.questionManque('sport_principal', PROFIL(champs))).toBe(false);
    expect(Q.reponsesDeLaCarte('supersets', Q.reponsesAReposer(p))).toBeNull();
  });
  test('⚠️ un sport déjà dit : la question se pose à qui n’a pas dit ce qui passe d’abord, et à lui seul', () => {
    expect([undefined, 'sport', 'muscu'].map((dabord) => Q.questionManque('sport_principal', PROFIL({ cartes_semaine: TRAIL({ dabord }) })))).toEqual([true, false, false]);
  });
  test('sans sport, rien ne s’écrit ; sans jour, c’est « aucun jour fixe »', () => {
    expect(Q.ecranRepondu(Q.SPORT, ouvrir(PROFIL()))).toBe(false);
    expect(ecrit(ouvrir(PROFIL()), PROFIL())).toEqual({});
    expect(ecrit(repondre(ouvrir(PROFIL()), ['as_sport', 'trail']), PROFIL()).cartes_semaine.autre_sport).toMatchObject({ sport: 'trail', jours: 'change' });
  });
  test('l’écran : la muscu n’est pas dans la liste ; le bouton annonce l’avant / après seulement quand il y en a un ; un lien pour qui s’est trompé', () => {
    const vue = (de, ...choix) => { const p = PROFIL(de), rep = repondre(ouvrir(p), ...choix); return Q.vueDe(Q.SPORT, { rep, faits: null, visibles: [Q.SPORT], reposer: true, profil: p, textes: {}, erreurs: {} }); };
    const v = vue({}, ['as_sport', 'trail']);
    expect(v.blocs.find((b) => b.cle === 'as_sport').options.map((o) => o.libelle).join()).not.toMatch(/muscu/i);
    expect([v.titre, v.bouton, v.passer]).toEqual(['Mon sport principal', { libelle: 'Voir ce qui change', actif: true }, 'La muscu est mon sport principal']);
    expect([vue({}, ['as_sport', 'escalade']).bouton.libelle, vue({ anciennete: 'moins_1_an' }, ['as_sport', 'trail']).bouton.libelle]).toEqual(['Enregistrer', 'Enregistrer']);
    expect(vue({}).bouton.actif).toBe(false);
  });
  test('⚠️ son plus gros jour : dès deux jours fixes, un seul, retouché il s’enlève, et il tombe avec son jour ou son sport', () => {
    const p = PROFIL(), vue = (rep) => Q.vueDe(Q.SPORT, { rep, faits: null, visibles: [Q.SPORT], reposer: true, profil: p, textes: {}, erreurs: {} }).blocs, rangee = (rep) => vue(rep).find((b) => b.cle === 'as_gros');
    const un = repondre(ouvrir(p), ['as_sport', 'equipe'], ['as_jour', 2]), trois = repondre(un, ['as_jour', 7], ['as_jour', 4]), dim = repondre(trois, ['as_gros', 7]);
    expect(rangee(un)).toBeUndefined();
    expect(rangee(trois)).toMatchObject({ valeur: null, jours: true, options: [{ cle: 2, libelle: 'Mar' }, { cle: 4, libelle: 'Jeu' }, { cle: 7, libelle: 'Dim' }] });
    expect(vue(trois).find((b) => b.titre === 'Mon plus gros jour').texte).toBe('Match ou sortie longue\u00a0: le coach garde tes jambes fraîches autour, quand il peut. Facultatif.');
    const gros = (rep) => ecrit(rep, p).cartes_semaine.autre_sport.gros_jour;
    expect([trois, dim, repondre(dim, ['as_gros', 4]), repondre(dim, ['as_gros', 7]), repondre(dim, ['as_jour', 7]), repondre(dim, ['as_jour', 7], ['as_jour', 7]), repondre(dim, ['as_jour', 2])].map(gros)).toEqual([undefined, 7, 4, undefined, undefined, undefined, 7]);
    const yoga = repondre(dim, ['as_sport', 'autre']); yoga.as_nom = 'yoga';
    expect([rangee(yoga), gros(yoga)]).toEqual([undefined, undefined]);
    expect(rangee(ouvrir(PROFIL({ cartes_semaine: TRAIL({ gros_jour: 7 }) }))).valeur).toBe(7);   // relu quand on revient le changer
  });
  test('changer ses jours garde le journal des séances déjà changées', () => {
    const p = PROFIL({ cartes_semaine: TRAIL({ ops: [{ r: 'a', o: 1 }], depuis: '2026-12-01' }) });
    const rep = repondre(ouvrir(p), ['as_jour', 7]);
    expect(ecrit(rep, p).cartes_semaine.autre_sport).toMatchObject({ jours: [3], ops: [{ r: 'a', o: 1 }], depuis: '2026-12-01' });
  });
  test('l’inscription : l’écran du sport vient après « Non », et seulement après « Non »', () => {
    const ecrans = (sportPrincipal) => [].concat(...Q.blocsDInscription({ objectif: 'muscle', programme: 'construis', sportPrincipal }).map((b) => b.ecrans));
    expect(ecrans('non').indexOf(Q.SPORT)).toBe(ecrans('non').indexOf(Q.TEMPS) + 1);
    [null, 'oui'].forEach((r) => expect(ecrans(r)).not.toContain(Q.SPORT));
    expect(extraire('contexteDuQuestionnaire')).toContain('sportPrincipal: questionnaire.rep.sport_principal');
  });
  test('⚠️ elle ne surgit pas derrière une question remise à plus tard, et ne se mêle jamais aux autres', () => {
    const faits = (jour) => ({ seances: 10, jour });
    const deux = PROFIL({ sexe: 'non_precise', supersets: null });
    expect(Q.questionsAReposer(deux, faits(JOUR))).toEqual(['sexe', 'supersets']);
    const remis = Object.assign({}, deux, { cartes_semaine: Q.questionsRemises({}, ['sexe', 'supersets'], JOUR) });
    expect(Q.questionsAReposer(remis, faits(JOUR))).toEqual([]);
    expect(Q.questionsAReposer(PROFIL(), faits(JOUR))).toEqual(['sport_principal']);
  });
});

describe('la séance du jour (la vraie fonction d’app.js)', () => {
  const ligne = (slug) => ({ exercise_slug: slug, groupe_superset: null, repos_cible_s: 120, note: null, zone: null, series: [1, 2, 3].map(() => Routines.enSaisie({ type_serie: 'travail', reps_visees: 8 })) });
  const R = (id, rang, slugs) => ({ id, nom: id, rang, dossier: 'Prog', jours: null, archivee_a: null, exercices: Routines.renumeroter(slugs.map(ligne)) });
  const ROUTINES = [R('Haut A', 1, ['developpe_couche_barre', 'curl_barre']), R('Bas A', 2, ['squat_barre', 'presse_a_cuisses']), R('Haut B', 3, ['developpe_couche_barre', 'curl_barre'])];
  const FAITE = [{ id: 's', routine_id: 'Haut A', debut: '2026-12-23T18:00:00+01:00', statut: 'terminee' }];
  const bac = (cartes, de) => {
    const ctx = Object.assign({ AutreSport: A, JournalSeances, Moteur, Modele, Routines, Deraille, profil: PROFIL({ cartes_semaine: cartes }), routines: ROUTINES, local: { seances: FAITE, semaineChoix: [] },
      faits: { seancesDEntrainement: (c) => c.seances, seancesTenues: (c) => c.seances }, corpus: () => ({ seances: FAITE }), catalogueIndexe: () => CAT, routineDeLaQuestion: () => null, reponsesDesCartes: () => ctx.profil.cartes_semaine,
      dossierSuivi: () => ({ dossier: 'Prog', routines: ROUTINES, choisi: true, question: null }) }, de);
    vm.createContext(ctx);
    ['reponseDuSport', 'sportDeLaPersonne', 'marquesDuDebutDeSemaine', 'laSeanceDuJour'].forEach((n) => vm.runInContext(extraire(n), ctx));
    return ctx;
  };
  const quoi = (ctx, jour) => { const x = ctx.laSeanceDuJour(new Date(jour + 'T12:00:00')); return [x.routine.id, x.attend ? x.attend.id : null, x.cause || null]; };
  test('⚠️ DISCRIMINANT — la veille du trail, Bas A attend ; un autre jour, ou sans sport, elle est là', () => {
    expect(quoi(bac(TRAIL()), JOUR)).toEqual(['Haut B', 'Bas A', 'demain']);
    expect(quoi(bac(TRAIL()), '2026-12-25')).toEqual(['Bas A', null, null]);
    expect(quoi(bac({}), JOUR)).toEqual(['Bas A', null, null]);
    expect(quoi(bac({ autre_sport: { non: true, le: JOUR } }), JOUR)).toEqual(['Bas A', null, null]);
  });
  test('la question « quel dossier ? » ouverte, ou « Juste un carnet » : rien ne se décale', () => {
    expect(quoi(bac(TRAIL(), { dossierSuivi: () => ({ dossier: 'Prog', routines: ROUTINES, choisi: true, question: { dossier: 'X' } }) }), JOUR)).toEqual(['Bas A', null, null]);
    const carnet = bac(TRAIL()); carnet.profil.intention = 'entretien';
    expect(quoi(carnet, JOUR)).toEqual(['Bas A', null, null]);
  });
});

describe('après la réponse, ou sur un programme neuf', () => {
  const bac = (cartes, de) => {
    const vus = [];
    const ctx = Object.assign({ AutreSport: A, JournalSeances, Moteur, Routines, profil: PROFIL({ cartes_semaine: cartes }), seance: null, voileOuvert: null, etatRoutines: { code: 'ok' }, routines: [{ id: 'a', archivee_a: null }],
      routinesDuProgramme: () => ({ routines: [{ id: 'a' }] }), dossierDeLaPriorite: () => 'Prog', reponsesDesCartes: () => ctx.profil.cartes_semaine,
      reglerLesSeancesDuSport: (s, siUtile) => vus.push(siUtile ? 'avant / après' : 'demandé'), ouvrirLeRetourDuSport: () => vus.push('rendre') }, de);
    vm.createContext(ctx);
    ['reponseDuSport', 'sportAChange', 'proposerLeSport'].forEach((n) => vm.runInContext(extraire(n), ctx));
    ctx.proposerLeSport();
    return vus;
  };
  test('⚠️ « Mon trail » ouvre l’avant / après ; déjà fait ou gardé, rien ; « La muscu » après coup propose de rendre', () => {
    expect(bac(TRAIL())).toEqual(['avant / après']);
    expect(bac(TRAIL({ ops: [{ r: 'a', o: 1 }] }))).toEqual([]);
    expect(bac(TRAIL({ garde: 'Prog' }))).toEqual([]);
    expect(bac(TRAIL({ garde: 'Ancien' }))).toEqual(['avant / après']);
    expect(bac(TRAIL({ dabord: undefined }))).toEqual([]);
    expect(bac(TRAIL({ non: true }))).toEqual([]);
    expect(bac(TRAIL({ non: true, ops: [{ r: 'a', o: 1 }] }))).toEqual(['rendre']);
  });
  test('séance en cours, autre feuille ouverte, routines pas lues : aucune feuille', () => {
    const t = TRAIL();
    [{ seance: {} }, { voileOuvert: {} }, { etatRoutines: { code: 'charge' } }].forEach((de) => expect(bac(t, de)).toEqual([]));
  });
});

test('⚠️ DISCRIMINANT — une figure en priorité, seule, compte : les deux séances se proposent, sans être conseillées', () => {
  const conseillee = (de) => {
    let vue = null;
    const quatre = ['a', 'b', 'c', 'd'].map((id) => ({ id, exercices: [] })), rien = () => {};
    const ctx = { AutreSport: A, Modele, Profil, profil: PROFIL(de), seance: null, routinesDuProgramme: () => ({ routines: quatre }), seancesProtegees: () => false, dossierDeLaPriorite: () => 'Prog',
      aideDuSport: () => ({}), entreeDeLAide: () => ({}), construireLAide: () => ({ routines: [{}, {}], minutes: [45, 45], jambes: 8, series: 20 }), seancesDAvantLeSport: () => ({ programme: quatre }),
      changementsDuSport: () => ({ manque: null, seances: [], apres: 12 }), catalogueIndexe: () => CAT, minutesDites: () => '45', dureeEnMinutesDe: () => 45, titreDuSport: () => '', $: rien, fermerVoile: rien, montrerLaFeuille: rien,
      Rendu: { rendreChoixDesSeances: (_, v) => { vue = v; } } };
    vm.createContext(ctx);
    vm.runInContext(extraire('reglerLesSeancesDuSport'), ctx);
    ctx.reglerLesSeancesDuSport(A.reponse(TRAIL()));
    return [vue.options[0].cle, vue.options[0].conseille, vue.valeur];
  };
  expect(conseillee({})).toEqual(['deux', true, 'deux']);
  expect(conseillee({ figure_visee: 'muscle_up' })).toEqual(['deux', false, 'alleger']);
  expect(conseillee({ priorites: ['dos'] })).toEqual(['deux', false, 'alleger']);
});

test('rendre un journal : les autres journaux gardent leurs changements, celui-ci se vide', () => {
  const cartes = Object.assign({ ta_priorite: { r: 'oui', cle: 'tractions', n: 1, le: JOUR, ops: [{ r: 'z', o: 1, plus: [], avant: [], moins: [], monte: [] }] } }, TRAIL({ ops: [{ r: 'a', o: 2, plus: [], avant: [], moins: [], reps: [{ s: 'squat_barre', a: 5, avant: [8, 8] }] }] }));
  const a = { id: 'a', nom: 'a', exercices: Routines.renumeroter([{ exercise_slug: 'squat_barre', series: [5, 5].map((r) => Routines.enSaisie({ type_serie: 'travail', reps_visees: r })) }]) };
  const d = JournalSeances.arreter([a], cartes, A.JOURNAL);
  expect(d.routines[0].exercices[0].series.map((s) => Number(s.reps))).toEqual([8, 8]);
  expect(d.cartes.autre_sport.ops).toEqual([]);
  expect(d.cartes.ta_priorite.ops).toHaveLength(1);
  expect(cartes.autre_sport.ops).toHaveLength(1);   // l'appelant n'est pas modifié
});
