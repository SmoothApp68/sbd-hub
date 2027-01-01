/** @jest-environment node */
//
// 60-2a — LES GESTES DU QUESTIONNAIRE (`app.js`), rejoués dans un bac `vm`.
//
// Les règles (écrans, textes, colonnes) ont leurs tests (`v2-questionnaire`) ; ici
// c'est le CÂBLAGE : QUAND il s'ouvre, une seule fois, jamais par-dessus une
// séance ; ce que « Continuer » écrit, par quel chemin ; « Retour » et « Plus
// tard » qui n'écrivent rien ; le bandeau ; et l'envoi du profil, un à la fois.
//
// ⚠️ Les fonctions sont EXTRAITES d'`app.js` et exécutées avec les VRAIS modules
// (`THProfil`, `THQuestionnaire`, `THPoids`, `THModele`) : un test qui chercherait
// leur texte ne verrait pas un geste mal câblé.

process.env.TZ = 'Europe/Paris';

const fs = require('fs');
const path = require('path');
const vm = require('vm');
const mainLibre = require('./helpers-main.js');
const Modele = require('../../v2/js/modele.js');
require('../../v2/js/semaine.js');
require('../../v2/js/periode.js');
require('../../v2/js/moteur.js');
const Poids = require('../../v2/js/poids.js');
const Profil = require('../../v2/js/profil.js');
const Generateur = require('../../v2/js/generateur.js');
require('../../v2/js/autre-sport.js');
require('../../v2/js/ma-priorite.js');
const Questionnaire = require('../../v2/js/questionnaire.js');

const APP = fs.readFileSync(path.join(__dirname, '../../v2/js/app.js'), 'utf8');
function extraire(nom) {
  const m = APP.match(new RegExp('^  (async )?function ' + nom + '\\b[\\s\\S]*?^  }', 'm'));
  if (!m) throw new Error('introuvable dans v2/js/app.js : ' + nom);
  return m[0];
}

const FONCTIONS = ['ouvrirQuestionnaireSiDu',
  'actualiserFaitsDuQuestionnaire', 'aDesRoutinesConnu', 'aDesRoutinesActivesConnu', 'ecransDuQuestionnaire', 'contexteDuQuestionnaire', 'ouvrirQuestionnaire', 'fermerQuestionnaire',
  'vueDuQuestionnaire', 'gestesDuQuestionnaire', 'finirLaFrappe', 'suivreLaFrappe', 'redessinerLaSuite',
  'rendreQuestionnaire', 'choisirDansQuestionnaire', 'saisirDansQuestionnaire', 'ouvrirDureeDuQuestionnaire',
  'changerDepuisLeRecap', 'noterLesQuestionsPassees', 'continuerQuestionnaire', 'reculerQuestionnaire', 'plusTardQuestionnaire',
  'terminerQuestionnaire', 'rendreBandeauQuestionnaire', 'blocsDuQuestionnaire', 'premierEcranDInscription', 'ecranDAvant', 'reculerLInscription', 'quitterLInscription',
  'gesteDInscription', 'continuerLInscription', 'refermerLInscriptionFinie', 'ouvrirLeProgrammeDeLInscription', 'refaireMonProgramme', 'programmeDeLInscriptionAProposer',
  'ouvrirImportDepuisLeQuestionnaire', 'reprendreLeQuestionnaire'];
const NEUF = { inscription: { ou: 'essentiel' } };   // la marque d'un compte neuf

const MAINTENANT_FIGE = '2026-10-07';

function bac(options) {
  const o = options || {};
  const stockage = {};
  const journal = { profil: [], pesees: [], rendus: [], bandeaux: [], montres: [], saisies: 0, gardes: [], feuilles: [] };
  const vue = { hidden: true };
  const ctx = {
    racine: { localStorage: o.stockageRefuse ? { getItem() { throw new Error('refusé'); }, setItem() { throw new Error('refusé'); } }
      : { getItem: (k) => (k in stockage ? stockage[k] : null), setItem: (k, v) => { stockage[k] = String(v); } } },
    Profil, Questionnaire, Poids, Modele,
    Cache: { peutEnvoyer: () => true }, userId: () => (o.sansCompte ? null : 'u1'),
    profil: o.profil === undefined ? { id: 'u1', questionnaire_fait_le: null, cartes_semaine: NEUF } : o.profil,
    seance: o.seance || null,
    voileOuvert: o.voile || null, toastRecap: o.toastRecap || null, recap: o.recap || null,
    // 70 — la feuille d'un lien de récupération tient le questionnaire derrière elle (`o.recuperation`).
    recuperation: o.recuperation || null, ecranCourant: null, invitation: null, noteProfil: null, refusProfil: null,
    modeModifier: !!o.ranger,
    vues: { detail: Object.assign({}, vue, o.detailVisible ? { hidden: false } : {}), routine: vue, seance: vue, questionnaire: vue,
            saisie: { hidden: false } },
    // 60-3 — la bibliothèque : pas encore lue (« jamais ») par défaut ; `o.routines`
    // (une liste) la dit lue. Le chargement est un faux qui compte ses appels.
    etatRoutines: { code: o.routines === undefined ? 'jamais' : 'ok' },
    routines: o.routines || [],
    chargerRoutines: () => { journal.chargements = (journal.chargements || 0) + 1; return Promise.resolve(true); },
    ouvrirSeancesQuiReviennent: () => { journal.retrouver = (journal.retrouver || 0) + 1; return Promise.resolve(); },
    ouvrirApercuProgramme: () => { journal.apercu = (journal.apercu || 0) + 1; return Promise.resolve(); },
    local: { seances: o.seances === undefined ? [{ id: 's1', debut: '2026-10-01T10:00:00Z' }] : o.seances, pesees: o.pesees || [] },
    Generateur, Reco: require('../../v2/js/reco.js'), catalogueIndexe: () => ({}),
    faits: { seancesDEntrainement: () => ctx.local.seances, historiqueDesExercices: () => o.historique || {}, ceQueJeSais: () => o.faits || { seances: 1, depuis: new Date(2026, 9, 1), rythme: null, dureeMin: null, maximums: [], autres: [] } },
    corpus: () => ({}),
    questionnaire: null, gardeQuestionnaire: null, minuteurDeFrappe: null, PAUSE_DE_FRAPPE_MS: 0, setTimeout: () => 0, clearTimeout: () => {},
    reponsesDesCartes: () => (ctx.profil && ctx.profil.cartes_semaine) || {},
    ajouterGarde: (g) => { journal.gardes.push(g); ctx.gardes = (ctx.gardes || []).concat([g]); },
    retirerGarde: (g) => { ctx.gardes = (ctx.gardes || []).filter((x) => x !== g); },
    montrer: (nom) => { journal.montres.push(nom); }, poserLaPosition: (px) => { (journal.positions = journal.positions || []).push(px); }, attendreUnNouveauToucher: () => { journal.touchers = (journal.touchers || 0) + 1; },
    $: (id) => ({ id }),
    allerA: (r) => { journal.adresses = (journal.adresses || []).concat([r]); }, Routeur: { RACINE: 'racine' }, rendreSemaine: () => { journal.accueil = (journal.accueil || 0) + 1; },
    texteErreur: String, minutesDesIsolations: () => null, desExercicesEnPlus: (rep) => require('../../v2/js/questionnaire.js').isolationsProposees(rep).length > 0, importDuQuestionnaire: null, importHevy: null, importAGarder: () => false, importNeuf: () => ({ etape: 'choix' }),
    rendreImportEcran: () => { journal.imports = (journal.imports || 0) + 1; }, lireLeFichierRecu: () => {},
    Rendu: {
      allumerContinuer: (c, actif) => { journal.allume = actif; },
      rendreQuestionnaire: (cible, v, a) => { journal.rendus.push(v); ctx.__actions = a; },
      rendreBandeauReprise: (n, v) => { journal.bandeaux.push(v); },
      rendreFeuilleChoix: (c, v) => { journal.feuilles.push(v); }
    },
    poserProfil: (champs) => { journal.profil.push(JSON.parse(JSON.stringify(champs))); ctx.profil = Object.assign({}, ctx.profil || {}, champs); return Promise.resolve(); },
    // 30/12/2026 — l'accord est déjà donné ici ; la question elle-même est jouée dans v2-accord-mesures.
    Corps: () => ({ accordDonne: () => true }), demanderLAccordMesures: () => { journal.accord = true; },
    poserPesee: (p) => { journal.pesees.push(p); return Promise.resolve(); },
    afficherSaisie: () => { journal.saisie = (journal.saisie || 0) + 1; },
    jourDuJour: () => MAINTENANT_FIGE,
    feuilleProfil: null, optionsNombre: (v, s) => v.map((x) => ({ cle: x, libelle: x + s })),
    ouvrirFeuilleProfil: () => { ctx.feuilleProfil(ctx.cible = {}); },
    fermerVoile: () => {},
    Date
  };
  vm.createContext(mainLibre(ctx));
  FONCTIONS.forEach((f) => vm.runInContext(extraire(f), ctx));
  const appel = (code) => vm.runInContext(code, ctx);
  const ecran = () => ctx.questionnaire && ctx.questionnaire.ecran;
  const vueCourante = () => journal.rendus[journal.rendus.length - 1];
  const actions = () => ctx.__actions;
  return { ctx, journal, stockage, appel, ecran, vueCourante, actions };
}

