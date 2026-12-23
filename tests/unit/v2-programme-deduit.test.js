/** @jest-environment node */
//
// 60-3 — le programme déduit (QUESTIONNAIRE-COACH-V2 §5, ECRAN-SAISIE §7
// quindecies.7).
//
//   · `Routines.seancesQuiReviennent` rejoue les trois cas de
//     `cas-60-3-deduit.json` (trois profils aux séances inventées) À L'ÉGALITÉ STRICTE : c'est
//     le portage de `deduire()` (`deduit60b.py`) ;
//   · la règle est pure : ni horloge, ni ordre d'arrivée des séances, ni
//     mutation de ses entrées ;
//   · une routine déduite devient la structure de « En faire une routine »
//     (§7 quindecies.4) : chauffes puis séries de travail aux reps visées, le
//     repos par la même règle et son origine, jamais de charge.

const fs = require('fs');
const path = require('path');
const crypto = require('crypto');

require('../../v2/js/modele.js');
require('../../v2/js/semaine.js');
require('../../v2/js/palier.js');
require('../../v2/js/moteur.js');
require('../../v2/js/periode.js');
const R = require('../../v2/js/routines.js');

const CHEMIN = path.join(__dirname, 'fixtures/cas-60-3-deduit.json');
const F = JSON.parse(fs.readFileSync(CHEMIN, 'utf8'));

// Une séance du fichier, à la forme des faits (`faits.js`) : des séries
// `{ rang, exercise_slug, type_serie, reps }`.
const seancesDe = (c) => c.seances.map((s) => ({
  id: s.id, debut: s.debut, titre: s.titre,
  series: s.series.map((x) => ({ rang: x[0], exercise_slug: x[1], type_serie: x[2], reps: x[3] }))
}));

describe('le fichier de cas', () => {
  test('son empreinte : personne ne le change sans le dire', () => {
    const brut = fs.readFileSync(CHEMIN);
    expect(brut.length).toBe(77270);
    // 23/12/2026 — le dépôt est public : dates, titres, reps et identifiants inventés, sur la même structure de semaines. Les groupes
    // trouvés (leur nombre, leur taille, leur ordre, leurs cases) sont ceux d'avant, que la référence `deduit60c.py` avait donnés.
    expect(crypto.createHash('sha256').update(brut).digest('hex'))
      .toBe('229e57f20f8a02f8fa552f59cecb64fdab798a9303e90f40d9b9086a7913b92b');
    expect(F.reference).toBe('deduit60c.py');
    expect(F.cas.map((c) => c.profil)).toEqual(['profil_a', 'profil_b', 'profil_c']);
  });

  // 60-7c (09/10/2026) : à égalité de séances, la dernière séance la plus RÉCENTE d'abord. Sur les profils a et b — là où l'ancien ordre (la plus ancienne d'abord) donnait l'inverse.
  test('60-7c — à égalité de séances, la dernière séance la plus récente d’abord : profils a et b', () => {
    const cas = (profil) => F.cas.filter((c) => c.profil === profil)[0];
    expect(cas('profil_b').attendu.map((r) => [r.nom, r.fois, r.derniere])).toEqual([
      ['JAMBES A', 15, '2025-07-27'], ['DOS A', 6, '2025-06-22'], ['DOS B', 5, '2025-07-15'], ['JAMBES B', 5, '2025-07-01']]);
    expect(cas('profil_a').attendu.map((r) => r.fois)).toEqual([5, 4, 4]);
    expect(cas('profil_a').attendu.map((r) => r.derniere)).toEqual(['2025-03-20', '2025-04-17', '2025-04-12']);
    F.cas.forEach((c) => {
      for (let i = 1; i < c.attendu.length; i++) {
        const a = c.attendu[i - 1], b = c.attendu[i];
        expect(a.fois > b.fois || (a.fois === b.fois && a.derniere >= b.derniere)).toBe(true);
      }
    });
  });

  // 60-3b — LA RÉFÉRENCE, oubliée du prompt 60-3 : `deduit60b.py`, rangée à côté du fichier de cas. Une trace,
  // pas un test à lancer : elle lit `catalogue.json` et `seances12s.json`, qui ne sont pas au dépôt. Son
  // empreinte est celle du fichier reçu de Claude.ai, comme celle du fichier de cas.
  test('la référence deduit60b.py est celle reçue de Claude.ai', () => {
    const brut = fs.readFileSync(path.join(__dirname, 'fixtures/deduit60b.py'));
    expect(brut.length).toBe(6687);
    expect(crypto.createHash('sha256').update(brut).digest('hex'))
      .toBe('286d086b61951fd1d08ca53bc5afa48c5340af80de6f4495909def17e7b7088d');
  });
});

