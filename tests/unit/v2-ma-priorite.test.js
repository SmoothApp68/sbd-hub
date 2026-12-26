/** @jest-environment jsdom */
// « Ma priorité » (26/12/2026, specs/deltas/2026-12-26-ma-priorite.md) : ce que l'écran propose, ce que la recherche trouve, et une barre dans les séances de la personne.
const fs = require('fs');
const path = require('path');
['modele', 'semaine', 'palier', 'moteur', 'profil', 'periode', 'routines', 'equilibres', 'journal-seances', 'generateur', 'construction-par-cibles', 'autre-sport', 'priorite', 'point', 'ma-priorite', 'rendu']
  .forEach((f) => require('../../v2/js/' + f + '.js'));
const Mo = window.THModele, M = window.THMaPriorite, P = window.THPriorite, C = window.THCibles, R = window.THRoutines, J = window.THJournalSeances, Point = window.THPoint, Rendu = window.THRendu;
const FICHES = JSON.parse(fs.readFileSync(path.join(__dirname, 'fixtures/catalogue-reel-extrait.json'), 'utf8'));
const cat = Mo.indexerExercices(FICHES), COUCHE = 'developpe_couche_barre';
const f = (o) => Object.assign({ objectif: 'force', phase: 'maintien', anciennete: '3_a_5_ans', but: 'Force', sansBarre: false, tractionsFinies: false, catalogue: cat, exercices: FICHES, alias: [], seances: {}, faits: {}, frequences: {} }, o || {});
const etat = (liste, o) => Object.assign(M.etatDepart(liste === undefined ? null : liste), o || {});
const vue = (e, faits) => M.vueDe(e, faits || f());
const net = (t) => t.replace(/\u00a0/g, ' ');
const exercice = (v) => v.familles.filter((x) => x.cle === 'exercice')[0];

const l = (slug, n, reps) => ({ exercise_slug: slug, repos_cible_s: 150, series: Array.from({ length: n }, () => R.enSaisie({ type_serie: 'travail', reps_visees: reps })) });

describe('la liste', () => {
  test('repliée, elle tient en familles, dans l’ordre du but ; la famille d’un choix s’ouvre d’elle-même', () => {
    const ordre = (objectif) => vue(etat(null), f({ objectif })).familles.map((x) => x.cle);
    expect([ordre('force'), ordre('les_deux'), ordre('muscle'), ordre(null)]).toEqual([['exercice', 'muscle'], ['exercice', 'muscle'], ['muscle', 'exercice'], ['muscle', 'exercice']]);
    expect(vue(etat(null)).familles.every((x) => !x.ouverte && !x.lignes.length)).toBe(true);
    expect(vue(etat(['dos'])).familles.map((x) => x.ouverte)).toEqual([false, true]);
    expect(M.deplier(etat(['dos']), 'muscle').ouvertes.muscle).toBe(false);
  });
  test('ce que la personne fait le plus souvent passe devant, avec son fait', () => {
    const v = vue(etat(null, { ouvertes: { exercice: true } }), f({ frequences: { [COUCHE]: 3, squat_barre: 1 }, faits: { [COUCHE]: M.fait('100 kg × 4', 3), tractions: M.fait(null, 0) } }));
    expect(exercice(v).lignes.map((l) => l.libelle)).toEqual(['Couché', 'Squat', 'Soulevé', 'Militaire', 'Tractions']);
    expect([exercice(v).lignes[0].sous, exercice(v).lignes[4].sous]).toEqual(['100 kg × 4, 3 séances par semaine', 'Pas dans mes séances']);
  });
  test('⚠️ DISCRIMINANT — hors Force et Force et muscle, ou sans barre à la salle, une barre mène à son muscle, et c’est dit avant de choisir', () => {
    const ouvert = etat(null, { ouvertes: { exercice: true } });
    const m = exercice(vue(ouvert, f({ objectif: 'muscle', but: 'Muscle' })));
    expect(m.lignes.map((l) => [l.libelle, l.vers])).toEqual([['Tractions', null], ['Squat', 'Quadriceps'], ['Couché', 'Pectoraux'], ['Soulevé', 'Fessiers et ischios'], ['Militaire', 'Épaules']]);
    expect([net(m.note), m.rangDeLaNote]).toEqual(['Avec ton but Muscle, je mets en priorité le muscle, pas la barre.', 1]);
    expect(M.toucher(ouvert, m.lignes[2].cle).liste).toEqual(['poitrine']);
    const s = exercice(vue(ouvert, f({ sansBarre: true })));
    expect(s.lignes[1].vers).toBe('Quadriceps');
    expect(net(s.note)).toMatch(/pas de barre dans ton matériel/);
    expect(exercice(vue(ouvert)).note).toBeNull();
    expect(exercice(vue(ouvert, f({ phase: 'seche' }))).note).toMatch(/En sèche/);
    expect(exercice(vue(ouvert, f({ anciennete: 'moins_1_an' }))).note).toMatch(/^Au début/);
  });
  test('tractions au bout du chemin : elles mènent au dos', () => {
    expect(exercice(vue(etat(null, { ouvertes: { exercice: true } }), f({ tractionsFinies: true }))).lignes.filter((l) => l.libelle === 'Tractions')[0]).toMatchObject({ cle: 'dos', vers: 'Dos' });
  });
});

