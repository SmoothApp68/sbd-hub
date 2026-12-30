// Aide de test — rejoue `rendreProfilEcran` (v2/js/app.js) dans un bac à sable,
// avec le VRAI `profil.js`, et rend ce qu'elle passe à `Rendu.rendreProfil` :
// les sections telles que l'écran les reçoit, et ce que leurs gestes écrivent.
//
// 54-1 — remplace les gardes qui cherchaient du TEXTE dans `app.js`
// (`toContain("titre: 'TA SEMAINE'")`, `toContain('Profil.sectionRythme(p,
// ecrireProfil)')`…). Celles-ci passaient tant que la ligne existait, même
// morte ; ici, une section absente, renommée, ou branchée sur autre chose
// qu'`ecrireProfil` fait tomber le test.
const fs = require('fs');
const path = require('path');
const vm = require('vm');

const APP = fs.readFileSync(path.join(__dirname, '../../v2/js/app.js'), 'utf8');
function extraire(nom) {
  const m = APP.match(new RegExp('^  (async )?function ' + nom + '\\b[\\s\\S]*?^  }', 'm'));
  if (!m) throw new Error('introuvable : ' + nom);
  return m[0];
}

function profilEcran(profil, options) {
  const opt = options || {};
  require('../../v2/js/modele.js');
  require('../../v2/js/semaine.js');
  const Profil = require('../../v2/js/profil.js');
  global.self = global;
  require('../../v2/js/palier.js');
  const Moteur = require('../../v2/js/moteur.js');   // 201 — « Les mots du coach » lit le lexique
  const ecrits = [];
  const ouverts = [];
  const questionnairesOuverts = [];
  const programmesOuverts = [];
  const sallesOuvertes = [];
  const retoursOuverts = [];
  const pages = [], feuilles = [];
  let vue = null;
  let partielle = null;   // ce que reçoit le Profil lui-même (deux groupes), à côté de la vue entière
  let bandeau = null;
  // 116 — ce que l'écran pose EN TÊTE du Profil (`noteProfil`, `refusProfil`) : relevé dans `enTete`.
  const enTete = [];
  const element = () => ({ textContent: '', firstChild: null, insertBefore: (n) => { enTete.push(n); } });
  const ctx = {
    Profil, Date,
    profil: profil || {},
    local: { pesees: [], seances: [], series: [], exercices: [] },
    sessionActive: null,
    Routeur: { PROFIL: 'profil', EXERCICES: 'exercices', POIDS: 'poids', analyser: () => ({ vue: 'profil' }) },
    Poids: { resume: () => null },
    Modele: { nombreSigne: (n) => String(n), nombreGroupe: (n) => String(n), quand: (d) => String(d), pluriel: require('../../v2/js/modele.js').pluriel, IMPORTER_MES_SEANCES: require('../../v2/js/modele.js').IMPORTER_MES_SEANCES },
    Rendu: { rendreProfil: (cible, v) => { partielle = v; }, rendreFeuilleLigneDuCoach: (cible, sec) => { feuilles.push(sec); }, dateCourte: (d) => String(d),
             el: (balise, classe, texte) => ({ balise, classe, texte }),
             // 64B — le bandeau du jeu : ce que l'écran lui passe (l'état, ou `null` jeu éteint).
             rendreBandeauJeu: (rond, ligne, etat, initiale, titre) => { bandeau = { etat, initiale, titre }; } },
    // 64B — le jeu (JEU-V1 §9.3) : `jeuAllume` est le VRAI (extrait), l'état est de papier (`options.etatJeu`).
    etatDuJeuCourant: () => opt.etatJeu || { succes: { ids: [] } }, nomDuTitrePorte: () => 'Mode bourrin',   // 24/12/2026 : le titre porté, tel que l'app le nomme
    Jeu: { vitrine: (e) => (e.succes.ids || []).slice(0, 3) },
    succesDecrit: (id) => ({ id }),
    montrer: () => {}, $: element,
    // 58-1 : le compte des exercices faits vient du module des faits.
    faits: { compterExercices: () => ({ total: 0, faits: 0 }), parisDuCoach: () => opt.parisDuCoach || null, chiffresParSemaine: () => [] }, corpus: () => ({}),
    // Navigation PR 2 — le Profil ne montre que deux groupes, le reste est derrière ⚙ : l'aide relève la vue ENTIÈRE (`construireVueDuProfil`).
    GROUPES_DU_PROFIL: ['Mon coach', 'Mon programme'], modeDuGraphique: 'duree', ecranCourant: 'profil',
    rendreReglagesEcran: () => {}, ouvrirVoirComme: () => {}, ouvrirCalendrier: () => {},
    ecrireProfil: (champs) => { ecrits.push(champs); },
    nombreGroupe: (n) => String(n),
    ligneChoix: (cle, libelle) => ({ cle, libelle }),
    ligneQuestion: (cle, libelle) => (cle === 'supersets' ? null : { cle, libelle }),   // 24/12/2026 — la vraie est jouée dans v2-questions-a-reposer
    marquerProfilVu: () => {}, afficherSaisie: () => {}, allerA: () => {},
    rendreMesExercices: () => {}, rendrePoids: () => {}, ouvrirSaisieProfil: () => {},
    ouvrirLesMesures: () => {}, ligneAccordMesures: () => ({ libelle: 'Accord pour mes mesures', facultatif: true, sansValeur: true }),   // 30/12/2026 — les vraies sont jouées dans v2-accord-mesures
    ouvrirRythmeProfil: () => {}, ouvrirJoursProfil: () => {}, ouvrirMotDePasseProfil: () => {}, ouvrirExport: () => {}, ouvrirLeWidget: () => {}, ouvrirLImport: () => {},
    ouvrirPeseeProfil: () => {}, jourDuJour: () => '2026-10-14',   // 92 — la ligne « Poids » saisit
    demanderDeconnexion: () => {}, demanderSuppressionCompte: () => {},
    // 60-2a — « Ton but », « Ton temps » et « Terminer mon questionnaire » : ce que
    // l'écran ouvre, relevé (`ouverts`), et le questionnaire (`questionnairesOuverts`).
    ouvrirReponseProfil: (cle) => { ouverts.push(cle); },
    sousDeLaPriorite: () => null,
    ouvrirQuestionnaire: () => { questionnairesOuverts.push(true); },
    // 60-4 — le programme construit : « À ménager », « Exercices écartés », « Refaire mon programme ».
    ouvrirProgrammeProfil: (quoi) => { programmesOuverts.push(quoi); },
    // 108 — « Ma salle » (MOTEUR §10 bis) : la feuille qu'ouvre la ligne.
    cartesARetourner: () => null,   // la vraie est jouée dans v2-insolites-ecrans
    // 26/12/2026 — les pages « Mon coach » et « Mon programme » (`options.page`), et la feuille d'un réglage du coach (relevée dans `feuilles`).
    Retenu: { TITRE: 'Ce que le coach a retenu' }, pageDuProfil: () => opt.page || null, ouvrirPageDuProfil: (nom) => { pages.push(nom); }, ouvrirACompleter: () => {},
    feuilleProfil: null, ouvrirFeuilleProfil: () => { ctx.feuilleProfil({}); }, fermerVoile: () => {},
    ouvrirSalleProfil: () => { sallesOuvertes.push(true); },
    // 193-4 — « Semaine de mesure » : la ligne n'existe que s'il y a quelque chose à dire (aucune ici).
    ligneSemaineDeTest: () => null,
    // 16/11/2026 (§9.27 quater) — « Ce que le coach a retenu » : la ligne n'existe qu'avec une réponse (aucune ici).
    ligneRetenusDuCoach: () => [],
    ligneFormatDeSemaine: () => null,
    // 201 — « Les mots du coach » : la feuille qu'ouvre la ligne (lexique du moteur).
    Moteur, ouvrirMotsDuCoach: () => {},
    // 27/11/2026 (n° 59) — « Terminer mon questionnaire » ne s'affiche que s'il manque une réponse utile (`Questionnaire.questionnaireAAchever`).
    Questionnaire: require('../../v2/js/questionnaire.js'), aDesRoutinesConnu: () => (opt.aDesRoutines === undefined ? null : opt.aDesRoutines),
    // 29/11/2026 — « À propos de ton coach » : la ligne (la vraie, extraite) lit `faits.parisDuCoach` (`options.parisDuCoach`, absent : aucun pari).
    Bilan: require('../../v2/js/bilan.js'), parisDeConsigneConnus: () => [], ouvrirParisDuCoach: () => {}, ouvrirCommentDecide: () => {}, Decide: require('../../v2/js/comment-decide.js'),
    // 273 — « Jalons » et « Faits seulement » (le mode sobre de l'appareil : éteint ici).
    ouvrirJalons: () => {}, basculerModeSobre: () => {},
    // 26/11/2026 — « Garder l’écran allumé en séance » : la préférence de l’appareil (allumée ici) et sa bascule.
    lireSilhouette: () => 'homme', DESSINS_DU_CORPS: { homme: 'Homme', femme: 'Femme' }, ouvrirDessinDuCorps: () => {},
    lireEcranAllume: () => true, basculerEcranAllume: () => {},
    // 16/12/2026 — « Tester l’alerte de repos » : la phrase du dernier test (aucune ici) et son geste.
    resultatTestAlerte: null, testerLAlerte: () => {},
    // 212 — « À propos » : les trois pages de textes.
    Mentions: require('../../v2/js/mentions.js'), ouvrirMentions: () => {},
    // 18/12/2026 — « Écrire à l'équipe » : la ligne de la tête (bêta : `options.beta`) et sa feuille (relevée dans `retoursOuverts`).
    Retours: require('../../v2/js/retours.js'), ouvrirEcrireALEquipe: () => { retoursOuverts.push(true); },
    racine: { location: { pathname: '/profil' }, THConfig: { BETA_OUVERTE: !!opt.beta } },   // la vraie `ligneEcrireALEquipeEnTete` (extraite) lit l'interrupteur
    // 163 — « Ma salle » n'apparaît que si un exercice à l'élastique est dans une routine, l'historique ou la séance
    // en cours : `options.elastique` le dit (absent : aucun, la ligne n'est pas là).
    unExerciceALElastique: () => !!opt.elastique,
    // 60-3b — « pris entre-temps » : l'état retenu en local par compte (`pseudoPrisSignale`, app.js).
    pseudoPrisSignale: () => !!opt.pseudoPris,
    // 70 — la phrase en tête du Profil après un changement de mot de passe (aucune ici).
    noteProfil: null, seriesRevenues: false,   // 189 — la phrase de fin de « série de moins » (aucune ici)
    // 138 — iPhone, hors de l'app : la ligne « Installer sur l'écran d'accueil » (`options.iphone`), le bandeau du mot de passe.
    surIphone: () => !!opt.iphone, bandeauMotDePasse: false,
    Auth: { PHRASES_IPHONE: { ligne: 'Installer sur l’écran d’accueil', motDePasse: { quoi: 'q', sujet: 's' } } },
    ouvrirFeuilleInstaller: () => {},
    // 116 (03 #6) — une colonne refusée pour de bon : la phrase en tête du Profil.
    refusProfil: opt.refusProfil || null,
    // 213 — les groupes repliés : le groupe ouvert, les routines (pour le résumé de « Mon programme »).
    groupeProfilOuvert: null, routines: [], etatRoutines: { code: opt.etatRoutines || 'ok', message: '' }, Routines: { visibles: (l) => l },
    // 250 — « Lire mes notes » : absente tant que l'interrupteur est fermé.
    // 23/12/2026 — « Notifications » : le groupe absent (la clé publique vide) ; son contenu a ses tests (`v2-push`).
    groupeDesNotifications: () => null, chargerLesNotifications: () => {},
    sectionNotesIA: () => null,
    sectionParlerAuCoach: () => null,
    // 26/12/2026 — « Un autre sport à côté » a ses tests (`v2-autre-sport-ecran`).
    ligneDuSportAuProfil: () => null
  };
  vm.createContext(ctx);
  vm.runInContext(extraire('jeuAllume'), ctx);
  vm.runInContext(extraire('modeSobre'), ctx);
  vm.runInContext(extraire('jeuVisible'), ctx);
  vm.runInContext(extraire('facultative'), ctx);
  vm.runInContext(extraire('ligneParisDuCoach'), ctx);
  vm.runInContext(extraire('ligneDuReglage'), ctx);
  vm.runInContext(extraire('ligneEcrireALEquipeEnTete'), ctx);
  vm.runInContext(extraire('corpsDuProfil'), ctx);
  vm.runInContext(extraire('surLeProfil'), ctx);
  vm.runInContext(extraire('poserLesNotesDuProfil'), ctx);
  vm.runInContext(extraire('construireVueDuProfil'), ctx);
  vm.runInContext(extraire('rendreProfilEcran'), ctx);
  vm.runInContext('rendreProfilEcran()', ctx);
  vue = ctx.construireVueDuProfil();
  const section = (titre) => (vue.sections || []).filter((s) => s && s.titre === titre)[0] || null;
  // Un réglage du coach : sa ligne se touche, sa section entière est dans la feuille.
  const reglage = (libelle) => {
    const l = section('CE QUE FAIT LE COACH').lignes.filter((x) => x && x.libelle === libelle)[0];
    if (!l) return null;
    l.surChoix();
    return feuilles[feuilles.length - 1];
  };
  return { vue, partielle, pages, feuilles, reglage, bandeau, ecrits, enTete, ctx, ouverts, questionnairesOuverts, programmesOuverts, sallesOuvertes, retoursOuverts, section };
}

module.exports = { profilEcran, extraire };