describe('seancesQuiReviennent — les cas, à l’égalité stricte', () => {
  F.cas.forEach((c) => {
    test(c.profil + ' : ' + c.attendu.map((r) => r.nom).join(' · '), () => {
      expect(R.seancesQuiReviennent(seancesDe(c), c.mesures)).toStrictEqual(c.attendu);
    });
  });
});

describe('seancesQuiReviennent — une règle pure', () => {
  const profilA = F.cas[0];

  test('l’horloge n’y entre pas : la fenêtre finit à la dernière séance', () => {
    const avant = R.seancesQuiReviennent(seancesDe(profilA), profilA.mesures);
    jest.useFakeTimers().setSystemTime(new Date('2030-01-01T12:00:00Z'));
    try {
      expect(R.seancesQuiReviennent(seancesDe(profilA), profilA.mesures)).toStrictEqual(avant);
    } finally { jest.useRealTimers(); }
  });

  test('l’ordre d’arrivée des séances ne change rien (le cache les range de la plus récente à la plus ancienne)', () => {
    F.cas.forEach((c) => {
      expect(R.seancesQuiReviennent(seancesDe(c).reverse(), c.mesures)).toStrictEqual(c.attendu);
    });
  });

  test('ses entrées ne sont pas modifiées', () => {
    const entree = seancesDe(profilA);
    const copie = JSON.parse(JSON.stringify(entree));
    R.seancesQuiReviennent(entree, profilA.mesures);
    expect(entree).toEqual(copie);
  });

  test('rien en base, ou rien qui revient : une liste vide', () => {
    expect(R.seancesQuiReviennent([], {})).toEqual([]);
    expect(R.seancesQuiReviennent(null, null)).toEqual([]);
    const une = seancesDe(profilA).slice(0, 3);
    expect(R.seancesQuiReviennent(une, profilA.mesures)).toEqual([]);
  });

  test('une séance d’un seul exercice, ou de cardio, ne compte pas', () => {
    const mesures = { a: 'charge_reps', b: 'charge_reps', tapis: 'distance_temps' };
    const seance = (j, series) => ({ debut: '2026-09-0' + j + 'T10:00:00Z', titre: 'X',
      series: series.map((s, i) => ({ rang: i + 1, exercise_slug: s, type_serie: 'travail', reps: 10 })) });
    const seules = [1, 2, 3, 4, 5].map((j) => seance(j, ['a', 'a', 'tapis']));
    expect(R.seancesQuiReviennent(seules, mesures)).toEqual([]);
    const paires = [1, 2, 3, 4].map((j) => seance(j, ['a', 'b']));
    expect(R.seancesQuiReviennent(paires, mesures).map((r) => r.fois)).toEqual([4]);
  });

  test('une chauffe seule ne signe pas une séance', () => {
    const mesures = { a: 'charge_reps', b: 'charge_reps' };
    const seance = (j) => ({ debut: '2026-09-0' + j + 'T10:00:00Z', titre: 'X', series: [
      { rang: 1, exercise_slug: 'a', type_serie: 'travail', reps: 5 },
      { rang: 2, exercise_slug: 'b', type_serie: 'echauffement', reps: 5 }] });
    expect(R.seancesQuiReviennent([1, 2, 3, 4].map(seance), mesures)).toEqual([]);
  });

  test('deux routines au même nom — à la casse près — deviennent « A » et « B » dans l’ordre d’affichage', () => {
    const mesures = { a: 'charge_reps', b: 'charge_reps', c: 'charge_reps', d: 'charge_reps' };
    const seance = (jour, titre, exos) => ({ debut: '2026-09-' + jour + 'T10:00:00Z', titre: titre,
      series: exos.map((s, i) => ({ rang: i + 1, exercise_slug: s, type_serie: 'travail', reps: 8 })) });
    const liste = [
      seance('01', 'Push', ['a', 'b']), seance('02', 'Push', ['a', 'b']),
      seance('03', 'Push', ['a', 'b']), seance('04', 'Push', ['a', 'b']),
      seance('05', 'push', ['c', 'd']), seance('06', 'push', ['c', 'd']),
      seance('07', 'push', ['c', 'd']), seance('08', 'push', ['c', 'd']), seance('09', 'push', ['c', 'd'])
    ];
    // 5 séances d'abord : « push A » ; puis la routine de 4 séances : « Push B ».
    expect(R.seancesQuiReviennent(liste, mesures).map((r) => r.nom)).toEqual(['push A', 'Push B']);
  });

  test('des séances sans titre (une séance libre de l’app) : « Routine », et « A », « B » s’il y en a deux', () => {
    const mesures = { a: 'charge_reps', b: 'charge_reps', c: 'charge_reps', d: 'charge_reps' };
    const seance = (jour, exos) => ({ debut: '2026-09-' + jour + 'T10:00:00Z', titre: null,
      series: exos.map((s, i) => ({ rang: i + 1, exercise_slug: s, type_serie: 'travail', reps: 8 })) });
    const deux = ['01', '02', '03', '04'].map((j) => seance(j, ['a', 'b']))
      .concat(['05', '06', '07', '08', '09'].map((j) => seance(j, ['c', 'd'])));
    expect(R.seancesQuiReviennent(deux, mesures).map((r) => r.nom)).toEqual(['Routine A', 'Routine B']);
    expect(R.seancesQuiReviennent(deux.slice(0, 4), mesures).map((r) => r.nom)).toEqual(['Routine']);
  });
});