describe('60-2a — QUAND il s’ouvre de lui-même', () => {
  test('la ligne est connue, l’essentiel d’un compte neuf manque : il s’ouvre, sur la première question', () => {
    const b = bac();
    expect(b.appel('ouvrirQuestionnaireSiDu()')).toBe(true);
    expect(b.ecran()).toBe('but');
    expect(b.journal.montres).toEqual(['questionnaire']);
    expect(b.vueCourante().id).toBe('but');
  });

  test('DISCRIMINANT — fermée au milieu, elle se rouvre à la question en cours ; un compte d’avant (sans marque) n’est jamais bloqué', () => {
    const b = bac({ profil: { id: 'u1', questionnaire_fait_le: null, sexe: 'non_precise', objectif: 'muscle', cartes_semaine: NEUF } });
    expect(b.appel('ouvrirQuestionnaireSiDu()')).toBe(true);
    expect(b.ecran()).toBe('toi');                                 // le défaut de la base n'est pas une réponse
    expect(bac({ profil: { id: 'u1', questionnaire_fait_le: null, sexe: 'non_precise' } }).appel('ouvrirQuestionnaireSiDu()')).toBe(false);
    ['programme', 'tard', 'carnet'].forEach((ou) => expect(bac({ profil: { id: 'u1', questionnaire_fait_le: null, cartes_semaine: { inscription: { ou } } } }).appel('ouvrirQuestionnaireSiDu()')).toBe(false));
  });

  test('profil inconnu (null, ligne partielle sans la colonne) : rien', () => {
    expect(bac({ profil: null }).appel('ouvrirQuestionnaireSiDu()')).toBe(false);
    const partiel = bac({ profil: { intention: 'entretien' } });
    expect(partiel.appel('ouvrirQuestionnaireSiDu()')).toBe(false);
  });

  test('questionnaire rempli : rien', () => {
    const b = bac({ profil: { id: 'u1', questionnaire_fait_le: '2026-10-07T08:00:00Z' } });
    expect(b.appel('ouvrirQuestionnaireSiDu()')).toBe(false);
  });

  test('⚠️ JAMAIS PAR-DESSUS UNE SÉANCE OUVERTE — et la clé reste libre pour plus tard', () => {
    const b = bac({ seance: { id: 'en-cours' } });
    expect(b.appel('ouvrirQuestionnaireSiDu()')).toBe(false);
    expect(b.journal.montres).toEqual([]);
  });

  test('⚠️ ni par-dessus un ordre « Ranger » non enregistré (changer d’écran le jetterait) — la clé reste libre', () => {
    const b = bac({ ranger: true });
    expect(b.appel('ouvrirQuestionnaireSiDu()')).toBe(false);
    expect(b.journal.montres).toEqual([]);
  });

  test('ni par-dessus une feuille ouverte, ni par-dessus le détail d’une séance', () => {
    expect(bac({ voile: { hidden: false } }).appel('ouvrirQuestionnaireSiDu()')).toBe(false);
    expect(bac({ detailVisible: true }).appel('ouvrirQuestionnaireSiDu()')).toBe(false);
  });

  test('70 — ni pendant la feuille d’un lien de récupération (due ou ouverte) : elle passe d’abord, et la clé reste libre', () => {
    for (const etat of ['due', 'ouverte']) {
      const b = bac({ recuperation: etat });
      expect(b.appel('ouvrirQuestionnaireSiDu()')).toBe(false);
      }
    expect(bac({}).appel('ouvrirQuestionnaireSiDu()')).toBe(true);
  });

  test('sans compte : rien', () => {
    expect(bac({ sansCompte: true }).appel('ouvrirQuestionnaireSiDu()')).toBe(false);
  });

  test('la fin d’une séance se lit d’abord : ni par-dessus « Séance enregistrée » (ou « sauvegarde impossible »), ni par-dessus le récap', () => {
    [{ toastRecap: { gardee: true } }, { toastRecap: { gardee: false } }, { recap: { seance: {} } }].forEach((o) => {
      const b = bac(o);
      expect(b.appel('ouvrirQuestionnaireSiDu()')).toBe(false);
      vm.runInContext('toastRecap = null; recap = null;', b.ctx);
      expect(b.appel('ouvrirQuestionnaireSiDu()')).toBe(true);
    });
  });
  test('déjà ouvert : un second appel ne rouvre pas et ne remet pas à zéro', () => {
    const b = bac();
    b.appel('ouvrirQuestionnaireSiDu()');
    b.actions().surChoix('objectif', 'force');
    expect(b.appel('ouvrirQuestionnaireSiDu()')).toBe(false);
    expect(b.ctx.questionnaire.rep.objectif).toBe('force');
  });

  test('le retour d’Android : une garde (une feuille posée par-dessus répond avant elle, `premiereGardeBloquante`)', () => {
    const b = bac();
    b.appel('ouvrirQuestionnaireSiDu()');
    const garde = b.ctx.gardeQuestionnaire;
    expect(garde()).toMatchObject({ raison: 'questionnaire' });
    b.appel('fermerQuestionnaire()');
    expect(b.ctx.gardes).toEqual([]);
    expect(garde()).toBeNull();
  });
});

