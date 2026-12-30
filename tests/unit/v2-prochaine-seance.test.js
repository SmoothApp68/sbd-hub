/** @jest-environment jsdom */
// 30/12/2026 — LA PROCHAINE SÉANCE : la première qui reste à faire dans le tour (v2-atelier/specs/deltas/2026-12-30-prochaine-seance-le-tour.md).
['modele', 'palier', 'semaine', 'moteur', 'profil', 'seance', 'poids', 'faits', 'routines', 'generateur', 'equilibres', 'retenu'].forEach((m) => require('../../v2/js/' + m + '.js'));
const R = window.THRoutines, F = window.THFaits, Retenu = window.THRetenu;

const suite = (texte, n) => 'ABCDEFG'[R.prochaineDuTour(n || 5, texte.split('').map((k) => k.charCodeAt(0) - 65))];
const programme = (lettres, plus) => lettres.split('').map((k, i) => Object.assign({ id: k, nom: k, rang: i, dossier: 'P', archivee_a: null, exercices: [] }, plus));
// `jours` : le jour du mois de juin 2026 (le 1er est un lundi).
const faites = (texte, jours) => texte.split('').map((k, i) => ({ id: 's' + i, routine_id: k, statut: 'terminee', debut: new Date(2026, 5, jours[i], 18).toISOString() }));

describe('le tour', () => {
  test('⚠️ DISCRIMINANT — E avant D : le tour est fini, on repart sur A, jamais E qui vient d’être faite', () => {
    expect(suite('ABCDEABCED')).toBe('A');
    expect(suite('ABCED')).toBe('A');
    expect(suite('ABCACB', 3)).toBe('A');
  });
  test('dans l’ordre, rien ne change', () => {
    [3, 4, 5, 6].forEach((n) => {
      const h = [];
      for (let i = 0; i < 4 * n; i++) { expect(R.prochaineDuTour(n, h)).toBe(i % n); h.push(i % n); }
    });
    expect(R.prochaineDuTour(1, [0, 0])).toBe(0);
  });
  test.each([['ABD', 'C'], ['ABDC', 'E'], ['ABCE', 'D'], ['B', 'C'], ['AA', 'B'], ['ABEDC', 'A']])('%s : la première qui reste, %s', (h, x) => expect(suite(h)).toBe(x));
  test('⚠️ un tour neuf commencé : la séance laissée n’est pas à rattraper, et un second oubli ne retient personne', () => {
    expect(suite('ABCDEABCEA')).toBe('B');
    expect(suite('ABCDEABCEABCE')).toBe('A');
    expect(suite('ABCDEB')).toBe('A');
    expect(suite('ABCDEBA')).toBe('C');
    expect(suite('ABCDEABCEADBC')).toBe('E');   // D faite dans le tour neuf : elle n'y est plus à faire
    expect(suite('BDECA')).toBe('B');            // A, la dernière qui restait, ouvre le tour suivant
    expect(suite('BCDEBCDEB')).toBe('C');   // A n'est jamais faite : elle n'est pas redemandée après chaque séance
  });
  test('commencer au milieu : le premier tour part de là', () => {
    expect(suite('C')).toBe('D');
    expect(suite('CDE')).toBe('A');
    expect(suite('CDEAB')).toBe('C');
  });
  test('⚠️ jamais bloquée : quelle que soit la suite, une séance du programme, et jamais celle qu’on vient de finir (à deux séances ou plus)', () => {
    let g = 5;
    const al = (n) => { g = (g * 1103515245 + 12345) % 2147483648; return Math.floor(g / 65536) % n; };
    for (let q = 0; q < 3000; q++) {
      const n = 2 + q % 6, h = Array.from({ length: 1 + al(25) }, () => al(n)), p = R.prochaineDuTour(n, h);
      expect(p >= 0 && p < n && p !== h[h.length - 1]).toBe(true);
    }
  });
  test('une séance ajoutée au programme prend son rang ; une séance retirée n’a plus de place', () => {
    const h = faites('ABCD', [1, 2, 4, 5]);
    expect(R.routineSuivante(programme('ABCDE'), h, ['P']).routine.id).toBe('E');
    expect(R.routineSuivante(programme('ABD'), h, ['P']).routine.id).toBe('A');
  });
});