// ═══ LES BORNES DU §5, AU MOT PRÈS (revue adverse, constat #11) ════════════
// Les trois cas ne départagent pas ces bornes (aucun Jaccard à 0,35 juste,
// aucun groupe à 28 jours juste, aucune séance au 84ᵉ jour) : ces tests figent
// le TEXTE de QUESTIONNAIRE §5. Jours du calendrier local, à midi.
describe('seancesQuiReviennent — les bornes du §5', () => {
  const FIN = new Date(2026, 8, 30, 12);   // la dernière séance : le 30/09, midi local
  const jour = (avant) => new Date(FIN.getFullYear(), FIN.getMonth(), FIN.getDate() - avant, 12).toISOString();
  const seance = (avant, series, titre) => ({ debut: jour(avant), titre: titre || 'T',
    series: series.map((x, i) => ({ rang: i + 1, exercise_slug: x[0], type_serie: x[1] || 'travail', reps: 8 })) });
  const mesures = new Proxy({}, { get: () => 'charge_reps' });
  const exos = (prefixe, n) => Array.from({ length: n }, (_, i) => [prefixe + String(i).padStart(2, '0')]);

  test('« s’il atteint 0,35 » : un Jaccard de 0,35 JUSTE rejoint le groupe', () => {
    // S1 : 13 exercices (e×7, f×6) ; S2 : e×7 et g×7 — 7 en commun sur 20 = 0,35.
    const S1 = exos('e', 7).concat(exos('f', 6)), S2 = exos('e', 7).concat(exos('g', 7));
    const liste = [seance(9, S1), seance(6, S2), seance(3, S1), seance(0, S1)];
    expect(R.seancesQuiReviennent(liste, mesures).map((r) => r.fois)).toEqual([4]);
  });

  test('« plus de 28 jours » : 28 jours juste, cochée ; 29, décochée', () => {
    const A = [['a1'], ['a2']], B = [['b1'], ['b2']];
    const avec = (ecart) => [ecart + 30, ecart + 20, ecart + 10, ecart].map((j) => seance(j, A, 'A'))
      .concat([30, 20, 10, 0].map((j) => seance(j, B, 'B')));
    expect(R.seancesQuiReviennent(avec(28), mesures).filter((r) => r.nom === 'A')[0].cochee).toBe(true);
    expect(R.seancesQuiReviennent(avec(29), mesures).filter((r) => r.nom === 'A')[0].cochee).toBe(false);
  });

  test('« les 84 jours qui finissent à la dernière séance » : le jour −83 compte, le jour −84 non', () => {
    const X = [['x1'], ['x2']];
    const avec = (premier) => [premier, 60, 30, 0].map((j) => seance(j, X));
    expect(R.seancesQuiReviennent(avec(83), mesures).map((r) => r.fois)).toEqual([4]);
    expect(R.seancesQuiReviennent(avec(84), mesures)).toEqual([]);
  });

  test('« une série de travail ou d’échec » : un exercice fait seulement en échec signe la séance, et compte ses séries', () => {
    const liste = [9, 6, 3, 0].map((j) => seance(j, [['a'], ['b', 'echec']]));
    const r = R.seancesQuiReviennent(liste, mesures);
    expect(r.map((x) => x.exercices.map((e) => [e.exercise_slug, e.series]))).toEqual([[['a', 1], ['b', 1]]]);
  });

  test('« égalité : par slug » : deux positions médianes égales se rangent par slug', () => {
    // y-… et a-… alternent en tête : leurs médianes sont égales.
    const un = [['y-ex'], ['a-ex'], ['m-ex']], deux = [['a-ex'], ['y-ex'], ['m-ex']];
    const liste = [seance(9, un), seance(6, deux), seance(3, un), seance(0, deux)];
    expect(R.seancesQuiReviennent(liste, mesures)[0].exercices.map((e) => e.exercise_slug)).toEqual(['a-ex', 'y-ex', 'm-ex']);
  });
});