describe('60-2a — une ÉCRITURE par écran validé, par le chemin du Profil', () => {
  test('le parcours entier, avec des séances : chaque « Continuer » écrit ses colonnes, rien de plus', () => {
    const b = bac({ profil: { id: 'u1', questionnaire_fait_le: null, intention: 'progresser', phase: 'seche',
                              phase_depuis: '2026-09-01T00:00:00Z' } });
    b.appel('ouvrirQuestionnaire()');
    const cont = () => b.actions().surContinuer();
    const choix = (c, v) => b.actions().surChoix(c, v);

    expect(b.ecran()).toBe('anciennete');
    expect(b.journal.profil).toEqual([]);

    cont();                                                          // « Continuer » éteint sans réponse
    expect(b.ecran()).toBe('anciennete');
    choix('depuis', '1_a_3_ans'); choix('notees', 'non'); cont();
    expect(b.journal.profil.pop()).toEqual({ anciennete: '1_a_3_ans', historique_declare: 'non_note' });
    expect(b.ecran()).toBe('sait');                                  // des séances : 3a

    cont();                                                          // 3a : rien à écrire
    expect(b.ecran()).toBe('toi');                                   // 14/12/2026 : qui tu es et ce que tu veux AVANT la salle
    expect(b.journal.profil).toEqual([]);

    choix('sexe', 'homme'); cont();
    expect(b.journal.profil.pop()).toEqual({ sexe: 'homme' });
    expect(b.ecran()).toBe('but');

    choix('objectif', 'force'); choix('phase', 'seche'); cont();
    const but = b.journal.profil.pop();
    expect(Object.keys(but).sort()).toEqual(['objectif', 'objectif_depuis', 'phase_confirmee_le']);   // la phase est inchangée : pas de phase_depuis
    expect(b.ecran()).toBe('salle');
    cont();                                                          // « Où tu t’entraînes ? » : rien de dit, rien d’écrit
    expect(b.ecran()).toBe('raides');                                // 194-1 : « Des zones raides ? », facultative
    cont();                                                          // pas répondu : rien d'écrit
    expect(b.journal.profil).toEqual([]);
    expect(b.ecran()).toBe('priorites');

    choix('priorites', ['squat_barre', 'dos']); cont();
    expect(b.journal.profil.pop()).toEqual({ priorites: ['squat_barre', 'dos'] });
    expect(b.ecran()).toBe('temps');

    choix('seances', 3); choix('temps', 'moins'); cont();            // 15/12/2026 : les jours se posent sur l'écran du temps
    expect(b.journal.profil.pop()).toEqual({ temps_reponse: 'moins', seances_par_semaine: 3 });
    expect(b.ecran()).toBe('coach');

    choix('coach', 'carnet'); cont();
    expect(b.journal.profil.pop()).toEqual({ intention: 'entretien' });
    expect(b.ecran()).toBe('recap');

    cont();                                                          // « Commencer »
    const fin = b.journal.profil.pop();
    expect(Object.keys(fin)).toEqual(['questionnaire_fait_le']);
    expect(b.ctx.questionnaire).toBeNull();
    expect(b.journal.saisie).toBe(1);                                // on arrive à Saisie
    expect(b.journal.pesees).toEqual([]);
  });

  test('⚠️ DISCRIMINANT (60-2c) — « Je ne sais pas » à l’écran 5 écrit une phase VIDE (jamais `maintien`), avec sa confirmation', () => {
    const b = bac({ profil: { id: 'u1', questionnaire_fait_le: null, intention: 'progresser', phase: 'seche',
                              phase_depuis: '2026-09-01T00:00:00Z' } });
    b.appel('ouvrirQuestionnaire()');
    const cont = () => b.actions().surContinuer();
    const choix = (c, v) => b.actions().surChoix(c, v);
    choix('depuis', '1_a_3_ans'); choix('notees', 'non'); cont(); cont(); choix('sexe', 'homme'); cont();
    expect(b.ecran()).toBe('but');
    b.journal.profil.length = 0;
    choix('objectif', 'force'); choix('phase', 'inconnue'); cont();
    const but = b.journal.profil.pop();
    expect(but.phase).toBeNull();
    expect(Object.keys(but).sort()).toEqual(['objectif', 'objectif_depuis', 'phase', 'phase_confirmee_le', 'phase_depuis']);
    expect(JSON.stringify(but)).not.toContain('maintien');
    expect(JSON.stringify(but)).not.toContain('inconnue');
  });

  test('⚠️ DISCRIMINANT (60-2c, relecture) — « Moins » + 45 écrit, puis on revient au temps et on change de réponse : la ligne « Durée visée » dit 45, « Continuer » ne réécrit pas la durée', () => {
    const b = bac({ profil: { id: 'u1', questionnaire_fait_le: null, intention: 'progresser' }, faits: { seances: 3, dureeMin: 75, maximums: [], autres: [] } });
    b.appel('ouvrirQuestionnaire()');
    b.ctx.questionnaire.ecran = 'temps';
    b.appel('rendreQuestionnaire()');
    const choix = (c, v) => b.actions().surChoix(c, v);
    choix('seances', 3); choix('temps', 'moins'); choix('dureeMoins', 45);
    b.actions().surContinuer();
    expect(b.journal.profil.pop()).toEqual({ temps_reponse: 'moins', duree_seance_min: 45, seances_par_semaine: 3 });
    expect(b.ctx.questionnaire.rep.duree).toBe(45);                 // la durée écrite est celle du brouillon
    // On revient sur l'écran du temps (« Retour », ou « changer » au récapitulatif) et on change de réponse.
    b.ctx.questionnaire.ecran = 'temps';
    b.appel('rendreQuestionnaire()');
    choix('temps', 'varie');
    const ligne = b.vueCourante().blocs.filter((x) => x.type === 'ligne')[0];
    expect(String(ligne.valeur).replace(/[\u00a0\u202f]/g, ' ')).toBe('45 min');   // pas l'habituelle (75)
    b.actions().surContinuer();
    expect(b.journal.profil.pop()).toEqual({ temps_reponse: 'varie' });          // la durée n'est pas réécrite
  });

  test('DISCRIMINANT — « ‹ Retour » n’écrit RIEN, et au premier écran il vaut « Plus tard »', () => {
    const b = bac();
    b.appel('ouvrirQuestionnaire()');
    b.actions().surChoix('depuis', '1_a_3_ans'); b.actions().surChoix('notees', 'non');
    b.actions().surContinuer();                                      // ancienneté écrite, « Ce que je sais » ouvert (des séances en base)
    expect(b.ecran()).toBe('sait');
    const ecrits = b.journal.profil.length;
    b.actions().surRetour();
    expect(b.ecran()).toBe('anciennete');
    expect(b.journal.profil.length).toBe(ecrits);                    // « Retour » n'écrit rien
    b.actions().surRetour();                                         // premier écran
    expect(b.ctx.questionnaire).toBeNull();
    expect(b.journal.saisie).toBe(1);
    expect(b.journal.profil.length).toBe(ecrits);
  });

  test('« Plus tard » n’écrit rien (ce qui est validé l’est déjà) et mène à Saisie', () => {
    const b = bac();
    b.appel('ouvrirQuestionnaire()');
    b.actions().surContinuer();
    b.actions().surChoix('depuis', '1_a_3_ans');
    b.actions().surPlusTard();
    expect(b.journal.profil).toEqual([]);
    expect(b.ctx.questionnaire).toBeNull();
    expect(b.journal.saisie).toBe(1);
  });

  test('« Je commence » avec des séances : pas de 3a (l’ancienneté répondue décide), et `moins_1_an` s’écrit', () => {
    const b = bac();
    b.appel('ouvrirQuestionnaire()');
    b.actions().surContinuer();
    b.actions().surChoix('depuis', 'commence');
    b.actions().surContinuer();
    expect(b.journal.profil.pop()).toEqual({ anciennete: 'moins_1_an', historique_declare: 'debutant' });
    expect(b.ecran()).toBe('toi');
  });

  test('sans séance en base, depuis un an ou plus : « Une série récente ? » vient après la salle et les zones raides', () => {
    const b = bac({ seances: [] });
    b.appel('ouvrirQuestionnaire()');
    b.actions().surContinuer();
    b.actions().surChoix('depuis', '1_a_3_ans'); b.actions().surChoix('notees', 'non');
    b.actions().surContinuer();
    expect(b.ecran()).toBe('toi');
    b.actions().surChoix('sexe', 'homme'); b.actions().surContinuer();
    b.actions().surChoix('objectif', 'force'); b.actions().surChoix('phase', 'seche'); b.actions().surContinuer();   // toi, but
    expect(b.ecran()).toBe('salle');
    b.actions().surContinuer(); b.actions().surContinuer();   // salle, raides
    expect(b.ecran()).toBe('recente');
    b.actions().surContinuer();
    expect(b.ecran()).toBe('priorites');
  });

  test('« changer » au récapitulatif : l’écran concerné, puis on REVIENT au récapitulatif — et « Retour » aussi', () => {
    const b = bac({ profil: { id: 'u1', questionnaire_fait_le: null, objectif: 'force', phase: 'seche', intention: 'progresser' } });
    b.appel('ouvrirQuestionnaire()');
    b.ctx.questionnaire.ecran = 'recap';
    b.actions().surChanger('but');
    expect(b.ecran()).toBe('but');
    b.actions().surChoix('objectif', 'muscle');
    b.actions().surContinuer();
    expect(b.ecran()).toBe('recap');
    expect(b.journal.profil.pop()).toMatchObject({ objectif: 'muscle' });
    b.actions().surChanger('coach');
    b.actions().surRetour();
    expect(b.ecran()).toBe('recap');
  });

  test('un écran pré-rempli depuis la base : on vérifie, on ne retape pas (rien d’écrit si rien ne change)', () => {
    const b = bac({ profil: { id: 'u1', questionnaire_fait_le: null, objectif: 'force', phase: 'seche',
      phase_depuis: '2026-09-01T00:00:00Z', anciennete: '1_a_3_ans', historique_declare: 'non_note', intention: 'progresser', rythme_progression: 'franc' } });
    b.appel('ouvrirQuestionnaire()');
    expect(b.ctx.questionnaire.rep.objectif).toBe('force');
    expect(b.ctx.questionnaire.rep.coach).toBe('franc');
    b.actions().surContinuer();                                     // ancienneté (déjà répondue)
    expect(b.journal.profil).toEqual([]);                           // rien n'a changé : rien n'est écrit
  });
});

describe('60-2a — la pesée de l’écran « Toi »', () => {
  function versToi(b) {
    b.appel('ouvrirQuestionnaire()');
    b.actions().surContinuer();
    b.actions().surChoix('depuis', '1_a_3_ans'); b.actions().surChoix('notees', 'non'); b.actions().surContinuer();
    b.actions().surContinuer();   // 3a
    expect(b.ecran()).toBe('toi');
  }

  test('un poids tapé avec sa virgule, différent de la dernière pesée : une pesée du jour, par la file', () => {
    const b = bac({ pesees: [{ id: 'a', date: '2026-09-20', poids_kg: 98 }] });
    versToi(b);
    expect(b.actions().surSaisie('poids', '98,4')).toBeNull();
    b.actions().surContinuer();
    expect(b.journal.pesees).toEqual([{ date: '2026-10-07', poids_kg: 98.4 }]);
  });

  test('⚠️ DISCRIMINANT — le poids pré-rempli est RELU à l’arrivée sur « Toi » : une pesée apportée entre-temps par la synchronisation n’est pas écrasée', () => {
    const b = bac({ pesees: [{ id: 'a', date: '2026-09-01', poids_kg: 84 }] });
    b.appel('ouvrirQuestionnaire()');                               // ouvert depuis le cache : 84
    b.ctx.local.pesees = [{ id: 'a', date: '2026-09-01', poids_kg: 84 }, { id: 'b', date: '2026-10-06', poids_kg: 82.5 }];   // la synchro apporte 82,5
    b.actions().surContinuer();
    b.actions().surChoix('depuis', '1_a_3_ans'); b.actions().surChoix('notees', 'non'); b.actions().surContinuer();
    b.actions().surContinuer();   // 3a → « Toi » (14/12/2026 : avant la salle)
    expect(b.ecran()).toBe('toi');
    expect(b.ctx.questionnaire.rep.poids).toBe(82.5);
    b.actions().surContinuer();                                         // rien de tapé : rien d'écrit
    expect(b.journal.pesees).toEqual([]);
  });

  test('ce que la personne a TAPÉ n’est jamais relu : le champ garde son texte', () => {
    const b = bac({ pesees: [{ id: 'a', date: '2026-09-01', poids_kg: 84 }] });
    versToi(b);
    b.actions().surSaisie('poids', '85,5');
    b.actions().surRetour();                                            // 3a
    b.ctx.local.pesees = [{ id: 'b', date: '2026-10-06', poids_kg: 82.5 }];
    b.actions().surContinuer();                                         // « Toi » de nouveau
    expect(b.ctx.questionnaire.rep.poids).toBe(85.5);
  });

  test('DISCRIMINANT — le poids inchangé (le champ était pré-rempli de la dernière pesée) n’écrit RIEN', () => {
    const b = bac({ pesees: [{ id: 'a', date: '2026-09-20', poids_kg: 98 }] });
    versToi(b);
    expect(b.vueCourante().blocs[1].champs[1].valeur).toBe('98');    // pré-rempli
    b.actions().surContinuer();
    expect(b.journal.pesees).toEqual([]);
  });

  test('un poids hors bornes : la phrase le dit, aucune pesée ne part ; la date aussi', () => {
    const b = bac();
    versToi(b);
    expect(b.actions().surSaisie('poids', '12')).toBe('Un poids entre 20 et 400\u00a0kg.');
    expect(b.actions().surSaisie('naissance', '1850-01-01')).toBe('Une date de naissance plausible.');
    expect(b.actions().surSaisie('poids', 'abc')).toBe('Un poids entre 20 et 400\u00a0kg.');
    const avant = b.journal.profil.length;                           // l'écran « Tes données » a déjà écrit le sien
    b.actions().surContinuer();
    expect(b.journal.pesees).toEqual([]);
    expect(b.journal.profil.length).toBe(avant);                     // rien de l'année ni du poids n'est parti
  });

  test('une nouvelle date tapée s’écrit', () => {
    const b = bac({ profil: { id: 'u1', questionnaire_fait_le: null, date_naissance: '1997-10-28' } });
    versToi(b);
    b.actions().surSaisie('naissance', '1990-05-12');
    b.actions().surContinuer();
    expect(b.journal.profil.pop()).toEqual({ date_naissance: '1990-05-12' });
  });

  test('taper dans un champ ne redessine PAS l’écran (il perdrait le clavier)', () => {
    const b = bac();
    versToi(b);
    const avant = b.journal.rendus.length;
    b.actions().surSaisie('poids', '9');
    b.actions().surSaisie('poids', '98');
    expect(b.journal.rendus.length).toBe(avant);
  });
});