describe('choisir', () => {
  const suite = (depart, ...cles) => cles.reduce((e, c) => M.toucher(e, c), etat(depart));
  test('deux au plus : le troisième est refusé et l’écran le dit ; un autre exercice prend la place du premier', () => {
    const plein = suite(null, 'dos', 'bras', 'mollets');
    expect([plein.liste, net(vue(plein).refus)]).toEqual([['dos', 'bras'], 'Deux au plus : retires-en un en haut.']);
    expect(suite(null, 'squat_barre', 'dos', COUCHE).liste).toEqual(['dos', COUCHE]);
    expect(suite(['dos', 'bras'], 'squat_barre').refus).toBe(true);
    expect(vue(M.taper(plein, 'x')).refus).toBeNull();
  });
  test('trois anciennes priorités restent ; deux exercices : à la personne de dire lequel', () => {
    const v = etat(['squat_barre', COUCHE, 'dos']);
    expect([v.liste.length, M.trop(v.liste), net(vue(v).refus), net(vue(v, f({ figures: ['muscle_up'] })).refus)]).toEqual([3, true, 'Un seul exercice à la fois : retires-en un en haut.', 'Un seul exercice ou une seule figure à la fois : retires-en un en haut.']);
    // À 65 ans et plus, aucune figure : aucun texte n'en parle.
    expect([vue(v).aide, vue(v, f({ figures: ['muscle_up'] })).aide]).toEqual(['Choisis-en un ou deux, dont un seul exercice.', 'Choisis-en un ou deux, dont un seul exercice ou une seule figure.']);
    expect(M.trop(M.toucher(v, 'squat_barre').liste)).toBe(false);
  });
  test('« Rien en particulier » est une réponse ; pas répondu n’en est pas une', () => {
    expect([vue(etat(null)).rien.choisi, vue(M.rien(etat(['dos']))).rien.choisi]).toEqual([false, true]);
  });
  test('le nom d’un choix, partout le même', () => expect(net(M.titre([COUCHE, 'dos']))).toBe('Ma priorité : couché, dos'));
});