// ═══ 60-5 : LA RÉFÉRENCE FAIT FOI ══════════════════════════════════════════
// Deux écarts entre le portage et `deduit60b.py`, relevés par un rejeu de 6 000 jeux aléatoires (#387) :
//   · la médiane des reps ne lit que les séries qui ont AU MOINS UNE répétition (`if x['reps']`) — un échec à
//     0 rep compte comme série, pas comme « 0 reps » ;
//   · l'entrée est triée par date PUIS identifiant : deux séances au même instant ne dépendent plus de l'ordre
//     d'arrivée.
describe('seancesQuiReviennent — la référence fait foi (60-5)', () => {
  const mesures = { a: 'charge_reps', b: 'charge_reps' };
  const seance = (j, series) => ({ id: 's' + j, debut: '2026-09-0' + j + 'T10:00:00Z', titre: 'X',
    series: series.map((x, i) => ({ rang: i + 1, exercise_slug: x[0], type_serie: x[1], reps: x[2] })) });
  const cinq = (series) => [1, 2, 3, 4, 5].map((j) => seance(j, series));
  const exo = (r, slug) => r[0].exercices.filter((e) => e.exercise_slug === slug)[0];

  test('un échec à 0 rep compte comme série et ne fait pas la médiane des reps', () => {
    // a : une série de travail à 10 reps, puis deux échecs à 0 rep — par séance. Avec les 0 dans la médiane des
    // reps, 10 valeurs sur 15 sont des 0 : la médiane serait 0.
    const r = R.seancesQuiReviennent(
      cinq([['a', 'travail', 10], ['a', 'echec', 0], ['a', 'echec', 0], ['b', 'travail', 8]]), mesures);
    expect(r).toHaveLength(1);
    expect(exo(r, 'a')).toEqual({ exercise_slug: 'a', series: 3, reps: 10, chauffes: 0 });   // 3 séries, 10 reps
    expect(exo(r, 'b')).toEqual({ exercise_slug: 'b', series: 1, reps: 8, chauffes: 0 });
  });

  test('un exercice dont aucune série n’a de répétition : ses séries comptent, ses reps sont nulles', () => {
    const r = R.seancesQuiReviennent(
      cinq([['a', 'travail', 10], ['b', 'echec', 0], ['b', 'echec', '0'], ['b', 'echec', null]]), mesures);
    expect(exo(r, 'b')).toEqual({ exercise_slug: 'b', series: 3, reps: null, chauffes: 0 });
    expect(exo(r, 'a').reps).toBe(10);
  });

  // Le plus petit jeu trouvé par le rejeu (jeu 1373, minimisé) : deux séances au MÊME instant (…-003 et …-005),
  // arrivées dans l'ordre 005, 003. La référence les trie par identifiant (003, 005) et rend une routine ;
  // le portage d'avant, qui gardait l'ordre d'arrivée, n'en rendait aucune — et l'inverse dans l'autre sens.
  const T = (id, debut, titre, series) => ({ id: id, debut: debut, titre: titre,
    series: series.map((x, i) => ({ rang: i + 1, exercise_slug: x[0], type_serie: x[1] || 'travail', reps: null })) });
  const EGALITE = [
    T('c1373-000', '2026-02-12T09:17:00+00:00', 'B', [['e1'], ['e2']]),
    T('c1373-005', '2026-01-07T13:37:19+00:00', 'A', [['e4'], ['e1'], ['e2'], ['e6']]),
    T('c1373-003', '2026-01-07T13:37:19+00:00', 'A', [['e4'], ['e2']]),
    T('c1373-004', '2026-01-01T17:10:00+00:00', 'A', [['e1'], ['e2', 'echec'], ['e3'], ['e4'], ['e5']])
  ];
  const MESURES_EGALITE = { e1: 'charge_reps', e2: 'charge_reps', e3: 'reps', e4: 'charge_reps', e5: 'charge_reps', e6: 'charge_reps' };
  // La sortie de `deduit60b.py` sur ce jeu (rejouée avec la référence, les deux ordres d'arrivée).
  const ATTENDU_EGALITE = [{ nom: 'A', fois: 4, derniere: '2026-02-12', cochee: true, exercices: [
    { exercise_slug: 'e1', series: 1, reps: null, chauffes: 0 },
    { exercise_slug: 'e4', series: 1, reps: null, chauffes: 0 },
    { exercise_slug: 'e2', series: 1, reps: null, chauffes: 0 }] }];

  test('deux séances au même instant : le même résultat dans les deux ordres d’arrivée, celui de la référence', () => {
    const copie = () => JSON.parse(JSON.stringify(EGALITE));
    expect(R.seancesQuiReviennent(copie(), MESURES_EGALITE)).toStrictEqual(ATTENDU_EGALITE);
    expect(R.seancesQuiReviennent(copie().reverse(), MESURES_EGALITE)).toStrictEqual(ATTENDU_EGALITE);
  });

  test('l’identifiant ne départage que des séances au même instant : la date reste première', () => {
    // 'z' est plus ancienne que 'a' : la date l'emporte sur l'identifiant.
    const x = [T('z', '2026-01-01T10:00:00Z', 'T', [['e1'], ['e2']]), T('a', '2026-01-02T10:00:00Z', 'T', [['e1'], ['e2']]),
               T('b', '2026-01-03T10:00:00Z', 'T', [['e1'], ['e2']]), T('c', '2026-01-04T10:00:00Z', 'T', [['e1'], ['e2']])];
    const attendu = R.seancesQuiReviennent(x, MESURES_EGALITE);
    expect(attendu.map((r) => r.derniere)).toEqual(['2026-01-04']);
    expect(R.seancesQuiReviennent(x.slice().reverse(), MESURES_EGALITE)).toStrictEqual(attendu);
  });

  test('une séance sans identifiant ne casse pas le tri (les faits en portent toujours un)', () => {
    const sans = EGALITE.map((s) => ({ debut: s.debut, titre: s.titre, series: s.series }));
    expect(() => R.seancesQuiReviennent(sans, MESURES_EGALITE)).not.toThrow();
  });
});