describe('60-2a — la durée visée de l’écran « Temps et matériel »', () => {
  test('la feuille du Profil, mais la réponse reste un brouillon : rien n’est écrit avant « Continuer »', () => {
    const b = bac({ faits: { seances: 5, depuis: new Date(2026, 9, 1), rythme: 3, dureeMin: 75, maximums: [], autres: [] } });
    b.appel('ouvrirQuestionnaire()');
    b.ctx.questionnaire.ecran = 'temps';
    b.actions().surLigne('duree');
    const feuille = b.journal.feuilles[0];
    expect(feuille.titre).toBe('Durée d’une séance');
    expect(feuille.valeur).toBe(75);
    feuille.surChoix(60);
    expect(b.journal.profil).toEqual([]);
    expect(b.ctx.questionnaire.rep.duree).toBe(60);
    b.actions().surChoix('seances', 3);                              // 15/12 : les jours sont sur l'écran du temps
    b.actions().surContinuer();
    expect(b.journal.profil.pop()).toEqual({ duree_seance_min: 60, seances_par_semaine: 3 });
  });

  test('DISCRIMINANT — la médiane montrée n’est pas une réponse : « Continuer » sans y toucher n’écrit pas la durée', () => {
    const b = bac({ faits: { seances: 5, depuis: new Date(2026, 9, 1), rythme: 3, dureeMin: 75, maximums: [], autres: [] } });
    b.appel('ouvrirQuestionnaire()');
    b.ctx.questionnaire.ecran = 'temps';
    b.actions().surChoix('temps', 'max'); b.actions().surChoix('seances', 3);
    b.actions().surContinuer();
    expect(b.journal.profil.pop()).toEqual({ temps_reponse: 'max', seances_par_semaine: 3 });
  });
});

describe('60-2a — le bandeau de Saisie', () => {
  test('tant que le questionnaire n’est pas terminé : « Ton questionnaire n’est pas terminé. » et « Le terminer », sans « Abandonner »', () => {
    const b = bac({ profil: { id: 'u1', questionnaire_fait_le: null } });   // un compte d'avant l'inscription en blocs
    b.appel('rendreBandeauQuestionnaire()');
    const v = b.journal.bandeaux[0];
    expect(v.quoi).toBe('Ton questionnaire n’est pas terminé.');
    expect(v.libelleReprendre).toBe('Le terminer');
    expect(v.surQuitter).toBeUndefined();
    v.surReprendre();
    expect(b.ecran()).toBe('anciennete');                             // « Le terminer » le rouvre, depuis le début (le lot 5 n° 3 le fera reprendre plus loin)
  });

  test('rempli, ou profil inconnu : pas de bandeau', () => {
    expect(bac({ profil: { questionnaire_fait_le: '2026-10-07T08:00:00Z' } }).appel('rendreBandeauQuestionnaire()') || true).toBe(true);
    const rempli = bac({ profil: { questionnaire_fait_le: '2026-10-07T08:00:00Z' } });
    rempli.appel('rendreBandeauQuestionnaire()');
    expect(rempli.journal.bandeaux).toEqual([null]);
    const inconnu = bac({ profil: null });
    inconnu.appel('rendreBandeauQuestionnaire()');
    expect(inconnu.journal.bandeaux).toEqual([null]);
  });

  // Décision d'Aurélien du 07/12/2026 (QUESTIONNAIRE §8.z) : « Construis-le-moi », aperçu fermé sans « Créer ».
  const sansProgramme = (plus) => Object.assign({ id: 'u1', questionnaire_fait_le: null, anciennete: '1_a_3_ans', historique_declare: 'non_note',
    programme_choix: 'construis', seances_par_semaine: 3, duree_seance_min: 60, programme_construit_dossier: null, programme_construit_le: null }, plus || {});

  test('DISCRIMINANT — construis, aucune routine, pas de date : « Ton programme n’est pas encore créé. » · « Voir mon programme » rouvre l’APERÇU, pas le questionnaire', () => {
    const b = bac({ profil: sansProgramme(), routines: [] });
    b.appel('rendreBandeauQuestionnaire()');
    const v = b.journal.bandeaux.pop();
    expect(v.quoi).toBe('Ton programme n’est pas encore créé.');
    expect(v.libelleReprendre).toBe('Voir mon programme');
    expect(v.surQuitter).toBeUndefined();
    v.surReprendre();
    expect(b.journal.apercu).toBe(1);
    expect(b.ctx.questionnaire).toBeNull();
    expect(b.journal.profil).toEqual([]);                              // rien n'est écrit
  });

  test('une routine archivée ne compte pas : le bandeau du programme reste', () => {
    const b = bac({ profil: sansProgramme(), routines: [{ id: 'r1', archivee_a: '2026-12-01T09:00:00Z' }] });
    b.appel('rendreBandeauQuestionnaire()');
    expect(b.journal.bandeaux.pop().quoi).toBe('Ton programme n’est pas encore créé.');
  });

  test('« Voir mon programme » n’ouvre rien par-dessus une séance ou une feuille', () => {
    const b = bac({ profil: sansProgramme(), routines: [] });
    b.appel('rendreBandeauQuestionnaire()');
    const v = b.journal.bandeaux.pop();
    b.ctx.voileOuvert = {};
    v.surReprendre();
    expect(b.journal.apercu).toBeUndefined();
  });

  test('contre-cas : une routine active, `programme_construit_le` posé, « moi », routines pas encore lues → pas de bandeau du programme', () => {
    const cas = [
      bac({ profil: sansProgramme(), routines: [{ id: 'r1', archivee_a: null }] }),
      bac({ profil: sansProgramme({ programme_construit_dossier: 'Mon programme', programme_construit_le: '2026-12-01T09:00:00Z' }), routines: [] }),
      bac({ profil: sansProgramme({ programme_choix: 'moi' }), routines: [] }),
      bac({ profil: sansProgramme() })                                  // routines pas encore lues
    ];
    cas.forEach((b) => { b.appel('rendreBandeauQuestionnaire()'); expect(b.journal.bandeaux).toEqual([null]); });
  });

  test('le bandeau « Le terminer » rouvre le questionnaire après « Plus tard »', () => {
    const b = bac({ profil: { id: 'u1', questionnaire_fait_le: null } });   // un compte d'avant l'inscription en blocs
    b.appel('ouvrirQuestionnaire()');
    b.appel('plusTardQuestionnaire()');
    b.appel('rendreBandeauQuestionnaire()');
    b.journal.bandeaux.pop().surReprendre();
    expect(b.ecran()).toBe('anciennete');
  });
});

