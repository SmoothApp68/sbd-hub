/** @jest-environment node */
//
// FICHE DE SPÉCIALITÉ (26/11/2026) — `Modele.SPECIALITES` et `Modele.specialiteDe` : ce que le but d'entraînement change, à UN seul endroit.
//
// La TABLE DE VÉRITÉ ci-dessous est écrite en dur, champ par champ et clé par clé : c'est le seul endroit où vivent les littéraux (les invariants R4,
// I148, I125, I100 et I40 gardent le leur : un invariant qui lirait la table vérifierait la table avec elle-même). Les colonnes : force, muscle,
// les_deux, forme, calisthenie, sans_reponse. Pas de commentaire de mesure ici : la valeur est celle du code d'avant la fiche, à l'identique.
const fs = require('fs');
const path = require('path');
require('../../v2/js/modele.js');
require('../../v2/js/palier.js');   // la réaction au raté lit la réserve notée (`Palier.reserveDeSerie`)
const Modele = global.THModele || require('../../v2/js/modele.js');
const Profil = require('../../v2/js/profil.js');

const CLES = ['force', 'muscle', 'les_deux', 'forme', 'calisthenie', 'sans_reponse'];
const L = 'lourd', M = 'mix', H = 'hypertrophie';
// champ → valeurs, dans l'ordre de CLES
const TROIS_ZONES = ['tout', 'haut', 'bas'], MUSCLE_LIBRE = ['haut', 'bas', 'pousser', 'tirer', 'tout'], MUSCLE_EN_PLUS = ['haut', 'bas', 'pousser', 'tirer'];
const VERITE = {
  'programme.gabarit': ['familles', 'standard', 'familles', 'corps_entier', 'calisthenie', 'standard'],
  'programme.reps': [[5, 7, 12], [8, 9, 12], [5, 9, 12], [9, 12, 15], [8, 9, 12], [8, 9, 12]],
  'programme.seriesPrincipal': [4, 3, 4, 3, 3, 3],
  'programme.pause': [true, false, false, false, false, false],
  'programme.cycles': [true, false, true, false, false, false],
  // 30/12/2026 : ce qui reste et ce qui part d'abord quand la limite de temps fait retirer des exercices.
  'programme.jourDeBarre.squat_barre': [2, null, 2, null, null, null],
  'programme.jourDeBarre.developpe_couche_barre': [2, null, 2, null, null, null],
  'programme.petitsSiPresse': [['deltoide_lateral', 'deltoide_posterieur', 'mollets', 'biceps'], undefined, undefined, undefined, undefined, undefined],
  'programme.ratios': [true, false, true, false, false, false],
  'programme.entretienForce': [false, true, false, false, true, true],
  'blocs.menu': ['force', 'complet', 'complet', 'force', 'force', 'complet'],
  'blocs.premier': [L, M, L, M, M, H],   // sans_reponse : Hypertrophie (décision du 12/12/2026)
  'blocs.suivant': ['intensifier', 'alterner', 'intensifier', 'mix', 'intensifier', 'hypertrophie'],
  'blocs.grosseParDefaut': [false, false, false, false, false, false],
  'blocs.grosseSurHypProposee': [false, false, false, false, false, false],
  'mots.deForce': [true, false, true, false, false, false],
  'annee.suite': [' sous la barre', ', série après série', ' sous la barre', ' en mouvement', ' au poids du corps', ', série après série'],
  'annee.barre': [true, false, true, false, false, false],
  'seance.proteger': [{ barre: 'charge', autre: 'charge' }, { barre: 'volume', autre: 'volume' }, { barre: 'charge', autre: 'volume' },
    { barre: 'rien', autre: 'rien' }, { barre: 'rien', autre: 'rien' }, { barre: 'rien', autre: 'rien' }],
  'seance.prudente': [false, false, false, true, false, false],
  'seance.protegee': [false, false, false, true, false, false],
  'chauffes.douces': [false, false, false, true, false, false],
  'habiletes': [false, false, false, false, true, false],
  'semaineDeForme': [false, false, false, true, false, false],
  // 27/11/2026 : la façon proposée d'abord en semaine de mesure (Forme : la série de mesure ; les autres buts : « Viser mon max »)
  'testParDefaut': ['max', 'max', 'max', 'serie', 'max', 'max'],
  // 15/12/2026 — la décharge prévue propose « Continuer » d'abord au muscle (carte « Décharge » / « Continuer »)
  'dechargeFacultative': [false, true, false, true, true, true],
  // 18/12/2026 — la carte « séries plus légères » : Force et Les deux la conseillent (proposée, jamais préécrite), Muscle, Forme, Calisthénie et sans objectif jamais (séries égales)
  'reculs': ['conseille', null, 'conseille', null, null, null],
  // 18/12/2026 — la reco du coach (séances par semaine) : une donnée par niveau, lue par `THReco`.
  // Les `raison` et `sources` sont des textes et des clés du registre `Moteur.SOURCES` : `v2-reco-du-coach` les vérifie ; ici, les nombres de séances.
  'reco.seances.debutant.cles': [[2, 3], [2, 3], [2, 3], [2, 3], [2, 3], [2, 3]],
  'reco.seances.intermediaire.cles': [[3, 4], [3, 4], [3, 4], [2, 3], null, null],
  'reco.seances.avance.cles': [[3, 4], [4, 5, 6], [3, 4], [2, 3], null, null],
  // 18/12/2026 — la carte « Monter l'effort au fil du bloc » : Muscle et Les deux seulement (jamais Force, Forme, Calisthénie, sans objectif)
  'effortAuFilDuBloc': [true, true, true, false, false, false],
  'changerAuPoint': [true, true, true, false, true, true],
  // 20/12/2026 — « Remplacer » : en Force seulement, squat, couché et soulevé se rangent barre, haltère, le reste (jamais faits)
  'remplacerParLeMateriel': [{ mouvements: ['squat', 'developpe_couche', 'souleve_de_terre'], ordre: ['barre', 'haltere'] }, null, null, null, null, null],
  // 26/12/2026 — « Ma priorité » : la famille qui s'ouvre en premier selon le but ; une barre en priorité ajoute des séries en Force et en Force et muscle seulement
  'famillesDePriorite': [['exercice', 'muscle', 'figure'], ['muscle', 'figure', 'exercice'], ['exercice', 'muscle', 'figure'], ['muscle', 'figure', 'exercice'], ['figure', 'exercice', 'muscle'], ['muscle', 'figure', 'exercice']],
  'programme.barreEnPriorite': [true, undefined, true, undefined, undefined, undefined],
  // 20/12/2026 — la piste du blocage : Force, Muscle et Les deux (la question « où ça lâche ? » d'une barre qui stagne)
  'pistesDeBlocage': [true, true, true, false, false, false],
  // 23/12/2026 — « Des exercices en plus ? » : Muscle et Les deux seulement (facultatif, jamais Force, Forme, Calisthénie, sans objectif)
  'isolationsEnPlus': [false, true, true, false, false, false],
  // 23/12/2026 — « Enchaîner des exercices ? » : Force, Muscle et Les deux (jamais le débutant : la règle le lit au profil)
  'supersetsAuProgramme': [true, true, true, false, false, false],
  // 24/12/2026 — le film de l'année : Force, Muscle, Les deux et sans but choisi ; les autres buts gardent les écrans d'avant tant que leur film n'est pas validé
  // 17/12/2026 (Q22) — le débutant en Force monte d'un cran à chaque séance réussie
  'debutantParSeance': [true, false, false, false, false, false],
  'chargeAvantLesReps': [{ barre: true, autre: false }, { barre: false, autre: false }, { barre: true, autre: false }, { barre: false, autre: false }, { barre: false, autre: false }, { barre: false, autre: false }],
  // 17/12/2026 (décisions 47, 56, 68, 69) — la série de plus vaut aussi en Mix pour le muscle seul
  'serieDePlusEnMix': [false, true, false, false, false, false],
  // 23/12/2026 — les bornes des reps au poids du corps
  'repsDuCorps.bas': [3, 4, 4, 4, 4, 4],
  'repsDuCorps.haut': [8, 12, 12, 15, 8, 12],
  'repsDuCorps.plafond': [12, 30, 30, 30, 12, 30],
  // 25/12/2026 — « Le coach te propose une séance » : les zones offertes sans programme, avec un programme en cours, à qui débute (null : comme les autres) ;
  // l'assistance (haut, bas) d'un but à barres vient de la semaine de Muscle : toujours en Force, seulement pendant un programme pour Les deux
  'seanceSeule.libre': [TROIS_ZONES, MUSCLE_LIBRE, TROIS_ZONES, ['tout'], TROIS_ZONES, MUSCLE_LIBRE],
  'seanceSeule.programme': [['haut', 'bas'], MUSCLE_EN_PLUS, ['haut', 'bas'], ['tout'], TROIS_ZONES, MUSCLE_EN_PLUS],
  'seanceSeule.simple': [null, null, null, null, ['tout'], null],
  'seanceSeule.assistance.avec': ['muscle', null, 'muscle', null, null, null],
  'seanceSeule.assistance.quand': ['toujours', null, 'programme', null, null, null],
  // 17/12/2026 (Aurélien) — le cardio fait partie du programme de Forme : au bilan, il n'est pas une catégorie à part
  'categoriesPrincipales': [['force'], ['force'], ['force'], ['force', 'sorties', 'sports', 'mobilite'], ['force', 'figures'], ['force']]
};
const lire = (f, chemin) => chemin.split('.').reduce((o, k) => (o == null ? null : o[k]), f);