// ═══ LA STRUCTURE : celle de « En faire une routine » ══════════════════════
describe('routineDeduite — la structure de « En faire une routine »', () => {
  const CATALOGUE = [
    { slug: 'squat_barre', nom: 'Squat', mesure: 'charge_reps', equipement: 'barre',
      muscles_primaires: ['quadriceps', 'fessiers'], muscles_secondaires: ['ischios'] },
    { slug: 'presse', nom: 'Presse', mesure: 'charge_reps',
      muscles_primaires: ['quadriceps', 'fessiers'], muscles_secondaires: ['ischios'] },
    { slug: 'extension_jambes', nom: 'Leg extension', mesure: 'charge_reps',
      muscles_primaires: ['quadriceps'], muscles_secondaires: [] }
  ];
  const DEDUITE = { nom: 'Jambes', fois: 6, derniere: '2026-09-01', cochee: true, exercices: [
    { exercise_slug: 'squat_barre', series: 3, reps: 5, chauffes: 2 },
    { exercise_slug: 'presse', series: 3, reps: 12, chauffes: 0 },
    { exercise_slug: 'extension_jambes', series: 2, reps: 15, chauffes: 0 }
  ] };

  test('chauffes puis séries de travail, aux reps visées ; un exercice, un bloc ; jamais de charge', () => {
    const r = R.routineDeduite(DEDUITE, { exercices: CATALOGUE, routines: [], existants: [] });
    expect(r.nom).toBe('Jambes');
    expect(r.exercices.map((e) => e.exercise_slug)).toEqual(['squat_barre', 'presse', 'extension_jambes']);
    expect(r.exercices.every((e) => e.groupe_superset === null)).toBe(true);
    expect(r.exercices[0].series.map((s) => [s.type_serie, s.reps_visees]))
      .toEqual([['echauffement', null], ['echauffement', null], ['travail', 5], ['travail', 5], ['travail', 5]]);
    expect(r.exercices[1].series.map((s) => [s.type_serie, s.reps_visees]))
      .toEqual([['travail', 12], ['travail', 12], ['travail', 12]]);
    expect(JSON.stringify(r)).not.toMatch(/charge/);
  });

  test('le repos : la même règle que « En faire une routine », avec son origine', () => {
    const routines = [{ nom: 'Bas du corps', modifiee_a: '2026-08-01T10:00:00Z',
      exercices: [{ exercise_slug: 'presse', repos_cible_s: 150 }] }];
    const r = R.routineDeduite(DEDUITE, { exercices: CATALOGUE, routines: routines, existants: [] });
    expect(r.exercices.map((e) => [e.repos_cible_s, e.repos_origine])).toEqual([
      // 20/11/2026 (MOTEUR §9.52) : squat à la barre, 5 reps + garde 2 = P 7 → 2:30 ; leg extension, 15 reps → P 17 → 1:30.
      [150, 'par défaut'], [150, 'Bas du corps'], [90, 'par défaut']]);
    // La même que `routineDepuisSeance` sur la même structure : pas une seconde règle.
    const lignes = [];
    DEDUITE.exercices.forEach((e) => {
      for (let k = 0; k < e.chauffes; k++) lignes.push({ exercise_slug: e.exercise_slug, rang: lignes.length + 1, type_serie: 'echauffement', reps: null });
      for (let k = 0; k < e.series; k++) lignes.push({ exercise_slug: e.exercise_slug, rang: lignes.length + 1, type_serie: 'travail', reps: e.reps });
    });
    expect(r).toEqual(R.routineDepuisSeance(lignes, { titre: 'Jambes', exercices: CATALOGUE, routines: routines, existants: [] }));
  });

  test('le nom est rendu unique par les noms déjà pris', () => {
    const r = R.routineDeduite(DEDUITE, { exercices: CATALOGUE, routines: [], existants: ['jambes', 'Jambes (2)'] });
    expect(r.nom).toBe('Jambes (3)');
  });

  test('les trois cas se transforment sans perdre un exercice ni une série', () => {
    F.cas.forEach((c) => {
      c.attendu.forEach((d) => {
        const r = R.routineDeduite(d, { exercices: [], routines: [], existants: [] });
        expect(r.exercices.map((e) => e.exercise_slug)).toEqual(d.exercices.map((e) => e.exercise_slug));
        r.exercices.forEach((e, i) => {
          const voulu = d.exercices[i];
          expect(e.series.filter((s) => s.type_serie === 'echauffement').length).toBe(voulu.chauffes);
          expect(e.series.filter((s) => s.type_serie !== 'echauffement').map((s) => s.reps_visees))
            .toEqual(Array(voulu.series).fill(voulu.reps));
        });
      });
    });
  });
});

