/** @jest-environment node */
//
// 266 — UN ACCESSOIRE QUI CHANGE AU DÉBUT D'UN BLOC (MOTEUR §9.22 ter, décision d'Aurélien du 07/11/2026).
//
//   · `faits.semainesDeSuite` et `faits.derniereHausseDuRecord` : les deux faits (un trou de 2 semaines toléré, de 3 non ; la
//     dernière ligne de la table des records, jamais un maximum estimé) ;
//   · `Generateur.variationsDuBloc` : la décision, pure — 8 semaines de suite, aucune hausse du record depuis 6 semaines, un
//     par muscle, deux au plus, la 1re semaine du bloc seulement, jamais une barre lourde ni un débutant ni un carnet ;
//   · `Generateur.verifierVariations` : I145 et I146 mordent chacun SEUL sur une sortie fabriquée.
global.self = global;
require('../../v2/js/modele.js');
require('../../v2/js/semaine.js');
require('../../v2/js/palier.js');
const Moteur = require('../../v2/js/moteur.js');
require('../../v2/js/periode.js');
require('../../v2/js/profil.js');
require('../../v2/js/bilan.js');
require('../../v2/js/seance.js');
const Faits = require('../../v2/js/faits.js');
const G = require('../../v2/js/generateur.js');

const clone = (o) => JSON.parse(JSON.stringify(o));

// ══ LES FAITS ═════════════════════════════════════════════════════════════════════════════════════════════════════════
describe('266 — faits.semainesDeSuite et faits.derniereHausseDuRecord', () => {
  const INDEX = { lat: { slug: 'lat', nom: 'Élévation Latérale (Poulie)', equipement: 'poulie', mesure: 'charge_reps' } };
  // `quand` : [jour civil, charge] ; une séance de 3 séries de travail à 12 reps.
  const corpusDe = (quand) => {
    const seances = [], series = [];
    quand.forEach(([jour, charge], i) => {
      const id = 's' + i, debut = jour + 'T09:00:00.000Z';
      seances.push({ id, debut, fin: jour + 'T10:00:00.000Z' });
      [1, 2, 3].forEach((r) => series.push({ id: id + '-' + r, session_id: id, exercise_slug: 'lat', type_serie: 'travail',
        reps: 12, charge_kg: charge, rang: r, validee_a: debut }));
    });
    seances.sort((a, b) => (a.debut < b.debut ? 1 : -1));        // la plus récente d'abord, comme le cache
    return { seances, series, exercices: Object.values(INDEX), seriesDe: (id) => series.filter((x) => x.session_id === id),
      catalogue: () => INDEX, journal: [] };
  };
  const lundis = (n, depuis) => Array.from({ length: n }, (_, k) => {
    const d = new Date(Date.UTC(2026, 8, 14 + 7 * (k + (depuis || 0))));
    return d.toISOString().slice(0, 10);
  });
  const F = () => Faits.creer();

  test('8 semaines de suite : { semaines: 8, derniere: le lundi de la dernière }', () => {
    const c = corpusDe(lundis(8).map((j) => [j, 10]));
    expect(F().semainesDeSuite(c, 'lat', '2026-11-04')).toEqual({ semaines: 8, derniere: '2026-11-02' });
  });

  test('un trou de 2 semaines est toléré : la série les compte', () => {
    const j = lundis(8).filter((_, k) => k !== 3 && k !== 4);           // semaines 4 et 5 manquantes
    expect(F().semainesDeSuite(corpusDe(j.map((x) => [x, 10])), 'lat', '2026-11-04').semaines).toBe(8);
  });

  test('un trou de 3 semaines la coupe : seule la série courante compte', () => {
    const j = lundis(8).filter((_, k) => k < 1 || k > 3);               // semaines 2 à 4 manquantes : 1 semaine, puis 4
    expect(F().semainesDeSuite(corpusDe(j.map((x) => [x, 10])), 'lat', '2026-11-04').semaines).toBe(4);
  });

  test('plus de 3 semaines depuis la dernière : null (3 : encore là)', () => {
    const c = corpusDe(lundis(8).map((j) => [j, 10]));
    expect(F().semainesDeSuite(c, 'lat', '2026-11-23')).toEqual({ semaines: 8, derniere: '2026-11-02' });
    expect(F().semainesDeSuite(c, 'lat', '2026-11-30')).toBeNull();
  });

  test('jamais fait : null', () => {
    expect(F().semainesDeSuite(corpusDe([]), 'lat', '2026-11-04')).toBeNull();
  });

  test('derniereHausseDuRecord : le jour de la dernière ligne de la table ; jamais un maximum estimé', () => {
    const c = corpusDe([['2026-09-14', 10], ['2026-09-28', 12], ['2026-10-12', 11], ['2026-10-26', 11]]);
    expect(F().derniereHausseDuRecord(c, 'lat', '2026-11-04')).toBe('2026-09-28');
    expect(F().derniereHausseDuRecord(corpusDe([]), 'lat', '2026-11-04')).toBeNull();
  });
});