describe('la fiche : la table', () => {
  test('gelée à chaque niveau', () => {
    const geler = (o, nom) => {
      if (o === null || typeof o !== 'object') return;
      expect(Object.isFrozen(o)).toBe(true);
      Object.keys(o).forEach((k) => geler(o[k], nom + '.' + k));
    };
    geler(Modele.SPECIALITES, 'SPECIALITES');
  });
  test('six fiches, les clés attendues', () => {
    expect(Object.keys(Modele.SPECIALITES).sort()).toEqual(CLES.slice().sort());
  });
  test('les clés des cinq buts sont celles de la base (Profil.OBJECTIFS) et celles du plan (OBJECTIFS_DU_PLAN)', () => {
    const buts = CLES.filter((k) => k !== 'sans_reponse').sort();
    expect(Profil.OBJECTIFS.map((o) => o.cle).sort()).toEqual(buts);
    const src = fs.readFileSync(path.join(__dirname, '../../v2/js/plan.js'), 'utf8');
    const m = src.match(/var OBJECTIFS_DU_PLAN = \[([^\]]*)\]/);
    expect(m[1].split(',').map((x) => x.trim().replace(/'/g, '')).sort()).toEqual(buts);
  });
});

describe('la fiche : specialiteDe', () => {
  const ENTREES = [['force', 'force'], ['muscle', 'muscle'], ['les_deux', 'les_deux'], ['forme', 'forme'], ['calisthenie', 'calisthenie'],
    [null, 'sans_reponse'], [undefined, 'sans_reponse'], ['', 'sans_reponse'], ['inconnu', 'sans_reponse'], ['toString', 'sans_reponse'], ['sans_reponse', 'sans_reponse']];
  test.each(ENTREES)('%p → la fiche %p', (entree, cle) => {
    expect(Modele.specialiteDe(entree)).toBe(Modele.SPECIALITES[cle]);
  });
});

describe('la fiche : la table de vérité, champ par champ', () => {
  Object.keys(VERITE).forEach((champ) => {
    test(champ, () => {
      CLES.forEach((cle, i) => expect([champ, cle, lire(Modele.SPECIALITES[cle], champ)]).toEqual([champ, cle, VERITE[champ][i]]));
    });
  });
  test('aucun champ de la table n\'échappe à la table de vérité', () => {
    const chemins = [];
    const parcourir = (o, pre) => Object.keys(o).forEach((k) => {
      const v = o[k];
      if (k === 'raison' || k === 'sources' || k === 'explique') return;   // `explique` : du texte, gardé par v2-expliquer-les-buts
      if (v && typeof v === 'object' && !Array.isArray(v) && k !== 'proteger' && k !== 'chargeAvantLesReps' && k !== 'remplacerParLeMateriel') parcourir(v, pre + k + '.'); else chemins.push(pre + k);
    });
    parcourir(Modele.SPECIALITES.force, '');
    expect(chemins.sort()).toEqual(Object.keys(VERITE).sort());
  });
});

describe('la fiche : le générateur la lit', () => {
  const G = require('../../v2/js/generateur.js');
  test('Generateur.REPS reste une vue de la table', () => {
    ['force', 'muscle', 'les_deux', 'forme'].forEach((k) => expect(G.REPS[k]).toEqual(Modele.SPECIALITES[k].programme.reps));
  });
  test('la calisthénie ne lit pas programme.reps : un programme identique si le champ change', () => {
    const cat = (() => {
      const C = JSON.parse(fs.readFileSync(path.join(__dirname, 'fixtures/cas-60-6-generateur.json'), 'utf8')), c = {};
      Object.keys(C.catalogue).forEach((s) => { const [e, p, q] = C.catalogue[s]; c[s] = { equipement: e, muscles_primaires: p.slice(), muscles_secondaires: q.slice() }; });
      return c;
    })();
    const entree = () => ({ jours: 3, objectif: 'calisthenie', materiel: 'poids_du_corps', phase: 'maintien', priorites: [], ecartes: [], faits: {} });
    const avant = JSON.stringify(G.generer(cat, entree()));
    const origine = Modele.specialiteDe;
    try {
      const copie = Object.assign({}, Modele.SPECIALITES.calisthenie, { programme: Object.assign({}, Modele.SPECIALITES.calisthenie.programme, { reps: [99, 98, 97] }) });
      let appels = 0;
      Modele.specialiteDe = (o) => { if (o === 'calisthenie') appels++; return o === 'calisthenie' ? copie : origine(o); };
      expect(JSON.stringify(G.generer(cat, entree()))).toBe(avant);
      expect(appels).toBeGreaterThan(0);          // la fiche modifiée a bien été lue (le test ne passe pas à vide)
    } finally { Modele.specialiteDe = origine; }
  });
});

describe('la fiche : les blocs la lisent (PR 2)', () => {
  const Mo = require('../../v2/js/moteur.js');
  const bloc = (zone) => ({ id: 'b1', zone, semaines: 4, decharge: true, exercices: ['squat_barre'] });
  const BUTS = [['force', 0], ['muscle', 1], ['les_deux', 2], ['forme', 3], ['calisthenie', 4], [null, 5], ['', 5], ['inconnu', 5]];
  test.each(BUTS)('%p : menu, premier bloc, grosse cochée', (but, i) => {
    expect(Mo.zonesDeBloc(but).indexOf('hypertrophie') >= 0).toBe(VERITE['blocs.menu'][i] === 'complet');
    expect(Mo.zonesDeBloc(but)).toContain('lourd');
    expect(Mo.zoneDuPremierBloc(but)).toBe(VERITE['blocs.premier'][i]);
    expect(Mo.grosseSerieParDefaut(but)).toBe(VERITE['blocs.grosseParDefaut'][i]);
  });
  test.each(BUTS)('%p : le bloc suivant et la grosse série d\'un Hypertrophie proposé', (but, i) => {
    const regle = VERITE['blocs.suivant'][i];
    ['lourd', 'mix', 'hypertrophie'].forEach((z) => {
      const s = Mo.blocSuivant(bloc(z), false, but);
      const attendu = regle === 'alterner' ? (z === 'mix' ? 'hypertrophie' : 'mix') : regle === 'mix' || regle === 'hypertrophie' ? regle : (z === 'lourd' ? 'mix' : 'lourd');
      expect([z, s.zone]).toEqual([z, attendu]);
      expect(s.grosse === true).toBe(VERITE['blocs.grosseSurHypProposee'][i] && attendu === 'hypertrophie');
    });
  });
  test.each(BUTS)('%p : « comme le font les programmes de force » ne s\'écrit qu\'où la fiche le dit', (but, i) => {
    const k = Mo.carteFinDeBloc(bloc('hypertrophie'), { exercices: {}, paris: 0, tenus: 0 }, {}, null, false, but);
    expect(/programmes de force/.test(k.suivant)).toBe(VERITE['mots.deForce'][i]);
  });
});

describe('la fiche : la séance la lit (PR 3)', () => {
  const Mo = require('../../v2/js/moteur.js');
  const BUTS = [['force', 0], ['muscle', 1], ['les_deux', 2], ['forme', 3], ['calisthenie', 4], [null, 5], ['', 5], ['inconnu', 5]];
  const cas = [];
  BUTS.forEach(([but, i]) => [true, false].forEach((barre) => cas.push([but, barre, i])));
  const base = (o) => Object.assign({ niveau: 'serie', role: 'travail', charge: 80, reps: 6, vise: 10, bas: 8, haut: 12, rang: 0, derniere: false,
    reglage: 'normal', materiel: barre0(o), pas: 2.5, chauffeValidee: true, reposReel: 120, reposCible: 120 }, o);
  const barre0 = (o) => (o.barre ? 'barre' : 'haltere');
  test.each(cas)('%p, barre %p : le volume protégé (rateSousLaZone, « sous » dès le bas de la zone)', (but, barre, i) => {
    const volume = VERITE['seance.proteger'][i][barre ? 'barre' : 'autre'] === 'volume';
    expect(Mo.rateSousLaZone({ reps: 8, bas: 8, objectif: but, barre }).sous).toBe(volume);
    expect(Mo.rateSousLaZone({ reps: 7, bas: 8, objectif: but, barre }).sous).toBe(true);     // sous le bas : toujours
  });
  test.each(cas)('%p, barre %p : la charge protégée, la garde, le rappel « J’ai mal » (reactionAuRate)', (but, barre, i) => {
    const f = { charge: VERITE['seance.proteger'][i][barre ? 'barre' : 'autre'] === 'charge', prudente: VERITE['seance.prudente'][i] };
    const d = Mo.reactionAuRate(base({ objectif: but, barre }));
    expect(d.cas).toBe('D');
    expect(d.charge.action).toBe(f.charge && !f.prudente ? 'garde' : 'baisse');          // la 1re série ne baisse pas pour un écart de moins d'une rep
    expect(d.garde).toBe(f.prudente ? 2 : 1);
    expect(d.rappelMal).toBeUndefined();   // 13/12/2026 : plus de renvoi à « J’ai mal » (retiré)
  });
  test.each(BUTS)('%p : la population protégée (l’âge et le débutant ne changent pas)', (but, i) => {
    expect(Mo.populationProtegee({ objectif: but })).toBe(VERITE['seance.protegee'][i]);
    expect(Mo.populationProtegee({ objectif: but, plus65: true })).toBe(true);
    expect(Mo.populationProtegee({ objectif: but, debutant: true })).toBe(true);
  });
});
