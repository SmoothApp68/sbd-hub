/** @jest-environment node */
//
// 25/12/2026 — LE PROGRAMME DE CEUX QUI S'ENTRAÎNENT DÉJÀ (specs/deltas/2026-12-25-programme-de-ceux-qui-s-entrainent.md) :
//   1. le bilan d'un bloc compare le lourd au lourd, et ne part pas d'une recherche de charge ;
//   2. une priorité qui n'ajoute rien se dit, avec sa cause ;
//   3. ce que le programme ne sait pas construire se dit (nombre de séances, barre absente) ;
//   4. la semaine de mesure ne dit pas faite une décharge passée ;
//   5. « J'en garde » ne promet plus de séries.
// Les gestes de l'aperçu sont dans `v2-programme-construit-apercu.test.js`, les changements d'exercices dans `v2-variation-bloc.test.js`.

process.env.TZ = 'Europe/Paris';
global.self = global;
const fs = require('fs');
const path = require('path');
require('../../v2/js/modele.js');
require('../../v2/js/semaine.js');
require('../../v2/js/bilan.js');
require('../../v2/js/periode.js');
const Profil = require('../../v2/js/profil.js');
require('../../v2/js/palier.js');
const M = require('../../v2/js/moteur.js');
require('../../v2/js/routines.js');
const G = require('../../v2/js/generateur.js');
require('../../v2/js/construction-par-cibles.js');
require('../../v2/js/equilibres.js');
const Construction = require('../../v2/js/construction.js');

const norm = (t) => String(t).replace(/[\u00a0\u202f]/g, ' ');
const NOMS = { developpe_couche_barre: 'Développé couché', squat_barre: 'Squat' };
const BLOC = { id: 'b1', zone: 'mix', debut: '2026-11-02', semaines: 5, decharge: true, statut: 'en_cours', dossier: 'D', exercices: ['developpe_couche_barre'] };
const s = (date, palier, niveau, plus) => Object.assign({ date, palier, niveau }, plus);
const lourd = { zone: 'lourd' }, hyper = { zone: 'hypertrophie' };
const bilan = (l) => M.bilanDuBloc(BLOC, { developpe_couche_barre: l }, []);
const lignes = (l) => M.carteFinDeBloc(BLOC, bilan(l), NOMS, null, false, 'les_deux').lignes.map((x) => norm(x.nom + ' : ' + x.valeur));

