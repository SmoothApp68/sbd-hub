/** @jest-environment node */
//
// 27/12/2026 — v2-atelier/specs/deltas/2026-12-27-lot-du-programme.md. Au but Forme, le programme met 10 min de vélo en fin de séance, facultatives : là où elles tiennent dans la
// durée choisie, jamais au prix d'un exercice de musculation, et seulement à qui n'a pas déjà son cardio à côté.
const { bac } = require('./aide-bac-app.js');
const H = require('./helpers-equilibres.js');
require('../../v2/js/construction-par-cibles.js');
const C = require('../../v2/js/construction.js');
const F = require('../../v2/js/faits.js').creer ? require('../../v2/js/faits.js') : global.THFaits;
const G = global.THGenerateur, Mo = global.THMoteur, M = global.THModele, R = global.THRoutines, S = require('../../v2/js/seance.js');
const cat = M.indexerExercices(require('./fixtures/catalogue-reel-extrait.json'));

const FORME = { objectif: 'forme', famille: true, jours: 2, anciennete: 'moins_1_an', materiel: 'salle_complete', plus65: null, faits: {}, priorites: [], ecartes: [], cardio: true };
const structureDe = (rt) => Mo.structureDeRoutine(rt.exercices.map((l) => ({ exercise_slug: l.exercise_slug, groupe_superset: l.groupe_superset === undefined ? null : l.groupe_superset,
  repos_cible_s: null, series: Array.from({ length: l.series }, () => ({ type_serie: 'travail', reps_visees: l.reps || null, duree_s: l.duree_s || null })) })), cat);
const batir = (o, cible) => {
  const e = Object.assign({}, FORME, o, { cible: cible || null });
  return C.construireLeProgramme(cat, e, { cible: cible || null, priorites: e.priorites, catalogue: cat, structureDe, refusPaires: [], Generateur: G, Moteur: Mo });
};
const estCardio = (l) => M.estExerciceSortie(cat[l.exercise_slug]);
const cardios = (p) => p.map((rt) => rt.exercices.filter(estCardio));
const minutes = (rt) => Math.round(Mo.dureeEstimee(structureDe(rt), null) / 60);
const estEpaule = (l) => (cat[l.exercise_slug].muscles_primaires || []).includes('deltoide_lateral');

describe('la ligne : du vélo, 10 min, facultatif', () => {
  test('sans durée choisie, une ligne à la fin de chaque séance ; les autres exercices ne bougent pas', () => {
    [2, 3].forEach((jours) => {
      const avec = batir({ jours }), sans = batir({ jours, cardio: false });
      avec.forEach((rt, i) => {
        expect(rt.exercices[rt.exercices.length - 1]).toMatchObject({ exercise_slug: 'velo_machine', series: 1, duree_s: 600, facultatif: true, appareil: 'vélo' });
        expect(rt.exercices.slice(0, -1)).toEqual(sans[i].exercices);
      });
    });
  });
  test('« Je n\'en veux pas » du vélo : le rameur ; des deux : rien', () => {
    expect(cardios(batir({ ecartes: ['velo_machine'] })).map((x) => x.map((l) => l.exercise_slug))).toEqual([['rameur'], ['rameur']]);
    expect(cardios(batir({ ecartes: ['velo_machine', 'rameur'] }))).toEqual([[], []]);
  });
  test('⚠️ rien sans la demande de l\'app, ni aux autres buts, ni à la maison', () => {
    expect(cardios(batir({ cardio: undefined }))).toEqual([[], []]);
    expect(cardios(batir({ materiel: 'maison_equipee' }))).toEqual([[], []]);
    ['muscle', 'force', 'force_muscle', 'seche'].forEach((objectif) => expect(G.cardioDuProgramme(cat, Object.assign({}, FORME, { objectif }))).toBeNull());
  });
  test('la ligne dit l\'allure et qu\'on peut l\'enlever', () => {
    const l = G.cardioDuProgramme(cat, FORME);
    const dit = [].concat(G.mentionsDeLigne(l, cat)).map((m) => (m && m.texte) || m).join(' ');
    expect(dit).toContain('À une allure où tu peux parler. Facultatif');
  });
});