// ══ LA DÉCISION ═══════════════════════════════════════════════════════════════════════════════════════════════════════
describe('266 — variationsDuBloc : un accessoire change au début d’un bloc', () => {
  const fiche = (nom, equipement, mouvement, schema, prim, extra) => Object.assign({ nom, equipement, mouvement, schema_mouvement: schema,
    muscles_primaires: prim, muscles_secondaires: [], mesure: 'charge_reps' }, extra || {});
  const CAT = {
    squat_barre: fiche('Squat (Barre)', 'barre', 'squat', 'accroupir', ['quadriceps']),
    elevation_laterale_poulie: fiche('Élévation Latérale (Poulie)', 'poulie', 'elevation_laterale', 'isolation_epaules', ['deltoide_lateral']),
    elevation_laterale_haltere: fiche('Élévation Latérale (Haltère)', 'haltere', 'elevation_laterale', 'isolation_epaules', ['deltoide_lateral']),
    leg_curl_allonge: fiche('Leg Curl Allongé', 'machine', 'leg_curl_allonge', 'flechir_genou', ['ischio_jambiers']),
    leg_curl_assis: fiche('Leg Curl Assis', 'machine', 'leg_curl_assis', 'flechir_genou', ['ischio_jambiers']),
    tirage_vers_visage: fiche('Tirage vers Visage (Poulie)', 'poulie', 'tirage_visage', 'isolation_dos', ['deltoide_posterieur']),
    face_pull_elastique: fiche('Tirage vers Visage (Élastique)', 'elastique', 'tirage_visage', 'isolation_dos', ['deltoide_posterieur']),
    curl_poulie: fiche('Curl Biceps (Poulie)', 'poulie', 'curl', 'isolation_bras', ['biceps']),
    curl_haltere: fiche('Curl Biceps (Haltère)', 'haltere', 'curl', 'isolation_bras', ['biceps']),
    extension_poulie: fiche('Extension Triceps (Poulie)', 'poulie', 'extension', 'isolation_triceps', ['triceps']),
    extension_haltere: fiche('Extension Triceps (Haltère)', 'haltere', 'extension', 'isolation_triceps', ['triceps']),
  };
  const BLOC = { id: 'bloc-1', debut: '2026-11-02', semaines: 4, exercices: ['squat_barre'] };
  const routine = (id, slugs) => ({ id, nom: id, exercices: slugs.map((s) => ({ exercise_slug: s })) });
  const base = (o) => Object.assign({
    bloc: BLOC, jour: '2026-11-04', catalogue: CAT, profil: { materiel: 'salle_complete', anciennete: '3_a_5_ans' },
    routines: [routine('r1', ['squat_barre', 'elevation_laterale_poulie'])],
    faits: { elevation_laterale_poulie: { semaines: 8, derniereHausse: '2026-09-16' }, squat_barre: { semaines: 20, derniereHausse: null } },
    reponses: {}, carnet: false }, o || {});
  const avec = (o) => G.variationsDuBloc(base(o));

  test('8 semaines et 7 sans record : une carte « Élévation latérale : poulie → haltères ? », ses textes et ses routines', () => {
    const [v] = avec();
    expect(v).toEqual({
      slug: 'elevation_laterale_poulie', vers: 'elevation_laterale_haltere', muscle: 'deltoide_lateral', semaines: 8,
      etiquette: 'NOUVEAU BLOC', titre: 'Élévation latérale : poulie → haltères ?', changer: 'Changer', garder: 'Garder la poulie',
      detail: '8 semaines sur la poulie, sans record depuis 7 semaines. Changer d’accessoire ne fait pas perdre de muscle et redonne parfois de l’envie ; les barres ne changent pas.',
      pourquoi: 'Rien ne montre que changer d’exercice fasse gagner plus de muscle : en 10 semaines, 70 femmes ont progressé pareil, en variant ou non (Kassiano 2025). ' +
        'Huit semaines et six sans record sont des réglages de l’app. Rien ne change sans toi, et « Annuler » défait le changement.',
      routines: ['r1'] });
    expect(avec().length).toBe(1);
  });

  test('sans aucune hausse du record : « sans record » seul', () => {
    const f = base().faits; f.elevation_laterale_poulie.derniereHausse = null;
    expect(avec({ faits: f })[0].detail.indexOf('8 semaines sur la poulie, sans record. ')).toBe(0);
  });

  test('7 semaines : rien', () => {
    const f = base().faits; f.elevation_laterale_poulie.semaines = 7;
    expect(avec({ faits: f })).toEqual([]);
  });

  test('un record il y a 30 jours : rien', () => {
    const f = base().faits; f.elevation_laterale_poulie.derniereHausse = '2026-10-05';
    expect(avec({ faits: f })).toEqual([]);
  });

  test('une barre lourde, 20 semaines de suite : jamais (ni son frère à la barre)', () => {
    // ⚠️ DISCRIMINANT : le squat a un frère aux haltères, faisable et hors du dossier — seule la règle « jamais une barre lourde » le tait.
    const cat = clone(CAT);
    cat.squat_goblet = fiche('Squat Goblet (Haltère)', 'haltere', 'squat', 'accroupir', ['quadriceps']);
    const r = [routine('r1', ['squat_barre'])];
    expect(avec({ routines: r, catalogue: cat, bloc: Object.assign({}, BLOC, { exercices: [] }) })).toEqual([]);
  });

  test('un exercice du bloc, une priorité : jamais', () => {
    expect(avec({ bloc: Object.assign({}, BLOC, { exercices: ['elevation_laterale_poulie'] }) })).toEqual([]);
    expect(avec({ profil: { materiel: 'salle_complete', anciennete: '3_a_5_ans', priorites: ['elevation_laterale_poulie'] } })).toEqual([]);
  });

  test('deux accessoires du même muscle : un seul, le plus long', () => {
    const cat = clone(CAT);
    cat.curl_marteau_poulie = fiche('Curl Marteau (Poulie)', 'poulie', 'curl_marteau', 'isolation_bras', ['biceps']);
    cat.curl_marteau_haltere = fiche('Curl Marteau (Haltère)', 'haltere', 'curl_marteau', 'isolation_bras', ['biceps']);
    const f = base().faits;
    f.curl_poulie = { semaines: 10, derniereHausse: null }; f.curl_marteau_poulie = { semaines: 12, derniereHausse: null };
    const r = [routine('r1', ['squat_barre', 'curl_poulie', 'curl_marteau_poulie'])];
    const v = avec({ routines: r, faits: f, catalogue: cat });
    expect(v.map((x) => x.slug)).toEqual(['curl_marteau_poulie']);
  });

  test('trois muscles : deux cartes, les plus longues séries d’abord', () => {
    const f = base().faits;
    f.leg_curl_allonge = { semaines: 18, derniereHausse: null };
    f.tirage_vers_visage = { semaines: 10, derniereHausse: null };
    const r = [routine('r1', ['squat_barre', 'elevation_laterale_poulie', 'leg_curl_allonge', 'tirage_vers_visage'])];
    const v = avec({ routines: r, faits: f });
    expect(v.map((x) => x.slug)).toEqual(['leg_curl_allonge', 'tirage_vers_visage']);
    expect(v.length).toBe(G.VARIATION_PAR_BLOC);
  });

  test('sans nom de base commun : « <Nom> → <nom variante> ? » et « Garder <nom> » (le cousin, jamais un frère du même matériel)', () => {
    const f = base().faits; f.leg_curl_allonge = { semaines: 18, derniereHausse: null };
    const [v] = avec({ routines: [routine('r1', ['leg_curl_allonge'])], faits: f });
    expect(v.vers).toBe('leg_curl_assis');
    expect(v.titre).toBe('Leg Curl Allongé → leg curl assis ?');
    expect(v.garder).toBe('Garder leg curl allongé');
    expect(v.detail.indexOf('18 semaines sur leg curl allongé, sans record. ')).toBe(0);
  });

  test('« Garder » dans CE bloc : rien ; dans le bloc suivant (autre identifiant) : la carte revient', () => {
    const r = { 'bloc-1': { elevation_laterale_poulie: 'garder' } };
    expect(avec({ reponses: r })).toEqual([]);
    expect(avec({ reponses: r, bloc: Object.assign({}, BLOC, { id: 'bloc-2' }) }).length).toBe(1);
  });

  // 25/12/2026 (delta programme-de-ceux-qui-s-entrainent)
  describe('deux par bloc, réponses comprises ; on ne revient pas à ce qu’on a quitté', () => {
    const f = () => Object.assign(base().faits, { leg_curl_allonge: { semaines: 18, derniereHausse: null }, tirage_vers_visage: { semaines: 10, derniereHausse: null } });
    const r = [routine('r1', ['squat_barre', 'elevation_laterale_poulie', 'leg_curl_allonge', 'tirage_vers_visage'])];
    const slugs = (reponses, o) => avec(Object.assign({ routines: r, faits: f(), reponses: { 'bloc-1': reponses } }, o)).map((x) => x.slug);
    test('DISCRIMINANT — une réponse prend une place, deux réponses ferment la carte (« Garder » compris)', () => {
      expect(slugs({ leg_curl_allonge: 'garder' })).toEqual(['tirage_vers_visage']);
      expect(slugs({ leg_curl_allonge: 'changer', tirage_vers_visage: 'garder' })).toEqual([]);
    });
    test('DISCRIMINANT — un muscle déjà servi dans ce bloc ne l’est pas une seconde fois', () => {
      const cat = Object.assign(clone(CAT), { elevation_laterale_elastique: Object.assign({}, CAT.elevation_laterale_haltere, { equipement: 'elastique' }) });
      const x = { catalogue: cat, routines: [routine('r1', ['elevation_laterale_haltere'])], faits: { elevation_laterale_haltere: { semaines: 9, derniereHausse: null } } };
      expect(avec(x).length).toBe(1);
      expect(avec(Object.assign({ reponses: { 'bloc-1': { elevation_laterale_poulie: 'garder' } } }, x))).toEqual([]);
    });
    test('DISCRIMINANT — l’exercice quitté au bloc d’avant ne revient pas, même fait récemment ; ni celui des petits exercices', () => {
      const x = { faits: Object.assign(f(), { elevation_laterale_haltere: { faitDans12Mois: true, derniere: '2026-10-30' } }) };
      expect(avec(x).map((v) => v.vers)).toEqual(['elevation_laterale_haltere']);
      expect(avec(Object.assign({ reponses: { avant: { elevation_laterale_haltere: 'changer' } } }, x))).toEqual([]);
      expect(avec(Object.assign({ petits: { avant: ['elevation_laterale_haltere'] } }, x))).toEqual([]);
      expect(G.verifierVariations(base(Object.assign({ petits: { avant: ['elevation_laterale_haltere'] } }, x)), avec(x)).join('|')).toMatch(/I145 .*un exercice quitté/);
    });
    test('DISCRIMINANT — les petits exercices changés à la fin du bloc d’avant prennent les places du nouveau', () => {
      const bloc = Object.assign({}, base().bloc, { precedent: 'avant' });
      expect(slugs({}, { bloc, petits: { avant: ['curl_marteau'] } }).length).toBe(1);
      expect(slugs({}, { bloc, petits: { avant: ['curl_marteau', 'extension_triceps_poulie_haute'] } })).toEqual([]);
      expect(slugs({}, { bloc, petits: { plus_vieux: ['curl_marteau', 'extension_triceps_poulie_haute'] } }).length).toBe(2);
    });
    test('un exercice jamais fait et absent des programmes du coach n’est pas proposé d’office ; déjà fait, il l’est', () => {
      const cat = { leg_curl_allonge: CAT.leg_curl_allonge, leg_curl_bizarre: Object.assign({}, CAT.leg_curl_assis, { nom: 'Leg Curl Bizarre' }) };
      const x = { catalogue: cat, routines: [routine('r1', ['leg_curl_allonge'])] };
      expect(avec(Object.assign({ faits: f() }, x))).toEqual([]);
      expect(avec(Object.assign({ faits: Object.assign(f(), { leg_curl_bizarre: { faitDans12Mois: true, derniere: '2026-09-01' } }) }, x)).map((v) => v.vers)).toEqual(['leg_curl_bizarre']);
    });
  });

  test('2e semaine du bloc, avant son début, après sa fin : rien', () => {
    expect(avec({ jour: '2026-11-09' })).toEqual([]);
    expect(avec({ jour: '2026-11-01' })).toEqual([]);
    expect(avec({ jour: '2026-12-20' })).toEqual([]);
    expect(avec({ jour: '2026-11-08' }).length).toBe(1);               // le dimanche : encore la 1re semaine
  });

  test('« Juste un carnet », pas de bloc (hors débutant) : rien ; un débutant sans marche de plus (isolation, barre) : rien', () => {
    expect(avec({ profil: { materiel: 'salle_complete', anciennete: 'moins_1_an' } })).toEqual([]);
    expect(avec({ carnet: true })).toEqual([]);
    expect(avec({ bloc: null })).toEqual([]);
  });

  test('une variante hors de Ma salle : rien ; un cousin de la salle : lui', () => {
    // À la maison minimale (ni poulie ni machine), l'haltère n'a pas de variante à la poulie.
    const f = { elevation_laterale_haltere: { semaines: 9, derniereHausse: null } };
    const maison = { materiel: 'maison_minimal', anciennete: '3_a_5_ans' };
    expect(avec({ profil: maison, routines: [routine('r1', ['elevation_laterale_haltere'])], faits: f })).toEqual([]);
    const cat = clone(CAT);
    cat.elevation_laterale_elastique = fiche('Élévation Latérale (Élastique)', 'elastique', 'elevation_laterale_elastique', 'isolation_epaules', ['deltoide_lateral']);
    const v = avec({ profil: maison, catalogue: cat, routines: [routine('r1', ['elevation_laterale_haltere'])], faits: f });
    expect(v.map((x) => x.vers)).toEqual(['elevation_laterale_elastique']);
    expect(v[0].garder).toBe('Garder les haltères');
  });

  test('une variante déjà dans le dossier ou écartée n’est jamais proposée', () => {
    const r = [routine('r1', ['elevation_laterale_poulie', 'elevation_laterale_haltere'])];
    expect(avec({ routines: r })).toEqual([]);
    expect(avec({ profil: { materiel: 'salle_complete', anciennete: '3_a_5_ans', exercices_ecartes: ['elevation_laterale_haltere'] } })).toEqual([]);
  });

  test('pure : l’entrée n’est pas modifiée, deux appels rendent la même chose', () => {
    const e = base(), avant = JSON.stringify(e);
    expect(G.variationsDuBloc(e)).toEqual(G.variationsDuBloc(e));
    expect(JSON.stringify(e)).toBe(avant);
  });
});