describe('la fin d’un bloc compare ce qui se compare', () => {
  const DEUX_JOURS = [s('2026-11-02', 100, 4, lourd), s('2026-11-05', 80, 9, hyper), s('2026-11-16', 102.5, 4, lourd), s('2026-11-26', 82.5, 9, hyper)];
  test('⚠️ DISCRIMINANT — un jour lourd et un jour en 9 reps : deux lignes, jamais « 100 kg × 4 → 82,5 kg × 9 »', () => {
    expect(lignes(DEUX_JOURS).slice(0, 2)).toEqual([
      'Développé couché, lourd : 100 kg × 4 → 102,5 kg × 4', 'Développé couché, hypertrophie : 80 kg × 9 → 82,5 kg × 9']);
    expect(M.progresDuBilan(bilan(DEUX_JOURS))).toBe(1);   // un exercice, pas deux
  });
  test('une zone vue une seule fois ne se montre pas à côté d’une zone qui se compare', () => {
    expect(lignes(DEUX_JOURS.slice(0, 3)).length).toBe(1);
    expect(lignes(DEUX_JOURS.slice(0, 3))[0]).toBe('Développé couché, lourd : 100 kg × 4 → 102,5 kg × 4');
  });
  test('le départ est la première charge tenue dans la zone demandée, pas « 100 kg × 2 »', () => {
    expect(bilan([s('2026-11-02', 100, 2, lourd), s('2026-11-09', 90, 4, lourd), s('2026-11-26', 95, 4, lourd)]).exercices.developpe_couche_barre)
      .toMatchObject({ premiere: [90, 4], derniere: [95, 4] });
  });
  test.each([['à la dernière séance', [[80, 8], [80, 8], [80, 8], [80, 9]], hyper], ['dès la deuxième', [[80, 8], [80, 9], [80, 9], [80, 9]], hyper],
    ['en montant la charge', [[77.5, 8], [80, 9], [80, 9]], hyper], ['en lourd', [[100, 2], [100, 3], [100, 3]], lourd]])('⚠️ la zone atteinte en progressant, %s : le progrès compte', (_, l, zone) => {
    const b = bilan(l.map((x, i) => s('2026-11-' + ['02', '09', '16', '23'][i], x[0], x[1], zone)));
    expect(b.exercices.developpe_couche_barre).toEqual({ premiere: l[0], derniere: l[l.length - 1], change: true });
    expect(M.progresDuBilan(b)).toBe(1);
  });
  test('une recherche restée sans charge ne se compare pas', () => {
    expect(bilan([s('2026-11-02', 60, 12, { cherchee: true }), s('2026-11-09', 90, 4), s('2026-11-26', 95, 4)]).exercices.developpe_couche_barre)
      .toMatchObject({ premiere: [90, 4], derniere: [95, 4] });
  });
  test('sans zone connue, une seule lecture, comme avant', () => {
    expect(bilan([s('2026-11-02', 80, 8), s('2026-11-26', 80, 9)]).exercices.developpe_couche_barre).toEqual({ premiere: [80, 8], derniere: [80, 9], change: true });
  });
  test('un bloc en montée se compare à la même zone du bloc d’avant', () => {
    const avant = Object.assign({}, BLOC, { id: 'b0', debut: '2026-09-28' }), m = { montee: true };
    const x = M.bilanDuBloc(BLOC, { developpe_couche_barre: [s('2026-10-20', 100, 4, lourd), s('2026-10-22', 80, 9, hyper),
      s('2026-11-16', 90, 4, Object.assign({ reserve: 1 }, m, lourd)), s('2026-11-17', 75, 9, Object.assign({ reserve: 1 }, m, hyper)),
      s('2026-11-23', 105, 4, Object.assign({ reserve: 1 }, m, lourd)), s('2026-11-25', 82.5, 9, Object.assign({ reserve: 1 }, m, hyper))] }, [], { avant })
      .exercices.developpe_couche_barre.zones;
    // Le bloc d'avant sans zone écrite se range par ses reps ; sa recherche sans charge n'est pas une référence.
    const y = M.bilanDuBloc(BLOC, { developpe_couche_barre: [s('2026-10-20', 100, 4), s('2026-10-22', 60, 3, { cherchee: true }),
      s('2026-11-16', 90, 4, Object.assign({}, m, lourd)), s('2026-11-17', 75, 9, Object.assign({}, m, hyper))] }, [], { avant }).exercices.developpe_couche_barre.zones;
    expect(y.map((z) => z.premiere)).toEqual([[100, 4], null]);
    expect(x.map((z) => [z.zone, z.premiere, z.derniere])).toEqual([['lourd', [100, 4], [105, 4]], ['hypertrophie', [80, 9], [82.5, 9]]]);
  });
  test('`chargesDeTravailDe` porte la zone demandée : celle que la consigne a reçue ce jour-là, jamais celle de la routine d’aujourd’hui', () => {
    const g = (id, routine, debut, kg, reps) => ({ seance: { id, routine_id: routine, debut, fin: debut }, series: [0, 1, 2].map((i) => (
      { id: id + i, seance_id: id, exercise_slug: 'developpe_couche_barre', type_serie: 'normale', charge_kg: kg, reps, validee: true, validee_a: debut, ordre: i })) });
    const l = M.chargesDeTravailDe([g('a', 'r1', '2026-11-02T18:00:00Z', 100, 4), g('b', 'r2', '2026-11-05T18:00:00Z', 80, 9), g('c', 'r1', '2026-11-09T18:00:00Z', 80, 9)],
      null, { zonesRecues: { a: ['lourd'], b: ['hypertrophie'] }, zonesDeRoutine: { r1: 'mix' } });
    expect(l.map((x) => x.zone)).toEqual(['lourd', 'hypertrophie', undefined]);
  });
});

describe('une priorité qui n’ajoute rien, avec un historique', () => {
  const D = JSON.parse(fs.readFileSync(path.join(__dirname, 'fixtures/cas-66c-generateur.json'), 'utf8'));
  const entree = (nom, plus) => JSON.parse(JSON.stringify(Object.assign({}, D.cas.find((c) => c.nom === nom).entree, { catalogue: D.catalogue }, plus)));
  test('en sèche : dite ; hors sèche, la même priorité reçoit des séries : rien à dire', () => {
    expect(G.completer(entree('priorite-en-seche')).priorites).toEqual([{ zone: 'bras', cause: 'seche' }]);
    expect(G.completer(entree('priorite-hors-seche')).priorites).toEqual([]);
  });
  test('une zone sans habitude : `absente` ; retirée par la personne : rien à dire', () => {
    const p = { priorites: ['mollets'] }, muscles = global.THSemaine.ZONES.find((z) => z.cle === 'mollets').muscles;
    expect(G.completer(entree('priorite-hors-seche', p)).priorites).toEqual([{ zone: 'mollets', cause: 'absente' }]);
    expect(G.completer(entree('priorite-hors-seche', Object.assign({ refus: { muscles } }, p))).priorites).toEqual([]);
  });
  test('une phrase par cause, les zones de même cause ensemble', () => {
    const f = Construction.phrasesDesPrioritesAvecHistorique;
    expect(f([])).toEqual([]);
    expect(f(undefined)).toEqual([]);
    ['seche', 'absente', 'haut', 'place'].forEach((cause) => expect(f([{ zone: 'bras', cause }]).length).toBe(1));
    expect(f([{ zone: 'bras', cause: 'haut' }, { zone: 'dos', cause: 'haut' }]))
      .toEqual(['Priorité bras et dos : tu fais déjà autant de séries que dans tes plus grosses semaines, je n\u2019en ajoute pas.']);
  });
});