describe('elle ne prend la place de rien', () => {
  test('⚠️ une séance avec le vélo tient dans la durée choisie, à la minute affichée', () => {
    let poses = 0;
    [30, 45, 60, 75, 90].forEach((cible) => [2, 3, 4].forEach((jours) => ['moins_1_an', '1_a_3_ans'].forEach((anciennete) => [null, true].forEach((plus65) => {
      batir({ jours, anciennete, plus65 }, cible).forEach((rt) => { if (rt.exercices.some(estCardio)) { poses++; expect(minutes(rt)).toBeLessThanOrEqual(cible); } });
    }))));
    expect(poses).toBeGreaterThan(20);
  });
  test('⚠️ aucun exercice ne cède jamais, les épaules facultatives comprises : le vélo prend la place qui reste, ou rien', () => {
    [30, 45, 50, 55, 60, 75].forEach((cible) => [2, 3, 4].forEach((jours) => ['moins_1_an', '1_a_3_ans'].forEach((anciennete) => [null, true].forEach((plus65) => {
      const avec = batir({ jours, anciennete, plus65 }, cible), sans = batir({ jours, anciennete, plus65, cardio: false }, cible);
      avec.forEach((rt, i) => expect(rt.exercices.filter((l) => !estCardio(l))).toEqual(sans[i].exercices));
    }))));
  });
  test('⚠️ ses séances gardées portent déjà du cardio : aucun vélo de plus, nulle part', () => {
    const muscu = { exercise_slug: 'developpe_couche_barre' }, ligne = G.cardioDuProgramme(cat, FORME);
    const siennes = [{ exercices: [muscu, { exercise_slug: 'rameur', duree_s: 1800 }] }, { exercices: [muscu] }];
    expect(C.avecLeCardio(siennes, ligne, null, { structureDe: () => [] }, cat)).toBe(siennes);
    expect(C.avecLeCardio([{ exercices: [muscu] }], ligne, null, { structureDe: () => [] }, cat)[0].exercices[1].exercise_slug).toBe('velo_machine');
  });
  test('places : partout sans durée, à la minute arrondie avec', () => {
    const d = [3599, 3629, 3631, 4000];
    expect(C.placesDuCardio([{}, {}, {}, {}], null, () => 9999)).toEqual([0, 1, 2, 3]);
    expect(C.placesDuCardio(d.map((x) => ({ x })), 60, (o) => o.x)).toEqual([0, 1]);
    expect(C.placesDuCardio([null, {}], null, () => 0)).toEqual([1]);
  });
  test('⚠️ les épaules en priorité ne cèdent pas leur place au vélo', () => {
    const p = batir({ priorites: ['epaules'], jours: 3 }, 60), sans = batir({ priorites: ['epaules'], jours: 3, cardio: false }, 60);
    expect(p.map((rt) => rt.exercices.filter(estEpaule).length)).toEqual(sans.map((rt) => rt.exercices.filter(estEpaule).length));
  });
});

describe('ce qu\'une coupe demandée le jour même garde', () => {
  test('⚠️ l\'exercice d\'équilibre des 65 ans et plus reste, le vélo part', () => {
    expect(G.exercicesDEquilibre(['leg_press_machine', 'equilibre_une_jambe', 'velo_machine'])).toEqual(['equilibre_une_jambe']);
    const b = (o) => bac(Object.assign({ Generateur: { exemptsDesPriorites: () => ['a'], exercicesDEquilibre: G.exercicesDEquilibre }, Date, profil: {} }, o), ['gardesQuandLeTempsManque']);
    const lignes = [{ exercise_slug: 'a' }, { exercise_slug: 'equilibre_une_jambe' }, { exercise_slug: 'velo_machine' }];
    expect(b({ Profil: { prioritesDe: () => ['x'], plus65DuProfil: () => true } }).gardesQuandLeTempsManque(lignes, cat)).toEqual(['a', 'equilibre_une_jambe']);
    expect(b({ Profil: { prioritesDe: () => ['x'], plus65DuProfil: () => null } }).gardesQuandLeTempsManque(lignes, cat)).toEqual(['a']);
  });
});

