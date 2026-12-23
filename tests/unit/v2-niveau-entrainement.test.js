/** @jest-environment node */
//
// 272 — LE NIVEAU D'ENTRAÎNEMENT MONTE SEUL (« le débutant qui ne vieillit jamais »).
//
//   · `Profil.niveauCalcule` : min(années depuis la 1re séance, séances ÷ 50), la sortie précoce (6 mois, 24 séances, 6 semaines sans
//     hausse sur les gros mouvements travaillés), le verrou `debutant_fin` ;
//   · `Profil.changementDeNiveau` : jamais vers le bas, le choix de moins de 182 jours prime, rien pendant une décharge ou un test ;
//   · `faits.faitsDuNiveau` : les séances terminées (imports compris) et les gros mouvements de la fenêtre, câblés sur la table ;
// 23/12/2026 (Q62, décision d'Aurélien) — les tests qui épinglaient « les trois barres, une seule séance suffit » et « 1 à 3 ans » avant un an
// sont réécrits : tout polyarticulaire du programme compte (machines, poids du corps), travaillé au moins 4 séances dans les 6 semaines ; la
// durée (`anciennete`) et la façon de coacher (`debutant_fin`) sont deux faits.
//   · les phrases des écrans (annonce, « Voir ce qui change », fin d'un import).
global.self = global;
require('../../v2/js/modele.js');
require('../../v2/js/semaine.js');
require('../../v2/js/palier.js');
const Moteur = require('../../v2/js/moteur.js');
require('../../v2/js/periode.js');
require('../../v2/js/bilan.js');
require('../../v2/js/seance.js');
const Profil = require('../../v2/js/profil.js');
const Faits = require('../../v2/js/faits.js');
require('../../v2/js/generateur.js');

const JOUR = 86400000, AN = 365.25 * JOUR;
const MAINTENANT = new Date('2026-11-08T10:00:00.000Z');
// `n` séances étalées entre `annees` ans avant MAINTENANT et la veille ; la première tombe EXACTEMENT à `annees` ans.
const seances = (n, annees) => Array.from({ length: n }, (_, k) =>
  new Date(MAINTENANT.getTime() - annees * AN + (k * (annees * AN - JOUR)) / Math.max(1, n - 1)).toISOString());
const niveau = (n, annees, extra) => Profil.niveauCalcule(Object.assign({ seances: seances(n, annees), mouvements: [], debutantFin: null, aujourdhui: MAINTENANT }, extra || {}));

describe('272 — niveauCalcule : les années d’entraînement', () => {
  test('40 séances en 3 ans : moins d’un an (le nombre de séances limite)', () => {
    expect(niveau(40, 3).cle).toBe('moins_1_an');
  });
  test('la 50ᵉ séance : 1 à 3 ans, jamais 3 à 5 ans (50 séances = 1 an, même après 3 ans)', () => {
    expect(niveau(50, 3).cle).toBe('1_a_3_ans');
    expect(niveau(149, 3).cle).toBe('1_a_3_ans');
  });
  test('exactement 3,0 ans et 150 séances : 3 à 5 ans ; 5 ans et 250 séances : plus de 5 ans', () => {
    expect(niveau(150, 3).cle).toBe('3_a_5_ans');
    expect(niveau(250, 5).cle).toBe('plus_5_ans');
    expect(niveau(249, 5).cle).toBe('3_a_5_ans');
  });
  test('aucune séance : rien (cle null)', () => {
    expect(Profil.niveauCalcule({ seances: [], mouvements: [], aujourdhui: MAINTENANT }).cle).toBeNull();
    expect(Profil.changementDeNiveau({ anciennete: null }, Profil.niveauCalcule({ seances: [], aujourdhui: MAINTENANT }), MAINTENANT, false)).toBeNull();
  });
  test('un import compte : une séance donnée par son seul instant, ou par { debut }', () => {
    const l = seances(60, 2);
    expect(Profil.niveauCalcule({ seances: l.map((debut) => ({ debut })), aujourdhui: MAINTENANT }).cle).toBe('1_a_3_ans');
  });
  test('le résultat ne porte aucun nombre de séances (jamais l’assiduité)', () => {
    expect(Object.keys(niveau(60, 2)).sort()).toEqual(['cle', 'mouvements', 'premiere', 'sortiePrecoce']);
  });
  test('les cas réels (pour info) : aurel_br, Profil B, Profil C, Profil D, Profil A', () => {
    expect(niveau(630, 3.4).cle).toBe('3_a_5_ans');
    expect(niveau(253, 3.0).cle).toBe('3_a_5_ans');
    expect(niveau(91, 1.8).cle).toBe('1_a_3_ans');
    expect(niveau(180, 1.5).cle).toBe('1_a_3_ans');
    expect(niveau(153, 1.4).cle).toBe('1_a_3_ans');
    // déclaré 3_a_5_ans : aucun changement ; vide : le niveau calculé
    expect(Profil.changementDeNiveau({ anciennete: '3_a_5_ans' }, niveau(630, 3.4), MAINTENANT, false)).toBeNull();
    expect(Profil.changementDeNiveau({ anciennete: null }, niveau(253, 3.0), MAINTENANT, false)).toEqual({ de: null, vers: '3_a_5_ans', precoce: false, sortDuDebutant: false });
    expect(Profil.changementDeNiveau({ anciennete: null }, niveau(91, 1.8), MAINTENANT, false)).toEqual({ de: null, vers: '1_a_3_ans', precoce: false, sortDuDebutant: false });
  });
});