describe('la recherche', () => {
  const chercher = (texte, faits) => vue(etat(null, { texte }), faits).resultats;
  test('un muscle par ses autres noms, une faute tolérée', () => {
    expect(chercher('fesses').directs.map((l) => l.cle)).toEqual(['fessiers_ischios']);
    expect(chercher('pecs').directs.map((l) => l.cle)).toEqual(['poitrine']);
    expect(chercher('fesiers').directs.map((l) => l.cle)).toEqual(['fessiers_ischios']);
    expect(chercher('')).toBeNull();
  });
  test('un autre exercice met son muscle en priorité, et le dit ; aucune ligne ne ment sur ce qu’elle choisit', () => {
    const r = chercher('presse');
    expect(net(r.note)).toBe('Pour ceux-là, je mets leur muscle en priorité.');
    r.autres.forEach((l) => expect(window.THProfil.libelleDePriorite(l.cle)).toBe(l.vers));
    FICHES.forEach((e) => { const z = M.zoneDeLExercice(e); if (z) expect(window.THSemaine.ZONES.filter((x) => x.cle === z)[0].muscles).toContain(e.muscles_primaires[0]); });
  });
  test('⚠️ DISCRIMINANT — un muscle trompeur ne se propose pas : tout le corps, avant-bras, trapèzes, figure tenue, sans muscle', () => {
    const z = (prim, o) => M.zoneDeLExercice(Object.assign({ muscles_primaires: prim }, o || {}));
    expect([z(['quadriceps', 'deltoide_anterieur']), z(['avant_bras']), z(['trapezes']), z([]), z(['abdominaux'], { nature: 'habilete', mesure: 'temps' })]).toEqual([null, null, null, null, null]);
    expect(z(['ischio_jambiers', 'bas_du_dos'])).toBe('fessiers_ischios');
  });
  test('un sport se range à part ; rien trouvé se dit', () => {
    // Une variante sans échelle mène à sa figure, jamais au dos.
    const variantes = [['muscle_up_leste', 'Muscle-Up Lesté'], ['tirages_front_lever_groupe', 'Tirages Front Lever Groupé']].map(([slug, nom]) => ({ slug, nom, echelle: null, mouvement: null, muscles_primaires: ['grand_dorsal'], muscles_secondaires: [] }));
    const mene = (texte) => M.vueDe(etat(null, { texte }), f({ figures: ['muscle_up', 'front_lever'], exercices: variantes })).resultats.autres.map((l) => l.cle);
    expect([mene('muscle-up lesté'), mene('tirages front lever')]).toEqual([['muscle_up'], ['front_lever']]);
    expect(chercher('course à pied').sport).toBe(true);
    expect(net(chercher('zzzz').vide)).toBe('Je ne trouve pas. Essaie un muscle ou un exercice.');
    expect(net(M.vueDe(etat(null, { texte: 'zzzz' }), f({ figures: ['muscle_up'] })).resultats.vide)).toBe('Je ne trouve pas. Essaie un muscle, un exercice ou une figure.');
  });
});

describe('le bloc dessiné', () => {
  const poser = (depart, o) => {
    const boite = document.createElement('div'), vus = [];
    Rendu.rendreFeuilleMaPriorite(boite, Object.assign({ titre: 'Ma priorité', aide: M.vueDe(etat(depart), f()).aide, pre: null, bloc: { etat: etat(depart), lire: (e) => M.vueDe(e, f()), gestes: M, surChange: null, surSport: () => vus.push('sport') },
      pret: (e) => Array.isArray(e.liste), surValider: (e) => vus.push(e.liste), surAnnuler: () => vus.push('non') }, o || {}));
    return { boite, vus, q: (s) => boite.querySelector(s), clic: (s) => boite.querySelector(s).click() };
  };
  test('⚠️ DISCRIMINANT — taper ne recrée jamais le champ : le clavier reste ouvert', () => {
    const b = poser(null), champ = b.q('.mp-champ');
    champ.value = 'pecs'; champ.dispatchEvent(new Event('input'));
    expect([b.q('.mp-champ') === champ, b.q('.mp-ligne').dataset.cle]).toEqual([true, 'poitrine']);
    b.clic('.mp-ligne');
    expect([b.q('.mp-champ') === champ, champ.value, b.q('.mp-choisi').dataset.cle]).toEqual([true, '', 'poitrine']);
  });
  test('« Valider » suit le brouillon ; le choix se retire d’en haut', () => {
    const b = poser(null), pri = b.q('.feuille-pied .pri');
    expect(pri.disabled).toBe(true);
    b.clic('[data-famille="exercice"]'); b.clic('[data-cle="' + COUCHE + '"]');
    expect([pri.disabled, b.vus]).toEqual([false, []]);
    b.clic('.mp-choisi'); pri.click();
    expect(b.vus).toEqual([[]]);
  });
});

