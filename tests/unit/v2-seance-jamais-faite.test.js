/** @jest-environment node */
//
// 27/12/2026 — LA SÉANCE QU'ON NE FAIT JAMAIS (delta 2026-12-27-la-seance-qu-on-ne-fait-jamais, `.claude/rules/seance-jamais-faite.md`).
// Des muscles sans série parce que les séances qui les portent n'ont pas été faites : une carte au lieu d'une par muscle, un conseil avec
// son pourquoi, un exercice dans une séance déjà faite. Jamais un compte d'absences. Semaine 0 : celle en cours (le mercredi 28/10/2026).

const H = require('./helpers-equilibres.js');
const { Eq, construire, entree } = H;
const Routines = require('../../v2/js/routines.js');
const Retenu = require('../../v2/js/retenu.js');
const Modele = require('../../v2/js/modele.js');

const nbsp = '\u00a0', g = (n) => '«' + nbsp + n + nbsp + '»';
const CAT = Object.assign({}, H.CAT, {
  presse: { nom: 'Presse à Cuisses (Machine)', muscles_primaires: ['quadriceps'], muscles_secondaires: ['fessiers', 'adducteurs'], muscles_stabilisateurs: [], schema_mouvement: 'accroupir', mouvement: null, equipement: 'machine' },
  rowing_machine: { nom: 'Rowing (Machine)', muscles_primaires: ['grand_dorsal', 'haut_du_dos'], muscles_secondaires: ['biceps'], muscles_stabilisateurs: [], schema_mouvement: 'tirer_horizontal', mouvement: 'rowing', equipement: 'machine' }
});
// Une routine au vocabulaire de l'app (`Routines.enSaisie` : `reps`), créée il y a longtemps.
const rt = (id, nom, exos, creee) => ({ id, nom, creee: creee || '2026-06-01T10:00:00Z', exercices: Object.keys(exos).map((slug, i) => ({ exercise_slug: slug, rang: i,
  series: Array.from({ length: 3 }, () => ({ type_serie: 'travail', reps: exos[slug] })) })) });
const HAUT = { developpe_couche_barre: 8, rowing_barre: 8, tractions: 8, developpe_militaire_barre: 8, elevations_laterales: 12, oiseau: 12, curl: 12, extension_triceps: 12 };
const HA = rt('ha', 'Haut A', HAUT), HB = rt('hb', 'Haut B', HAUT);
const BA = rt('ba', 'Bas A', { presse: 10, souleve_de_terre_roumain: 10, leg_extension: 12 }), BB = rt('bb', 'Bas B', { leg_curl: 12, hip_thrust: 10 });
const QUATRE = [HA, BA, HB, BB];
const seance = (r) => ({ routine: r.id, exos: r.exercices.reduce((o, x) => Object.assign(o, { [x.exercise_slug]: 3 }), {}) });
// `n` semaines finies (de la plus récente à la plus ancienne), chacune avec les séances données ; `quand` : leurs numéros.
const vie = (n, faites, extra, quand) => {
  const s = {};
  (quand || Array.from({ length: n }, (_, i) => i + 1)).forEach((k) => { s[k] = (typeof faites === 'function' ? faites(k) : faites).map(seance); });
  const base = construire(s), rang = {};   // une séance par jour : le lundi, le mardi…
  base.seances.forEach((x) => { const d = new Date(x.debut), l = x.debut.slice(0, 10); rang[l] = (rang[l] === undefined ? -1 : rang[l]) + 1; d.setDate(d.getDate() + rang[l]); x.debut = d.toISOString(); });
  return entree(base, Object.assign({ catalogue: CAT, routines: QUATRE }, extra));
};
const HAUTS = [HA, HB, HA, HB];
const evitee = (a) => a.constats.filter((c) => c.kind === 'evitee')[0] || null;
const carte = (a) => a.cartes.filter((c) => c.kind === 'evitee')[0] || null;
const cles = (a) => a.constats.map((c) => c.cle);