describe('272 — la sortie précoce du statut débutant', () => {
  // 7 mois, 30 séances : « moins d’un an » par le calcul ; la sortie précoce dépend des mouvements travaillés.
  const sept = () => seances(30, 7 / 12);
  const m = (slug, n, jourDuRecord) => ({ slug, seances: n, jourDuRecord });
  const plateau = () => [m('presse_a_cuisses', 6, '2026-08-01'), m('tirage_poitrine_poulie', 8, '2026-07-10')];
  const calc = (o) => Profil.niveauCalcule(Object.assign({ seances: sept(), mouvements: plateau(), debutantFin: null, aujourdhui: MAINTENANT }, o || {}));

  test('6 mois, 24 séances, deux gros mouvements travaillés et aucune hausse depuis 6 semaines : la sortie, le plus travaillé d’abord ; la DURÉE ne bouge pas', () => {
    expect(calc()).toMatchObject({ cle: 'moins_1_an', sortiePrecoce: true, mouvements: ['tirage_poitrine_poulie', 'presse_a_cuisses'] });
  });
  test('une hausse dans les 6 semaines sur UN mouvement travaillé : reste débutant ; à 42 jours juste, elle est sortie de la fenêtre', () => {
    expect(calc({ mouvements: [plateau()[0], m('tirage_poitrine_poulie', 8, '2026-10-20')] })).toMatchObject({ cle: 'moins_1_an', sortiePrecoce: false, mouvements: [] });
    expect(calc({ mouvements: [plateau()[0], m('tirage_poitrine_poulie', 8, '2026-09-28')] }).sortiePrecoce).toBe(false);   // 41 jours
    expect(calc({ mouvements: [plateau()[0], m('tirage_poitrine_poulie', 8, '2026-09-27')] }).sortiePrecoce).toBe(true);    // 42 jours
  });
  test('un mouvement ne compte que travaillé 4 séances (le minimum du plateau du moteur) : une absence, un exercice tout neuf ne font pas un plateau', () => {
    const n = Moteur.SEUIL_COMPTEUR;
    expect(calc({ mouvements: [m('presse_a_cuisses', n, '2026-08-01'), m('tirage_poitrine_poulie', n, '2026-08-01')] }).sortiePrecoce).toBe(true);
    expect(calc({ mouvements: [m('presse_a_cuisses', n - 1, '2026-08-01'), m('tirage_poitrine_poulie', n - 1, '2026-08-01')] }).sortiePrecoce).toBe(false);
    expect(calc({ mouvements: [m('presse_a_cuisses', 1, '2026-08-01')] }).sortiePrecoce).toBe(false);
    // changer de machine : le nouvel exercice monte (ses premières séances), mais pas encore 4 séances : il ne compte pas
    expect(calc({ mouvements: plateau().concat(m('chest_press_machine', 2, '2026-11-05')) }).sortiePrecoce).toBe(true);
  });
  test('deux mouvements travaillés au moins ; un seul suffit si la personne n’en fait qu’un ; aucun : pas de plateau', () => {
    expect(calc({ mouvements: [plateau()[0], m('chest_press_machine', 2, '2026-08-01')] }).sortiePrecoce).toBe(false);
    expect(calc({ mouvements: [plateau()[0]] }).sortiePrecoce).toBe(true);
    expect(calc({ mouvements: [] }).sortiePrecoce).toBe(false);
  });
  test('moins de 6 mois ou moins de 24 séances : pas de sortie', () => {
    expect(calc({ seances: seances(30, 5 / 12) }).sortiePrecoce).toBe(false);
    expect(calc({ seances: seances(23, 7 / 12) }).sortiePrecoce).toBe(false);
    expect(calc({ seances: seances(24, 7 / 12) }).sortiePrecoce).toBe(true);
  });
  test('LE VERROU : `debutant_fin` posée, plus rien à constater, et le coach ne revient jamais au débutant', () => {
    expect(calc({ debutantFin: '2026-09-01' })).toMatchObject({ cle: 'moins_1_an', sortiePrecoce: false });
    expect(Profil.estDebutant({ anciennete: 'moins_1_an', debutant_fin: '2026-09-01' })).toBe(false);
  });
  test('la sortie précoce ne concerne que « moins d’un an » : à 1 an et plus, rien à constater', () => {
    expect(niveau(60, 2, { mouvements: plateau() }).sortiePrecoce).toBe(false);
  });
});