// ══ LES INVARIANTS ════════════════════════════════════════════════════════════════════════════════════════════════════
describe('266 — verifierVariations : I145 et I146 mordent chacun seul', () => {
  const fiche = (nom, equipement, mouvement, prim) => ({ nom, equipement, mouvement, schema_mouvement: 's_' + mouvement, muscles_primaires: prim, muscles_secondaires: [], mesure: 'charge_reps' });
  const CAT = {
    squat_barre: fiche('Squat (Barre)', 'barre', 'squat', ['quadriceps']),
    elevation_laterale_poulie: fiche('Élévation Latérale (Poulie)', 'poulie', 'lat', ['deltoide_lateral']),
    elevation_laterale_haltere: fiche('Élévation Latérale (Haltère)', 'haltere', 'lat', ['deltoide_lateral']),
    presse: fiche('Presse à Cuisses', 'machine', 'presse', ['quadriceps']),
  };
  const BLOC = { id: 'b', debut: '2026-11-02', semaines: 4, exercices: [] };
  const entree = (o) => Object.assign({ bloc: BLOC, jour: '2026-11-04', catalogue: CAT, profil: { materiel: 'salle_complete', anciennete: '3_a_5_ans' },
    routines: [{ id: 'r1', exercices: [{ exercise_slug: 'elevation_laterale_poulie' }, { exercise_slug: 'squat_barre' }] }], faits: {}, reponses: {}, carnet: false }, o || {});
  const carte = (o) => Object.assign({ slug: 'elevation_laterale_poulie', vers: 'elevation_laterale_haltere', muscle: 'deltoide_lateral', semaines: 8 }, o || {});

  test('une sortie légitime : aucune faute', () => {
    expect(G.verifierVariations(entree(), [carte()])).toEqual([]);
    expect(G.verifierVariations(entree(), [])).toEqual([]);
  });
  test('I145 : une barre lourde', () => {
    expect(G.verifierVariations(entree(), [carte({ slug: 'squat_barre', vers: 'elevation_laterale_haltere', muscle: 'quadriceps' })]).filter((f) => /barre lourde/.test(f)).length).toBe(1);
  });
  test('I145 : un exercice du bloc, une priorité', () => {
    expect(G.verifierVariations(entree({ bloc: Object.assign({}, BLOC, { exercices: ['elevation_laterale_poulie'] }) }), [carte()]).join('|')).toMatch(/I145 .*un exercice du bloc/);
    expect(G.verifierVariations(entree({ profil: { materiel: 'salle_complete', priorites: ['elevation_laterale_poulie'] } }), [carte()]).join('|')).toMatch(/I145 .*une priorité/);
  });
  test('I145 : deux pour le même muscle, plus de deux au total', () => {
    expect(G.verifierVariations(entree(), [carte(), carte()]).join('|')).toMatch(/I145 .*deux variations pour deltoide_lateral/);
    const trois = [carte(), carte({ muscle: 'a' }), carte({ muscle: 'b' })];
    expect(G.verifierVariations(entree(), trois).join('|')).toMatch(/I145 plus de 2 variations/);
  });
  test('I145 : la variante n’est ni un frère ni un cousin, ou hors de Ma salle, ou déjà dans le dossier', () => {
    expect(G.verifierVariations(entree(), [carte({ vers: 'presse' })]).join('|')).toMatch(/ni un frère ni un cousin/);
    const poulie = entree({ profil: { materiel: 'maison_minimal' } });
    expect(G.verifierVariations(poulie, [carte({ slug: 'elevation_laterale_haltere', vers: 'elevation_laterale_poulie' })]).join('|')).toMatch(/hors de Ma salle/);
    const dedans = entree({ routines: [{ id: 'r1', exercices: [{ exercise_slug: 'elevation_laterale_poulie' }, { exercise_slug: 'elevation_laterale_haltere' }] }] });
    expect(G.verifierVariations(dedans, [carte()]).join('|')).toMatch(/déjà dans le dossier/);
  });
  test('I145 : une carte hors de la 1re semaine du bloc', () => {
    expect(G.verifierVariations(entree({ jour: '2026-11-10' }), [carte()]).join('|')).toMatch(/I145 une variation hors de la 1re semaine/);
  });
  test('I146 : un exercice déjà répondu dans ce bloc, un carnet, un débutant', () => {
    expect(G.verifierVariations(entree({ reponses: { b: { elevation_laterale_poulie: 'garder' } } }), [carte()]).join('|')).toMatch(/I146 .*déjà répondu/);
    expect(G.verifierVariations(entree({ reponses: { autre: { elevation_laterale_poulie: 'garder' } } }), [carte()])).toEqual([]);
    expect(G.verifierVariations(entree({ carnet: true }), [carte()]).join('|')).toMatch(/I146 une variation en « Juste un carnet »/);
  });
});