describe('une cause, une carte, dès la 4e semaine', () => {
  const a = Eq.analyser(vie(4, HAUTS));
  test('les mots de la maquette : le fait, le conseil et son pourquoi, ce que ça coûte', () => {
    const c = carte(a), p = c.propositions[0];
    expect(c.fait).toBe('Tes cuisses n’ont eu aucune série en 4' + nbsp + 'semaines.');
    expect(p.demande).toBe('Si tu restes sur ' + g('Haut A') + ' et ' + g('Haut B') + ', je te conseille d’ajouter Presse à Cuisses à ' + g('Haut A') + '.');
    expect(p.precision).toMatch(new RegExp('^2' + nbsp + '×' + nbsp + '10\\. Environ \\d+\\smin de plus, sans séance en plus\\.$'));
    expect(p).toMatchObject({ type: 'ajouter', routine_id: 'ha', slug: 'presse', series: 2, reps: 10, libelle: 'Oui, l’ajouter' });
    expect(c.propositions).toHaveLength(1);
  });
  test('elle remplace les cartes des trois muscles, et aucune ligne « rien à signaler » ne la contredit', () => {
    expect(cles(a).filter((c) => /^zero/.test(c))).toEqual([]);
    expect(evitee(a).muscles.sort()).toEqual(['fessiers', 'ischio_jambiers', 'quadriceps']);
    expect(a.calmes.map((c) => c.cle)).not.toContain('zero');
  });
  test('l’accueil dit la même chose, en une phrase, avec la précision', () => {
    const acc = Eq.carteDeLAccueil(a, { routinesPretes: true });
    expect(acc.fait).toBe(carte(a).fait + ' ' + carte(a).propositions[0].demande);
    expect(acc.precision).toBe(carte(a).propositions[0].precision);
    expect(Eq.verifierCarteDeLAccueil(a, { routinesPretes: true }, acc)).toEqual([]);
  });
  test('« D’où ça vient » dit ce qui est prévu et ce qui a été fait, jamais un compte d’absences', () => {
    expect(carte(a).causes.map((c) => c.texte)).toEqual(['Tes routines travaillent tes quadriceps, tes ischio-jambiers et tes fessiers dans ' + g('Bas A') + ' et ' + g('Bas B') +
      '. Ces semaines-là, tu as fait ' + g('Haut A') + ' et ' + g('Haut B') + '.']);
    expect(JSON.stringify(a.cartes)).not.toMatch(/pas été faite|semaines sur|fois sur|manqu|absen|saut/i);
    expect(Eq.verifierLexique(a)).toEqual([]);
  });
  test('trois semaines : rien ; « Juste un carnet » : aucune carte', () => {
    expect(Eq.analyser(vie(3, HAUTS)).cartes).toEqual([]);
    expect(Eq.analyser(vie(4, HAUTS, { intention: 'entretien' })).cartes).toEqual([]);
  });
  test('l’exercice entre après les gros mouvements, avant les petits', () => {
    const r = Routines.ajoutDExercice(HA, 'presse', 2, { reps: 10, cat: CAT }).map((x) => x.exercise_slug);
    expect(r.indexOf('presse')).toBeGreaterThan(r.indexOf('developpe_couche_barre'));
    expect(r.indexOf('presse')).toBeLessThan(r.indexOf('elevations_laterales'));
  });
});