describe('une séance à peine commencée n’a pas pris sa place', () => {
  const PREVU = [{ slug: 'squat', n: 3 }, { slug: 'curl', n: 2 }];
  const serie = (slug, type, reps) => ({ exercise_slug: slug, type_serie: type || 'travail', reps: reps === undefined ? 8 : reps, charge_kg: 50, validee_a: 'x' });
  const lues = (series, plus) => {
    const seances = [Object.assign({ id: 's', routine_id: 'C', debut: '2026-06-01T10:00:00Z', statut: 'terminee', prevu: PREVU, gestes: null }, plus)];
    const cat = { squat: { slug: 'squat' }, curl: { slug: 'curl' } };
    return F.creer().seancesTenues({ seances, series, seriesDe: () => series, catalogue: () => cat }).length;
  };
  test('⚠️ DISCRIMINANT — une série sur trois, ou des chauffes seules : elle reste à faire', () => {
    expect(lues([serie('squat')])).toBe(0);
    expect(lues([serie('squat', 'echauffement'), serie('squat', 'echauffement')])).toBe(0);
    expect(lues([serie('squat'), serie('squat'), serie('squat', 'travail', 0)])).toBe(0);   // 0 rep n'est pas du travail fait
  });
  test('un exercice fini, ou autant de séries que le premier : elle est faite', () => {
    expect(lues([serie('curl'), serie('curl')])).toBe(1);
    expect(lues([serie('squat'), serie('squat'), serie('curl')])).toBe(1);
  });
  test('dans le doute, elle est faite : sans `prevu`, sans séries lues, avec « J’ai peu de temps »', () => {
    expect(lues([serie('squat')], { prevu: null })).toBe(1);
    expect(lues([])).toBe(1);
    expect(lues([serie('squat')], { gestes: [{ geste: 'raccourci', retires: ['curl'] }] })).toBe(1);
  });
});

describe('le début de semaine', () => {
  // Cinq semaines de quatre séances sur cinq : E reste, il repart sur A.
  const H = 'ABCDABCDABCDABCDABCD', J = [0, 1, 2, 3, 4].flatMap((w) => [1, 2, 4, 5].map((j) => w * 7 + j));
  const marques = (rts, h, oubli) => R.marquesDuDebutDeSemaine(rts, h, oubli);
  const suivante = (rts, h, jour, oubli) => R.routineSuivante(rts, h, ['P'], null, { jour, marques: () => marques(rts, h, oubli) }).routine.id;
  test('⚠️ DISCRIMINANT — quatre lundis repartis sur A : le lundi, A ; le reste de la semaine, le tour', () => {
    const rts = programme('ABCDE'), h = faites(H, J);
    expect(marques(rts, h)).toEqual(['+', '+', '+', '+']);
    expect(suivante(rts, h, '2026-07-06')).toBe('A');
    expect(suivante(rts, h, '2026-07-04')).toBe('E');
    expect(suivante(rts, h.slice(0, 16), '2026-06-29')).toBe('E');   // trois fois : pas encore
    expect(suivante(rts, h.concat(faites('A', [36])), '2026-07-13')).toBe('B');   // A vient d'être faite
  });
  test('qui étale ses séances garde le tour ; quatre contraires renversent', () => {
    const rts = programme('ABCDE'), J3 = [0, 1, 2, 3, 4, 5].flatMap((w) => [1, 3, 5].map((j) => w * 7 + j));
    const h = faites('ABCDEABCDEABCDEABC', J3);
    expect(marques(rts, h).every((m) => m === '-')).toBe(true);
    expect(suivante(rts, h, '2026-07-13')).toBe('D');
  });
  test('⚠️ une habitude de la personne : le programme changé ne l’efface pas', () => {
    const vieux = programme('ABCDE', { archivee_a: '2026-07-04T10:00:00Z' }), neuf = ['V', 'W', 'X'].map((id, i) => ({ id, nom: id, rang: 10 + i, dossier: 'P', archivee_a: null, exercices: [] }));
    const h = faites(H, J).concat(['V', 'W'].map((k, i) => ({ id: k, routine_id: k, statut: 'terminee', debut: new Date(2026, 6, 6 + i, 18).toISOString() })));
    expect(suivante(vieux.concat(neuf), h, '2026-07-13')).toBe('V');
    expect(suivante(vieux.concat(neuf), h, '2026-07-10')).toBe('X');
  });
  test('après une coupure, repartir sur A ne dit rien ; effacée, l’habitude ne compte plus les séances d’avant', () => {
    const rts = programme('ABCDE');
    expect(marques(rts, faites('ABA', [1, 2, 22]))).toEqual([]);
    expect(marques(rts, faites(H, J), '2026-06-30T00:00:00Z')).toEqual([]);
  });
  test('la ligne de « Ce que le coach a retenu », et « Effacer »', () => {
    const e = { carnet: false, nom: String, nomDeLaRoutine: String, joursVises: () => 3, cartes: {}, marquesChauffes: {}, marquesMobilite: [], zonesRaides: false, cartesArretees: [], changementsArretes: [], paires: [], ecartes: [], marquesDebutDeSemaine: ['+', '+', '+', '+'] };
    const l = Retenu.lignes(e);
    expect(l.map((x) => [x.rubrique, x.titre, x.sous])).toEqual([['MES ROUTINES', 'Début de semaine', 'Toujours la première séance du programme']]);
    expect(Retenu.lignes(Object.assign({}, e, { carnet: true }))).toEqual([]);
    const ecrit = Retenu.effacer(l[0], { cartes_semaine: {} }, '2026-07-01T00:00:00Z').cartes_semaine;
    expect(Retenu.oublisDe(ecrit).semaine).toBe('2026-07-01T00:00:00Z');
    expect(Retenu.oublisDe(Retenu.remettre(l[0], { cartes_semaine: ecrit }, {}, ecrit).cartes_semaine).semaine).toBeUndefined();
  });
});