describe('60-2a — la décision se reprend quand la ligne de profil ARRIVE', () => {
  function bacChargement(ligneDistante, avant) {
    const ouvertures = [];
    const ctx = {
      Cache: { peutEnvoyer: () => true }, userId: () => 'u1', generation: 1, generationValide: () => true,
      // 60-2b — l'identifiant d'une écriture de profil est celui de la session du CLIENT.
      Auth: { sessionCourante: () => Promise.resolve({ user: { id: 'u1' } }) }, entrer: () => {},
      Donnees: { monProfil: () => Promise.resolve(ligneDistante), enregistrerProfil: (id, c) => Promise.resolve(Object.assign({ id }, c, { questionnaire_fait_le: null })) },
      Profil, profil: avant === undefined ? null : avant, profilAEnvoyer: false, pseudoAInscrire: null, versionProfil: 0, ligneACreer: false,
      rendreBandeauQuestionnaire: () => { ctx.bandeaux = (ctx.bandeaux || 0) + 1; },
      rendreBandeauPhase: () => { ctx.bandeauxPhase = (ctx.bandeauxPhase || 0) + 1; },
      rendreCarteCycles: () => {}, preparerLesFiches: () => {}, jeuSuitLeProfil: () => {}, parcoursSuitLeProfil: () => {}, accueilSuitLeProfil: () => {}, niveauSuitLeProfil: () => {},
      mesuresSuiventLeProfil: async () => {}, sauverProfilLocal: () => Promise.resolve(), ecranCourant: 'semaine', rendreProfilEcran: () => {}, objectifsSuiventLeProfil: () => {},
      envoyerProfil: () => Promise.resolve(),
      ouvrirQuestionnaireSiDu: () => { ouvertures.push(ctx.profil); return false; }, refermerLInscriptionFinie: () => {}, Questionnaire,
      // 60-3b — la création de la ligne lit les données du compte (`metadonneesDuCompte`) ; « pris entre-temps » est retenu en local.
      racine: { localStorage: { getItem: () => null, setItem: () => {} } }, CLE_PSEUDO_PRIS: 'th-v2-pseudo-pris-'
    };
    vm.createContext(mainLibre(ctx));
    ['idDeSession', 'identifiantDuProfil', 'metadonneesDuCompte', 'retenirPseudoPris', 'chargerProfil']
      .forEach((f) => vm.runInContext(extraire(f), ctx));
    return { ctx, ouvertures };
  }

  test('⚠️ premier démarrage SANS cache : la ligne arrive, la décision est reprise sur la ligne reçue', async () => {
    const { ctx, ouvertures } = bacChargement({ id: 'u1', questionnaire_fait_le: null }, null);
    await vm.runInContext('chargerProfil()', ctx);
    expect(ouvertures).toEqual([{ id: 'u1', questionnaire_fait_le: null }]);
  });

  test('un compte tout neuf (aucune ligne) : la ligne est créée, puis la décision est reprise', async () => {
    const { ctx, ouvertures } = bacChargement(null, null);
    await vm.runInContext('chargerProfil()', ctx);
    expect(ouvertures).toHaveLength(1);
    expect(ouvertures[0].questionnaire_fait_le).toBeNull();
    expect(ouvertures[0].cartes_semaine).toEqual({ inscription: { ou: 'essentiel' } });   // sans la marque, l'essentiel ne s'ouvrirait jamais
  });

  test('⚠️ DISCRIMINANT — un geste posé PENDANT la lecture est plus récent qu’elle : la ligne lue ne le remplace pas', async () => {
    const { ctx, ouvertures } = bacChargement({ id: 'u1', questionnaire_fait_le: null, objectif: null }, { id: 'u1' });
    ctx.Donnees.monProfil = () => { ctx.versionProfil += 1; ctx.profil = { id: 'u1', objectif: 'muscle' }; return Promise.resolve({ id: 'u1', questionnaire_fait_le: null, objectif: null }); };
    await vm.runInContext('chargerProfil()', ctx);
    expect(ctx.profil.objectif).toBe('muscle');
    expect(ouvertures).toEqual([]);
  });

  test('le bandeau de Saisie suit la ligne qui vient d’arriver (même quand le questionnaire ne s’ouvre pas)', async () => {
    const { ctx } = bacChargement({ id: 'u1', questionnaire_fait_le: null }, null);
    await vm.runInContext('chargerProfil()', ctx);
    expect(ctx.bandeaux).toBe(1);
  });

  test('une modification locale en attente prime : la décision n’est pas reprise sur une ligne qu’on n’adopte pas', async () => {
    const { ctx, ouvertures } = bacChargement({ id: 'u1', questionnaire_fait_le: null }, { id: 'u1' });
    ctx.profilAEnvoyer = true;
    await vm.runInContext('chargerProfil()', ctx);
    expect(ouvertures).toEqual([]);
  });
});

describe('60-2a — l’envoi du profil : UN SEUL À LA FOIS, et une réponse n’efface jamais un geste plus récent', () => {
  function bacEnvoi() {
    const departs = [], attentes = [];
    const ctx = {
      Cache: { peutEnvoyer: () => true }, userId: () => 'u1', generation: 1, generationValide: () => true,
      Auth: { sessionCourante: () => Promise.resolve({ user: { id: 'u1' } }) }, entrer: () => {},
      Profil, profil: { id: 'u1', objectif: null }, profilAEnvoyer: false, ecranCourant: 'saisie',
      Donnees: { enregistrerProfil: (id, champs) => new Promise((ok) => {
        departs.push(JSON.parse(JSON.stringify(champs)));
        attentes.push(() => ok(Object.assign({ id }, champs)));
      }) },
      mesuresSuiventLeProfil: async () => {}, sauverProfilLocal: () => Promise.resolve(), rendreProfilEcran: () => {}, objectifsSuiventLeProfil: () => {}, envoiProfil: null, versionProfil: 0, ligneACreer: false,
      rendreBandeauQuestionnaire: () => {}, ouvrirQuestionnaireSiDu: () => false, Questionnaire
    };
    vm.createContext(mainLibre(ctx));
    ['idDeSession', 'identifiantDuProfil', 'poserProfil', 'envoyerProfil', 'envoyerProfilMaintenant']
      .forEach((f) => vm.runInContext(extraire(f), ctx));
    return { ctx, departs, attentes };
  }
  const tour = () => new Promise((ok) => setImmediate(ok));

  test('⚠️ DISCRIMINANT — deux gestes rapprochés : le second attend la réponse du premier, puis part avec les DEUX', async () => {
    const b = bacEnvoi();
    const un = vm.runInContext('poserProfil({ objectif: "force" }).then(() => envoiProfil)', b.ctx);
    await tour();
    const deux = vm.runInContext('poserProfil({ objectif: "muscle", priorites: ["dos"] }).then(() => envoiProfil)', b.ctx);
    await tour();
    expect(b.departs).toHaveLength(1);                                          // le second n'est PAS parti en parallèle
    b.attentes[0]();                                                            // la réponse du PREMIER arrive
    await un;
    await tour();
    // La réponse du premier ne remplace pas le geste plus récent…
    expect(b.ctx.profil).toMatchObject({ objectif: 'muscle', priorites: ['dos'] });
    // …et le second part avec l'état d'ALORS, rien n'est perdu.
    expect(b.departs).toHaveLength(2);
    expect(b.departs[1]).toEqual({ objectif: 'muscle', priorites: ['dos'] });
    // le drapeau reste levé tant que le dernier n'a pas répondu (116 : il porte les colonnes du geste qui attend)
    expect(b.ctx.profilAEnvoyer).toEqual({ objectif: 'muscle', priorites: ['dos'] });
    b.attentes[1]();
    await deux;
    expect(b.ctx.profil).toEqual({ id: 'u1', objectif: 'muscle', priorites: ['dos'] });
    expect(b.ctx.profilAEnvoyer).toBe(false);
  });

  test('un geste seul : la réponse du serveur est adoptée, le drapeau retombe', async () => {
    const b = bacEnvoi();
    const un = vm.runInContext('poserProfil({ objectif: "force" }).then(() => envoiProfil)', b.ctx);
    await tour();
    b.attentes[0]();
    await un;
    expect(b.ctx.profil).toEqual({ id: 'u1', objectif: 'force' });
    expect(b.ctx.profilAEnvoyer).toBe(false);
  });

  test('un envoi qui échoue ne bloque pas le suivant : il part, et le drapeau reste levé', async () => {
    const b = bacEnvoi();
    b.ctx.Donnees.enregistrerProfil = (id, champs) => { b.departs.push(champs); return Promise.reject(new Error('hors ligne')); };
    await vm.runInContext('poserProfil({ objectif: "force" }).then(() => envoiProfil)', b.ctx);
    expect(b.ctx.profilAEnvoyer).toEqual({ objectif: 'force' });   // 116 : la colonne du geste attend
    await vm.runInContext('poserProfil({ objectif: "muscle" }).then(() => envoiProfil)', b.ctx);
    expect(b.departs).toHaveLength(2);
    expect(b.ctx.profil.objectif).toBe('muscle');
  });
});