describe('la phrase reste vraie', () => {
  test('un seul muscle sans série : son nom, au singulier s’il le faut, et le rapport de la même cause se tait', () => {
    const push = rt('pu', 'Push', { developpe_couche_barre: 8, developpe_militaire_barre: 8, elevations_laterales: 12, extension_triceps: 12, curl: 12, oiseau: 12 });
    const pull = rt('pl', 'Pull', { rowing_machine: 10, tirage_poitrine: 10 }), legs = rt('le', 'Legs', { presse: 10, leg_curl: 12, hip_thrust: 10 });
    const a = Eq.analyser(vie(12, [push, legs, push, legs], { routines: [push, pull, legs] }));
    expect(carte(a).fait).toBe('Ton grand dorsal n’a eu aucune série en 4' + nbsp + 'semaines.');
    expect(carte(a).propositions[0]).toMatchObject({ slug: 'rowing_machine', routine_id: 'pu' });
    expect(cles(a)).toContain('tp-horizontal');
    expect(a.cartes.map((c) => c.cle)).toEqual(['evitee']);
  });
  test('l’arrière seul est sans série : ni « cuisses », ni l’avant', () => {
    const avant = rt('av', 'Bas avant', { leg_extension: 12 }), arriere = rt('ar', 'Bas arrière', { leg_curl: 12, hip_thrust: 10 });
    const a = Eq.analyser(vie(4, [HA, avant, HB, avant], { routines: [HA, HB, avant, arriere] }));
    expect(carte(a).fait).toMatch(/^Tes ischio-jambiers n’ont eu/);
  });
  test('une coupure entre les quatre semaines : « semaines d’entraînement »', () => {
    expect(carte(Eq.analyser(vie(0, HAUTS, {}, [1, 2, 5, 6]))).fait).toBe('Tes cuisses n’ont eu aucune série en 4' + nbsp + 'semaines d’entraînement.');
  });
  test('une seule séance toujours refaite', () => {
    expect(carte(Eq.analyser(vie(4, [HA, HA, HA, HA]))).propositions[0].demande).toMatch(new RegExp('^Si tu restes sur ' + g('Haut A') + ', je te conseille'));
  });
  test('le titre suit les muscles dits ; une séance faite « à la place » d’une autre ne la fait pas passer pour faite', () => {
    const e = vie(4, HAUTS);
    e.seances.filter((s) => s.routine_id === 'ha').forEach((s) => { s.routine_id = null; s.gestes = [{ geste: Modele.A_LA_PLACE, routine: 'ha' }]; });
    expect(carte(Eq.analyser(vie(4, HAUTS))).titre).toBe('Des muscles sans série');
    expect(carte(Eq.analyser(vie(4, HAUTS, { routines: [HA, HB, BB] }))).titre).toBe('Un muscle sans série');
    expect(carte(Eq.analyser(e)).propositions[0]).toMatchObject({ routine_id: 'hb' });
    expect(carte(Eq.analyser(e)).propositions[0].demande).not.toContain('Haut A');
  });
  test('la dernière semaine faite est loin : « semaines d’entraînement »', () => {
    expect(carte(Eq.analyser(vie(0, HAUTS, {}, [8, 9, 10, 11]))).fait).toMatch(/semaines d’entraînement\.$/);
  });
  test('beaucoup de séances jamais faites : trois noms au plus', () => {
    const J = [1, 2, 3, 4, 5].map((k) => rt('j' + k, 'Jambes ' + k, { presse: 10 }));
    expect(carte(Eq.analyser(vie(4, HAUTS, { routines: [HA, HB].concat(J) }))).causes[0].texte).toContain(g('Jambes 1') + ', ' + g('Jambes 2') + ' et 3 autres séances');
  });
  test('au-delà de trois séances faites, la phrase ne les nomme plus', () => {
    const H4 = ['w', 'x', 'y', 'z'].map((k) => rt(k, 'Haut ' + k, HAUT));
    expect(carte(Eq.analyser(vie(4, H4, { routines: H4.concat([BA]) }))).propositions[0].demande).toMatch(/^Je te conseille d’ajouter/);
  });
});

describe('la séance qui reçoit l’exercice', () => {
  test('aucune faite trois semaines sur quatre : la plus fréquente', () => {
    const c = carte(Eq.analyser(vie(16, (k) => [k % 2 ? HA : HB, k % 2 ? HA : HB, k % 2 ? HA : HB])));
    expect(c.propositions[0]).toMatchObject({ slug: 'presse' });
    expect(['ha', 'hb']).toContain(c.propositions[0].routine_id);
  });
  test('la presse déjà ajoutée à une séance n’y attire pas l’ajout suivant', () => {
    const avecPresse = Object.assign({}, HA, { exercices: Routines.ajoutDExercice(HA, 'presse', 2, { reps: 10, cat: CAT }) });
    const c = carte(Eq.analyser(vie(4, [avecPresse, HB, avecPresse, HB], { routines: [avecPresse, BA, HB, BB] })));
    expect(c.propositions[0]).toMatchObject({ routine_id: 'hb' });
    expect(c.propositions[0].slug).not.toBe('presse');
  });
});

