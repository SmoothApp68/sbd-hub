/** @jest-environment node */
//
// 64A — LE FAIT `faitsDuJeu` (`v2/js/faits.js`, JEU-V1 §8) : l'entrée du jeu,
// assemblée avec ce que le module des faits sait déjà. Il nourrit le jeu, il ne
// le lit pas.
//
// Le corpus est de papier : les quatre barres faites dans un ordre qui n'est pas
// celui de `BARRES_DU_JEU`, une randonnée, des chauffes, et des séries d'une
// séance absente de `c.seances` (une séance en cours, ou orpheline) — elles
// n'entrent pas dans l'entrée du jeu.

process.env.TZ = 'Europe/Paris';

const fs = require('fs');
const path = require('path');

global.self = global;
const Modele = require('../../v2/js/modele.js');
require('../../v2/js/semaine.js');
require('../../v2/js/periode.js');
require('../../v2/js/bilan.js');
require('../../v2/js/profil.js');
require('../../v2/js/palier.js');
require('../../v2/js/moteur.js');
const Seance = require('../../v2/js/seance.js');
require('../../v2/js/routines.js');
const Faits = require('../../v2/js/faits.js');

const AUJ = new Date(2026, 9, 9);
const jourDe = (ilYa) => new Date(2026, 9, 9 - ilYa, 18, 0, 0);

const CATALOGUE = [
  { slug: 'squat_barre', nom: 'Squat (Barre)', mesure: 'charge_reps', charge: 'externe', equipement: 'barre',
    muscles_primaires: ['quadriceps'], muscles_secondaires: ['fessiers'] },
  { slug: 'developpe_couche_barre', nom: 'Développé Couché (Barre)', mesure: 'charge_reps', charge: 'externe',
    equipement: 'barre', muscles_primaires: ['pectoraux'], muscles_secondaires: ['triceps'] },
  { slug: 'souleve_de_terre_barre', nom: 'Soulevé de Terre (Barre)', mesure: 'charge_reps', charge: 'externe',
    equipement: 'barre', muscles_primaires: ['fessiers'], muscles_secondaires: [] },
  { slug: 'developpe_militaire_barre', nom: 'Développé Militaire (Barre)', mesure: 'charge_reps', charge: 'externe',
    equipement: 'barre', muscles_primaires: ['deltoide_anterieur'], muscles_secondaires: [] },
  { slug: 'randonnee', nom: 'Randonnée', mesure: 'distance_temps', charge: 'aucune', equipement: 'aucun',
    muscles_primaires: [], muscles_secondaires: [] },
  { slug: 'crunch', nom: 'Crunch', mesure: 'reps', charge: 'aucune', equipement: 'aucun',
    muscles_primaires: ['abdominaux'], muscles_secondaires: [] }
];

// Une séance : `debut`, ses séries. `orphelines` : des séries d'une séance que `c.seances` ne porte pas.
function corpus(specs, orphelines) {
  const seances = [], series = [], parSeance = {};
  specs.forEach((sp, i) => {
    const id = 's' + i;
    seances.push({ id, debut: sp.debut.toISOString(), fin: null, titre: 'Séance ' + i });
    parSeance[id] = sp.series.map((x, k) => Object.assign({ id: id + '-' + k, session_id: id, type_serie: 'travail', rang: k }, x));
    parSeance[id].forEach((x) => series.push(x));
  });
  (orphelines || []).forEach((x, k) => series.push(Object.assign({ id: 'o-' + k, session_id: 'en-cours', type_serie: 'travail', rang: k }, x)));
  seances.sort((a, b) => String(b.debut).localeCompare(String(a.debut)));
  const index = Modele.indexerExercices(CATALOGUE);
  const journal = [
    { set_id: 's1-0', session_id: 's1', exercise_slug: 'squat_barre', type: 'charge_max', battu_le: jourDe(8).toISOString() },
    { set_id: 's1-0', session_id: 's1', exercise_slug: 'squat_barre', type: 'charge_a_reps', battu_le: jourDe(8).toISOString() }
  ];
  return { seances, series, exercices: CATALOGUE, seriesDe: (id) => parSeance[id] || [], catalogue: () => index, journal };
}