describe('une barre dans les séances de la personne', () => {
  const semaine = () => [['A', [l('squat_barre', 4, 4), l(COUCHE, 3, 9), l('rowing_barre', 4, 8)]], ['B', [l(COUCHE, 4, 4), l('rowing_haltere', 4, 9), l('elevation_laterale_haltere', 3, 15), l('extension_triceps_poulie_haute', 3, 12)]],
    ['C', [l('souleve_de_terre_barre', 3, 4), l(COUCHE, 3, 9), l('tirage_poitrine_poulie', 4, 9)]]].map(([id, exercices]) => ({ id, nom: id, dossier: 'Force', archivee_a: null, exercices }));
  const faits = (o, plus) => Object.assign({ catalogue: cat, priorites: [COUCHE], limiteS: null, programme: ['A', 'B', 'C'], dossier: 'Force', jour: '2026-12-26',
    entree: Object.assign({ objectif: 'force', phase: 'maintien', anciennete: '3_a_5_ans', jours: 3, materiel: 'salle_complete', ecartes: [] }, o || {}) }, plus || {});
  const servir = (barre, o, plus) => P.muscles(semaine(), {}, { retirer: [], ajouter: [barre] }, faits(o, plus));
  const series = (rts, slug) => rts.map((r) => r.exercices.filter((e) => e.exercise_slug === slug).reduce((n, e) => n + e.series.length, 0));

  test('⚠️ DISCRIMINANT — une série sur le passage le plus lourd, une sur le suivant ; rien d’autre ne change ; « Arrêter » rend tout', () => {
    const m = servir(COUCHE);
    expect(series(m.routines, COUCHE)).toEqual([4, 5, 3]);
    expect(m.servis).toEqual([COUCHE]);
    expect(Object.assign({}, m.cartes.ta_priorite_muscles[COUCHE], { ops: null })).toEqual({ le: '2026-12-26', n: 10, ops: null });
    expect(series(m.routines, 'squat_barre')).toEqual([4, 0, 0]);
    const d = P.muscles(m.routines, m.cartes, { retirer: [COUCHE], ajouter: [] }, faits());
    expect(series(d.routines, COUCHE)).toEqual([3, 4, 3]);
    expect(d.cartes.ta_priorite_muscles).toEqual({});
  });
  test('le soulevé : une seule série', () => expect(servir('souleve_de_terre_barre', { priorites: ['souleve_de_terre_barre'] }).routines[2].exercices[0].series.length).toBe(4));
  test('⚠️ DISCRIMINANT — sèche, débutant, but Muscle, barre absente : aucune série, et la raison ; la sèche se retient pour après', () => {
    const cause = (barre, o) => { const m = servir(barre, o); expect(m.routines).toEqual(semaine()); return [m.manques[0].cause, m.cartes.ta_priorite_muscles[barre]]; };
    expect(cause(COUCHE, { phase: 'seche' })).toEqual(['seche', { non: 'Force', attend: 'seche' }]);
    expect(cause(COUCHE, { anciennete: 'moins_1_an' })).toEqual(['debutant', { non: 'Force' }]);
    expect(cause(COUCHE, { objectif: 'muscle' })).toEqual(['but', { non: 'Force' }]);
    expect(cause('developpe_militaire_barre')).toEqual(['absente', { non: 'Force' }]);
    ['but', 'debutant', 'absente'].forEach((c) => expect(P.phraseDesManques([{ nom: 'Couché', cause: c }])).not.toMatch(/undefined/));
  });
  test('⚠️ DISCRIMINANT — la séance qui déborde perd une isolation, jamais le triceps d’un couché en priorité', () => {
    const m = servir(COUCHE, null, { limiteS: 60, dureeDe: (ex) => ex.reduce((n, e) => n + e.series.length, 0) * 5 });
    expect(series(m.routines, 'extension_triceps_poulie_haute')).toEqual([0, 3, 0]);
  });
  test('créée avec son programme, la barre a le même journal que posée d’un « oui »', () => {
    const lignes = semaine().map((r) => ({ exercices: r.exercices.map((e) => ({ exercise_slug: e.exercise_slug, series: e.series.length, reps: e.series[0].reps, role: 'P', lourd: true })) }));
    const s = C.servirLesPriorites(lignes, { catalogue: cat, entree: Object.assign({}, faits().entree, { priorites: [COUCHE] }) });
    const ecrites = semaine().map((r, i) => ({ id: r.id, lignes: s.routines[i].exercices, exercices: s.routines[i].exercices.map((x) => l(x.exercise_slug, x.series, x.reps)) }));
    const cree = P.journalDuProgramme(ecrites, [COUCHE], { jour: '2026-12-26', catalogue: cat })[COUCHE], pose = servir(COUCHE).cartes.ta_priorite_muscles[COUCHE];
    expect(cree.n).toBe(pose.n);
    expect(cree.ops.map((o) => [o.r, o.monte])).toEqual(pose.ops.map((o) => [o.r, o.monte]));
  });
});