describe('quand le coach se tait', () => {
  const parle = (e) => carte(Eq.analyser(e)) !== null;
  test('la séance vient d’être ajoutée, ou sa date n’est pas connue : ce n’est pas une séance évitée', () => {
    const neuves = (d) => [HA, HB, Object.assign({}, BA, { creee: d }), Object.assign({}, BB, { creee: d })];
    expect(evitee(Eq.analyser(vie(4, HAUTS, { routines: neuves('2026-10-20T10:00:00Z') })))).toBeNull();
    expect(evitee(Eq.analyser(vie(4, HAUTS, { routines: neuves(null) })))).toBeNull();
  });
  test('les jambes faites cette semaine, ou un muscle travaillé ailleurs', () => {
    const e = vie(4, HAUTS), s = construire({ 0: [seance(BA)] });
    s.seances[0].id = 'neuve'; s.series.forEach((x) => { x.id = 'n' + x.id; x.session_id = 'neuve'; });
    const a = Eq.analyser(Object.assign({}, e, { seances: e.seances.concat(s.seances), series: e.series.concat(s.series) }));
    expect(evitee(a)).toBeNull();
  });
  test('la personne vient moins souvent que son programme : la carte des jours d’abord', () => {
    const e = vie(4, [HA, HB, HA], { programmeDuCoach: true });
    expect(parle(e)).toBe(false);
    expect(evitee(Eq.analyser(e))).not.toBeNull();   // le fait reste lisible, une seule fois
    // Six semaines : la carte des jours décide. Elle parle, le conseil attend ; refusée, ou muette, il vaut.
    const e9 = vie(9, [HA, HB, HA], { programmeDuCoach: true }), a9 = Eq.analyser(e9);
    expect(a9.cartes.map((c) => c.cle)).toEqual(['jours']);
    expect(parle(Object.assign({}, e9, { cartes: { jours: { r: 'non', le: '2026-10-20', refus: 1 } } }))).toBe(true);
  });
  test('4 jours prévus, 3, 3 puis 4 venues : la carte des jours ne parle jamais, le conseil si', () => {
    const irregulier = (n) => vie(n, (k) => (k % 3 === 0 ? HAUTS : [HA, HB, HA]), { programmeDuCoach: true });
    [6, 8, 12, 16].forEach((n) => { const a = Eq.analyser(irregulier(n)); expect(a.cartes.map((c) => c.cle)).toEqual(['evitee']); });
    expect(parle(vie(4, HAUTS, { programmeDuCoach: true }))).toBe(true);
  });
  describe('le squat du but Force, ou une priorité', () => {
    const bas = rt('ba', 'Bas A', { squat_barre: 5, presse: 10, leg_curl: 12 }), routines = [HA, HB, bas];
    const propose = (n, x, passe) => {
      const e = vie(n, HAUTS, Object.assign({ routines }, x));
      if (passe) { e.seances.push({ id: 'v', debut: '2026-05-04T10:00:00Z', routine_id: null, gestes: [] }); e.series.push({ id: 'v1', session_id: 'v', exercise_slug: 'squat_barre', type_serie: 'travail', reps: 5, charge_kg: 60 }); }
      return carte(Eq.analyser(e));
    };
    test('jamais une presse à sa place : le squat lui-même s’il l’a déjà fait, sinon un exercice pour les autres muscles', () => {
      expect(propose(4, { objectif: 'force' }, true).propositions[0]).toMatchObject({ slug: 'squat_barre', series: 2, reps: 5 });
      expect(propose(4, { objectif: 'force' }).propositions[0].slug).toBe('leg_curl');
      expect(propose(4, { objectif: 'hypertrophie', priorites: ['squat_barre'] }).propositions[0].slug).toBe('leg_curl');
    });
    test('« Les deux » et « Muscle » visent aussi du volume : la presse y sert', () => {
      expect(propose(4, { objectif: 'les_deux' }).propositions[0].slug).toBe('presse');
      expect(propose(4, { objectif: 'hypertrophie' }).propositions[0].slug).toBe('presse');
    });
    test('rien à conseiller : une seule carte quand même, le fait seul, avec l’habitude des autres équilibres', () => {
      const x = { routines: [HA, HB, rt('ba', 'Bas A', { squat_barre: 5, presse: 10 })], objectif: 'force' };
      expect(propose(4, x)).toBeNull();
      const a = Eq.analyser(vie(12, HAUTS, x)), c = carte(a);
      expect(cles(a).filter((y) => /quadriceps|fessiers/.test(y))).toEqual([]);   // les ischio-jambiers ne sont dans aucune séance : une autre cause, leur carte
      expect(c.fait).toMatch(/n’(a|ont) eu aucune série en 4/);
      expect(c.propositions || []).toEqual([]);
      expect(Eq.carteDeLAccueil(a, { routinesPretes: true }).fait).toBe(c.fait);
    });
  });
  test('à la barre : jamais un exercice jamais fait ; déjà fait, avec ses reps habituelles', () => {
    const bas = rt('ba', 'Bas A', { souleve_de_terre_roumain: 10 }), routines = [HA, HB, bas], e = vie(4, HAUTS, { routines });
    expect(parle(e)).toBe(false);
    const vieux = { id: 'v', debut: '2026-05-04T10:00:00Z', routine_id: null, gestes: [] };
    const f = Object.assign({}, e, { seances: e.seances.concat([vieux]), series: e.series.concat([{ id: 'v1', session_id: 'v', exercise_slug: 'souleve_de_terre_roumain', type_serie: 'travail', reps: 6, charge_kg: 60 }]) });
    expect(carte(Eq.analyser(f)).propositions[0]).toMatchObject({ slug: 'souleve_de_terre_roumain', reps: 6 });
  });
  test('un exercice écarté laisse la place au suivant ; un muscle retiré exprès n’est pas remis', () => {
    expect(carte(Eq.analyser(vie(4, HAUTS, { ecartes: ['presse'] }))).propositions[0].slug).toBe('leg_extension');
    expect(parle(vie(4, HAUTS, { sansAjout: ['quadriceps', 'ischio_jambiers', 'fessiers'] }))).toBe(false);
  });
  test('après « Oui », quatre semaines neuves ; après « Pas maintenant », le silence ; un refus d’avant sur l’un des muscles vaut encore', () => {
    expect(parle(vie(4, HAUTS, { cartes: { evitee: { r: 'oui', le: '2026-10-20', refus: 0 } } }))).toBe(false);
    expect(parle(vie(4, HAUTS, { cartes: { evitee: { r: 'non', le: '2026-10-20', refus: 1 } } }))).toBe(false);
    expect(parle(vie(4, HAUTS, { cartes: { 'zero:fessiers': { r: 'non', le: '2026-10-20', refus: 1 } } }))).toBe(false);
    expect(parle(vie(4, HAUTS, { cartes: { evitee: { r: 'oui', le: '2026-09-20', refus: 0 } } }))).toBe(true);
    expect(parle(vie(4, HAUTS, { programmeRefaitLe: '2026-10-12' }))).toBe(false);
  });
});

test('« Ce que le coach a retenu » sait nommer la carte arrêtée', () => {
  const l = Retenu.lignes({ nom: (s) => s, nomDeLaRoutine: () => null, joursVises: () => null, cartes: {}, marquesChauffes: {}, marquesMobilite: [], zonesRaides: false,
    cartesArretees: ['evitee'], changementsArretes: [], paires: [], ecartes: [] });
  expect(JSON.stringify(l)).toContain('Répartir une séance dans mes autres séances');
});