const s = (slug, kg, reps, extra) => Object.assign({ exercise_slug: slug, charge_kg: kg, reps }, extra || {});
function historique() {
  return corpus([
    { debut: jourDe(10), series: [s('developpe_militaire_barre', 60, 5)] },
    { debut: jourDe(8), series: [s('squat_barre', 140, 3), s('squat_barre', 60, 5, { type_serie: 'echauffement' })] },
    { debut: jourDe(5), series: [s('souleve_de_terre_barre', 170, 1), s('developpe_couche_barre', 140, 1)] },
    { debut: jourDe(2), series: [s('randonnee', null, null, { duree_s: 7200, distance_m: 12000 })] }
  ], [
    // La séance en cours : un squat plus lourd, que le jeu ne doit pas voir.
    s('squat_barre', 200, 1), s('randonnee', null, null, { duree_s: 3600, distance_m: 25000 })
  ]);
}

describe('64A — faitsDuJeu, l’entrée du jeu (JEU-V1 §8)', () => {
  test('les barres du jeu : les quatre, dans leur ordre, nommées une fois dans faits.js', () => {
    const f = Faits.creer();
    expect(f.BARRES_DU_JEU).toEqual(['developpe_couche_barre', 'squat_barre', 'souleve_de_terre_barre',
      'developpe_militaire_barre']);
  });

  test('il rend les huit champs, et seulement eux', () => {
    const e = Faits.creer().faitsDuJeu(historique(), AUJ);
    expect(Object.keys(e).sort()).toEqual(['aujourdhui', 'catalogue', 'distances', 'exercicesFaits', 'journal', 'maximums',
      'seances', 'series'].sort());
    expect(e.aujourdhui).toBe(AUJ);
  });

  test('les séances : `{ id, debut }`, toutes celles du cache', () => {
    const c = historique();
    const e = Faits.creer().faitsDuJeu(c, AUJ);
    expect(e.seances).toEqual(c.seances.map((x) => ({ id: x.id, debut: x.debut })));
  });

  test('⚠️ une série dont la séance n’est pas dans `c.seances` n’y entre pas', () => {
    const c = historique();
    const e = Faits.creer().faitsDuJeu(c, AUJ);
    // La fixture porte bien des orphelines : sinon ce test ne prouverait rien.
    expect(c.series.filter((x) => x.session_id === 'en-cours').length).toBe(2);
    expect(e.series.filter((x) => x.session_id === 'en-cours')).toEqual([]);
    expect(e.series.length).toBe(c.series.length - 2);
    const ids = new Set(e.seances.map((x) => x.id));
    expect(e.series.every((x) => ids.has(x.session_id))).toBe(true);
    // Les chauffes restent : c'est le jeu qui ne compte que le travail (`Modele.estTravail`).
    expect(e.series.some((x) => x.type_serie === 'echauffement')).toBe(true);
  });

  test('les maximums : les barres de BARRES_DU_JEU d’abord (pas l’ordre des séances), puis les autres ; les charges de `ceQueJeSais`', () => {
    const c = historique();
    const f = Faits.creer();
    const e = f.faitsDuJeu(c, AUJ);
    expect(e.maximums.slice(0, f.BARRES_DU_JEU.length).map((x) => x.slug)).toEqual(f.BARRES_DU_JEU);
    expect(e.maximums.slice(0, f.BARRES_DU_JEU.length).map((x) => ({ slug: x.slug, charge: x.charge })))
      .toEqual(Faits.creer().ceQueJeSais(c, AUJ, f.BARRES_DU_JEU).maximums);
    expect(e.maximums.filter((x) => x.slug === 'squat_barre')[0].charge).toBe(140);
  });

  test('le catalogue, le journal et les exercices faits : ceux du module', () => {
    const c = historique();
    const e = Faits.creer().faitsDuJeu(c, AUJ);
    expect(e.catalogue).toBe(c.catalogue());
    expect(e.journal).toEqual(Faits.creer().recordsDuJournal(c));
    expect(e.journal.length).toBe(2);
    expect(e.exercicesFaits).toBe(Faits.creer().compterExercices(c).faits);
    expect(e.exercicesFaits).toBe(5);
  });

  test('⚠️ il ne lit ni n’appelle le jeu (les faits nourrissent le jeu, ils ne le lisent pas)', () => {
    const src = fs.readFileSync(path.join(__dirname, '../../v2/js/faits.js'), 'utf8')
      .replace(/\/\*[\s\S]*?\*\//g, '').replace(/\/\/.*$/gm, '');
    expect(/\bTHJeu\b|\betatDuJeu\b/.test(src)).toBe(false);
    // Et à l'exécution : un jeu piégé, que toute lecture ferait tomber.
    const avant = global.THJeu;
    global.THJeu = new Proxy({}, { get: () => { throw new Error('faitsDuJeu a lu THJeu'); } });
    try {
      expect(() => Faits.creer().faitsDuJeu(historique(), AUJ)).not.toThrow();
    } finally {
      if (avant === undefined) delete global.THJeu; else global.THJeu = avant;
    }
  });

  test('le jeu lit l’entrée telle quelle : la séance en cours n’y compte pas', () => {
    const Jeu = require('../../v2/js/jeu.js');
    const etat = Jeu.etatDuJeu(Faits.creer().faitsDuJeu(historique(), AUJ));
    expect(etat.semaines.actives).toBe(2);
    expect(etat.muscles.quadriceps.points).toBe(1);              // le squat de 140 (1) ; pas la chauffe
    expect(etat.muscles.fessiers_ischios.points).toBe(1.5);      // le squat (½) et le soulevé (1)
    expect(etat.succes.ids).not.toContain('rando-sortie-20');  // les 25 km sont dans la séance en cours
    expect(etat.succes.ids).toContain('cap-squat_barre-140');
    expect(etat.succes.ids).not.toContain('cap-squat_barre-180');
  });
});

// ── 64B — LA SÉANCE EN COURS (JEU-V1 §8, delta D2) ──────────────────────────
// `enCours = { seance, ligne, lignes }`, fabriqués ici par les convertisseurs de
// l'app (`Seance.ligneSession(Seance.terminer(…))`, `Seance.lignes`) : l'entrée
// est celle qu'on aurait si la séance était terminée.
const VALIDEE = new Date(2026, 9, 9, 17, 30).toISOString();
function brouillon(exos) {
  return { id: 'cur', user_id: 'u', debut: new Date(2026, 9, 9, 17, 0).toISOString(), fin: null, titre: null, note: null,
    salle: null, routine_id: null, statut: 'en_cours',
    exercices: exos.map((e) => ({ exercise_slug: e.slug, note: null, series: e.series.map((x, k) => Object.assign({
      id: 'cur-' + e.slug + '-' + k, type_serie: 'travail', charge_kg: null, reps: null, duree_s: null, distance_m: null,
      rpe: null, ressenti: null, note: null, validee_a: VALIDEE }, x)) })) };
}
// « Aujourd'hui » est l'INSTANT, comme l'app le passe (`new Date()`) : à minuit, une séance de 17 h serait
// encore dans le futur et ses records hors du périmètre (`recordsDeLExercice` lit jusqu'à cette date).
const SOIR = new Date(2026, 9, 9, 19, 0);
const enCoursDe = (seance) => ({ seance, ligne: Seance.ligneSession(Seance.terminer(seance, new Date(2026, 9, 9, 18, 30))),
  lignes: Seance.lignes(seance) });
// Le cache de la séance en cours : deux séries qu'elle a encore, une qu'elle n'a plus.
const cacheDeLaSeance = () => [
  { id: 'cur-squat_barre-0', session_id: 'cur', exercise_slug: 'squat_barre', type_serie: 'travail', charge_kg: 100, reps: 5, rang: 1 },
  { id: 'cur-squat_barre-1', session_id: 'cur', exercise_slug: 'squat_barre', type_serie: 'travail', charge_kg: 100, reps: 5, rang: 2 },
  { id: 'cur-perimee', session_id: 'cur', exercise_slug: 'squat_barre', type_serie: 'travail', charge_kg: 100, reps: 5, rang: 3 }];

describe('64B — faitsDuJeu avec la séance en cours (« comme si elle était terminée »)', () => {
  test('sans `enCours` (absent, null, sans séance) : la sortie est identique', () => {
    const c = historique();
    const ref = Faits.creer().faitsDuJeu(c, SOIR);
    expect(Faits.creer().faitsDuJeu(c, SOIR, undefined)).toEqual(ref);
    expect(Faits.creer().faitsDuJeu(c, SOIR, null)).toEqual(ref);
    expect(Faits.creer().faitsDuJeu(c, SOIR, {})).toEqual(ref);
  });

  test('la séance entre dans `seances` (une fois) et ses lignes dans `series`', () => {
    const c = historique();
    const ec = enCoursDe(brouillon([{ slug: 'squat_barre', series: [{ charge_kg: 120, reps: 5 }, { charge_kg: 120, reps: 5 }] }]));
    const e = Faits.creer().faitsDuJeu(c, SOIR, ec);
    expect(e.seances.length).toBe(c.seances.length + 1);
    expect(e.seances.filter((s) => s.id === 'cur')).toEqual([{ id: 'cur', debut: ec.seance.debut }]);
    expect(e.series.filter((x) => x.session_id === 'cur').map((x) => x.id)).toEqual(['cur-squat_barre-0', 'cur-squat_barre-1']);
  });

  test('⚠️ (a) le double compte : un cache qui porte déjà des séries de la séance — chaque série une fois', () => {
    const c = historique();
    cacheDeLaSeance().forEach((x) => c.series.push(x));
    const ec = enCoursDe(brouillon([{ slug: 'squat_barre', series: [{ charge_kg: 120, reps: 5 }, { charge_kg: 120, reps: 5 }] }]));
    const e = Faits.creer().faitsDuJeu(c, SOIR, ec);
    // La fixture porte bien trois séries de la séance dans le cache : sinon ce test ne prouverait rien.
    expect(c.series.filter((x) => x.session_id === 'cur').length).toBe(3);
    expect(e.series.filter((x) => x.session_id === 'cur').map((x) => x.id)).toEqual(['cur-squat_barre-0', 'cur-squat_barre-1']);
    const Jeu = require('../../v2/js/jeu.js');
    // Quadriceps : le squat de 140 (1), plus les deux squats de la séance — pas cinq ; fessiers et ischios : ½ par squat, 1 le soulevé.
    expect(Jeu.etatDuJeu(e).muscles.quadriceps.points).toBe(3);
    expect(Jeu.etatDuJeu(e).muscles.fessiers_ischios.points).toBe(2.5);
    // Et la séance déjà dans le cache (une correction) ne compte pas deux fois.
    c.seances.unshift({ id: 'cur', debut: ec.seance.debut, fin: null });
    const e2 = Faits.creer().faitsDuJeu(c, SOIR, ec);
    expect(e2.seances.filter((s) => s.id === 'cur').length).toBe(1);
    expect(e2.series.filter((x) => x.session_id === 'cur').length).toBe(2);
  });

  test('⚠️ (b) un cap rond gagné dans la séance en cours : le maximum l’inclut', () => {
    const c = historique();
    const f = Faits.creer();
    const ec = enCoursDe(brouillon([{ slug: 'squat_barre', series: [{ charge_kg: 180, reps: 1 }] }]));
    const e = f.faitsDuJeu(c, SOIR, ec);
    expect(e.maximums.filter((x) => x.slug === 'squat_barre')[0].charge).toBe(180);
    expect(e.maximums.slice(0, f.BARRES_DU_JEU.length).map((x) => x.slug)).toEqual(f.BARRES_DU_JEU);
    const Jeu = require('../../v2/js/jeu.js');
    expect(Jeu.etatDuJeu(e).succes.ids).toContain('cap-squat_barre-180');
    expect(Jeu.etatDuJeu(f.faitsDuJeu(c, SOIR)).succes.ids).not.toContain('cap-squat_barre-180');
  });

  test('⚠️ (c) une découverte gagnée dans la séance en cours, sans polluer les mémos de l’instance', () => {
    const c = historique();
    const f = Faits.creer();
    expect(f.compterExercices(c).faits).toBe(5);
    const ec = enCoursDe(brouillon([{ slug: 'crunch', series: [{ reps: 20 }] }]));
    expect(f.faitsDuJeu(c, SOIR, ec).exercicesFaits).toBe(6);
    // Le mémo des exercices faits et celui des séances ne voient jamais le corpus avec la séance.
    expect(f.compterExercices(c).faits).toBe(5);
    expect(f.faitsDuJeu(c, SOIR).exercicesFaits).toBe(5);
    expect(f.seancesAvecSeries(c).map((s) => s.id)).not.toContain('cur');
    expect(f.ceQueJeSais(c, SOIR, f.BARRES_DU_JEU)).toEqual(Faits.creer().ceQueJeSais(c, SOIR, f.BARRES_DU_JEU));
  });

  test('le journal reçoit les records de la séance (`journalDuJour`, ceux de la feuille), avec leur `set_id`', () => {
    const c = historique();
    const ec = enCoursDe(brouillon([{ slug: 'squat_barre', series: [{ charge_kg: 180, reps: 1 }, { charge_kg: 60, reps: 5 }] }]));
    const e = Faits.creer().faitsDuJeu(c, SOIR, ec);
    const lignes = e.journal.filter((l) => l.session_id === 'cur');
    // 180 × 1 (charge maximale, l'or) et 60 × 5 : UNE médaille par exercice et par séance (12/12/2026), le niveau le plus haut — le 60 × 5 n'en porte aucune.
    expect(Array.from(new Set(lignes.map((l) => l.set_id))).sort()).toEqual(['cur-squat_barre-0']);
    expect(lignes.every((l) => ec.lignes.some((x) => x.id === l.set_id))).toBe(true);
    expect(e.journal.length).toBe(Faits.creer().recordsDuJournal(c).length + lignes.length);
  });
});

// ── 182 — L'ÉTAT « AVANT » EXCLUT LA SÉANCE EN COURS (l'XP du groupe valait 0) ──
// Rechargée pendant la séance, l'app relit la séance et ses séries validées dans le cache : l'état « avant »
// les comptait déjà, et `Jeu.apport(avant, apres).xp` valait 0 (12 séries chacun, `xp: 0` publié, 28/10).
describe('182 — faitsDuJeu(c, aujourd’hui, null, idSeance) : l’état « avant » sans la séance en cours', () => {
  const Jeu = require('../../v2/js/jeu.js');
  // Une séance sans record, la première de sa semaine (celle du 5 au 11 octobre) : son XP est celui de la semaine
  // qu'elle active — celui que l'« avant » qui la contient déjà fait disparaître.
  function cacheRechargeeEnSeance() {
    const c = corpus([
      { debut: jourDe(10), series: [s('developpe_militaire_barre', 60, 5)] },
      { debut: jourDe(8), series: [s('squat_barre', 140, 10)] }
    ], []);
    const ec = enCoursDe(brouillon([{ slug: 'squat_barre', series: [{ charge_kg: 120, reps: 3 }, { charge_kg: 120, reps: 3 }] }]));
    // Ce que la relecture laisse dans le cache : la ligne de la séance et ses séries validées.
    c.seances.unshift({ id: 'cur', debut: ec.seance.debut, fin: null });
    ec.lignes.forEach((x) => c.series.push(x));
    const parSeance = c.seriesDe;
    c.seriesDe = (id) => (id === 'cur' ? ec.lignes : parSeance(id));
    return { c, ec };
  }
  test('⚠️ la cause : « avant » contient déjà la séance → apport nul ; sans elle → l’XP de la séance', () => {
    const { c, ec } = cacheRechargeeEnSeance();
    // La fixture porte bien la séance et ses séries dans le cache : sinon ce test ne prouverait rien.
    expect(c.seances.some((x) => x.id === 'cur')).toBe(true);
    expect(c.series.filter((x) => x.session_id === 'cur').length).toBe(2);
    const apres = Jeu.etatDuJeu(Faits.creer().faitsDuJeu(c, SOIR, ec));
    const avantFaux = Jeu.etatDuJeu(Faits.creer().faitsDuJeu(c, SOIR));
    expect(Jeu.apport(avantFaux, apres).xp).toBe(0);
    const avant = Jeu.etatDuJeu(Faits.creer().faitsDuJeu(c, SOIR, null, 'cur'));
    expect(Jeu.apport(avant, apres).xp).toBeGreaterThan(0);
  });
  test('l’apport est le même, la séance étant dans le cache ou non', () => {
    const { c, ec } = cacheRechargeeEnSeance();
    const propre = corpus([
      { debut: jourDe(10), series: [s('developpe_militaire_barre', 60, 5)] },
      { debut: jourDe(8), series: [s('squat_barre', 140, 10)] }
    ], []);
    const ref = Jeu.apport(Jeu.etatDuJeu(Faits.creer().faitsDuJeu(propre, SOIR)),
      Jeu.etatDuJeu(Faits.creer().faitsDuJeu(propre, SOIR, ec)));
    const apport = Jeu.apport(Jeu.etatDuJeu(Faits.creer().faitsDuJeu(c, SOIR, null, 'cur')),
      Jeu.etatDuJeu(Faits.creer().faitsDuJeu(c, SOIR, ec)));
    expect(apport).toEqual(ref);
    expect(ref.xp).toBeGreaterThan(0);
  });
  test('sans séance à exclure, ou une séance absente du cache : la sortie est identique', () => {
    const c = historique();
    const ref = Faits.creer().faitsDuJeu(c, SOIR);
    expect(Faits.creer().faitsDuJeu(c, SOIR, null, null)).toEqual(ref);
    expect(Faits.creer().faitsDuJeu(c, SOIR, null, 'absente')).toEqual(ref);
  });
});

describe('153 (D) — les caps de distance du jeu (JEU-V1 §5)', () => {
  const Jeu = require('../../v2/js/jeu.js');
  // La course (tapis compris), la nage et le vélo, en plus de la randonnée.
  const historique = () => corpus([
    { debut: jourDe(2), series: [s('randonnee', null, null, { duree_s: 7200, distance_m: 12000 })] },
    { debut: jourDe(1), series: [s('tapis_roulant', null, null, { duree_s: 3600, distance_m: 10200 }),
      s('natation', null, null, { duree_s: 2400, distance_m: 2000 }), s('cyclisme', null, null, { duree_s: 7200, distance_m: 49000 })] }
  ], []);
  test('faitsDuJeu porte la plus grande distance par sport ; le jeu en fait des succès (≥ la distance)', () => {
    const e = Faits.creer().faitsDuJeu(historique(), AUJ);
    expect(e.distances).toEqual({ course: 10200, nage: 2000, velo: 49000 });   // la randonnée n'est pas un sport de distance ; 49 km < 50
    const ids = Jeu.etatDuJeu(e).succes.ids;
    expect(ids).toEqual(expect.arrayContaining(['course-5', 'course-10', 'nage-1', 'nage-2']));
    ['course-semi', 'course-marathon', 'velo-50', 'velo-100'].forEach((id) => expect(ids).not.toContain(id));
  });
  test('les identifiants, les raretés, les libellés et l’ordre (après la grande sortie)', () => {
    const attendu = { 'course-5': ['commun', 'Premier 5 km de course'], 'course-10': ['rare', 'Premier 10 km de course'],
      'course-semi': ['exceptionnel', 'Premier semi de course'], 'course-marathon': ['majeur', 'Premier marathon'],
      'nage-1': ['commun', 'Premier 1 km de nage'], 'nage-2': ['rare', 'Premier 2 km de nage'],
      'velo-50': ['commun', 'Première sortie de 50 km à vélo'], 'velo-100': ['rare', 'Première sortie de 100 km à vélo'] };
    Object.keys(attendu).forEach((id) => {
      const d = Jeu.descriptionDuSucces(id);
      expect([id, d.categorie, d.rarete, d.libelle]).toEqual([id, 'distance', attendu[id][0], attendu[id][1]]);
    });
    const e = Faits.creer().faitsDuJeu(historique(), AUJ);
    e.distances = { course: 42195, nage: 2000, velo: 100000 };
    const ids = Jeu.etatDuJeu(e).succes.ids.filter((id) => /^(course|nage|velo)-/.test(id));
    expect(ids).toEqual(['course-5', 'course-10', 'course-semi', 'course-marathon', 'nage-1', 'nage-2', 'velo-50', 'velo-100']);
  });
  test('rando-sortie-20 est inchangé', () => {
    expect(Jeu.descriptionDuSucces('rando-sortie-20')).toMatchObject({ categorie: 'sortie', palier: 20, rarete: 'rare' });
  });
  test('une série qui n’est pas du travail (chauffe) ne compte pas dans la distance du sport', () => {
    expect(Modele.distancesMaxParSport([{ exercise_slug: 'natation', type_serie: 'echauffement', distance_m: 5000 },
      { exercise_slug: 'natation', type_serie: 'travail', distance_m: 900 }])).toEqual({ nage: 900 });
  });
});