describe('les mots de la barre', () => {
  test('le point : un fait ; pas montée, un conseil, jamais « inutile »', () => {
    const p = (etat, valeur) => net(P.pointDeLaBarre({ nom: 'couché', etat, valeur }, 8));
    expect(p('avance', '100 kg × 4 → 105 kg × 4')).toBe('8 semaines avec ton couché en priorité : ta série lourde a monté, 100 kg × 4 → 105 kg × 4.');
    expect(p('egal', '100 kg × 4')).toBe('8 semaines avec ton couché en priorité : ta série lourde n’a pas encore monté, 100 kg × 4. Je te conseille de retirer les séries en plus et de garder le reste.');
    expect(p(null, null)).toMatch(/pas assez de séries lourdes pour comparer\.$/);
  });
  test('⚠️ DISCRIMINANT — la série lourde ne se lit pas sur 10 reps ; en sèche, tenir est le but', () => {
    const serie = (jour, charge_kg, reps) => ({ jour, charge_kg, reps }), avant = '2026-10-05', apres = '2026-11-23';
    const lire = (series) => Point.comparer({ mesure: 'charge_reps', porte: 0 }, Point.lourdes(series.filter((s) => s.jour === avant), 4), Point.lourdes(series.filter((s) => s.jour === apres), 4));
    expect(lire([serie(avant, 100, 4), serie(avant, 60, 10), serie(apres, 100, 4), serie(apres, 65, 10)]).etat).toBe('egal');
    expect(lire([serie(avant, 100, 4), serie(apres, 105, 4), serie(apres, 60, 10)]).etat).toBe('avance');
    expect(lire([serie(avant, 60, 10), serie(apres, 65, 10)])).toBeNull();
    expect(P.repsLourdes([{ exercices: [l(COUCHE, 3, 9)] }, { exercices: [l(COUCHE, 4, 4), l('squat_barre', 3, 3)] }], COUCHE)).toBe(4);
    expect(net(P.pointDeLaBarre({ nom: 'couché', etat: 'egal', valeur: '100 kg × 4', seche: true }, 8))).toMatch(/tient, 100 kg × 4\. En sèche, c’est le but\.$/);
  });
  test('la feuille : ce qui ne bouge pas, et quand on regarde', () => {
    expect(net(P.phraseDeLaBarre('couché', ['squat', 'soulevé'], 8))).toBe('Ton squat et ton soulevé gardent toutes leurs séries. Dans 8 semaines, je regarde avec toi si ton couché a monté.');
    expect(net(P.phraseDeLaBarre('squat', [], 8))).toBe('Dans 8 semaines, je regarde avec toi si ton squat a monté.');
  });
  test('⚠️ DISCRIMINANT — ce qui attend revient quand sa raison est finie, une fois', () => {
    const c = { ta_priorite_muscles: { dos: { non: 'F', attend: 'seche' }, tractions: { non: 'F', attend: 'seance' }, bras: { non: 'F' } } }, choisies = ['dos', 'tractions', 'bras'];
    expect([P.enAttente(c, choisies, ['seance']), P.enAttente(c, choisies, ['seance', 'seche']), P.enAttente(c, ['bras'], ['seche'])]).toEqual([['tractions'], ['dos', 'tractions'], []]);
    expect(P.sansAttente(c, ['dos', 'tractions']).ta_priorite_muscles).toEqual({ dos: { non: 'F' }, bras: { non: 'F' } });
  });
  test('les semaines avant le point', () => {
    expect([Point.manquent([], '2026-12-01', '2026-12-26'), Point.manquent(['2026-12-02', '2026-12-09', '2026-12-10', '2026-12-16'], '2026-12-01', '2026-12-22')]).toEqual([8, 5]);
    expect(Point.manquent(['2026-09-01'], '2026-08-01', '2026-12-22')).toBeNull();
  });
});