describe('60-2a — le routage d’entrée et la vue', () => {
  test('l’entrée complète décide sur le cache (avant tout rendu), et la ré-entrée ne reprend jamais la main sur le questionnaire', () => {
    const entree = extraire('entrerVraiment');
    expect(entree).toMatch(/ouvrirQuestionnaireSiDu\(\)/);
    expect(entree).not.toMatch(/doitOuvrirProfil/);
    expect(entree.indexOf('ouvrirQuestionnaireSiDu()')).toBeLessThan(entree.indexOf('rendreRoute(routeInitiale)'));
    // 244 — une seule garde de fin d'entrée (`ecranTenu`), lue par les deux entrées.
    expect(entree).toMatch(/if \((ecranTenu\(\)\) return;\s*|!ecranTenu\(\)\) )rendreRoute/);
    expect(extraire('reentrer')).toMatch(/if \((ecranTenu\(\)\) return;\s*|!ecranTenu\(\)\) )rendreRoute/);
    expect(extraire('ecranTenu')).toMatch(/!vues\.questionnaire\.hidden/);
  });

  test('⚠️ DISCRIMINANT — `montrer` : un AUTRE écran posé par-dessus ferme le questionnaire (l’état suit sa vue) ; le sien ne le ferme pas', () => {
    function bacMontrer(ouvert) {
      const fermes = [];
      const ctx = {
        ecranCourant: 'questionnaire', Moteur: { jourCivil: () => '2026-12-23' }, questionnaire: ouvert ? { ecran: 'toi' } : null, refusProfil: null,
        fermerReorganisation: () => {}, fermerQuestionnaire: () => { fermes.push(true); ctx.questionnaire = null; },
        Routeur: { ongletDe: () => null, PROFIL: 'profil', SAISIE: 'saisie' }, appliquerJeu: () => {},
        vues: { liste: { hidden: true }, questionnaire: { hidden: false } },
        $: () => null, Rendu: { rendreOnglets: () => {} }, doc: { querySelector: () => null }, Ouverture: { finir: () => {} },
        seance: null, poserLaPremiereLecture: () => {}, mesurerBarres: () => {}, marquerProfilVu: () => {}, toastRecap: null, cacherToastRecap: () => {}, arreterDuree: () => {}, arreterMouvement: () => {}, montrerBandeauMaj: () => {}
      };
      vm.createContext(mainLibre(ctx));
      vm.runInContext(extraire('montrer'), ctx);
      return { ctx, fermes };
    }
    const a = bacMontrer(true);
    vm.runInContext("montrer('liste')", a.ctx);
    expect(a.fermes).toHaveLength(1);
    expect(a.ctx.questionnaire).toBeNull();
    const b = bacMontrer(true);
    vm.runInContext("montrer('questionnaire')", b.ctx);
    expect(b.fermes).toEqual([]);
    expect(b.ctx.questionnaire).not.toBeNull();
  });

  test('la session perdue ferme le questionnaire et oublie l’envoi en vol ; « Rafraîchir » ne recouvre pas un questionnaire qu’il vient d’ouvrir', () => {
    // 70 — la récupération en attente part avec la session (entre les deux, sans rien changer d'autre).
    // P0 (28/11/2026) — la session perdue passe par `sessionTerminee` → `viderEtatDuCompte('session')`.
    expect(extraire('sessionTerminee')).toMatch(/viderEtatDuCompte\('session'\);\s*oublierLAppareilSansCompte\(\);\s*if \(ecranCourant === 'connexion' && modeEntree === 'arrivee'\) return;[^\n]*\s*allerA\(Routeur\.CONNEXION/);
    expect(extraire('viderEtatDuCompte')).toMatch(/if \(pour === 'session' \|\| pour === 'quitter'\) \{[\s\S]*?recuperation = null; renduPour = null;/);
    expect(extraire('oublierLaMemoireDuCompte')).toMatch(/profil = null; profilAEnvoyer = false; refusProfil = null;\s*fermerQuestionnaire\(\); envoiProfil = null; versionProfil = 0; ligneACreer = false;/);
    expect(APP).toMatch(/await chargerProfil\(\);[^}]*if \(vues\.questionnaire\.hidden\) afficherSemaine\(\);/);
  });

  test('le retour du réseau ne renvoie le profil que s’il y a quelque chose à envoyer (un cache périmé n’écrase pas un autre appareil)', () => {
    // 134 (I-13) — le gestionnaire porte un nom, `renvoyerCeQuiAttend`, que le retour au premier plan appelle aussi.
    expect(APP).toMatch(/function renvoyerCeQuiAttend\(\) \{ vidanger\(\); if \(profilAEnvoyer\) envoyerProfil\(\); if \(appareilsARetirer\) retirerMesAutresAppareils\(\); if \(pushNatif\.change\(\)\) accorderLesNotifications\(\); \}/);
    expect(APP).toMatch(/addEventListener\('online', renvoyerCeQuiAttend\)/);
  });

  test('la déconnexion ferme le questionnaire et oublie l’envoi en vol', () => {
    expect(extraire('deconnecter')).toMatch(/viderEtatDuCompte\('quitter', uid, null, portee, effacer\)/);
    expect(extraire('oublierLaMemoireDuCompte')).toMatch(/fermerQuestionnaire\(\);\s*envoiProfil = null/);
  });
});

// ═══ 60-3 — L'ÉCRAN 8 ET LA FEUILLE « TES SÉANCES QUI REVIENNENT » ══════════
describe('60-3 — l’écran 8, seulement sans routine, et la feuille après « Commencer »', () => {
  // Jusqu'à l'écran « Temps » : les réponses obligatoires, rien d'autre.
  const jusquAuTemps = (b, tot = 'deduit') => {
    const cont = () => b.actions().surContinuer();
    const choix = (c, v) => b.actions().surChoix(c, v);
    choix('depuis', '1_a_3_ans'); choix('notees', 'non'); cont();
    // 15/12 (voie tôt) : « Mon programme » peut venir tôt ; on y prend « Garder ce que je fais » (ou `tot`).
    const pas = () => { if (b.ecran() === 'programme') choix('programme', tot); cont(); };
    for (let n = 0; b.ecran() !== 'but' && n < 12; n++) pas();
    choix('objectif', 'force'); choix('phase', 'maintien'); cont();
    for (let n = 0; b.ecran() !== 'temps' && n < 12; n++) pas();
    return { cont, choix };
  };

  test('les routines pas encore lues : elles se chargent à l’ouverture', () => {
    const b = bac();
    b.appel('ouvrirQuestionnaire()');
    expect(b.journal.chargements).toBe(1);
    const lue = bac({ routines: [] });
    lue.appel('ouvrirQuestionnaire()');
    expect(lue.journal.chargements).toBeUndefined();
  });

  test('voie tôt : des séances et aucune routine, « Mon programme » vient juste après « Ce que je sais »', () => {
    const b = bac({ routines: [] });
    b.appel('ouvrirQuestionnaire()');
    b.actions().surChoix('depuis', '1_a_3_ans'); b.actions().surChoix('notees', 'non'); b.actions().surContinuer();
    expect(b.ecran()).toBe('sait');
    b.actions().surContinuer();
    expect(b.ecran()).toBe('programme');
    expect(b.vueCourante().blocs[0].options.map((o) => o.cle)).toEqual(['deduit', 'moi', 'construis']);
    b.actions().surContinuer();                                      // « Continuer » éteint sans chemin
    expect(b.ecran()).toBe('programme');
  });

  test('aucune routine : « Garder ce que je fais » s’écrit tôt, saute les jours et les priorités ; la feuille s’ouvre APRÈS « Commencer »', async () => {
    const b = bac({ routines: [] });
    b.appel('ouvrirQuestionnaire()');
    const { cont, choix } = jusquAuTemps(b);
    expect(b.journal.profil.some((c) => c.programme_choix === 'deduit')).toBe(true);
    expect(b.vueCourante().progression.total).toBe(10);              // « Mon programme » compté, les priorités retirées
    cont();                                                          // pas de jours à demander : « Garder » les saute
    expect(b.ecran()).toBe('coach');
    choix('coach', 'normal'); cont();
    expect(b.ecran()).toBe('recap');
    expect(b.vueCourante().blocs[0].lignes.map((l) => l.libelle)).toContain('Programme');
    expect(b.journal.retrouver).toBeUndefined();                     // rien avant « Commencer »
    await b.actions().surContinuer();
    expect(b.ctx.questionnaire).toBeNull();
    expect(b.journal.saisie).toBe(1);
    expect(b.journal.retrouver).toBe(1);
  });

  test('« Je crée mes routines moi-même » : Saisie (la bibliothèque), pas de feuille', async () => {
    const b = bac({ routines: [] });
    b.appel('ouvrirQuestionnaire()');
    const { cont, choix } = jusquAuTemps(b, 'moi');
    expect(b.journal.profil.some((c) => c.programme_choix === 'moi')).toBe(true);
    choix('seances', 3); cont();
    choix('coach', 'normal'); cont();
    await b.actions().surContinuer();
    expect(b.journal.saisie).toBe(1);
    expect(b.journal.retrouver).toBeUndefined();
  });

  test('⚠️ DISCRIMINANT — une routine : pas d’écran 8, la barre ne le compte pas, pas de feuille même si la base dit « deduit »', async () => {
    const b = bac({ routines: [{ id: 'r1', nom: 'Push' }],
                    profil: { id: 'u1', questionnaire_fait_le: null, programme_choix: 'deduit' } });
    b.appel('ouvrirQuestionnaire()');
    const { cont, choix } = jusquAuTemps(b);
    expect(b.vueCourante().progression.total).toBe(10);
    cont();
    expect(b.ecran()).toBe('coach');
    choix('coach', 'normal'); cont();
    expect(b.vueCourante().blocs[0].lignes.map((l) => l.libelle)).not.toContain('Programme');
    await b.actions().surContinuer();
    expect(b.journal.retrouver).toBeUndefined();
  });

  test('⚠️ 60-4 DISCRIMINANT — aucune routine ET aucune séance : l’écran 8 existe (la barre le compte), avec deux choix, jamais « Garder ce que je fais »', async () => {
    const b = bac({ routines: [], seances: [] });
    b.appel('ouvrirQuestionnaire()');
    const { cont, choix } = jusquAuTemps(b);
    expect(b.vueCourante().progression.total).toBe(11);
    choix('seances', 4); cont();                                     // sans séance : le programme reste après le temps
    expect(b.ecran()).toBe('programme');
    expect(b.vueCourante().blocs[0].options.map((o) => o.cle).sort()).toEqual(['construis', 'moi']);   // leur ordre est jugé avec la reco du coach
    choix('programme', 'moi'); cont();
    expect(b.journal.profil.pop()).toEqual({ programme_choix: 'moi' });
    choix('coach', 'normal'); cont();
    expect(b.ecran()).toBe('recap');
    expect(b.vueCourante().blocs[0].lignes.map((l) => l.libelle)).toContain('Programme');
    await b.actions().surContinuer();
    expect(b.journal.retrouver).toBeUndefined();
  });

  test('⚠️ 60-4 — un « deduit » hérité d’avant, sans aucune séance maintenant : la feuille ne s’ouvre pas', async () => {
    const b = bac({ routines: [], seances: [] });
    b.appel('ouvrirQuestionnaire()');
    const { cont, choix } = jusquAuTemps(b);
    choix('seances', 3); cont();
    choix('programme', 'moi'); cont();
    choix('coach', 'normal'); cont();
    b.ctx.questionnaire.rep.programme = 'deduit';
    await b.actions().surContinuer();
    expect(b.journal.retrouver).toBeUndefined();
  });

  // ═══ 60-4 — « Construis-le-moi » : l'écran 8b dans le parcours ═══════════════
  const faitsAvecRythme = (rythme) => ({ seances: 30, depuis: new Date(2026, 4, 1), rythme, dureeMin: null, maximums: [], autres: [] });

  test('⚠️ 60-4 — « Construis-le-moi » : les jours sont sur l’écran du temps, pré-cochés par le rythme, écriture, récapitulatif', async () => {
    const b = bac({ routines: [], faits: faitsAvecRythme(3.4) });
    b.appel('ouvrirQuestionnaire()');
    const { cont, choix } = jusquAuTemps(b, 'construis');
    expect(b.journal.profil.some((c) => c.programme_choix === 'construis')).toBe(true);
    expect(b.vueCourante().progression.total).toBe(13);                    // plus d'écran 8b dans le parcours complet ; les tractions et les supersets comptent (23/12)
    expect(b.ecran()).toBe('temps');
    expect(b.ctx.questionnaire.rep.seances).toBe(3);                       // le rythme montré à l'écran 3a, arrondi
    expect(b.vueCourante().bouton.actif).toBe(true);
    choix('seances', 4);
    cont();
    expect(b.journal.profil.pop()).toEqual({ seances_par_semaine: 4 });
    expect(b.ecran()).toBe('tractions'); cont();
    expect(b.ecran()).toBe('supersets'); cont();                           // facultative : sans réponse, rien ne s'écrit
    expect(b.ecran()).toBe('coach');
    choix('coach', 'normal'); cont();
    expect(b.ecran()).toBe('recap');
    const programme = b.vueCourante().blocs[0].lignes.filter((l) => l.libelle === 'Programme')[0];
    expect(programme.valeur).toBe('Construis-le-moi · 4\u00a0jours');
    await b.actions().surContinuer();
    expect(b.ctx.questionnaire).toBeNull();
    expect(b.journal.retrouver).toBeUndefined();                           // « Garder ce que je fais » seul ouvre la feuille
    expect(b.journal.apercu).toBe(1);                                      // « Construis-le-moi » ouvre l'aperçu du programme, par-dessus Saisie
  });

  test('⚠️ 60-4 — « Garder ce que je fais » n’ouvre PAS l’aperçu, « Construis-le-moi » n’ouvre PAS la feuille 8a, « Je crée mes routines moi-même » aucune', async () => {
    for (const [choixProgramme, retrouver, apercu] of [['deduit', 1, undefined], ['construis', undefined, 1], ['moi', undefined, undefined]]) {
      const b = bac({ routines: [], faits: faitsAvecRythme(3), seances: [{ id: 's1' }] });
      b.appel('ouvrirQuestionnaire()');
      const { cont, choix } = jusquAuTemps(b, choixProgramme);
      if (choixProgramme !== 'deduit') choix('seances', 3);
      cont();
      expect(b.ecran()).toBe(choixProgramme === 'construis' ? 'tractions' : 'coach');
      if (choixProgramme === 'construis') cont();
      expect(b.ecran()).toBe(choixProgramme === 'construis' ? 'supersets' : 'coach');
      if (choixProgramme === 'construis') cont();
      choix('coach', 'normal'); cont();
      expect(b.ecran()).toBe('recap');
      await b.actions().surContinuer();
      expect([b.journal.retrouver, b.journal.apercu]).toEqual([retrouver, apercu]);
    }
  });

  test('les jours déjà en base priment sur le rythme ; inchangés, ils ne sont pas réécrits', () => {
    const b = bac({ routines: [], faits: faitsAvecRythme(2),
                    profil: { id: 'u1', questionnaire_fait_le: null, seances_par_semaine: 5 } });
    b.appel('ouvrirQuestionnaire()');
    const { cont } = jusquAuTemps(b, 'construis');
    expect(b.ecran()).toBe('temps');
    expect(b.ctx.questionnaire.rep.seances).toBe(5);
    const avant = b.journal.profil.length;
    cont();
    expect(b.ecran()).toBe('tractions');
    expect(b.journal.profil).toHaveLength(avant);                          // jours inchangés : rien à écrire
  });

  test('sans jours déclarés ni rythme : rien n’est pré-coché, « Continuer » attend sur l’écran du temps', () => {
    const b = bac({ routines: [], seances: [], faits: faitsAvecRythme(null) });
    b.appel('ouvrirQuestionnaire()');
    const { cont, choix } = jusquAuTemps(b);
    expect(b.ecran()).toBe('temps');
    expect(b.ctx.questionnaire.rep.seances).toBeNull();
    expect(b.vueCourante().bouton.actif).toBe(false);
    cont();
    expect(b.ecran()).toBe('temps');                                       // éteint : le geste ne passe pas
    choix('seances', 6);
    expect(b.vueCourante().bouton.actif).toBe(true);
  });

  test('« Retour » depuis l’écran du temps ramène à l’écran d’avant sans rien écrire', () => {
    const b = bac({ routines: [], faits: faitsAvecRythme(3) });
    b.appel('ouvrirQuestionnaire()');
    jusquAuTemps(b, 'construis');
    const avant = b.journal.profil.length;
    b.actions().surRetour();
    expect(b.ecran()).toBe('priorites');
    expect(b.journal.profil).toHaveLength(avant);
  });

  test('⚠️ 60-4 — changer « Programme » vers « Construis-le-moi » depuis le récapitulatif, sans jours : l’écran du temps d’abord, PUIS le récapitulatif', () => {
    const b = bac({ routines: [], faits: faitsAvecRythme(null) });
    b.appel('ouvrirQuestionnaire()');
    const { cont, choix } = jusquAuTemps(b);                               // « Garder » : aucun jour demandé
    cont();
    choix('coach', 'normal'); cont();
    expect(b.ecran()).toBe('recap');
    b.actions().surChanger('programme');
    expect(b.ecran()).toBe('programme');
    choix('programme', 'construis'); cont();
    expect(b.ecran()).toBe('temps');                                       // pas directement le récapitulatif
    choix('seances', 3); cont();
    expect(b.ecran()).toBe('recap');
    const ligne = b.vueCourante().blocs[0].lignes.filter((l) => l.libelle === 'Programme')[0];
    expect(ligne.valeur).toBe('Construis-le-moi · 3\u00a0jours');
    // Et un autre chemin depuis le récapitulatif y retourne directement.
    b.actions().surChanger('programme');
    choix('programme', 'moi'); cont();
    expect(b.ecran()).toBe('recap');
  });

  test('les routines inconnues (hors ligne) : pas d’écran 8', () => {
    const b = bac();
    b.appel('ouvrirQuestionnaire()');
    const { cont, choix } = jusquAuTemps(b);
    choix('seances', 3); cont();
    expect(b.ecran()).toBe('coach');
  });
});