describe('Q62 (23/12/2026) — la durée et le niveau : une seule lecture pour qui coache', () => {
  const sorti = { anciennete: 'moins_1_an', debutant_fin: '2026-11-08' };
  test('`ancienneteDuCoach` : la tranche déclarée, sauf la sortie précoce ; `estDebutant` la lit', () => {
    ['moins_1_an', '1_a_3_ans', '3_a_5_ans', 'plus_5_ans'].forEach((a) => expect(Profil.ancienneteDuCoach({ anciennete: a })).toBe(a));
    expect(Profil.ancienneteDuCoach({ anciennete: null })).toBeNull();
    expect(Profil.ancienneteDuCoach(null)).toBeNull();
    expect(Profil.ancienneteDuCoach(sorti)).toBe('1_a_3_ans');
    // `debutant_fin` ne touche qu'à « moins d'un an » : ensuite, la durée parle
    expect(Profil.ancienneteDuCoach({ anciennete: '3_a_5_ans', debutant_fin: '2026-11-08' })).toBe('3_a_5_ans');
    expect(Profil.estDebutant({ anciennete: 'moins_1_an' })).toBe(true);
    expect(Profil.estDebutant(sorti)).toBe(false);
    expect(Profil.profilDuCoach(sorti)).toEqual({ anciennete: '1_a_3_ans', debutant_fin: '2026-11-08' });
    expect(sorti.anciennete).toBe('moins_1_an');
  });
  test('le moteur, le générateur et la reco le reçoivent par là : aucune option « anciennete » d’app.js ne lit la colonne nue, sauf le plafond d’un objectif', () => {
    const APP = require('fs').readFileSync(require('path').join(__dirname, '../../v2/js/app.js'), 'utf8');
    const nues = (APP.match(/anciennete: ?\(?(?:p|profil)\b[^,\n]*/g) || []).filter((x) => !/ancienneteDuCoach/.test(x));
    expect(nues.every((x) => /^anciennete: (?:profil \? profil\.anciennete : null|profil\.anciennete)$/.test(x))).toBe(true);
    expect(nues.length).toBe(4);                              // les quatre appels de `THObjectif` : une durée
    expect(APP).not.toMatch(/Reco\.vue\('[a-z]+', profil,/);
  });
  test('changementDeNiveau : la sortie précoce ne change que le coaching ; l’an venu, la durée se dit, sans sortir deux fois du débutant', () => {
    const precoce = { cle: 'moins_1_an', sortiePrecoce: true, mouvements: ['squat_barre'] };
    expect(Profil.changementDeNiveau({ anciennete: 'moins_1_an' }, precoce, MAINTENANT, false))
      .toEqual({ de: 'moins_1_an', vers: 'moins_1_an', precoce: true, sortDuDebutant: true });
    expect(Profil.changementDeNiveau({ anciennete: null }, precoce, MAINTENANT, false)).toBeNull();        // jamais coachée en débutant
    expect(Profil.changementDeNiveau({ anciennete: 'moins_1_an', anciennete_choisie_le: '2026-10-08' }, precoce, MAINTENANT, false)).toBeNull();
    expect(Profil.changementDeNiveau(sorti, niveau(60, 2), MAINTENANT, false)).toEqual({ de: 'moins_1_an', vers: '1_a_3_ans', precoce: false, sortDuDebutant: false });
  });
  test('la ligne du Profil : rien d’ordinaire, le fait après une sortie avant un an', () => {
    expect(Profil.phraseSortiAvantUnAn({ anciennete: 'moins_1_an' })).toBeNull();
    expect(Profil.phraseSortiAvantUnAn(sorti)).toBe('Je ne te coache plus en débutant.');
    expect(Profil.phraseSortiAvantUnAn({ anciennete: '1_a_3_ans', debutant_fin: '2026-11-08' })).toBeNull();
  });
});

describe('272 — changementDeNiveau : jamais vers le bas, le choix prime, la décharge attend', () => {
  const calc13 = niveau(60, 2);                          // 1_a_3_ans
  test('la déclaration plus haute reste : plus_5_ans + calcul 1 à 3 ans = aucun changement', () => {
    expect(Profil.changementDeNiveau({ anciennete: 'plus_5_ans' }, calc13, MAINTENANT, false)).toBeNull();
    expect(Profil.changementDeNiveau({ anciennete: '1_a_3_ans' }, calc13, MAINTENANT, false)).toBeNull();
  });
  test('débutant déclaré : monte', () => {
    expect(Profil.changementDeNiveau({ anciennete: 'moins_1_an' }, calc13, MAINTENANT, false)).toEqual({ de: 'moins_1_an', vers: '1_a_3_ans', precoce: false, sortDuDebutant: true });
  });
  test('null = le rang le plus bas : « moins d’un an » calculé ne remplace pas un profil vide (il ne le fait pas débutant)', () => {
    expect(Profil.changementDeNiveau({ anciennete: null }, niveau(10, 0.2), MAINTENANT, false)).toBeNull();
  });
  const jourAvant = (n) => new Date(MAINTENANT.getTime() - n * JOUR).toISOString().slice(0, 10);
  test('un choix d’il y a 100 jours : aucun changement ; il y a 200 jours : changement ; 181 / 182 jours : la borne', () => {
    expect(Profil.changementDeNiveau({ anciennete: 'moins_1_an', anciennete_choisie_le: jourAvant(100) }, calc13, MAINTENANT, false)).toBeNull();
    expect(Profil.changementDeNiveau({ anciennete: 'moins_1_an', anciennete_choisie_le: jourAvant(200) }, calc13, MAINTENANT, false)).toEqual({ de: 'moins_1_an', vers: '1_a_3_ans', precoce: false, sortDuDebutant: true });
    expect(Profil.changementDeNiveau({ anciennete: 'moins_1_an', anciennete_choisie_le: jourAvant(181) }, calc13, MAINTENANT, false)).toBeNull();
    expect(Profil.changementDeNiveau({ anciennete: 'moins_1_an', anciennete_choisie_le: jourAvant(182) }, calc13, MAINTENANT, false)).not.toBeNull();
  });
  test('décharge, semaine de mesure, « J’ai mal » (bloque) : aucun changement', () => {
    expect(Profil.changementDeNiveau({ anciennete: 'moins_1_an' }, calc13, MAINTENANT, true)).toBeNull();
  });
});

describe('272 — faits.faitsDuNiveau : séances terminées et gros mouvements de la fenêtre', () => {
  // Les fiches RÉELLES du catalogue (muscles, matériel, mesure) : c'est `Moteur.estPolyarticulaire` qui dit « gros mouvement ».
  const INDEX = {};
  require('./fixtures/catalogue-reel-extrait.json').forEach((f) => { INDEX[f.slug] = f; });
  const corpusDe = (lignes) => {
    const seancesL = [], series = [];
    lignes.forEach(([jour, slug, charge, statut, reps], i) => {
      const id = 's' + i, debut = jour + 'T09:00:00.000Z';
      seancesL.push({ id, debut, fin: statut === 'en_cours' ? null : jour + 'T10:00:00.000Z', statut: statut || 'terminee' });
      [1, 2, 3].forEach((r) => series.push({ id: id + '-' + r, session_id: id, exercise_slug: slug, type_serie: 'travail', reps: reps || 5, charge_kg: charge, rang: r, validee_a: debut }));
    });
    seancesL.sort((a, b) => (a.debut < b.debut ? 1 : -1));
    return { seances: seancesL, series, exercices: Object.values(INDEX), seriesDe: (id) => series.filter((x) => x.session_id === id), catalogue: () => INDEX, journal: [] };
  };
  const J = '2026-11-08T10:00:00.000Z';
  const lire = (lignes) => Faits.creer().faitsDuNiveau(corpusDe(lignes), J).mouvements.sort((a, b) => (a.slug < b.slug ? -1 : 1));
  test('toutes les séances terminées comptent (un import sans fin aussi) ; la séance en cours non', () => {
    const c = corpusDe([['2026-10-01', 'curl_biceps_haltere', 10], ['2026-10-03', 'curl_biceps_haltere', 10], ['2026-10-05', 'curl_biceps_haltere', 10, 'en_cours']]);
    c.seances.find((x) => x.debut.startsWith('2026-10-03')).fin = null;     // un import « sans heure de fin »
    const f = Faits.creer().faitsDuNiveau(c, J);
    expect(f.seances.length).toBe(2);
    expect(Faits.creer().faitsDuNiveau(corpusDe([['2026-10-05', 'curl_biceps_haltere', 10, 'en_cours']]), J).seances).toEqual([]);
  });
  test('la barre, la machine et le poids du corps : les séances de la fenêtre et le jour de la dernière hausse (la table des records)', () => {
    expect(lire([['2026-08-01', 'squat_barre', 100], ['2026-10-20', 'squat_barre', 105], ['2026-10-25', 'presse_a_cuisses', 80], ['2026-11-01', 'presse_a_cuisses', 80],
      ['2026-10-02', 'tractions', null, null, 5], ['2026-10-09', 'tractions', null, null, 6]])).toEqual([
      { slug: 'presse_a_cuisses', seances: 2, jourDuRecord: '2026-10-25', remonte: false },
      { slug: 'squat_barre', seances: 1, jourDuRecord: '2026-10-20', remonte: false },
      { slug: 'tractions', seances: 2, jourDuRecord: '2026-10-09', remonte: true }]);        // une rep de plus au poids du corps est une hausse
  });
  test('hors de la fenêtre, une isolation, un élastique (sa tension n’a pas de kilos), un cardio : rien', () => {
    expect(lire([['2026-08-01', 'squat_barre', 100], ['2026-10-25', 'curl_biceps_haltere', 15], ['2026-10-25', 'leg_curl_assis', 30],
      ['2026-10-25', 'rowing_elastique', null], ['2026-10-26', 'velo_machine', null]].map((l) => (l[1] === 'velo_machine' ? [l[0], l[1], null, null, null] : l)))
      .filter((m) => m.slug !== 'velo_machine')).toEqual([]);
  });
  test('LE DÉFAUT CORRIGÉ : 5 semaines de pause puis une séance ne font plus un plateau ; 6 semaines de travail sans hausse, oui', () => {
    const jour = (n) => new Date(Date.parse(J) - n * JOUR).toISOString().slice(0, 10);
    const n = (lignes) => { const f = Faits.creer().faitsDuNiveau(corpusDe(lignes), J);
      return Profil.niveauCalcule({ seances: seances(30, 7 / 12), mouvements: f.mouvements, debutantFin: null, aujourdhui: MAINTENANT }); };
    const avant = [80, 73, 66, 59, 52, 45].reduce((l, j) => l.concat([[jour(j), 'squat_barre', 100 - j / 10], [jour(j), 'presse_a_cuisses', 150 - j]]), []);
    expect(n(avant.concat([[jour(3), 'squat_barre', 95], [jour(3), 'presse_a_cuisses', 100]])).sortiePrecoce).toBe(false);
    const travail = [38, 31, 24, 17, 10, 3].reduce((l, j) => l.concat([[jour(j), 'squat_barre', 95], [jour(j), 'presse_a_cuisses', 100]]), []);
    expect(n(avant.concat(travail))).toMatchObject({ cle: 'moins_1_an', sortiePrecoce: true, mouvements: ['presse_a_cuisses', 'squat_barre'] });
    // Une remontée après une pause : la charge monte à chaque séance, sous les records d'avant. Ce n'est pas un plateau.
    const remontee = [31, 24, 17, 10].reduce((l, j, i) => l.concat([[jour(j), 'squat_barre', 75 + 5 * i], [jour(j), 'presse_a_cuisses', 85 + 5 * i]]), []);
    expect(n(avant.concat(remontee)).sortiePrecoce).toBe(false);
  });
  test('la fenêtre se lit sur `PLATEAU_JOURS` du profil : aucun « 42 » recopié dans la fonction', () => {
    const SRC = require('fs').readFileSync(require('path').join(__dirname, '../../v2/js/faits.js'), 'utf8');
    const f = SRC.match(/function faitsDuNiveau\b[\s\S]*?\n    }\n/)[0];
    expect(f).toContain('PLATEAU_JOURS');
    expect(f).not.toMatch(/\b4[24]\b/);
  });
});

describe('272 — les phrases des écrans', () => {
  test('l’annonce : titre, fait, ligne grise, liens (débutant → 1 à 3 ans)', () => {
    const a = Profil.annonceDeNiveau({ de: 'moins_1_an', vers: '1_a_3_ans', premiere: '2025-11-12T09:00:00.000Z', precoce: false, sortDuDebutant: true, mouvements: [] });
    expect(a.surtitre).toBe('Nouveau niveau');
    expect(a.titre).toBe('1 à 3 ans d’entraînement, depuis aujourd’hui.');
    expect(a.fait).toBe('Ta première séance notée date du 12\u00a0nov.\u00a02025.');
    expect(a.gris).toBe('Le coach monte maintenant selon ta zone et ta réserve.');
    expect(a.voir).toBe(true);
    expect(a.annule).toBe('Entraînement : Moins d’un an, gardé.');
  });
  test('sortie précoce : le titre ne parle que du coaching, jamais d’une durée ; le fait dit les mouvements, par leur nom du catalogue', () => {
    const a = (mouvements) => Profil.annonceDeNiveau({ de: 'moins_1_an', vers: 'moins_1_an', precoce: true, sortDuDebutant: true, mouvements });
    expect(a(['Squat']).titre).toBe('Je ne te coache plus en débutant.');
    expect(JSON.stringify(a(['Squat']))).not.toMatch(/ans? d’entraînement|Moins d’un an/);
    expect(a(['Squat']).gris).toBe('Le coach monte maintenant selon ta zone et ta réserve.');
    expect(a(['Squat']).annule).toBe('Je continue à te coacher en débutant.');
    const f = (l) => a(l).fait;
    expect(f(['Tractions'])).toBe('Tractions : aucune hausse depuis 6 semaines.');
    expect(f(['Presse à Cuisses', 'Tirage Poitrine'])).toBe('Presse à Cuisses et Tirage Poitrine : aucune hausse depuis 6 semaines.');
    expect(f(['A', 'B', 'C', 'D'])).toBe('A, B, C et un autre : aucune hausse depuis 6 semaines.');
    expect(f(['A', 'B', 'C', 'D', 'E'])).toBe('A, B, C et deux autres : aucune hausse depuis 6 semaines.');
    expect(f(['Développé Couché', 'Développé Couché'])).toBe('Développé Couché : aucune hausse depuis 6 semaines.');   // barre et haltères : un nom
  });
  test('l’an venu, après une sortie avant un an : la durée seule, ni « ce qui change » ni la ligne du débutant une 2e fois', () => {
    const a = Profil.annonceDeNiveau({ de: 'moins_1_an', vers: '1_a_3_ans', premiere: '2025-11-12T09:00:00.000Z', precoce: false, sortDuDebutant: false });
    expect(a).toMatchObject({ titre: '1 à 3 ans d’entraînement, depuis aujourd’hui.', gris: null, voir: false });
  });
  test('Q63 — « Les montées s’espacent » : à la sortie du débutant (avant un an ou à un an), une fois ; jamais aux autres passages', () => {
    const PHRASE = 'Les montées s’espacent : c’est la suite normale des premiers mois. Une rep de plus est aussi un progrès.';
    const dit = (a) => Profil.annonceDeNiveau(Object.assign({ premiere: '2025-11-12T09:00:00.000Z' }, a)).suite;
    expect(dit({ de: 'moins_1_an', vers: 'moins_1_an', precoce: true, sortDuDebutant: true, mouvements: ['Squat'] })).toBe(PHRASE);
    expect(dit({ de: 'moins_1_an', vers: '1_a_3_ans', precoce: false, sortDuDebutant: true })).toBe(PHRASE);
    expect(dit({ de: 'moins_1_an', vers: '1_a_3_ans', precoce: false, sortDuDebutant: false })).toBeNull();   // l'an venu, après une sortie avant un an : déjà dit
    expect(dit({ de: '1_a_3_ans', vers: '3_a_5_ans' })).toBeNull();
    expect(dit({ de: null, vers: '1_a_3_ans' })).toBeNull();
    // Nulle part ailleurs dans le code servi.
    const fs = require('fs'), dossier = require('path').join(__dirname, '../../v2/js');
    const fois = fs.readdirSync(dossier).filter((f) => f.endsWith('.js'))
      .reduce((n, f) => n + fs.readFileSync(require('path').join(dossier, f), 'utf8').split('Les montées s’espacent').length - 1, 0);
    expect(fois).toBe(1);
  });
  test('1 à 3 → 3 à 5 : la ligne des objectifs ; 3 à 5 → plus de 5 : aucune ligne, pas de lien', () => {
    const b = Profil.annonceDeNiveau({ de: '1_a_3_ans', vers: '3_a_5_ans', premiere: '2023-03-03T09:00:00.000Z' });
    expect(b.titre).toBe('3 à 5 ans d’entraînement, depuis aujourd’hui.');
    expect(b.gris).toBe('Tes objectifs visent maintenant 15 % par an au lieu de 20 %.');
    expect(b.voir).toBe(true);
    const c = Profil.annonceDeNiveau({ de: '3_a_5_ans', vers: 'plus_5_ans', premiere: '2020-03-03T09:00:00.000Z' });
    expect(c.titre).toBe('Plus de 5 ans d’entraînement, depuis aujourd’hui.');
    expect(c.gris).toBeNull();
    expect(c.voir).toBe(false);
  });
  test('« Voir ce qui change » : le tableau du débutant (5 lignes) et la ligne des objectifs', () => {
    expect(Profil.lignesDeCeQuiChange({ de: 'moins_1_an', vers: '1_a_3_ans', sortDuDebutant: true }, 'force').map((l) => l.quoi)).toEqual(['Montée', 'Série ratée', 'Programme', 'Dégressive', 'Tes records']);
    // Q13 : la ligne « Programme » n'existe que pour les spécialités à cycles
    expect(Profil.lignesDeCeQuiChange({ de: 'moins_1_an', vers: '1_a_3_ans', sortDuDebutant: true }, 'force').find((l) => l.quoi === 'Programme').apres).toBe('Une carte te propose de passer en cycles');
    expect(Profil.lignesDeCeQuiChange({ de: 'moins_1_an', vers: 'moins_1_an', sortDuDebutant: true }, 'muscle').map((l) => l.quoi)).toEqual(['Montée', 'Série ratée', 'Dégressive', 'Tes records']);
    expect(Profil.lignesDeCeQuiChange({ de: '1_a_3_ans', vers: '3_a_5_ans' })).toEqual([{ quoi: 'Objectifs', avant: '20 % par an', apres: '15 % par an' }]);
    expect(Profil.lignesDeCeQuiChange({ de: '3_a_5_ans', vers: 'plus_5_ans' })).toEqual([]);
  });
  test('fin d’un import : la carte « Ton niveau » seulement au-dessus de la déclaration ; les choix sont au-dessus du calculé', () => {
    const c = niveau(200, 3.4);
    const carte = Profil.carteDeNiveauImport({ anciennete: '1_a_3_ans' }, c);
    expect(carte.titre).toBe('3 à 5 ans d’entraînement, d’après ton historique.');
    expect(carte.fait).toMatch(/^Ta première séance importée date du \d+(?:er)? \S+ \d{4}\.$/);
    expect(carte.au_dessus.map((n) => n.cle)).toEqual(['plus_5_ans']);
    expect(Profil.carteDeNiveauImport({ anciennete: '3_a_5_ans' }, c)).toBeNull();
    expect(Profil.carteDeNiveauImport({ anciennete: 'plus_5_ans' }, c)).toBeNull();
  });
  test('les deux colonnes sont lues et écrites', () => {
    expect(Profil.champsEcrits({ debutant_fin: '2026-11-08', anciennete_choisie_le: '2026-11-08' })).toEqual({ debutant_fin: '2026-11-08', anciennete_choisie_le: '2026-11-08' });
  });
});

// ══ LE BLOCAGE : le questionnaire d'abord ═══════════════════════════════════════════════════════════════════════════════
describe('272 — niveauBloque (app.js) : rien tant que l’écran du questionnaire est ouvert', () => {
  const fs = require('fs'), path = require('path'), vm = require('vm');
  const APP = fs.readFileSync(path.join(__dirname, '../../v2/js/app.js'), 'utf8');
  const m = APP.match(/^  function niveauBloque\b[\s\S]*?^  }/m);
  // Tout le reste est calme : ni décharge, ni test, ni douleur, aucune séance ouverte. Seul le questionnaire varie.
  const bloque = (profil, questionnaire, reprise, figures) => {
    const ctx = { profil, questionnaire, seance: null, repriseDuJour: () => reprise === true, figuresDuJour: () => (figures === true ? {} : null), jourDuJour: () => '2026-11-08', semaineAllegeeEnCours: () => false,
      testDesCartes: () => null, faits: { douleursParExercice: () => ({}) }, corpus: () => ({}), seriesDe: () => [] };
    vm.createContext(ctx);
    vm.runInContext(m[0], ctx);
    return vm.runInContext('niveauBloque()', ctx);
  };
  test('l’écran du questionnaire ouvert : bloqué (terminé ou non)', () => {
    expect(bloque({ questionnaire_fait_le: null }, { ecran: 'toi' })).toBe(true);
    expect(bloque({ questionnaire_fait_le: '2026-10-01T09:00:00Z' }, { ecran: 'toi' })).toBe(true);
  });
  test('une carte de reprise attend sa réponse (les charges, ou les figures) : bloqué, elle dit « Ton niveau ne change pas »', () => {
    expect(bloque({ questionnaire_fait_le: '2026-10-01T09:00:00Z' }, null, true)).toBe(true);
    expect(bloque({ questionnaire_fait_le: '2026-10-01T09:00:00Z' }, null, false, true)).toBe(true);
  });
  test('questionnaire_fait_le vide mais l’écran fermé (un compte d’avant le questionnaire) : l’évaluation passe', () => {
    expect(bloque({ questionnaire_fait_le: null }, null)).toBe(false);
    expect(bloque({ questionnaire_fait_le: '2026-10-01T09:00:00Z' }, null)).toBe(false);
  });
  test('Q64 — « On repart en douceur ? » attend sa réponse (« Ton niveau ne change pas ») : le niveau attend la prochaine ouverture', () => {
    expect(bloque({ questionnaire_fait_le: null }, null, true)).toBe(true);
  });
});

describe('272 — l’ordre dans chargerProfil : le questionnaire décide de s’ouvrir AVANT que le niveau s’évalue', () => {
  test('niveauSuitLeProfil() vient après ouvrirQuestionnaireSiDu() (sinon l’ancienneté s’écrit avant la réponse)', () => {
    const APP = require('fs').readFileSync(require('path').join(__dirname, '../../v2/js/app.js'), 'utf8');
    // 23/12/2026 — ce qui suit la ligne du serveur vit dans `leProfilDuServeurEstLu` (les deux chemins de `chargerProfil` l'appellent).
    expect(APP.match(/^  async function chargerProfil\b[\s\S]*?^  }/m)[0].match(/leProfilDuServeurEstLu\(\);/g).length).toBe(2);
    const f = APP.match(/^  function leProfilDuServeurEstLu\b[\s\S]*?^  }/m)[0];
    expect(f.indexOf('ouvrirQuestionnaireSiDu();')).toBeGreaterThan(0);
    expect(f.indexOf('niveauSuitLeProfil();')).toBeGreaterThan(f.indexOf('ouvrirQuestionnaireSiDu();'));
  });
});