// ══ LE DÉBUTANT : LA MÊME CARTE, SANS BLOC ═══════════════════════════════════════════════
describe('17/12/2026 — la marche de plus du débutant (8 semaines, stagnation ou non)', () => {
  const fiche = (nom, equipement, mouvement, prim, sec, extra) => Object.assign({ nom, equipement, mouvement, muscles_primaires: prim,
    muscles_secondaires: sec || [], mesure: 'charge_reps' }, extra || {});
  const CAT = {
    dev_machine: fiche('Développé Couché (Machine)', 'machine', 'developpe_couche', ['pectoraux'], ['triceps', 'deltoide_anterieur']),
    dev_haltere: fiche('Développé Couché (Haltères)', 'haltere', 'developpe_couche', ['pectoraux'], ['triceps', 'deltoide_anterieur']),
    presse_epaules_assis_machine: fiche('Développé Épaules (Machine)', 'machine', 'developpe_epaules', ['deltoide_anterieur'], ['triceps', 'deltoide_lateral']),
    developpe_militaire_haltere: fiche('Développé Épaules (Haltères)', 'haltere', 'developpe_epaules', ['deltoide_anterieur'], ['triceps', 'deltoide_lateral']),
    row_machine: fiche('Rowing (Machine)', 'machine', 'rowing', ['grand_dorsal'], ['biceps', 'haut_du_dos']),
    row_barre: fiche('Rowing (Barre)', 'barre', 'rowing', ['grand_dorsal'], ['biceps', 'haut_du_dos']),
    curl_poulie: fiche('Curl Biceps (Poulie)', 'poulie', 'curl', ['biceps'], []),
    curl_haltere: fiche('Curl Biceps (Haltère)', 'haltere', 'curl', ['biceps'], [])
  };
  const routine = (slugs) => ({ id: 'r1', nom: 'r1', exercices: slugs.map((s) => ({ exercise_slug: s })) });
  const fait = (semaines, derniereHausse) => ({ semaines, derniereHausse: derniereHausse || null });
  const base = (o) => Object.assign({ bloc: null, jour: '2026-11-04', catalogue: CAT, carnet: false, reponses: {},
    profil: { materiel: 'salle_complete', anciennete: 'moins_1_an' }, routines: [routine(['presse_epaules_assis_machine'])],
    faits: { presse_epaules_assis_machine: fait(8, '2026-11-01'), dev_machine: fait(9), row_machine: fait(8), curl_poulie: fait(12) } }, o || {});
  const avec = (o) => G.variationsDuBloc(base(o));

  test('sans bloc, record d’hier, 8 semaines : la carte vient, textes de la maquette, étiquette « UNE MARCHE DE PLUS »', () => {
    const [v] = avec();
    expect(v.slug).toBe('presse_epaules_assis_machine');
    expect(v.vers).toBe('developpe_militaire_haltere');
    expect(v.etiquette).toBe('UNE MARCHE DE PLUS');
    expect(v.titre).toMatch(/^Tu fais .* depuis 8 semaines\.$/);
    expect(v.detail).toMatch(/La charge sera à retrouver\.$/);
    expect([v.changer, v.garder]).toEqual(['Essayer', 'Plus tard']);
    expect(v.detail).not.toMatch(/plus basse|On la retrouve/);
  });
  test('7 semaines : rien', () => {
    expect(avec({ faits: { presse_epaules_assis_machine: fait(7) } })).toEqual([]);
  });
  test('DISCRIMINANT — jamais le développé couché aux haltères (installé seul, couché)', () => {
    expect(avec({ routines: [routine(['dev_machine'])] })).toEqual([]);
  });
  test('une marche à la fois : la barre n’est jamais proposée à un débutant', () => {
    expect(avec({ routines: [routine(['row_machine'])] })).toEqual([]);
  });
  test('DISCRIMINANT — la carte s’arrête à la charge libre : jamais la Smith, ni depuis la machine, ni depuis les haltères ; jamais la barre depuis la Smith', () => {
    const cat = clone(CAT);
    cat.dev_smith = fiche('Développé Couché (Machine Smith)', 'machine_smith', 'developpe_couche', ['pectoraux'], ['triceps', 'deltoide_anterieur']);
    cat.dev_barre = fiche('Développé Couché (Barre)', 'barre', 'developpe_couche', ['pectoraux'], ['triceps', 'deltoide_anterieur']);
    ['dev_machine', 'dev_haltere', 'dev_smith'].forEach((s) =>
      expect(avec({ catalogue: cat, routines: [routine([s])], faits: { [s]: fait(9) } })).toEqual([]));
  });
  test('une isolation : jamais', () => {
    expect(avec({ routines: [routine(['curl_poulie'])] })).toEqual([]);
  });
  test('« Plus tard » vaut pour la fenêtre de 28 jours ; la suivante la ramène', () => {
    const f = G.fenetreDuDebutant('2026-11-04');
    expect(avec({ reponses: { [f]: { presse_epaules_assis_machine: 'garder' } } })).toEqual([]);
    const suivante = G.fenetreDuDebutant('2026-12-02');
    expect(suivante).not.toBe(f);
    expect(avec({ jour: '2026-12-02', reponses: { [f]: { presse_epaules_assis_machine: 'garder' } } }).length).toBe(1);
  });
  test('DISCRIMINANT — après 3 « Plus tard » sur le même exercice la carte se tait ; 2 : elle revient', () => {
    const f1 = G.fenetreDuDebutant('2026-08-12'), f2 = G.fenetreDuDebutant('2026-09-09'), f3 = G.fenetreDuDebutant('2026-10-07');
    const f4 = G.fenetreDuDebutant('2026-11-04');
    expect(new Set([f1, f2, f3, f4]).size).toBe(4);
    const deux = { [f1]: { presse_epaules_assis_machine: 'garder' }, [f2]: { presse_epaules_assis_machine: 'garder' } };
    expect(avec({ reponses: deux }).length).toBe(1);
    expect(avec({ reponses: Object.assign({}, deux, { [f3]: { presse_epaules_assis_machine: 'garder' } }) })).toEqual([]);
    // un autre exercice reste proposé ; un « Essayer » n'est pas un refus
    const trois = Object.assign({}, deux, { [f3]: { presse_epaules_assis_machine: 'garder' } });
    expect(avec({ routines: [routine(['presse_epaules_assis_machine', 'row_machine'])], reponses: trois, faits: { presse_epaules_assis_machine: fait(8), row_machine: fait(8) } })).toEqual([]);
    expect(avec({ reponses: { [f1]: { presse_epaules_assis_machine: 'garder' }, [f2]: { presse_epaules_assis_machine: 'changer' }, [f3]: { presse_epaules_assis_machine: 'garder' } } }).length).toBe(1);
  });
  // 25/12/2026 (delta programme-de-ceux-qui-s-entrainent) — la limite compte ce qui a déjà été répondu.
  test('DISCRIMINANT — deux marches au plus d’une fenêtre à la suivante : deux « Essayer » la veille du changement de fenêtre ne s’ouvrent pas sur deux autres', () => {
    const avant = G.fenetreDuDebutant('2026-10-07');
    const deux = { [avant]: { a: 'changer', b: 'changer' } }, un = { [avant]: { a: 'changer' } };
    expect(avec({ reponses: deux })).toEqual([]);
    expect(avec({ reponses: un }).length).toBe(1);
    expect(avec({ reponses: { [avant]: { a: 'garder', b: 'garder' } } }).length).toBe(1);   // « Plus tard » revient à la fenêtre suivante
  });
  test('un carnet : rien ; le non-débutant garde sa règle (bloc, 1re semaine, 6 sans record)', () => {
    expect(avec({ carnet: true })).toEqual([]);
    expect(avec({ profil: { materiel: 'salle_complete', anciennete: '3_a_5_ans' } })).toEqual([]);
  });
  test('DISCRIMINANT — du tirage à la poulie à la traction assistée (1re marche de l\u2019échelle), machine d\u2019abord, sinon l\u2019élastique ; jamais les tractions', () => {
    const cat = clone(CAT);
    cat.tirage_poulie = fiche('Tirage Poitrine (Poulie)', 'poulie', 'tirage_vertical', ['grand_dorsal'], ['biceps', 'haut_du_dos']);
    cat.traction_assistee = fiche('Tractions Assistées (Machine)', 'machine', 'tirage_vertical', ['grand_dorsal'], ['biceps', 'haut_du_dos'], { echelle: 'tractions', echelle_rang: 1, charge: 'assistance' });
    cat.tractions_elastique = fiche('Tractions (Élastique)', 'elastique', 'tirage_vertical', ['grand_dorsal'], ['biceps', 'haut_du_dos'], { echelle: 'tractions', echelle_rang: 1, charge: 'assistance' });
    cat.tractions_barre = fiche('Tractions', 'aucun', 'tirage_vertical', ['grand_dorsal'], ['biceps'], { echelle: 'tractions', echelle_rang: 3 });
    const e = { catalogue: cat, routines: [routine(['tirage_poulie'])], faits: { tirage_poulie: fait(9) } };
    const [v] = avec(e);
    expect(v.vers).toBe('traction_assistee');
    expect(v.detail).toMatch(/règles l’aide/);
    delete cat.traction_assistee;
    expect(avec(e)[0].vers).toBe('tractions_elastique');
    delete cat.tractions_elastique;
    expect(avec(e)).toEqual([]);
    expect(G.verifierVariations(base(e), [{ slug: 'tirage_poulie', vers: 'tractions_barre', muscle: 'grand_dorsal' }]).join('|')).toMatch(/pas une marche de plus/);
  });
  test('I145/I146 : la carte du débutant passe la vérification ; une variante qui saute deux marches ne passe pas', () => {
    const e = base();
    expect(G.verifierVariations(e, G.variationsDuBloc(e))).toEqual([]);
    const cat = clone(CAT); cat.ep_barre = fiche('Développé Militaire (Barre)', 'barre', 'developpe_epaules', ['deltoide_anterieur'], ['triceps']);
    const faute = G.verifierVariations(Object.assign({}, e, { catalogue: cat }), [{ slug: 'presse_epaules_assis_machine', vers: 'ep_barre', muscle: 'deltoide_anterieur' }]);
    expect(faute.join('|')).toMatch(/pas une marche de plus/);
  });
});