// ═══ Lot 5 (26/11/2026) — le parcours court à l'ouverture automatique ; « Terminer » reprend au premier écran sans réponse ═══
describe('25/12/2026 — l’inscription en trois blocs, jouée', () => {
  const neuf = (o) => { const b = bac(Object.assign({ routines: [], seances: [] }, o)); b.appel('ouvrirQuestionnaireSiDu()'); return b; };
  const choix = (b, c, v) => b.actions().surChoix(c, v);
  const cont = (b) => b.actions().surContinuer();
  const marque = (b) => b.ctx.profil.cartes_semaine.inscription.ou;
  const essentiel = (b, depuis) => {
    choix(b, 'objectif', 'muscle'); cont(b);
    choix(b, 'sexe', 'femme'); b.actions().surSaisie('naissance', '1990-05-12'); cont(b);
    choix(b, 'depuis', depuis || 'commence'); cont(b);
  };

  test('⚠️ l’essentiel ne se passe pas : ni « Plus tard », ni « Continuer » sans réponse, et le retour du téléphone n’en sort pas', () => {
    const b = neuf();
    expect(b.vueCourante()).toMatchObject({ sansPlusTard: true, retour: false, bouton: { actif: false } });
    b.actions().surContinuer(); b.ctx.gardeQuestionnaire().afficher();
    expect([b.ecran(), b.journal.profil, b.journal.accueil]).toEqual(['but', [], undefined]);
    choix(b, 'objectif', 'force'); cont(b);
    expect(b.ecran()).toBe('toi');
    expect(b.vueCourante().retour).toBe(true);
    b.ctx.gardeQuestionnaire().afficher();                                         // le retour du téléphone = « Retour »
    expect(b.ecran()).toBe('but');
  });

  test('un débutant : cinq écrans, chaque écran écrit ses réponses, puis « Ton programme est prêt » et l’aperçu', async () => {
    const b = neuf();
    essentiel(b);
    expect(b.journal.profil[0]).toMatchObject({ objectif: 'muscle' });
    expect(b.journal.profil[1]).toEqual({ sexe: 'femme', date_naissance: '1990-05-12' });
    expect(b.journal.profil[2]).toEqual({ anciennete: 'moins_1_an', historique_declare: 'debutant', cartes_semaine: { inscription: { ou: 'programme' } } });
    expect(b.ecran()).toBe('salle');
    choix(b, 'materiel', 'maison_minimal');
    expect(b.vueCourante().bouton.actif).toBe(false);                              // 30/12/2026 : la barre de traction, hors d'une salle
    choix(b, 'barre_traction', 'non'); cont(b);
    expect(b.journal.profil[3]).toMatchObject({ materiel: 'maison_minimal', ma_salle: { barre_traction: false } });
    expect(b.ctx.profil.programme_choix).toBeUndefined();                          // fermée ici : rien ne dit qu'un programme est choisi
    choix(b, 'seances', 3);
    expect(b.vueCourante().bouton.actif).toBe(false);
    choix(b, 'duree', 60); cont(b);
    expect(b.journal.profil.pop()).toEqual({ seances_par_semaine: 3, duree_seance_min: 60, temps_reponse: 'max', programme_choix: 'construis',
      cartes_semaine: { inscription: { ou: 'programme' }, 'question:sport_principal': { vu: MAINTENANT_FIGE } } });   // « La muscu est ton sport principal ? » était à l'écran : pas répondu, on ne la repose pas
    expect(b.vueCourante()).toMatchObject({ id: 'pret', bouton: { libelle: 'Voir mon programme', actif: true } });
    await cont(b);
    expect([b.ctx.questionnaire, b.journal.apercu]).toEqual([null, 1]);
  });

  test('« Passer cette partie » : l’accueil, rien d’écrit, et la carte propose de le construire ; elle rouvre le bloc, « Retour » ramène à l’accueil', () => {
    const b = neuf();
    essentiel(b, '1_a_3_ans');
    const avant = b.journal.profil.length;
    b.actions().surGeste('passer');
    expect([b.ctx.questionnaire, b.journal.accueil, b.journal.profil.length]).toEqual([null, 1, avant]);
    expect(b.appel('programmeDeLInscriptionAProposer()')).toBe('construire');
    expect(b.appel('ouvrirQuestionnaireSiDu()')).toBe(false);
    b.appel('ouvrirLeProgrammeDeLInscription()');
    expect([b.ecran(), b.vueCourante().retour]).toEqual(['salle', false]);
    b.ctx.gardeQuestionnaire().afficher();
    expect([b.ctx.questionnaire, b.journal.accueil]).toEqual([null, 2]);
    // « Construis-moi un programme » (Programme) pose les mêmes questions ; le retour y ramène.
    b.ctx.ecranCourant = 'saisie';
    b.appel('refaireMonProgramme()');
    expect([b.ecran(), b.ctx.questionnaire.refaire]).toEqual(['salle', false]);
    b.ctx.gardeQuestionnaire().afficher();
    expect(b.journal.saisie).toBe(1);
  });

  test('« Juste un carnet » : deux écrans, le coach se tait, aucun programme proposé', () => {
    const b = neuf();
    b.actions().surGeste('carnet');
    expect(b.journal.profil.pop()).toEqual({ intention: 'entretien' });
    choix(b, 'sexe', 'non_precise'); choix(b, 'sansDate', true);
    expect(b.vueCourante().bouton).toEqual({ libelle: 'Commencer', actif: true });
    cont(b);
    expect([b.ctx.questionnaire, b.journal.accueil, marque(b)]).toEqual([null, 1, 'carnet']);
    expect(b.ctx.profil.cartes_semaine).toMatchObject({ 'question:sexe': { vu: MAINTENANT_FIGE }, 'question:naissance': { vu: MAINTENANT_FIGE } });
    expect(b.appel('programmeDeLInscriptionAProposer()')).toBeNull();
    // Le coach allumé plus tard : l'inscription se rouvre sur ce qu'elle n'a jamais demandé, sans redemander les refus.
    b.ctx.profil = Object.assign({}, b.ctx.profil, { intention: 'progresser', cartes_semaine: Questionnaire.cartesApresLeCarnet(b.ctx.profil, 'progresser') });
    expect(b.appel('ouvrirQuestionnaireSiDu()')).toBe(true);
    expect(b.ecran()).toBe('but');
    choix(b, 'objectif', 'force'); cont(b); cont(b);
    expect(b.ecran()).toBe('anciennete');
  });

  test('l’import : l’essentiel est écrit avant ; annulé, on continue sans ; avec des séances, « Ce que je sais » et le chemin', () => {
    const b = neuf();
    choix(b, 'objectif', 'force'); cont(b);
    choix(b, 'sexe', 'homme'); choix(b, 'sansDate', true); cont(b);
    choix(b, 'depuis', '3_a_5_ans'); choix(b, 'importer', true); cont(b);
    expect([b.journal.imports, marque(b), b.ctx.profil.historique_declare]).toEqual([1, 'programme', 'import']);
    const reponses = b.ctx.importDuQuestionnaire;
    b.appel('fermerQuestionnaire()');                                              // `montrer` le ferme quand l'import s'affiche
    b.appel('reprendreLeQuestionnaire()');
    expect(b.ecran()).toBe('salle');
    b.appel('fermerQuestionnaire()');
    b.ctx.importDuQuestionnaire = reponses; b.ctx.local.seances = [{ id: 's1' }];
    b.appel('reprendreLeQuestionnaire()');
    expect(b.ecran()).toBe('sait');
    cont(b); choix(b, 'programme', 'deduit'); cont(b);
    choix(b, 'materiel', 'salle_complete');
    expect(b.vueCourante().bouton.libelle).toBe('Commencer');
    cont(b);
    expect(b.ctx.profil.programme_choix).toBe('deduit');
  });

  test('un autre téléphone a déjà répondu : l’inscription ouverte sur le cache se referme, sauf si la personne y a touché', () => {
    [[false, null], [true, 'but']].forEach(([touche, attendu]) => {
      const b = neuf();
      if (touche) choix(b, 'objectif', 'force');
      b.ctx.profil = { id: 'u1', cartes_semaine: { inscription: { ou: 'programme' } } };
      b.appel('refermerLInscriptionFinie()');
      expect(b.ecran()).toBe(attendu);
    });
  });

  test('la date se tape : « Continuer » suit sans redessiner ; « Ne pas la donner » efface ce qui était tapé', () => {
    const b = neuf();
    choix(b, 'objectif', 'force'); cont(b); choix(b, 'sexe', 'homme');
    const n = b.journal.rendus.length;
    expect(b.actions().surSaisie('naissance', '19-05-12')).toBeNull();
    expect(b.journal.allume).toBe(false);
    b.actions().surSaisie('naissance', '1990-05-12');
    expect([b.journal.allume, b.journal.rendus.length]).toEqual([true, n]);
    choix(b, 'sansDate', true); choix(b, 'sansDate', true);
    expect(b.vueCourante().blocs.filter((x) => x.type === 'date')[0].valeur).toBe('');
  });
});