// ═══ LES FAITS : `faits.js` assemble, la règle décide ══════════════════════
describe('Faits.programmeDeduit — les faits de la règle viennent du module des faits', () => {
  require('../../v2/js/bilan.js');
  require('../../v2/js/seance.js');
  const Faits = require('../../v2/js/faits.js');

  // Le corpus de l'app : les séances de la plus récente à la plus ancienne,
  // les séries à plat (`sets`), le catalogue indexé.
  const corpusDe = (c) => {
    const seances = c.seances.map((s) => ({ id: s.id, debut: s.debut, fin: null, titre: s.titre })).reverse();
    const series = [];
    c.seances.forEach((s) => s.series.forEach((x, k) => series.push({
      id: s.id + '-' + k, session_id: s.id, rang: x[0], exercise_slug: x[1], type_serie: x[2], reps: x[3], charge_kg: 50 })));
    const index = {};
    Object.keys(c.mesures).forEach((slug) => { index[slug] = { slug, nom: slug, mesure: c.mesures[slug] }; });
    return { seances, series, exercices: Object.values(index),
      seriesDe: (id) => series.filter((x) => x.session_id === id), catalogue: () => index, journal: [] };
  };

  F.cas.forEach((c) => {
    test(c.profil + ' : les séances du cache, leur titre et la mesure du catalogue rendent les routines attendues', () => {
      expect(Faits.creer().programmeDeduit(corpusDe(c))).toStrictEqual(c.attendu);
    });
  });

  test('un exercice absent du catalogue ne signe rien (sa mesure est inconnue)', () => {
    const c = corpusDe(F.cas[0]);
    expect(Faits.creer().programmeDeduit(Object.assign({}, c, { catalogue: () => ({}) }))).toEqual([]);
  });
});