describe('le cardio qu\'on fait déjà à côté', () => {
  const jour = (n) => new Date(2026, 11, 27 - n, 18).toISOString();
  const lire = (seances) => {
    const f = F.creer ? F.creer({}) : F, parId = {};
    seances.forEach((s, i) => { s.id = 's' + i; s.statut = 'terminee'; parId[s.id] = s.series; });
    return f.cardioACote({ seances, seriesDe: (id) => parId[id], catalogue: () => cat }, new Date(2026, 11, 27, 9));
  };
  const velo = (min) => ({ exercise_slug: 'velo_machine', type_serie: 'travail', duree_s: min * 60, validee_a: '2026-12-01T10:00:00Z', rang: 1 });
  const squat = { exercise_slug: 'developpe_couche_barre', type_serie: 'travail', reps: 8, charge_kg: 60, validee_a: '2026-12-01T10:00:00Z', rang: 0 };
  test('la moyenne par semaine des 28 derniers jours, sans les séances de musculation ni aujourd\'hui', () => {
    expect(lire([{ debut: jour(1), series: [velo(120)] }, { debut: jour(20), series: [velo(120)] }])).toBe(60);
    expect(lire([{ debut: jour(3), series: [squat, velo(120)] }])).toBe(0);
    expect(lire([{ debut: jour(40), series: [velo(240)] }, { debut: jour(0), series: [velo(240)] }])).toBe(0);
  });
  test('⚠️ proposé au but Forme sous 60 min par semaine ; ni avec un sport principal, ni au carnet', () => {
    const b = (o) => bac(Object.assign({ Modele: M, Moteur: Mo, Profil: { objectifPourConstruire: () => 'forme' }, profil: {}, sportDeLaPersonne: () => null, corpus: () => null, Date, faits: { cardioACote: () => 0 }, cardioLaisse: () => false }, o), ['cardioAProposer']).cardioAProposer();
    expect(b({})).toBe(true);
    expect(b({ faits: { cardioACote: () => 59 } })).toBe(true);
    expect(b({ faits: { cardioACote: () => 60 } })).toBe(false);
    expect(b({ cardioLaisse: () => true })).toBe(false);
    expect(b({ sportDeLaPersonne: () => 'course' })).toBe(false);
    expect(b({ profil: { intention: 'entretien' } })).toBe(false);
    expect(b({ Profil: { objectifPourConstruire: () => 'muscle' } })).toBe(false);
  });
});

describe('laissé de côté', () => {
  const E = require('../../v2/js/equilibres.js') && global.THEquilibres, P = global.THProfil;
  const laisse = (rep, jour, construit) => bac({ Equilibres: E, Profil: P, profil: { rythme_progression: 'normal', objectif: 'forme', materiel: 'salle', programme_construit_le: construit }, Date, Object,
    reponsesDesCartes: () => (rep ? { cardio_facultatif: rep } : {}), Moteur: { jourCivil: (d) => (construit && d.getTime() === new Date(construit).getTime() ? construit : jour) }, CARDIO_FACULTATIF: 'cardio_facultatif' },
    ['contexteDesReponses', 'cardioLaisse']).cardioLaisse();
  test('⚠️ « Pas maintenant » fait taire le vélo le temps du silence des cartes, puis il revient', () => {
    const non = E.reponse({}, 'cardio_facultatif', 'non', '2026-12-27');
    expect(laisse(null, '2026-12-27')).toBe(false);
    expect(laisse(non, '2026-12-27')).toBe(true);
    expect(laisse(non, '2027-02-14')).toBe(true);
    expect(laisse(non, '2027-02-21')).toBe(false);
    expect(laisse(E.reponse({ cardio_facultatif: non }, 'cardio_facultatif', 'non', '2027-02-21'), '2027-05-01')).toBe(true);   // deux refus de suite : le double
  });
  // « Ce que le coach a retenu » : quatre refus de suite arrêtent une carte, le vélo comme les autres, et la page du Profil le dit.
  test('⚠️ quatre « Pas maintenant » de suite : plus proposé, jusqu’à un programme refait', () => {
    const pour = E.contexteDesRefus('forme', 'salle');
    const refus = (n) => { let r = null; for (let i = 0; i < n; i++) r = E.reponse(r ? { cardio_facultatif: r } : {}, 'cardio_facultatif', 'non', '2026-12-27', { profilDesRefus: pour }); return r; };
    expect(laisse(refus(3), '2028-01-01')).toBe(false);
    expect(laisse(refus(4), '2028-01-01')).toBe(true);
    expect(laisse(refus(4), '2028-01-01', '2027-06-01')).toBe(false);
  });
});