describe('lot 5 — la reprise (n° 3)', () => {
  test('« Le terminer » après le parcours court : liste complète, reprise au premier écran sans réponse, les répondus ne se remontrent pas', () => {
    const b = bac({ routines: [], seances: [],
      profil: { id: 'u1', questionnaire_fait_le: null, historique_declare: 'debutant', anciennete: 'moins_1_an', date_naissance: '1990-01-01',
                materiel: 'salle_complete', objectif: 'muscle', programme_choix: 'moi' } });
    b.appel('rendreBandeauQuestionnaire()');
    expect(b.journal.bandeaux.pop()).toBeNull();                                 // n° 59 : parcours court complet, plus de bandeau
    b.appel('ouvrirQuestionnaire()');                                            // « Terminer » reste possible (Profil › questionnaire)
    expect(b.ctx.questionnaire.court).toBe(false);
    expect(b.ecran()).toBe('toi');                                               // pas « ancienneté » ; le sexe, la taille et le poids n'ont pas été demandés
    expect(b.vueCourante().retour).toBe(true);
    expect(b.vueCourante().progression.total).toBe(10);                          // la barre garde la liste complète
    const vus = [b.ecran()];
    for (let n = 0; b.ecran() !== 'recap' && n < 12; n++) {
      const e = b.ecran();
      if (e === 'but') { b.actions().surChoix('objectif', 'muscle'); b.actions().surChoix('phase', 'maintien'); }
      if (e === 'coach') b.actions().surChoix('coach', 'normal');
      if (e === 'temps') b.actions().surChoix('seances', 3);
      b.actions().surContinuer();
      if (b.ecran() !== e) vus.push(b.ecran());
    }
    expect(vus).toEqual(['toi', 'but', 'raides', 'priorites', 'temps', 'coach', 'recap']);   // « Programme » et la salle sont déjà répondus
    b.actions().surRetour();
    expect(b.ecran()).toBe('coach');
  });

  test('DISCRIMINANT — « Plus tard » à l’écran 3 : « Le terminer » reprend à « Toi » (le premier qui manque), pas au début', () => {
    const b = bac({ routines: [], seances: [],
      profil: { id: 'u1', questionnaire_fait_le: null, historique_declare: 'debutant', anciennete: 'moins_1_an' } });
    b.appel('ouvrirQuestionnaire()');
    expect(b.ecran()).toBe('toi');
  });

  test('un compte vierge qui touche « Le terminer » repart du premier écran (rien de sauté)', () => {
    const b = bac({ routines: [], seances: [] });
    b.appel('ouvrirQuestionnaire()');
    expect(b.ecran()).toBe('anciennete');
    expect(b.ctx.questionnaire.dejaRepondus).toEqual([]);
  });
});

// Codex, PR 1445 (30/12/2026) — « Refaire mon programme » : « Plus » vide la durée et éteint « Continuer » ; les minutes tapées doivent le rallumer.
test('DISCRIMINANT — « Refaire mon programme », « Plus » puis 100 minutes : « Continuer » se rallume pendant la frappe ; 5 minutes : il reste éteint', () => {
  const b = bac();
  b.ctx.questionnaire = { refaire: true, court: false, ecran: 'temps', rep: { programme: 'construis', seances: 3, duree: null, dureePlus: true }, textes: {}, erreurs: {} };
  b.appel("saisirDansQuestionnaire('duree', '100')");
  expect([b.ctx.questionnaire.rep.duree, b.journal.allume]).toEqual([100, true]);
  b.appel("saisirDansQuestionnaire('duree', '5')");
  expect(b.journal.allume).toBe(false);
});