// ══ 266 — LE SUPERSET QUE LA PERSONNE FAIT DÉJÀ (QUESTIONNAIRE §5 quater.5) ══════════════════════════════════════════
describe('266 — supersetsHabituels : deux isolations enchaînées, assez souvent', () => {
  const fiche = (prim, sec) => ({ muscles_primaires: prim, muscles_secondaires: sec || [], muscles_stabilisateurs: [], mesure: 'charge_reps' });
  const CATALOGUE = {
    dc: fiche(['pectoraux'], ['triceps', 'deltoide_anterieur']),
    pull: fiche(['pectoraux'], ['triceps', 'grand_dorsal']),
    curl: fiche(['biceps']), ext: fiche(['triceps']), curl2: fiche(['biceps']),
  };
  const MESURES = { dc: 'charge_reps', pull: 'charge_reps', curl: 'charge_reps', ext: 'charge_reps', curl2: 'charge_reps' };
  // `chaine[i]` : la séance i enchaîne-t-elle `a` et `b` ? (même `groupe_superset`) ; sinon deux blocs (`null`).
  const histoire = (chaine, a, b) => chaine.map((enchaine, i) => {
    const jour = new Date(Date.UTC(2026, 8, 1 + i * 3, 9));
    let rang = 0;
    const serie = (slug, g) => [1, 2, 3].map(() => ({ rang: ++rang, exercise_slug: slug, type_serie: 'travail', reps: 10, groupe_superset: g }));
    return { id: 's' + i, debut: jour.toISOString(), titre: 'Push',
      series: [].concat(serie('dc', null), serie(a, enchaine ? 1 : null), serie(b, enchaine ? 1 : null)) };
  });
  const sort = (chaine, a, b, cat) => R.seancesQuiReviennent(histoire(chaine, a, b), MESURES, cat === undefined ? CATALOGUE : cat)[0];
  const slugs = (r) => r.exercices.map((x) => x.exercise_slug);

  test('curl et extension triceps enchaînés 4 fois sur 7 : gardés, contigus, avec leur compte', () => {
    const r = sort([1, 1, 1, 1, 0, 0, 0].map(Boolean), 'curl', 'ext');
    const l = r.exercices;
    const i = slugs(r).indexOf('curl');
    expect(slugs(r)[i + 1]).toBe('ext');
    expect(l[i].groupe_superset).toBe(1);
    expect(l[i + 1].groupe_superset).toBe(1);
    expect(l[i].superset_habituel).toEqual({ n: 4, m: 7 });
    expect(l[i + 1].superset_habituel).toEqual({ n: 4, m: 7 });
    const dc = l[slugs(r).indexOf('dc')];
    expect(dc.groupe_superset).toBeUndefined();
    expect(dc.superset_habituel).toBeUndefined();
  });

  test('4 fois sur 9 : pas la moitié des 8 dernières (la fenêtre est de 8 séances)', () => {
    const r = sort([0, 1, 1, 1, 1, 0, 0, 0, 0].map(Boolean), 'curl', 'ext');
    expect(r.exercices.some((x) => x.superset_habituel)).toBe(false);
  });

  test('3 fois sur 4 : sous le seuil des 4 séances', () => {
    const r = sort([1, 1, 1, 0].map(Boolean), 'curl', 'ext');
    expect(r.exercices.some((x) => x.superset_habituel)).toBe(false);
  });

  test('couché + pull-over 5 fois sur 5 : des polyarticulaires ne sont jamais un superset habituel', () => {
    const r = sort([1, 1, 1, 1, 1].map(Boolean), 'dc', 'pull');
    expect(r.exercices.some((x) => x.superset_habituel)).toBe(false);
  });

  test('deux isolations du même muscle principal 5 fois sur 5 : non', () => {
    const r = sort([1, 1, 1, 1, 1].map(Boolean), 'curl', 'curl2');
    expect(r.exercices.some((x) => x.superset_habituel)).toBe(false);
  });

  test('sans le 3e argument, la sortie est celle d’avant : aucune clé de superset, même enchaînés 7 fois sur 7', () => {
    const r = R.seancesQuiReviennent(histoire([1, 1, 1, 1, 1, 1, 1].map(Boolean), 'curl', 'ext'), MESURES)[0];
    expect(r.exercices.some((x) => 'groupe_superset' in x || 'superset_habituel' in x)).toBe(false);
  });

  test('une paire enchaînée dans la routine déduite s’écrit en superset (`routineDeduite`)', () => {
    const r = sort([1, 1, 1, 1, 1, 0, 0].map(Boolean), 'curl', 'ext');
    const st = R.routineDeduite(Object.assign({}, r, { exercices: r.exercices.map((x) => Object.assign({ chauffes: 0 }, x)) }), {});
    const g = st.exercices.filter((x) => x.groupe_superset !== null && x.groupe_superset !== undefined);
    expect(g.map((x) => x.exercise_slug)).toEqual(['curl', 'ext']);
  });
});