describe('dans la séance', () => {
  const exo = (slug, s) => ({ exercise_slug: slug, series: s });
  const faireLire = (exercices, o) => bac(Object.assign({ Modele: M, Moteur: Mo, Generateur: G, Semaine: global.THSemaine, Seance: S, Profil: { objectifDe: () => 'forme' }, profil: {},
    seance: { exercices }, enEdition: () => false, catalogueIndexe: () => cat }, o), ['motsDuCardio']);
  const muscu = exo('developpe_couche_barre', [{ type_serie: 'travail' }]);
  test('« Si tu veux : 10 min, à une allure où tu peux parler. » sur le vélo de fin, et lui seul', () => {
    const velo = exo('velo_machine', [{ type_serie: 'travail', duree_cible_s: 600 }]);
    expect(faireLire([muscu, velo]).motsDuCardio(1).replace(/\u00a0/g, ' ')).toBe('Si tu veux : 10 min, à une allure où tu peux parler.');
    expect(faireLire([velo, muscu]).motsDuCardio(0)).toBeNull();                                                          // un échauffement
    expect(faireLire([muscu, velo], { Profil: { objectifDe: () => 'muscle' } }).motsDuCardio(1)).toBeNull();
    expect(faireLire([muscu, exo('velo_machine', [{ duree_cible_s: 600, distance_cible_m: 5000 }])]).motsDuCardio(1)).toBeNull();
    expect(faireLire([muscu, exo('velo_machine', [{ duree_cible_s: 600 }, { duree_cible_s: 600 }])]).motsDuCardio(1)).toBeNull();   // des intervalles à elle
    expect(faireLire([muscu, exo('rameur', [{ duree_cible_s: 1800 }])]).motsDuCardio(1)).toBeNull();                       // le sien : « Si tu veux » serait faux
    expect(faireLire([muscu, exo('rameur', [{ duree_cible_s: 600 }])]).motsDuCardio(1)).toContain('Si tu veux');
  });
  test('⚠️ en Forme, une série de cardio au temps n\'est jamais « incomplète » faute de distance ; ailleurs elle le reste', () => {
    const faite = { exercices: [exo('velo_machine', [{ type_serie: 'travail', duree_s: 600, distance_m: null, validee_a: '2026-12-27T10:00:00Z' }])] }, liste = [cat.velo_machine];
    expect(S.donneeFacultativeVide(faite, liste, true)).toBeFalsy();
    expect(S.donneeFacultativeVide(faite, liste, false)).toBeTruthy();
  });
});

describe('« Enlever » dans l\'aperçu', () => {
  test('⚠️ de cette séance seulement ; quand il n\'en reste plus, « Refaire » n\'en remet pas', () => {
    const portee = { construit: { routines: batir({}) }, Object }, b = bac(portee, ['enleverLeCardio']);
    const [un, deux] = portee.construit.routines.map((rt) => rt.exercices.length);
    b.enleverLeCardio(0, un - 1);
    expect(portee.construit.routines.map((rt) => rt.exercices.length)).toEqual([un - 1, deux]);
    expect(portee.construit.sansCardio).toBe(false);
    b.enleverLeCardio(1, deux - 1);
    expect(cardios(portee.construit.routines)).toEqual([[], []]);
    expect(portee.construit.sansCardio).toBe(true);
  });
});

describe('ajouter le vélo à une routine qui existe', () => {
  const routine = (nom, slugs) => ({ id: nom, nom, exercices: slugs.map((k, i) => ({ id: nom + i, exercise_slug: k, ordre: i + 1, series: [{ type_serie: 'travail', reps_visees: 10 }, { type_serie: 'travail', reps_visees: 10 }] })) });
  test('une seule série, en durée, à la fin', () => {
    const v = R.ajoutDExercice(routine('A', ['developpe_couche_barre']), 'velo_machine', 1, { duree_s: 600 });
    const dernier = v[v.length - 1];
    expect(v).toHaveLength(2);
    expect(dernier.exercise_slug).toBe('velo_machine');
    expect(dernier.series).toHaveLength(1);
    expect(dernier.series[0].duree_s || dernier.series[0].duree_cible_s).toBe(600);
  });
  const place = (rts, o) => bac(Object.assign({ seance: null, etatRoutines: { code: 'ok' }, cardioAProposer: () => true, routinesDuProgramme: () => ({ routines: rts }), catalogueIndexe: () => cat, Modele: M,
    Moteur: Mo, Generateur: G, Routines: R, Construction: C, entreeDuProgramme: () => FORME, parSerieDeLaPersonne: () => null, profil: { duree_seance_min: 60 }, Object,
    structureDeLaRoutine: (r) => Mo.structureDeRoutine(r.exercices, cat) }, o), ['placeDuCardio']).placeDuCardio();
  const court = routine('Courte', ['developpe_couche_barre']), long = routine('Longue', ['developpe_couche_barre', 'developpe_couche_haltere', 'developpe_militaire_barre']);
  test('⚠️ la séance la plus courte ; rien si le programme a déjà du cardio, sans la règle, ou pendant une séance', () => {
    expect(place([long, court])).toMatchObject({ choisie: { rt: court }, quoi: '10 min de vélo' });
    expect(place([long, routine('V', ['developpe_couche_barre', 'rameur'])])).toBeNull();
    expect(place([long, court], { cardioAProposer: () => false })).toBeNull();
    expect(place([long, court], { seance: { id: 's' } })).toBeNull();
    expect(place([])).toBeNull();
  });
  test('⚠️ rien quand aucune séance n\'a la place', () => {
    expect(place([long, court], { profil: { duree_seance_min: 5, intention: 'x' }, Moteur: Object.assign({}, Mo, { dureeARemplir: () => 5 }) })).toBeNull();
  });
});