describe('ce que le programme ne sait pas construire se dit', () => {
  test('le nombre de séances : seulement hors de 2 à 6, et seulement si le programme en a un autre', () => {
    const f = G.phraseDuNombreHorsBornes;
    [2, 4, 6, null, undefined, 0].forEach((n) => expect(f(n, 3, false)).toBeNull());
    expect(f(1, 2, false)).toBe('Tu as choisi 1 séance par semaine, et je construis de 2 à 6 : voici 2 séances, à faire à tour de rôle.');
    expect(f(9, 6, false)).toBe('Tu as choisi 9 séances par semaine, et je construis de 2 à 6 : voici 6 séances.');
    expect(f(1, 3, true)).toBe('Tu as choisi 1 séance par semaine, mais 3 séances reviennent chez toi : je pars de là.');
    expect(f(1, 1, true)).toBeNull();
  });
  const CAT = { squat_barre: { slug: 'squat_barre', equipement: 'barre', muscles_primaires: ['quadriceps'], muscles_secondaires: [] },
    goblet_squat: { slug: 'goblet_squat', equipement: 'haltere', muscles_primaires: ['quadriceps'], muscles_secondaires: [] } };
  const e = (objectif, materiel) => ({ objectif, materiel, faits: {} });
  test('un but de force sans barre à disques le dit ; avec la barre, ou pour un autre but, rien', () => {
    const f = G.phraseSansBarreADisques, r = [{ exercices: [{ exercise_slug: 'goblet_squat' }] }];
    expect(f(CAT, e('force', 'maison_minimal'), r)).toMatch(/^Sans barre à disques, pas de squat/);
    expect(f(CAT, e('les_deux', 'maison_minimal'), r)).not.toBeNull();
    expect(f(CAT, e('force', 'salle_complete'), r)).toBeNull();
    expect(f(CAT, e('muscle', 'maison_minimal'), r)).toBeNull();
    expect(f(CAT, e('force', 'maison_minimal'), [{ exercices: [{ exercise_slug: 'squat_barre' }] }])).toBeNull();
  });
});

describe('les phrases disent vrai', () => {
  test('la semaine de mesure ne dit pas faite une décharge passée', () => {
    const passee = M.testProposable({ programme: true, phasesFaites: 2, allegeeTerminee: false, dechargePassee: true });
    expect(passee).toEqual({ propose: true, voie: 'programme', raison: 'sans_allegee', phases: 2 });
    expect(M.phraseProposeTest(passee)).not.toMatch(/décharge aussi/);
    expect(M.phraseProposeTest(M.testProposable({ programme: true, phasesFaites: 2, allegeeTerminee: true }))).toMatch(/la décharge aussi/);
    expect(M.testProposable({ programme: true, phasesFaites: 3, dechargePassee: true }).propose).toBe(false);
  });
  test('« J’en garde » ne promet plus de séries', () => {
    expect(Profil.aideEntretien()).not.toMatch(/séries dures/);
    expect(Profil.aideEntretien()).toMatch(/Ton programme suit ton but principal/);
  });
});

describe('un exercice ajouté a toujours ses reps', () => {
  const CAS = JSON.parse(fs.readFileSync(path.join(__dirname, 'fixtures/cas-66c-generateur.json'), 'utf8'));
  const ajouts = (r) => r.journal.filter((j) => j.type === 'exercice');
  const base = CAS.cas.map((c) => Object.assign({ catalogue: CAS.catalogue }, c.entree)).find((e) => ajouts(G.completer(e)).length > 0);
  const slug = ajouts(G.completer(base))[0].exercise_slug;
  const sansHabitude = () => {
    const reps = Object.assign({}, base.habitudes.reps);
    delete reps[slug];
    return Object.assign({}, base, { habitudes: Object.assign({}, base.habitudes, { reps }) });
  };
  const lignesDe = (r) => r.routines.flatMap((rt) => rt.exercices).filter((x) => x.exercise_slug === slug);
  test('⚠️ DISCRIMINANT — absent des séances récentes : les reps de la dernière fois, jamais « 3 × null »', () => {
    const r = G.completer(Object.assign(sansHabitude(), { repsDerniere: (x) => (x === slug ? 11 : null) }));
    expect(lignesDe(r).map((x) => x.reps)).toEqual([11]);
  });
  test('aucune rep connue : l’exercice ne s’ajoute pas', () => {
    expect(lignesDe(G.completer(sansHabitude()))).toEqual([]);
  });
  test('la dernière fois se lit sur tout l’historique, séries de travail seulement', () => {
    const e = { seances: [{ id: 'a', debut: '2026-01-05T10:00:00Z' }, { id: 'b', debut: '2026-05-05T10:00:00Z' }], series: [
      { session_id: 'b', exercise_slug: 'crunch', type_serie: 'echauffement', reps: 20 }, { session_id: 'b', exercise_slug: 'crunch', type_serie: 'travail', reps: 12 },
      { session_id: 'a', exercise_slug: 'crunch', type_serie: 'travail', reps: 8 }] };
    expect(global.THEquilibres.repsDeLaDerniereFois(e, 'crunch')).toBe(12);
    expect(global.THEquilibres.repsDeLaDerniereFois(e, 'curl')).toBeNull();
  });
});
