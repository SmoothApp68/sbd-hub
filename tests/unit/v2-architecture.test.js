/** @jest-environment node */
//
// LA GARDE D'ARCHITECTURE — « un seul coach, un seul câblage » (29/09/2026).
//
// C1 à C6 ont fait de `planDeSeance` le seul coach : la garde de C6 vérifie
// chaque plan (`verifierPlan`, I1 à I15), et le banc vérifie les invariants
// après chaque geste. Ils protègent le RÉSULTAT. Ce test protège le CÂBLAGE :
// un calcul du coach appelé directement depuis l'écran, en contournant le
// plan, ne se verrait dans les invariants que s'il produisait une
// contradiction visible. Ici, il se voit à la lecture du source.
//
// LA RÈGLE. Chaque fonction de calcul du coach (liste `GARDEES`) ne s'appelle
// que depuis le module qui la définit, `plan.js`, ou un fichier inscrit pour
// elle dans `AUTORISATIONS`, AVEC SA RAISON. Élargir la liste est un geste
// conscient, visible dans une PR — jamais un blocage : c'est ce qui laisse
// passer les chantiers suivants (programmes, poids du corps, chauffes…) sans
// laisser passer un second coach.
//
// LE PÉRIMÈTRE : ce que l'app sert — `v2/js/*.js` et `v2/index.html`. Les
// tests et les bancs sont hors du périmètre (ils appellent le moteur exprès).
//
// LA LECTURE : le source, commentaires et chaînes retirés. Un appel se
// reconnaît à l'accès par propriété (`Moteur.x`, `M.x`, `racine.THMoteur.x`,
// `Moteur().x` — l'alias ne compte pas), ou à l'accès entre crochets
// (`Moteur['x']`). Limite assumée : un alias de la FONCTION elle-même
// (`var f = …`) se voit à sa création, pas à ses appels.

const fs = require('fs');
const path = require('path');

const RACINE = path.join(__dirname, '../..');
const V2 = path.join(RACINE, 'v2');

// ── LES FONCTIONS DE CALCUL DU COACH ────────────────────────────────────────
//
// `module` : le fichier qui la définit et l'exporte (il a toujours le droit de
// l'appeler). `motif` : seulement quand le nom est AUSSI un champ ou un rappel
// ordinaire ailleurs — `fantome` est un champ des lignes du plan et un rappel
// de la vue (`vue.fantome(i, j)` dans `rendu.js`) : on ne garde que l'appel
// qualifié par le module.
const GARDEES = [
  // moteur.js — 194-1 (MOTEUR §9.31) : le bloc de mobilité (zones raides, minutes de la semaine, muscles de la séance) ; seul `planDeSeance` l'appelle
  { fn: 'blocDeMobilite', module: 'moteur.js' },
  // moteur.js — 236 (MOTEUR §9.39) : le coach en temps réel après un raté (la réaction sous la série, l'exercice, la forme du jour, « un cran dessous ») ; seul `planDeSeance` l'appelle
  { fn: 'reactionAuRate', module: 'moteur.js' },
  // moteur.js — 251 (MOTEUR §9.39) : la porte du cran (un cran de test se mérite dans la séance) ; une décision, seul `planDeSeance` l'appelle
  { fn: 'decisionDeLaPorte', module: 'moteur.js' },
  // moteur.js — « Capacité tenue » (20/11/2026, MOTEUR §9.26 delta, I252) : UN prédicat (reps saisies + réserve notée ≥ reps visées + visée affichée) qui retire la
  // garde « sans marge », la sortie 169 comptée et le cas M ; le moteur décide, le plan le relit dans `verifierCapacite`
  { fn: 'capaciteTenue', module: 'moteur.js' },
  // moteur.js — PR 4a (MOTEUR §9.26 bis) : la réserve visée AFFICHÉE (la table relevée au plancher de 2 pour la population protégée) ; seul `planDeSeance` l'appelle
  // `reserveAffichee` est AUSSI un champ du plan (`x.reserveAffichee`, que les écrans lisent) : seul l'appel qualifié par le module compte.
  { fn: 'reserveAffichee', module: 'moteur.js', motif: /(?:\bMoteur|\bMoteur\(\)|\bM|racine\.THMoteur)\s*\.\s*reserveAffichee\b/g },
  // moteur.js — PR 4b (R-A, MOTEUR §9.42 bis) : le plafond après un zéro rep (la descente D, la levée, la réaction en séance) ; seul `planDeSeance` lit la réaction
  { fn: 'descenteApresUnZero', module: 'moteur.js' },
  { fn: 'plafondActif', module: 'moteur.js' },
  { fn: 'plafonner', module: 'moteur.js' },
  { fn: 'boutonsDeLaTenue', module: 'moteur.js' },
  { fn: 'tenterApresUnZero', module: 'moteur.js' },
  { fn: 'reactionAuZero', module: 'moteur.js' },
  // moteur.js — « Les mots disent vrai » PR 2 (MOTEUR §9.44, I163) : « Cible faite » / « Pas encore » se décident par UN prédicat ; seul `verdictDuJour` (le moteur) l'appelle, le plan relit son jugement (`constat.cible`) par I163
  { fn: 'cibleFaite', module: 'moteur.js' },
  // moteur.js — « Les mots disent vrai » PR 4a (MOTEUR §9.47, I162) : le verbe de la consigne (monte_reps, garde_cible, garde_charge, recule…) se décide par UNE fonction sur la consigne FINALE ; le moteur la lit pour le gris et le Pourquoi, le plan la pose (`x.verbe`), les écrans lisent `x.verbe`
  { fn: 'verbeDeLaConsigne', module: 'moteur.js' },
  // moteur.js — « Les mots disent vrai » PR 5a (MOTEUR §9.48, I164) : UNE source pour toute annonce (la suite d'un exercice, les phrases de l'effort visé) ; le moteur la lit pour le constat et le gris, le plan pour `effortVise.phrase` ; aucun écran n'écrit d'annonce
  { fn: 'annonceDe', module: 'moteur.js' },
  // moteur.js — « Les mots disent vrai » PR 5b-1 (MOTEUR §9.50, I169) : le régime à venir (décharge planifiée, semaine de mesure, début de bloc) dans la fenêtre de la fois suivante se décide ICI ; le plan le pose (`suiteSousRegime`), I169 le relit depuis les entrées
  { fn: 'regimeAVenir', module: 'moteur.js' },
  // moteur.js — la consigne
  { fn: 'consignePour', module: 'moteur.js' },
  { fn: 'consigneDExercice', module: 'moteur.js' },
  { fn: 'contratDe', module: 'moteur.js' },
  { fn: 'sansPalierRetenues', module: 'moteur.js' },
  { fn: 'habitudeDe', module: 'moteur.js' },
  { fn: 'zoneRetenue', module: 'moteur.js' },
  { fn: 'zoneEnVigueur', module: 'moteur.js' },
  // moteur.js — le mode d'un exercice, la carte du lest (§9.17, 50-1)
  { fn: 'modeEnVigueur', module: 'moteur.js' },
  { fn: 'intentionDe', module: 'moteur.js' },
  { fn: 'carteLestTitre', module: 'moteur.js' },
  { fn: 'carteLestDetail', module: 'moteur.js' },
  { fn: 'niveauValide', module: 'moteur.js' },
  { fn: 'chargeVoisine', module: 'moteur.js' },
  { fn: 'pasDeSalle', module: 'moteur.js' },
  { fn: 'cranDeLExercice', module: 'moteur.js' },
  { fn: 'repriseDe', module: 'moteur.js' },
  { fn: 'ecartHabituel', module: 'moteur.js' },
  // moteur.js — la réaction, la seconde charge, la couverture, les paris
  { fn: 'reactionPour', module: 'moteur.js' },
  { fn: 'contexteReaction', module: 'moteur.js' },
  { fn: 'secondeCharge', module: 'moteur.js' },
  { fn: 'sautsDeMontee', module: 'moteur.js' },
  { fn: 'planDeCouverture', module: 'moteur.js' },
  { fn: 'lignesDePari', module: 'moteur.js' },
  { fn: 'revisionsDuPlan', module: 'moteur.js' },
  // B-B6 (181) : deux fonctions de même nom, deux modules — chacune a sa clé (`cle`) dans le relevé et dans
  // AUTORISATIONS ; sans cela la seconde écrasait la première et la raison de l'une se perdait.
  { fn: 'observationDe', module: 'moteur.js', cle: 'Moteur.observationDe',
    motif: /(?:\bMoteur|\bMoteur\(\)|racine\.THMoteur)\s*\.\s*observationDe\b/g },
  { fn: 'idDePrediction', module: 'moteur.js' },
  // moteur.js — ce que le coach dit (phrases, en-tête, pourquoi, constat)
  { fn: 'phraseReaction', module: 'moteur.js' },
  { fn: 'enteteDeDisposition', module: 'moteur.js' },
  { fn: 'libellesConsigne', module: 'moteur.js' },
  { fn: 'pourquoiConsigne', module: 'moteur.js' },
  { fn: 'etiquetteZone', module: 'moteur.js' },
  { fn: 'constatDe', module: 'moteur.js' },
  { fn: 'constatDuJour', module: 'moteur.js' },
  { fn: 'suiteDExercice', module: 'moteur.js' },
  { fn: 'lectureDuPourquoi', module: 'moteur.js' },
  // moteur.js — les chauffes et les dégressives (§9.15, 49-U10)
  { fn: 'situationChauffe', module: 'moteur.js' },
  { fn: 'chauffesDe', module: 'moteur.js' },
  { fn: 'propositionDeChauffes', module: 'moteur.js' },
  // 20/11/2026 (§9.15 delta, I244) — LA montée de chauffe : toutes les sources (routine, coach, proposition, demande, peu de temps) ; seul le moteur l'appelle.
  { fn: 'monteeDeChauffe', module: 'moteur.js' },
  // 20/11/2026 (MOTEUR §9.52, I256 à I266) — LE repos conseillé de base : la table, « près de l'échec », la semaine de test, le superset, le raccourci et les bornes ; seul `planDeSeance`
  // l'appelle, et `Routines.reposParDefaut` (les repos par défaut d'une routine créée ou générée : la même fonction, décision d'Aurélien — voir AUTORISATIONS).
  { fn: 'reposConseilleDeBase', module: 'moteur.js' },
  { fn: 'phraseDuReposConseille', module: 'moteur.js' },
  // 15/11/2026 (§9.41 bis, I184) — la référence des chauffes : la saisie d'abord, la consigne en repli ; seul `planDeSeance` l'appelle.
  { fn: 'referenceDesChauffes', module: 'moteur.js' },
  { fn: 'degressiveDe', module: 'moteur.js' },
  // moteur.js — les séries de recul (193-1, §9.28)
  { fn: 'reculDe', module: 'moteur.js' },
  { fn: 'ecartDeRecul', module: 'moteur.js' },
  { fn: 'phraseRecul', module: 'moteur.js' },
  { fn: 'pourquoiRecul', module: 'moteur.js' },
  { fn: 'phraseConstatReculs', module: 'moteur.js' },
  // moteur.js — la semaine de mesure (193-4, §9.32, I88 à I93)
  { fn: 'testMontee', module: 'moteur.js' },
  { fn: 'testEssai', module: 'moteur.js' },
  { fn: 'testSerieAuMax', module: 'moteur.js' },
  { fn: 'testMesure', module: 'moteur.js' },
  { fn: 'testBarreDuJour', module: 'moteur.js' },
  { fn: 'testBarresEnConflit', module: 'moteur.js' },
  { fn: 'testBarreTestable', module: 'moteur.js' },
  { fn: 'phraseSansEssai', module: 'moteur.js' },
  { fn: 'testProposable', module: 'moteur.js' },
  { fn: 'testModeParDefaut', module: 'moteur.js' },
  { fn: 'testModeValide', module: 'moteur.js' },
  { fn: 'testPhraseDuDefaut', module: 'moteur.js' },
  { fn: 'testPari', module: 'moteur.js' },
  { fn: 'testClasse', module: 'moteur.js' },
  { fn: 'testConsigneEssai', module: 'moteur.js' },
  { fn: 'testConsigneSerie', module: 'moteur.js' },
  { fn: 'pourquoiTest', module: 'moteur.js' },
  { fn: 'phraseProposeTest', module: 'moteur.js' },
  { fn: 'barresSansMonter', module: 'moteur.js' },
  { fn: 'phraseTestPropose', module: 'moteur.js' },
  { fn: 'phraseTestEnCours', module: 'moteur.js' },
  { fn: 'phraseDuRegime', module: 'moteur.js' },
  { fn: 'phraseBilanTest', module: 'moteur.js' },
  { fn: 'phraseObjectifTest', module: 'moteur.js' },
  // moteur.js — les reculs à plus de reps, calés sur le max du jour (193-5, §9.28, I82)
  { fn: 'reculSurLeMaxDuJour', module: 'moteur.js' },
  { fn: 'reculDePlusDeReps', module: 'moteur.js' },
  { fn: 'correctionDeRecul', module: 'moteur.js' },
  { fn: 'seanceAuxReps', module: 'moteur.js' },
  { fn: 'repereDeSerieLongue', module: 'moteur.js' },
  { fn: 'pctDuMaxEnSerieLongue', module: 'moteur.js' },
  { fn: 'phraseReculMaxDuJour', module: 'moteur.js' },
  { fn: 'pourquoiReculMaxDuJour', module: 'moteur.js' },
  // moteur.js — la chute de fin de séance (§9.2 bis, 49-U12)
  { fn: 'chuteDe', module: 'moteur.js' },
  // moteur.js — le compteur de stagnation (§12.9, 49-U13)
  { fn: 'compteurDe', module: 'moteur.js' },
  { fn: 'phraseCompteur', module: 'moteur.js' },
  // moteur.js — les frères (§13.6, 49-U20)
  { fn: 'frereQuiProgresse', module: 'moteur.js' },
  { fn: 'phraseFrere', module: 'moteur.js' },
  // moteur.js — l'escalier, la semaine allégée (§14.4, 49-U14)
  { fn: 'blocageGeneralise', module: 'moteur.js' },
  { fn: 'phraseCarte', module: 'moteur.js' },
  { fn: 'consigneAllegee', module: 'moteur.js' },
  { fn: 'phraseAllegee', module: 'moteur.js' },
  { fn: 'detailAllegee', module: 'moteur.js' },
  // « Les mots disent vrai » PR 3 (§9.45) — la décharge au palier : « les cibles diffèrent » et « une cible baisse », lus par le texte et par I165/I166
  { fn: 'ciblesDifferent', module: 'moteur.js' },
  { fn: 'cibleBaisse', module: 'moteur.js' },
  { fn: 'bandeauAllegee', module: 'moteur.js' },
  { fn: 'periodeAllegee', module: 'moteur.js' },
  { fn: 'carteAutorisee', module: 'moteur.js' },
  { fn: 'observationSemaineAllegee', module: 'moteur.js' },
  { fn: 'idDEscalier', module: 'moteur.js' },
  { fn: 'idDeRecul', module: 'moteur.js' },
  // 69 — l'identifiant d'une séance importée et de ses séries (ECRAN-PROFIL §2.4 quater)
  { fn: 'idDImport', module: 'moteur.js' },
  // moteur.js — l'escalier, le blocage isolé (§14.5, 49-U15)
  { fn: 'nIsole', module: 'moteur.js' },
  { fn: 'declenchementsRepondus', module: 'moteur.js' },
  { fn: 'marcheIsolee', module: 'moteur.js' },
  { fn: 'autresAvancent', module: 'moteur.js' },
  { fn: 'carteSchema', module: 'moteur.js' },
  { fn: 'phraseSeche', module: 'moteur.js' },
  { fn: 'repliEscalier', module: 'moteur.js' },
  // moteur.js — le report de charge au changement de zone (§9.10, 53-1)
  { fn: 'reportDeZone', module: 'moteur.js' },
  { fn: 'consigneRepli', module: 'moteur.js' },
  { fn: 'phraseRepli', module: 'moteur.js' },
  { fn: 'observationMarche', module: 'moteur.js' },
  // moteur.js — la règle de volume, la place pour une série de plus (§14.6, 49-U16)
  { fn: 'placeDeVolume', module: 'moteur.js' },
  { fn: 'placePourExercice', module: 'moteur.js' },
  // moteur.js — l'escalier, la série de plus (§14.7, 49-U17)
  { fn: 'marcheProposee', module: 'moteur.js' },
  { fn: 'serieDePlusProposee', module: 'moteur.js' },
  // 25/12/2026 (I281 réécrit, specs/deltas/2026-12-25-serie-qui-debloque.md) — les essais du coach : leur vie, ce que l'écran en dit, le repos d'abord
  { fn: 'vieDeLaMarche', module: 'moteur.js' },
  { fn: 'marchesVecues', module: 'moteur.js' },
  { fn: 'derniereMarcheVecue', module: 'moteur.js' },
  { fn: 'marcheEnVie', module: 'moteur.js' },
  { fn: 'arretDeLaMarche', module: 'moteur.js' },
  { fn: 'chargeAllegeeFaite', module: 'moteur.js' },
  { fn: 'repartDuPari', module: 'moteur.js' },
  { fn: 'phraseDeLEssai', module: 'moteur.js' },
  { fn: 'phraseDuRetrait', module: 'moteur.js' },
  { fn: 'reposAProposer', module: 'moteur.js' },
  { fn: 'carteDuRepos', module: 'moteur.js' },
  { fn: 'tempsDUneSerieDePlus', module: 'moteur.js' },
  { fn: 'periodesSerieDePlus', module: 'moteur.js' },
  { fn: 'carteSerieDePlus', module: 'moteur.js' },
  { fn: 'consigneSerieDePlus', module: 'moteur.js' },
  // moteur.js — l'escalier, la dégressive proposée (§14, 111)
  { fn: 'degressivePossible', module: 'moteur.js' },
  { fn: 'degressiveProposee', module: 'moteur.js' },
  { fn: 'carteDegressive', module: 'moteur.js' },
  // moteur.js — l'escalier au plafond de la salle (§10 bis, 113)
  { fn: 'auPlafondDeLaSalle', module: 'moteur.js' },
  { fn: 'plafondDeLaConsigne', module: 'moteur.js' },
  { fn: 'marcheAuPlafond', module: 'moteur.js' },
  { fn: 'plusChargeableALaSalle', module: 'moteur.js' },
  { fn: 'remplacantAuPlafond', module: 'moteur.js' },
  { fn: 'cartePlafond', module: 'moteur.js' },
  { fn: 'detailRemplacement', module: 'moteur.js' },
  { fn: 'observationPlafond', module: 'moteur.js' },
  // seance.js — le fantôme, la couverture, les lignes figées, les paris
  { fn: 'fantome', module: 'seance.js',
    motif: /(?:\bSeance|\bS|\bSeance\(\)|\bS\(\)|racine\.THSeance)\s*\.\s*fantome\b/g },
  { fn: 'planDe', module: 'seance.js' },
  { fn: 'couvertureSeance', module: 'seance.js' },
  { fn: 'figeesDe', module: 'seance.js' },
  { fn: 'observationTenue', module: 'seance.js' },
  { fn: 'peutObserver', module: 'seance.js' },
  { fn: 'parisAObserver', module: 'seance.js' },
  { fn: 'observationsARenvoyer', module: 'seance.js' },
  // generateur.js — le programme construit (QUESTIONNAIRE-COACH-V2 §5 bis, 60-4). `generer` et `pourquoi` sont des
  // noms courants : on ne garde que l'appel qualifié par le module.
  { fn: 'generer', module: 'generateur.js',
    motif: /(?:\bGenerateur|\bGenerateur\(\)|racine\.THGenerateur)\s*\.\s*generer\b/g },
  { fn: 'neVeuxPas', module: 'generateur.js' },
  { fn: 'remplacePar', module: 'generateur.js' },
  { fn: 'pourquoi', module: 'generateur.js',
    motif: /(?:\bGenerateur|\bGenerateur\(\)|racine\.THGenerateur)\s*\.\s*pourquoi\b/g },
  { fn: 'carteCycles', module: 'generateur.js' },
  // generateur.js — « Le coach relit ta semaine » (66A, QUESTIONNAIRE-COACH-V2 §5 ter) : l'écran (66B) lira la
  // relecture, il ne la refait pas ; ses invariants (R1-R4) se vérifient par le module.
  { fn: 'relireSemaine', module: 'generateur.js' },
  // `motif` : la garde de développement a sa méthode du même nom (`garde.verifierRelecture`, plan.js, 66B), qui lit
  // le générateur à l'appel ; seul l'appel qualifié par le module compte.
  { fn: 'verifierRelecture', module: 'generateur.js',
    motif: /(?:\bGenerateur|\bGenerateur\(\)|racine\.THGenerateur)\s*\.\s*verifierRelecture\b/g },
  // generateur.js — le programme déduit complété (66C, QUESTIONNAIRE-COACH-V2 §5 quater.3) : aucun appelant hors du
  // module avant « Construis-le-moi » (66D).
  { fn: 'completer', module: 'generateur.js' },
  { fn: 'verifierComplement', module: 'generateur.js' },
  // 266 (I148) — la variante à pause en Force : elle se vérifie, elle ne se décide qu'au générateur.
  { fn: 'verifierPauses', module: 'generateur.js' },
  // 266 (I145, I146) — un accessoire qui change au début d'un bloc : la décision (`variationsDuBloc`) et sa vérification.
  { fn: 'variationsDuBloc', module: 'generateur.js' },
  // 23/12/2026 (Q29) — les petits exercices à changer à la fin d'un bloc : la liste, le plafond et les mots.
  { fn: 'petitsExercicesAChanger', module: 'generateur.js' },
  { fn: 'verifierVariations', module: 'generateur.js' },
  // generateur.js — la fin (66D, QUESTIONNAIRE-COACH-V2 §5 quater.4-5) : l'ordre, les supersets, l'habillage d'une
  // ligne déduite et les lignes de « Ce que j'ai changé ». `motif` de `ranger` : `Sync.ranger` (sync.js) est une
  // autre fonction du même nom ; seul l'appel qualifié par le générateur compte.
  { fn: 'ranger', module: 'generateur.js',
    motif: /(?:\bGenerateur|\bGenerateur\(\)|racine\.THGenerateur)\s*\.\s*ranger\b/g },
  { fn: 'associer', module: 'generateur.js' },
  { fn: 'verifierAssociation', module: 'generateur.js' },
  { fn: 'habiller', module: 'generateur.js' },
  { fn: 'changementsDeLApercu', module: 'generateur.js' },
  // deraille.js — la semaine qui déraille (99, MOTEUR §9.24)
  { fn: 'semaineQuiDeraille', module: 'deraille.js' },
  // 266 (MOTEUR §9.24) — les choix de la semaine, lisibles et annulables sous la bande.
  { fn: 'choixDeLaSemaine', module: 'deraille.js' },
  // objectif.js — l'objectif posé par la personne, à l'essai (109, MOTEUR §9.25) : la date annoncée, ce que la page
  // montre, l'observation du pari ; et l'identifiant du pari (moteur.js).
  { fn: 'projection', module: 'objectif.js', motif: /(?:\bObjectif|racine\.THObjectif)\s*\.\s*projection\b/g },
  { fn: 'vue', module: 'objectif.js', motif: /(?:\bObjectif|racine\.THObjectif)\s*\.\s*vue\b/g },
  { fn: 'observationDe', module: 'objectif.js', cle: 'Objectif.observationDe', motif: /(?:\bObjectif|racine\.THObjectif)\s*\.\s*observationDe\b/g },
  { fn: 'idDObjectif', module: 'moteur.js' },
  // 124 (audit du 16/10/2026, 06 #5) — ce que le coach PROPOSE ou RÉDIGE hors de la séance : la carte de fin de bloc
  // (§9.22), les cibles et la carte de « J'ai peu de temps » (§9.18). Appelées par
  // l'écran, elles n'étaient inscrites nulle part : la garde ne les voyait pas. Le reste de ce que les écrans lisent du
  // moteur (faits, formats, lectures des lignes en base) est au registre des notions, bloc « 124 ».
  { fn: 'carteFinDeBloc', module: 'moteur.js' },
  { fn: 'ciblesDeTemps', module: 'moteur.js' },
  { fn: 'carteRaccourcir', module: 'moteur.js' },
  // 127 (MOTEUR §9.17 bis) — l'échelle des variantes : la carte « marche suivante » (le plan la décide et la rédige)
  // et la phrase de « la suivante » sur la page d'exercice (la condition de la carte, dite hors séance).
  // `motif` : `x.carteMarche` est aussi le champ du plan que l'écran lit ; seul l'appel qualifié par le moteur compte.
  { fn: 'carteMarche', module: 'moteur.js',
    motif: /(?:\bMoteur|\bMoteur\(\)|racine\.THMoteur)\s*\.\s*carteMarche\b/g },
  { fn: 'carteMarcheDecidee', module: 'moteur.js' },
  { fn: 'marcheFaiteIlYAPeu', module: 'moteur.js' },
  { fn: 'carteMarcheTitre', module: 'moteur.js' },
  { fn: 'carteMarcheDetail', module: 'moteur.js' },
  { fn: 'phraseDeLaSuivante', module: 'moteur.js' }
];

// ── LA LISTE D'AUTORISATIONS ────────────────────────────────────────────────
//
// `plan.js` : le coach. Il a le droit d'appeler toutes les fonctions gardées —
// c'est sa raison d'être (`planDeSeance`, MOTEUR §9.13 bis).
const LE_COACH = 'plan.js';
//
// Les AUTRES fichiers, fonction par fonction, chacun avec sa raison. Une
// entrée qui n'a plus d'appel fait échouer le test : la liste dit exactement
// ce qui est, jamais ce qui a été.
//
// ⚠️ Toutes les entrées ci-dessous existaient à la pose de la garde
// (29/09/2026) et sont RAPPORTÉES dans sa PR pour décision : elles ne sont pas
// forcées dans le plan par ce commit.
const AUTORISATIONS = {
  // 26/12/2026 (la planche) — « marche faite il y a peu » : le même silence que la carte, lu par la ligne « je te propose plus dur » (sinon elle promettrait une carte qui ne vient pas).
  marcheFaiteIlYAPeu: {
    'app.js': { ouvreEncorePlusDur: 'la ligne sous les reps ne promet « plus dur » que si la carte peut venir',
      lestReponseDeLExercice: 'un lest fait il y a peu vaut réponse : la carte du lest a le même délai que celle des reps',
      retourDeVersionDe: 'le retour : même délai pour la séance d\u2019avant et pour un « Juste aujourd\u2019hui »' },
    'tenues.js': { carteDecidee: 'la carte « plus dur » des tenues de force : le même délai que celle des reps' }
  },
  // 11/12/2026 (« Parler au coach », intention `pourquoi`) — « pourquoi 82,5 kg au squat ? » : le chat AFFICHE ce que la feuille « Pourquoi » dirait.
  pourquoiConsigne: {
    'app.js': {
      pourquoiHorsSeance: 'Parler au coach : le Pourquoi hors séance. Hors séance il n\u2019y a pas de plan (`planDuSlug` exige une séance) ; la carte du chat lit la ' +
        'MÊME consigne que la page d\u2019exercice (`consigneDeLExercice`) et la rédige par la MÊME fonction que le plan (`sansDonc`). Rien n\u2019est écrit.'
    }
  },
  // 19/12/2026 (audit des branchements, le cran d'une pile) — UNE lecture du cran : la scène d'une machine ne déduit plus son propre pas.
  cranDeLExercice: {
    'faits.js': '19/12/2026 : `salleDeLaScene` (la pile dessinée dans les bilans) lit le MÊME cran que le coach — le pas exact de la charge la plus lourde de chaque séance, ' +
      'sinon le repli du matériel — au lieu de son ancien `pasDeLaPile` (toutes les charges, chauffes comprises : un faux cran une fois sur quatre au banc). Rien n\u2019est écrit.'
  },
  // 20/11/2026 (MOTEUR §9.52, décision d'Aurélien, I262) — les repos par défaut d'une routine créée ou générée sont le repos conseillé de base : une fonction, deux lecteurs.
  reposConseilleDeBase: {
    'routines.js': '20/11/2026 (MOTEUR §9.52, I262) : `Routines.reposParDefaut` (lue par `routineDepuisSeance`, donc par « En faire une routine », le programme construit, ' +
      '« Dupliquer » et le social) donne à une routine CRÉÉE le repos conseillé de base — famille × reps visées + la garde Normal (2) — au lieu de la table 180 / 120 / 90 ; ' +
      'les routines existantes ne changent pas. Aucune table en double : le routage appelle la fonction du coach.',
    'construction-par-cibles.js': '11/12/2026 (PR 4d-2, création de programme) : le budget de temps d\u2019un programme construit estime la durée d\u2019une séance avec le repos CONSEILLÉ de base ' +
      '(la même source que les routines créées), jamais les 75 s par défaut ; un calcul du PROGRAMME, avant toute séance, donc sans plan.'
  },
  // 193-4 (MOTEUR §9.32) — la semaine de mesure : la décision par barre est au plan ; HORS séance (la carte de fin de phase, la feuille du
  // Profil, le bilan en tête de Saisie, les paris posés au lancement), l'app passe les faits à la règle et montre ce qu'elle rend.
  testProposable: {
    'app.js': 'MOTEUR §9.32 (193-4) : la proposition vit hors séance (carte de fin de phase, feuille « Semaine de mesure » du Profil) — donc sans ' +
      'plan ; l\u2019app passe les phases faites, la semaine allégée, les semaines d\u2019entraînement et la décharge à venir (app.js, ' +
      '`proposerSemaineDeTestDuProgramme`, `proposerSemaineDeTestHorsProgramme`).'
  },
  // 19/11/2026 (MOTEUR §9.32, « Pas d'essai sur un vieux max ») — la règle « testable ou non » est au moteur ; hors séance, l'app la passe aux mêmes faits que le plan.
  testBarreTestable: { 'app.js': 'MOTEUR §9.32 (19/11/2026) : la proposition de semaine (aucune barre testable → rien), les paris posés au lancement (aucun pour une barre sans essai), la feuille du Profil et le bilan lisent la MÊME règle que le plan (`barresTestablesLe` : `faits.maxEstimesAvantLeTest` + `faits.reprisesAvantLeTest`), hors séance.' },
  phraseSansEssai: { 'app.js': 'MOTEUR §9.32 (19/11/2026) : la feuille « Semaine de mesure » du Profil dit « Squat : pas d’essai cette semaine. … » par la phrase du moteur, comme le plan.' },
  repriseDe: { 'faits.js': 'MOTEUR §9.32 (19/11/2026) : `faits.reprisesAvantLeTest` donne le FAIT « reprise de la barre au premier jour de la semaine de mesure » par la notion existante (`Moteur.repriseDe`, aucune fenêtre de plus : 84 jours, ou, à 65 ans et plus connus, plus de 28 jours ET plus de 2 fois l\u2019écart habituel, I290 ; `plus65` GELÉ au début de la semaine de mesure, donné par l\u2019app) ; la décision (`testBarreTestable`) reste au moteur.' },
  barresSansMonter: { 'app.js': 'delta 2026-12-27 : les barres du bilan qui n’ont pas monté depuis deux phases, pour la carte de fin de phase (« En faire ma priorité », la phrase de la mesure).' },
  phraseProposeTest: { 'app.js': 'MOTEUR §9.32 (193-4) : la phrase de la carte de fin de phase, rendue par le moteur sur la proposition.' },
  phraseTestPropose: { 'app.js': 'MOTEUR §9.32 (193-4) : la phrase de la feuille « Semaine de mesure » du Profil (la proposition ou pourquoi pas).' },
  phraseTestEnCours: { 'app.js': 'MOTEUR §9.32 (193-4) : la phrase de la feuille « Semaine de mesure » du Profil quand la semaine est posée.' },
  phraseDuRegime: { 'app.js': 'MOTEUR §9.32 (23/12/2026) : la feuille « Semaine de mesure » du Profil, quand la semaine est prévue un lundi à venir, lit la phrase « Ta semaine de mesure commence le … » du moteur.' },
  phraseBilanTest: { 'app.js': 'MOTEUR §9.32 (193-4) : le bilan de fin de semaine en tête de Saisie, hors séance (« avant → mesuré »).' },
  phraseObjectifTest: { 'app.js': 'MOTEUR §9.32 (193-4) : la ligne de l\u2019objectif dans le bilan de fin de semaine (« Pas encore »), hors séance.' },
  testModeParDefaut: { 'app.js': 'MOTEUR §9.32 (193-4) : la feuille « Semaine de mesure » du Profil montre la façon par défaut de chaque barre (le débutant : la série au max).' },
  testPhraseDuDefaut: { 'app.js': 'MOTEUR §9.32 (202) : la feuille « Semaine de mesure » du Profil dit la raison du défaut prudent de chaque barre (débutant, 65 ans et plus, max tiré de plus de 5 reps), avec les mêmes faits que le plan.' },
  testModeValide: { 'app.js': 'MOTEUR §9.32 (193-4) : la feuille du Profil lit la façon choisie barre par barre, validée par la règle.' },
  testPari: { 'app.js': 'MOTEUR §9.32 (193-4) : les quatre paris « ton max tombera vers X kg » se posent au lancement de la semaine, AVANT toute série, hors séance.' },
  // 188-1 (MOTEUR §9.27) — la carte « Tes priorités, faites ou non » propose « Ajouter une série de … à ta routine ? » en
  // passant par la règle EXISTANTE de la série de plus d'un muscle prioritaire (§14.6) : la place sur chacun des muscles
  // primaires de l'exercice. `equilibres.js` la lit telle quelle, sans règle nouvelle.
  placePourExercice: {
    'equilibres.js': '188-1 (MOTEUR §9.27) : la carte des priorités ne propose une série de plus que s\u2019il y a de la place ' +
      'pour elle (§14.6), par la même fonction que le plan ; aucune règle nouvelle dans le moteur.'
  },
  phraseDeLaSuivante: {
    'app.js': 'ECRAN-SAISIE §7 quater.6 (127) : « Ton échelle » vit sur la page d’exercice, hors séance — donc sans plan ; ' +
      'l’app passe la fonction à `Modele.vueEchelle`, qui lui donne la marche suivante (`Modele.marcheSuivante`), le ' +
      'haut de la zone en vigueur et le meilleur déjà formaté ; la phrase redit la condition de la carte, sans rien ' +
      'décider (app.js, `vueEchelleDe`).'
  },
  projection: {
    'app.js': 'MOTEUR §9.25 (109) : l’objectif se pose sur la page d’exercice, hors séance — donc sans plan ; la date ' +
      'se projette UNE fois, à la pose (app.js, `poserObjectif`), et la ligne `objectifs` la garde figée — ou, pour un ' +
      'objectif posé en « Juste un carnet », UNE fois au retour en Progresser (app.js, `projeterObjectifsDuCarnet`, ' +
      'audit du 16/10/2026, 01 #11).'
  },
  vue: {
    'app.js': 'MOTEUR §9.25 (109) : la carte « Ton objectif » de la page d’exercice relit l’objectif posé (sa date ' +
      'figée) et les records de l’exercice — une lecture, hors séance (app.js, `carteObjectifDe`).'
  },
  'Objectif.observationDe': {
    'app.js': 'MOTEUR §9.25 (109) : l’observation d’un pari d’objectif (les jours réellement mis, la série qui ' +
      'l’atteint), au moment de l’écrire en base : de la persistance (app.js, `observerObjectifs`).'
  },
  idDObjectif: {
    'app.js': 'l’identifiant déterministe du pari d’un objectif au moment de l’écrire en base : de la persistance, ' +
      'la date vient de `THObjectif.projection` (app.js, `poserObjectif`, 109).'
  },
  semaineQuiDeraille: {
    'app.js': 'MOTEUR §9.24 (99) : la carte de la semaine qui déraille vit sur Saisie, AVANT toute séance — donc sans ' +
      'plan ; l’écran passe à la règle son entrée (le programme, les faits de `faits.semaineDuProgramme`, les décisions ' +
      'de la semaine) et lit la carte telle quelle (app.js, `rendreCarteSemaine`). Un exercice ajouté entre ensuite ' +
      'dans la séance et le plan le coache comme les autres.'
  },
  petitsExercicesAChanger: {
    'app.js': 'delta 2026-12-23-changer-des-petits-exercices : la vue du programme lit la liste (`petitsDuDossier`) ; la feuille n’en calcule rien.'
  },
  variationsDuBloc: {
    'app.js': '266 : la vue du programme lit les variations du bloc (`programmeDuDossierCalcule`) ; rien n’est calculé à l’écran.'
  },
  choixDeLaSemaine: {
    'app.js': '266 : la carte de la semaine lit les choix et leur annulation, rien n’est calculé à l’écran (app.js, `rendreCarteSemaine`).'
  },
  periodeAllegee: {
    'app.js': 'MOTEUR §9.18 (51-1 ter) : l’écran de la ROUTINE, avant toute séance — donc sans plan — ' +
      'dit si une semaine allégée est en cours, pour taire « J’ai peu de temps » et afficher la durée ' +
      'allégée ; la même lecture des cartes que `escalierDuPlan` (app.js, `semaineAllegeeEnCours`).'
  },
  // B-M2 (181) : l'autorisation est par (fichier, FONCTION APPELANTE). Un objet à la place de la raison nomme chaque
  // fonction de l'app qui a le droit d'appeler, avec sa raison ; un appel depuis une autre fonction échoue, une entrée
  // dont la fonction n'appelle plus échoue aussi. Les quatre sites réels de `consigneDExercice` (28/10/2026).
  consigneDExercice: {
    'app.js': {
      consigneDe: 'calcule les ENTRÉES du plan (`entrees.consignes`) : le plan n’a pas l’historique.',
      consigneDeLExercice: 'l’étiquette de zone et le menu des zones de la page d’exercice, hors séance, où il n’y a ' +
        'pas de plan (ECRAN-SAISIE) : la même consigne que celle du plan, sur le même historique.',
      lestDeDemo: 'la démonstration du lest (50-1) : trois séances fictives (7, 14, 21 jours) passées au moteur ' +
        'pour montrer ce que la consigne dirait ; rien n’en est écrit ni décidé pour une vraie séance.',
      deuxSeancesDeLExercice: '« Tes échelles cette semaine » de Saisie (145), hors séance donc sans plan : une consigne ' +
        '(option `echelle: true`) dont l’app lit `fondement.deuxSeances` pour les « deux ronds » de la marche suivante. ' +
        'Dette connue de l’audit du 28/10/2026 : le plan décide la même marche par `carteMarcheDecidee`.'
    },
    'comment-decide.js': {
      jouer: '« Comment ton coach décide » (23/12/2026) : des séances INVENTÉES passées au moteur puis au plan, pour montrer ses réponses réelles ; ' +
        'aucune vraie séance n’est lue, rien n’est écrit.'
    }
  },
  repartDuPari: {
    'app.js': 'prépare l’ENTRÉE `escalier.compteurs[].repart` du plan : ce que la consigne de chaque séance passée disait, relu sur son pari (app.js, `compteursDesParis`, 25/12/2026).'
  },
  arretDeLaMarche: {
    'app.js': 'calcule l’ENTRÉE `escalier.marches[].arret` du plan : les séances faites sans la série du coach, la routine qui a gagné une série — l’historique et les routines, ' +
      'que le plan n’a pas (app.js, `marcheAvecSonHistoire`, 25/12/2026).'
  },
  chargeAllegeeFaite: {
    'app.js': 'calcule l’ENTRÉE `escalier.marches[].faite` du plan : la charge allégée a-t-elle été faite depuis l’acceptation — l’historique, que le plan n’a pas ' +
      '(app.js, `marcheAvecSonHistoire`, 26/12/2026).'
  },
  periodesSerieDePlus: {
    'app.js': 'calcule l’ENTRÉE `periodesSerieDePlus` de `consigneDExercice` (les séances où une ' +
      'série de plus était active, dont le niveau se lit sur la routine) — préparer les entrées ' +
      'du plan (app.js, `periodesSerieDePlusDe`, 49-U17).'
  },
  placeDeVolume: {
    'app.js': 'calcule l’ENTRÉE `entrees.volume` du plan, une fois par séance, sur tout ' +
      'l’historique (le plan ne l’a pas) — préparer les entrées du plan (app.js, ' +
      '`volumeDeLaSeance`, 49-U16). 66B : une seule fonction, `volumeDuCoach(avant)`, appelée par ' +
      '`volumeDeLaSeance` (le début de la séance) et par l’entrée de « Le coach relit ta semaine » (maintenant, ' +
      'QUESTIONNAIRE §5 ter.4 bis) — le même fait, jamais recalculé autrement.'
  },
  suiteDExercice: {
    'app.js': 'calcule l’ENTRÉE `entrees.suites` du plan (la consigne de la prochaine séance, ' +
      'sur l’historique augmenté du jour) : le plan n’a pas l’historique (app.js, `suiteDe`).',
    'comment-decide.js': { jouer: 'la même ENTRÉE du plan, sur les séances inventées de « Comment ton coach décide » (23/12/2026) ; rien n’est écrit.' }
  },
  lectureDuPourquoi: {
    'app.js': { lectureDuPourquoi: 'la courbe et la suite de la feuille « Pourquoi ? », rejouées à son ouverture sur l’historique, que le plan n’a pas ; la consigne reste celle du plan (26/12/2026).' }
  },
  zoneEnVigueur: {
    'app.js': 'lit la zone CHOISIE dans les lignes `zones` (§9.1.1) pour la passer en ' +
      '`correction` au moteur : une entrée, pas une décision (app.js, `zoneDe`).'
  },
  modeEnVigueur: {
    'app.js': 'lit le mode CHOISI d’un exercice dans les lignes `modes` (§9.17) pour le passer ' +
      'au plan (`entrees.modes`) et à la consigne : une entrée, pas une décision (app.js, `modeDe`).'
  },
  intentionDe: {
    'app.js': 'compose l’intention d’UN exercice (celle du profil, puis son mode, §9.17) pour la ' +
      'passer à `consigneDExercice` : une entrée, pas une décision (app.js, `intentionDeLExercice`).'
  },
  idDePrediction: {
    'app.js': 'l’identifiant déterministe d’un pari au moment de l’écrire en base : de la ' +
      'persistance, le pari lui-même vient du plan (app.js, `finirPari`).'
  },
  observationSemaineAllegee: {
    'app.js': 'l’observation SANS SÉRIE du pari de la semaine allégée, au moment de l’écrire ' +
      'en base : de la persistance (app.js, `observerEscalier`) ; la règle vit dans le moteur.'
  },
  idDImport: {
    'app.js': 'l’identifiant déterministe d’une séance importée de Hevy (et de ses séries) au moment ' +
      'de la poser dans la file : de la persistance — un import rejoué écrit la même ligne (69, ' +
      '`importerHevy`).'
  },
  idDEscalier: {
    'app.js': 'l’identifiant déterministe du pari de l’escalier au moment de l’écrire en base : ' +
      'de la persistance, la carte (ou la marche isolée, 49-U15) vient du plan (app.js, ' +
      '`repondreCarte`, `repondreSchema`, `ecrireReplis`).'
  },
  idDeRecul: {
    'app.js': 'l’identifiant déterministe du pari d’une série de recul au moment de l’écrire en base : de la ' +
      'persistance, le pari vient du plan (193-1, app.js, `finirPari`).'
  },
  observationMarche: {
    'app.js': 'l’observation SANS SÉRIE du pari d’une marche isolée (schéma accepté, repli), au ' +
      'moment de l’écrire en base : de la persistance (app.js, `observerEscalier`) ; la règle ' +
      'vit dans le moteur (49-U15).'
  },
  observationPlafond: {
    'app.js': 'l’observation SANS SÉRIE du pari au plafond de la salle (série de plus, dégressive : « tu tiens le ' +
      'plafond »), au moment de l’écrire en base : de la persistance (app.js, `observerEscalier`) ; la règle vit dans ' +
      'le moteur (113, MOTEUR §10 bis), sur les faits (`faits.seancesDeLExercice`).'
  },
  'Moteur.observationDe': {
    'app.js': 'l’observation d’un pari par sa série, au moment de l’écrire en base : de la ' +
      'persistance d’une ligne du plan (app.js, `observerPari`).'
  },
  peutObserver: {
    'app.js': 'la garde d’écriture d’une observation (une ligne observée par une AUTRE série ' +
      'n’est jamais réécrite) : de la persistance (app.js, `observerPari`).'
  },
  parisAObserver: {
    'app.js': 'les paris de la séance à observer, pour la file d’écriture : de la persistance ' +
      '(app.js).'
  },
  observationsARenvoyer: {
    'app.js': 'les observations à renvoyer à la reprise d’une séance : de la persistance (app.js).'
  },
  // ── 60-4 — LE PROGRAMME CONSTRUIT (QUESTIONNAIRE-COACH-V2 §5 bis) ─────────
  generer: {
    'construction.js': 'QUESTIONNAIRE-COACH-V2 §5 bis (60-4) : le générateur est un calcul du PROGRAMME, avant toute séance — ' +
      'donc sans plan. `construireLeProgramme` (PR 1 « création de programme », la chaîne unique extraite d’app.js) l’appelle ' +
      'une fois ; l’app compose (`entreeDuProgramme` lit le profil et les faits) et ne décide ni un exercice, ni une série, ni des reps.'
  },
  neVeuxPas: {
    'app.js': 'ECRAN-SAISIE §7 quindecies.9 (60-4) : « Je n’en veux pas » dans l’aperçu change SEULE la place touchée, ' +
      'par la règle du générateur (`ecarterDansLeProgramme`) ; l’écran n’invente pas le remplaçant.'
  },
  remplacePar: {
    'app.js': 'QUESTIONNAIRE-COACH-V2 §5 bis (60-4) : « Remplacer » dans l’aperçu — l’exercice choisi prend la place ' +
      '(`poserDansLeProgramme`) avec les séries de la place et les reps que la règle du générateur donne à CET exercice.'
  },
  pourquoi: {
    'app.js': 'QUESTIONNAIRE-COACH-V2 §5 bis (60-4) : la ligne « pourquoi » d’une carte de l’aperçu est un fait du ' +
      'générateur, recalculé après chaque changement (`lectureDuProgramme`) ; l’écran n’additionne aucune série.'
  },
  relireSemaine: {
    'app.js': 'QUESTIONNAIRE-COACH-V2 §5 ter.4 bis (66B) : l’écran « Le coach relit ta semaine » assemble l’entrée à ' +
      'partir des faits existants (`entreeDeRelecture`), appelle la relecture une fois par ouverture et après chaque ' +
      '« oui » (`relire`), et dessine sa sortie — il ne calcule aucun verdict lui-même.'
  },
  // 66D — l'aperçu de Construis-le-moi assemble le programme (§5 quater.5) : une raison, cinq fonctions.
  completer: {
    'app.js': 'QUESTIONNAIRE-COACH-V2 §5 quater.5 (66D) : l’aperçu de Construis-le-moi assemble le programme ' +
      '(`assemblerLeProgramme`, la seule fonction qui le calcule) ; l’écran ne décide rien lui-même.'
  },
  ranger: {
    'app.js': 'QUESTIONNAIRE-COACH-V2 §5 quater.5 (66D) : l’aperçu de Construis-le-moi assemble le programme ' +
      '(`assemblerLeProgramme`, la seule fonction qui le calcule) ; l’écran ne décide rien lui-même.'
  },
  associer: {
    'construction.js': 'Delta du 25/12/2026 — enchaîner deux exercices : `enchainerPuisRaccourcir`, la seule chaîne des paires et de la coupe, pour un programme neuf ' +
      'comme pour celui d’un historique ; l’écran ne l’appelle plus lui-même.'
  },
  habiller: {
    'app.js': 'QUESTIONNAIRE-COACH-V2 §5 quater.5 (66D) : l’aperçu de Construis-le-moi assemble le programme ' +
      '(`assemblerLeProgramme`, la seule fonction qui le calcule) ; l’écran ne décide rien lui-même.'
  },
  changementsDeLApercu: {
    'app.js': 'QUESTIONNAIRE-COACH-V2 §5 quater.5 (66D) : l’aperçu de Construis-le-moi assemble le programme ' +
      '(`assemblerLeProgramme`, la seule fonction qui le calcule) ; l’écran ne décide rien lui-même.'
  },
  carteCycles: {
    'app.js': 'MOTEUR §9.22 (60-4) : la carte « Passer en cycles » de Saisie lit la règle du générateur ' +
      '(`carteCyclesDuProfil`) : l’objectif, les jours depuis la création, les séances du dossier, un dossier déjà ' +
      'programme, « Juste un carnet », « Pas maintenant » — l’écran ne compte et ne compare rien lui-même.'
  },
  // ── 124 (audit du 16/10/2026, 06 #5) — les décisions du coach hors séance, enfin inscrites ──
  carteFinDeBloc: {
    'app.js': 'MOTEUR §9.22 (53-2) : la carte de fin de bloc vit dans la bibliothèque, HORS séance — donc sans plan ; ' +
      'l’écran lui passe le bloc, son bilan (`Moteur.bilanDuBloc`) et le pari de programme, et la montre telle quelle ' +
      '(app.js, `programmeDuDossierCalcule`) ; « Juste un carnet » la tait avant (`coachSeTait`, I13).'
  },
  ciblesDeTemps: {
    'app.js': 'MOTEUR §9.18 (60-1) : « J’ai peu de temps » vit sur l’écran de la ROUTINE, avant toute séance — donc sans ' +
      'plan ; l’écran passe l’estimation et la durée déclarée, la règle rend les cibles (app.js, `ciblesPlusCourtes`).'
  },
  carteRaccourcir: {
    'app.js': 'MOTEUR §9.18 (51-1) : la carte de « J’ai peu de temps », sur l’écran de la routine, avant toute séance — ' +
      'donc sans plan ; elle met en mots le résultat de `raccourcirRoutine` (app.js, `montrerCarteRaccourci`).'
  }
};

// ── LE REGISTRE DES NOTIONS (relevé du 01/10/2026, « un seul coach, un seul câblage ») ──
//
// La garde ci-dessus dit QUI APPELLE une fonction ; le registre dit, NOTION
// PAR NOTION, sa source unique et qui la lit. Une notion du registre :
//   · `module`, `fonction` : sa source — la seule fonction qui la décide ;
//   · `lecteurs` : les fichiers autres que son module qui peuvent l'appeler ;
//   · `par` (facultatif) : les fonctions de son module qui DOIVENT passer par
//     elle (sinon elles la redécident à la main) ;
//   · `parAilleurs` (facultatif) : `{ fichier: [fonctions] }`, les fonctions
//     d'AUTRES fichiers qui doivent passer par elle ;
//   · `interdit` (facultatif) : un littéral qui ne doit plus exister dans son
//     module — la trace d'une décision écrite d'office.
// Chaque PR de la consolidation y a ajouté ses notions ; la PR 7, la
// dernière, le rend complet (les sept PR y figurent, un test le vérifie) et
// bloquant (chaque test ci-dessous exige zéro faute).
const NOTIONS = [
  { notion: 'la feuille « Pourquoi » (ses paragraphes)', pr: 'PR 1',
    module: 'moteur.js', fonction: 'pourquoiConsigne', lecteurs: ['plan.js', 'app.js'],
    raison: 'le plan la rédige sur la consigne qu’il applique (figée, allégée, repli, série de ' +
      'plus) et la pose dans `x.pourquoi` ; l’app la lisait sur une autre, et plantait.' },
  { notion: 'le mot d’ordre de la série restée (« première », « dernière »)', pr: 'PR 1',
    module: 'moteur.js', fonction: 'rangDuReste', lecteurs: [],
    par: ['phraseGrise', 'etatBrutDuPourquoi'],
    interdit: { motif: /(['"])[Tt]a (?:dernière|première) série\1/,
                raison: 'le mot d’ordre écrit d’office (« ta dernière série », le 01/10)' },
    raison: 'l’en-tête et la feuille le lisent sur le rang, par la même fonction : ils ' +
      'disaient « première » et « dernière » pour la même série.' },
  { notion: 'une série longue (au-delà de la table des reps)', pr: 'correctif 24/12/2026',
    module: 'moteur.js', fonction: 'estSerieLongue', lecteurs: ['plan.js', 'app.js'],
    raison: 'le plan choisit le repère à la place de la correction, l’app lui passe les séances qui en portent une : la même borne, celle de la table.' },
  { notion: 'l’exercice fini (toutes ses séries de travail en base)', pr: 'PR 2',
    module: 'seance.js', fonction: 'exerciceFini', lecteurs: ['app.js', 'plan.js'],
    parAilleurs: { 'app.js': ['exerciceFini'], 'plan.js': ['planDeSeance'] },
    raison: 'le plan ouvrait le constat sur ses lignes couvertes, l’app calculait la suite ' +
      'sur toutes les séries de travail : deux définitions, d’accord par accident.' },
  { notion: 'le bloc fini (un superset attend sa fin)', pr: 'PR 2',
    module: 'seance.js', fonction: 'blocFini', lecteurs: ['app.js'],
    parAilleurs: { 'app.js': ['blocFini'] },
    raison: 'le constat d’un superset attend la fin du bloc ; le bloc se lit sur la même ' +
      'définition de l’exercice fini.' },
  { notion: 'la suite du constat (la consigne de la prochaine séance)', pr: 'PR 2',
    module: 'moteur.js', fonction: 'suiteDExercice', lecteurs: ['app.js', 'comment-decide.js'],
    parAilleurs: { 'app.js': ['suiteDe'], 'comment-decide.js': ['jouer'] },
    raison: 'une ENTRÉE du plan, calculée avec les options de la consigne ; son cache porte ' +
      'ces options (une zone choisie la recalcule).' },
  { notion: 'le nom d’un réglage du coach (« Normal », « Me ménager », « Me pousser »)', pr: 'correctif 26/12/2026',
    module: 'moteur.js', fonction: 'libelleRythme', lecteurs: ['pourquoi.js'],
    raison: 'lu dans la table du Profil ; la feuille « Pourquoi ? » nomme le réglage qu’elle explique.' },
  { notion: 'ce qui vient si les reps du jour sont faites (« j’essaie 62,5 kg la prochaine fois »)', pr: 'correctif 26/12/2026',
    module: 'moteur.js', fonction: 'annonceSiTesRepsSontFaites', lecteurs: ['pourquoi.js'],
    raison: 'une annonce s’écrit dans la région « L’ANNONCE » du moteur ; la feuille « Pourquoi ? » la pose après « Si tu fais tes reps ».' },
  { notion: 'plus d’une rep gagnée d’un coup, et l’effort noté qui l’explique', pr: 'correctif 31/12/2026',
    module: 'moteur.js', fonction: 'repsFaciles', lecteurs: ['pourquoi.js'],
    raison: 'la feuille « Pourquoi ? » dit le fait à la suite de sa raison courte ; la même lecture que le paragraphe du calcul.' },
  { notion: 'le pré-remplissage d’une ligne (ce qui s’écrit en base à la validation d’un champ vide)', pr: 'PR 3',
    module: 'seance.js', fonction: 'fantome', lecteurs: ['plan.js'],
    motif: /(?:\bSeance|\bS|\bSeance\(\)|\bS\(\)|racine\.THSeance)\s*\.\s*fantome\b/g,
    parAilleurs: { 'plan.js': ['preremplir'] },
    raison: 'le plan pose `l.prerempli` sur TOUTES les lignes ; l’app fusionnait la cascade ' +
      'd’avant le plan et le fantôme du plan dans `fantomeDe`.' },
  { notion: 'la grille de la réaction (la ligne proposée, sa fourchette)', pr: 'PR 3',
    module: 'seance.js', fonction: 'planDe', lecteurs: ['plan.js'],
    parAilleurs: { 'plan.js': ['preremplir'] },
    raison: 'l’app refaisait la couverture pour savoir quelle ligne est proposée : le plan ' +
      'le dit (`l.proposee`).' },
  { notion: 'les reps de la dégressive (le milieu de « Vise… »)', pr: 'PR 3',
    module: 'plan.js', fonction: 'repsDeLaDegressive', lecteurs: [],
    par: ['preremplir'],
    raison: 'MOTEUR §9.15.3 (delta 49-38) : la phrase « Vise 6 à 8 » et la ligne disent le ' +
      'même chiffre ; la routine et la fois d’avant ne décident plus des reps de la dégressive.' },
  { notion: 'la place d’une série ajoutée (avant la dégressive qui attend)', pr: 'PR 4',
    module: 'seance.js', fonction: 'placeDeLaSerie', lecteurs: [],
    par: ['ajouterSerie'],
    raison: '« + Série » après une dégressive posait une série de travail DERRIÈRE elle ; la ' +
      'ligne de la série de plus passe par le même geste.' },
  { notion: 'les lignes allégées d’une séance (la semaine allégée appliquée)', pr: 'PR 4',
    module: 'plan.js', fonction: 'lignesARetirer', lecteurs: ['app.js'],
    parAilleurs: { 'app.js': ['appliquerAllegee', 'allegeePourAjout'] },
    raison: 'à l’ouverture, à l’acceptation ET à l’ajout d’un exercice, la même règle : un ' +
      'exercice ajouté en pleine semaine allégée gardait toutes ses lignes de départ.' },
  { notion: 'l’exercice qu’on vient d’ajouter (absent avant, rien de fait)', pr: 'PR 4',
    module: 'app.js', fonction: 'exerciceAjoute', lecteurs: [],
    par: ['ligneDePlusPourAjout', 'allegeePourAjout'],
    raison: 'la ligne de plus et la semaine allégée s’appliquent au seul exercice ajouté : ' +
      'une définition, sinon l’une toucherait un exercice que l’autre épargne.' },
  { notion: 'la routine figée avec la consigne (héritée d’un remplacement en semaine allégée)', pr: 'PR 4',
    module: 'app.js', fonction: 'routineAFiger', lecteurs: [],
    par: ['consigneDe'],
    raison: 'décision du 02/10/2026 : l’allègement s’applique une fois, sur la routine de ' +
      'l’exercice remplacé ; figer la routine aux lignes déjà allégées allégeait deux fois.' },
  { notion: 'la charge d’un exercice aux haltères (la paire, les deux ensemble)', pr: 'correctif 05/11/2026',
    module: 'modele.js', fonction: 'chargeEstLaPaire', lecteurs: ['plan.js', 'profil.js', 'importhevy.js'],
    par: ['avecAideDeLUnite'], parAilleurs: { 'plan.js': ['calageDuPlan'], 'profil.js': ['chargesDHalteres'], 'importhevy.js': ['constatDesHalteres'] },   // 26/12/2026 : l’import demande combien la personne tenait dans chaque main   // 23/12/2026 : la liste des haltères de la salle   // 256 : la question du calage dit « les deux haltères »
    raison: 'décision d’Aurélien du 05/11/2026 : la charge notée est le total des deux haltères (l’import demande ce que portait l’autre appli, 26/12/2026) ; bilans et image de l’année ' +
      'écrivent la charge notée (« 40 kg », 06/11/2026, plus de « 2 × moitié »), aide sous le champ de charge et questions de vraisemblance lisent la même unité, jamais « par haltère ».' },
  { notion: 'un côté après l’autre : la charge notée compte-t-elle les deux côtés ?', pr: 'correctif 30/12/2026',
    module: 'modele.js', fonction: 'coteDouble', lecteurs: ['moteur.js', 'app.js'],
    par: [], parAilleurs: { 'moteur.js': ['equipementEffectif'], 'app.js': ['noteUnCote', 'contexteDeVraisemblance', 'entreesDuPlan', 'libellesDe'] },
    raison: 'décision d’Aurélien du 30/12/2026 : 32 kg sur la pile, 11 reps de chaque côté, se note 64 × 11. L’état (double, seul, inconnu) se lit ici, jamais sur le nom ni sur `unilateral`.' },
  { notion: 'ce qu’on met d’un seul côté (la seule division par deux de la charge notée)', pr: 'correctif 30/12/2026',
    module: 'modele.js', fonction: 'chargeDUnCote', lecteurs: ['moteur.js', 'plan.js'],
    par: ['soitParCote', 'notesSoitParCote'], parAilleurs: { 'moteur.js': ['propositionDeChauffes'] },
    raison: 'elle ne sert qu’à l’écran : le moteur, les records et le volume lisent la charge notée.' },
  { notion: 'une phrase courte qui ne fait que redire le titre (« Tu restes à 34 kg × 12. »)', pr: 'correctif 31/12/2026',
    module: 'moteur.js', fonction: 'sansRedite', lecteurs: ['app.js'], parAilleurs: { 'app.js': ['libellesDe'] },
    raison: 'la phrase et le titre viennent du moteur ; l’écran ne les reconnaît pas par une copie du texte.' },
  { notion: 'le verdict de fin qui ne dit rien de plus que la ligne de la fois d’avant', pr: 'correctif 31/12/2026',
    module: 'moteur.js', fonction: 'verdictDejaDit', lecteurs: ['app.js'], parAilleurs: { 'app.js': ['constatPour'] },
    raison: 'le moteur a écrit la phrase : lui seul sait la reconstruire pour la comparer.' },
  { notion: 'au poids du corps et en décharge, la phrase que l’étiquette remplace', pr: 'correctif 31/12/2026',
    module: 'moteur.js', fonction: 'sousLEtiquette', lecteurs: ['app.js'], parAilleurs: { 'app.js': ['rendreSeance'] },
    raison: 'la réserve et la phrase viennent de la consigne, jamais d’une copie du texte.' },
  { notion: 'le plus grand pas du matériel', pr: 'correctif 30/12/2026',
    module: 'moteur.js', fonction: 'pasMaxDuMateriel', lecteurs: ['faits.js'], parAilleurs: { 'faits.js': ['vraisemblanceDeLaSerie'] },
    raison: 'la question « c’est pour un seul bras ? » accepte la moitié de la charge demandée, à un cran près : le cran du moteur, jamais une copie.' },
  { notion: 'la dernière séance d’un exercice (la meilleure série du jour)', pr: 'PR 5',
    module: 'modele.js', fonction: 'meilleureSerieDe', lecteurs: ['app.js'],
    parAilleurs: { 'app.js': ['derniereSeanceDe'] },
    raison: 'décision du 02/10/2026 : la page d’exercice affichait le palier, Progression la ' +
      'meilleure série — deux nombres pour le même exercice et la même date, à un tap.' },
  { notion: 'le record de charge (la ligne la plus lourde de la table)', pr: 'PR 5',
    module: 'modele.js', fonction: 'recordDeLaTable', lecteurs: ['app.js'],
    parAilleurs: { 'app.js': ['recordDeLaPage'] },
    raison: 'décision du 02/10/2026 : un record est un fait, exploration comprise ; la fiche ' +
      'l’écartait et pouvait s’afficher sous la ligne « 1 rep » de la table.' },
  { notion: 'la consigne d’un exercice hors de l’en-tête (étiquette, zone déduite, cible)', pr: 'PR 5',
    module: 'app.js', fonction: 'consigneDeLExercice', lecteurs: [],
    par: ['rendreExercice', 'deduiteDe'],
    raison: 'la page d’exercice recalculait sa consigne avec cinq options de moins ; le menu ' +
      'des zones n’avait pas de zone déduite sans séance.' },
  { notion: 'le palier brut d’une séance (l’analyse du moteur de palier)', pr: 'PR 5',
    module: 'palier.js', fonction: 'analyser', lecteurs: ['modele.js', 'moteur.js'],
    motif: /(?:\bPalier|\bpalier|THPalier)\s*(?:\(\))?\s*\.\s*analyser\b/g,
    raison: 'aucun écran ne lit le palier brut : les faits passent par `Modele`, les mots du ' +
      'coach par la consigne. La page et Progression l’appelaient chacune à part.' },
  { notion: 'la série de travail (le type, `travail` quand il manque)', pr: 'PR 6',
    module: 'modele.js', fonction: 'estTravail', lecteurs: ['un-cote.js', 'autre-machine.js', 'tenues.js', 'figure.js', 'journal-seances.js', 'seance.js', 'semaine.js', 'plan.js', 'app.js', 'bilan.js', 'faits.js', 'routines.js', 'jeu.js', 'generateur.js', 'reserve.js', 'bilans.js', 'deraille.js', 'objectif.js', 'moteur.js', 'equilibres.js', 'tours.js', 'partage-image.js', 'priorite.js'],
    motif: /\.\s*estTravail\s*\(/g,
    par: ['exercicesFaits', 'tableParReps', 'construireBlocs'],
    interditAilleurs: { motif: /type_serie\s*[!=]==?\s*(['"])travail\1|typeDe\([^()]*\)\s*[!=]==?\s*(['"])travail\2|\|\|\s*(['"])travail\3\s*\)\s*[!=]==?/,
      raison: 'une comparaison à « travail » écrite en dur : passer par `Modele.estTravail` (ou `typeDe`)' },
    raison: 'cinq définitions : une série sans type était du travail pour le moteur et le plan, ' +
      'pas pour les écrans ; la base dit `travail` par défaut. 78 : la question de réserve lit l’effort de la ' +
      'dernière série de TRAVAIL de chaque séance passée (`reserve.js`, `passeDeReserve`). 99 : la semaine qui déraille ' +
      'compte les séries de travail que prévoit une routine (`deraille.js`). 113 : le pari au plafond de la salle s’observe ' +
      'sur les séries de travail des séances de l’exercice (`moteur.js`, `observationPlafond`). 109 : l’objectif ne lit que des séries de ' +
      'travail (ses records, la série qui l’atteint, `objectif.js`).' },
  { notion: 'la série « Non, ne compte pas » (la marque hors_calcul)', pr: 'correctif 05/11/2026',
    module: 'modele.js', fonction: 'estHorsCalcul', lecteurs: ['faits.js', 'seance.js', 'app.js', 'plan.js'],
    motif: /Modele\s*\.\s*estHorsCalcul\s*\(/g,
    interditAilleurs: { motif: /(?:\(|&&|\|\||!)\s*[\w.]+\.hors_calcul\s*===\s*true/,
      sauf: { 'palier.js': 'module feuille chargé avant le modèle : `roleDuTag` lit la marque directement pour qu\'elle prime sur tout type (185), sans dépendre de `THModele`' },
      raison: 'une lecture directe de `hors_calcul === true` : passer par `Modele.estHorsCalcul` (D-S1, 245)' },
    raison: '185 : une série marquée « Non, ne compte pas » reste en base mais sort de tout calcul ; 245 (D-S1) : quatre lectures directes ' +
      'dans `faits.js` (bilans de reps, cardio) recopiaient la définition — une seule lecture, ici.' },
  { notion: 'la série PRÉVUE à l’échec (ses reps sont vides, elle n’est pas validée)', pr: 'correctif 24/12/2026',
    module: 'modele.js', fonction: 'estEchecPrevu', lecteurs: ['semaine.js', 'rendu.js'],
    par: ['estTravailPrevu', 'estTravailPrevuAvecReculs'],
    parAilleurs: { 'semaine.js': ['estSerieDeMusculationPrevue'] },
    raison: '24/12/2026 : une routine de deux séries de travail et une à l’échec disait 2 sur sa carte, 3 sur sa fiche, et « 1 au lieu de 3 » le jour d’une reprise pour ' +
      'une séance de 2. « Combien sont prévues ? » passe par ici, « combien sont faites ? » par `estTravail`. ' +
      '30/12/2026 : la ligne de la séance la lit aussi, pour ne pas dire « manquée » avant que la série soit faite.' },
  { notion: 'le compte des séries de travail PRÉVUES (une routine, une séance en cours)', pr: 'correctif 24/12/2026',
    module: 'semaine.js', fonction: 'compteSeriesPrevues', lecteurs: ['routines.js', 'seance.js', 'app.js'],
    parAilleurs: { 'routines.js': ['apercu'], 'seance.js': ['compter'], 'app.js': ['rendreCarteSemaine'] },
    raison: '24/12/2026 : la même règle que `compteSeriesTravail`, une ligne « à l’échec » pas encore faite comprise.' },
  { notion: 'le compte des séries de travail (la règle du volume)', pr: 'PR 6',
    module: 'semaine.js', fonction: 'compteSeriesTravail', lecteurs: ['modele.js', 'seance.js', 'profil.js', 'app.js', 'faits.js', 'bilans.js'],
    parAilleurs: { 'modele.js': ['resumerSeance', 'construireBlocs'], 'seance.js': ['compter'],
                   'profil.js': ['statsDe'], 'app.js': ['rendreExercice'] },
    raison: 'décision du 02/10/2026 : la carte, la barre, la page, le détail (« de travail »), le ' +
      'bandeau, la feuille de fin et le profil disent le même nombre ; le tapis n’y entre pas. 71 : le récap compte ' +
      'les exercices faits (au moins une série de travail) par la même règle — 119 : par `exercicesDeMusculation`, ' +
      'qui la lit (`estSerieDeMusculation`).' },
  // 119 (audit du 16/10/2026, F9) — « exercice fait » : UNE définition PAR USAGE, chacune ici. Le journal (ci-dessous,
  // cardio compris) ; le récap (`exercicesDeMusculation`, au moins une série de musculation) ; le classement d'un
  // bilan (`seMesureEnReps`, un exercice mesuré en reps).
  { notion: 'l’exercice fait du récap de fin de séance (au moins une série de musculation ; le cardio se dit à part)', pr: '119-U1',
    module: 'semaine.js', fonction: 'exercicesDeMusculation', lecteurs: ['faits.js'],
    parAilleurs: { 'faits.js': ['recapDeLaSeance'] },
    raison: 'audit du 16/10/2026 (F9) : le récap excluait le tapis par un filtre écrit à la main, à côté de ' +
      '`exercicesFaits` qui le compte ; deux définitions sans nom. ECRAN §7 septies.4 bis le dit désormais.' },
  { notion: 'l’exercice classé par un bilan (l’exercice du mois, de la saison, de l’année : mesuré en reps)', pr: '119-U1',
    module: 'modele.js', fonction: 'seMesureEnReps', lecteurs: ['bilans.js', 'faits.js'],
    // 12/12/2026 — Winter Arc : le contrat ne nomme qu'un exercice mesuré en reps (`winterArcPossible`, la même définition, jamais copiée).
    parAilleurs: { 'bilans.js': ['bilanDeLaPeriode'], 'faits.js': ['winterArcPossible'] },
    raison: 'audit du 16/10/2026 (F1, F9) : le tapis gagnait l’exercice du mois (« 0 reps ») ; seuls `charge_reps` ' +
      'et `reps` se classent, par le chiffre affiché (BILANS-V1, 16/10).' },
  { notion: 'l’exercice fait (au moins une série de travail, cardio compris)', pr: 'PR 6',
    module: 'modele.js', fonction: 'exercicesFaits', lecteurs: ['app.js', 'faits.js'],
    // 64A : l'APPEL, pas le champ — `entree.exercicesFaits` (JEU-V1 §8) est un nombre que le jeu lit, pas un
    // second calcul (même forme que `estTravail`).
    motif: /\.\s*exercicesFaits\s*\(/g,
    par: ['resumerSeance'],
    parAilleurs: { 'faits.js': ['datesDesExercices', 'exercicesFaitsParSeance'] },
    raison: 'décision du 02/10/2026 : Progression, le profil et la carte comptaient les exercices ' +
      'de trois façons (une ligne de chauffe suffisait au profil). 126 : la recherche d’exercice compte les séances ' +
      'où chaque exercice est fait par la même définition, séance par séance (`exercicesFaitsParSeance`).' },
  { notion: 'les séries hors chauffe (« monte en charge », §5.1) — PAS la série de travail', pr: 'PR 7',
    module: 'palier.js', fonction: 'seriesHorsChauffe', lecteurs: [],
    par: ['etatsExercices'],
    raison: 'le travail, les dégressives et les échecs : le compte du Python qui a produit le §5.1. ' +
      'Une autre notion que `estTravail` ; elle portait un nom (`trav`) qui la faisait passer pour elle.' },
  { notion: 'le formateur des nombres et des dates (un seul)', pr: 'PR 7',
    module: 'modele.js', fonction: 'nombreSigne', lecteurs: ['rendu.js', 'app.js', 'profil.js', 'questionnaire.js', 'bilan.js', 'poids.js'],
    motif: /\.\s*nombreSigne\s*\(/g,
    interditAilleurs: {
      // 124 (audit du 16/10/2026, 06 #15) — et les jours comme les mois : une liste de jours (« lundi », « mardi » ;
      // « dimanche », « lundi » ; « Lun », « Mar » ; « L », « M », « M ») ou leur alternative dans un motif.
      motif: /\.replace\(\s*(['"])\.\1\s*,\s*(['"]),\2\s*\)|toLocale(?:Date|Time)?String\s*\(|\\u2212|(['"])janv\.?\3|(['"])janvier\4|['"][Ll]undi['"]\s*,\s*['"][Mm]ardi['"]|['"][Dd]imanche['"]\s*,\s*['"][Ll]undi['"]|['"]Lun\.?['"]\s*,\s*['"]Mar\.?['"]|['"]L['"]\s*,\s*['"]M['"]\s*,\s*['"]M['"]|[Ll]undi\|[Mm]ardi/,
      raison: 'une virgule décimale, une date `toLocale…`, un signe moins, une liste de mois ou de jours écrits hors du ' +
        'formateur (`modele.js`)' },
    raison: '`rendu.nombreFr`, `MOIS`, `mmss`, `dateCourte`, `nombreGroupe`, `poids.arrondi`, les mois du ' +
      'calendrier et l’horodatage du rejeu en étaient des copies, chacune avec sa règle.' },
  { notion: 'l’arrondi (symétrique) des nombres affichés', pr: 'PR 7',
    module: 'modele.js', fonction: 'arrondi', lecteurs: ['poids.js', 'generateur.js', 'corps.js', 'faits.js'],
    motif: /\.\s*arrondi\s*\(/g,
    par: ['nombreTexte'],
    raison: 'le formateur arrondissait −11,5 vers −11 et +11,5 vers +12 ; le poids, symétriquement. Un seul arrondi. ' +
      '66A : la jauge d’une barre de la relecture (§5 ter.3) est cet arrondi, à 2 décimales. ' +
      '17/12/2026 : `faits.corpsDeLAnnee` arrondit la moyenne d’un mois de poids et un écart de mesure au dixième.' },
  // « UN SEUL FORMATEUR » (MOTEUR §9.51 quater, 15/11/2026, I201) — un nombre, un volume, un jour, une durée s'écrivent par UNE fonction.
  { notion: 'une charge, un poids, un écart en kilos : « 127,25 kg » (la virgule, au plus 2 décimales, l’espace insécable, le vrai signe moins)', pr: 'correctif 15/11/2026',
    module: 'modele.js', fonction: 'kgTexte', lecteurs: ['un-cote.js', 'annee.js', 'annee-film.js', 'app.js', 'bilan-charge.js', 'faits.js', 'importhevy.js', 'parler.js', 'partage-image.js', 'plan.js', 'poids.js', 'priorite.js', 'profil.js', 'questionnaire.js', 'rendu.js'],
    motif: /\.\s*kgTexte\s*\(/g,
    par: ['chargeTexte', 'chargeDuJournal', 'chargeDeLaMedaille', 'libelleDeForce', 'kg'],
    interditAilleurs: {
      // Un suffixe « kg » écrit à la main sur un nombre (espace ordinaire, insécable en dur, `INSECABLE + 'kg'`) et l'arrondi natif au dixième.
      motif: /(['"`])(?:[  ]|\\u00a0|\\u202f)kg\b|(?:NBSP|INSECABLE)\s*\+\s*(['"`])kg\2|Math\.round\([^()]*\*\s*10\)\s*\/\s*10\b/,
      sauf: {
        'plan.js': 'les messages d’INVARIANT de `verifierPlan` (« une ligne à 12,5 kg au-dessus du palier ») : une erreur de développement, jamais lue par la personne',
        'moteur.js': 'ARRONDIS DE CALCUL (`auDixieme` : le pas d’une série d’approche ; `arrondiMin` : les minutes d’un plan ; la valeur d’un record)',
        'faits.js': 'ARRONDI DE CALCUL : la valeur d’un record au dixième (`Math.round(u.valeur * 10) / 10`) est écrite dans le journal, pas affichée',
        'importhevy.js': 'ARRONDI DE CALCUL : `dixieme` arrondit ce que le fichier de Hevy dit, avant qu’il ne devienne une série ; ce n’est pas un affichage',
        'seance.js': 'ARRONDI DE CALCUL : la borne d’une colonne de pente (`borneDeColonne`) lit la saisie, elle n’affiche rien',
        'video.js': 'ARRONDI DE CALCUL : les bornes de l’extrait d’une vidéo, en SECONDES, au pas du curseur (`borner`) ; aucun kilo'
      },
      raison: 'un suffixe « kg » écrit à la main (ou un `Math.round(x * 10) / 10` d’affichage) hors du formateur : `Modele.kgTexte` (I201, §9.51 quater)' },
    raison: 'MOTEUR §9.51 quater (I197) : six helpers `kg()` écrivaient une charge à 0, 1 ou 2 décimales, avec l’espace sécable ou insécable (127,25 kg : « 127,25 » au journal, ' +
      '« 127,3 » dans la story et l’image de partage). Un formateur ; les arrondis de CALCUL ne sont pas touchés.' },
  { notion: 'un volume soulevé en tonnes : « 12,3 t » (toujours au dixième, les milliers séparés)', pr: 'correctif 15/11/2026',
    module: 'modele.js', fonction: 'tonnesTexte', lecteurs: ['annee.js', 'annee-film.js', 'app.js', 'bilan.js', 'bilans.js', 'faits.js', 'profil.js', 'rendu.js'],
    interditAilleurs: { motif: /(['"`])(?:[  ]|\\u00a0)t\1|\btonnesDuRecap\b/,
      raison: 'une unité « t » écrite à la main : les tonnes passent par `Modele.tonnesTexte` (I198)' },
    raison: 'MOTEUR §9.51 quater (I198, F-01) : trois formateurs de tonnes (`rendu.tonnes` : « 12 t » ; `Bilan.tonnesDuRecap` : « 12,3 t » ; `annee.tonnes` : « 123 t ») ' +
      'et deux règles d’arrondi : le bloc du mois de Progression et sa story disaient deux chiffres pour le même mois.' },
  { notion: 'un jour : « 1er nov. », « 2 nov. », avec ou sans année, nom du jour, mois long (« 1er » seulement le premier du mois)', pr: 'correctif 15/11/2026',
    module: 'modele.js', fonction: 'jourDit', lecteurs: ['autre-machine.js', 'annee.js', 'annee-film.js', 'equilibres.js', 'faits.js', 'importhevy.js', 'objectif.js', 'partage-image.js', 'profil.js', 'rendu.js', 'pourquoi.js'],
    par: ['jourMois', 'jourCourt', 'jourNomme', 'plageDeSeance', 'quandTexte', 'jourEtMois', 'dateDeLaMedaille', 'dateCourte'],
    interditAilleurs: {
      // Le quantième d'un jour collé à un mois (`getDate() + ' '`), le « 1er » écrit à la main, un mois indexé pour écrire une date.
      motif: /\bget(?:UTC)?Date\(\)\s*\+\s*(?:['"`]|INSECABLE|NBSP)|(['"`])1er\1|MOIS_(?:COURTS|LONGS)\s*\[/,
      sauf: {
        'annee.js': 'un NOM DE MOIS seul (« septembre », la plage « juin → août »), jamais un jour',
        'app.js': 'un NOM DE MOIS seul : le titre « Progression de septembre », le libellé d’un mois de la comparaison',
        'bilans.js': 'un NOM DE MOIS seul : « août » et « juillet » de la comparaison du bilan',
        'courbe.js': 'un NOM DE MOIS abrégé seul sur l’axe de la courbe (« sept. »), jamais un jour',
        'importhevy.js': 'la plage « Du 19 au 25 septembre » écrit le mois UNE fois pour deux jours : les quantièmes passent par `Modele.quantieme`, le mois est lu ici',
        'objectif.js': 'un NOM DE MOIS seul : « fin février » (le pari d’un objectif), jamais un jour'
      },
      raison: 'un jour écrit à la main (`getDate() + \' \'`, « 1er » en dur, un mois indexé pour une date) : `Modele.jourDit` (I199, §9.51 quater)' },
    raison: 'MOTEUR §9.51 quater (I199, F-05) : « 1er » n’était géré que par 3 formateurs de date sur 10 : le 1er novembre se disait « 1er nov. » à la médaille, « 1 nov. » dans ' +
      'une phrase du coach, « 01 nov. 2026 » sur la fiche. Un formateur de jour ; chaque formateur de date garde son contexte (« le 13 sept. », « du 12 avr. au 11 oct. »).' },
  { notion: 'une durée : « 45 s », « 12 min 30 », « 1 h 05 », « 6 h » (en secondes ou en minutes), et l’heure du jour « 9 h 05 »', pr: 'correctif 15/11/2026',
    module: 'modele.js', fonction: 'formatDuree', lecteurs: ['app.js', 'partage-image.js', 'rendu.js', 'traces.js', 'point.js'],
    par: ['dureeEnMinutes', 'secondes'],
    interditAilleurs: { motif: /(['"`]) h \1/,
      raison: 'une durée ou une heure écrite à la main (`h + \' h \' + minutes`) : `Modele.formatDuree`, `dureeEnMinutes` ou `heureDite` (I200)' },
    raison: 'MOTEUR §9.51 quater (I200, F-10) : sept formateurs de durée (`dureeDite`, `texteTemps`, `dureeLongue`, des branches « sous l’heure » recopiées) disaient « 6 h 00 » ici, « 6 h » là. ' +
      'Un formateur ; le chronomètre (`mmss`) reste l’horloge d’un repos.' },
  { notion: 'un pourcentage : « 71 % » (l’espace insécable avant le signe)', pr: 'correctif 15/11/2026',
    module: 'modele.js', fonction: 'pourcentTexte', lecteurs: ['annee.js', 'objectif.js', 'rendu.js'],
    interditAilleurs: {
      motif: /(['"`])(?:[  ]|\\u00a0)%|(?:NBSP|INSECABLE)\s*\+\s*(['"`])%\2/,
      sauf: {
        'plan.js': 'les messages d’INVARIANT de `verifierPlan` : une erreur de développement, jamais lue par la personne',
        'moteur.js': 'les PHRASES DU COACH écrivent « 33 % » avec l’espace ordinaire, et les fixtures du simulateur (`cas-49u17`, `cas-49u14`) avec elles : à unifier avec les fixtures, décision d’Aurélien (dette notée au §9.51 quater.7)'
      },
      raison: 'un « % » écrit à la main : `Modele.pourcentTexte` (§9.51 quater)' },
    raison: 'MOTEUR §9.51 quater : un pourcentage s’écrit avec l’espace insécable avant le signe ; un formateur, hors les phrases du coach (dette).' },
  // Après la consolidation, les notions d'un chantier portent son geste.
  { notion: 'la lecture d’un nombre tapé (l’inverse du formateur, tous les signes moins)', pr: 'correctif 03/10/2026',
    module: 'modele.js', fonction: 'lireNombre', lecteurs: ['faits.js', 'seance.js', 'routines.js', 'app.js', 'importhevy.js', 'objectif.js', 'parler.js', 'rendu.js', 'corps.js'],
    motif: /\.\s*lireNombre\s*\(/g,
    parAilleurs: { 'seance.js': ['nombreOuNul'], 'routines.js': ['decimalOuNul'] },
    interditAilleurs: { motif: /\.replace\(\s*(['"]),\1\s*,\s*(['"])\.\2\s*\)/,
                        raison: 'une virgule décimale relue hors de `lireNombre` : une seconde lecture des nombres' },
    raison: 'le champ réaffiche une assistance avec le vrai signe moins (U+2212) que la copie de ' +
      '`seance.js` ne relisait pas : retoucher les reps d’une série à « −25 » effaçait sa charge. ' +
      '69 : les nombres que Hevy écrit (« 31,5 kg », « 1.17 » km) se lisent ici aussi (`importhevy.js`). 109 : la ' +
      'charge et les reps d’un objectif tapées dans sa feuille (`objectif.js`, `lireSaisie`). 131 : la borne d’un champ ' +
      'de série (`rendu.js`, `champSerie` : au-delà de 400 km, le chiffre n’entre pas).' },
  { notion: 'les frères d’un exercice (même `mouvement` au catalogue, MOTEUR §13.6)', pr: '49-U20',
    module: 'modele.js', fonction: 'freresDe', lecteurs: ['ou-ca-lache.js', 'app.js', 'seance.js', 'faits.js', 'generateur.js', 'parcours.js', 'deraille.js', 'routines.js', 'equilibres.js', 'construction.js', 'construction-par-cibles.js', 'priorite.js'],
    parAilleurs: { 'app.js': ['freresPourLeMoteur'],
                   'faits.js': ['barresDuBilan'], 'generateur.js': ['familleDeBarre'], 'parcours.js': ['parcours'] },
    interditAilleurs: { motif: /\.\s*mouvement\b|\[\s*(['"`])mouvement\1\s*\]/,
                        raison: '`mouvement` lu ailleurs que dans `freresDe` : une seconde définition des frères' },
    raison: 'les frères sont les exercices de même `mouvement` — pas de même `famille`, plus large ; ' +
      'une seule lecture de la colonne, sinon deux écrans auraient deux listes de frères. 66A : les variantes à la ' +
      'barre du bilan (QUESTIONNAIRE §5 ter.2) sont ses frères à la barre — `faits.js` (le fait) et `generateur.js` ' +
      '(la relecture : le lourd en premier, la poussée, le squat à déplacer) les lisent ici, sans relire `mouvement`. ' +
      '75 : le relais d’un exercice moins pratiqué (« Ton parcours », ECRAN-SAISIE §7 bis.14 ter) est un frère ou ' +
      'un exercice de la même famille (`parcours.js`). 126 : « Les mêmes muscles » de « Remplacer » (ECRAN-SAISIE ' +
      '§7 quindecies.11) sont d’un AUTRE mouvement — `routines.js` retire les frères, sans relire `mouvement`.' },
  // 30/12/2026 (delta 2026-12-30-mon-exercice) — ce que « Remplacer » lit : les frères, ou, pour un exercice ajouté par la personne, son voisin et les frères du voisin.
  { notion: 'les remplaçants directs d’un exercice (« Remplacer »), exercice ajouté compris', pr: 'correctif 30/12/2026',
    module: 'modele.js', fonction: 'freresPourRemplacer', lecteurs: ['app.js', 'seance.js'],
    parAilleurs: { 'app.js': ['faitsDesFreres'], 'seance.js': ['freresProposes'] },
    raison: 'un exercice ajouté n’a pas de `mouvement` : il n’est le frère de personne et aucune charge ne passe par lui (`freresDe`, le moteur) ; ' +
      'pour le remplacer, on montre celui du catalogue qui lui ressemble (`ressemble_a`) et ses frères.' },
  // 67B — les libellés des équipements : une table, à côté de la liste du profil.
  { notion: 'le libellé d’un équipement (« Machine », « Haltère »… ; ECRAN-SAISIE §7 quindecies.10)', pr: '67-U2',
    module: 'profil.js', fonction: 'libelleEquipement', lecteurs: ['app.js', 'routines.js'],
    raisonsDesLecteurs: { 'routines.js': '30/12/2026 : « Peut-être » (`peutEtre`) cherche les mots tapés dans le matériel aussi (« machine ischios »), avec les mots que l’écran montre' },
    parAilleurs: { 'app.js': ['descriptionExo'] },
    interditAilleurs: { motif: /['"`]Sans matériel['"`]/,
                        raison: 'un libellé d’équipement écrit ailleurs que dans `LIBELLES_EQUIPEMENT` : une seconde table' },
    raison: 'ES §7 quindecies.10 (67B) : le filtre « matériel » du catalogue et la sous-ligne de chaque résultat lisent la ' +
      'MÊME table, à côté de `EQUIPEMENTS` ; une valeur inconnue se rend telle quelle.' },
  // 67A — la famille : une colonne, une lecture, un seul usage (la feuille « Remplacer »).
  { notion: 'la même famille d’un exercice (même `schema_mouvement` au catalogue, MOTEUR §13.6 bis)', pr: '67-U1',
    module: 'modele.js', fonction: 'cousinsDe', lecteurs: ['app.js', 'parcours.js', 'generateur.js', 'ou-ca-lache.js'],
    parAilleurs: { 'app.js': ['cousinsDe'], 'ou-ca-lache.js': ['duMemeGeste'], 'parcours.js': ['parcours'], 'generateur.js': ['remplacantDUnAccessoire', 'verifierVariations'] },
    // 75 — un second lecteur, avec sa raison (décidé le 11/10/2026).
    raisonsDesLecteurs: { 'parcours.js': 'le relais d’un exercice moins pratiqué (75)',
      'generateur.js': '266 (décision d’Aurélien du 07/11/2026) : la variante d’un accessoire en début de bloc est un frère d’un autre matériel, sinon un cousin',
      'ou-ca-lache.js': '« Où ça lâche ? » (26/12/2026) : l’exercice qui laisse sa place à une variante d’une barre est du même geste qu’elle ; jamais une charge' },
    interditAilleurs: { motif: /\.\s*schema_mouvement\b|\[\s*(['"`])schema_mouvement\1\s*\]/,
                        raison: '`schema_mouvement` lu ailleurs que dans `cousinsDe` : une famille hors de « Remplacer »' },
    raison: 'MOTEUR §13.6 bis (67A) : la famille ne sert QU’À la feuille « Remplacer », sous les frères ; aucun calcul ' +
      '(variantes à la barre, barre lourde, supersets, frère qui progresse) ne la lit — ils lisent `freresDe`. ' +
      '75 : et au relais d’un exercice moins pratiqué de « Ton parcours » (`parcours.js`), qui dit ce qui a pris sa ' +
      'place — jamais une charge, jamais une consigne.' },
  { notion: 'la version lestée d’un exercice libre (`parent` au catalogue, MOTEUR §9.17)', pr: '50-U1',
    module: 'modele.js', fonction: 'lesteDe', lecteurs: ['app.js'],
    parAilleurs: { 'app.js': ['optionsDeConsigne', 'entreesDuPlan'] },
    interditAilleurs: { motif: /\.\s*parent\b|\[\s*(['"`])parent\1\s*\]/,
                        raison: '`parent` lu ailleurs que dans `lesteDe` et `baseDeVariante` : une seconde définition du lesté' },
    raison: '« J’ai du lest » met la version lestée à la place de l’exercice libre : la carte ne ' +
      'promet que ce que le catalogue sait livrer, et une seule lecture de la colonne le dit.' },
  { notion: 'l’exercice dont un autre est la variante (`parent` au catalogue, hors lest)', pr: 'correctif 26/12/2026',
    module: 'modele.js', fonction: 'baseDeVariante', lecteurs: ['importhevy.js'],
    parAilleurs: { 'importhevy.js': ['constatDesHalteres'] },
    raison: 'à l’import, une variante qui vaut près du double de sa base était déjà notée en paire : elle n’est pas doublée d’office. ' +
      'Un ordre de grandeur, jamais une charge ni une consigne.' },
  { notion: 'le matériel effectif d’un exercice (une charge ajoutée est du lest, cran 2,5 kg)', pr: '50-U1',
    module: 'moteur.js', fonction: 'equipementEffectif', lecteurs: ['app.js'],
    parAilleurs: { 'app.js': ['optionsDeConsigne', 'entreesDuPlan'] },
    raison: 'le catalogue dit `equipement` ; la consigne, les chauffes et la dégressive lisent le ' +
      'MATÉRIEL EFFECTIF : sans lui, le lesté prenait le cran de la salle ou celui d’une barre.' },
  { notion: 'l’aide (tapée en positif, rangée en négatif)', pr: '50-U1',
    module: 'modele.js', fonction: 'rangerAide', lecteurs: ['rendu.js', 'app.js'],
    parAilleurs: { 'app.js': ['validerSerie'] },
    interditAilleurs: { motif: /-\s*Math\.abs\s*\(/,
                        raison: 'un signe d’aide posé à la main hors de `rangerAide` : une seconde règle du signe' },
    raison: 'MOTEUR §9.17 : le signe d’une aide se pose à UN endroit — la saisie et le pré-remplissage ' +
      'que la validation écrit. Une aide qui entre en positif se lit comme une charge.' },
  { notion: 'le frère qui progresse pendant le blocage (MOTEUR §13.6)', pr: '49-U20',
    module: 'moteur.js', fonction: 'frereQuiProgresse', lecteurs: [],
    par: ['frereDuBlocage'],
    raison: 'la règle (un progrès après le dernier progrès de l’exercice bloqué, un meilleur en hausse, ' +
      'la même zone pour la flèche) se décide une fois ; le plan ne lit que son résultat, figé avec la consigne.' },
  { notion: 'la durée estimée d’une routine (MOTEUR §9.18)', pr: '51-U1',
    // generateur.js (66D) : `associer` estime chaque séance par la même fonction — le superset tant qu'elle
    // dépasse la cible (QUESTIONNAIRE-COACH-V2 §5 quater.4 bis).
    module: 'moteur.js', fonction: 'dureeEstimee', lecteurs: ['app.js', 'generateur.js', 'deraille.js', 'equilibres.js', 'construction.js', 'construction-par-cibles.js'],
    par: ['raccourcirRoutine'],
    parAilleurs: { 'app.js': ['tempsDeLaRoutine'], 'generateur.js': ['associer'], 'equilibres.js': ['dureeDeLAjout'] },
    raison: 'une seule fonction pour la durée affichée sur la routine, la durée allégée et la carte ; ' +
      'ses constantes sont des valeurs par défaut, définies une fois (`DUREE_PAR_DEFAUT`). 99 : la semaine qui déraille ' +
      'n’ajoute un exercice à une séance que dans la durée visée, par cette même estimation (`deraille.js`). 165 : la carte ' +
      'd’équilibre choisit la routine la plus courte et dit « +N min » par cette même estimation (`equilibres.js`, `dureeDeLAjout`).' },
  { notion: 'le raccourci d’une routine (« J’ai peu de temps », MOTEUR §9.18)', pr: '51-U1',
    module: 'moteur.js', fonction: 'raccourcirRoutine', lecteurs: ['app.js', 'construction.js'],
    parAilleurs: { 'app.js': ['montrerCarteRaccourci'], 'construction.js': ['raccourcirLeProgramme'] },
    raison: 'le coach coupe les dernières séries, pas les muscles : la carte et la séance raccourcie ' +
      'lisent le même résultat, jamais une seconde règle à l’écran.' },
  { notion: 'la dernière séance d’un exercice, sur sa page et sous un frère de « Machine prise »', pr: '51-U2',
    module: 'app.js', fonction: 'derniereSeanceDe', lecteurs: [],
    par: ['rendreExercice', 'faitsDesFreres'],
    raison: 'MOTEUR §9.19 : le fait sous un frère est « Dernière séance » de sa page d’exercice, par la ' +
      'même fonction — un second calcul dirait un autre chiffre que la page, à un tap.' },
  { notion: '« Plus tard » de « Machine prise » (le bloc passe après le suivant, MOTEUR §9.19)', pr: '51-U2',
    module: 'seance.js', fonction: 'plusTard', lecteurs: ['app.js'],
    parAilleurs: { 'app.js': ['vueMachinePrise'] },
    raison: 'où va le bloc, et quand « Plus tard » est absent (dernier bloc, exercice commencé), se ' +
      'décide une fois ; l’écran déplace par `reordonnerBlocs`, sans toucher à la consigne.' },
  { notion: 'les frères proposés par « Machine prise » (et leur ordre, MOTEUR §9.19)', pr: '51-U2',
    module: 'seance.js', fonction: 'freresProposes', lecteurs: ['app.js'],
    parAilleurs: { 'app.js': ['freresDe'] },
    raison: 'les frères pas encore dans la séance d’abord, l’historique le plus récent, puis par nom ; ' +
      'un frère déjà présent à la fin — une règle, que la feuille affiche sans la refaire. 60-4 : UNE liste pour ' +
      '« Machine prise », « Remplacer » (l’éditeur et l’aperçu du programme) et « Je n’en veux pas » (`freresDe`).' },
  { notion: 'la séance neutre (§7.6), déduite ou DÉCLARÉE par la marque « douleur » (MOTEUR §9.20)', pr: '51-U3',
    module: 'moteur.js', fonction: 'sansPalierRetenues', lecteurs: [],
    par: ['contratDe'],
    raison: 'une séance marquée ne vote pas pour la charge et reste une présence pour le rythme : ' +
      'le même chemin que la séance sans travail dans la zone, pas une seconde notion.' },
  { notion: 'une série faite SUR UNE AUTRE MACHINE (ses kilos ne se comparent pas à ceux de la machine d’habitude)', pr: 'correctif 31/12/2026',
    module: 'modele.js', fonction: 'estAutreMachine', lecteurs: ['app.js', 'autre-machine.js', 'bilans.js', 'faits.js', 'moteur.js', 'objectif.js', 'priorite.js', 'seance.js', 'sync.js'],
    raison: 'Autre salle, autres machines : la charge, les records, les paris et la courbe sautent ces séries par cette seule lecture ; le volume, les muscles, le tonnage et l’assiduité les comptent.' },
  { notion: 'l’occurrence faite SUR UNE AUTRE MACHINE dans la séance', pr: 'correctif 31/12/2026',
    module: 'seance.js', fonction: 'occurrenceAutreMachine', lecteurs: ['app.js', 'autre-machine.js', 'faits.js', 'plan.js'],
    parAilleurs: { 'faits.js': ['seanceDesRecords'], 'plan.js': ['planDeSeance'], 'app.js': ['marqueeAilleurs', 'contexteDeVraisemblance', 'marcheAvecSonHistoire', 'reculsDeLaSeance', 'autreMachineDe'] },
    raison: 'Autre salle, autres machines : la marque vaut pour tout l’exercice du jour, séries faites et à venir. Lesquelles marquer, et quand le demander : `autre-machine.js`.' },
  { notion: 'l’occurrence SANS COACH en séance : le geste « Sans coach cette fois » (le silence et la neutralité, I202, I203)', pr: 'correctif 16/11/2026',
    module: 'seance.js', fonction: 'occurrenceSansCoach', lecteurs: ['plan.js', 'app.js'],
    par: ['occurrenceSansCoachChoisie'],
    parAilleurs: { 'plan.js': ['planDeSeance'], 'app.js': ['marcheAvecSonHistoire'] },
    motif: /Seance\s*(?:\(\s*\))?\s*\.\s*occurrenceSansCoach\s*\(/g,
    interditAilleurs: { motif: /\.\s*sans_coach\b/,
      sauf: { 'moteur.js': 'la lecture des LIGNES de la base : `seanceSansCoach` lit `sets.sans_coach` (et `sets.douleur`) série par série pour rendre la séance-exercice neutre, le contrat ne reçoit pas d\'occurrence' },
      raison: 'une lecture directe de la marque `.sans_coach` : passer par `Seance.occurrenceSansCoach` (le prédicat du silence) ou `Seance.occurrenceSansCoachChoisie` (la marque du seul geste)' },
    raison: 'PR 2 : « Sans coach cette fois » n’est plus la marque « douleur » (un fait de santé). Le silence du plan (consigne, lignes, paris, calage, cartes) et la ' +
      'neutralité de la séance-exercice lisent UN prédicat : la marque `sans_coach` (« J\'ai mal » est retiré : une ancienne `sets.douleur` ne se lit plus qu\'en base, comme sans coach).' },
  { notion: 'la séance RELUE DE LA BASE : elle ne sait plus ce qui était prévu ce jour-là (la base ne garde que les séries validées)', pr: 'correctif 24/12/2026',
    module: 'seance.js', fonction: 'relueDeLaBase', lecteurs: ['app.js'],
    par: ['ecartsRoutine'],
    parAilleurs: { 'app.js': ['ouvrirFicheRoutine'] },
    interditAilleurs: { motif: /\.\s*relue_de_la_base\b/, sauf: {},
      raison: 'une lecture directe du fait `.relue_de_la_base` : passer par `Seance.relueDeLaBase`' },
    raison: 'la question de fin de séance et la fiche de la routine comparent la séance à sa routine : sur une séance relue de la base, ce qui manque n’a pas été ' +
      'retiré par la personne. UN fait, posé par `reprendre`, UN prédicat ; tout nouveau lecteur qui compare une séance en cours à sa routine le lit.' },
  { notion: 'le repli de la reprise longue (§9.9 : le cran en dessous, 10 % au plus)', pr: '51-U3',
    module: 'moteur.js', fonction: 'repliDeReprise', lecteurs: [],
    par: ['consigneDeReprise', 'poserLesOutilsDeCharge'],
    raison: '51-3 bis : « Plus léger » le réutilise quand le repli de §14.5 n’existe pas — la règle de ' +
      '§9.9 appelée par sa fonction, jamais recopiée (une charge de repli calculée à part serait une seconde règle).' },
  { notion: 'la structure d’une séance en routine (« En faire une routine », ECRAN-SAISIE §7 quindecies.4)', pr: '52-U1',
    module: 'routines.js', fonction: 'routineDepuisSeance', lecteurs: ['app.js'],
    par: ['routineDeduite'],
    parAilleurs: { 'app.js': ['structureDeLaSeance'] },
    raison: 'la nouvelle routine et la mise à jour lisent la même structure (blocs du détail, supersets, ' +
      'reps repères, repos et leur origine, jamais une charge) : un second découpage dirait une autre routine.' },
  { notion: 'un nom libre de routine (« (2) », « (copie) », l’index `lower(btrim(nom))`)', pr: '52-U1',
    module: 'routines.js', fonction: 'nomLibre', lecteurs: ['app.js'],
    par: ['routineDepuisSeance'],
    parAilleurs: { 'app.js': ['demanderDuplication'] },
    raison: 'une seule fonction pour le nom d’une routine créée depuis une séance et d’une copie : ' +
      'la comparaison est celle de l’index de la base, sinon l’écriture se ferait refuser.' },
  { notion: 'la copie d’une routine (« Dupliquer », par le chemin de création)', pr: '52-U1',
    module: 'routines.js', fonction: 'copieDeRoutine', lecteurs: ['app.js'],
    parAilleurs: { 'app.js': ['dupliquerRoutine'] },
    raison: 'une routine NEUVE que `enregistrer` crée comme les autres (rang suivant, annulation) ; ' +
      'aucun identifiant partagé : l’originale ne peut pas être touchée.' },
  { notion: 'un polyarticulaire (au moins 3 muscles) : le raccourci et les repos par défaut', pr: '52-U1',
    module: 'moteur.js', fonction: 'estPolyarticulaire', lecteurs: ['generateur.js', 'plan.js', 'app.js', 'equilibres.js', 'faits.js', 'autre-sport.js', 'routines.js', 'construction.js'],
    par: ['raccourcirRoutine', 'estIsolation', 'familleDeRepos'],
    parAilleurs: { 'generateur.js': ['relecture'],
                   'plan.js': ['polyarticulaireDe'], 'app.js': ['degressiveDeDemo'],
                   'faits.js': ['faitsDuNiveau'],   // 23/12/2026 (Q62) : les « gros mouvements » de la sortie avant un an, la même définition
                   'equilibres.js': ['estCharniereLegere', 'estGros'] },
    raison: '27/12/2026 (la séance jamais faite) : `placeDAjout` met un gros mouvement après les gros, avant les petits. ' +
      '26/12/2026 (« Un autre sport à côté ») : « Mon sport d’abord » met les gros exercices de jambes en 5 ou 6 reps. les repos par défaut d’« En faire une routine » sont les classes de « J’ai peu de temps » : ' +
      'une définition, lue aux deux endroits (depuis le 20/11/2026, par `familleDeRepos`, qui la lit pour la famille du repos). 66A : la relecture de la semaine (§5 ter.4) la lit aussi — l’isolation ' +
      'avant la barre, et les séries que la sèche peut retirer (jamais un polyarticulaire). 108 (MOTEUR §10 bis, ' +
      '16/10/2026) : la salle d’un exercice d’isolation, dont la fourchette s’étend à 15 reps à la plus lourde. 111 : la dégressive ' +
      'proposée (MOTEUR §14), en isolation seulement — le plan la lit (`polyarticulaireDe`), et la démonstration ' +
      '`?escalier=degressive` de l’app y choisit son exercice (`degressiveDeDemo`).' },
  { notion: 'la famille du repos (grand = polyarticulaire à la barre · poly · isolation ; ce n’est PAS « un grand mouvement » de la compression)', pr: 'correctif 20/11/2026',
    module: 'moteur.js', fonction: 'familleDeRepos', lecteurs: ['plan.js', 'routines.js', 'construction-par-cibles.js'],
    parAilleurs: { 'plan.js': ['reposConseillesDuPlan'], 'routines.js': ['reposParDefaut'] },
    raison: 'MOTEUR §9.52 : la famille propre au repos — les pompes, tractions et dips (poids du corps) sont des polyarticulaires ordinaires, pas des « grands » ; `estGrandMouvement` (191) reste la ' +
      'notion de la compression et de l’ordre. Une définition, lue par le plan (la molette) et par les repos par défaut d’une routine.' },
  { notion: 'la prudence de montée (le plafond d’un saut à 10 % : débutant ou 65 ans et plus ; un cran à la fois : débutant de 50 ans et plus)', pr: '191-U1',
    module: 'moteur.js', fonction: 'prudenceDeMontee', lecteurs: ['profil.js'],
    par: ['prudenceEffective'],
    parAilleurs: { 'profil.js': ['prudenceDuProfil'] },
    raison: '191 (décision d’Aurélien du 30/10/2026) : UN prédicat, lu par le plafond d’un saut (186), le calage de la première séance (187), ' +
      'le dépassement et les invariants I71 et I73 (plan.js). Le profil ne fait que lui donner l’ancienneté et l’âge (`date_naissance`) ; ' +
      'année absente, aucune règle d’âge — jamais un âge deviné. Les lecteurs de moteur.js lisent `prudenceEffective` (un `prudence` donné, ' +
      'sinon le seul débutant).' },
  { notion: 'un grand mouvement (un polyarticulaire à la barre ou au poids du corps : tractions, dips, pompes, rowing inversé)', pr: '191-U1',
    module: 'moteur.js', fonction: 'estGrandMouvement', lecteurs: ['plan.js'],
    par: ['raccourcirRoutine'],
    parAilleurs: { 'plan.js': ['reposDuPlan'] },
    raison: '191 (décision d’Aurélien du 30/10/2026) : une seule définition — la compression (« J’ai peu de temps », le générateur) et la ' +
      'ligne du repos long au « Pourquoi » la lisent. La carte de l’ordre NE la lit PAS : elle lit « polyarticulaire » (MOTEUR §9.27 bis, ' +
      'delta 191 : deux notions, deux lecteurs).' },
  { notion: 'l’isolation (des muscles au catalogue, moins de trois ; sans muscle connu : ni l’un ni l’autre)', pr: '124-U3',
    module: 'moteur.js', fonction: 'estIsolation', lecteurs: ['profil.js', 'plan.js', 'app.js', 'generateur.js', 'routines.js', 'construction-par-cibles.js', 'priorite.js', 'ou-ca-lache.js', 'faits.js'],
    parAilleurs: { 'faits.js': ['entreeDuBilan'], 'profil.js': ['avecIsolation'], 'plan.js': ['polyarticulaireDe'], 'app.js': ['optionsDeConsigne'], 'generateur.js': ['verifierAssociation'], 'routines.js': ['supersetsHabituels'], 'construction-par-cibles.js': ['servirLesPriorites'] },
    raison: 'audit du 16/10/2026 (01 #15) : pour un exercice sans muscle connu, la salle (`avecIsolation`) n’en faisait pas ' +
      'une isolation, la dégressive du plan si ; une définition, lue aux deux endroits (MOTEUR §10 bis et §14 : « la ' +
      'même définition que la salle »). 175 (MOTEUR §9.7 bis) : le gros cran — le plancher de son test ne descend pas sous 8 reps ' +
      'sur une isolation — la lit pour la donner au moteur (`optionsDeConsigne`, l\'option `isolation`). (« Au max » disparaît, 20/11/2026 : le générateur ne la donne plus à `auMaxDe`.)' },
  { notion: 'l’ancienneté telle que le coach la lit (la tranche du profil, sauf la sortie avant un an, `debutant_fin`)', pr: 'correctif 23/12/2026',
    module: 'profil.js', fonction: 'ancienneteDuCoach', lecteurs: ['app.js', 'questionnaire.js', 'reco.js'],
    par: ['estDebutant', 'profilDuCoach', 'isolationsPourConstruire'],
    parAilleurs: { 'app.js': ['entreesDuPlan', 'planActuel', 'entreeDuProgramme'], 'questionnaire.js': ['profilPourReco'] },
    raison: 'La DURÉE (`profiles.anciennete`) et le NIVEAU (`debutant_fin`) sont deux faits ; une seule fonction les réunit pour le moteur, le ' +
      'générateur et la reco. Le Profil, le questionnaire et le plafond d’un objectif lisent la durée nue.' },
  { notion: 'la longue coupure dont on revient (dernière séance d’avant, première séance du retour)', pr: 'correctif 23/12/2026',
    module: 'moteur.js', fonction: 'coupureDuRetour', lecteurs: ['app.js'],
    parAilleurs: { 'app.js': ['repriseDuJour', 'carteCyclesDuProfil'] },
    raison: 'Q64 : la question « On repart en douceur ? » et la réponse qui lui appartient (`Profil.repriseAProposer`) lisent la même coupure ; l’écran ne ' +
      'compte aucun jour, et la phrase ne dit jamais la durée (CADRAGE §3.1 bis).' },
  { notion: 'l’arrêt auquel répond le « Oui » à « On repart en douceur ? » (dernière séance d’avant, première séance d’après)', pr: 'correctif 23/12/2026',
    module: 'moteur.js', fonction: 'arretDuOui', lecteurs: ['profil.js'],
    parAilleurs: { 'profil.js': ['prudenceDuProfil'] },
    raison: 'La dose d’une reprise se lit sur l’arrêt de la PERSONNE (un exercice hebdomadaire est absent une semaine de plus que l’arrêt). Le profil le donne à la ' +
      'prudence avec le jour du « Oui » ; il se déduit des séances par `coupureDuRetour`, rien n’est stocké ni compté ailleurs.' },
  { notion: 'les mots de la carte « On repart en douceur ? » (titre, phrase selon la coupure, boutons, mots dits après la réponse)', pr: 'correctif 23/12/2026',
    module: 'moteur.js', fonction: 'invitationDeReprise', lecteurs: ['app.js'],
    parAilleurs: { 'app.js': ['repriseDuJour'] },
    raison: 'La carte ne promet que ce que le moteur fait : la suite dite (une marche ou un cran par séance) est celle de la table des doses pour CETTE coupure. ' +
      'L’app pose la carte, elle n’en écrit aucun mot.' },
  { notion: 'la consigne porte-t-elle une reprise que le « Oui » à « On repart en douceur ? » dose (plus léger qu’avant, ou moins de séries)', pr: 'correctif 24/12/2026',
    module: 'moteur.js', fonction: 'repriseSurOui', lecteurs: ['app.js'],
    parAilleurs: { 'app.js': ['chargesADoser'] },
    raison: 'REP-2 et REP-4 : la carte ne promet que ce que le calcul fera. L’app demande au coach la consigne de chaque exercice à charge, la personne supposée ' +
      'avoir dit « Oui », et le moteur dit si elle porte une reprise : aucune seconde règle dans l’écran, qui compte seulement.' },
  { notion: 'les mots de la carte de reprise des figures (phrase par figure, boutons de même poids, note sans reco, mots dits après la réponse)', pr: 'correctif 23/12/2026',
    module: 'moteur.js', fonction: 'invitationDeFigures', lecteurs: ['app.js'],
    parAilleurs: { 'app.js': ['figuresDuJour'] },
    raison: 'La carte ne promet que ce que le plan posera : la durée dite est `dureeVisee` du max de la dernière fois, la marche d’en dessous et son seuil viennent du ' +
      'catalogue. Aucune source ne dit comment reprendre une figure : les mots (et la note qui le dit) vivent à un seul endroit, l’app n’en écrit aucun.' },
  { notion: 'plus aucune séance dans la fenêtre du moteur (90 jours) : le carnet repart d’une charge, sans historique lu', pr: 'correctif 23/12/2026',
    module: 'moteur.js', fonction: 'sansHistorique', lecteurs: ['app.js', 'profil.js'],
    parAilleurs: { 'app.js': ['habituelleDe'] },
    raison: 'Q64 : la phrase d’une longue pause ne se dit que si AUCUN exercice n’a d’historique récent ; un exercice neuf seul garde la sienne. 30/12/2026 : le profil la lit pour qui a dit reprendre sans carnet (`reprendSansHistoire`).' },
  { notion: 'le débutant (« Moins d’un an » d’ancienneté)', pr: '111-U1',
    module: 'profil.js', fonction: 'estDebutant', lecteurs: ['app.js', 'generateur.js', 'construction-par-cibles.js', 'construction.js', 'questionnaire.js'],
    // questionnaire.js : la table des questions à reposer (24/12/2026) ne propose pas d'enchaîner des exercices à un débutant.
    parAilleurs: { 'app.js': ['entreeDeLaSemaine', 'debutantDeLaSeance'], 'generateur.js': ['generer'], 'construction.js': ['repereBas'] },
    interditAilleurs: { motif: /(['"])moins_1_an\1\s*[;)]|===\s*(['"])moins_1_an\2/,
      raison: 'le débutant écrit en dur (« moins_1_an » comparé ou posé seul) : passer par `Profil.estDebutant`' },
    raison: 'la semaine qui déraille et la dégressive proposée (MOTEUR §14, jamais pour un débutant) lisent la même ' +
      'règle ; 124 (audit du 16/10/2026, 01 #14) : le générateur (60-6) la lit aussi — sa copie est retirée.' },
  { notion: 'ce que le coach ne met pas d’office, selon la personne (26/12/2026)', pr: 'correctif 26/12/2026',
    module: 'modele.js', fonction: 'pasDOffice', lecteurs: ['app.js', 'generateur.js', 'ou-ca-lache.js'],
    parAilleurs: { 'app.js': ['remplacantsDesEntrees', 'remplacantDeLaFiche', 'frereAuxHalteres'], 'generateur.js': ['proposableDOffice', 'rangDuRemplacant', 'departDeCalisthenie', 'marcheDeLaPersonne'], 'ou-ca-lache.js': ['echange'] },
    raison: 'une seule règle pour tous les endroits où le coach choisit un exercice ; aucune liste d’exercices par type de personne ailleurs.' },
  { notion: 'ce que la personne fait d’habitude (4 gestes clairs d’affilée)', pr: 'correctif 26/12/2026',
    module: 'moteur.js', fonction: 'habitudeDesGestes', lecteurs: ['plan.js', 'equilibres.js', 'generateur.js', 'retenu.js', 'routines.js'],
    parAilleurs: { 'plan.js': ['materielDe', 'faitLHabitude', 'mobiliteSeTait'], 'equilibres.js': ['estArretee'], 'generateur.js': ['changementArrete'], 'retenu.js': ['lignesDesChauffes', 'lignesDesRefus'] },
    raison: 'un seul compte pour les chauffes, la mobilité et les cartes refusées : chacun apporte ses marques.' },
  { notion: 'un jour qui ne dit rien d’une habitude : écourté ou de reprise', pr: 'correctif 26/12/2026',
    module: 'seance.js', fonction: 'jourHorsHabitude', lecteurs: ['plan.js', 'equilibres.js'],
    raison: 'lu sur les gestes de la séance entière, à la lecture : un refus noté avant « Je manque de temps » est neutre aussi (R191-1).' },
  { notion: 'ce qu’une séance dit des chauffes d’un exercice', pr: 'correctif 26/12/2026',
    module: 'seance.js', fonction: 'marqueDesChauffes', lecteurs: ['plan.js', 'faits.js', 'equilibres.js'],
    raison: 'le plan (aujourd’hui), les faits (avant) et la routine (3 fois sur 4) lisent la même marque.' },
  { notion: 'les écarts d’une séance avec une routine (§6.3, et « Mettre à jour » depuis une séance)', pr: '52-U1',
    module: 'seance.js', fonction: 'ecartsRoutine', lecteurs: ['app.js'],
    parAilleurs: { 'app.js': ['verdictDeFin', 'apercuMiseAJour'] },
    raison: '« Mettre à jour une routine » passe par la question de fin de séance — les mêmes écarts, le ' +
      'même aperçu, la même écriture —, pas par un second mécanisme (ECRAN-SAISIE §7 quindecies.4).' },
  { notion: 'l’écriture d’une routine mise à jour depuis une séance (la file, comme la fin de séance)', pr: '52-U1',
    module: 'app.js', fonction: 'reporterSurRoutine', lecteurs: [],
    par: ['terminerSeance', 'apercuMiseAJour'],
    raison: 'une intention posée dans la file, recalculée à la vidange : la fin de séance et « Mettre à ' +
      'jour » écrivent par le même chemin, jamais par l’éditeur.' },
  { notion: 'un exercice jamais fait (la charge de départ ne sert que là, MOTEUR §9.21)', pr: '52-U1',
    module: 'app.js', fonction: 'jamaisFait', lecteurs: [],
    par: ['chargeDansLEditeur', 'chargeDeDepartDe'],
    raison: 'l’éditeur (« Charge de départ » ou « le coach décide ») et la charge passée au coach lisent la ' +
      'même définition : sans elle, l’éditeur promettrait un départ que le coach ignore.' },
  { notion: 'la consigne de la charge de départ, la première fois (MOTEUR §9.21)', pr: '52-U1',
    module: 'moteur.js', fonction: 'departDeRoutine', lecteurs: [],
    par: ['consigneDExerciceCalcul'],
    raison: 'seulement sur « Première fois ici », en charge × reps : la routine donne un point de départ, ' +
      'et dès qu’il y a des données le coach décide seul.' },
  { notion: 'le report de charge au changement de zone (MOTEUR §9.10 : la plus basse de la charge tenue et de l’estimation, au bas de la zone)', pr: '53-U1',
    module: 'moteur.js', fonction: 'reportDeZone', lecteurs: [],
    par: ['reportSur'],
    interditAilleurs: { motif: /\/\s*\(?\s*30\b|\bREPORT_EPLEY\b/,
                        raison: 'une estimation (« n/30 ») écrite hors du moteur : un second calcul du report',
                        // 75 — une exception nommée, avec sa raison (la garde vérifie qu'elle sert encore).
                        sauf: { 'parcours.js': 'le k au bord de la courbe personnelle de « Ton parcours » (ECRAN-SAISIE ' +
                          '§7 bis.14 ter) : 1/30, fixé par la spec, ne sert qu’à placer un exercice sur SA courbe — jamais ' +
                          'une charge, jamais un report, rien d’affiché' } },
    raison: 'une seule règle pour tout changement de zone — la correction à l’étiquette, la reprise ' +
      '« Plus léger », demain un bloc : l’estimation reste en coulisse, seule la charge arrondie en sort.' },
  { notion: 'le report sur le contrat d’un exercice (ses séances non neutres, le cran du moteur)', pr: '53-U1',
    module: 'moteur.js', fonction: 'reportSur', lecteurs: [],
    par: ['consigneNouvelleZone'],
    raison: 'la consigne d’une nouvelle zone et « Plus léger » lisent les mêmes séances et le même cran ' +
      '(`chargeVoisine`) : la charge proposée à la carte est celle que la consigne pose ensuite (I35).' },
  { notion: 'la consigne d’une nouvelle zone (l’état `nouvelle_zone`)', pr: '53-U1',
    module: 'moteur.js', fonction: 'consigneNouvelleZone', lecteurs: [],
    par: ['consigneDExerciceCalcul'],
    raison: 'une étape de la consigne, une seule fois, comme les départs : tout ce qui suit (le plan, ' +
      'la réaction, la suite, le repli) lit la consigne reportée, jamais une charge à part.' },
  // 53-2 (MOTEUR §9.22) — les programmes à cycles : une fonction par notion.
  { notion: 'la semaine du bloc (« semaine k sur N », au calendrier, jamais en séances)', pr: '53-U2',
    module: 'moteur.js', fonction: 'semaineDuBloc', lecteurs: ['app.js', 'generateur.js'],
    parAilleurs: { 'app.js': ['variationsDuDossier'], 'generateur.js': ['variationsDuBloc', 'verifierVariations'] },
    raisonsDesLecteurs: { 'app.js': '266 : le calcul des faits d’une variation ne se fait que la 1re semaine du bloc (la décision, elle, est au générateur)',
      'generateur.js': '266 : une carte « NOUVEAU BLOC » seulement la 1re semaine du bloc (I145)' },
    par: ['badgeDuBloc', 'exercicesEnBloc'],
    raison: 'le badge et « Changer de schéma » lisent la même semaine : le coach ne commente pas l’assiduité.' },
  { notion: 'le début de la décharge planifiée (la dernière semaine du bloc)', pr: '53-U2',
    module: 'moteur.js', fonction: 'debutDecharge', lecteurs: ['plan.js'],
    parAilleurs: { 'plan.js': ['regimesRecalcules'] },
    raisonsDesLecteurs: { 'plan.js': '5b-1 : I169 recalcule la date de la décharge depuis les ENTRÉES, pas depuis le champ du plan (sinon l’invariant se satisferait de ce qu’il contrôle)' },
    par: ['dechargePlanifiee', 'carteAllegeeAutorisee', 'dechargeDuJour', 'periodesDecharge', 'regimeAVenir'],
    raison: 'la décharge, la carte qui se tait et les périodes du compteur partent du même jour.' },
  { notion: 'la décharge planifiée a lieu (pas de cumul avec une semaine allégée, 14 jours)', pr: '53-U2',
    module: 'moteur.js', fonction: 'dechargePlanifiee', lecteurs: ['plan.js'],
    parAilleurs: { 'plan.js': ['regimesRecalcules'] },
    raisonsDesLecteurs: { 'plan.js': '5b-1 : I169 recalcule « la décharge a lieu » depuis les entrées (blocs, cartes acceptées)' },
    par: ['dechargeDuJour', 'periodesDecharge', 'regimeAVenir'],
    raison: 'MOTEUR §14.4 : une réduction s’applique une fois — le plan (la décharge du jour) et le compteur ' +
      '(ses périodes) le décident par la même règle.' },
  { notion: 'la décharge planifiée du jour (la semaine allégée posée par le programme, sans carte)', pr: '53-U2',
    module: 'moteur.js', fonction: 'dechargeDuJour', lecteurs: ['plan.js', 'app.js'],
    parAilleurs: { 'plan.js': ['escalierDuPlanBrut'], 'app.js': ['semaineAllegeeEnCours'] },
    raison: 'le plan (la séance allégée, le bandeau) et la bibliothèque (la durée allégée) disent la même semaine.' },
  { notion: 'la clé du choix de décharge d’un bloc (`cartes_semaine`)', pr: 'correctif 15/12/2026',
    module: 'moteur.js', fonction: 'cleDeDecharge', lecteurs: ['app.js'],
    raison: 'une seule clé : l’écriture du choix (app) la lit là où le moteur la relit.' },
  { notion: 'la population qui décide du défaut de la décharge (objectif, ancienneté)', pr: 'correctif 15/12/2026',
    module: 'moteur.js', fonction: 'populationDeDecharge', lecteurs: ['app.js'],
    raison: 'une seule lecture du profil pour le défaut « Décharge » ou « Continuer ».' },
  { notion: 'les blocs tels que la décharge les lit (le choix « Continuer » en fait une semaine normale)', pr: 'correctif 15/12/2026',
    module: 'moteur.js', fonction: 'blocsLusPourLaDecharge', lecteurs: ['app.js'],
    raison: 'le plan, le compteur et la bibliothèque lisent la même semaine : la décision se prend une fois, dans le moteur.' },
  { notion: 'la carte d’une semaine allégée se tait autour d’une décharge planifiée', pr: '53-U2',
    module: 'moteur.js', fonction: 'carteAllegeeAutorisee', lecteurs: [],
    par: ['carteAutorisee'],
    raison: 'la mémoire de l’escalier (`carteAutorisee`) est la seule porte de la carte : la règle y entre, une fois.' },
  { notion: 'les lignes de zone d’un bloc (une par exercice, datées du début, origine « bloc »)', pr: '53-U2',
    module: 'moteur.js', fonction: 'zonesPosees', lecteurs: ['app.js'],
    parAilleurs: { 'app.js': ['creerBloc'] },
    raison: 'MOTEUR §9.1.2 amendé : la déclaration la plus récente l’emporte — un bloc écrit des lignes datées, ' +
      'lues par `zoneEnVigueur` et `correctionAu` comme les autres ; jamais un troisième étage.' },
  { notion: 'la ligne de zone en vigueur à un instant (la déclaration la plus récente)', pr: '53-U2',
    module: 'moteur.js', fonction: 'ligneDeZoneAu', lecteurs: ['app.js'],
    par: ['zoneEnVigueur', 'correctionAu', 'lignesDArret'],
    parAilleurs: { 'app.js': ['ligneDeZoneDe'] },
    raison: 'une seule lecture des lignes de zone : la séance d’aujourd’hui, une séance passée, et l’arrêt d’un ' +
      'programme (`lignesDArret`, 53-2 ter) lisent la même ligne.' },
  { notion: 'la consigne d’une séance passée, lue à sa fin (la zone qu’elle a vraiment eue)', pr: '54-U1',
    module: 'moteur.js', fonction: 'consigneDeLaSeance', lecteurs: [],
    par: ['zoneDeLaSeance', 'compteurDeCalcul'],
    interdit: { motif: /correctionAu\([^)]*\.debut\b/,
                raison: 'la zone d’une séance passée relue à son début (une zone changée pendant la séance ' +
                  'n’y serait pas, 54-0 E)' },
    raison: 'MOTEUR §12.2 bis : une zone changée à l’étiquette pendant la séance est celle de la séance — ' +
      'le compteur et la zone d’une séance la lisent au même instant, sa fin.' },
  { notion: 'la zone d’une séance passée (report, compteur, repli de l’escalier)', pr: '54-U1',
    module: 'moteur.js', fonction: 'zoneDeLaSeance', lecteurs: [],
    par: ['zoneDeLaDerniere', 'consigneDExerciceCalcul'],
    raison: 'le report de §9.10 et le repli de §14.5 lisaient la zone au début, le compteur à la fin : ' +
      'trois lectures, une règle à deux endroits — une seule fonction désormais.' },
  { notion: 'le bloc suivant (une règle fixe : Mix ↔ Lourd, mêmes durée et exercices, une décharge)', pr: '53-U2',
    module: 'moteur.js', fonction: 'blocSuivant', lecteurs: ['app.js'],
    par: ['carteFinDeBloc'],
    parAilleurs: { 'app.js': ['blocDApres'] },
    raison: 'MOTEUR §9.22 : jamais déduit du bloc passé (§20.1) — la carte, « Commencer » et « Ajuster » proposent ' +
      'le même bloc.' },
  { notion: 'un bloc est une PHASE (programme de force : zones portées par les routines, aucune zone de bloc)', pr: '193-U2',
    module: 'moteur.js', fonction: 'blocAPhases', lecteurs: ['app.js'],
    parAilleurs: { 'app.js': ['programmeDuDossierCalcule', 'blocDApres', 'ouvrirBlocEnCours'] },
    raison: 'MOTEUR §9.22 / §9.29 : le badge, la carte de fin et « Commencer » lisent la même reconnaissance — sans colonne, sur les ' +
      'lignes à zone du jour des routines du dossier. Une phase ne repose jamais sur une alternance Mix ↔ Lourd.' },
  { notion: 'les exercices d’un bloc par défaut (les barres polyarticulaires du dossier)', pr: '53-U2',
    module: 'moteur.js', fonction: 'exercicesParDefaut', lecteurs: [],
    par: ['exercicesCandidatsDuBloc'],
    raison: 'une barre, au moins 3 muscles (`estPolyarticulaire`) : la définition du raccourci, lue une fois (223 : par `exercicesCandidatsDuBloc`, que la feuille lit).' },
  { notion: 'les exercices proposés et cochés par la feuille du bloc (programme neuf, bloc suivant, bloc en cours)', pr: '223-U1',
    module: 'moteur.js', fonction: 'exercicesCandidatsDuBloc', lecteurs: ['app.js'],
    parAilleurs: { 'app.js': ['ouvrirProgramme'] },
    raison: 'un fil, une règle : les barres lourdes, les priorités et les exercices du bloc précédent (jamais le tapis ni la machine d’un ' +
      'dossier mixte) ; cochés, ceux du bloc précédent. Les trois entrées de la feuille la lisent, aucune ne filtre ni ne coche à sa façon.' },
  { notion: 'le bilan d’un bloc (première et dernière charge de travail, paris tenus, hors décharge)', pr: '53-U2',
    module: 'moteur.js', fonction: 'bilanDuBloc', lecteurs: ['app.js'],
    parAilleurs: { 'app.js': ['bilanDe'] },
    raison: 'la carte de fin de bloc et l’observation du pari de programme lisent le même bilan.' },
  { notion: 'les séries par muscle (un principal la série entière, un secondaire pour moitié, un stabilisateur pour un quart)', pr: '55-U1',
    module: 'semaine.js', fonction: 'volumeParMuscle', lecteurs: ['faits.js', 'bilans.js', 'deraille.js', 'equilibres.js'],
    par: ['semainesDeVolume', 'volumeParZone'],
    parAilleurs: { 'faits.js': ['recapDeLaSeance'] },
    raison: 'REGLE-VOLUME et MOTEUR §9.23 (H2, #371) : le bloc Volume et le bilan du mois comptent les séries ' +
      'par muscle par la même fonction — deux définitions d’une même grandeur, c’est ce que UN-SEUL-FIL interdit. ' +
      '71 : le récap de fin de séance aussi (ECRAN-SAISIE §7 septies.4 bis). 99 : le volume que PRÉVOIT le programme ' +
      '(la semaine qui déraille, `deraille.js`) se compte par la même fonction que le volume fait (`faits.semaineDuProgramme`).' },
  // ── 65 — LE POIDS D'UN MUSCLE (REGLE-VOLUME §1 bis, v2_069) : une table, lue par le coach et le jeu ──
  { notion: 'le poids d’un muscle dans une série (principal 1, secondaire ½, stabilisateur ¼)', pr: '65-U1',
    module: 'semaine.js', fonction: 'musclesPonderes', lecteurs: ['jeu.js', 'generateur.js', 'equilibres.js', 'plan.js'],
    par: ['musclesDeComptage'],
    raison: '253-X1 : `plan.js` la lit pour « les muscles déjà travaillés » (chauffes, MOTEUR §9.41 règle 7), la même notion que le volume. REGLE-VOLUME §1 bis (65) : UNE table de poids (`POIDS_DES_MUSCLES`), lue par le coach (le volume, la fenêtre ' +
      '« d’où vient ce chiffre ») et par le jeu (les points des muscles) ; une seconde table finirait par dire autre chose. ' +
      '66A : la relecture de la semaine (§5 ter.1) compte les séries d’une routine par muscle avec ces poids.' },
  { notion: 'le compte d’une série par muscle (deux muscles principaux à 1 au plus, les autres à ½)', pr: '1250-U1',
    module: 'semaine.js', fonction: 'musclesDeComptage', lecteurs: ['deraille.js'],
    par: ['sommeDesSeries', 'apportsParMuscle'],
    raison: '24/12/2026 : `Deraille.questionDeLaCopie` la lit pour « des muscles se croisent » (un soulevé ne croise pas le dos). 24/12/2026 (Q27 A) : le constructeur comptait les adducteurs du squat pour ½ et l’écran pour 1 ; une seule règle, ' +
      'lue par la somme et par la fenêtre « d’où vient ce chiffre ».' },
  { notion: 'la somme pondérée des séries par muscle (n séries × 1, ½, ¼, additionnées)', pr: '217-U1',
    module: 'semaine.js', fonction: 'sommeDesSeries', lecteurs: ['generateur.js', 'equilibres.js', 'construction.js', 'construction-par-cibles.js'],
    par: ['volumeParMuscle'],
    raison: '217 : trois boucles additionnaient les poids de `musclesPonderes` (le volume fait, le volume que le ' +
      'générateur compose, le volume que les équilibres relisent dans les routines) ; une seule somme, lue par les trois. ' +
      'Le jeu garde son MAX par zone (JEU-V1), décision à part.' },
  { notion: 'la fin effective d’une séance (sans heure de fin : 3 h au plus, jamais après la suivante)', pr: '55-U1',
    module: 'moteur.js', fonction: 'finEffective', lecteurs: [],
    par: ['zoneChoisieDeLaSeance'],
    raison: 'MOTEUR §12.2 bis (G2) : la zone d’une séance se lit à sa fin ; sans heure de fin, une borne, ' +
      'une fois — sinon une zone changée entre deux séances comptait pour la précédente.' },
  { notion: 'la table par reps cumulée (la charge la plus lourde pour au moins N reps)', pr: '55-U1',
    module: 'modele.js', fonction: 'tableCumulee', lecteurs: [],
    par: ['tableParReps', 'recordsBattus', 'recordsDeLExercice'],
    raison: 'MOTEUR §9.23, ECRAN §7 bis.16 (« cumulée, jamais brute ») : la médaille, le tableau des records, ' +
      'le record de charge de la page et le chiffre d’une ligne déduite lisent la même table.' },
  { notion: 'les records d’un exercice à une date (le périmètre de la médaille)', pr: '55-U1',
    module: 'modele.js', fonction: 'recordsDeLExercice', lecteurs: ['app.js', 'faits.js', 'objectif.js', 'bilans.js'],
    par: ['tableauDesRecords'],
    parAilleurs: { 'app.js': ['recordDeLaPage'], 'faits.js': ['ceQueJeSais'], 'objectif.js': ['recordA'], 'bilans.js': ['bilanDeLaPeriode'] },
    raison: 'MOTEUR §9.23 : le record de charge de la page, sa force estimée (hors des records, D1) et le tableau des records lisent ' +
      'la même table cumulée, sur le même périmètre que la médaille (12 mois pour un matériel de salle). ' +
      '60-2a : « Ce que je sais » montre le maximum de chaque barre par cette même fonction — jamais une seconde. ' +
      '109 (MOTEUR §9.25) : le rythme d’un objectif se lit sur ce record « au moins N reps », jamais sur un maximum estimé. ' +
      '136 (F5) : les nouvelles charges max d’une saison ou d’un mois comparent à ce qui précède dans la même fenêtre.' },
  { notion: 'le périmètre d’un record (12 mois pour un matériel de salle, toute la vie ailleurs)', pr: '55-U1',
    module: 'modele.js', fonction: 'seancesDuPerimetre', lecteurs: ['app.js', 'objectif.js'],
    par: ['recordsDeLExercice'],
    parAilleurs: { 'app.js': ['rendreExercice'] },
    raison: 'MOTEUR §9.23 et ECRAN §7 quater.3 (H3, #371) : le tableau des records, le record de charge et la ' +
      'table par reps d’une page lisent le même périmètre — une page n’en montre jamais deux.' },
  { notion: 'l’éligibilité d’une série au max estimé (l’exercice, la série, les reps : plancher à 1 ou 2 reps, projection de 3 à 10)', pr: 'correctif 15/11/2026',
    module: 'modele.js', fonction: 'eligibilite1RM', lecteurs: ['faits.js', 'parcours.js', 'moteur.js'],
    par: ['recordsDeLExercice'],
    parAilleurs: { 'faits.js': ['pointsDeLExercice'] },
    interditAilleurs: {
      motif: /\bPOINTS_REPS_MAX\b|\bUN_RM_REPS_|\bELIGIBILITE_1RM\b|\b(?:reps|rp)\s*[<>]=?\s*10\b/,
      raison: 'une série ne se juge pas pour le max estimé hors de `Modele.eligibilite1RM` (§9.51, I170) : aucune borne de reps recopiée ' +
        '(`POINTS_REPS_MAX`, `UN_RM_REPS_*`, ni une comparaison de reps contre 10)'
    },
    raison: 'MOTEUR §9.51 (« Un seul max », 15/11/2026, I170) : la fiche (`recordsDeLExercice`) et la courbe (`pointsDeLExercice`) ' +
      'jugent une série d’un max par UNE fonction, en trois étages (l’exercice : charge × reps, ni lest ni aide ni poids du corps ; la ' +
      'série : du travail, une charge, pas un élastique nommé ; les reps : 1 ou 2 = plancher, 3 à 10 = Epley). Trois définitions ' +
      'éparses (`estimable1RM`, `UN_RM_REPS_*`, `POINTS_REPS_MAX`) disaient trois max.' },
  { notion: 'le chiffre de force affiché (la force de la fiche : « ≈ 93 kg », « au moins 150 kg », « Max mesuré » ; le mot, l’arrondi, la série d’où il vient)', pr: 'correctif 15/11/2026',
    module: 'modele.js', fonction: 'libelleDeForce', lecteurs: ['rendu.js', 'app.js', 'courbe.js'],
    parAilleurs: { 'rendu.js': ['commentCalcule', 'rendreCourbeExo'], 'courbe.js': ['trajet', 'picAncien'] },
    interditAilleurs: {
      motif: /(['"`])(?:Force estimée|Max mesuré|au moins) ?\1|Force estimée par séance/,
      raison: 'le chiffre de force se dit par `Modele.libelleDeForce` (I180, §9.51 bis) : ses mots (« Force estimée », « Max mesuré », « au moins », ' +
        '« Force estimée par séance ») ne s’écrivent qu’à `MOTS_DE_FORCE` (modele.js) — un mot recopié ailleurs est un neuvième site qui dérivera'
    },
    raison: 'MOTEUR §9.51 bis (« Un seul chiffre de force », 15/11/2026, I180) : la fiche, la tête de la courbe, la bulle d’un point, l’aria-label, « Pic ancien » ' +
      'et la carte de Progression écrivaient le même chiffre par huit chemins (dixième ici, entier là, avec ou sans « ≈ », « max » ou « force »). Un formateur, trois modes.' },
  { notion: 'le mot du chiffre de force à l’écran : « force estimée », jamais « max estimé » (le coach garde le sien : sa phrase, son glossaire)', pr: 'correctif 15/11/2026',
    module: 'modele.js', fonction: 'libelleDeForce', lecteurs: ['rendu.js', 'app.js', 'courbe.js'],
    interditAilleurs: {
      motif: /max estimé/i,
      sauf: {
        'moteur.js': 'MOTEUR §9.51 bis.2.7 : « Ton max estimé, 140 kg, vient de 120 kg × 5 » (la semaine de mesure) et le glossaire (`LEXIQUE.max_estime`) sont la voix du coach, ' +
          'sur `unRM` — une autre valeur que la force affichée ; dette notée, non traitée dans cette PR',
        'plan.js': 'les messages des invariants du coach (I90, I93, I125, I143) disent le max estimé que le coach lit (`unRM`) ; ce ne sont pas des écrans'
      },
      raison: 'I183 (§9.51 bis) : aucun écran n’écrit « max estimé » pour la force estimée (la courbe, sa bulle, son aria-label, la légende de Progression)'
    },
    raison: 'MOTEUR §9.51 bis (I183) : « force estimée » sur la fiche, « max estimé » sur la courbe et « Max estimé » sur Progression nommaient la même valeur de trois façons.' },
  { notion: 'le trajet d’une courbe (premier et dernier point plein, ses deux dates ; jamais un plancher contre une projection)', pr: 'correctif 15/11/2026',
    module: 'courbe.js', fonction: 'trajet', lecteurs: ['app.js'],
    motif: /\.\s*trajet\s*\(/g,
    parAilleurs: { 'app.js': ['sommaireExercices', 'rendreExercice'] },
    raison: 'MOTEUR §9.51 bis (I181) : la page d’un exercice et « Tes exercices » de Progression disent le même trajet (« 87 → 92 kg ») par la même fonction, ' +
      'écrit seulement entre deux projections (150 × 1 contre 140 donnait « −10 kg », une baisse qui n’existe pas).' },
  { notion: 'la valeur de fatigue d’une série (une CAPACITÉ de 1 à 12 reps, la réserve ajoutée aux reps : la baisse générale, pas un max estimé)', pr: 'correctif 15/11/2026',
    module: 'moteur.js', fonction: 'valeurDeFatigue', lecteurs: [],
    par: ['meilleuresDeFatigue'],
    raison: 'MOTEUR §9.51.9 : une AUTRE notion que le max estimé (`Modele.eligibilite1RM`) — la réserve s’ajoute aux reps, Epley dès 1 rep, ' +
      'lest et assisté inclus (§14.11). Son texte ne dit jamais « max estimé » ; la brancher sur l’éligibilité est un chantier à part.' },
  { notion: 'les records battus par une série (et l’ancien record, avec sa date)', pr: '55-U1',
    module: 'modele.js', fonction: 'recordsBattus', lecteurs: ['faits.js', 'plan.js'],
    parAilleurs: { 'faits.js': ['recordsDeLaSerie', 'recordsCalcules'], 'plan.js': ['verifierElastiques'] },
    raison: 'MOTEUR §9.23 : un record est un fait ; une seule fonction décide ce qu’une série bat, ' +
      'la médaille en séance, la feuille « Terminer » et Progression la lisent. 132 (I51) : la garde du plan la ' +
      'rejoue sur chaque série notée par nom — aucune ne doit rien battre.' },
  { notion: 'l’allure d’une série pour au moins N (course, tapis, natation, rameur — la liste des sports, au registre `SPORTS`)', pr: '153-U1',
    module: 'modele.js', fonction: 'allureDeSerie', lecteurs: [],
    par: ['recordsBattus'],
    raison: '153 (MOTEUR §9.23) : durée ÷ distance de la série entière, au plus grand palier atteint ; la liste des ' +
      'exercices (jamais le vélo, la marche, la randonnée) et des paliers est UNE : `SPORTS`. Plus bas = mieux.' },
  { notion: 'la plus grande distance d’une série de travail par sport (les caps de distance du jeu)', pr: '153-U1',
    module: 'modele.js', fonction: 'distancesMaxParSport', lecteurs: ['faits.js'],
    parAilleurs: { 'faits.js': ['faitsDuJeu'] },
    raison: '153 (JEU §5) : le jeu reçoit ses faits de `faits.js` ; il ne lit pas les séries. Les sports viennent de ' +
      '`SPORTS`, le même registre que l’allure.' },
  { notion: 'la phrase de la médaille ([gras, gris])', pr: '55-U1',
    module: 'modele.js', fonction: 'phraseDeRecord', lecteurs: ['app.js', 'faits.js'],
    parAilleurs: { 'faits.js': ['recordsDuJour'] },
    raison: 'MOTEUR §9.23 : les mots de la médaille, une fois — le cap rond, la charge pour N reps, le volume, ' +
      'la durée, et le record d’avant avec sa date (120, D1 : plus le 1RM estimé).' },
  { notion: 'la ligne « mieux un jour » (une durée ou une distance qui bat la meilleure : un fait sur la ligne du coach)', pr: '268-U1',
    module: 'modele.js', fonction: 'phraseDuMeilleur', lecteurs: [],
    par: ['ligneDuRecord'],
    raison: '268 (lot 2, D) : « Gainage : 2:10, ton meilleur. Avant : 1:55, le 12 oct. » — les mots d’un record de durée ou de distance, ' +
      'dits une fois, lus sur les records de la médaille (`recordsDeLaSerie`) ; jamais un bravo, jamais une décision du coach.' },
  { notion: 'ce qu’une série dit de ses records pendant la séance (la médaille, sinon la meilleure phrase sans médaille)', pr: 'correctif 31/12/2026',
    module: 'modele.js', fonction: 'recordsDansLaSeance', lecteurs: ['faits.js'],
    parAilleurs: { 'faits.js': ['recordSousLaSerie'] },
    raison: 'MOTEUR §9.23, delta du 31/12/2026 : la médaille reste celle de `recordsBattus` ; la phrase sans médaille se dit une fois, même quand une autre série a la médaille.' },
  { notion: 'la ligne sous la série qui vient d’être validée (la médaille, ou la phrase sans médaille)', pr: 'correctif 31/12/2026',
    module: 'modele.js', fonction: 'ligneDuRecord', lecteurs: ['faits.js'],
    parAilleurs: { 'faits.js': ['recordSousLaSerie'] },
    raison: 'MOTEUR §9.23, delta du 31/12/2026 : les mots du record en séance, écrits une fois ; la règle reste `recordsBattus`.' },
  { notion: 'ce qui se dit sous une série de la séance en cours (la médaille à la place de la coche)', pr: 'correctif 31/12/2026',
    module: 'faits.js', fonction: 'recordSousLaSerie', lecteurs: ['app.js'],
    parAilleurs: { 'app.js': ['recordSurLigne'] },
    raison: 'MOTEUR §9.23, delta du 31/12/2026 : l’écran lit la médaille, il ne la calcule pas.' },
  { notion: 'les nouveaux au catalogue (la liste, la date d’arrivée, trente jours ou la première séance)', pr: '268-U2',
    module: 'modele.js', fonction: 'nouveauxDuCatalogue', lecteurs: ['app.js'],
    parAilleurs: { 'app.js': ['rendreCatalogue'] },
    raison: '268 (lot 2, E) : l’onglet « Nouveaux » du catalogue lit la même liste que l’étiquette (`estNouveau`) ; le catalogue vit en base, le code ne sait que quels slugs sont nouveaux et depuis quand.' },
  { notion: 'un exercice est-il nouveau (trente jours, ou jamais fait)', pr: '268-U2',
    module: 'modele.js', fonction: 'estNouveau', lecteurs: ['app.js'],
    par: ['nouveauxDuCatalogue'], parAilleurs: { 'app.js': ['mentionsExo'] },
    raison: '268 (lot 2, E) : l’étiquette « Nouveau » d’un résultat et l’onglet disent la même chose.' },
  { notion: 'ce qu’on tape sur un exercice, écrit comme les en-têtes de la grille (« KG · REPS », « DURÉE »)', pr: '268-U2',
    module: 'modele.js', fonction: 'libelleDeMesure', lecteurs: ['rendu.js'],
    parAilleurs: { 'rendu.js': ['boutonResultat'] },
    raison: '268 (lot 2, E) : on sait avant d’ajouter l’exercice ce qu’on va taper ; une table, ici.' },
  { notion: 'le 1RM estimé (Epley)', pr: '55-U1',
    module: 'moteur.js', fonction: 'unRMEpley', lecteurs: ['modele.js', 'plan.js', 'traces.js', 'importhevy.js'],
    par: ['reportDeZone'],
    parAilleurs: { 'modele.js': ['eligibilite1RM'], 'plan.js': ['verifierReportDeZone'] },
    raison: 'MOTEUR §9.10 et §9.23 : l’estimation du report et la force estimée de la page (120, D1 : une ' +
      'progression, plus un record) lisent la même formule — jamais recopiée. 255 : l’invariant I143 la relit (il vérifie, il ne décide pas). ' +
      '26/12/2026 : l’import compare deux séances aux haltères à reps égales, pour voir une charge qui double d’un coup.' },
  { notion: 'la fenêtre des 12 mois d’un matériel (machines, poulies, haltères, Smith)', pr: '55-U1',
    module: 'moteur.js', fonction: 'plancherDuMateriel', lecteurs: ['modele.js', 'faits.js'],
    par: ['chargeVoisineDuMateriel'],
    parAilleurs: { 'modele.js': ['seancesDuPerimetre'], 'faits.js': ['pointsDeLExercice'] },
    raison: 'MOTEUR §10.2 et §9.23 : la charge voisine du coach et le tableau des records comparent sur la même ' +
      'liste de matériels et la même fenêtre — un seul câblage.' },
  { notion: 'la plus petite charge du matériel ou de la salle (rien de plus léger n’existe)', pr: 'correctif 23/12/2026',
    module: 'moteur.js', fonction: 'rienDePlusLeger', lecteurs: ['plan.js'],
    parAilleurs: { 'plan.js': ['auPlusLegerDuMateriel'] },
    raison: 'I143 et I205 : l’estimation peut demander moins que la barre vide ; les vérificateurs lisent la borne du moteur, ils ne décident rien.' },
  { notion: 'l’occurrence coachée d’un exercice (la première, ou celle qui porte ses paris)', pr: 'correctif 04/10/2026',
    module: 'seance.js', fonction: 'occurrenceCoachee', lecteurs: ['plan.js', 'app.js'],
    parAilleurs: { 'plan.js': ['planDeSeance'], 'app.js': ['occurrenceLibre'] },
    raison: 'prérequis d’« adapter » : un exercice deux fois dans la séance, le coach en suit une ; ' +
      'le plan et l’écran (en-tête, étiquette, constat) le décident par la même règle.' },
  { notion: 'les paris d’une occurrence (un exercice deux fois, sans paris mélangés)', pr: 'correctif 04/10/2026',
    module: 'seance.js', fonction: 'parisDeLOccurrence', lecteurs: ['plan.js', 'app.js'],
    parAilleurs: { 'plan.js': ['planDeSeance', 'verifierPlan'], 'app.js': ['dejaNote', 'observerSerieDe'] },
    raison: 'prérequis d’« adapter » : le plan, I7, « déjà noté » et l’observation lisaient les paris par ' +
      '(séance, exercice) — la seconde occurrence se serait figée sur les paris de la première.' }
,
  // ── 58-1 — LE MODULE DES FAITS (`faits.js`, « un seul fil ») ─────────────
  // L'assemblage des faits quittait `app.js` : un écran les LIT, il ne les
  // assemble plus (la garde « un fait ne se déclare que dans `faits.js` »,
  // plus bas, refuse une seconde déclaration ailleurs).
  { notion: 'les séances avec leurs séries (le cache groupé par séance, trié par rang)', pr: '58-U1',
    module: 'faits.js', fonction: 'seancesAvecSeries', lecteurs: ['app.js'],
    par: ['seancesDuSlug', 'recordsDeLaFenetre', 'dernierRecord', 'programmeDeduit'],
    raison: 'UN-SEUL-FIL : le bilan du mois, ses records et le dernier record lisent le même groupement, ' +
      'avec le même mémo — un second groupement dirait une autre séance.' },
  { notion: 'les séances d’un exercice, pour ses records (`{ id, debut, series }`)', pr: '58-U1',
    module: 'faits.js', fonction: 'seancesDuSlug', lecteurs: [],
    par: ['recordsCalcules'],
    raison: 'MOTEUR §9.23 : une série passée se compare aux séances de son exercice, lues une fois ' +
      'par état du cache ; seul le module des faits les assemble.' },
  { notion: 'les séances d’un exercice, pour le coach et sa page (`{ seance, series }`)', pr: '58-U1',
    module: 'faits.js', fonction: 'seancesDeLExercice', lecteurs: ['app.js'],
    parAilleurs: { 'app.js': ['derniereSeanceDe', 'groupesDuMoteur', 'rendreExercice'] },
    raison: 'la consigne, la suite, « Dernière séance » et la page d’exercice lisent le même historique ' +
      'd’un exercice ; un second assemblage dans l’écran pourrait en oublier une séance. 132 : la consigne et la ' +
      'suite le lisent par `groupesDuMoteur` (en charges virtuelles pour un exercice noté par nom, MOTEUR §10 ter).' },
  { notion: 'le premier essai d’un exercice raté à 0 rep (245, F3 : la marche d’en dessous tout de suite)', pr: '245-U6',
    module: 'faits.js', fonction: 'essaiAZero', lecteurs: ['app.js'],
    parAilleurs: { 'app.js': ['escalierDesEntrees', 'versionPlusFacileDe', 'plusFacileDe', 'entreesDuPlan'] },
    raison: 'MOTEUR §9.35 : un fait (une seule séance, toutes ses séries à 0 rep) ; la décision, la carte « marche d’en dessous », est celle ' +
      'de `planDeSeance` (`marcheDuDessous`) ; l’écran ne fait que donner le fait au plan.' },
  { notion: 'l’exercice quitté à 0 rep pour une version plus facile, et sa dernière séance', pr: 'correctif 23/12/2026',
    module: 'faits.js', fonction: 'departAZero', lecteurs: ['app.js'],
    parAilleurs: { 'app.js': ['entreesDuPlan'] },
    raison: 'MOTEUR §9.35 : un fait lu sur les gestes « marche_routine » ; la décision (« Essayer une rep ») est celle du plan (`Moteur.retourAUneRep`).' },
  { notion: 'les semaines de suite d’un exercice (la série courante, un trou de 2 semaines toléré) — le fait de la variation d’un bloc', pr: '266-U6',
    module: 'faits.js', fonction: 'semainesDeSuite', lecteurs: ['app.js'],
    parAilleurs: { 'app.js': ['variationsDuDossier'] },
    raison: 'MOTEUR §9.22 ter : un fait du calendrier ; la décision (`Generateur.variationsDuBloc`) est au générateur, l’écran ne fait que lui donner le fait.' },
  { notion: 'la dernière hausse du record d’un exercice (la dernière ligne de sa table des records, jamais un maximum estimé)', pr: '266-U6',
    module: 'faits.js', fonction: 'derniereHausseDuRecord', lecteurs: ['app.js'],
    parAilleurs: { 'app.js': ['variationsDuDossier'] },
    raison: 'MOTEUR §9.22 ter : un fait ; lu par la variation d’un accessoire en début de bloc (`Generateur.variationsDuBloc`).' },
  { notion: 'les faits du niveau d’entraînement (les séances terminées, imports compris, et les gros mouvements des 6 dernières semaines : leurs séances, le jour de leur dernière hausse)', pr: '272-U1',
    module: 'faits.js', fonction: 'faitsDuNiveau', lecteurs: ['app.js'],
    parAilleurs: { 'app.js': ['evaluerLeNiveau', 'niveauDeFinDImport'] },
    raison: 'Le niveau d’entraînement monte seul : un fait lu par UNE décision pure (`Profil.niveauCalcule`) ; l’écran ne compte ni séance ni record, il les donne.' },
  { notion: 'les points d’un exercice, un par séance (le max estimé, les reps ou les secondes), pour ses courbes', pr: '206-U1',
    module: 'faits.js', fonction: 'pointsDeLExercice', lecteurs: ['app.js'],
    parAilleurs: { 'app.js': ['rendreExercice', 'sommaireExercices'] },
    raison: 'La courbe de la page d’exercice et les mini-courbes de Progression disent la même série de points : ' +
      'un second assemblage dans l’écran dirait un autre max estimé (Epley, celui des records).' },
  { notion: 'les exercices de « Tes exercices » (charge × reps ; priorités, barre, puis ce qui a le plus progressé)', pr: '206-U1',
    module: 'faits.js', fonction: 'exercicesDeProgression', lecteurs: ['app.js'],
    parAilleurs: { 'app.js': ['sommaireExercices'] },
    raison: 'Progression lit le choix des exercices du faits ; l’écran ne compte aucune séance et ne filtre aucun type.' },
  { notion: 'ce qui a le plus progressé sur les derniers mois (la notion de « Ton année », sur une période glissante)', pr: '220-U1',
    module: 'faits.js', fonction: 'ceQuiAProgresse', lecteurs: ['app.js'],
    parAilleurs: { 'app.js': ['sommaireExercices'] },
    raison: 'Une notion, une fonction : `THBilans…avance` est la seule règle de « ce qui a le plus avancé » ; la 4e ligne de Progression la lit, ne la recopie pas.' },
  { notion: 'les records d’une séance passée (ses séries médaillées)', pr: '58-U1',
    module: 'faits.js', fonction: 'recordsDeLaSeance', lecteurs: [],
    par: ['recordsDeLaFenetre', 'dernierRecord', 'journalDeLaSeance'],
    raison: 'MOTEUR §9.23 : un record est un fait ; le mois et le dernier record lisent les records ' +
      'd’une séance par la même fonction, au même mémo.' },
  { notion: 'les records d’un mois (dans l’ordre des séances)', pr: '58-U1',
    module: 'faits.js', fonction: 'recordsDuMois', lecteurs: ['app.js'],
    parAilleurs: { 'app.js': ['rendreBilans', 'vueDuBilan', 'rendreRecordsDuMois'] },
    raison: 'MOTEUR §9.23 : le bloc Records, le bilan du mois et la liste des records du mois disent ' +
      'le même compte — le jeu les lira là aussi.' },
  { notion: 'le dernier record (la dernière série médaillée)', pr: '58-U1',
    module: 'faits.js', fonction: 'dernierRecord', lecteurs: ['app.js'],
    parAilleurs: { 'app.js': ['rendreProgression'] },
    raison: 'MOTEUR §9.23 : « Le dernier » du bloc Records est un fait, assemblé une fois.' },
  { notion: 'l’historique d’un exercice pendant la séance (sans la séance en cours)', pr: '58-U1',
    module: 'faits.js', fonction: 'historiqueDesRecords', lecteurs: ['app.js'],
    par: ['serieFaceAuPasse'],
    raison: 'MOTEUR §9.23 : la médaille compare une série à l’historique sans la séance en cours, ' +
      'lu une fois par exercice et par état. 245 (D-Q1) : les questions de vraisemblance (`contexteDeVraisemblance`, app.js) le lisent par le même mémo, ' +
      'au lieu de recalculer l’historique à chaque validation.' },
  { notion: 'la séance en cours telle que les records la lisent (ses séries validées)', pr: '58-U1',
    module: 'faits.js', fonction: 'seanceDesRecords', lecteurs: [],
    par: ['serieFaceAuPasse', 'recordsDuJour'],
    raison: 'MOTEUR §9.23 : la médaille et la feuille « Terminer » lisent les mêmes séries validées, ' +
      'dans le même ordre.' },
  { notion: 'les records d’une série de la séance en cours (la médaille)', pr: '58-U1',
    module: 'faits.js', fonction: 'recordsDeLaSerie', lecteurs: [],
    par: ['recordsDuJour', 'journalDuJour'],
    raison: 'MOTEUR §9.23 : la médaille sous une rangée et la feuille « Terminer » lisent le même ' +
      'calcul.' },
  { notion: 'les records du jour (la feuille « Terminer »)', pr: '58-U1',
    module: 'faits.js', fonction: 'recordsDuJour', lecteurs: [],
    par: ['recapDeLaSeance'],
    raison: 'MOTEUR §9.23 : les records d’une séance qu’on termine. 71 : la feuille « Terminer » ne les montre ' +
      'plus ; le récap de fin de séance les lit, avec la phrase de la médaille (ECRAN-SAISIE §7 septies.4 bis).' },
  { notion: 'le récap de fin de séance (tout ce qu’il montre)', pr: '71-U1',
    module: 'faits.js', fonction: 'recapDeLaSeance', lecteurs: ['app.js'],
    parAilleurs: { 'app.js': ['rendreRecap'] },
    raison: 'ECRAN-SAISIE §7 septies.4 bis : les faits du récap en un seul endroit, qui câble ce qui existe ' +
      '(séries, volume, muscles, records, comparaison ; les paris n’y sont plus depuis le 29/11/2026) sans en recopier rien ; l’écran les lit.' },
  { notion: 'le compte des prévisions vérifiées (juste, trop basse, trop haute)', pr: '71-U1',
    module: 'bilan.js', fonction: 'compterParis', lecteurs: ['faits.js', 'moteur.js'],
    parAilleurs: { 'faits.js': ['parisDuCoach'], 'moteur.js': ['bilanDuBloc'] },
    raison: 'MOTEUR §9.22 : une seule boucle compte les paris (71), pour la page du coach et pour le bilan d’un bloc (02/01/2027, ' +
      'deltas/2027-01-02-previsions-verifiees.md) ; ni le récap, ni les bilans de période, ni la story du mois, de la saison ou de l’année n’en portent.' },
  { notion: 'le verdict d’une prévision : reps faites + ce qu’il restait, contre reps prévues + réserve visée', pr: 'correctif 02/01/2027',
    module: 'bilan.js', fonction: 'verdictDePrevision', lecteurs: ['faits.js'],
    par: ['compterParis'],
    parAilleurs: { 'faits.js': ['parisDuCoach'] },
    raison: 'delta du 02/01/2027 : sans l’effort dit, des reps faites ne vérifient rien. Un seul jugement, pour le compte et pour chaque ligne.' },
  { notion: 'le compte du coach, depuis le début, en un seul endroit (la ligne du Profil et sa page)', pr: 'correctif 29/11/2026',
    module: 'faits.js', fonction: 'parisDuCoach', lecteurs: ['app.js'],
    parAilleurs: { 'app.js': ['ligneParisDuCoach', 'ouvrirParisDuCoach'] },
    raison: '29/11/2026 : le compte du coach quitte le récap, le mois, la saison et l’année ; l’écran lit `faits.parisDuCoach` ' +
      '(qui passe par `Bilan.compterParis`, donc `Bilan.compteLe`) et ne calcule rien.' },
  { notion: 'un pari de Décharge ou de jour sans ne se compte pas', pr: 'correctif 13/11/2026',
    module: 'bilan.js', fonction: 'compteLe', lecteurs: ['faits.js'],
    par: ['verdictDePrevision'],
    parAilleurs: { 'faits.js': ['premierPariDuCompte'] },
    raison: 'MOTEUR §9.46 : un pari de Décharge (`fondement.allegee`) est tenu par construction ; il est lu (`parisRatesALaSuite`) ' +
      'mais jamais compté. Un seul prédicat, à la lecture seulement : rien n’est supprimé ni écrit.' },
  { notion: 'la comparaison du volume à un objet connu (« à peu près un tricératops »)', pr: '71-U1',
    module: 'bilan.js', fonction: 'comparaison', lecteurs: ['bilans.js'],
    par: ['phraseComparaison'],
    raison: 'ECRAN-SAISIE §7 septies.4 bis : la table des objets et le choix par l’empreinte de la ' +
      'séance vivent à un seul endroit (`comparaison71.py` est la référence).' },
  { notion: 'la semaine affichée (ses jours, séances, séries, bilan, zones)', pr: '58-U1',
    module: 'faits.js', fonction: 'semaineDe', lecteurs: ['app.js'],
    parAilleurs: { 'app.js': ['semaineCourante'] },
    raison: 'UN-SEUL-FIL : Séances, Progression et la vue Volume lisent la même semaine ; l’écran ne ' +
      'retient que le lundi affiché.' },
  { notion: 'le volume d’une fenêtre de jours (le radar de Volume : séries, bilan, zones)', pr: '222-U1',
    module: 'faits.js', fonction: 'fenetreDe', lecteurs: ['app.js'],
    parAilleurs: { 'app.js': ['rendreRadar'] },
    raison: '222 — UN-SEUL-FIL : le radar lit le même calcul que la semaine affichée (`volumeDe`), pas `local.*` découpé à la main.' },
  { notion: 'les exercices faits et la date de leur dernière séance', pr: '58-U1',
    module: 'faits.js', fonction: 'datesDesExercices', lecteurs: ['app.js'],
    par: ['compterExercices'],
    parAilleurs: { 'app.js': ['rendreMesExercices'] },
    raison: 'PR 6 : « fait » a une définition (`exercicesFaits`) ; sa date et son compte s’assemblent ' +
      'une fois, avec leur oubli explicite.' },
  // ── 126 — LA RECHERCHE D'EXERCICE (ECRAN-SAISIE §7 quindecies.11) : ses faits dans le module des faits ──
  { notion: 'les exercices faits de chaque séance (la base des faits de la recherche d’exercice)', pr: '126-U1',
    module: 'faits.js', fonction: 'exercicesFaitsParSeance', lecteurs: [],
    par: ['seancesParExercice', 'exercicesDeLaRoutine', 'exercicesRecents'],
    raison: 'ECRAN-SAISIE §7 quindecies.11 : « déjà fait », sa fréquence dans une routine, les récents et les plus faits ' +
      'lisent un seul balayage, gardé par la clé « séances | séries », sur la définition unique (`exercicesFaits`).' },
  { notion: 'le nombre de séances où chaque exercice est fait (« le plus fait d’abord » de la recherche)', pr: '126-U1',
    module: 'faits.js', fonction: 'seancesParExercice', lecteurs: ['app.js'],
    parAilleurs: { 'app.js': ['optionsDuCatalogue'] },
    raison: 'ECRAN-SAISIE §7 quindecies.11 (critère 4) : un nombre de séances, toute l’histoire, pas une date ; ' +
      'la recherche, ses suggestions et « Les plus proches » le lisent ici.' },
  { notion: 'les exercices faits dans les séances passées d’une routine, le plus fréquent d’abord (« Souvent avec cette séance »)', pr: '126-U1',
    module: 'faits.js', fonction: 'exercicesDeLaRoutine', lecteurs: ['app.js'],
    parAilleurs: { 'app.js': ['contexteCatalogue'] },
    raison: 'ECRAN-SAISIE §7 quindecies.11 : le champ vide d’une séance partie d’une routine (`sessions.routine_id`).' },
  { notion: 'les derniers exercices faits et les plus faits sur 3 mois (« Récents », « Les plus faits »)', pr: '126-U1',
    module: 'faits.js', fonction: 'exercicesRecents', lecteurs: ['app.js'],
    parAilleurs: { 'app.js': ['contexteCatalogue'] },
    raison: 'ECRAN-SAISIE §7 quindecies.11 : le champ vide d’une séance libre.' },
  { notion: 'le compte des exercices faits (le profil)', pr: '58-U1',
    module: 'faits.js', fonction: 'compterExercices', lecteurs: ['app.js'],
    parAilleurs: { 'app.js': ['construireVueDuProfil'] },   // Navigation PR 2 : la vue entière du Profil se construit là, les deux écrans la lisent
    raison: 'PR 6 : le profil dit « N déjà faits » par le même balayage que Mes exercices.' },
  // ── 58-2 — LE JOURNAL DES RECORDS (MOTEUR §9.23, `v2_061`, `v2_062`) ──────
  // Le journal ne calcule rien : ses lignes sortent des deux fonctions des
  // records d'une séance, et il se LIT ici, nulle part ailleurs. Il s'écrit
  // par la file seule (garde « un seul écrivain », plus bas).
  { notion: 'les lignes du journal de la séance qu’on termine ou qu’on corrige', pr: '58-U2',
    module: 'faits.js', fonction: 'journalDuJour', lecteurs: ['app.js'],
    parAilleurs: { 'app.js': ['ecrireJournalDeSeance'] },
    raison: 'MOTEUR §9.23 (58-2) : le journal garde ce que la feuille « Terminer » affiche — la même ' +
      'fonction (`recordsDeLaSerie`), aucun recalcul à part, à « Terminer » comme en Édition.' },
  { notion: 'les lignes du journal d’une séance passée (le remplissage de l’historique)', pr: '58-U2',
    module: 'faits.js', fonction: 'journalDeLaSeance', lecteurs: ['app.js'],
    parAilleurs: { 'app.js': ['remplirJournal'] },
    raison: 'MOTEUR §9.23 (58-2) : l’historique se remplit une fois, avec la fonction des records ' +
      'd’une séance passée — celle du bilan et du dernier record.' },
  { notion: 'la lecture du journal des records (le jeu, plus tard le social)', pr: '58-U2',
    module: 'faits.js', fonction: 'recordsDuJournal', lecteurs: [],
    raison: 'MOTEUR §9.23 (58-2) : les lecteurs lisent le journal, jamais un recalcul — et le lisent ' +
      'ici. Aucun écran ne le lit encore : le jeu viendra.' },
  // ── 87 — LE SOCIAL (SOCIAL-V1) : il lit les médailles dans le module des faits, il ne les recompte pas ──
  { notion: 'les médailles d’une séance d’une autre personne (une par série médaillée, sur les lignes de `social_records_seance`)', pr: '87-U1',
    module: 'faits.js', fonction: 'medaillesDuSocial', lecteurs: ['app.js'],
    raison: 'SOCIAL-V1 : le fil et le profil d’une personne montrent ses médailles ; la règle de la médaille (une par ' +
      'série, les types dans l’ordre de la phrase) est celle de `recordsDeLaSeance` et du journal, écrite une fois ici.' },
  // ── 89 — LE SOCIAL, ÉTAGE 2 : mes séries comptées dans le module des faits ; le DOTS dans un seul module ──
  { notion: 'mes séries comptées pour le social (travail, charge > 0, reps > 0 : la forme des fonctions de v2_079)', pr: '89-U1',
    module: 'faits.js', fonction: 'seriesComptees', lecteurs: ['app.js'],
    raison: 'SOCIAL-V1 « Étage 2 » : mes chiffres et ceux d’un ami passent par les mêmes fonctions de `social.js` ; ' +
      'les miens sortent d’ici, sur la règle de `Bilan.volumeDetail` et des fonctions de la base.' },
  { notion: 'mon carnet partagé (mes séries de travail datées, sans mes séances privées : la forme de `social_series_communes`)', pr: 'correctif 23/12/2026',
    module: 'faits.js', fonction: 'carnetPartage', lecteurs: ['app.js'],
    parAilleurs: { 'app.js': ['chargerComparaison'] },
    raison: '« Sur ses traces » : mon carnet et celui d’un ami passent par les mêmes fonctions de `traces.js` ; le mien sort d’ici, sur la même règle que la base.' },
  { notion: 'la salle qu’un texte désigne (l’annuaire, « chez moi », sinon le texte replié)', pr: 'correctif 24/12/2026',
    module: 'salles.js', fonction: 'identite', lecteurs: ['autre-machine.js', 'faits.js'],
    parAilleurs: { 'autre-machine.js': ['salleHabituelle', 'question'], 'faits.js': ['lectureDesInsolites'] },
    raison: 'L’annuaire des salles : deux textes désignent la même salle par cette seule fonction ; plus aucune comparaison de textes de salle ailleurs. ' +
      'Succès insolites (24/12/2026) : « Double vie » compare des salles, jamais des noms tapés.' },
  { notion: 'le même niveau de deux carnets, et la suite de celui qui y est passé le premier', pr: 'correctif 23/12/2026',
    module: 'traces.js', fonction: 'exercicesADemander', lecteurs: ['app.js'],
    parAilleurs: { 'app.js': ['chargerComparaison'] },
    raison: '« Sur ses traces » : ce qui se compare (barre, haltères, poids du corps, échelles ; ni machine ni poulie) est décidé une fois, pour la demande comme pour le calcul.' },
  // ── 90 — LA GUILDE : mes nombres (séances prévues, records sans dépasser la charge proposée) dans le module des faits ──
  { notion: 'les records qui comptent pour la guilde (six types ; sans pari relié, ou à la charge proposée ou en dessous)', pr: '90-U1',
    module: 'faits.js', fonction: 'recordsSansDepasser', lecteurs: [],
    par: ['scoresDeGuilde'],
    raison: 'SOCIAL-V1 « Guilde » : le classement Progression et le défi des records lisent la même règle, décidée le 14/10/2026 ' +
      '(un record sans proposition compte ; avec une proposition, à sa charge ou en dessous).' },
  { notion: 'mes nombres de guilde (séances de la semaine et prévues, records, exercices du mois)', pr: '90-U1',
    module: 'faits.js', fonction: 'scoresDeGuilde', lecteurs: ['app.js'],
    raison: 'SOCIAL-V1 « Guilde » : calculés sur l’appareil, publiés tels quels (`guilde_scores`) ; les séances prévues lisent ' +
      '`habitudes` quand le profil n’en déclare pas, sans la recopier.' },
  { notion: 'le score DOTS (la force à poids de corps égal, par sexe)', pr: '89-U1',
    module: 'social.js', fonction: 'scoreDots', lecteurs: [],
    par: ['scoresAPublier'],
    raison: 'SOCIAL-V1 « Étage 2 » : « Entre amis » et « Se comparer » classent à poids de corps égal ; le score se ' +
      'calcule sur l’appareil (le poids n’en sort jamais), par une seule fonction.' },
  { notion: 'le poids flouté (la pesée + un décalage secret, arrondie à la dizaine : le seul poids d’un score publié)', pr: 'correctif 16/10/2026',
    module: 'social.js', fonction: 'poidsFloute', lecteurs: ['app.js'],
    parAilleurs: { 'app.js': ['publierScoresForce'] },
    par: ['scoresAPublier'],
    raison: 'audit du 16/10/2026 (P0) : « aucun mutuel ne peut déduire le poids de corps à mieux que ±5 kg » — un ' +
      'score sur la pesée, à côté d’une charge vue dans les séances, la redonnait au centième. Le même poids rond, ' +
      'publié par `publierScoresForce`, sert à la base pour le tonnage à poids de corps (v2_165) : une seule source.' },
  // ── 60-2a — LE QUESTIONNAIRE DU COACH MONTRE, IL NE DEMANDE PAS ───────────
  { notion: 'ce que les séances savent de la personne (historique, rythme, durée habituelle, maximums, autres activités)', pr: '60-U1',
    module: 'faits.js', fonction: 'ceQueJeSais', lecteurs: ['app.js'],
    parAilleurs: { 'app.js': ['actualiserFaitsDuQuestionnaire', 'dureeHabituelleDesSeances'] },
    raison: 'QUESTIONNAIRE-COACH-V2 §1.2 : rien de ce que les séries savent n’est demandé, c’est montré — ' +
      'l’écran « Ce que je sais » et la durée habituelle de l’écran « Temps » lisent ce fait, aucun ne recompte.' },
  // ── 60-2a — « JUSTE UN CARNET » SE TAIT PARTOUT, D'UNE SEULE VOIX ─────────
  { notion: 'la fourchette de reps d’une consigne (23/12/2026 : l’étiquette et la puce d’intention disaient deux fourchettes au poids du corps)', pr: 'correctif 23/12/2026',
    module: 'moteur.js', fonction: 'fourchetteDeReps', lecteurs: ['app.js'],
    raison: 'les bornes du poids du corps quand la consigne en porte, sinon celles de sa zone : `etiquetteZone` et la puce de la tête lisent la même.' },
  { notion: 'le silence du coach au profil (« Juste un carnet », MOTEUR I13 : le plan, la semaine allégée annoncée, le badge et la carte de fin de bloc)', pr: '60-U2',
    module: 'moteur.js', fonction: 'coachSeTait', lecteurs: ['plan.js', 'app.js', 'profil.js', 'comment-decide.js', 'questionnaire.js'],
    parAilleurs: { 'plan.js': ['planDeSeance', 'verifierSilenceDuProgramme'],
                   'questionnaire.js': ['questionManque'],   // 24/12/2026 : en « Juste un carnet », seule une question marquée `carnet` se repose
                   'comment-decide.js': ['page'],   // « Comment ton coach décide » dit que le coach se tait
                   'profil.js': ['repriseAProposer'],   // Q64 : « On repart en douceur ? » ne se demande jamais en « Juste un carnet »
                   'app.js': ['semaineAllegeeEnCours', 'programmeDuDossierCalcule', 'rendreBandeauPhase', 'accueilDesQuestions'] },
    // La forme écrite à la main, hors du moteur : l'intention du PROFIL comparée à
    // « entretien » (`profil.intention === 'entretien'`), ou `intentionDe` appelée
    // avec le profil seul (`intentionDe(profil && profil.intention, null)`).
    interditAilleurs: { motif: /\bprofil\s*(?:&&\s*profil\s*)?\.\s*intention\s*[!=]==?\s*(['"])entretien\1|\bintentionDe\s*\(\s*profil\b[^()]*,\s*null\s*\)/,
      raison: 'le silence du coach au profil se lit par `Moteur.coachSeTait`, jamais par un second test de `intention` écrit à la main' },
    raison: 'MOTEUR I13 (précisé le 07/10/2026, 60-2a) : au profil « Juste un carnet », le plan, la semaine ' +
      'allégée annoncée sur une routine, le badge de bloc et la carte de fin de bloc lisent le MÊME fait. ' +
      'Le badge et la carte vivent hors de `planDeSeance` : un second test de l’intention les aurait fait diverger.' },
  { notion: 'la préparation des champs d’une réponse du profil (objectif daté, phase datée, année, priorités, « fait »)', pr: '60-U3',
    module: 'profil.js', fonction: 'preparerChamps', lecteurs: ['questionnaire.js', 'app.js'],
    parAilleurs: { 'questionnaire.js': ['champsDeLEcran'], 'app.js': ['ecrireReponse'] },
    raison: 'QUESTIONNAIRE-COACH-V2 §6 : le questionnaire (un écran à la fois) et le Profil (une ligne à la ' +
      'fois) écrivent la même chose — `objectif_depuis` suit un objectif qui change, une réponse inchangée ' +
      'n’écrit rien. Deux préparations auraient fini par dater différemment.' },
  // ── 60-2b — LES LECTEURS DE L'OBJECTIF ────────────────────────────────────
  { notion: 'la zone proposée pour le premier bloc d’un programme (elle suit l’objectif, MOTEUR §9.22)', pr: '60-U4',
    module: 'moteur.js', fonction: 'zoneDuPremierBloc', lecteurs: ['app.js'],
    parAilleurs: { 'app.js': ['ouvrirProgramme', 'carteCyclesDuProfil'] },
    raison: 'MOTEUR §9.22 (60-2b) : Force et Les deux proposent Lourd, le reste Mix. `ouvrirProgramme` écrivait ' +
      'Mix d’office ; la règle vit dans le moteur, l’écran ne la recopie pas.' },
  { notion: 'les exercices que le bloc changera vraiment (une zone écrite dans la routine les en sort)', pr: 'correctif 24/12/2026',
    module: 'moteur.js', fonction: 'exercicesQueLeBlocChange', lecteurs: ['app.js'],
    parAilleurs: { 'app.js': ['carteCyclesDuProfil', 'blocChange'] },
    raison: 'delta 2026-12-24-cycle-des-la-creation : la carte ne promet un bloc que sur les barres où il agit.' },
  { notion: 'les séances récentes d’un exercice et leur étendue (l’historique qui ouvre la carte « Passer en cycles »)', pr: 'correctif 24/12/2026',
    module: 'faits.js', fonction: 'seancesRecentesDe', lecteurs: ['app.js'],
    parAilleurs: { 'app.js': ['carteCyclesDuProfil'] },
    raison: 'un fait ; les seuils sont au générateur (`Generateur.carteCycles`).' },
  { notion: 'à qui le coach ne propose jamais de passer en Lourd', pr: 'correctif 24/12/2026',
    module: 'moteur.js', fonction: 'versLourdInterdit', lecteurs: ['plan.js', 'app.js'],
    parAilleurs: { 'app.js': ['carteCyclesDuProfil'] },
    raison: 'I291 : la carte propose un bloc Lourd, elle lit la même interdiction que les cartes du schéma.' },
  { notion: 'l’objectif gelé de la séance (lu une fois, avec la phase ; entre dans le fondement des paris, I40)', pr: '60-U5',
    module: 'profil.js', fonction: 'objectifGele', lecteurs: ['app.js'],
    parAilleurs: { 'app.js': ['objectifDeLaSeance'] },
    raison: 'MOTEUR §9.16 (60-2b) : jumeau de la phase gelée. Lu en direct, un changement d’objectif dans Profil ' +
      'en pleine séance ferait dériver les paris d’une même séance (I40) ; `null` est une valeur, pas une absence.' },
  { notion: 'les priorités gelées de la séance (lues une fois, avec la phase ; décident la place d’un muscle prioritaire)', pr: '60-U6',
    module: 'profil.js', fonction: 'prioritesGelees', lecteurs: ['app.js'],
    parAilleurs: { 'app.js': ['prioritesDeLaSeance'] },
    raison: 'MOTEUR §14.6 (60-2b) : jumelle de la phase gelée. Lues en direct, cocher une priorité dans Profil en ' +
      'pleine séance ferait apparaître ou disparaître une carte de série de plus (I12 : le mémo du plan ne voit pas le profil).' },
  { notion: 'le rappel de phase (une phase déclarée dont la dernière réponse date de 42 jours ou plus)', pr: '60-U7',
    module: 'profil.js', fonction: 'rappelDePhase', lecteurs: ['app.js'],
    parAilleurs: { 'app.js': ['rendreBandeauPhase'] },
    raison: 'MOTEUR §9.16 (60-2b) : le seuil des 42 jours et le choix de la date (`phase_confirmee_le`, sinon ' +
      '`phase_depuis`) vivent dans une règle pure ; le bandeau de Saisie la lit, il ne recalcule pas l’âge d’une phase.' },
  { notion: 'ce que la réponse « temps » déclenche sur une routine (la carte d’office pour « moins », l’ambre pour « varie »)', pr: '60-U8',
    module: 'moteur.js', fonction: 'reponseDeTemps', lecteurs: ['app.js'],
    parAilleurs: { 'app.js': ['tempsDeLaRoutine'] },
    raison: 'MOTEUR §9.18 (60-2b) : la condition (durée visée déclarée, estimation au-dessus, pas de carnet) et ce que chaque ' +
      'réponse en fait vivent dans le moteur ; `tempsDeLaRoutine` la lit, ni l’écran ni la rangée ne comparent une durée à la main.' },
  // ── 60-3 — LE PROGRAMME DÉDUIT (QUESTIONNAIRE-COACH-V2 §5) ────────────────
  { notion: 'les séances qui reviennent (la règle du programme déduit : fenêtre, signature, regroupement, médianes, nom, récence)', pr: '60-U9',
    module: 'routines.js', fonction: 'seancesQuiReviennent', lecteurs: ['faits.js'],
    parAilleurs: { 'faits.js': ['programmeDeduit'] },
    raison: 'QUESTIONNAIRE-COACH-V2 §5 (60-3) : le portage de `deduire()` (`deduit60b.py`), prouvé par ses cas. ' +
      'Une seule règle : l’écran 8 et la ligne de Routines ouvrent la même feuille, sur les mêmes routines.' },
  // 66C — la signature, extraite de `seancesQuiReviennent` : le déduit et les habitudes la lisent, aucun ne la recopie.
  { notion: 'la signature d’une séance du programme déduit (au moins deux exercices en charge × reps ou en reps, une série de travail ou d’échec)', pr: '66-U3',
    module: 'routines.js', fonction: 'signatureDeSeance', lecteurs: ['faits.js'],
    par: ['seancesQuiReviennent'],
    parAilleurs: { 'faits.js': ['habitudes'] },
    raison: 'QUESTIONNAIRE-COACH-V2 §5 quater.2 (66C) : une séance compte pour les habitudes comme pour le programme ' +
      'déduit, par la même définition ; deux copies auraient fini par compter deux séances différentes.' },
  { notion: 'les faits du programme déduit (les séances, leur titre, leurs séries, la mesure de chaque exercice)', pr: '60-U9',
    module: 'faits.js', fonction: 'programmeDeduit', lecteurs: ['app.js'],
    parAilleurs: { 'app.js': ['ouvrirSeancesQuiReviennent'] },
    raison: 'UN-SEUL-FIL (60-3) : la règle reçoit ses faits du module des faits, le groupement du bilan ; ' +
      'un écran qui assemblerait ses séances à part pourrait en oublier une.' },
  { notion: 'la structure d’une routine déduite (celle de « En faire une routine »)', pr: '60-U9',
    module: 'routines.js', fonction: 'routineDeduite', lecteurs: ['app.js'],
    parAilleurs: { 'app.js': ['creerDansUnDossier'] },
    raison: 'ECRAN-SAISIE §7 quindecies.7 (60-3) : chaque routine cochée devient la structure de « En faire une ' +
      'routine » — les mêmes blocs, les mêmes repos et leur origine, jamais une charge. Pas une seconde règle des repos.' },
  // ── 60-3 — « REMPLACER » DANS L'ÉDITEUR (ECRAN-SAISIE §7 quindecies.8) ───
  { notion: 'le remplaçant d’un exercice de routine (à sa place, son groupe, ses séries, sans la charge de départ)', pr: '60-U10',
    module: 'routines.js', fonction: 'exerciceRemplace', lecteurs: ['app.js'],
    parAilleurs: { 'app.js': ['remplacerDansLEditeur', 'remplacerAuPlafond'] },
    raison: 'ES §7 quindecies.8 (60-3) : le frère et le catalogue remplacent par la même fonction — même rang, même ' +
      'superset (§7 decies), mêmes séries et repos, la charge de départ retirée (MOTEUR §9.21). 113 (MOTEUR §10 bis) : ' +
      '« Changer d’exercice », au plafond de la salle, remplace dans la routine de la séance par le même geste.' },
  // ── 60-3b — LE PSEUDO TRAVERSE LA CONFIRMATION D'E-MAIL (ECRAN-PROFIL §3.1) ─
  { notion: 'le pseudo posé à la création de la ligne de profil (celui de la page, sinon celui des données du compte)', pr: '60-U11',
    module: 'profil.js', fonction: 'pseudoDeLInscription', lecteurs: ['app.js'],
    parAilleurs: { 'app.js': ['chargerProfil'] },
    raison: 'ECRAN-PROFIL §3.1 (60-3b) : le lien de confirmation s’ouvre souvent dans une autre page, où la mémoire ' +
      'de l’inscription n’existe plus. UN SEUL ENDROIT choisit — et valide : les données d’un compte sont modifiables ' +
      'par son propriétaire, un pseudo qui n’en est pas un est ignoré.' },
  { notion: 'la ligne « Pseudo » du Profil (et sa phrase « pris entre-temps »)', pr: '60-U11',
    module: 'profil.js', fonction: 'lignePseudo', lecteurs: ['app.js'],
    parAilleurs: { 'app.js': ['construireVueDuProfil'] },
    raison: 'ECRAN-PROFIL §3.1 (60-3b) : la phrase « Ce pseudo vient d’être pris » se dit tant qu’aucun pseudo n’est ' +
      'posé ; elle vit avec la ligne, l’écran ne la compose pas.' },
  // ── 60-4 — LE PROGRAMME CONSTRUIT (QUESTIONNAIRE-COACH-V2 §5 bis) ─────────
  { notion: 'la fenêtre de la personne (les 84 jours qui finissent à SA dernière séance, pas aujourd’hui)', pr: '60-U12',
    module: 'routines.js', fonction: 'fenetreDeLaPersonne', lecteurs: ['faits.js'],
    par: ['seancesQuiReviennent'],
    raison: 'QUESTIONNAIRE-COACH-V2 §5 (60-3) : le programme déduit et l’historique du programme construit (60-4) ' +
      'lisent la MÊME fenêtre ; deux fenêtres écrites à la main finiraient par ne plus se recouvrir.' },
  { notion: 'l’historique du programme construit (par exercice, le nombre de séances de travail sur la fenêtre de la personne)', pr: '60-U12',
    module: 'faits.js', fonction: 'historiqueDesExercices', lecteurs: ['app.js'],
    parAilleurs: { 'app.js': ['entreeDuProgramme'] },
    raison: 'QUESTIONNAIRE-COACH-V2 §5 bis (60-4) : le générateur ordonne ses candidats par ce que la personne fait ' +
      'le plus ; le fait vit dans le module des faits (58-1) et le générateur le REÇOIT, il ne relit pas les séances.' },
  { notion: 'les exercices écartés en fin de liste (le catalogue, les frères de « Machine prise » et de « Remplacer »)', pr: '60-U14',
    module: 'profil.js', fonction: 'ecartesALaFin', lecteurs: ['app.js'],
    parAilleurs: { 'app.js': ['freresDe'] },
    raison: 'ECRAN-SAISIE §7 quindecies.9 (60-4) : un exercice écarté passe en fin de liste, jamais caché, avec la mention ' +
      '« écarté » — la règle « range, ne cache jamais » du matériel, composée, pas un second tri : le catalogue passe par ' +
      '`Routines.chercher`, les frères par `freresDe`.' },
  { notion: 'la carte « Passer en cycles » (Force ou Les deux, 21 jours, 6 séances du dossier, une seule fois)', pr: '60-U15',
    module: 'generateur.js', fonction: 'carteCycles', lecteurs: ['app.js'],
    parAilleurs: { 'app.js': ['carteCyclesDuProfil'] },
    raison: 'MOTEUR §9.22 (60-4) : les seuils (21 jours, 6 séances), l’objectif et les silences se décident une fois, dans le ' +
      'générateur ; la carte de Saisie lit son verdict, comme le rappel de phase lit `rappelDePhase`.' },
  { notion: 'les séances faites depuis les routines d’un dossier (le compte de la carte « Passer en cycles »)', pr: '60-U15',
    module: 'faits.js', fonction: 'seancesDesRoutines', lecteurs: ['app.js'],
    parAilleurs: { 'app.js': ['carteCyclesDuProfil'] },
    raison: 'UN-SEUL-FIL (60-4) : l’appartenance d’une séance à un dossier se lit sur `routine_id`, dans le module des faits ; ' +
      'un écran qui compterait à part pourrait compter une séance importée ou une séance d’avant la création.' },
  { notion: 'les jours calendaires écoulés depuis la création du programme construit', pr: '60-U15',
    module: 'profil.js', fonction: 'joursDepuis', lecteurs: ['app.js', 'generateur.js', 'faits.js'],
    parAilleurs: { 'app.js': ['carteCyclesDuProfil'], 'faits.js': ['seancesRecentesDe'] },
    raison: 'MOTEUR §9.22 (60-4) : 21 jours CALENDAIRES (le changement d’heure ne les change pas), la même arithmétique que ' +
      'le rappel de phase (`jourCalendaire`) — pas une soustraction de millisecondes à l’écran. 66A : « pas encore ' +
      'dépassé » (§5 ter.3, un record d’au moins 12 mois) se compte de même.' },
  { notion: 'la déclaration « J’ai moins de temps en ce moment » (`temps_reponse = moins`)', pr: 'correctif 27/11/2026',
    module: 'moteur.js', fonction: 'disaitMoinsDeTemps', lecteurs: ['deraille.js', 'plan.js'],
    raison: 'MOTEUR §9.18 et §9.24 (27/11/2026, décision 77) : une seule lecture de la réponse. `reponseDeTemps` ouvre la carte de ' +
      '« J’ai peu de temps » ; la semaine qui déraille n’ajoute rien (ni « Répartir » ni « Ajouter ») ; la recherche de charge ne propose pas « Un essai de plus » (24/12/2026). Aucun littéral « moins » ailleurs.' },
  { notion: 'la déclaration « C’est mon maximum » (`temps_reponse = max`)', pr: 'correctif 30/12/2026',
    module: 'moteur.js', fonction: 'disaitSonMaximumDeTemps', lecteurs: ['app.js', 'plan.js'],
    parAilleurs: { 'app.js': ['faitsDuSport'] },
    raison: 'Une seule lecture de la réponse : « Mon sport principal » n’allonge pas une séance au-delà du temps que la personne ne peut pas dépasser (delta 2026-12-30-mon-plus-gros-jour).' },
  { notion: 'le temps déclaré qu’un programme peut remplir (« J’ai de la marge » compris ; muet quand le coach se tait)', pr: 'correctif 23/12/2026',
    module: 'moteur.js', fonction: 'dureeARemplir', lecteurs: ['app.js'],
    par: ['cibleDuProgramme'],
    parAilleurs: { 'app.js': ['ctxDeConstruction'] },
    raison: '« J’ai de la marge » ne donne aucune cible au raccourci, mais la durée déclarée reste le temps à remplir : une fonction, lue par la chaîne de construction.' },
  { notion: 'la durée que le programme construit doit tenir (la durée déclarée, avec « C’est mon maximum », « Moins en ce moment » ou « Ça varie »)', pr: '60-U13',
    module: 'moteur.js', fonction: 'cibleDuProgramme', lecteurs: ['app.js'],
    // 66D : lue une fois (`cibleDuProgrammeConstruit`) par le raccourci et par les supersets (`assemblerLeProgramme`).
    parAilleurs: { 'app.js': ['cibleDuProgrammeConstruit'] },
    raison: 'MOTEUR §9.18 (G8, 60-4) : quelles réponses de temps font raccourcir le programme, et à quelle durée, se décide ' +
      'une fois dans le moteur ; l’app lit le résultat et passe par `raccourcirRoutine`, elle ne teste pas `temps_reponse`.' },
  // ── 64A — LE JEU (JEU-V1) : il lit les faits, le coach ne le lit jamais ───
  { notion: 'les faits du jeu (séances, séries de travail, catalogue, journal, maximums des barres, exercices faits)', pr: '64-U1',
    module: 'faits.js', fonction: 'faitsDuJeu', lecteurs: ['app.js'],
    raison: 'JEU-V1 §8 (64A) : le jeu lit les faits, il ne les recompte pas — son entrée s’assemble une fois, dans le ' +
      'module des faits, avec les fonctions qu’il a déjà (le journal, les maximums, les exercices faits). 64B : l’écran ' +
      'du jeu (`app.js`) l’assemble pour l’onglet et, avec la séance en cours, pour la feuille « Terminer ».' },
  { notion: 'l’état du jeu (série et gels, muscles, XP, niveau, succès, titres, cadres, le plus proche)', pr: '64-U1',
    module: 'jeu.js', fonction: 'etatDuJeu', lecteurs: ['app.js'],
    raison: 'JEU-V1 (64A) : un seul calcul du jeu, pur, depuis l’historique ; aucun écran ne le refait. 64B : `app.js` ' +
      'le calcule (avec sa mémoire) pour l’onglet Jeu, le Profil et la feuille « Terminer » ; le rendu reçoit l’état.' },
  // ── 64B — LES ÉCRANS DU JEU (JEU-V1 §9) : un écran ne refait ni la vitrine, ni l'apport, ni « le plus proche » ──
  // `motif` : l'APPEL seulement — `vue.vitrine`, `jeu.apport`, `vue.jauges` sont des champs que le rendu lit.
  { notion: 'la description d’un succès (catégorie, palier, rareté, points)', pr: '64-U2',
    module: 'jeu.js', fonction: 'descriptionDuSucces', lecteurs: ['app.js'], motif: /\.\s*descriptionDuSucces\s*\(/g,
    raison: 'JEU-V1 §9.5 : tirée des tables du module ; l’écran nomme un succès (vitrine, feuille) sans recopier les paliers.' },
  { notion: 'la vitrine (trois succès, les plus rares, à égalité le plus tard)', pr: '64-U2',
    module: 'jeu.js', fonction: 'vitrine', lecteurs: ['app.js'], motif: /\.\s*vitrine\s*\(/g,
    raison: 'JEU-V1 §9.3 : la vitrine est automatique ; un écran qui la referait pourrait en choisir d’autres.' },
  { notion: 'l’apport d’une séance (XP, niveau, muscles qui montent, succès gagnés, points)', pr: '64-U2',
    module: 'jeu.js', fonction: 'apport', lecteurs: ['app.js'], motif: /\.\s*apport\s*\(/g,
    raison: 'JEU-V1 §9.4 : la feuille « Terminer » compare deux états du jeu par le module, jamais à la main.' },
  { notion: 'le plus proche (les trois plus grands `fait`)', pr: '64-U2',
    module: 'jeu.js', fonction: 'lesPlusProches', lecteurs: ['app.js'], motif: /\.\s*lesPlusProches\s*\(/g,
    raison: 'JEU-V1 §9.2 : un écran qui prendrait les trois premiers de la liste dirait autre chose que le jeu.' },
  { notion: 'les succès par catégorie (obtenus, total, prochain)', pr: '64-U2',
    module: 'jeu.js', fonction: 'parCategorie', lecteurs: ['app.js'], motif: /\.\s*parCategorie\s*\(/g,
    raison: 'JEU-V1 §9.2 : les totaux viennent des tables du module (la randonnée compte la grande sortie).' },
  { notion: 'les titres et les cadres détaillés (obtenus, affiché, le muscle le plus bas)', pr: '64-U2',
    module: 'jeu.js', fonction: 'titresEtCadresDetailles', lecteurs: ['app.js'], motif: /\.\s*titresEtCadresDetailles\s*\(/g,
    raison: 'JEU-V1 §9.2 : Succès et Déblocages lisent le jeu, ils ne recomptent pas les titres.' },
  { notion: 'les jauges (la part faite du niveau en cours)', pr: '64-U2',
    module: 'jeu.js', fonction: 'jauges', lecteurs: ['app.js'], motif: /\.\s*jauges\s*\(/g,
    raison: 'JEU-V1 §9.2 : le coût d’un niveau reste dans le module ; l’écran ne le recalcule pas.' },
  { notion: 'les tables du jeu, en lecture (paliers, raretés, titres, cadres)', pr: '64-U2',
    module: 'jeu.js', fonction: 'tables', lecteurs: ['app.js'], motif: /\bJeu\s*\.\s*tables\s*\(/g,
    raison: 'JEU-V1 §9.5 : une copie des tables du module — les vues disent les conditions sans les recopier.' },
  { notion: 'le jeu allumé (`profiles.jeu_actif`, absent = allumé)', pr: '64-U2',
    module: 'profil.js', fonction: 'jeuActif', lecteurs: ['app.js'],
    raison: 'JEU-V1 §9.1 : l’onglet, le Profil, la feuille et la garde des routes lisent le même fait ; un second test ' +
      'de `jeu_actif === false` écrit à la main dirait autre chose au premier démarrage (colonne absente).' },
  // ── 66A — LE COACH RELIT TA SEMAINE (QUESTIONNAIRE-COACH-V2 §5 ter) ───────
  { notion: 'le fait des barres du bilan (record, série récente, semaines, séries lourdes, variantes à la barre)', pr: '66-U1',
    module: 'faits.js', fonction: 'barresDuBilan', lecteurs: ['app.js'],
    parAilleurs: { 'app.js': ['entreeDeRelecture'] },
    raison: 'QUESTIONNAIRE-COACH-V2 §5 ter.2 (66A) : la relecture de la semaine REÇOIT ce fait, elle ne relit pas les ' +
      'séances ; le record est celui de la page de l’exercice (`recordsDeLExercice(...).lourde`). 66B : l’écran ' +
      '(`app.js`, `entreeDeRelecture`) l’assemble dans l’entrée, sans le recompter.' },
  // ── 75 — « TON PARCOURS » (ECRAN-SAISIE §7 bis.14 ter) : un calcul pur, assemblé par les faits, lu par l'écran ──
  { notion: '« Ton parcours » (les verdicts des exercices et des groupes, le relais, les rapports, le levier, les courbes, la phrase)', pr: '75-U1',
    module: 'parcours.js', fonction: 'parcours', lecteurs: ['faits.js'],
    motif: /\b(?:TH)?Parcours\s*\.\s*parcours\s*\(/g,
    parAilleurs: { 'faits.js': ['parcoursDe'] },
    raison: 'ECRAN-SAISIE §7 bis.14 ter (75) : une règle fixe, testée contre `parcours75.py` ; seul le module des faits ' +
      'l’appelle, sur l’entrée qu’il assemble — aucun écran ne refait un verdict, un rapport ou le levier.' },
  { notion: 'l’entrée de « Ton parcours » (séries de travail datées, catalogue, priorités, sexe, aujourd’hui)', pr: '75-U1',
    module: 'faits.js', fonction: 'entreeDuParcours', lecteurs: [],
    par: ['parcoursDe'],
    raison: 'ECRAN-SAISIE §7 bis.14 ter (75) : les séries de travail (`Modele.estTravail`) des séances terminées, au jour ' +
      'civil de leur séance ; une seule assemblée, celle que le parcours mémorisé lit.' },
  { notion: '« Ton parcours », mémorisé (le bloc du sommaire et la page)', pr: '75-U1',
    module: 'faits.js', fonction: 'parcoursDe', lecteurs: ['app.js'],
    parAilleurs: { 'app.js': ['rendreBilans', 'rendreParcours'] },
    raison: 'ECRAN-SAISIE §7 bis.14 ter (75) : le bloc et la page lisent le même parcours, recalculé seulement quand le ' +
      'corpus, le jour, les priorités, le sexe ou le catalogue changent ; l’écran ne le calcule pas.' },
  // ── 95 — LES BILANS DE PÉRIODE (BILANS-V1, « Ton année ») : un moteur pur, assemblé par les faits, lu par l'écran ──
  { notion: 'le bilan d’une période (tonnes, mois, reps, profil, muscle, exercice, séance, barres, ce qui a avancé, le coach)', pr: '95-U1',
    module: 'bilans.js', fonction: 'bilanDeLaPeriode', lecteurs: ['faits.js'],
    parAilleurs: { 'faits.js': ['bilanDePeriode'] },
    raison: 'BILANS-V1 (95) : un seul moteur, la période en paramètre (année, mois) ; seul le module des faits ' +
      'l’appelle, sur l’entrée qu’il assemble — l’écran « Ton année » met en mots, il ne recompte rien.' },
  { notion: 'le poids du jour d’une perf (deux pesées à 60 j, sinon la plus proche à 45 j avec « ≈ »)', pr: '246-U2',
    module: 'poids.js', fonction: 'poidsAutourDe', lecteurs: ['bilans.js'],
    raison: 'BILANS-V1 (95) puis 246 : la SEULE interpolation, pour le bilan (un bilan regarde en arrière) ; tout autre ' +
      'lecteur du poids à une date lit `poidsALaDate`, et le tonnage d’une séance `poidsDeLaSeance`.' },
  { notion: 'le poids du corps d’une séance, pour son tonnage (la pesée la plus proche en date, sans limite d’âge)', pr: 'correctif 23/12/2026',
    module: 'poids.js', fonction: 'poidsDeLaSeance', lecteurs: ['faits.js', 'bilans.js'],
    parAilleurs: { 'faits.js': ['contexteDeCharge'] },
    raison: 'Décision d’Aurélien (23/12/2026) : une série au poids du corps compte même quand la pesée est ancienne ; le détail d’une séance et le bilan ' +
      'd’une période lisent le même poids.' },
  { notion: 'la dernière pesée connue, quel que soit son âge (jamais postérieure)', pr: 'correctif 23/12/2026',
    module: 'poids.js', fonction: 'dernierPoidsConnu', lecteurs: ['app.js'],
    parAilleurs: { 'app.js': ['optionsDeConsigne', 'publierScoresForce'] },
    raison: 'Le cran d’un lest et le poids rond du tonnage vu par les amis (23/12/2026) : un rejeu ne voit jamais une pesée d’après.' },
  { notion: 'la comparaison d’un bilan (contre la période d’avant, début contre fin, ou aucune)', pr: '95-U1',
    module: 'bilans.js', fonction: 'comparaisonDe', lecteurs: [],
    par: ['bilanDeLaPeriode'],
    raison: 'BILANS-V1 (95) : moins de 2 mois de données, les faits seulement ; moins de 12, début contre fin.' },
  { notion: 'l’entrée d’un bilan de période (séances terminées datées, catalogue, pesées, paris)', pr: '95-U1',
    module: 'faits.js', fonction: 'entreeDuBilan', lecteurs: [],
    par: ['bilanDePeriode'],
    raison: 'BILANS-V1 (95) : une seule assemblée, celle que le bilan mémorisé lit.' },
  { notion: 'l’ordre des exercices d’une période (priorités du profil, barres, charge × reps, poids du corps) — l’exercice de `avance` et de `charge`', pr: 'correctif 11/12/2026',
    module: 'faits.js', fonction: 'ordreDeLaPeriode', lecteurs: [],
    par: ['entreeDuBilan'],
    raison: 'BILANS-V2 §1.1 : UN ordre, celui de « Tes exercices » (`exercicesFrequents`, le même tri) lu sur [début, fin] de la période ; le moteur du bilan ' +
      'le reçoit dans l’entrée (`e.ordre`) pour choisir l’exercice de `avance` (le premier gain dans l’ordre) et de `charge` (le premier qui a progressé) : ' +
      'aucun écran ne trie les exercices.' },
  { notion: 'les médailles de l’année (le choix des trois du premier plan, sur les entrées de `medaillesDeLaListe`)', pr: 'correctif 11/12/2026',
    module: 'faits.js', fonction: 'medaillesDeLAnnee', lecteurs: ['app.js'],
    raison: 'BILANS-V2 §8 : AUCUN second calcul de médaille. L’écran `medailles` lit UN objet, mémorisé avec le bilan : le total de `medaillesDeLaListe` (sur ' +
      '`recordsDeLaSeance`) et le seul CHOIX des trois du premier plan (les plus gros gains relatifs, un par exercice) ; ' +
      'l’écran ne boucle pas sur les séances et ne choisit rien.' },
  { notion: 'la salle d’une scène de l’année (barre et disques présents, pas de la pile, crans d’haltères)', pr: 'correctif 11/12/2026',
    module: 'faits.js', fonction: 'salleDeLaScene', lecteurs: ['app.js'],
    raison: 'BILANS-V2 §8 : les scènes `avance` et `charge` lisent la salle assemblée ici, à partir de `Profil.disquesPresentsDuProfil`, `Profil.barreDe` et du repli du matériel ; ' +
      'aucun écran n’écrit un 20 kg ni une liste de disques.' },
  { notion: 'l’objet qui dit les tonnes (l’échelle des huit objets du lot 1, tirage stable)', pr: 'correctif 11/12/2026',
    module: 'bilans.js', fonction: 'objetDesTonnes', lecteurs: [],
    par: ['bilanDeLaPeriode'],
    raison: 'BILANS-V2 §1.2 : une seule échelle dans les bilans, pour l’année ET le mois ; l’écran lit `tonnes.objet.phrase`, il ne choisit ni ne formate l’objet.' },
  { notion: 'la variante de l’écran `charge` (barre, machine, poids du corps ; haltères, lest, aide et élastique sautés)', pr: 'correctif 11/12/2026',
    module: 'bilans.js', fonction: 'varianteDeCharge', lecteurs: [],
    par: ['bilanDeLaPeriode'],
    raison: 'BILANS-V2 §8 : aucune scène validée pour une charge aux haltères ou lestée ; la règle est écrite une fois, dans le moteur, et l’exercice est sauté.' },
  { notion: 'les heures et les jours à la salle d’une période (jours distincts, durées des séances terminées, rien au-delà de 5 h)', pr: '97-U1',
    module: 'faits.js', fonction: 'tempsALaSalle', lecteurs: [],
    par: ['entreeDuBilan'],
    raison: 'BILANS-V1 (décision du 15/10/2026) : un fait de la période, jamais comparé ; une seule règle de compte, ' +
      'celle que l’entrée de tous les bilans (année, mois) passe au moteur. 119 : seulement les séances de ' +
      'musculation (`Semaine.estSeanceDeMusculation`).' },
  { notion: 'les heures, séance par séance (la musculation seulement ; un chrono de plus de 5 h y vaut zéro)', pr: 'correctif 24/12/2026',
    module: 'faits.js', fonction: 'heuresParSeance', lecteurs: ['app.js'],
    par: ['tempsALaSalle'],
    raison: 'Succès insolites : le compteur d’heures du jeu et les heures des bilans sont la même règle, écrite une fois.' },
  { notion: 'ce qu’une séance a de particulier (la lecture des succès insolites)', pr: 'correctif 24/12/2026',
    module: 'faits.js', fonction: 'lectureDesInsolites', lecteurs: ['app.js'],
    raison: 'Chaque fait vient de sa source unique (le nom replié, le matériel, la famille de mouvement, l’étage, la barre, les disques, la salle) ; `insolites.js` juge, le coach n’en lit rien.' },
  { notion: 'la famille de mouvement d’une fiche', pr: 'correctif 24/12/2026',
    module: 'modele.js', fonction: 'mouvementDeLaFiche', lecteurs: ['faits.js'],
    par: ['freresDe'],
    parAilleurs: { 'faits.js': ['exerciceLu'] },
    raison: 'La colonne `mouvement` ne se lit que dans modele.js : les frères d’un exercice et les succès insolites passent par elle.' },
  { notion: 'ce qu’une séance gagne en terminant (succès insolites et marches d’heures)', pr: 'correctif 24/12/2026',
    module: 'insolites.js', fonction: 'aLaFin', lecteurs: ['app.js'],
    raison: 'Un seul moment donne : « Terminer ». Une correction, un import, une synchronisation ne donnent rien ; une marche franchie avant se pose déjà lue.' },
  { notion: 'le titre porté sous le nom (celui que la personne a choisi, sinon celui du niveau)', pr: 'correctif 24/12/2026',
    module: 'insolites.js', fonction: 'titrePorte', lecteurs: ['app.js'],
    raison: 'Trois lecteurs, une fonction : ce que lisent les amis (`publierJeu`), l’accueil du jeu et le bandeau du Profil. Le cadre gravé, lui, lit le titre calculé.' },
  // ── 119 — LES MESURES EN DURÉE ET EN DISTANCE (audit du 16/10/2026) ──
  { notion: 'la série de musculation (une série de travail d’un exercice qui porte du volume ; inconnu : comptée)', pr: '119-U1',
    module: 'semaine.js', fonction: 'estSerieDeMusculation', lecteurs: ['bilans.js', 'seance.js', 'faits.js', 'equilibres.js'],
    par: ['compteSeriesTravail', 'estSeanceDeMusculation'],
    parAilleurs: { 'bilans.js': ['bilanDeLaPeriode'], 'seance.js': ['compter'], 'faits.js': ['scoresDeGuilde'] },
    raison: 'BILANS-V1 (16/10/2026) : la règle que `compteSeriesTravail` comptait sans la nommer ; une période de seules ' +
      'sorties est vide (F4) par la même règle que le compte des séries de travail ; la feuille « Terminer » d’une ' +
      'séance de cardio dit ce qui part hors musculation (E12, `Seance.compter`). 120 (D3) : le défi de guilde par ' +
      'défaut compte les séries de travail par cette même règle (`faits.scoresDeGuilde`, `series_semaine`).' },
  { notion: 'la séance de musculation (au moins une série de musculation : ni une randonnée, ni un tapis seul)', pr: '119-U1',
    module: 'semaine.js', fonction: 'estSeanceDeMusculation', lecteurs: ['faits.js', 'equilibres.js'],
    parAilleurs: { 'faits.js': ['heuresParSeance', 'lectureDesInsolites'] },
    raison: 'BILANS-V1 (décision du 15/10 complétée le 16/10/2026) : « à la salle » (heures et jours) ne compte que les ' +
      'séances de musculation ; CADRAGE §2 ter : une séance mixte en est une.' },
  // ── 98 — LE MOIS (BILANS-V1, décisions du 14-15/10/2026) ──
  { notion: 'le bilan d’une période, mémorisé (le bloc de Progression, l’annonce, l’écran « Ton année »)', pr: '95-U1',
    module: 'faits.js', fonction: 'bilanDePeriode', lecteurs: ['app.js'],
    parAilleurs: { 'app.js': ['bilanDeLAnnee'] },
    raison: 'BILANS-V1 (95) : le bloc, l’annonce et l’écran lisent le même bilan, recalculé seulement quand le corpus, ' +
      'le jour, les pesées, les paris ou le catalogue changent.' },
  { notion: 'les faits du jeu au début et à la fin d’une période (l’écran du jeu du bilan)', pr: '95-U1',
    module: 'faits.js', fonction: 'faitsDuJeuDeLaPeriode', lecteurs: ['app.js'],
    parAilleurs: { 'app.js': ['vueDuBilan'] },
    raison: 'BILANS-V1 (95) : l’écran du jeu est branché sur la fonction du jeu (`Jeu.etatDuJeu`), sur un corpus borné ' +
      'par les faits ; rien en base.' },
  { notion: 'la pratique d’un exercice (« moins pratiqué », « nouveau », « peu »)', pr: '95-U1',
    module: 'parcours.js', fonction: 'pratique', lecteurs: ['bilans.js'],
    par: ['parcours'],
    raison: 'ECRAN-SAISIE §7 bis.14 ter et BILANS-V1 (95) : « ce qui a le plus avancé » suit la règle « moins pratiqué » ' +
      'de « Ton parcours » — la même fonction, extraite du parcours.' },
  { notion: 'la comparaison à reps égales (hausse au-delà de × 1,025, baisse en deçà de × 0,975)', pr: '95-U1',
    module: 'parcours.js', fonction: 'aRepsEgales', lecteurs: ['bilans.js'],
    par: ['parcours'],
    raison: 'ECRAN-SAISIE §7 bis.14 ter (règle 4) et BILANS-V1 (95) : les exercices qui progressent et ce qui a le plus ' +
      'avancé se lisent sur la même comparaison que le verdict du parcours.' },
  { notion: 'la barre en retard (Force et Les deux), dite par la relecture', pr: '66-U1',
    module: 'generateur.js', fonction: 'relireSemaine', lecteurs: ['app.js'],
    parAilleurs: { 'app.js': ['relire'] },
    raison: 'QUESTIONNAIRE-COACH-V2 §5 ter.3 (66A) : jamais hors Force et Les deux (R4). 66B : l’écran (`app.js`, ' +
      '`relire`) lit la relecture, jamais le repère. 76 : le repère n’est plus ici — c’est celui de « Ton parcours » ' +
      '(`parcours.js`, `repereSquatCouche`).' },
  // ── 76 — UN SEUL REPÈRE SQUAT ÷ COUCHÉ ──
  { notion: 'le repère squat ÷ couché et sa lecture, par sexe (« en dessous » sous 95 %)', pr: '76-U1',
    module: 'parcours.js', fonction: 'repereSquatCouche', lecteurs: ['generateur.js'],
    parAilleurs: { 'generateur.js': ['historique'] },
    raison: 'QUESTIONNAIRE-COACH-V2 §5 ter.3 et ECRAN-SAISIE §7 bis.14 ter (76, 12/10/2026) : une seule table (`REPERES`, ' +
      'carnets de pratiquants : 1,21 homme, 1,52 femme) et une seule lecture (`lectureDe`), celles de « Ton parcours » ; la ' +
      'relecture de la semaine (`generateur.js`, `historique`) les lit pour la barre en retard, sans copie.' },
  // ── 66B — LES GESTES DE LA RELECTURE : une règle chacun, dans routines.js ──
  { notion: 'le retrait de séries d’une proposition de sèche (les dernières séries de travail, jusqu’à `a`)', pr: '66-U2',
    module: 'routines.js', fonction: 'retraitDeSeries', lecteurs: ['journal-seances.js', 'app.js', 'priorite.js'],
    parAilleurs: { 'app.js': ['ouiDeRelecture'] },
    raison: 'QUESTIONNAIRE §5 ter.4 bis (66B) : quel exercice, quelles séries (les dernières de travail, jamais une ' +
      'chauffe), et quand la routine ne correspond plus — une règle pure ; l’écran pose ce qu’elle rend, il ne retire rien.' },
  { notion: 'la mise en tête d’un exercice et de son superset (« En faire ma priorité »)', pr: '66-U2',
    module: 'routines.js', fonction: 'miseEnTete', lecteurs: ['app.js'],
    parAilleurs: { 'app.js': ['ouiDeRelecture'] },
    raison: 'QUESTIONNAIRE §5 ter.4 bis (66B) : le bloc (l’exercice, ou tout son superset contigu) passe avant le bloc ' +
      'visé, les numéros relus de la nouvelle adjacence (`renumeroter`, comme l’éditeur) ; l’écran ne déplace rien.' },
  // ── 66C — LE GÉNÉRATEUR V2, LE COMPLÉMENT (QUESTIONNAIRE-COACH-V2 §5 quater) ─
  { notion: 'les habitudes (séances par semaine, taille d’une séance, reps et séries habituelles par exercice)', pr: '66-U3',
    module: 'faits.js', fonction: 'habitudes', lecteurs: ['app.js'],
    // `motif` : l'APPEL seulement — `entree.habitudes` est le champ que le générateur lit.
    motif: /\.\s*habitudes\s*\(/g,
    parAilleurs: { 'app.js': ['aUnHistorique'] },
    raison: 'QUESTIONNAIRE-COACH-V2 §5 quater.2 (66C) : le complément du programme déduit REÇOIT les habitudes, il ne relit ' +
      'pas les séances ; la fenêtre et la signature sont celles du déduit. 66D : « Construis-le-moi » (`app.js`, ' +
      '`aUnHistorique`) les lit pour décider du chemin et assembler l’entrée.' },
  // ── 66D — LA FIN DU GÉNÉRATEUR (QUESTIONNAIRE-COACH-V2 §5 quater.5) ─
  { notion: 'la dernière séance de la personne (là où finit SA fenêtre)', pr: '66-U4',
    module: 'faits.js', fonction: 'derniereSeance', lecteurs: ['app.js'],
    par: ['historiqueDesExercices', 'habitudes'],
    parAilleurs: { 'app.js': ['aUnHistorique'] },
    raison: 'QUESTIONNAIRE-COACH-V2 §5 quater.5 (66D) : l’historique des exercices et les habitudes finissent leur fenêtre ' +
      'à la même séance, et « Construis-le-moi » y borne le fait du coach (la semaine de la dernière séance comprise) — ' +
      'une seule définition de « la dernière », extraite des deux faits qui la recalculaient.' },
  // ── 74 — « SANS MARGE » COMPTE SES REPS (MOTEUR §17.4, révisé le 11/10/2026) ─
  { notion: 'le calcul prudent (une série à fond compte une rep de moins)', pr: '74-U1',
    module: 'palier.js', fonction: 'repsPrudentes', lecteurs: ['moteur.js'],
    parAilleurs: { 'moteur.js': ['compter', 'serieAFondDe'] },
    raison: 'MOTEUR §17.4 (74) : une série à fond compte ses reps partout (`repsComptees`) ; la règle de 68B ne sert plus ' +
      'qu’à comparer — les plafonds de `consigneDExercice` rejouent la consigne en calcul prudent (`enPrudent`, par ' +
      '`compter`), et la note « sans marge » se pose sur la série qu’elle abaisse (`serieAFondDe`). Un seul endroit.' },
  // ── 78 — LA QUESTION DE RÉSERVE (MOTEUR §17.2 bis, décidée le 12/10/2026) ─────
  { notion: 'la question de réserve (quels exercices, et pourquoi : calage, écart, rappel)', pr: '78-U1',
    module: 'reserve.js', fonction: 'questionsDeReserve', lecteurs: ['plan.js'],
    parAilleurs: { 'plan.js': ['questionsDuPlan'] },
    raison: 'MOTEUR §17.2 bis (78) : une règle fixe, testée contre `question78.py` ; le plan la porte ' +
      '(`x.questionReserve`, `x.serieReserve`, I45), figée pour la séance comme la consigne, et l’écran la lit — la ' +
      'carte de repos ne décide rien.' },
  { notion: 'le passé d’un exercice pour la réserve (l’effort de la dernière série de travail de chaque séance)', pr: '78-U1',
    module: 'reserve.js', fonction: 'passeDeReserve', lecteurs: ['app.js'],
    parAilleurs: { 'app.js': ['reserveDeLaSeance'] },
    raison: 'MOTEUR §17.2 bis (78) : l’entrée de la règle, lue par `Modele.estTravail` et `Moteur.jourCivil` (jamais ' +
      'recopiés) ; l’app la fige une fois par exercice et par séance, et la passe au plan.' },
  // ── 124 (audit du 16/10/2026, 06 #5) — LE RESTE DU MOTEUR QUE LES AUTRES FICHIERS LISENT ──────────────────
  // Des faits, des formats, des lectures des lignes en base : aucune ne décide ce que le coach propose (celles qui le
  // font sont dans GARDEES). Inscrites ici, chacune a désormais ses lecteurs ; le contrôle « 124 » (plus bas) refuse
  // toute fonction de `moteur.js` lue ailleurs sans être inscrite.
  { notion: 'la structure d’une routine (ses séries par type, ses repos, ses muscles), pour l’estimer', pr: '124-U1',
    module: 'moteur.js', fonction: 'structureDeRoutine', lecteurs: ['app.js', 'deraille.js', 'equilibres.js', 'faits.js'],
    raison: 'MOTEUR §9.18 : la durée de la routine, la durée allégée, la carte de « J’ai peu de temps », la durée d’une ' +
      'carte du programme construit et la semaine qui déraille (99) lisent la même structure, jamais refaite à l’écran.' },
  { notion: 'la structure d’une semaine allégée (pour la seule estimation de sa durée)', pr: '124-U1',
    module: 'moteur.js', fonction: 'structureAllegee', lecteurs: ['app.js'],
    raison: 'MOTEUR §9.18 (51-1 ter) : la durée allégée de la routine se lit par la même part allégée que la séance ' +
      '(`seriesAllegees`, §14.4) ; l’écran n’enlève aucune série lui-même.' },
  { notion: 'la structure d’une séance de reprise (les séries que chaque exercice gardera ce jour-là)', pr: 'correctif 23/12/2026',
    module: 'moteur.js', fonction: 'structureDuRetour', lecteurs: ['app.js'],
    raison: 'Delta « la durée d’une séance de reprise » : le compte vient de la consigne du plan (`retourSeries`) ; la fonction ne fait que ' +
      'le poser sur la structure, par la même découpe que la semaine allégée (`garderLesSeries`).' },
  { notion: 'les séries de travail qu’une semaine légère retire d’une routine', pr: 'correctif 23/12/2026',
    module: 'moteur.js', fonction: 'seriesEnMoins', lecteurs: ['app.js'],
    motif: /\.\s*seriesEnMoins\s*\(/,   // un appel : la carte lit le champ du même nom, déjà compté
    raison: 'MOTEUR §9.18 : la carte de l’accueil annonce les séries que la séance allégée comptera, lues sur la même structure ' +
      'que sa durée ; l’écran ne recompte rien.' },
  { notion: 'la routine raccourcie (le résultat accepté de « J’ai peu de temps » appliqué à ses lignes)', pr: '124-U1',
    module: 'moteur.js', fonction: 'appliquerRaccourci', lecteurs: ['app.js'],
    raison: 'MOTEUR §9.18 : la séance démarre sur une COPIE de la routine, moins les lignes que `raccourcirRoutine` a ' +
      'retirées et que la personne a acceptées ; l’écran ne choisit aucune ligne.' },
  { notion: 'la durée estimée, mise en mots (« Environ 62 min (estimation) »)', pr: '124-U1',
    module: 'moteur.js', fonction: 'texteDureeEstimee', lecteurs: ['app.js'],
    raison: 'un format : la minute arrondie une fois (`minutesDe`), par le formateur unique.' },
  { notion: 'la durée allégée, mise en mots (« Semaine allégée : environ … »)', pr: '124-U1',
    module: 'moteur.js', fonction: 'texteDureeAllegee', lecteurs: ['app.js'],
    raison: 'un format : la même minute que la durée estimée, jamais arrondie à part.' },
  { notion: 'la durée d’une carte ou d’une rangée (« environ 58 min », « décharge : environ 40 min »)', pr: 'correctif 26/12/2026',
    module: 'moteur.js', fonction: 'texteDureeEnCarte', lecteurs: ['app.js'],
    raison: 'un format (26/12/2026) : la même minute que la phrase entière, qui se lit dans la routine ouverte.' },
  { notion: 'la durée courte d’une carte du programme construit (« ≈ 69 min »)', pr: '124-U1',
    module: 'moteur.js', fonction: 'texteDureeCourte', lecteurs: ['app.js'],
    raison: 'un format (60-4) : la même minute que les phrases de la routine (`minutesDe`).' },
  { notion: 'le libellé d’une cible de « J’ai peu de temps » (« 45 min », « Tenir en 60 min »)', pr: '124-U1',
    module: 'moteur.js', fonction: 'libelleCibleTemps', lecteurs: ['app.js'],
    raison: 'un format : la cible vient de `ciblesDeTemps` (gardée), le libellé dit si c’est la durée de la personne.' },
  { notion: 'un exercice qui a des muscles au catalogue', pr: '124-U1',
    module: 'moteur.js', fonction: 'aDesMuscles', lecteurs: ['generateur.js', 'routines.js'],
    par: ['estIsolation'],
    raison: 'les trois listes du catalogue comptées une fois (`nombreDeMuscles`) : le raccourci, Ma salle, le générateur ' +
      'et « En faire une routine » disent la même chose d’un exercice sans muscles.' },
  { notion: 'une semaine couverte par des périodes allégées (la plus grande part de ses jours)', pr: '124-U1',
    module: 'moteur.js', fonction: 'semaineCouverte', lecteurs: ['faits.js'],
    raison: 'l’objectif de la semaine de guilde ne se calcule pas sur une décharge : les périodes et leur lecture restent ' +
      'au moteur, `scoresDeGuilde` ne compte aucun jour lui-même.' },
  { notion: 'le jour civil d’un instant ou d’une date (AAAA-MM-JJ, heure locale)', pr: '124-U1',
    module: 'moteur.js', fonction: 'jourCivil', lecteurs: ['tenues.js', 'app.js', 'faits.js', 'generateur.js', 'plan.js', 'reserve.js', 'objectif.js', 'social.js', 'assistant.js', 'partage-image.js', 'deraille.js', 'seance.js', 'traces.js', 'courbe.js', 'priorite.js', 'point.js', 'routines.js', 'autre-sport.js', 'ou-ca-lache.js', 'pourquoi.js', 'profil.js'],
    raison: '26/12/2026 (« Un autre sport à côté ») : le jour de la dernière séance, pour savoir si les jambes ont travaillé hier. un seul passage d’un instant au jour du calendrier de la personne : les faits, le plan, la réserve, le ' +
      'générateur, l’objectif (124 : sa copie retirée, 01 #14) et l’app comptent les mêmes jours ; 208 : le social ' +
      '(bornes et calendrier) et le quota de l’assistant lisent la même clé, leurs copies retirées.' },
  { notion: 'le jour d’un instant à l’heure de Paris (la semaine et le mois d’une guilde)', pr: 'correctif 23/12/2026',
    module: 'moteur.js', fonction: 'jourDeParis', lecteurs: ['faits.js', 'social.js'],
    raison: 'DAT-3 : la base compte la semaine et le mois d’une guilde à Paris ; mes nombres publiés et les jours restants du défi suivent le même calendrier.' },
  { notion: 'le jour civil n jours plus tard ou plus tôt', pr: 'correctif 23/12/2026',
    module: 'moteur.js', fonction: 'ajouterJours', lecteurs: ['app.js', 'accueil.js', 'generateur.js', 'point.js', 'priorite.js', 'autre-sport.js', 'ou-ca-lache.js', 'routines.js'],
    raisonsDesLecteurs: { 'priorite.js': '25/12/2026 : le jour du prochain essai de « Ta priorité », quatre semaines après le dernier', 'generateur.js': '25/12/2026 : la fenêtre de 28 jours d’avant, pour les changements d’exercice du débutant' },
    raison: '26/12/2026 (« Un autre sport à côté ») : « hier », du jour demandé. la semaine de mesure et la fin d’une semaine allégée comptent en jours du calendrier : sa copie dans l’app passait par ' +
      'midi UTC et décalait d’un jour en Nouvelle-Zélande et à Wallis.' },
  { notion: 'le numéro d’un jour civil (la différence de deux numéros compte les jours du calendrier)', pr: '124-U2',
    module: 'moteur.js', fonction: 'numeroDuJour', lecteurs: ['objectif.js', 'deraille.js', 'plan.js'],
    parAilleurs: { 'objectif.js': ['numeroDuJour'], 'deraille.js': ['numero'], 'plan.js': ['verifierRegimes', 'regimesRecalcules'] },
    raisonsDesLecteurs: { 'plan.js': '5b-1 : I169 compte les jours entre la séance et le régime (fenêtre [jour + 1, jour + 14])' },
    raison: 'audit du 16/10/2026 (01 #14) : l’arithmétique des jours civils était écrite trois fois (moteur, objectif, ' +
      'semaine qui déraille) ; une fois, au moteur.' },
  { notion: 'le jour civil d’un numéro (l’inverse)', pr: '124-U2',
    module: 'moteur.js', fonction: 'jourDuNumero', lecteurs: ['deraille.js'],
    par: ['ajouterJours'],
    parAilleurs: { 'deraille.js': ['civil'] },
    raison: 'audit du 16/10/2026 (01 #14) : le jour d’un numéro, une fois ; `ajouterJours` et la semaine qui déraille le lisent.' },
  { notion: 'la fin d’une semaine allégée acceptée', pr: '124-U1',
    module: 'moteur.js', fonction: 'finAllegee', lecteurs: ['app.js'],
    raison: 'MOTEUR §14.4 : la durée de la semaine allégée (`DUREE_ALLEGEE_JOURS`) est écrite une fois ; l’app la lit ' +
      'au moment d’écrire la réponse (app.js, `repondreCarte`).' },
  // 225 (MOTEUR §9.40) — les activités notées : l'intensité d'une activité (le RPE de ses séries) et la table des sports qui chargent les jambes.
  { notion: 'l’intensité d’une activité notée (légère, moyenne, intense, lue sur le RPE de ses séries)', pr: '225-U1',
    module: 'moteur.js', fonction: 'intensiteDActivite', lecteurs: ['faits.js', 'modele.js'],
    raison: 'une seule lecture du RPE d’une activité : l’étiquette de l’historique et la veille des jambes lourdes disent la même intensité.' },
  { notion: 'un sport qui charge les jambes (la table explicite : la course et les sports d’impact, une convention de coachs pour la veille)', pr: '225-U2',
    module: 'moteur.js', fonction: 'activiteChargeLesJambes', lecteurs: ['faits.js', 'plan.js'],
    raison: 'une table, une fonction : le fait de la veille (`faits.activiteDeLaVeille`) et la décision du plan lisent la même.' },
  { notion: 'les cartes de l’escalier, lues dans les paris (jour, réponse, période, exercices cités)', pr: '124-U1',
    module: 'moteur.js', fonction: 'cartesDesParis', lecteurs: ['app.js'],
    raison: 'une lecture des lignes `predictions` (module escalier) : la mémoire de la carte, les fins allégées, ' +
      'l’observation et la démonstration lisent les mêmes cartes.' },
  // 17/12/2026 (T02 Q8 A) — « Décharger cette semaine » : l'état du geste, tout fait.
  { notion: 'le geste « Décharger cette semaine » (l’état, la phrase de la feuille, le bandeau, les deux paris à écrire)', pr: 'correctif 17/12/2026',
    module: 'moteur.js', fonction: 'dechargeAMain', lecteurs: ['app.js'],
    raison: 'MOTEUR « Delta du 17/12/2026 — Décharger cette semaine » : une fonction rend l’état et ce que l’écran dit et écrit ' +
      '(la phrase, le bandeau, le pari accepté, le pari d’annulation) ; l’app lit, ne calcule ni n’écrit aucune phrase.' },
  { notion: 'la carte « séries plus légères » (l’état, les mots, la reco du coach selon le profil, les reps des séries légères)', pr: 'correctif 18/12/2026',
    module: 'moteur.js', fonction: 'propositionDeReculs', lecteurs: ['app.js'],
    raison: 'MOTEUR « Delta du 18/12/2026 — les séries plus légères se proposent » : une fonction décide qui reçoit la proposition (fiche de spécialité, population) et ' +
      'écrit ses mots et sa reco ; l’app la lit pour la feuille de l’éditeur de routine et ne calcule rien.' },
  { notion: 'un programme refait garde-t-il la grosse série et ses séries plus légères', pr: 'correctif 24/12/2026',
    module: 'moteur.js', fonction: 'reculsGardes', lecteurs: ['app.js'],
    raison: 'Delta « la grosse série gardée » : la porte de la proposition (`reculsPossibles`, `zoneDeLaGrosse`) plus les reps que la table sait charger ; ' +
      'l’app la passe à `faits.programmeDeduit`, elle ne décide rien.' },
  // 25/12/2026 — « L'effort monte sur le bloc ».
  { notion: 'les montées d’effort, passées et en cours, d’un exercice (blocs + réponses + population) : une lecture', pr: 'correctif 25/12/2026',
    module: 'moteur.js', fonction: 'monteesDeLExercice', lecteurs: ['app.js'], parAilleurs: { 'app.js': ['blocEnMonteeDuDossier', 'monteesDe'] },
    raison: 'Delta 2026-12-25-effort-sur-un-bloc : l’app la passe aux options de la consigne et y lit si la montée du bloc court encore ; le moteur décide de tout le reste.' },
  { notion: 'le dernier jour prévu d’un bloc, décharge comprise', pr: 'correctif 25/12/2026',
    module: 'moteur.js', fonction: 'finDuBloc', lecteurs: ['app.js'],
    raison: 'Delta 2026-12-25-point-des-huit-semaines : après un bloc, le compte des 8 semaines repart ; l’app donne cette date à `THPoint.dernier`.' },
  { notion: 'la fourchette de reps d’une série (son rang dans `ZONES`)', pr: 'correctif 25/12/2026',
    module: 'moteur.js', fonction: 'zoneDesReps', lecteurs: ['point.js', 'ou-ca-lache.js'],
    raison: 'Delta 2026-12-25-point-des-huit-semaines : le point compare un jour lourd à un jour lourd ; il lit la fourchette, il n’en décide aucune. Le bilan de « Où ça lâche ? » aussi (26/12/2026).' },
  { notion: 'un bloc fait en montée jusqu’au bout', pr: 'correctif 25/12/2026',
    module: 'moteur.js', fonction: 'blocEnMontee', lecteurs: ['app.js'], parAilleurs: { 'app.js': ['comparaisonDeMontee'] },
    raison: 'Delta 2026-12-25-effort-sur-un-bloc : son bilan se compare au bloc d’avant ; l’app donne les deux blocs à `bilanDuBloc`, elle ne compare rien.' },
  { notion: 'le dernier choix d’effort de la personne, coché d’avance', pr: 'correctif 25/12/2026',
    module: 'moteur.js', fonction: 'choixDEffort', lecteurs: ['app.js'], parAilleurs: { 'app.js': ['effortDuBlocSuivant'] },
    raison: 'Delta 2026-12-25-effort-sur-un-bloc : une seule lecture de la réponse du bloc qui finit.' },
  { notion: 'à qui s’adresse « l’effort monte sur le bloc » (fiche de spécialité, population, « Juste un carnet »)', pr: 'correctif 25/12/2026',
    module: 'moteur.js', fonction: 'effortAuFilDuBlocPossible', lecteurs: ['app.js'], parAilleurs: { 'app.js': ['questionDEffort', 'creerBloc'] },
    raison: 'Delta 2026-12-25-effort-sur-un-bloc : la question ne se pose et le choix ne s’écrit qu’à ces profils ; la consigne lit la même porte.' },
  { notion: 'un bloc assez long pour une montée (deux semaines de travail)', pr: 'correctif 25/12/2026',
    module: 'moteur.js', fonction: 'monteeTient', lecteurs: ['app.js'], parAilleurs: { 'app.js': ['creerBloc'] },
    raison: 'Delta 2026-12-25-effort-sur-un-bloc : le choix d’un bloc trop court ne s’écrit pas.' },
  { notion: 'la question d’effort d’un bloc : ses mots, ses deux choix, ses charges', pr: 'correctif 25/12/2026',
    module: 'moteur.js', fonction: 'questionDEffort', lecteurs: ['app.js'], parAilleurs: { 'app.js': ['questionDEffort'] },
    raison: 'Delta 2026-12-25-effort-sur-un-bloc : l’aperçu du programme, la fin de bloc et la feuille du bloc montrent la même question.' },
  { notion: 'les charges semaine par semaine d’un bloc à venir en montée', pr: 'correctif 25/12/2026',
    module: 'moteur.js', fonction: 'chargesDeLaMontee', lecteurs: ['app.js'], parAilleurs: { 'app.js': ['questionDEffort'] },
    raison: 'Delta 2026-12-25-effort-sur-un-bloc : la même suite que la consigne, dite avant de choisir ; l’app ne calcule aucune charge.' },
  { notion: 'la phrase « Ta phase en cours s’arrête quand tu crées ce programme »', pr: 'correctif 27/12/2026',
    module: 'moteur.js', fonction: 'phraseDeLArretDesBlocs', lecteurs: ['app.js'],
    raison: 'Delta 2026-12-27-lot-du-programme : un texte écrit une fois, dit avant la création.' },
  { notion: 'la ligne « Effort : … » de l’aperçu du programme', pr: 'correctif 25/12/2026',
    module: 'moteur.js', fonction: 'ligneDEffort', lecteurs: ['app.js'],
    raison: 'Delta 2026-12-25-effort-sur-un-bloc : un texte écrit une fois.' },
  { notion: 'les mots de l’arrêt d’une montée', pr: 'correctif 25/12/2026',
    module: 'moteur.js', fonction: 'arretDeLaMontee', lecteurs: ['app.js'], parAilleurs: { 'app.js': ['ouvrirEffortDuBloc'] },
    raison: 'Delta 2026-12-25-effort-sur-un-bloc : la réserve dite est celle d’un bloc ordinaire, lue dans la table.' },
  { notion: 'la clé de la réponse « l’effort monte » d’un bloc (`cartes_semaine`)', pr: 'correctif 25/12/2026',
    module: 'moteur.js', fonction: 'cleDEffort', lecteurs: ['app.js'],
    raison: 'une seule clé : l’écriture du choix (app) la lit là où le moteur la relit.' },
  { notion: 'la clé de la réponse à la carte des séries plus légères de l’ouverture du bloc', pr: 'correctif 18/12/2026',
    module: 'moteur.js', fonction: 'cleDeReculs', lecteurs: ['app.js'],
    raison: 'la réponse « oui » ou « non » se range dans `cartes_semaine` sous une clé du bloc ; une seule fonction la nomme (comme `cleDeDecharge`), l’app l’écrit.' },
  { notion: 'la carte des séries plus légères à l’ouverture du bloc (le bloc, les mots, les exercices, le silence jusqu’au bloc suivant)', pr: 'correctif 18/12/2026',
    module: 'moteur.js', fonction: 'invitationDeReculs', lecteurs: ['plan.js'],
    raison: 'le plan la lit (`escalierDuPlan`) et la pose sur `plan.invitationReculs` ; l’écran ne la calcule pas.' },
  // 19/12/2026 — les pastilles de réserve de la grosse série : le choix d'un exercice, sa clé, et le « de plus » que le plan et la consigne lisent.
  { notion: 'la pastille de réserve de la grosse série d’un exercice (1 = une de moins, 2 = la visée d’ordinaire) : la clé de l’exercice (menu ⋯), sinon la réponse du bloc (carte)', pr: 'correctif 19/12/2026',
    module: 'moteur.js', fonction: 'reserveChoisieDeLExercice', lecteurs: ['app.js'],
    raison: 'MOTEUR « Delta du 19/12/2026 — les pastilles de réserve de la grosse série » : UNE lecture du choix ; l’app la passe aux entrées du plan et aux options de consigne, aucune autre lecture des réponses.' },
  { notion: 'la clé de la pastille de réserve d’un exercice (`cartes_semaine`, menu ⋯ d’une barre)', pr: 'correctif 19/12/2026',
    module: 'moteur.js', fonction: 'cleDeReserveGrosse', lecteurs: ['app.js'],
    raison: 'une seule clé : l’écriture du choix (app, par la file) la lit là où le moteur la relit.' },
  { notion: 'la réserve de moins de la grosse série (0 ou -1) : « 1 », avec des reculs, jamais la population protégée', pr: 'correctif 19/12/2026',
    module: 'moteur.js', fonction: 'reserveDeLaGrosse', lecteurs: ['app.js', 'plan.js'],
    raison: 'le plan (la visée du jour, ses vérificateurs) et la consigne (la visée de la séance lue, par l’app) tirent le MÊME « de moins » ; `reserveVisee` l’ajoute (`o.grosse`, ligne de travail seulement), jamais sous 0 ; le plancher de la barre vient après.' },
  { notion: 'les marches isolées, lues dans les paris (schéma, repli, série de plus, dégressive, remplacement)', pr: '124-U1',
    module: 'moteur.js', fonction: 'marchesDesParis', lecteurs: ['app.js'],
    raison: 'une lecture des lignes `predictions` (module escalier) : les périodes de la série de plus, l’observation et ' +
      'la démonstration lisent les mêmes marches.' },
  // 127 (MOTEUR §9.17 bis, ECRAN-SAISIE §7 quater.6) — l'échelle des variantes.
  { notion: 'ce qui manque aux séances (les champs en plus vides, la distance au vélo ; moins les refus)', pr: '131-U1',
    module: 'faits.js', fonction: 'ceQuiManque', lecteurs: ['app.js'],
    raison: 'ECRAN-SAISIE §3 ter.5 (écran 5) : la carte « Ce qui manque à tes séances » lit le fait ; elle ne calcule rien.' },
  { notion: 'les champs d’une série (ceux de la mesure, puis ceux du catalogue : `champs_series`)', pr: '131-U1',
    module: 'modele.js', fonction: 'champsDeSerie', lecteurs: ['seance.js', 'faits.js', 'app.js'],
    par: ['colonnesDeSerie', 'grilleDe'],
    raison: 'ECRAN-SAISIE §3 ter.5 (prompt 131, v2_101) : le D+ et les étages, exercice par exercice. Une seule fonction ' +
      'dit les champs d’une série ; la grille (`grilleDe`) et les colonnes (`colonnesDeSerie`) passent par elle.' },
  { notion: 'les colonnes de mesure d’une série (`sets` : charge, reps, durée, distance, D+, étages)', pr: '131-U1',
    module: 'modele.js', fonction: 'colonnesDeSerie', lecteurs: ['seance.js', 'app.js', 'importhevy.js'],
    raison: 'ECRAN-SAISIE §3 ter.5 (prompt 131) : la série vide, la reprise, les cases remplies non validées, la fin de ' +
      'séance, l’import et le fait « ce qui manque » lisent la même liste ; aucune n’est recopiée.' },
  { notion: 'la grille d’un exercice (ses colonnes, ses champs sous la série, sa légende)', pr: '131-U1',
    module: 'modele.js', fonction: 'grilleDe', lecteurs: ['rendu.js'],
    raison: 'ECRAN-SAISIE §3 ter.5 (maquette mesures-cardio, écrans 1 et 2) : les étages en colonne, le D+ sous la série ; ' +
      'rien dans l’éditeur de routine.' },
  { notion: 'les bornes des mesures (jamais 0 ; distance 400 km, D+ 10 000 m, étages 2 000)', pr: '131-U1',
    module: 'modele.js', fonction: 'borneDeColonne', lecteurs: ['faits.js', 'seance.js'],
    raison: 'ECRAN-SAISIE §3 ter.5 (bornes du 21/10/2026, audit 130 n°8 et n°9) : la saisie et la réparation de la file ' +
      'bornent par la même table (`BORNES_DES_COLONNES`) ; `faits.refusDeBorne` (23/12/2026) dit la distance de 0 qu’elle refuse.' },
  { notion: 'la borne d’un champ de saisie (le chiffre de trop n’entre pas)', pr: '131-U1',
    module: 'modele.js', fonction: 'maxDeSaisie', lecteurs: ['rendu.js', 'app.js'],
    raison: 'ECRAN-SAISIE §3 ter.5 (audit 130 n°8) : le champ refuse au-delà de la borne, comme le pavé de la durée.' },
  { notion: 'le zéro partiel et le zéro de la séance (une série restée à 0 rep, plus lourde que tout succès)', pr: '4-U1',
    module: 'modele.js', fonction: 'zeroDeSeance', lecteurs: ['moteur.js', 'plan.js'],
    raison: 'MOTEUR §9.42 bis (PR 4b, R-A) : le plafond, le gris, la réaction en séance et la pose du drapeau lisent la même définition, écrite une fois (`zeroPartiel`).' },
  { notion: 'le seuil d’une marche au poids du corps (le haut de la zone et 8 reps : le lest comme la marche suivante)', pr: '127-U1',
    module: 'moteur.js', fonction: 'seuilDeMarche', lecteurs: ['plan.js'],
    par: ['bornesDuBut', 'carteMarcheDecidee', 'phraseDeLaSuivante', 'rondsDeLaSuivante'],
    raison: 'MOTEUR §9.17 et §9.17 bis (21/10/2026) : la carte du lest, la carte « marche suivante », la phrase de la page ' +
      'et les invariants I49 et I50 lisent le même seuil, écrit une fois (`SEUIL_MARCHE`).' },
  {
    module: 'moteur.js', fonction: 'monteeDe', lecteurs: ['plan.js', 'pourquoi.js'],
    raison: 'la charge nouvelle d’une consigne (charge d’avant, retour selon le rythme) : un fait de la consigne, lu par la courbe du « Pourquoi »'
  },
  { notion: 'les reps au poids du corps d’une consigne (`fondement.auCorps` : bornes, niveau de la première série, petit max)', pr: 'correctif 23/12/2026',
    module: 'moteur.js', fonction: 'corpsDe', lecteurs: ['app.js', 'comment-decide.js', 'plan.js', 'pourquoi.js'],
    raison: 'Delta du 23/12/2026 : UNE règle (`consigneDuCorps`) écrit ces faits ; le plan (cartes, question de réserve, invariants) et l’app (la marche d’en dessous, la page de l’exercice) les lisent.' },
  { notion: 'une personne qui tient trop peu de reps d’affilée pour s’y entraîner seule (petit maximum dit)', pr: 'correctif 31/12/2026',
    module: 'moteur.js', fonction: 'petitMaxDuBut', lecteurs: ['generateur.js'],
    raison: 'Delta du 31/12/2026 (tractions dites) : le même seuil que la séance ; le générateur pose alors une aide derrière les tractions.' },
  { notion: 'les reps d’un programme neuf d’après le maximum que la personne a dit', pr: 'correctif 31/12/2026',
    module: 'moteur.js', fonction: 'repsDepuisLeMax', lecteurs: ['generateur.js'],
    raison: 'Delta du 31/12/2026 (cibles de calisthénie) : le seuil et la moitié du « petit max » et le plafond du but restent dans le moteur ; le générateur écrit le nombre dans la routine.' },
  { notion: 'le maximum sur une version voisine du même geste, quand seule la part du corps change', pr: 'correctif 01/01/2027',
    module: 'moteur.js', fonction: 'maxALaPart', lecteurs: ['generateur.js'],
    raison: 'Delta du 01/01/2027 (départ de la version voisine) : la formule du maximum estimé reste dans le moteur ; le générateur en tire un départ, jamais affiché.' },
  { notion: 'le plafond auquel un nombre tapé se mesure, la première fois au poids du corps', pr: 'correctif 31/12/2026',
    module: 'moteur.js', fonction: 'plafondDuDepartAuCorps', lecteurs: ['app.js'],
    raison: 'Delta du 31/12/2026 : les reps du programme sont alors un départ ; la question « 21 reps ? » lit ce plafond, un fait de la consigne.' },
  { notion: 'la phrase qui dit la règle du poids du corps (bornes, première série, repère de coachs)', pr: 'correctif 23/12/2026',
    module: 'moteur.js', fonction: 'pourquoiDuCorps', lecteurs: ['comment-decide.js'],
    raison: 'écrite une fois par le moteur pour le « Pourquoi ? » ; « Comment ton coach décide » la lit au lieu de la recopier.' },
  { notion: 'le haut qui ouvre une version plus dure (poids du corps : la borne du but ; sinon le haut de la zone)', pr: 'correctif 23/12/2026',
    module: 'moteur.js', fonction: 'hautDeLaMarche', lecteurs: ['app.js', 'plan.js'],
    raison: 'Delta du 23/12/2026 : la carte de la marche, la page de l’exercice, « Tes échelles cette semaine » et I49 lisent le même haut.' },
  { notion: 'la visée d’une série selon son rang (au poids du corps, chaque série a la sienne : 7, 6, 5)', pr: 'correctif 23/12/2026',
    module: 'moteur.js', fonction: 'viseDeLaSerie', lecteurs: ['seance.js'],
    raison: 'Delta du 23/12/2026 : le plan de la consigne et la couverture de la séance lisent la même visée par rang.' },
  { notion: 'le nombre de reps qui fait une marche tenue', pr: 'correctif 26/12/2026',
    module: 'moteur.js', fonction: 'seuilDeTenueDeMarche', lecteurs: ['figure.js'],
    raison: 'Delta du 26/12/2026 : la carte « Passer à la suite » dit le nombre que `marcheTenue` demande, jamais une copie.' },
  { notion: 'une version qui peut entrer dans la routine (au moins 2 séries au seuil)', pr: 'correctif 26/12/2026',
    module: 'moteur.js', fonction: 'versionGardable', lecteurs: ['seance.js'],
    raison: 'Un lest qui n\u2019a pas sa question de fin retrouve celle de la routine (`ecartsRoutine`) : les deux lisent la même condition.' },
  { notion: 'la première série trop courte d\u2019une version gardée (1 ou 2 reps)', pr: 'correctif 26/12/2026',
    module: 'moteur.js', fonction: 'premiereSerieTropCourte', lecteurs: ['app.js', 'plan.js'],
    raison: 'La séance d\u2019avant (un fait de l\u2019app) et celle du jour (le plan) se jugent pareil.' },
  { notion: 'la marche tenue (chaque série de travail faite, au moins 2, à au moins max(3, min(5, bas)) reps)', pr: 'correctif 16/11/2026',
    module: 'moteur.js', fonction: 'marcheTenue', lecteurs: ['figure.js', 'faits.js'],
    raison: 'MOTEUR §9.17 bis (delta du 16/11/2026) : le générateur (`faits.marchesTenues`) et l\u2019échelle d\u2019une figure lisent la même tenue, écrite une fois : ' +
      'un essai raté ne fait pas monter le programme. La question de fin de séance a la sienne (`versionGardable`).' },
  { notion: 'la marche suivante d’un exercice d’échelle (`echelle`, `echelle_rang` au catalogue)', pr: '127-U1',
    module: 'modele.js', fonction: 'marcheSuivante', lecteurs: ['app.js'],
    par: ['vueEchelle'],
    parAilleurs: { 'app.js': ['marcheAProposer'] },
    interditAilleurs: { motif: /\.\s*echelle_rang\b|\[\s*(['"`])echelle_rang\1\s*\]/,
      sauf: { 'donnees.js': 'la lecture du catalogue (`sansColonnesVides`, 129) recopie les deux colonnes telles quelles, sans les interpréter : une colonne vide reste absente' },
      raison: '`echelle_rang` lu ailleurs que dans `modele.js` : une seconde définition de l’échelle' },
    raison: 'MOTEUR §9.17 bis : une seule fonction, lue par la carte du plan (l’app la lui passe, `entreesDuPlan`) ' +
      'et par la page d’exercice (« Ton échelle ») — aucun écran ne recalcule une marche.' },
  { notion: 'l’échelle d’un exercice (la clé, ou `null` sans les colonnes)', pr: '127-U1',
    module: 'modele.js', fonction: 'echelleDe', lecteurs: ['app.js', 'faits.js', 'generateur.js', 'traces.js'],
    parAilleurs: { 'app.js': ['vueEchelleDe'] },
    raison: 'ECRAN-SAISIE §7 quater.6 : la page dit « Ton échelle » sur les exercices de la même échelle, lue par la ' +
      'même fonction que la marche suivante.' },
  { notion: 'les marches d’une échelle, de la plus facile à la plus dure, et le rang d’une marche (le générateur de calisthénie)', pr: '195-U3',
    module: 'modele.js', fonction: 'marchesTriees', lecteurs: ['generateur.js', 'traces.js'],
    raison: 'MOTEUR §9.17 bis et 195 : le programme de calisthénie choisit une marche par échelle ; `echelle_rang` ne se lit que dans ' +
      '`modele.js`, le générateur passe par cette fonction.' },
  { notion: 'le rang d’une marche sur son échelle (`null` sans les colonnes)', pr: '195-U3',
    module: 'modele.js', fonction: 'rangDeLEchelle', lecteurs: ['generateur.js', 'traces.js'],
    raison: 'MOTEUR §9.17 bis et 195 : même raison que `marchesTriees` — une seule lecture de `echelle_rang`.' },
  { notion: 'la vue de « Ton échelle » (les marches, ta marche, la suivante, sa phrase)', pr: '127-U1',
    module: 'modele.js', fonction: 'vueEchelle', lecteurs: ['app.js'],
    parAilleurs: { 'app.js': ['vueEchelleDe'] },
    raison: 'ECRAN-SAISIE §7 quater.6 (maquette du 21/10) : la carte ne calcule rien — l’échelle du catalogue, les faits ' +
      'et la marche suivante ; la vue se rejoue contre la référence (`cas-127.json`).' },
  { notion: 'le meilleur d’un exercice tel que sa page l’écrit', pr: '127-U1',
    module: 'modele.js', fonction: 'texteMeilleure', lecteurs: ['rendu.js', 'app.js'],
    parAilleurs: { 'app.js': ['vueEchelleDe'] },
    raison: 'ECRAN-SAISIE §7 quater.6 : « Ton meilleur » sur chaque marche est le chiffre de la fiche de sa page, par ' +
      'le même formateur (venu de `rendu.js`).' },
  { notion: 'la date d’un meilleur sur « Ton échelle » (« mardi » sur 7 jours, sinon le mois)', pr: '127-U1',
    module: 'modele.js', fonction: 'quandDeLEchelle', lecteurs: ['app.js'],
    raison: 'ECRAN-SAISIE §7 quater.6 : la date d’un meilleur, par le formateur des dates (les jours et les mois ne ' +
      's’écrivent que dans `modele.js`).' },
  // 145 (ECRAN-SAISIE §7 quater.7) — « Tes échelles cette semaine ».
  { notion: 'les exercices d’échelle de la semaine écoulée (leurs séries de la semaine et de la semaine d’avant, la marche franchie)', pr: '145-U1',
    module: 'faits.js', fonction: 'echellesDeLaSemaine', lecteurs: ['app.js'],
    parAilleurs: { 'app.js': ['vueCarteEchelles'] },
    raison: 'ECRAN-SAISIE §7 quater.7 (maquette du 23/10/2026) : la carte de Saisie ne calcule rien — le fait se déclare ici ; ' +
      'l’app écrit les meilleures séries par le formateur unique, le modèle compose la carte.' },
  { notion: 'la vue de « Tes échelles cette semaine » (ta marche, la semaine, la suivante, ses ronds)', pr: '145-U1',
    module: 'modele.js', fonction: 'vueEchellesDeLaSemaine', lecteurs: ['app.js'],
    par: [],
    parAilleurs: { 'app.js': ['vueCarteEchelles'] },
    raison: 'ECRAN-SAISIE §7 quater.7 : elle relit « Ton échelle » (`vueEchelle`) et les faits de la semaine ; sans coach, ni ' +
      'phrase, ni ronds.' },
  { notion: 'les deux ronds des « deux séances de suite » (la condition de la carte « marche suivante », lue sur `deuxSeances`)', pr: '145-U1',
    module: 'moteur.js', fonction: 'rondsDeLaSuivante', lecteurs: ['app.js'],
    parAilleurs: { 'app.js': ['vueCarteEchelles'] },
    raison: 'ECRAN-SAISIE §7 quater.7 : aucune règle nouvelle — le seuil (`seuilDeMarche`) et le fondement de la consigne ' +
      '(`deuxSeances`) sont ceux de la carte « marche suivante ».' },
  { notion: 'la marche la plus haute d’une échelle, et « plus haute que » (la seule lecture de `echelle_rang` pour les faits)', pr: '145-U1',
    module: 'modele.js', fonction: 'marcheLaPlusHaute', lecteurs: ['faits.js', 'traces.js'],
    raison: 'ECRAN-SAISIE §7 quater.7 : le fait « marche franchie » compare des rangs ; la colonne ne se lit que dans `modele.js`.' },
  { notion: 'la marche plus haute qu’une autre (un rang strictement supérieur)', pr: '145-U1',
    module: 'modele.js', fonction: 'estPlusHaute', lecteurs: ['faits.js'],
    raison: 'ECRAN-SAISIE §7 quater.7 : compagnon de `marcheLaPlusHaute`, pour le même fait.' },
  { notion: 'la semaine d’une carte d’échelles (« 12 au 18 oct. »)', pr: '145-U1',
    module: 'modele.js', fonction: 'libelleDeLaSemaine', lecteurs: ['app.js'],
    raison: 'ECRAN-SAISIE §7 quater.7 : les mois et les chiffres des dates ne s’écrivent que dans `modele.js`.' },
  { notion: 'une zone par sa clé (bornes, libellé)', pr: '124-U1',
    module: 'moteur.js', fonction: 'zoneParCle', lecteurs: ['app.js', 'plan.js', 'routines.js', 'seance.js', 'pourquoi.js'],
    raison: 'les bornes d’une zone sont écrites une fois (`ZONES`) ; le plan et la démonstration les lisent par la clé. 193-3 : ' +
      'la zone d’une ligne de routine (`routines.zoneValide`) et la zone de plan copiée dans la séance (`seance.zoneDePlanValide`) ' +
      'se valident par la même table, jamais par une seconde liste de clés.' },
  { notion: 'la zone d\u2019un exercice remplac\u00e9 en s\u00e9ance (h\u00e9ritage de la ligne, plafond Mix hors barre)', pr: 'correctif 15/12/2026',
    module: 'moteur.js', fonction: 'zoneDuRemplacant', lecteurs: ['app.js'],
    raison: '15/12/2026 : un remplaçant sans zone retombait sur la déduction de son historique (hack squat en 9-12 dans un bloc Lourd) ; ' +
      'UNE fonction décide, l’app lui donne les faits (frère, isolation, poids du corps, barre, correction) et pose le résultat dans `zone_plan`.' },
  { notion: 'la zone qu’une habitude de reps range (le rangement, §9.1.2)', pr: 'correctif 12/12/2026',
    module: 'moteur.js', fonction: 'zoneDe', lecteurs: ['journal-seances.js', 'app.js', 'comment-decide.js', 'generateur.js', 'priorite.js'],
    raison: '26/12/2026 (« Un autre sport à côté ») : une ligne dont les reps baissent reprend la zone de ses nouvelles reps. 12/12/2026 : la zone écrite sur une ligne de routine par le programme construit (`deduiteDuProgramme`) est celle que le rangement ' +
      'donne aux reps de la ligne (hors Lourd et Mix) ; aucune seconde table de reps → zone n’est écrite ailleurs. 24/12/2026 : le générateur y lit la zone des ' +
      'barres en 3 × 5 du débutant qui monte par séance (`pourDebutant`).' },
  { notion: 'les charges de travail d’un exercice, séance par séance', pr: '124-U1',
    module: 'moteur.js', fonction: 'chargesDeTravailDe', lecteurs: ['app.js'],
    raison: 'MOTEUR §9.22 : le bilan du bloc et la tête des records de la page d’exercice lisent les charges de travail ' +
      'comme la consigne les lit (`contratDe`), jamais recalculées à l’écran.' },
  { notion: 'les périodes des décharges planifiées (que le compteur saute)', pr: '124-U1',
    module: 'moteur.js', fonction: 'periodesDecharge', lecteurs: ['app.js'],
    raison: 'une ENTRÉE du compteur, préparée par l’app : la décharge part du même jour que la carte qui se tait ' +
      '(`debutDecharge`).' },
  { notion: 'l’instant de l’arrêt d’un bloc (`arrete_a`, à défaut `modifie_a`)', pr: 'correctif 21/11/2026',   // I267
    module: 'moteur.js', fonction: 'arretDuBloc', lecteurs: ['app.js'],
    par: ['periodesDecharge', 'lignesDeZoneValides'],
    interdit: { motif: /statut === 'arrete' \? instant\(\w+\.modifie_a\)/,
                raison: 'l’arrêt lu sur l’horloge de fusion (`modifie_a`), qu’un renommage du dossier pousse (CONTRA-MARQUES §2)' },
    raison: 'MOTEUR §9.22 : la décharge vécue avant l’arrêt et les lignes de zone inertes d’un bloc arrêté lisent le même instant.' },
  { notion: 'les exercices qui ont progressé sur un bloc (l’observation du pari de programme)', pr: '124-U1',
    module: 'moteur.js', fonction: 'progresDuBilan', lecteurs: ['app.js'],
    raison: 'MOTEUR §9.22 : la carte de fin de bloc et l’observation écrite en base lisent le même nombre.' },
  { notion: 'le bloc en cours d’un dossier (un seul)', pr: '124-U1',
    module: 'moteur.js', fonction: 'blocEnCours', lecteurs: ['app.js', 'seance-proposee.js'],
    raison: 'MOTEUR §9.22 : la bibliothèque, « Arrêter », « Commencer » et la feuille du bloc lisent le même bloc ' +
      '(l’index `blocs_un_en_cours`).' },
  { notion: 'le badge du bloc (« Bloc Mix · semaine 2 sur 4 », « terminé »)', pr: '124-U1',
    module: 'moteur.js', fonction: 'badgeDuBloc', lecteurs: ['app.js'],
    raison: 'un format, sur la semaine du bloc (`semaineDuBloc`) : le coach ne commente pas l’assiduité.' },
  { notion: 'le libellé d’une zone de bloc (« Mix », « Mix (6-8) »)', pr: '124-U1',
    module: 'moteur.js', fonction: 'libelleZoneDeBloc', lecteurs: ['app.js', 'generateur.js'],
    raison: 'un format : la feuille du programme et la carte de fin de bloc nomment la zone de la même façon (193-2 : et la zone du jour sous la ligne de l’aperçu).' },
  { notion: 'le bloc terminé (sa fin passée, jusqu’au choix de la personne)', pr: '124-U1',
    module: 'moteur.js', fonction: 'blocTermine', lecteurs: ['app.js'],
    raison: 'MOTEUR §9.22 : la carte de fin de bloc et l’arrêt (fini ou arrêté) lisent la même fin.' },
  { notion: 'les blocs terminés, lus après coup dans Progression (statut « termine », du plus récent au plus ancien)', pr: 'correctif 13/12/2026',
    module: 'moteur.js', fonction: 'blocsTermines', lecteurs: ['app.js'],
    raison: 'MOTEUR §9.55 : la ligne « Blocs terminés » de Progression ; un seul prédicat, jamais un `statut === \'termine\'` écrit dans un écran.' },
  { notion: 'la carte d’un bloc terminé, en lecture seule (les lignes et les paris de `carteFinDeBloc`, sans geste ; ≥ 2 séances de travail par exercice)', pr: 'correctif 13/12/2026',
    module: 'moteur.js', fonction: 'carteDeBlocTermine', lecteurs: ['app.js'],
    parAilleurs: { 'app.js': ['blocsTerminesDuSommaire'] },
    raison: 'MOTEUR §9.55 : le constat après coup lit `bilanDuBloc` et `carteFinDeBloc` — aucune seconde fonction de bilan ; sa fenêtre (`fenetreDuBloc`, hors décharge) ' +
      'est aussi celle des records du bloc (`faits.recordsDeLaFenetre`).' },
  { notion: 'les lignes de zone qui comptent (celles d’un bloc arrêté avant son début sont ignorées)', pr: '124-U1',
    module: 'moteur.js', fonction: 'lignesDeZoneValides', lecteurs: ['app.js'],
    raison: 'MOTEUR §9.22 (53-2 ter) : LA seule lecture des zones de l’app (`zonesLues`) — le plan, le compteur, le ' +
      'report, l’étiquette et le rejeu lisent les mêmes lignes.' },
  { notion: 'les lignes de zone posées à l’arrêt d’un programme (la zone d’avant le programme)', pr: '124-U1',
    module: 'moteur.js', fonction: 'lignesDArret', lecteurs: ['app.js'],
    raison: 'MOTEUR §9.22 (53-2 ter) : la règle de l’arrêt (sauf un exercice corrigé pendant le programme) vit dans ' +
      'le moteur ; l’app pose ce qu’elle rend.' },
  // 132 (MOTEUR §10 ter, ECRAN-SAISIE §3 ter.6) — les élastiques par leur nom : une liste de Ma salle est une salle dont
  // les crans sont des noms. Une seule source, portée de `elastiques132.py` (cas-132.json, 0 écart) ; aucun écran ne
  // recalcule un ordre ou un cran (ni `chargesVirtuelles`, ni `rattacher` hors du profil).
  { notion: 'la liste d’élastiques d’un exercice (grands ou mini-bandes, selon `type_elastique`)', pr: '132-U1',
    module: 'profil.js', fonction: 'listeDe', lecteurs: ['app.js'],
    par: ['parNom', 'elastiqueDeSerie', 'chargePourLeMoteur', 'salleElastique'],
    raison: 'MOTEUR §10 ter : le catalogue dit la liste (`type_elastique`), Ma salle la donne ; la grille ouvre cette liste.' },
  { notion: 'l’exercice noté par le nom de l’élastique (résistance toujours ; aide si « par son nom »)', pr: '132-U1',
    module: 'profil.js', fonction: 'parNom', lecteurs: ['app.js'], par: ['salleElastique'],
    raison: 'MOTEUR §10 ter : une seule définition ; la salle de l’exercice, la grille et l’objectif la lisent.' },
  { notion: 'les charges virtuelles d’une liste (l’ordre, dans le sens où monter est plus dur)', pr: '132-U1',
    module: 'profil.js', fonction: 'chargesVirtuelles', lecteurs: [],
    par: ['chargePourLeMoteur', 'salleElastique'],
    raison: 'MOTEUR §10 ter : aide −3, −2, −1 ; résistance 3, 2, 1. Jamais affichées, jamais écrites ; aucun écran ne les calcule.' },
  { notion: 'le rattachement d’une aide notée en kg (le kg EXACT d’un élastique déclaré)', pr: '132-U1',
    module: 'profil.js', fonction: 'rattacherElastique', lecteurs: [], par: ['elastiqueDeSerie'],
    raison: 'MOTEUR §10 ter : un 20 kg sans élastique de 20 kg ne devient pas « Rouge » ; jamais le plus proche.' },
  { notion: 'l’élastique d’une série au sens du coach (un nom absent de la liste : neutre, jamais deviné)', pr: '132-U1',
    module: 'profil.js', fonction: 'elastiqueDeSerie', lecteurs: ['app.js'], par: ['chargePourLeMoteur', 'meilleurElastique'],
    raison: 'MOTEUR §10 ter : la consigne, le meilleur et la grille lisent la même série.' },
  { notion: 'la charge qu’une série d’un exercice noté par nom donne au moteur (`null` : neutre)', pr: '132-U1',
    module: 'profil.js', fonction: 'chargePourLeMoteur', lecteurs: ['app.js', 'plan.js'],
    raison: 'MOTEUR §10 ter : l’historique (l’app) et la séance du jour (le plan) passent par elle ; les neutres sortent.' },
  { notion: 'la salle d’un exercice noté par nom (ses charges virtuelles et leurs noms)', pr: '132-U1',
    module: 'profil.js', fonction: 'salleElastique', lecteurs: [], par: ['salleDeLExercice'],
    raison: 'MOTEUR §10 ter : `salleDeLExercice`, étendue, la rend au moteur ; tout le §10 bis s’applique tel quel.' },
  { notion: 'ce qui part en base pour une série notée par nom (le nom ; −kg déclaré d’une aide, sinon NULL)', pr: '132-U1',
    module: 'profil.js', fonction: 'ecrireSerie', lecteurs: ['app.js'],
    raison: 'MOTEUR §10 ter : la charge virtuelle n’est jamais écrite ; `sets.elastique` le nom, `sets.charge_kg` le kg déclaré.' },
  { notion: 'le meilleur d’un exercice noté par nom (le plus dur, puis le plus de reps)', pr: '132-U1',
    module: 'profil.js', fonction: 'meilleurElastique', lecteurs: ['app.js'],
    raison: 'MOTEUR §10 ter : calculé à l’affichage (un record est immuable, l’ordre d’une liste peut changer).' },
  { notion: 'le formateur d’une série notée par nom (« Noir × 12 »)', pr: '132-U1',
    module: 'modele.js', fonction: 'affichageElastique', lecteurs: ['profil.js', 'rendu.js', 'app.js', 'faits.js', 'social.js', 'plan.js'],
    raison: 'ECRAN-SAISIE §3 ter.6 : le formateur unique écrit « Noir × 12 » partout (journal, détail, page d’exercice, ' +
      'récap, fil, séance d’ami, direct du groupe, « préc. »).' },
  { notion: 'la ligne de zone qui commence un bloc', pr: '124-U1',
    module: 'moteur.js', fonction: 'ligneDeDebutDeBloc', lecteurs: ['app.js'],
    raison: 'MOTEUR §9.10 (53-2 bis) : « Nouveau bloc » et « · bloc » se disent sur la même ligne.' },
  { notion: 'la salle en vigueur pour une charge (ses crans, l’isolation)', pr: '124-U1',
    module: 'moteur.js', fonction: 'salleEnVigueur', lecteurs: ['objectif.js', 'plan.js'],
    raison: 'MOTEUR §10 bis (108) : le plan et l’objectif lisent la même salle (une barre chargée n’est pas concernée).' },
  { notion: 'la charge la plus lourde de la salle déclarée', pr: '124-U1',
    module: 'moteur.js', fonction: 'maxDeLaSalle', lecteurs: ['objectif.js'],
    raison: 'MOTEUR §10 bis (108) : la plus lourde se lit sur les crans de la salle (`chargesDeLaSalle`), une fois.' },
  { notion: 'les noms des muscles, accordés (« tes pectoraux », « ton grand dorsal »)', pr: '124-U1',
    module: 'moteur.js', fonction: 'motsDesMuscles', lecteurs: ['generateur.js'],
    raison: 'un format de la voix du coach : les noms et leur accord sont écrits une fois (`Semaine.tonMuscle`).' },
  { notion: 'la phase effective (vide ou inconnue : maintien)', pr: '124-U2',
    module: 'profil.js', fonction: 'phaseDe', lecteurs: ['app.js', 'plan.js'],
    parAilleurs: { 'plan.js': ['phaseDuPlan'] },
    interditAilleurs: { motif: /(['"])prise_de_masse\1\s*,\s*(['"])maintien\2|===\s*(['"])prise_de_masse\3\s*\|\|/,
      raison: 'la liste des phases écrite en dur : lire `Profil.PHASES_EN_BASE` ou `Profil.phaseDe`' },
    raison: 'audit du 16/10/2026 (01 #14) : le plan (`PHASES_DU_PLAN`) et le questionnaire (`phaseSaisie`) recopiaient la ' +
      'liste du profil, et le plan son défaut (« maintien ») ; une liste, un défaut, au profil.' },
  { notion: 'la visée acceptée (le levier « Viser N reps ») qui rallonge le plafond de la plus lourde', pr: 'correctif 26/10/2026',
    module: 'moteur.js', fonction: 'rallongeAcceptee', lecteurs: ['app.js'],
    raison: 'MOTEUR §10 bis (175) : la visée acceptée se lit sur les paris (`marchesDesParis`), une fois ; l\u2019app la passe aux options de ' +
      'la consigne, qui allonge le plafond par `plafondALaSalle` (la seule définition).' },
  { notion: 'la visée acceptée dépasse le plafond d\u2019une consigne figée au maintien', pr: 'correctif 26/10/2026',
    module: 'moteur.js', fonction: 'rallongeChangeLePlafond', lecteurs: ['app.js'],
    raison: 'MOTEUR §10 bis (175) : la consigne figée se recalcule une fois la visée acceptée ; la comparaison des charges reste au moteur.' },
  { notion: 'deux charges égales (au centième)', pr: '124-U2',
    module: 'moteur.js', fonction: 'memeCharge', lecteurs: ['plan.js'],
    parAilleurs: { 'plan.js': ['memeChargeOuVides'] },
    raison: 'audit du 16/10/2026 (01 #14) : deux `memeCharge`, deux sémantiques (le plan rendait vrai pour deux vides, le ' +
      'moteur faux) ; une arithmétique, au moteur, et la règle des vides nommée dans le plan (`memeChargeOuVides`).' },
  { notion: 'la zone force (Lourd, Mix)', pr: '124-U2',
    module: 'moteur.js', fonction: 'estZoneForce', lecteurs: ['plan.js', 'app.js', 'generateur.js'],
    par: ['marcheIsoleeBrute', 'degressivePossible'],
    interditAilleurs: { motif: /(['"])lourd\1\s*,\s*(['"])mix\2|===\s*(['"])lourd\3\s*\|\|[^;]*===\s*(['"])mix\4|!==\s*(['"])lourd\5\s*&&[^;]*!==\s*(['"])mix\6/,
      raison: 'la zone force écrite en dur (« lourd », « mix ») : passer par `Moteur.estZoneForce`' },
    raison: 'audit du 16/10/2026 (06 #16, 01 #14) : `ZONES_FORCE` et `ZONES_DE_BLOC` étaient deux listes identiques dans ' +
      'le moteur, et « lourd ou mix » s’écrivait en littéral dans le plan (la série de plus, I23, I48) et la démonstration.' },
  { notion: 'la médiane d’une liste de nombres', pr: '124-U1',
    module: 'modele.js', fonction: 'mediane', lecteurs: ['moteur.js', 'equilibres.js', 'faits.js', 'routines.js', 'importhevy.js'],
    raison: 'MOTEUR §8.2, §9.1.2 : la moyenne des deux du milieu pour une longueur paire ; les habitudes et le programme ' +
      'déduit la lisent, puis arrondissent par `Routines.arrondiDeduit`.' },
  // 185 (ECRAN-SAISIE « La question de vraisemblance », MOTEUR §9.2) — une saisie n'est pas forcément vraie.
  { notion: 'la vraisemblance d’une série saisie (la question « 152 kg ? Ton meilleur ici : 127,5 kg. »)', pr: '185-U1',
    module: 'faits.js', fonction: 'vraisemblanceDeLaSerie', lecteurs: ['app.js'],
    raison: 'ECRAN-SAISIE (185) : une fonction PURE compare la série tapée à l’historique de l’exercice, à la consigne du jour ' +
      'et à la série d’avant ; elle rend `null` ou une question dont chaque bouton dit ce que l’écran écrit. L’écran ' +
      'l’appelle avant d’écrire la série et n’en décide rien ; aucun seuil n’est écrit ailleurs.' },
  { notion: 'la question du record confirmé (plus de 20 % au-dessus du meilleur, avant le journal immuable)', pr: '185-U1',
    module: 'faits.js', fonction: 'questionDuRecord', lecteurs: ['app.js'],
    raison: 'ECRAN-SAISIE (185, cas 5) : le journal des records est immuable ; une hausse confirmée de plus de 20 % demande ' +
      'un mot de plus avant d’y entrer. La règle vit avec la vraisemblance, l’écran n’en lit que la question.' },
  { notion: 'le max qui règle la semaine de mesure (la force du moment, figée avant le premier jour)', pr: 'correctif 26/12/2026',
    module: 'faits.js', fonction: 'maxDuMomentAvantLeTest', lecteurs: ['app.js'],
    parAilleurs: { 'app.js': ['semaineDeTestDesEntrees', 'barresTestablesLe', 'poserLesParisDeTest', 'ouvrirSemaineDeTest'] },
    raison: 'delta 2026-12-26-mesure-force-du-moment : la montée, les essais, la série de mesure et le pari partent de la force du moment, jamais ' +
      'du meilleur calcul de toute la vie. Il se fige AVANT la semaine (sinon un essai déplacerait le suivant). Un fait, l’écran ne calcule rien.' },
  { notion: 'la série d’où vient le max qui règle la semaine de mesure (ses reps : le défaut prudent au-delà de 5)', pr: 'correctif 26/12/2026',
    module: 'faits.js', fonction: 'seriesDuMaxDuMoment', lecteurs: ['app.js'],
    raison: '202 (MOTEUR §9.32) : les reps remontent avec le nombre ; le plan et la feuille « Semaine de mesure » du Profil les ' +
      'donnent à la MÊME règle (`Moteur.testModeParDefaut`). Un fait, jamais une règle dans l’écran.' },
  { notion: 'la force du moment (six semaines finissant à la dernière séance ; la meilleure preuve ; à fond tient jusqu’à mieux, un raté jusqu’à aussi bien)', pr: 'correctif 26/12/2026',
    module: 'moteur.js', fonction: 'forceDuMoment', lecteurs: ['faits.js'],
    raison: 'delta 2026-12-26-mesure-force-du-moment : une règle, une fonction. `Modele.recordsDeLExercice(...).unRM` reste le record de toute la vie.' },
  { notion: 'le max mesuré par une semaine de mesure (prioritaire 90 jours sur l’estimation)', pr: '193-U4',
    module: 'moteur.js', fonction: 'testMesureValable', lecteurs: ['modele.js', 'faits.js'],
    parAilleurs: { 'faits.js': ['pointsDeLExercice'] },
    raison: '193-4 (MOTEUR §9.32) : `recordsDeLExercice` expose le max mesuré comme `unRM` daté « mesuré » pendant 90 jours ; la règle de ' +
      'validité est au moteur, `modele.js` la lit, l’écran montre « Max mesuré ». Jamais une ligne du journal des records. ' +
      '275 (§9.51.6.7) : la courbe montre ce même max mesuré, à part de ses points (`pointsDeLExercice`), par la même règle des 90 jours.' },
  { notion: 'le meilleur max estimé d’avant la séance (ce que lisent les chauffes : `unRM`, jamais le plancher)', pr: 'correctif 15/11/2026',
    module: 'faits.js', fonction: 'maxEstimesAvantLeTest', lecteurs: ['app.js'],
    parAilleurs: { 'app.js': ['e1rmsDesExercices'] },
    raison: 'MOTEUR §9.51.4 : les chauffes (`e1rms` du plan) lisent `unRM` (la meilleure projection de 3 à 10 reps, ou le max mesuré) et jamais `force` ' +
      '(I172). Depuis le 26/12/2026, la semaine de mesure et ses paris lisent `maxDuMomentAvantLeTest`.' },
  // ── 188-1 — « TA SEMAINE ET TES ÉQUILIBRES » (MOTEUR §9.27) ──
  { notion: 'le sens d’un tirage ou d’une poussée (horizontal, vertical : le `schema_mouvement` du catalogue)', pr: '188-U1',
    module: 'modele.js', fonction: 'sensDuMouvement', lecteurs: ['equilibres.js'],
    raison: 'Les cartes d’équilibre comparent le tirage et la poussée à l’horizontale, puis à la verticale : UNE lecture de ' +
      '`schema_mouvement` (avec `cousinsDe`), jamais lue à la main ailleurs (la garde `interditAilleurs` de la famille).' },
  { notion: 'une série directe de tirage (grand dorsal ou haut du dos en principal)', pr: '188-U1',
    module: 'generateur.js', fonction: 'estTirage', lecteurs: ['equilibres.js', 'construction.js'],
    raison: 'La relecture de la semaine (66A) et les cartes d’équilibre (188-1) comptent le tirage par la même définition : ' +
      'deux listes de « tirage » diraient deux rapports différents pour la même semaine.' },
  { notion: 'une série directe de poussée (pectoraux en principal, ou le militaire et ses variantes)', pr: '188-U1',
    module: 'generateur.js', fonction: 'estPoussee', lecteurs: ['equilibres.js', 'construction.js'],
    raison: 'La relecture de la semaine (66A) et les cartes d’équilibre (188-1) comptent la poussée par la même définition.' },
  { notion: 'la barre d’un exercice (elle-même, ou une variante à la barre)', pr: '188-U1',
    module: 'generateur.js', fonction: 'familleDeBarre', lecteurs: ['equilibres.js', 'faits.js', 'plan.js', 'app.js', 'construction-par-cibles.js', 'ou-ca-lache.js', 'construction.js'],
    parAilleurs: { 'app.js': ['famillesDeBlocs'] },
    raison: 'La carte « Tes priorités, faites ou non » compte les séries d’une barre (et de ses variantes à la barre) par la ' +
      'définition de la relecture (66A), pas par une seconde liste. Lot F (I241) : le plan lit la même famille pour le plancher de ' +
      'réserve par barre (squat, couché, soulevé, militaire et leurs variantes à la barre), jamais une liste à part.' },
  // ── 221 — LE BLOC HYPERTROPHIE (MOTEUR §19.2, amendement 221) ──
  { notion: 'les zones qu’un bloc propose selon l’objectif (Hypertrophie seulement en Muscle et Les deux)', pr: '221-U1',
    module: 'moteur.js', fonction: 'zonesDeBloc', lecteurs: [],
    raison: 'MOTEUR §19.2 (221) : une seule liste, lue par la création d’un bloc et par `zonesDuBlocEnCours` (la feuille du bloc) ; aucun écran ne la recopie.' },
  { notion: 'les zones de la feuille du bloc : celles de l’objectif, plus la zone du bloc en cours', pr: 'correctif 23/12/2026',
    module: 'moteur.js', fonction: 'zonesDuBlocEnCours', lecteurs: ['app.js'], parAilleurs: { 'app.js': ['rendreFeuilleProgramme'] },
    raison: 'La feuille et `ajusterBlocEnCours` lisent la même liste : ce que l’écran propose est ce que le moteur accepte, même si le but a changé.' },
  { notion: 'la zone qu’un bloc donne à un exercice (grosse série gardée, soulevé en Mix, accessoires libres)', pr: '221-U2',
    module: 'moteur.js', fonction: 'structureDeBloc', lecteurs: ['app.js', 'plan.js'], parAilleurs: { 'app.js': ['rendreFeuilleProgramme'] },
    raison: 'MOTEUR §19.2 (221) : `zonesPosees`, l’écran de la feuille et I114 lisent la même structure.' },
  { notion: 'la grosse série d’un bloc Hypertrophie au jour d’une consigne (une série suivie, pas l’escalier)', pr: '228-U1',
    module: 'moteur.js', fonction: 'structureDeBlocDuJour', lecteurs: ['app.js', 'plan.js'], parAilleurs: { 'app.js': ['optionsDeConsigne'] },
    raison: 'MOTEUR §19.2 (228) : le plan et la consigne lisent la même structure du bloc ; l’écran ne la recalcule pas.' },
  { notion: 'la grosse série gardée par défaut (Les deux oui, Muscle non)', pr: '221-U3',
    module: 'moteur.js', fonction: 'grosseSerieParDefaut', lecteurs: ['app.js'], parAilleurs: { 'app.js': ['ouvrirProgramme'] },
    raison: 'MOTEUR §19.2 (221) : le défaut vit dans le moteur ; l’écran ne le recopie pas.' },
  { notion: 'la phrase du Pourquoi du bloc Hypertrophie', pr: '221-U4',
    module: 'moteur.js', fonction: 'phraseBlocHypertrophie', lecteurs: ['app.js'], parAilleurs: { 'app.js': ['rendreFeuilleProgramme'] },
    raison: 'Voix du coach (I26) : la phrase et ses bornes sortent du moteur, la carte de fin et la feuille la disent pareil.' },
  { notion: 'le passage d’un bloc en cours à une autre zone (la semaine et la décharge gardées)', pr: '221-U5',
    module: 'moteur.js', fonction: 'ajusterBlocEnCours', lecteurs: ['app.js'], parAilleurs: { 'app.js': ['blocAjuste'] },
    raison: 'MOTEUR §19.2 (221) : le bloc ajusté garde son identifiant, son début, sa durée et sa décharge ; l’écran ne le refait pas.' },
  // ── 190 — « MA SALLE : LE PLUS PETIT DISQUE ET LA BARRE DE TRACTION » (MOTEUR §10.2) ──
  { notion: 'le pas de la barre (2 × le plus petit disque de la salle, sinon le repli de 2,5 kg)', pr: '190-U1',
    module: 'moteur.js', fonction: 'pasDeLaBarre', lecteurs: ['questionnaire.js'],
    par: ['repliDe', 'pasMaxDuMateriel', 'pasDeChauffe'],
    raison: 'Le cran de la consigne, du test, de la réaction, de la reprise, du calage, du dépassement, du hors-palier et des ' +
      'chauffes est LE MÊME pas de barre ; l’écran du questionnaire l’appelle pour la charge de départ au lieu d’un 2,5 écrit à ' +
      'part. Un nombre de plus (un 2,5 dans un autre fichier) dirait deux crans pour la même barre.' },
  { notion: 'la lecture des disques de la salle par le moteur (branchée par l’app au démarrage)', pr: '190-U1',
    module: 'moteur.js', fonction: 'brancherDisquesDeLaSalle', lecteurs: ['app.js'],
    raison: 'Le moteur ne lit pas le profil : l’app lui branche UNE lecture (`Profil.salleDe`), appelée à chaque calcul : le pas de la barre ' +
      '(`plusPetitDisquePresent`) et la dégressive (`disquesPresentsDe`) lisent la même salle que la feuille « Disques » (26/12/2026).' },
  { notion: 'la lecture de la barre de la salle par le moteur (branchée par l’app au démarrage)', pr: 'correctif 20/11/2026',
    module: 'moteur.js', fonction: 'brancherBarreDeLaSalle', lecteurs: ['app.js'],
    raison: 'La barre vide des chauffes est celle de la salle (`ma_salle.barre_kg`) : le moteur ne lit pas le profil, l’app lui branche ' +
      'UNE lecture (`Profil.barreDe`), comme le plus petit disque — jamais un 20 kg écrit à part.' },
  { notion: 'un exercice qui demande une barre de traction (tractions et variantes, relevés suspendus, rowing inversé…)', pr: '190-U1',
    module: 'profil.js', fonction: 'demandeUneBarreDeTraction', lecteurs: ['generateur.js', 'app.js'],
    parAilleurs: { 'generateur.js': ['demandeUneBarreFixe'] },
    raison: 'Le générateur, la mention « demande une barre fixe », les échanges d’exercice, la recherche et les marches d’échelle ' +
      'lisent UNE définition (le catalogue n’a pas de colonne qui le dise) : une liste de deux slugs laissait passer le relevé ' +
      'de genoux suspendu à la maison (G-maison-suspendu du bêta-test).' },
  // ── 205 — « MES DISQUES » : LE PLUS PETIT DISQUE PRÉSENT donne le cran de la barre (MOTEUR §10.2) ──
  { notion: 'le plus petit disque PRÉSENT de la salle (disques_absents, à défaut l’ancien plus_petit_disque)', pr: '205-U1',
    module: 'moteur.js', fonction: 'plusPetitDisquePresent', lecteurs: ['profil.js', 'questionnaire.js'],
    raison: 'Le cran de la barre (190) a UNE source : le moteur (salle branchée) et le questionnaire (charge de ' +
      'départ, récapitulatif) l’appellent toutes deux ici ; aucun autre fichier ne relit `ma_salle.plus_petit_disque` ni `disques_absents` ' +
      'pour décider.' },
  { notion: 'les disques présents d’une salle (les 10 disques standard moins ceux qu’elle n’a pas)', pr: '205-U1',
    module: 'moteur.js', fonction: 'disquesPresentsDe', lecteurs: ['profil.js'],
    raison: 'La feuille « Disques » et les puces de Ma salle lisent la même liste de disques présents.' },
  { notion: 'les disques absents d’une salle (déclarés, déduits de l’ancien disque, ou le défaut 25 / 15 / 1 / 0,5 / 0,25)', pr: '205-U1',
    module: 'moteur.js', fonction: 'disquesAbsentsDe', lecteurs: ['profil.js'],
    raison: 'Le geste d’une puce (griser, rendre) part de la même lecture que le cran de la barre.' },
  { notion: 'le poids de la barre de la salle (20 kg sans réponse)', pr: '205-U1',
    module: 'moteur.js', fonction: 'barreDeLaSalle', lecteurs: ['profil.js'],
    raison: 'Le poids de la barre (`ma_salle.barre_kg`) se lit en un seul endroit ; la feuille « Disques » le prend de `Profil.barreDe`.' },
  { notion: 'la charge décomposée en disques par côté (calcul pur, jamais d’arrondi)', pr: '205-U1',
    module: 'moteur.js', fonction: 'decomposerCharge', lecteurs: ['app.js', 'faits.js'],
    parAilleurs: { 'faits.js': ['lectureDesInsolites'] },
    raison: 'La feuille « Disques » affiche la décomposition de la charge et de toutes les charges du jour ; l’écran ne calcule rien lui-même. ' +
      'Succès insolites : « Introuvables » demande si la charge veut un disque de 1,25 kg, par le même calcul.' },
  // ── 189 — « LA FATIGUE SUR PLUSIEURS SEMAINES » (MOTEUR §14.11) ──
  { notion: 'le constat de la baisse générale, sans carte (« Juste un carnet », une ligne du Parcours)', pr: '189-U1',
    module: 'moteur.js', fonction: 'constatDeBaisse', lecteurs: ['app.js'],
    parAilleurs: { 'app.js': ['constatDeFatigue'] },
    raison: 'Le Parcours dit en une ligne ce que la carte dirait, par la MÊME mesure (`baisseGenerale`) et les mêmes mots ' +
      '(`phraseBaisse`) ; « Juste un carnet » n’a ni carte ni pari, l’écran ne mesure rien lui-même.' },
  { notion: 'le jugement du pari d’une carte de baisse (« tes séries reviennent au niveau d’avant dans les 3 semaines »)', pr: '189-U1',
    module: 'moteur.js', fonction: 'observationBaisse', lecteurs: ['app.js'],
    parAilleurs: { 'app.js': ['observerEscalier'] },
    raison: 'L’observation d’un pari se pose par la file, à l’app ; la règle (la valeur du milieu de la fenêtre suivante, 98 % de ' +
      'celle d’avant) est au moteur, sur la même matière que la carte (`faits.entreeFatigue`).' },
  { notion: 'la décision « une série de moins » est-elle encore valable (la sèche où elle a été donnée dure)', pr: '189-U1',
    module: 'moteur.js', fonction: 'serieDeMoinsValable', lecteurs: ['app.js'],
    parAilleurs: { 'app.js': ['serieDeMoinsActive'] },
    raison: 'Une réponse du profil (`cartes_semaine.fatigue_seche`) vaut pour UNE sèche : une autre sèche (un autre « depuis ») ne la ' +
      'rallume jamais en silence. L’app donne au plan le fait, le plan décide des lignes.' },
  { notion: '« hors de ma salle » (le matériel déclaré, ou la barre de traction dite absente)', pr: '190-U1',
    module: 'profil.js', fonction: 'estHorsDeMaSalle', lecteurs: ['app.js', 'routines.js'],
    parAilleurs: { 'routines.js': ['horsMateriel'], 'app.js': ['horsDuMateriel'] },
    raison: 'Les frères, les cousins, la recherche et ses mentions rangent après ce que ta salle n’a pas : la règle du matériel ' +
      '(60-1) et celle de la barre de traction passent par la même fonction, jamais par deux tests écrits côte à côte.' },
  { notion: 'pas de barres parallèles hors d’une salle (dips ni dits ni déjà faits)', pr: 'correctif 26/12/2026',
    module: 'profil.js', fonction: 'sansBarresParalleles', lecteurs: ['app.js', 'generateur.js'],
    parAilleurs: { 'app.js': ['sansBarresParalleles'], 'generateur.js': ['faisableEnCalisthenie'] },
    raison: 'le catalogue note les dips « aucun » matériel : le programme de calisthénie et « Remplacer » les rangent par la même règle.' },
  { notion: 'la version de départ au poids du corps, pour cette personne', pr: 'correctif 26/12/2026',
    module: 'generateur.js', fonction: 'departDeLaPersonne', lecteurs: ['construction-par-cibles.js'],
    raison: 'une table (`VERSIONS_DE_DEPART`), lue par le programme, l’ajout par cibles et « Je n’en veux pas » ; jamais une liste de versions ailleurs.' },
  // 194-1 (MOTEUR §9.31) — la mobilité en fin de séance : une table zone -> exercices, dans le moteur ; trois lectures de faits.
  { notion: 'les zones raides déclarées (`profiles.zones_raides`, v2_124 ; NULL = pas répondu, [] = aucune)', pr: '194-U1',
    module: 'moteur.js', fonction: 'zonesRaidesConnues', lecteurs: ['app.js', 'plan.js'],
    raison: 'le profil écrit la liste (`Profil.zonesRaidesValides`, la saisie), l’app ne la passe au plan que si le moteur la reconnaît : une seule liste de clés (la table du moteur), rapprochée de celle du Profil par un test.' },
  { notion: 'la zone raide qu’un exercice de mobilité travaille (table du moteur, 194-1)', pr: '194-U1',
    module: 'moteur.js', fonction: 'zoneDeMobilite', lecteurs: ['faits.js', 'etirements.js'],
    raison: 'les minutes de la semaine par zone (`faits.minutesDeMobiliteParZone`) lisent la MÊME table que le bloc : un exercice, une zone, une seule définition.' },
  { notion: 'les secondes d’une tenue de mobilité, par côté (celles de sa zone, dose brève après une séance)', pr: 'correctif 26/12/2026',
    module: 'moteur.js', fonction: 'dureeDeMobilite', lecteurs: ['app.js', 'etirements.js', 'plan.js'],
    raison: 'le chrono des deux côtés tient la durée que la table du moteur donne à l’étirement ; ni l’écran ni la liste du jour n’écrivent un nombre de secondes.' },
  { notion: 'les deux côtés d’une tenue (étirement fait de chaque côté, 194-1)', pr: '194-U1',
    module: 'moteur.js', fonction: 'coteDeMobilite', lecteurs: ['faits.js'],
    raison: 'les minutes du bloc proposé et celles de la semaine comptent une tenue unilatérale deux fois, par la même fonction.' },
  // 197 (MOTEUR §9.36) — Forme et santé : la borne des 65 ans est celle de la prudence de montée, une seule définition.
  { notion: 'l’âge de 65 ans et plus (équilibre au générateur, puissance au plan, prudence de montée)', pr: '197-U1',
    module: 'moteur.js', fonction: 'plusDe65Ans', lecteurs: ['profil.js'],
    raison: 'le profil lit `date_naissance` et donne l’âge ; la borne (`AGE_PLAFOND_BAS`) est celle de `prudenceDeMontee` : jamais deux 65 écrits côte à côte.' },
  // 201 (MOTEUR §9.38) — D'où ça vient, et les mots du coach : un registre, lu partout.
  { notion: 'les sources d’une règle (le registre `SOURCES`, la ligne « D’où ça vient » du Pourquoi)', pr: '201-U1',
    module: 'moteur.js', fonction: 'sourcesDeRegles', lecteurs: ['plan.js', 'reco.js'],
    raison: 'le plan choisit les clés des règles qu’un « Pourquoi » applique, le moteur dit leurs sources : aucun écran n’écrit ni ne devine une source.' },
  // 18/12/2026 — la reco du coach sur un choix : la règle de la décharge prévue est LUE par `reco.js`, jamais recopiée.
  { notion: 'le défaut de la décharge prévue (Continuer ou Décharge selon l’objectif et l’ancienneté)', pr: 'correctif 18/12/2026',
    module: 'moteur.js', fonction: 'dechargeParDefaut', lecteurs: ['reco.js', 'app.js'],
    raison: 'la reco « Conseillé pour toi » de la décharge prévue lit le même défaut que la carte du plan : deux lectures divergentes afficheraient « Continuer » sous une reco « Décharge ».' },
  { notion: 'les mots du coach (le lexique fixe, une phrase chacun, sa source)', pr: '201-U1',
    module: 'moteur.js', fonction: 'lexique', lecteurs: ['app.js'],
    raison: 'l’écran Profil › Les mots du coach lit la liste ; il ne compose aucune définition.' },
  { notion: 'la définition d’un mot du coach (la feuille d’une puce)', pr: '201-U1',
    module: 'moteur.js', fonction: 'motDuLexique', lecteurs: ['app.js'],
    raison: 'les puces de la séance ouvrent la définition de leur mot : la même entrée du lexique que l’écran Profil.' },
  { notion: 'le repos réel d’un exercice (l’écart entre deux séries validées du même exercice)', pr: 'correctif 04/11/2026',
    module: 'moteur.js', fonction: 'reposReelHabituel', lecteurs: ['faits.js'],
    raison: '233 — le repos n’est pas la valeur du minuteur : en superset, 90 s réglées font ~3 min. Une seule arithmétique, lue par ' +
      'la règle du repos long (188-2) via `faits.reposReelsDe`, et par la réaction « repos réel court » (236).' },
  { notion: 'le temps par série de la personne (ce qui sépare deux séries, au-delà du repos prévu)', pr: 'correctif 23/12/2026',
    module: 'moteur.js', fonction: 'tempsParSerie', lecteurs: ['faits.js', 'app.js'],
    par: [],
    parAilleurs: { 'faits.js': ['tempsParSerie'], 'app.js': ['parSerieDeLaPersonne'] },
    raison: 'MOTEUR §9.18 (delta « la vraie durée ») : la durée dite et la coupe demandée lisent la même mesure, par `parSerieDeLaPersonne`. L’une sans l’autre promettrait ' +
      '« tenir en 60 min » pour 72 vraies minutes. La création du programme, la décharge et les équilibres gardent l’estimation générale.' },
  { notion: 'un exercice au temps ou à la distance (sa série se dure, elle ne se compte pas en reps), pour l’estimation', pr: 'correctif 23/12/2026',
    module: 'moteur.js', fonction: 'enDuree', lecteurs: ['faits.js'],
    raison: 'la mesure du temps par série écarte les exercices que `dureeExercice` compte déjà par leur durée : la même question, la même réponse.' },
  { notion: 'un jour dans une période allégée (bornes comprises)', pr: 'correctif 23/12/2026',
    module: 'moteur.js', fonction: 'dansPeriodes', lecteurs: ['faits.js', 'equilibres.js', 'courbe.js'],
    raison: 'equilibres.js en portait une copie (`dansUnePeriode`), retirée le 23/12/2026. courbe.js (25/12/2026) : le trajet ne commence ni ne finit sur une décharge.' },
  { notion: 'une coupe jugée sur la semaine (le programme qu’on construit, la séance du jour)', pr: 'correctif 23/12/2026',
    module: 'construction-par-cibles.js', fonction: 'gardienDeLaSemaine', lecteurs: ['construction.js', 'app.js'],
    parAilleurs: { 'construction.js': ['raccourcirLeProgramme'], 'app.js': ['optionsDeLaCoupe'] },
    raison: 'une seule règle pour les deux coupes : d’abord ce qui n’abîme rien, puis le détail, puis l’équilibre de la semaine (`degatDeLaCoupe`).' },
  { notion: 'les muscles qu’une coupe fait passer sous le repère bas de la semaine', pr: 'correctif 23/12/2026',
    module: 'construction-par-cibles.js', fonction: 'groupesSousLePlancher', lecteurs: ['app.js'],
    parAilleurs: { 'app.js': ['phraseDeLaSemaineCoupee'] },
    raison: 'la phrase dite AVANT la séance (`phraseDeLaCoupe`) lit `Modele.PLANCHER_DE_SERIES`, aucun nombre recopié ; le temps restant, une décharge et un bilan n’en disent rien.' },
  // 242 — la note de la dernière fois : un fait, une lecture, aucun lecteur du coach.
  { notion: 'la note de la dernière fois (la dernière note écrite sur l’exercice, consigne de la routine exclue)', pr: '242-U1',
    module: 'faits.js', fonction: 'noteDeLaDerniereFois', lecteurs: ['app.js'],
    raison: 'l’écran de séance montre la note de la dernière fois sous le nom de l’exercice ; le fait vit dans `faits.js`, aucune règle du coach ne le lit.' },
  { notion: 'la note affichée d’un exercice (épinglée, de la dernière fois, ou masquée)', pr: '242-U1',
    module: 'faits.js', fonction: 'noteDeLExercice', lecteurs: ['app.js'],
    raison: 'l’écran lit `profiles.notes_exercices` et le fait de la dernière fois par UNE fonction : la note épinglée prime, « Ne plus afficher » masque la série désignée.' },
  // 25/12/2026 — la fiche des machines : un module pur, lu par app.js seulement.
  { notion: 'où en est la fiche d’une machine (le choix du modèle, ouverte, à noter, réglage noté, lien seul)', pr: 'correctif 25/12/2026',
    module: 'fiches-machines.js', fonction: 'exerciceQuiAttend', lecteurs: ['app.js'],
    raison: 'une seule fiche ouverte à la fois : l’exercice qui attend se lit par UNE fonction, l’écran ne décide rien.' },
  { notion: '« Ta première séance, comment ça se passe » (à qui, jusqu’à quand, et les mots)', pr: 'correctif 25/12/2026',
    module: 'fiches-machines.js', fonction: 'premiereSeance', lecteurs: ['app.js'],
    raison: 'app.js donne les faits (débutant, en salle, aucune séance, durée de la carte) ; l’écran ne décide rien et n’écrit aucun texte.' },
  { notion: 'ce que le coach met à la place d’une machine qui ne va pas à un débutant', pr: 'correctif 26/12/2026',
    module: 'fiches-machines.js', fonction: 'aLaPlace', lecteurs: ['app.js'],
    raison: '« Ça ne va pas avec cet exercice » : app.js dit ce qui est libre (matériel, écartés, déjà là), la table de la fiche donne l’ordre ; l’écran montre le résultat.' },
  { notion: 'ce qui revient dans la séance d’aujourd’hui, dit à un débutant sous « Démarrer »', pr: 'correctif 26/12/2026',
    module: 'fiches-machines.js', fonction: 'phraseDeCeQuiRevient', lecteurs: ['app.js'],
    raison: 'app.js donne les faits (débutant, exercices déjà faits, séance lue par `laSeanceDAujourdhui`) ; l’écran pose la phrase telle quelle.' },
  { notion: 'le réglage de machine noté par la personne', pr: 'correctif 25/12/2026',
    module: 'fiches-machines.js', fonction: 'reglageNote', lecteurs: ['app.js'],
    raison: 'rangé sous sa propre clé dans `profiles.notes_exercices` ; aucune règle du coach ne le lit.' },
  // 250 — L9 « Lire mes notes » : un module pur, lu par app.js seulement ; la règle « identique à la consigne » reste UNE fonction de faits.js.
  { notion: 'la règle « une note identique à la consigne de la routine n’est pas une note »', pr: 'correctif 05/11/2026',
    module: 'faits.js', fonction: 'estUneNote', lecteurs: ['app.js'],
    raison: '250 : la note de la dernière fois (242) et la lecture des notes par l’IA (L9) lisent la même règle ; aucune copie.' },
  { notion: 'les candidates de « Lire mes notes » (ce qui peut partir, ce qui reste sur le téléphone)', pr: 'correctif 05/11/2026',
    module: 'notes-ia.js', fonction: 'candidates', lecteurs: ['app.js'],
    raison: '250 : le pré-filtre est UNE fonction pure ; l’écran et la lecture le lisent, aucun ne le refait. Elle ne décide rien : l’IA non plus.' },
  { notion: 'le poids à une date (la dernière pesée ≤ ce jour, d’au plus N jours, jamais interpolée)', pr: '246-U1',
    module: 'poids.js', fonction: 'poidsALaDate', lecteurs: ['app.js', 'faits.js', 'bilans.js'],
    par: ['rapportAuPoids'],
    raison: '246 : un seul « poids à une date » — le rapport au poids (14 j) et le score publié (90 j) le lisent ; ' +
      'plus aucune lecture ad hoc de « la dernière pesée » pour un calcul. 12/12/2026 : le tonnage au poids du corps (`chargeEffective`, ' +
      '14 j) le lit aussi, dans le récap et le détail (`faits.js`) et dans les bilans (`bilans.js`).' },
  { notion: 'l’exercice à l’élastique (il résiste ou il aide) : une tension sans kilos fiables', pr: 'correctif 23/12/2026',
    module: 'modele.js', fonction: 'estALElastique', lecteurs: ['faits.js', 'moteur.js'],
    par: ['chargeEffective'],
    parAilleurs: { 'moteur.js': ['valeurDeFatigue'] },
    raison: 'une seule définition : le tonnage (`chargeEffective`), le niveau (`faits.faitsDuNiveau`) et la baisse générale (`valeurDeFatigue`) n’en font jamais des kilos.' },
  { notion: 'le corps entre dans la charge d’un exercice (`coef_pdc` de sa fiche)', pr: 'correctif 23/12/2026',
    module: 'modele.js', fonction: 'corpsCompte', lecteurs: ['moteur.js', 'bilan.js'],
    par: ['chargeEffective'],
    parAilleurs: { 'moteur.js': ['poidsDeFatigue'], 'bilan.js': ['volumeDetail'] },
    raison: 'La charge effective, le tonnage et la baisse générale demandent la même chose à la fiche : une seule réponse, le coefficient ne se teste nulle part ailleurs.' },
  { notion: 'la charge effective d’une série (coef du corps × poids du jour + lest − aide) : la seule formule du tonnage au poids du corps', pr: 'correctif 12/12/2026',
    module: 'modele.js', fonction: 'chargeEffective', lecteurs: ['bilan.js', 'moteur.js', 'app.js'],
    par: ['corpsPorte'],
    parAilleurs: { 'moteur.js': ['valeurDeFatigue'] },
    raison: 'Règle d’Aurélien (12/12/2026) : UNE formule, lue par `Bilan.volumeDetail` (récap, détail, bilans). Aucun autre fichier ne multiplie une charge par des reps pour un tonnage. ' +
      '23/12/2026 : la baisse générale (§14.11) lit la même charge, à poids de corps égal, au lieu du lest seul.' },
  { notion: 'la part du corps qu’un exercice lesté soulève avec son lest (0 hors lest, null quand on ne la connaît pas)', pr: 'correctif 23/12/2026',
    module: 'modele.js', fonction: 'corpsPorte', lecteurs: ['app.js', 'faits.js'],
    parAilleurs: { 'app.js': ['optionsDeConsigne'], 'faits.js': ['meilleurQueLeDepart'] },
    raison: 'La charge effective d’une série sans lest, donc la même formule que le tonnage ; l’app la donne au moteur par les options de la consigne, le moteur ne lit aucune fiche. ' +
      '24/12/2026 : ce qui a avancé depuis le départ du Winter Arc compare un lest corps compris (`faits.meilleurQueLeDepart`).' },
  { notion: 'la part d’un cran de charge, sur la charge réelle (corps + lest)', pr: 'correctif 23/12/2026',
    module: 'moteur.js', fonction: 'partDuCran', lecteurs: ['plan.js'],
    par: ['grosCran'],
    raison: 'De 10 à 12,5 kg de lest à 80 kg de poids du corps, c’est +3 %, pas +25 % : C6, le plafond d’un saut et les phrases qui disent un pourcentage lisent cette seule fonction.' },
  { notion: 'la tendance du poids (moindres carrés sur 4 à 12 semaines à ≥ 2 pesées) et sa phrase', pr: '246-U3',
    module: 'poids.js', fonction: 'tendanceDuPoids', lecteurs: ['app.js'],
    raison: '246 : une seule tendance, sur toutes les pesées ; l’écran Poids et la note de la sèche la LISENT, ' +
      'aucun écran ne la calcule. Elle ne sort jamais de l’appareil.' },
  { notion: 'la phrase de la tendance du poids (un fait, ni jugement ni invitation)', pr: '246-U3',
    module: 'poids.js', fonction: 'phraseDeTendance', lecteurs: ['app.js'],
    raison: '246 : la seule phrase de la tendance ; « Pas de sens net » quand les pesées ne distinguent pas la pente du bruit.' },
  // 247 — le captcha : une notion de l'authentification, pas un fichier de plus (SHELL du service worker intact).
  { notion: 'le captcha Turnstile (clé de site, script, widget, jeton à usage unique)', pr: 'correctif 05/11/2026',
    module: 'auth.js', fonction: 'fabriquerCaptcha', lecteurs: ['app.js'],
    motif: /\b(?:THAuth|Auth)\s*\.\s*captcha\b/g,
    raison: '247 — `Auth.captcha` (actif, monter, jeton, réinitialiser, phrase) est lu par `auth.js` et `app.js` seulement : le script tiers ne se ' +
      'charge qu’à l’ouverture de l’écran d’entrée, le rendu et les autres écrans ne le nomment pas.' },
  // 251 — « sous la zone » : UNE notion, lue par le niveau 1 (`reactionDeSerie`), le niveau 2 et la porte du cran (le plan).
  { notion: 'une série « sous la zone » (strict), « sous » pour le niveau 1 (objectif), l’échec (réserve 0) et le poids du corps', pr: '251-U2',
    module: 'moteur.js', fonction: 'rateSousLaZone', lecteurs: ['plan.js'],
    par: ['reactionDeSerie', 'decisionDeLaPorte'],
    raison: '251 (D2) — le classement D/L du niveau 1, le « le niveau 2 ne masque pas le niveau 1 sous la zone » et la porte du cran (qui ne lit QUE le strict, ' +
      'jamais la table du max du jour) sortent d’une seule fonction : trois lectures, une définition.' },
  // 251 — « A, B et C » : UNE énumération. Le coach disait « Développé Couché et Rowing et Curl » (`join(' et ')`).
  { notion: 'l’énumération d’une liste de noms (« A », « A et B », « A, B et C »)', pr: '251-U1',
    module: 'modele.js', fonction: 'enumerer',
    lecteurs: ['tenues.js', 'figure.js', 'moteur.js', 'generateur.js', 'questionnaire.js', 'equilibres.js', 'app.js', 'profil.js', 'notes-ia.js', 'tours.js', 'deraille.js', 'partage-image.js', 'annee.js', 'reco.js', 'construction.js', 'construction-par-cibles.js', 'parler.js', 'quitter.js', 'fiches-machines.js', 'autre-sport.js', 'priorite.js', 'ou-ca-lache.js', 'pourquoi.js'],
    interditAilleurs: { motif: /\.join\(\s*' et '\s*\)|\.slice\(0,\s*-1\)\s*\.join\(', '\)/,
                        raison: 'une liste de noms ne se joint que par `THModele.enumerer` (251-U1) : « A, B et C », jamais « A et B et C »' },
    raison: '26/12/2026 (« Un autre sport à côté ») : les jours du sport et les noms des séances. 251 — la carte de la forme du jour (`phraseDeRate`), les cartes, les équilibres, le générateur et le questionnaire joignaient chacun leurs noms ' +
      'à leur façon ; une notion, une fonction, « A, B et C » partout. `rendu.js` insère des nœuds DOM, pas une chaîne : il n’est pas concerné.' },
  { notion: 'la population protégée (65 ans et plus connus, débutants, objectif Forme) : le plancher de réserve visée à 2', pr: 'correctif 13/11/2026',
    module: 'moteur.js', fonction: 'populationProtegee', lecteurs: ['app.js', 'comment-decide.js', 'plan.js'],
    parAilleurs: { 'app.js': ['optionsDeConsigne'], 'comment-decide.js': ['optionsDe'] },
    raison: 'un seul prédicat, calculé par le plan (`plan.protegee`) et donné au moteur par l’app (`options.protegee`) : la garde de la consigne et ' +
      'la réserve affichée ne redécident pas qui est protégé (MOTEUR §9.26 bis ; `plus65` jamais deviné).' },
  // ── PR 6 DES MOTS (14/11/2026) — « les périodes disent vrai » ──────────────────────────────────────────────────
  { notion: 'une fenêtre glissante en jours civils (« 3 derniers mois » = 90 j, « 6 derniers mois » = 183 j, « 12 mois » = 366 j)', pr: 'correctif 14/11/2026',
    module: 'periode.js', fonction: 'fenetres', lecteurs: ['app.js', 'bilans.js', 'faits.js', 'routines.js', 'courbe.js'],
    parAilleurs: { 'courbe.js': ['dansLaPeriode'], 'bilans.js': ['periodeDesDerniersMois'] },
    interditAilleurs: { motif: /\bjours\s*:\s*92\b/, raison: '« 3 mois » = 90 jours (`THPeriode.JOURS_DE`), jamais 92 : la courbe, le radar et le moteur disent la même durée' },
    raison: 'MAQUETTE-PR6 R-FENETRE / R-NOMMEES : la courbe comptait en millisecondes (92 j), « ce qui a progressé » en mois pile, le Parcours en jours ' +
      'à part ; une fenêtre se compte en jours civils locaux, par la même fonction, et son nom (3 / 6 / 12 mois) se lit dans `JOURS_DE`.' },
  { notion: 'le nom d’une période (« du 12 avr. au 11 oct. », « sept. 2026 », « cette semaine » seulement si elle contient aujourd’hui)', pr: 'correctif 14/11/2026',
    module: 'modele.js', fonction: 'libelleDePeriode', lecteurs: ['annee.js', 'app.js', 'bilans.js', 'courbe.js', 'equilibres.js', 'rendu.js'],
    interditAilleurs: { motif: /['"]ce mois-ci['"]|['"]cette semaine['"]/, raison: '« ce mois-ci » et « cette semaine » ne s’écrivent qu’ici, derrière `THPeriode.contient` : une période passée ne se dit jamais « ce / cette »' },
    raison: 'MAQUETTE-PR6 R-ENCOURS / R-DATE : un écran ne choisit pas lui-même « ce mois-ci » ; il nomme la période par `Modele.libelleDePeriode`, qui lit `contient`.' },
  { notion: 'une date « il y a N mois » (calendaire, jour plafonné à la fin du mois, fin de journée locale)', pr: 'correctif 14/11/2026',
    module: 'periode.js', fonction: 'moisAvant', lecteurs: ['app.js', 'social.js', 'generateur.js', 'faits.js'],
    parAilleurs: { 'faits.js': ['etatDeWinterArc'], 'app.js': ['rendreExercice', 'faitsDans12Mois'], 'social.js': ['debutSixMois'], 'generateur.js': ['relecture'] },
    interditAilleurs: {
      // I194 (MOTEUR §9.51 ter) — UNE SEULE ARITHMÉTIQUE DE MOIS : aucun `setMonth` / `setFullYear` (UTC ou non), aucun `getMonth() − k`, aucun
      // `getMonth() + k` (k ≥ 2) hors de `periode.js` ; `+ 1` reste l'étiquette « mois suivant » (le premier du mois, le dernier jour par `0`).
      motif: /\.\s*set(?:UTC)?(?:Month|FullYear)\s*\(|\bget(?:UTC)?Month\(\)\s*-\s*\d|\bget(?:UTC)?Month\(\)\s*\+\s*(?:[2-9]|\d\d)\b/,
      raison: 'I194 : un `setMonth` DÉBORDE (31 mai − 3 mois = 3 mars) ; « il y a N mois » et « dans N mois » ne s’écrivent que par `THPeriode` (`moisAvant`, `moisApres`, `instantMoisAvant`, `instantMoisApres`, `debutDeFenetreDeMois`)'
    },
    raison: 'MAQUETTE-PR6 R-IL-Y-A : « il y a 6 mois » est une DATE (31 août − 6 mois = 28 février), jamais une fenêtre ; `setMonth` la déborde sur le mois suivant. ' +
      'Les colonnes « Il y a 6 mois / 1 an » des records la lisent ici ; depuis la PR B (MOTEUR §9.51 ter), la carte de variations (12 mois), le générateur ' +
      '(« pas encore dépassé »), le social (6 mois) aussi, et toutes les autres entrées de mois (`instantMois…`, `debutDeFenetreDeMois`) sont bâties dessus.' },
  { notion: 'une date « dans N mois » (le symétrique de « il y a N mois » : 31 janvier + 1 mois = 28 février)', pr: 'correctif 15/11/2026',
    module: 'periode.js', fonction: 'moisApres', lecteurs: ['faits.js'],
    parAilleurs: { 'faits.js': ['etatDeWinterArc'] },
    raison: 'MOTEUR §9.51 ter : `moisApres(j, n) = moisAvant(j, −n)` ; lue par la carte du Winter Arc, un mois après sa fin (la limite « plus d’un an » de l’objectif passe par ' +
      '`instantMoisApres`), mais c’est LA fonction à lire quand une date future se calcule : jamais `setMonth(+ n)`.' },
  { notion: 'un instant « il y a N mois » (le jour calendaire de `moisAvant`, la même heure locale)', pr: 'correctif 15/11/2026',
    module: 'periode.js', fonction: 'instantMoisAvant', lecteurs: ['moteur.js', 'faits.js', 'objectif.js'],
    parAilleurs: { 'moteur.js': ['plancherDuMateriel', 'pasDeSalle'], 'faits.js': ['exercicesRecents'], 'objectif.js': ['projection'] },
    raison: 'MOTEUR §9.51 ter, I195 : la fenêtre de 12 mois d’un matériel (`plancherDuMateriel`, lue par la fiche, les points gris et la médaille), le pas de salle ' +
      '(24 mois), les « plus faits » (3 mois) et la référence « il y a un an » de l’objectif disent la même date, calendaire et plafonnée, jamais un `setMonth` qui déborde.' },
  { notion: 'un instant « dans N mois » (la limite « plus d’un an » de l’objectif)', pr: 'correctif 15/11/2026',
    module: 'periode.js', fonction: 'instantMoisApres', lecteurs: ['objectif.js'],
    parAilleurs: { 'objectif.js': ['projection'] },
    raison: 'MOTEUR §9.51 ter : la limite de 12 mois de la projection est une date calendaire (29 février 2028 + 12 mois = 28 février 2029), même heure locale.' },
  { notion: 'le début d’une fenêtre de N mois civils qui finit aujourd’hui (le lendemain du même jour il y a N mois)', pr: 'correctif 15/11/2026',
    module: 'periode.js', fonction: 'debutDeFenetreDeMois', lecteurs: ['social.js', 'poids.js', 'traces.js'],
    parAilleurs: { 'social.js': ['bornesDouzeMois'], 'poids.js': ['filtrerParMois'] },
    raison: 'MOTEUR §9.51 ter : « 3 mois » et « 12 mois » du social (la même fenêtre que `social_meilleures_charges` et `social_periode`) et du Poids sont des mois civils, ' +
      'plus 90 / 365 jours : une seule fonction, un seul jour de début.' },
  { notion: 'les dates de la fenêtre de la personne (les 84 jours qui finissent à sa dernière séance)', pr: 'correctif 14/11/2026',
    module: 'faits.js', fonction: 'datesDeLaFenetre', lecteurs: ['app.js'],
    raison: 'MAQUETTE-PR6 Q1-Q6 : « tes 12 dernières semaines » devient « du 19 juil. au 10 oct. » ; l’écran nomme la fenêtre de `Routines.fenetreDeLaPersonne`, il ne la recalcule pas.' },
  { notion: 'la charge de référence des chauffes (la 1re charge saisie de la 1re ligne de travail, sinon la consigne figée)', pr: 'correctif 15/11/2026',
    module: 'moteur.js', fonction: 'referenceDesChauffes', lecteurs: ['plan.js'],
    parAilleurs: { 'plan.js': ['chauffesEtDegressive'] },
    raison: 'MOTEUR §9.41 bis (I184) : la séance en cours fait foi — la carte, la demande « + Chauffe » et les lignes posées se calent sur la même ' +
      'charge ; une copie dans un écran ferait dire deux charges à deux endroits.' },
  // 13/12/2026 : generateur.js lit la bande d'une place « Mix » dont les reps montent au-dessus de 8 (la zone suit les reps, le 8 est du Mix seul).
  // MOTEUR §9.51 quinquies (PR A, 15/11/2026) : la table des coupures de reps. Aucun lecteur hors `modele.js` pour l'instant : les
  // trois copies du seuil lourd (bilans, plan, faits) ont été des exceptions NOMMÉES, retirées une à une (PR B : plan ; PR C : bilans ; PR D : faits) — la liste blanche est vide.
  { notion: 'la bande de reps d\u2019une série (lourdes ≤ 5, moyennes 6 à 8, hautes 9 à 12, longues 13 et plus)', pr: 'correctif 15/11/2026',
    module: 'modele.js', fonction: 'bandeDeReps', lecteurs: ['bilans.js', 'generateur.js', 'moteur.js', 'plan.js'],
    par: ['estSerieLourde'],
    interditAilleurs: { motif: /\bREPS_LOURDES_MAX\b|\bZONES_DE_REPS\b|\b(?:reps?|rp)\s*(?:<=?|>=?)\s*(?:5|6|8|9|12|13)\b|\bhautMax\b|\blourdMax\b|\bmilieuMax\b/,
      raison: 'une coupure de reps écrite en dur : la description d\u2019une série par ses reps lit `Modele.bandeDeReps` / `estSerieLourde` ; les bornes ne vivent que dans `COUPURES_DE_REPS`' },
    raison: 'MOTEUR §9.51 quinquies : une table des coupures de reps pour DÉCRIRE une série ; la prescription (`ZONES`, `RANGEMENT`) ne la lit pas, un test de lien les rapproche.' },
  { notion: 'la série lourde (5 reps ou moins)', pr: 'correctif 15/11/2026',
    module: 'modele.js', fonction: 'estSerieLourde', lecteurs: ['plan.js', 'faits.js'],
    raison: 'MOTEUR §9.51 quinquies : « série lourde » du bilan, de la fiche et de l\u2019invariant I75 lit une seule fonction ; `plan.js` (I75) la lit depuis la PR B, `faits.js` (la fiche d\u2019une barre) depuis la PR D (6 → 5).' },
  // 26/11/2026 — LA FICHE DE SPÉCIALITÉ (PR 1 à 4 de la fiche, à comportement identique) : ce que le but d'entraînement change vit dans `Modele.SPECIALITES`, lu par
  // `Modele.specialiteDe(objectif)`. Un fait (une table), pas une décision : ce sont les fonctions du coach qui décident. Les invariants (R4, I148, I125, I100, I40) gardent
  // leur littéral : un invariant qui lirait la table vérifierait la table avec elle-même. `profil.js` est la liste de la base (`OBJECTIFS`, `ENTRETIEN_CLES`).
  { notion: 'la spécialité du but d’entraînement (ce que le but change)', pr: 'correctif 26/11/2026',
    module: 'modele.js', fonction: 'specialiteDe', lecteurs: ['equilibres.js', 'seance-proposee.js', 'annee-film.js', 'generateur.js', 'moteur.js', 'plan.js', 'app.js', 'questionnaire.js', 'construction.js', 'profil.js', 'reco.js', 'construction-par-cibles.js', 'comment-decide.js', 'ma-priorite.js', 'ou-ca-lache.js'],
    par: ['marcheSuivante'],
    parAilleurs: { 'moteur.js': ['prudence', 'zonesDeBloc', 'grosseSerieParDefaut', 'zoneDuPremierBloc', 'blocSuivant', 'objectifDeForce', 'rateSousLaZone', 'reactionDeSerie', 'reactionDExercice', 'testRaisonDuDefaut'],
      'generateur.js': ['specialite'], 'plan.js': ['materielDe'], 'app.js': ['vueDeLaSemaineForme', 'habitudesDuProgramme'], 'questionnaire.js': ['calisthenieChoisie'], 'profil.js': ['lignesDeCeQuiChange'], 'construction-par-cibles.js': ['ciblesPour', 'servirLesPriorites', 'equilibrerLaSemaine'] },
    interditAilleurs: {
      motif: /\b(?:objectif|obj|objectifDe\([^()]*\))\s*[!=]==?\s*'(?:force|muscle|les_deux|forme|calisthenie)'|\[\s*'(?:force|muscle|les_deux|forme|calisthenie)'\s*,\s*'(?:force|muscle|les_deux|forme|calisthenie)'/,
      raison: 'un but comparé à la main : lire `Modele.specialiteDe(objectif)` (la fiche de spécialité)',
      sauf: {
        'profil.js': 'la liste des buts de la base (`OBJECTIFS`, `ENTRETIEN_CLES`, la validité d’une donnée en base) : un métier de la base, pas du coach',
        'generateur.js': 'les invariants du générateur (`verifierProgramme` : R4 « un repère de ratio hors Force / Les deux », I148 « une pause hors Force ») gardent leur littéral : un invariant qui lirait la table la vérifierait avec elle-même',
        'construction.js': 'les contrôles du validateur de construction (I317 en Force et Les deux) gardent leur littéral : un contrôle qui lirait la table de la fiche la vérifierait avec elle-même',
        'plan.js': 'la liste des buts du plan (`OBJECTIFS_DU_PLAN`, I40 : le fondement porte la clé de la personne) et les invariants I100 et I125 gardent leur littéral'
      } },
    raison: '27/12/2026 (la séance jamais faite) : une presse n’est pas conseillée à la place d’une barre qui est le but (`programme.barreEnPriorite`). ' +
      'fiche de spécialité (26/11/2026) : ce que le but change se lit à UN endroit, `Modele.SPECIALITES` ; un `=== \'force\'` écrit à la main dans le coach ou un écran redonnerait deux vérités. ' +
      'La table de vérité de `v2-specialite.test.js` fixe chaque case une fois.' },
  // 19/11/2026 — les pluriels : « 1 série », « 2 séries » ; « ta dernière séance » / « tes 8 dernières séances ». Une copie locale (equilibres.js) est retirée.
  { notion: 'le dossier que le coach suit (« quel est ton programme ? »)', pr: 'correctif 26/12/2026',
    module: 'routines.js', fonction: 'dossierSuivi', lecteurs: ['app.js'],
    parAilleurs: { 'app.js': ['dossierSuivi'] },
    raison: 'l’accueil suivait la dernière séance faite et le coach le dernier programme construit : une priorité ou un point réglait un programme jamais commencé, ou quitté.' },
  { notion: 'la prochaine séance : la première qui reste à faire dans le tour', pr: 'correctif 30/12/2026',
    module: 'routines.js', fonction: 'routineSuivante', lecteurs: ['app.js'],
    raison: 'l’accueil, le widget et « Copier la séance » lisent `laSeanceDuJour`, son seul appel : deux façons de choisir annonceraient deux séances.' },
  { notion: 'la séance du programme qu’une séance a tenue (sa routine, ou celle qu’une séance copiée remplace)', pr: 'correctif 24/12/2026',
    module: 'modele.js', fonction: 'routineTenue', lecteurs: ['seance-proposee.js', 'routines.js', 'faits.js', 'equilibres.js', 'app.js', 'autre-sport.js'],
    interditAilleurs: { motif: /['"]a_la_place['"]/, sauf: { 'seance.js': 'le nom du geste, dans la liste de ceux qui s’écrivent' },
      raison: 'le geste ne se lit que par `Modele.routineTenue`' },
    raison: '26/12/2026 (« Un autre sport à côté ») : quelle séance de jambes a été faite, copie comprise. « qu’est-ce qui suit ? », « a-t-elle eu lieu ? » et « combien de fois sautée ? » lisent le même fait ; les écarts et les statistiques d’une routine lisent `routine_id`.' },
  { notion: 'le silence du coach pour une séance entière (« Tu notes, le coach se tait », « Remettre le coach »)', pr: 'correctif 24/12/2026',
    module: 'seance.js', fonction: 'leCoachSeTait', lecteurs: ['app.js'],
    interditAilleurs: { motif: /[!=]==?\s*['"]coach_(?:tait|reprend)['"]/,
      raison: 'les deux gestes ne se lisent que par `Seance.leCoachSeTait` : le dernier fait foi' },
    raison: 'l’app en tire UNE intention (`intentionDuMoment`), lue par la consigne, sa clé et le plan ; la marque `sans_coach` d’un exercice est une autre notion.' },
  { notion: 'un sport ou un cours : ce qui se note comme une activité (225, yoga et pilates le 24/12/2026)', pr: 'correctif 24/12/2026',
    module: 'semaine.js', fonction: 'estSportOuCours', lecteurs: ['app.js'],
    raison: 'la liste d’« Ajouter une activité » et l’étiquette « Activité » de l’historique (`estActivite`) lisent la même règle : sinon un cours noté s’afficherait comme une séance.' },
  { notion: 'l’accord du pluriel d’un mot compté (le singulier sous 2 : « 0 série », « 1 série », « 2 séries »)', pr: 'correctif 19/11/2026',
    module: 'modele.js', fonction: 'pluriel', lecteurs: ['seance-proposee.js', 'deraille.js', 'equilibres.js', 'poids.js', 'app.js', 'widget.js', 'rendu.js', 'social.js', 'profil.js', 'moteur.js', 'point.js', 'ou-ca-lache.js', 'retenu.js'],
    motif: /\.\s*pluriel\s*\(/,   // un appel : `t.pluriel ? …` (un drapeau de generateur.js et de moteur.js) n'en est pas un
    raison: 'un seul accord au pluriel : `equilibres.js` en gardait une copie locale ; une phrase dont le nombre peut valoir 1 appelle `Modele.pluriel`. 11/12/2026 (§7 quindecies.13) : « N variantes », « N exercices » de la fiche d’un regroupement (`app.js`).' },
  { notion: 'la fenêtre de séances lue, au singulier quand elle n’en compte qu’une (« ta dernière séance » / « tes 8 dernières séances »)', pr: 'correctif 19/11/2026',
    module: 'modele.js', fonction: 'tesDernieresSeances', lecteurs: ['moteur.js', 'rendu.js', 'equilibres.js'],
    raison: 'l’habitude de reps (la zone, le « Pourquoi » et la feuille de zone) et la carte des routines disent « ta dernière séance » à n = 1, jamais « tes 1 dernières séances ».' },
  // « LE COACH SE TAIT À TORT » (MOTEUR §9.39, 16/11/2026) — une NOTION (une définition), pas une décision : `reactionDeSerie` / `reactionDExercice` décident, elle dit seulement
  // ce qui compte pour le silence après deux refus. Elle n'est donc pas dans GARDEES (aucune autorisation d'appel à gérer) mais au registre, avec son seul lecteur.
  { notion: 'une proposition du coach en temps réel (une réaction à au moins un bouton : seule une proposition ignorée compte pour le silence après deux refus)', pr: 'correctif 16/11/2026',
    module: 'moteur.js', fonction: 'estUneProposition', lecteurs: ['plan.js'],
    parAilleurs: { 'plan.js': ['reactionDExercice'] },
    // La définition écrite à la main hors du moteur : « les leviers de la réaction, leur nombre » (`d.leviers … .length`, `dn.leviers`, `rate.leviers`).
    interditAilleurs: { motif: /\b(?:d|dn|d2n?|r|rate|reaction)\s*\.\s*leviers\b[^;\n]*\.\s*length/,
      raison: 'une proposition = une réaction à bouton se lit par `Moteur.estUneProposition`, jamais par un second compte des leviers écrit à la main' },
    raison: 'MOTEUR §9.39 : le plan comptait « ignorée » toute réaction passée, y compris une phrase seule (cas B, X, G, M) : le coach se taisait après deux CONSTATS. ' +
      'Une seule définition de la proposition ; la mesure (`rate_ignoree`, avec ses `boutons`) reste une autre notion et note tout, sans le compteur.' },
  // 27/12/2026 — « Qu'est-ce qui t'a arrêté ? » : la réponse se lit dans les gestes en un seul endroit, et « interrompue » a une seule définition.
  { notion: 'la réponse à « Qu’est-ce qui t’a arrêté ? » portée par une série', pr: 'correctif 27/12/2026',
    module: 'moteur.js', fonction: 'avecLesCauses', lecteurs: ['plan.js', 'app.js'],
    raison: 'le plan la lit à l’entrée de la séance ; `app.js` seulement pour écarter le pari d’une série interrompue.' },
  { notion: 'une série interrompue ne juge pas la charge', pr: 'correctif 27/12/2026',
    module: 'moteur.js', fonction: 'estInterrompue', lecteurs: ['plan.js', 'app.js'],
    raison: 'tous les juges (consigne, réaction, porte du cran, forme du jour, paris) lisent la même définition.' },
  // 16/11/2026 (MOTEUR §9.27 quater, I212) — « la routine apprend de tes gestes » : UN décompte, qui lit UNE lecture des gestes,
  // la même que les causes des cartes d'équilibre. Aucun écran ne compte un geste.
  { notion: 'le geste qui explique l’absence d’un exercice dans une séance', pr: 'correctif 16/11/2026',
    module: 'equilibres.js', fonction: 'gesteDeLExercice', lecteurs: [],
    par: ['causesDe', 'gestesRecurrents'],
    raison: 'les causes d’équilibre et la carte des gestes de la routine lisaient chacune les gestes à sa façon : un retrait compté ' +
      'ici, un raccourci compté là pour la même séance. Une lecture, dans l’ordre raccourci, machine prise, remplacement, retrait.' },
  { notion: 'les gestes récurrents d’une routine (3 sur les 4 dernières séances)', pr: 'correctif 16/11/2026',
    module: 'equilibres.js', fonction: 'gestesRecurrents', lecteurs: [],
    par: ['cartesDesGestes'],
    raison: 'décision du 16/11/2026 : un seul décompte du « retiré à la main » et du « remplacé par le même », lu par la carte ; ' +
      'l’app ne fait que l’écrire sur un geste.' },
  // 16/11/2026 (B) — UN décompte par groupe (exercice, rôle), la carte transversale et celle d'une routine en sont deux cas.
  { notion: 'le décompte d’un groupe (exercice, rôle) : la fenêtre, 3 sur 4, 2 semaines civiles', pr: 'correctif 16/11/2026',
    module: 'equilibres.js', fonction: 'decompteDuGroupe', lecteurs: [],
    par: ['gestesRecurrents'],
    raison: 'B : la carte transversale et la carte d’une routine comptent par la même fonction ; un second compte par routine serait un doublon.' },
  { notion: 'l’exercice fait dans une séance (au moins une série de travail, cardio compris)', pr: 'correctif 16/11/2026',
    module: 'equilibres.js', fonction: 'exerciceFaitDansLaSeance', lecteurs: [],
    par: ['decompteDuGroupe', 'gestesRecurrents', 'verifierGestes'],
    raison: 'B : le décompte lisait `slugs` (séries de musculation), la relecture `estTravail` : un tapis refait dans la séance comptait ' +
      'comme retiré ici et fait là. Une lecture, partout.' },
  { notion: 'le rôle d’un exercice dans sa routine (ouverture, travail, fin)', pr: 'correctif 16/11/2026',
    module: 'routines.js', fonction: 'roleDansLaRoutine', lecteurs: ['equilibres.js'],
    raison: 'B : les routines se regroupent par (exercice, rôle) ; le décompte et sa relecture lisent la même définition, par rapport au ' +
      'premier et au dernier exercice de volume (`estFinition`).' },
  { notion: 'la signature de ce qu’un geste a écrit dans une routine (« Annuler » ne touche qu’une routine inchangée)', pr: 'correctif 16/11/2026',
    module: 'routines.js', fonction: 'signatureDesExercices', lecteurs: ['figure.js', 'journal-seances.js', 'app.js', 'priorite.js'],
    parAilleurs: { 'app.js': ['ecrireDesRoutines'] },
    raison: 'I219 : « Annuler » réécrivait la routine d’avant même modifiée depuis ailleurs.' },
  // 16/11/2026 — « Le coach te dit » sur l'accueil (I214, I215) : UNE fonction choisit la carte ; l'écran lit.
  { notion: 'la carte du coach sur l’accueil (une, la même que dans « Ton parcours »)', pr: 'correctif 16/11/2026',
    module: 'equilibres.js', fonction: 'carteDeLAccueil', lecteurs: ['app.js'],
    parAilleurs: { 'app.js': ['cartesDeLAccueil'] },
    raison: 'la ligne « Voir mes équilibres » de l’accueil lisait sa carte à part (la première carte d’équilibre) : l’accueil et « Ton ' +
      'parcours » pouvaient parler de deux choses. Une fonction choisit (une par jour, rien en séance ni en carnet), l’app donne le contexte.' },
  { notion: 'la réponse DATÉE à un geste de la routine (« une carte par jour » la lit)', pr: 'correctif 16/11/2026',
    module: 'equilibres.js', fonction: 'reponseAuGesteDatee', lecteurs: ['app.js'],
    parAilleurs: { 'app.js': ['repondreAuGesteUneFois'] },
    raison: 'un geste répondu n’écrivait aucune date : l’accueil aurait montré une autre carte le même jour.' },
  { notion: 'la fin du silence après « Pas maintenant » (sa date absolue)', pr: 'correctif 16/11/2026',
    module: 'equilibres.js', fonction: 'phraseDuSilence', lecteurs: ['app.js'],
    parAilleurs: { 'app.js': ['pasMaintenantEquilibre'] },
    raison: 'la date dite est celle où la carte revient : la même règle (`silenceDe`, doublé au 2ᵉ refus) que le silence de `analyser`.' },
  { notion: 'les réponses aux cartes des gestes de la routine (`geste_routine`)', pr: 'correctif 16/11/2026',
    module: 'equilibres.js', fonction: 'reponseAuGeste', lecteurs: ['app.js', 'retenu.js'],
    par: ['reponseAuGesteDatee'],
    parAilleurs: { 'retenu.js': ['cartesSans'] },
    raison: 'la carte, son « Garder », « Annuler » et « Ce que le coach a retenu » écrivent la même forme : une seule fonction rend ' +
      'la valeur de `cartes_semaine`.' },
  // P0 (28/11/2026, synthèse de la vague 3 §1.1) — CHANGER DE COMPTE SUR LE MÊME TÉLÉPHONE NE LAISSE RIEN DU PRÉCÉDENT.
  { notion: 'l’état du compte vidé (mémoire, réglages d’appareil, magasins du cache)', pr: 'correctif 28/11/2026',
    module: 'app.js', fonction: 'viderEtatDuCompte', lecteurs: [],
    par: ['garantirProprietaire', 'deconnecter', 'sessionTerminee', 'arreterLEntree'],
    raison: 'quatre listes écrites à la main (« Quitter », un autre compte qui entre, la session finie seule, la génération), ' +
      'aucune complète : les réglages de A pilotaient le coach de B, et un stockage muet lui montrait l’historique de A.' },
  { notion: 'les clés de l’appareil qui appartiennent au compte (effacées quand un autre entre)', pr: 'correctif 28/11/2026',
    module: 'quitter.js', fonction: 'effacerReglagesDuCompte', lecteurs: ['app.js'],
    parAilleurs: { 'app.js': ['viderEtatDuCompte'] },
    raison: 'l’effacement est le défaut (`cleDuCompte`) : seules les clés de l’appareil et celles qui portent l’identifiant du ' +
      'compte restent ; une clé ajoutée demain sans y penser ne peut pas passer d’un compte au suivant.' },
  // ── 23/12/2026 — UNE SEULE MÉDAILLE, DES TYPES NOMMÉS (« une seule et même logique de médaille, aucun doublon »)
  { notion: 'le nom des types d’une médaille (« Force estimée · Meilleure série »)', pr: 'correctif 23/12/2026',
    module: 'modele.js', fonction: 'nomsDesTypes', lecteurs: ['faits.js', 'annee.js', 'app.js'],
    interditAilleurs: { motif: /\bniveau\w*\s*[:=]\s*(['"])(?:or|argent|bronze)\1|\bPLAFOND_REPS_MEDAILLE\b|\bPART_D_UNE_VRAIE_SERIE\b/,
      sauf: {},
      raison: 'un métal ou un seuil de la règle recopié : passer par `Modele.recordsBattus` / `Modele.nomsDesTypes`' },
    raison: 'le récap, le détail d’une séance, le mois, le bloc, l’année et le fil disent le MÊME type à côté de la médaille. Une médaille n’a aucun ' +
      'niveau ; ses types se calculent (`recordsBattus`), ils ne s’écrivent jamais au journal.' },
  { notion: 'les médailles d’une liste (le total, une ligne par exercice)', pr: 'correctif 23/12/2026',
    module: 'faits.js', fonction: 'medaillesDeLaListe', lecteurs: ['app.js'],
    par: ['medaillesDeLAnnee'],
    raison: 'le bilan du mois, celui de l’année et « Tous les records du mois » lisent UNE fonction ; `annee.js` et `rendu.js` ne recomptent rien.' },
  { notion: 'les médailles du sommaire de Progression (l’année à lire, les lignes montrées, ce qui domine)', pr: 'correctif 24/12/2026',
    module: 'faits.js', fonction: 'medaillesDuSommaire', lecteurs: ['app.js'],
    raison: 'le compte est celui de `repartitionDesMedailles`, le mot celui de `Modele.typeQuiDomine` ; `rendu.js` pose l’objet reçu, il ne compte ni ne choisit rien.' },
  { notion: 'l’ancien record d’un exercice (« Ancien record : 165 kg, battu par 170 kg le 12 oct. »)', pr: 'correctif 23/12/2026',
    module: 'faits.js', fonction: 'ancienRecordDeLExercice', lecteurs: ['app.js'],
    raison: 'la fiche dit la dernière fois que la charge la plus lourde a été battue, lue sur `recordsCalcules` (la règle de la médaille) ; aucun second calcul.' },
  { notion: 'le seuil de stagnation d’un exercice (le pas du compteur)', pr: 'correctif 20/12/2026',
    module: 'moteur.js', fonction: 'pasDuCompteur', lecteurs: ['plan.js', 'app.js'],
    raison: 'le plan le lit pour chaque déclencheur ; la piste du blocage (accueil) pose sa question au MÊME seuil, jamais à un autre (app.js, `pisteDuJour`).' },
  { notion: 'la consigne relue du disque, sans les fonctions de son contexte', pr: 'correctif 23/12/2026',
    module: 'moteur.js', fonction: 'contexteMuet', lecteurs: ['app.js'],
    raison: 'la copie du téléphone ne garde que des données ; l’app demande au moteur si la consigne figée a perdu son contexte, elle ne regarde jamais ses champs.' },
  { notion: 'le contexte d’une consigne relue du disque, rendu sans la recalculer', pr: 'correctif 23/12/2026',
    module: 'moteur.js', fonction: 'ranimerContexte', lecteurs: ['app.js'],
    raison: 'la consigne reste figée (I14) : seul le moteur sait quelles fonctions lui rendre.' },
  { notion: 'pourquoi la zone ne suit pas les reps faites (« au-dessus, c’est la charge qui monte, pas la zone »)', pr: 'correctif 23/12/2026',
    module: 'moteur.js', fonction: 'horsDeLaZoneSuivie', lecteurs: ['app.js'],
    raison: 'le menu des zones et la feuille « Pourquoi » disent la même habitude avec la même suite de phrase.' },
];

// ── 58-1 — UN FAIT NE SE DÉCLARE QUE DANS `faits.js` ─────────────────────────
// Les noms des faits assemblés par le module : aucun autre fichier servi ne
// déclare une fonction de ce nom. Un écran qui reconstruirait « son »
// `dernierRecord` à côté du module se voit ici, même s'il n'appelle rien.
const FAITS = NOTIONS.filter((n) => n.module === 'faits.js').map((n) => n.fonction);

const CONSEIL = 'Passe par `planDeSeance` (v2/js/plan.js), ou ajoute ce fichier à la liste ' +
  'AUTORISATIONS de tests/unit/v2-architecture.test.js, avec sa raison, dans une PR qui le justifie.';

// ── LA LECTURE DU SOURCE ────────────────────────────────────────────────────
//
// Les commentaires deviennent des espaces, les chaînes aussi (sauf quand on
// cherche l'accès entre crochets) ; les sauts de ligne restent, pour que les
// numéros de ligne soient ceux de l'éditeur.
// Un même source est relu pour chaque fonction gardée : il ne se nettoie qu'une fois (4 min → 28 s, 23/12/2026).
const NETTOYES = { true: new Map(), false: new Map() };
function nettoyer(src, garderChaines) {
  const memo = NETTOYES[!!garderChaines];
  if (!memo.has(src)) memo.set(src, nettoyerLeSource(src, garderChaines));
  return memo.get(src);
}
function nettoyerLeSource(src, garderChaines) {
  let out = '';
  let i = 0;
  const n = src.length;
  const blanc = (c) => (c === '\n' ? '\n' : ' ');
  while (i < n) {
    const c = src[i], d = src[i + 1];
    if (c === '/' && d === '/') {
      while (i < n && src[i] !== '\n') { out += ' '; i++; }
    } else if (c === '/' && d === '*') {
      out += '  '; i += 2;
      while (i < n && !(src[i] === '*' && src[i + 1] === '/')) { out += blanc(src[i]); i++; }
      out += '  '; i += 2;
    } else if (c === '<' && src.startsWith('<!--', i)) {
      while (i < n && !src.startsWith('-->', i)) { out += blanc(src[i]); i++; }
      out += '   '; i += 3;
    } else if (c === '"' || c === '\'' || c === '`') {
      const q = c;
      out += c; i++;
      while (i < n && src[i] !== q) {
        if (src[i] === '\\') { out += garderChaines ? src[i] + (src[i + 1] || '') : '  '; i += 2; continue; }
        out += garderChaines ? src[i] : blanc(src[i]);
        i++;
      }
      if (i < n) { out += q; i++; }
    } else {
      out += c; i++;
    }
  }
  return out;
}

const echapper = (s) => s.replace(/[.*+?^${}()|[\]\\]/g, '\\$&');
function ligneDe(texte, index) {
  let l = 1;
  for (let i = 0; i < index; i++) if (texte.charCodeAt(i) === 10) l++;
  return l;
}

// Les appels d'une fonction gardée dans un source : `[{ ligne }]`.
function appels(src, g) {
  const trouves = [];
  const code = nettoyer(src, false);
  const motif = g.motif ? new RegExp(g.motif.source, 'g') : new RegExp('\\.\\s*' + echapper(g.fn) + '\\b', 'g');
  let m;
  while ((m = motif.exec(code)) !== null) trouves.push({ ligne: ligneDe(code, m.index), index: m.index });
  const avecChaines = nettoyer(src, true);
  const crochets = new RegExp('\\[\\s*([\'"`])' + echapper(g.fn) + '\\1\\s*\\]', 'g');
  while ((m = crochets.exec(avecChaines)) !== null) trouves.push({ ligne: ligneDe(avecChaines, m.index), index: m.index });
  return trouves;
}

// B-M2 (181) — la fonction qui contient un index : la plus proche déclarée `function nom(`. Une seule passe sur le source
// nettoyé (chaînes et commentaires blancs) : une pile d'accolades, dont celles qui ouvrent le corps d'une fonction
// nommée portent son nom. Une fonction anonyme se lit à la fonction nommée qui la contient ; hors de toute fonction : null.
function appelantsDe(src, indices) {
  const code = nettoyer(src, false);
  const pile = [];
  const trouves = {};
  const attendus = indices.slice().sort((a, b) => a - b);
  let k = 0, enAttente = null, parens = 0, dansParams = false;
  const re = /function\s*([A-Za-z_$][\w$]*)?\s*\(/y;
  for (let i = 0; i < code.length && k < attendus.length; i++) {
    while (k < attendus.length && attendus[k] === i) {
      let nom = null;
      for (let q = pile.length - 1; q >= 0; q--) if (pile[q]) { nom = pile[q]; break; }
      trouves[i] = nom; k++;
    }
    const c = code[i];
    if (dansParams) {
      if (c === '(') parens++;
      else if (c === ')') { parens--; if (parens === 0) dansParams = false; }
      continue;
    }
    if (c === 'f' && (i === 0 || !/[\w$]/.test(code[i - 1]))) {
      re.lastIndex = i;
      const m = re.exec(code);
      if (m) { enAttente = m[1] || ''; dansParams = true; parens = 1; i = re.lastIndex - 1; continue; }
    }
    if (c === '{') { pile.push(enAttente || null); enAttente = null; }
    else if (c === '}') pile.pop();
  }
  return trouves;
}

function perimetre() {
  const fichiers = fs.readdirSync(path.join(V2, 'js'))
    .filter((f) => f.endsWith('.js'))
    .map((f) => ({ nom: f, chemin: path.join(V2, 'js', f) }));
  fichiers.push({ nom: 'index.html', chemin: path.join(V2, 'index.html') });
  return fichiers.map((f) => Object.assign(f, { src: fs.readFileSync(f.chemin, 'utf8') }));
}

// Le relevé : pour chaque fonction gardée, ses appels hors de son module.
function releve(fichiers, gardees) {
  const r = {};
  gardees.forEach((g) => {
    const cle = g.cle || g.fn;
    r[cle] = {};
    fichiers.forEach((f) => {
      if (f.nom === g.module) return;
      const a = appels(f.src, g);
      if (a.length) {
        r[cle][f.nom] = a.map((x) => x.ligne);
        const dans = appelantsDe(f.src, a.map((x) => x.index));
        // les fonctions appelantes (non énumérable : le relevé reste des listes de lignes)
        Object.defineProperty(r[cle][f.nom], 'dans', { value: a.map((x) => dans[x.index] || '(hors fonction)') });
      }
    });
  });
  return r;
}

function violations(rel, autorisations) {
  const v = [];
  Object.keys(rel).forEach((fn) => {
    Object.keys(rel[fn]).forEach((fichier) => {
      if (fichier === LE_COACH) return;
      const permis = autorisations[fn] && Object.prototype.hasOwnProperty.call(autorisations[fn], fichier);
      const aut = permis ? autorisations[fn][fichier] : null;
      if (permis && aut && typeof aut === 'object') {
        // B-M2 : une autorisation par fonction appelante
        const dans = rel[fn][fichier].dans || [];
        const hors = dans.filter((d) => !Object.prototype.hasOwnProperty.call(aut, d));
        if (hors.length) {
          v.push('`' + fn + '` est appelée dans v2/js/' + fichier + ' depuis ' + hors.map((d) => '`' + d + '`').join(', ') +
            ', qui n’est pas inscrite pour elle (autorisées : ' + Object.keys(aut).join(', ') + '). ' + CONSEIL);
        }
        return;
      }
      if (!permis) {
        v.push('`' + fn + '` est appelée dans v2/' + (fichier === 'index.html' ? '' : 'js/') + fichier +
          ', ligne' + (rel[fn][fichier].length > 1 ? 's ' : ' ') + rel[fn][fichier].join(', ') +
          '. Seul le plan appelle les calculs du coach. ' + CONSEIL);
      }
    });
  });
  return v;
}

function perimees(rel, autorisations) {
  const v = [];
  Object.keys(autorisations).forEach((fn) => {
    Object.keys(autorisations[fn]).forEach((fichier) => {
      if (!rel[fn] || !rel[fn][fichier]) {
        v.push('AUTORISATIONS.' + fn + '[\'' + fichier + '\'] n’a plus d’appel : retire l’entrée — ' +
          'la liste dit ce qui est, pas ce qui a été.');
      } else if (typeof autorisations[fn][fichier] === 'object') {
        const dans = rel[fn][fichier].dans || [];
        Object.keys(autorisations[fn][fichier]).forEach((appelante) => {
          if (dans.indexOf(appelante) < 0) {
            v.push('AUTORISATIONS.' + fn + '[\'' + fichier + '\'].' + appelante + ' n’appelle plus : retire l’entrée.');
          }
        });
      }
    });
  });
  return v;
}

// ── LES TESTS ───────────────────────────────────────────────────────────────

describe('architecture — un seul coach, un seul câblage', () => {
  const FICHIERS = perimetre();
  const REL = releve(FICHIERS, GARDEES);

  test('chaque fonction gardée existe, exportée par le module qui la définit', () => {
    global.self = global;
    require('../../v2/js/modele.js');
    require('../../v2/js/palier.js');
    const modules = { 'moteur.js': require('../../v2/js/moteur.js'), 'seance.js': require('../../v2/js/seance.js'),
      'generateur.js': require('../../v2/js/generateur.js'), 'deraille.js': require('../../v2/js/deraille.js'),
      'objectif.js': require('../../v2/js/objectif.js') };
    const absentes = GARDEES.filter((g) => typeof modules[g.module][g.fn] !== 'function')
      .map((g) => g.module + ' n’exporte plus `' + g.fn + '` : mets la liste GARDEES à jour.');
    expect(absentes).toEqual([]);
  });

  test('la liste d’autorisations ne nomme que des fonctions gardées, et chaque entrée a sa raison', () => {
    const noms = new Set(GARDEES.map((g) => g.cle || g.fn));
    Object.keys(AUTORISATIONS).forEach((fn) => {
      expect([fn, noms.has(fn)]).toEqual([fn, true]);
      Object.keys(AUTORISATIONS[fn]).forEach((f) => {
        expect([fn, f, f !== LE_COACH]).toEqual([fn, f, true]);
        const raison = AUTORISATIONS[fn][f];
        if (raison && typeof raison === 'object') {
          expect([fn, f, Object.keys(raison).length > 0]).toEqual([fn, f, true]);
          Object.keys(raison).forEach((appelante) =>
            expect([fn, f, appelante, raison[appelante].length > 20]).toEqual([fn, f, appelante, true]));
        } else expect([fn, f, typeof raison === 'string' && raison.length > 20]).toEqual([fn, f, true]);
      });
    });
  });

  test('⚠️ LA GARDE — seuls le plan et les fichiers autorisés appellent les calculs du coach', () => {
    // Le message dit la fonction, le fichier, la ligne, et quoi faire.
    expect(violations(REL, AUTORISATIONS)).toEqual([]);
  });

  test('la liste d’autorisations dit exactement ce qui est : aucune entrée sans appel', () => {
    expect(perimees(REL, AUTORISATIONS)).toEqual([]);
  });

  // B-M2 (181) — l'autorisation par fonction appelante. `consigneDExercice` a quatre sites dans app.js, tous nommés ;
  // un cinquième, depuis une autre fonction, échoue même si le fichier est autorisé.
  test('⚠️ B-M2 — les quatre sites de `consigneDExercice` sont nommés, un cinquième échoue', () => {
    expect(REL.consigneDExercice['app.js'].dans.slice().sort())
      .toEqual(['consigneDe', 'consigneDeLExercice', 'deuxSeancesDeLExercice', 'lestDeDemo']);
    const rel = { consigneDExercice: { 'app.js': Object.assign([10, 20], { dans: ['consigneDe', 'unCinquieme'] }) } };
    const v = violations(rel, { consigneDExercice: AUTORISATIONS.consigneDExercice });
    expect(v).toHaveLength(1);
    expect(v[0]).toContain('`unCinquieme`');
    expect(v[0]).toContain('AUTORISATIONS');
    // une fonction inscrite qui n'appelle plus est périmée
    const rel2 = { consigneDExercice: { 'app.js': Object.assign([10], { dans: ['consigneDe'] }) } };
    expect(perimees(rel2, { consigneDExercice: AUTORISATIONS.consigneDExercice }).join(' ')).toContain('lestDeDemo');
  });

  test('B-M2 — la fonction appelante se lit : nommée la plus proche, anonyme remontée, hors fonction nommée', () => {
    const src = 'function a() {\n  var x = function () { M.f(1); };\n  function b(p, q) { return M.f(p); }\n  M.f(2);\n}\nM.f(3);';
    const code = nettoyer(src, false);
    const idx = []; const re = /M\.f/g; let m;
    while ((m = re.exec(code)) !== null) idx.push(m.index);
    const r = appelantsDe(src, idx);
    expect(idx.map((i) => r[i])).toEqual(['a', 'b', 'a', null]);
  });

  test('B-B6 — deux fonctions de même nom, deux clés : `observationDe` du moteur et de l’objectif ne s’écrasent plus', () => {
    expect(REL['Moteur.observationDe']['app.js'].length).toBe(1);
    expect(REL['Objectif.observationDe']['app.js'].length).toBe(1);
    expect(AUTORISATIONS['Moteur.observationDe']).toBeTruthy();
    expect(AUTORISATIONS['Objectif.observationDe']).toBeTruthy();
  });

  // B-M3 (181) — « quand dégeler une consigne figée » est décidé dans app.js, à six endroits. Rien n'est implémenté
  // ici : l'invariant LISTE les six et échoue si un septième apparaît sans être inscrit (audit du 28/10/2026, M3).
  // Un dégel = un `delete consignes.parSlug[…]` dans app.js. Ajouter un levier = l'inscrire ici, avec la raison.
  const DEGELS = {
    poserZone: 1,           // la personne change sa zone : la consigne se recalcule dans la séance en cours
    poserLignesDeZone: 1,   // une correction de zone datée arrive à échéance
    poserMode: 1,           // la personne change le mode d'un exercice
    poserUnCote: 1,         // 30/12/2026 : la personne dit comment elle note un exercice fait un côté après l'autre : ces consignes se recalculent
    poserReglageExercice: 1,   // 15/12/2026 (v2_164) : la personne dit son matériel (paire ou un haltère, une pile ou deux câbles) : la consigne de CET exercice se recalcule
    poserZoneDePlanDe: 1,   // 193-3 : la personne change la zone du jour (routine ou « juste pour aujourd'hui »)
    consigneDe: 6,          // 31/12/2026 : + « Autre machine aujourd'hui » posé ou retiré (`consignes.ailleurs`) ; 29/12/2026 : + la barre trop lourde, quand « Ma salle » en a une plus légère (`fondement.barreLourde`)
    //          // la réponse au lest (`carte_lest`), la salle qui change le plafond (`salle_max`), « Retenter » posé ou annulé sur un gros cran (Q4, I293 : le geste de la séance change la ligne haute), et l'essai de « Ta priorité » posé ou annulé (25/12/2026 : le geste change la première série)
    calculerRejeu: 1        // le rejeu d'une séance reprise
  };
  test('⚠️ B-M3 — les dégels de consigne d’app.js sont treize, tous inscrits : un quatorzième échoue', () => {
    const app = FICHIERS.filter((f) => f.nom === 'app.js')[0];
    const code = nettoyer(app.src, false);
    const re = /delete\s+[\w.]*parSlug\s*\[/g;
    const idx = []; let m;
    while ((m = re.exec(code)) !== null) idx.push(m.index);
    const dans = appelantsDe(app.src, idx);
    const vus = {};
    idx.forEach((i) => { const n = dans[i] || '(hors fonction)'; vus[n] = (vus[n] || 0) + 1; });
    expect(vus).toEqual(DEGELS);
    expect(idx).toHaveLength(13);
    // aucun autre fichier servi ne dégèle une consigne
    FICHIERS.filter((f) => f.nom !== 'app.js').forEach((f) =>
      expect([f.nom, /delete\s+[\w.]*parSlug\s*\[/.test(nettoyer(f.src, false))]).toEqual([f.nom, false]));
  });

  test('le plan appelle bien le moteur : la garde lit le vrai câblage, pas un fichier vide', () => {
    ['reactionPour', 'planDeCouverture', 'lignesDePari', 'constatDuJour']
      .forEach((fn) => expect([fn, !!REL[fn][LE_COACH]]).toEqual([fn, true]));
  });

  // 124 (audit du 16/10/2026, 06 #5) — LA GARDE NE PROTÈGE QUE CE QU'ON Y INSCRIT. Ce contrôle ferme le trou : toute
  // fonction exportée par `moteur.js` et lue hors du moteur et du plan est inscrite, dans GARDEES (une décision du
  // coach, avec ses autorisations) ou au registre des notions (un fait, un format, avec ses lecteurs). Une fonction
  // nouvelle du moteur, appelée par un écran sans inscription, fait échouer la garde.
  test('⚠️ 205 — le plus petit disque se lit en UN endroit : `ma_salle.plus_petit_disque` et `disques_absents` ne sont lus que par moteur.js (la décision), profil.js (validation, brouillon) et questionnaire.js (le geste)', () => {
    const lecteurs = fs.readdirSync(path.join(__dirname, '../../v2/js')).filter((f) => f.endsWith('.js')).filter((f) => {
      const src = fs.readFileSync(path.join(__dirname, '../../v2/js', f), 'utf8');
      return /\.(plus_petit_disque|disques_absents)\b/.test(src);
    }).sort();
    expect(lecteurs).toEqual(['moteur.js', 'profil.js', 'questionnaire.js']);
  });

  test('⚠️ 124 — une fonction de `moteur.js` lue hors du moteur et du plan est inscrite (GARDEES ou NOTIONS)', () => {
    global.self = global;
    require('../../v2/js/modele.js');
    require('../../v2/js/palier.js');
    const M = require('../../v2/js/moteur.js');
    expect(nonInscritesDuMoteur(FICHIERS, M)).toEqual([]);
  });

  test('le contrôle 124 se lit vraiment : un appel nu se voit, par chaque alias ; un champ du même nom non', () => {
    const M = { jourCivil: function () {}, fonctionNeuve: function () {}, CONSTANTE: 4 };
    const f = (nom, src) => ({ nom, src });
    const fautes = nonInscritesDuMoteur([
      f('a.js', 'var Moteur = racine.THMoteur;\nMoteur.fonctionNeuve(1);'),
      f('b.js', 'function Moteur() { return racine.THMoteur; }\nvar x = Moteur().fonctionNeuve;'),
      f('c.js', 'var y = racine.THMoteur.fonctionNeuve(2);'),
      f('d.js', 'var Mo = racine.THMoteur;\nvar z = ligne.fonctionNeuve + Mo.jourCivil(1) + Mo.CONSTANTE;'),
      f('plan.js', 'Moteur().fonctionNeuve();'),
      f('moteur.js', 'fonctionNeuve();')
    ], M);
    expect(fautes.map((x) => x.split(' :')[0])).toEqual(['a.js:2 `fonctionNeuve`', 'b.js:2 `fonctionNeuve`',
      'c.js:1 `fonctionNeuve`']);
  });
});

// 124 — les fonctions de `moteur.js` lues par un fichier (hors moteur et plan) par un alias du module (`var Mo =
// racine.THMoteur`, `function Moteur() { return racine.THMoteur; }`, ou `racine.THMoteur.x`), qui ne sont ni dans
// GARDEES ni source d'une notion. `M` : le module chargé (seules ses FONCTIONS comptent — les constantes sont des valeurs).
function nonInscritesDuMoteur(fichiers, M) {
  const inscrites = new Set(GARDEES.filter((g) => g.module === 'moteur.js').map((g) => g.fn)
    .concat(NOTIONS.filter((n) => n.module === 'moteur.js').map((n) => n.fonction)));
  const fautes = [];
  fichiers.forEach((f) => {
    if (f.nom === 'moteur.js' || f.nom === LE_COACH) return;
    const code = nettoyer(f.src, false);
    const vars = [], fns = [];
    let m;
    const reVar = /([A-Za-z_$][\w$]*)\s*=\s*racine\s*\.\s*THMoteur\b(?!\s*\.)/g;
    while ((m = reVar.exec(code)) !== null) vars.push(m[1]);
    const reFn = /function\s+([A-Za-z_$][\w$]*)\s*\(\s*\)\s*\{\s*return\s+racine\s*\.\s*THMoteur\s*;?\s*\}/g;
    while ((m = reFn.exec(code)) !== null) fns.push(m[1]);
    const tetes = ['racine\\s*\\.\\s*THMoteur'].concat(vars.map((v) => '\\b' + echapper(v)))
      .concat(fns.map((v) => '\\b' + echapper(v) + '\\s*\\(\\s*\\)'));
    const re = new RegExp('(?:' + tetes.join('|') + ')\\s*\\.\\s*([A-Za-z_$][\\w$]*)', 'g');
    while ((m = re.exec(code)) !== null) {
      if (typeof M[m[1]] === 'function' && !inscrites.has(m[1])) {
        fautes.push(f.nom + ':' + ligneDe(code, m.index) + ' `' + m[1] + '` : ni dans GARDEES (une décision du coach, ' +
          'avec ses autorisations) ni au registre NOTIONS (un fait, un format, avec ses lecteurs) — inscris-la.');
      }
    }
  });
  return fautes;
}

// Le corps d'une fonction déclarée `function nom(...) { … }` dans un source
// nettoyé : de son accolade ouvrante à l'accolade qui la ferme.
function corpsDe(code, nom) {
  const m = new RegExp('function\\s+' + echapper(nom) + '\\s*\\(').exec(code);
  if (!m) return null;
  let i = code.indexOf('{', m.index);
  let prof = 0;
  for (let j = i; j < code.length; j++) {
    if (code[j] === '{') prof++;
    else if (code[j] === '}' && --prof === 0) return code.slice(i, j + 1);
  }
  return null;
}

describe('architecture — le registre des notions : une source, des lecteurs', () => {
  const FICHIERS = perimetre();
  const parNom = {};
  FICHIERS.forEach((f) => { parNom[f.nom] = f; });

  test('le registre est complet : chacune des sept PR de la consolidation y a ses notions', () => {
    const prs = ['PR 1', 'PR 2', 'PR 3', 'PR 4', 'PR 5', 'PR 6', 'PR 7'];
    expect(prs.filter((pr) => !NOTIONS.some((n) => n.pr === pr))).toEqual([]);
    // Après la consolidation (49-U20) : une notion porte le geste du chantier
    // qui l'a introduite (« 49-U20 »), ou la date d'un correctif hors chantier
    // (« correctif 03/10/2026 », le signe moins de l'assistance).
    expect(NOTIONS.filter((n) => prs.indexOf(n.pr) < 0 && !/^\d+-U\d+$/.test(n.pr) &&
      !/^correctif \d{2}\/\d{2}\/\d{4}$/.test(n.pr)).map((n) => n.notion)).toEqual([]);
  });

  test('chaque notion a sa source, déclarée dans son module, et sa raison', () => {
    NOTIONS.forEach((n) => {
      const code = nettoyer(parNom[n.module].src, false);
      expect([n.notion, !!corpsDe(code, n.fonction)]).toEqual([n.notion, true]);
      expect([n.notion, typeof n.raison === 'string' && n.raison.length > 20]).toEqual([n.notion, true]);
    });
  });

  test('⚠️ hors de son module, une notion ne se lit QUE chez ses lecteurs', () => {
    const fautes = [];
    NOTIONS.forEach((n) => {
      FICHIERS.forEach((f) => {
        if (f.nom === n.module || n.lecteurs.indexOf(f.nom) >= 0) return;
        const a = appels(f.src, { fn: n.fonction, motif: n.motif });
        if (a.length) fautes.push(n.notion + ' : `' + n.fonction + '` appelée dans ' + f.nom + ', ligne(s) ' + a.map((x) => x.ligne).join(', '));
      });
    });
    expect(fautes).toEqual([]);
  });

  test('246 · plus aucune lecture ad hoc de « la dernière pesée » pour un calcul, hors de poids.js', () => {
    const fautes = FICHIERS.filter((f) => f.nom !== 'poids.js' && /pesees\[\s*pesees\.length\s*-\s*1\s*\]/.test(nettoyer(f.src, false)))
      .map((f) => f.nom);
    expect(fautes).toEqual([]);
  });

  test('⚠️ dans son module, chaque fonction qui la dit passe par sa source', () => {
    const fautes = [];
    NOTIONS.filter((n) => n.par).forEach((n) => {
      const code = nettoyer(parNom[n.module].src, false);
      n.par.forEach((fn) => {
        const corps = corpsDe(code, fn);
        if (!corps) fautes.push(n.notion + ' : `' + fn + '` n’existe plus — mets le registre à jour');
        else if (!new RegExp('\\b' + echapper(n.fonction) + '\\s*\\(').test(corps)) {
          fautes.push(n.notion + ' : `' + fn + '` ne passe pas par `' + n.fonction + '`');
        }
      });
    });
    expect(fautes).toEqual([]);
  });

  test('⚠️ hors de son module, chaque fonction désignée passe par la source', () => {
    const fautes = [];
    NOTIONS.filter((n) => n.parAilleurs).forEach((n) => {
      Object.keys(n.parAilleurs).forEach((fichier) => {
        const code = nettoyer(parNom[fichier].src, false);
        n.parAilleurs[fichier].forEach((fn) => {
          const corps = corpsDe(code, fn);
          if (!corps) fautes.push(n.notion + ' : `' + fn + '` n’existe plus dans ' + fichier + ' — mets le registre à jour');
          else if (!new RegExp('\\.\\s*' + echapper(n.fonction) + '\\s*\\(').test(corps)) {
            fautes.push(n.notion + ' : `' + fn + '` (' + fichier + ') ne passe pas par `' + n.fonction + '`');
          }
        });
      });
    });
    expect(fautes).toEqual([]);
  });

  test('⚠️ aucune trace d’une décision écrite d’office', () => {
    const fautes = [];
    NOTIONS.filter((n) => n.interdit).forEach((n) => {
      const avecChaines = nettoyer(parNom[n.module].src, true);
      const m = n.interdit.motif.exec(avecChaines);
      if (m) fautes.push(n.notion + ' : ' + n.interdit.raison + ', ligne ' + ligneDe(avecChaines, m.index));
    });
    expect(fautes).toEqual([]);
  });

  test('⚠️ aucune trace hors de son module : la définition n’est écrite qu’une fois (PR 6)', () => {
    const fautes = [];
    NOTIONS.filter((n) => n.interditAilleurs).forEach((n) => {
      FICHIERS.forEach((f) => {
        if (f.nom === n.module) return;
        if (n.interditAilleurs.sauf && n.interditAilleurs.sauf[f.nom]) return;
        const avecChaines = nettoyer(f.src, true);
        const motif = new RegExp(n.interditAilleurs.motif.source, 'g');
        let m;
        while ((m = motif.exec(avecChaines)) !== null) {
          fautes.push(n.notion + ' : ' + n.interditAilleurs.raison + ' — ' + f.nom + ', ligne ' + ligneDe(avecChaines, m.index));
        }
      });
    });
    expect(fautes).toEqual([]);
  });

  // 75 — une exception à un interdit est nommée fichier par fichier, avec sa raison, et elle sert : le motif doit
  // encore se voir dans ce fichier (une exception sans objet se retire).
  test('⚠️ une exception à un interdit a sa raison, et elle sert encore', () => {
    const fautes = [];
    NOTIONS.filter((n) => n.interditAilleurs && n.interditAilleurs.sauf).forEach((n) => {
      Object.keys(n.interditAilleurs.sauf).forEach((nom) => {
        const raison = n.interditAilleurs.sauf[nom];
        if (typeof raison !== 'string' || raison.length < 20) fautes.push(n.notion + ' : l’exception pour ' + nom + ' n’a pas de raison');
        const f = FICHIERS.filter((x) => x.nom === nom)[0];
        if (!f) { fautes.push(n.notion + ' : l’exception nomme ' + nom + ', qui n’existe pas'); return; }
        if (!new RegExp(n.interditAilleurs.motif.source).test(nettoyer(f.src, true))) {
          fautes.push(n.notion + ' : l’exception pour ' + nom + ' ne sert plus — retire-la');
        }
      });
    });
    expect(fautes).toEqual([]);
  });

  test('l’interdit des frères se lit vraiment : `mouvement` lu hors de `freresDe` se voit, la colonne nommée non', () => {
    const n = NOTIONS.filter((x) => x.fonction === 'freresDe')[0];
    const voit = (t) => n.interditAilleurs.motif.test(t);
    expect(voit('if (a.mouvement === b.mouvement) return true;')).toBe(true);
    expect(voit("var m = e['mouvement'];")).toBe(true);
    expect(voit("select('slug, nom, mouvement')")).toBe(false);
    expect(voit('Modele.freresDe(index, slug)')).toBe(false);
  });

  test('l’interdit de la fiche de spécialité se lit vraiment : un but comparé à la main se voit, les quatre faux positifs connus non', () => {
    const n = NOTIONS.filter((x) => x.fonction === 'specialiteDe')[0];
    const voit = (t) => n.interditAilleurs.motif.test(t);
    // une ligne fautive écrite ici
    expect(voit("if (Profil.objectifDe(profil) === 'forme') return null;")).toBe(true);
    expect(voit("var historique = entree.objectif !== 'calisthenie' ? 1 : 2;")).toBe(true);
    expect(voit("if (p.objectif === 'force' && !debutant) return 1;")).toBe(true);
    expect(voit("var plusTot = obj === 'muscle' || x;")).toBe(true);
    expect(voit("var OBJECTIFS_X = ['force', 'muscle'];")).toBe(true);
    // les faux positifs connus (le contradicteur du 26/11) : une raison de chauffe, un mode, une raison de proposition
    expect(voit("else if (raison === 'forme') x = 1;")).toBe(false);
    expect(voit("if (d.raison === 'forme') return 1;")).toBe(false);
    expect(voit("if (prop.mode === 'force') return 1;")).toBe(false);
    expect(voit("if (q.raison === 'muscle') return 1;")).toBe(false);
    // la fiche lue : jamais fautive
    expect(voit('if (Modele.specialiteDe(objectif).semaineDeForme) return 1;')).toBe(false);
  });

  test('l’interdit du formateur se lit vraiment', () => {
    const n = NOTIONS.filter((x) => x.fonction === 'nombreSigne')[0];
    const voit = (t) => n.interditAilleurs.motif.test(t);
    expect(voit("String(p).replace('.', ',')")).toBe(true);
    expect(voit("d.toLocaleDateString('fr-FR', {})")).toBe(true);
    expect(voit("'\\u2212' + x")).toBe(true);
    expect(voit("var MOIS = ['janv.', 'févr.'];")).toBe(true);
    expect(voit("Modele.nombreSigne(p)")).toBe(false);
    // 124 — les jours comme les mois.
    expect(voit("var NOMS = ['lundi', 'mardi', 'mercredi'];")).toBe(true);
    expect(voit("var J = [\"Dimanche\", \"Lundi\"];")).toBe(true);
    expect(voit("var C = ['Lun', 'Mar', 'Mer'];")).toBe(true);
    expect(voit("['L', 'M', 'M', 'J', 'V', 'S', 'D'].forEach(f)")).toBe(true);
    expect(voit("var P = /^(Lundi|Mardi|Mercredi) — /;")).toBe(true);
    expect(voit("debut: depuis ? 'aujourdhui' : 'lundi'")).toBe(false);
    expect(voit("Modele.JOURS_DEPUIS_LUNDI.map(f)")).toBe(false);
  });

  test('l’interdit du formateur unique se lit vraiment : la copie se voit, l’appel non (I201)', () => {
    const m = (f) => NOTIONS.filter((x) => x.fonction === f)[0].interditAilleurs.motif;
    const kg = m('kgTexte'), t = m('tonnesTexte'), jour = m('jourDit'), duree = m('formatDuree'), pct = m('pourcentTexte');
    expect(kg.test("var s = nombreFr(x) + ' kg';")).toBe(true);
    expect(kg.test("var s = nombreFr(x) + '\\u00a0kg';")).toBe(true);
    expect(kg.test("var s = nombreFr(x) + INSECABLE + 'kg';")).toBe(true);
    expect(kg.test('var s = Math.round(v * 10) / 10;')).toBe(true);
    expect(kg.test('var s = Modele.kgTexte(x);')).toBe(false);
    expect(kg.test("el('small', null, 'kg');")).toBe(false);   // l'étiquette d'une unité à part
    expect(t.test("var s = tonnes + '\\u00a0t';")).toBe(true);
    expect(t.test("var s = Bilan.tonnesDuRecap(kg);")).toBe(true);
    expect(t.test('var s = Modele.tonnesTexte(kg);')).toBe(false);
    expect(jour.test("var s = d.getDate() + ' ' + MOIS_COURTS[d.getMonth()];")).toBe(true);
    expect(jour.test("var s = jour === '01' ? '1er' : jour;")).toBe(true);
    expect(jour.test("var n = Modele.MOIS_LONGS[3];")).toBe(true);
    expect(jour.test('var s = Modele.jourDit(d, { annee: true });')).toBe(false);
    expect(duree.test("var s = h + ' h ' + deux(m);")).toBe(true);
    expect(duree.test('var s = Modele.formatDuree(900);')).toBe(false);
    expect(pct.test("var s = x + ' %';")).toBe(true);
    expect(pct.test("var s = x + INSECABLE + '%';")).toBe(true);
    expect(pct.test('var s = Modele.pourcentTexte(x);')).toBe(false);
  });

  test('l’interdit de la proposition se lit vraiment : un second compte des leviers se voit, l’appel et les autres leviers non', () => {
    const n = NOTIONS.filter((x) => x.fonction === 'estUneProposition')[0];
    const voit = (t) => n.interditAilleurs.motif.test(t);
    expect(voit("if (!d.silence && (d.leviers || []).length) ignorees++;")).toBe(true);
    expect(voit('var b = dn.leviers.length > 0;')).toBe(true);
    expect(voit('if (M.estUneProposition(dn) && !prises(l.iSerie).length) ignorees++;')).toBe(false);
    expect(voit("boutons: (d.leviers || []).map(function (cle) { return cle; }),")).toBe(false);
    expect(voit("!(x.leviersGardes.leviers || []).length")).toBe(false);
  });

  test('l’interdit du silence du coach se lit vraiment : un second test de l’intention se voit, l’appel au fait non', () => {
    const n = NOTIONS.filter((x) => x.fonction === 'coachSeTait')[0];
    const voit = (t) => n.interditAilleurs.motif.test(t);
    expect(voit("if (profil && profil.intention === 'entretien') return {};")).toBe(true);
    expect(voit("if (profil.intention !== \"entretien\") return;")).toBe(true);
    expect(voit("if (Moteur.intentionDe(profil && profil.intention, null) === 'entretien') return false;")).toBe(true);
    expect(voit('if (Moteur.coachSeTait(profil && profil.intention)) return {};')).toBe(false);
    expect(voit("var i = Moteur.intentionDe(profil && profil.intention, modeDe(slug));")).toBe(false);
    expect(voit("if (plan.intention === 'entretien') {")).toBe(false);   // le VÉRIFICATEUR lit le plan, pas le profil
  });

  test('l’interdit se lit vraiment : les trois formes écrites en dur se voient, l’appel non', () => {
    const n = NOTIONS.filter((x) => x.interditAilleurs)[0];
    const voit = (t) => n.interditAilleurs.motif.test(t);
    expect(voit("if (s.type_serie !== 'travail') return;")).toBe(true);
    expect(voit('return Seance.typeDe(s) === "travail";')).toBe(true);
    expect(voit("((p.serie.type_serie || 'travail') === 'travail')")).toBe(true);
    expect(voit('if (!Modele.estTravail(s)) return;')).toBe(false);
    expect(voit("type_serie: 'travail',")).toBe(false);
  });

  test('le registre se lit vraiment : une décision écrite d’office et un lecteur de trop se voient', () => {
    const n = NOTIONS[1];
    expect(n.interdit.motif.test('x = c.ligne ? \'une série de plus\' : \'ta dernière série\';')).toBe(true);
    expect(n.interdit.motif.test('\'Ta dernière série a chuté après des séries stables\'')).toBe(false);
    expect(appels('var p = Moteur.pourquoiConsigne(x.consigne);', { fn: 'pourquoiConsigne' })).toHaveLength(1);
    expect(corpsDe('function a(x) { return b(x, { y: 1 }); } function c() {}', 'a')).toBe('{ return b(x, { y: 1 }); }');
  });
});

describe('architecture — le module des faits : un fait ne se déclare que dans faits.js (58-1)', () => {
  const FICHIERS = perimetre();

  test('les faits du module : cinquante (le volume d’une fenêtre de jours en 222, les points d’un exercice et le choix des exercices de Progression en 206, ce qui a le plus progressé en 220, la série du max et la douleur répétée en 202, le max d’avant la semaine de mesure en 193-4, treize en 58-1, trois du journal en 58-2, un du questionnaire en 60-2a, un du programme déduit en 60-3, deux du programme construit en 60-4, un du jeu en 64A, un du bilan en 66A, les habitudes en 66C, la dernière séance en 66D, le récap de fin de séance en 71, l’entrée et le parcours en 75, les médailles d’une séance d’autrui en 87, mes séries comptées pour le social en 89, les records et les nombres de la guilde en 90, les trois des bilans de période en 95, les heures et les jours à la salle en 97, les quatre de la recherche d’exercice en 126, ce qui manque aux séances en 131, les échelles de la semaine en 145, la vraisemblance d’une série et la question du record en 185), chacun déclaré et exporté par faits.js', () => {
    global.self = global;
    require('../../v2/js/modele.js');
    require('../../v2/js/semaine.js');
    require('../../v2/js/bilan.js');
    require('../../v2/js/palier.js');
    require('../../v2/js/moteur.js');
    require('../../v2/js/seance.js');
    require('../../v2/js/periode.js');
    require('../../v2/js/parcours.js');
    const instance = require('../../v2/js/faits.js').creer();
    expect(FAITS.length).toBe(71);   // 31/12/2026 le record dès la série validée : + recordSousLaSerie ; 24/12/2026 succès insolites : + heuresParSeance, + lectureDesInsolites ; 24/12/2026 « Tes médailles » : + medaillesDuSommaire ; le cycle dès la création : + seancesRecentesDe ; 23/12/2026 « 0 rep, la suite » : + departAZero ; « Une seule médaille » : medaillesParNiveau, orsDeLaPeriode, ancienOrDeLExercice → medaillesDeLaListe, ancienRecordDeLExercice ; 23/12/2026 « Sur ses traces » : + carnetPartage ;   // 19/12/2026 le cran d'une pile : − pasDeLaPile (la scène lit `Moteur.cranDeLExercice`) ;   // 15/12/2026 « J'ai mal » : − seancesAvecDouleurParExercice ;   // 11/12/2026 « Ton année en 3D » : + ordreDeLaPeriode ; médailles : + medaillesParNiveau, orsDeLaPeriode, ancienOrDeLExercice ;   // 29/11/2026 « Les paris en coulisse » : + parisDuCoach ; un seul max (§9.51) : + maxEstimesAvantLeTest ; mots PR 6 : + datesDeLaFenetre ; 272 : + faitsDuNiveau ; 266 : + semainesDeSuite, derniereHausseDuRecord ; 250 : + estUneNote ; 242 : + noteDeLaDerniereFois, noteDeLExercice ; 245-6 : + essaiAZero
    expect(FAITS.filter((fn) => typeof instance[fn] !== 'function')).toEqual([]);
  });

  test('⚠️ aucun autre fichier servi ne déclare une fonction d’un fait', () => {
    const fautes = [];
    FICHIERS.forEach((f) => {
      if (f.nom === 'faits.js') return;
      const code = nettoyer(f.src, false);
      FAITS.forEach((fn) => {
        if (corpsDe(code, fn) !== null) fautes.push('`' + fn + '` est déclarée dans ' + f.nom + ' : un fait s’assemble dans faits.js, l’écran le lit.');
      });
    });
    expect(fautes).toEqual([]);
  });

  // ⚠️ LE PIÈGE DU HISSAGE (trouvé par le banc des routines, 58-1). Un `var
  // faits = 0;` local dans `rendreMesExercices` masquait l'instance du module :
  // hissé, il valait `undefined` à l'appel de `faits.datesDesExercices(…)`, et
  // « Tous mes exercices » restait vide. Dans app.js, `faits` et `corpus` ne se
  // déclarent qu'une fois — ni variable locale, ni paramètre du même nom.
  const MASQUES = (code, nom) => {
    const re = new RegExp('\\b(?:var|let|const)\\s+' + nom + '\\b|\\bfunction\\s*\\w*\\s*\\(([^)]*)\\)', 'g');
    let n = 0, m;
    while ((m = re.exec(code)) !== null) {
      if (m[1] === undefined) n++;
      else if (new RegExp('\\b' + nom + '\\b').test(m[1])) n++;
    }
    return n;
  };

  test('⚠️ dans app.js, `faits` et `corpus` ne se redéclarent pas (aucun masque de l’instance)', () => {
    const app = FICHIERS.filter((f) => f.nom === 'app.js')[0];
    const code = nettoyer(app.src, false);
    expect(MASQUES(code, 'faits')).toBe(1);
    expect(MASQUES(code, 'corpus')).toBe(0);
    expect(corpsDe(code, 'corpus')).not.toBeNull();
  });

  test('la garde du masque voit une variable locale et un paramètre', () => {
    expect(MASQUES('var faits = THFaits.creer();\nfunction f() { var faits = 0; }', 'faits')).toBe(2);
    expect(MASQUES('var faits = THFaits.creer();\nfunction f(a, faits) {}', 'faits')).toBe(2);
    expect(MASQUES('var faits = THFaits.creer();\nfunction f() { return faits.dernierRecord(c); }', 'faits')).toBe(1);
  });

  test('la garde voit vraiment une seconde déclaration', () => {
    const code = nettoyer('function dernierRecord() { return null; }\nvar x = faits.dernierRecord(c);', false);
    expect(corpsDe(code, 'dernierRecord')).not.toBeNull();
    expect(corpsDe(nettoyer('var x = faits.dernierRecord(c);', false), 'dernierRecord')).toBeNull();
  });
});

// ── 64A — LE COACH NE LIT JAMAIS LE JEU (JEU-V1 §1) ─────────────────────────
// Un seul fil, sans boucle : les faits nourrissent le coach ET le jeu ; le coach
// ne lit jamais le jeu, le jeu ne lit jamais le coach (ni plan, ni consigne, ni
// pari). `THJeu` n'apparaît que chez les lecteurs du jeu — son module seul en
// 64A ; 64B y inscrira l'écran, avec sa raison. Le source est lu commentaires
// retirés, chaînes GARDÉES (`racine['THJeu']` se voit).
// `{ fichier: raison }` — élargir est un geste conscient, avec sa raison (64B).
const LECTEURS_DU_JEU = {
  'jeu.js': 'le module du jeu lui-même.',
  'app.js': '64B (JEU-V1 §9) : l’ÉCRAN du jeu — l’onglet et ses sous-vues, le Profil, la feuille « Terminer ». Il ' +
    'calcule l’état (`etatDuJeu`, `apport`) et ses lectures, et passe des données au rendu, qui ne nomme pas le jeu.'
};
const LE_JEU_NE_NOMME_PAS = /\b(?:THPlan|THMoteur|THPalier|planDeSeance|prediction)\b/;
const nommeLeJeu = (src) => {
  const code = nettoyer(src, true);
  const lignes = [];
  const re = /\bTHJeu\b/g;
  let m;
  while ((m = re.exec(code)) !== null) lignes.push(ligneDe(code, m.index));
  return lignes;
};
const nommeLeCoach = (src) => LE_JEU_NE_NOMME_PAS.exec(nettoyer(src, true));

// 64B — LES FICHIERS DU COACH NE NOMMENT NI LE JEU NI SES FAITS. Le plan et le moteur (la consigne, la réaction),
// le palier, la semaine et le bilan (les faits du coach), la séance, le générateur, les routines, le
// questionnaire et la période (les autres voix du coach). Le coach ne parle jamais du jeu (JEU-V1 §1.1).
const FICHIERS_DU_COACH = ['plan.js', 'moteur.js', 'palier.js', 'semaine.js', 'bilan.js', 'seance.js',
  'generateur.js', 'routines.js', 'questionnaire.js', 'periode.js'];
const NOMME_LE_JEU_OU_SES_FAITS = /\b(?:THJeu|faitsDuJeu|THInsolites|THInsolitesTextes|lectureDesInsolites)\b/;   // 24/12/2026 — les succès insolites sont du jeu
const coachNommeLeJeu = (src) => NOMME_LE_JEU_OU_SES_FAITS.exec(nettoyer(src, true));

describe('architecture — le coach ne lit jamais le jeu, le jeu ne lit jamais le coach (64A)', () => {
  const FICHIERS = perimetre();
  const parNom = {};
  FICHIERS.forEach((f) => { parNom[f.nom] = f; });

  test('⚠️ `THJeu` n’apparaît que chez les lecteurs du jeu', () => {
    const fautes = [];
    FICHIERS.forEach((f) => {
      if (Object.prototype.hasOwnProperty.call(LECTEURS_DU_JEU, f.nom)) return;
      const l = nommeLeJeu(f.src);
      if (l.length) fautes.push('`THJeu` nommé dans ' + f.nom + ', ligne(s) ' + l.join(', ') + ' : le coach ne lit ' +
        'jamais le jeu. Un écran qui l’affiche s’inscrit dans LECTEURS_DU_JEU, avec sa raison.');
    });
    expect(fautes).toEqual([]);
  });

  test('⚠️ le jeu ne nomme rien du coach (plan, moteur, palier, prédiction)', () => {
    const m = nommeLeCoach(parNom['jeu.js'].src);
    expect(m ? '`' + m[0] + '` nommé dans jeu.js' : null).toBeNull();
  });

  test('la garde lit le vrai câblage : le module du jeu existe et se nomme lui-même', () => {
    expect(nommeLeJeu(parNom['jeu.js'].src).length).toBeGreaterThan(0);
    expect(Object.keys(LECTEURS_DU_JEU).every((f) => !!parNom[f])).toBe(true);
    // Chaque lecteur a sa raison, et chacun nomme vraiment le jeu (la liste dit ce qui est).
    Object.keys(LECTEURS_DU_JEU).forEach((f) => {
      expect([f, typeof LECTEURS_DU_JEU[f] === 'string' && LECTEURS_DU_JEU[f].length > 10]).toEqual([f, true]);
      expect([f, nommeLeJeu(parNom[f].src).length > 0]).toEqual([f, true]);
    });
  });

  test('⚠️ les succès insolites (24/12/2026) : rien du coach dans leur module, et ils ne se lisent que chez l’écran', () => {
    const m = nommeLeCoach(parNom['insolites.js'].src);
    expect(m ? '`' + m[0] + '` nommé dans insolites.js' : null).toBeNull();
    const lecteurs = FICHIERS.filter((f) => /\bTHInsolites(?:Textes)?\b/.test(nettoyer(f.src, true))).map((f) => f.nom).sort();
    expect(lecteurs).toEqual(['app.js', 'insolites-textes.js', 'insolites.js']);
    expect(nommeLeJeu(parNom['insolites.js'].src)).toEqual([]);   // zéro point : l’état du jeu ne change pas d’une ligne
    expect(/\b(?:Insolites|THInsolites)\b/.test(nettoyer(parNom['jeu.js'].src, true))).toBe(false);
  });

  test('⚠️ 64B — aucun fichier du coach ne nomme `THJeu` ni `faitsDuJeu`', () => {
    const fautes = FICHIERS_DU_COACH.map((f) => {
      expect([f, !!parNom[f]]).toEqual([f, true]);
      const m = coachNommeLeJeu(parNom[f].src);
      return m ? '`' + m[0] + '` nommé dans ' + f : null;
    }).filter(Boolean);
    expect(fautes).toEqual([]);
  });

  test('64B — la garde du coach mord : un `faitsDuJeu` glissé dans moteur.js et un `THJeu` dans semaine.js se voient', () => {
    expect(coachNommeLeJeu(parNom['moteur.js'].src + '\nvar e = faits.faitsDuJeu(c, j);\n')).not.toBeNull();
    expect(coachNommeLeJeu(parNom['semaine.js'].src + '\nvar J = racine[\'THJeu\'];\n')).not.toBeNull();
    expect(coachNommeLeJeu(parNom['moteur.js'].src + '\n// faitsDuJeu, en commentaire\n')).toBeNull();
  });

  test('l’interdit se lit vraiment : un `THJeu` glissé dans plan.js et un `THMoteur` glissé dans jeu.js se voient', () => {
    const plan = parNom['plan.js'].src;
    expect(nommeLeJeu(plan)).toEqual([]);
    expect(nommeLeJeu(plan + '\nvar etat = racine.THJeu.etatDuJeu(e);\n').length).toBe(1);
    expect(nommeLeJeu(plan + '\nvar j = racine[\'THJeu\'];\n').length).toBe(1);
    expect(nommeLeJeu(plan + '\n// racine.THJeu, en commentaire\n')).toEqual([]);
    const jeu = parNom['jeu.js'].src;
    expect(nommeLeCoach(jeu)).toBeNull();
    expect(nommeLeCoach(jeu + '\nvar M = racine.THMoteur;\n')).not.toBeNull();
    ['THPlan.x', 'THPalier.y', 'planDeSeance(a)', 'Moteur.prediction(b)'].forEach((x) =>
      expect([x, nommeLeCoach(jeu + '\n' + x + ';\n') !== null]).toEqual([x, true]));
    expect(nommeLeCoach(jeu + '\n/* THMoteur, en commentaire */\n')).toBeNull();
  });
});

// La lecture elle-même : sans ces cas, un défaut du lecteur rendrait la garde
// muette sans que rien ne tombe.
describe('architecture — la lecture du source', () => {
  const G = (fn, extra) => Object.assign({ fn, module: 'moteur.js' }, extra || {});
  const FANTOME = GARDEES.filter((g) => g.fn === 'fantome')[0];

  test('les accès par propriété se voient, quel que soit l’alias', () => {
    const src = 'var a = Moteur.reactionPour(x);\nvar b = M.reactionPour(y);\n' +
      'racine.THMoteur.reactionPour(z);\nMoteur().reactionPour(w);\nMoteur[\'reactionPour\'](v);';
    expect(appels(src, G('reactionPour')).map((x) => x.ligne)).toEqual([1, 2, 3, 4, 5]);
  });

  test('les commentaires et les chaînes ne comptent pas, les lignes restent justes', () => {
    const src = '// Moteur.reactionPour(x)\n/* M.reactionPour(\n y) */\nvar s = "Moteur.reactionPour()";\n' +
      'var t = \'M.reactionPour\';\nMoteur.reactionPour(ok);';
    expect(appels(src, G('reactionPour')).map((x) => x.ligne)).toEqual([6]);
  });

  test('un préfixe ne compte pas : `reactionPourTout` n’est pas `reactionPour`', () => {
    expect(appels('Moteur.reactionPourTout(x);', G('reactionPour'))).toEqual([]);
  });

  test('`fantome` : l’appel qualifié par le module compte, le champ et le rappel de la vue non', () => {
    const src = 'Seance.fantome(s, 0, 1);\nvar f = vue.fantome(i, j);\nl.fantome = null;\nS().fantome(a);';
    expect(appels(src, FANTOME).map((x) => x.ligne)).toEqual([1, 4]);
  });

  test('le message d’échec dit la fonction, le fichier, la ligne, et quoi faire', () => {
    const rel = { reactionPour: { 'rendu.js': [12, 40] } };
    const v = violations(rel, {});
    expect(v).toHaveLength(1);
    expect(v[0]).toContain('`reactionPour`');
    expect(v[0]).toContain('v2/js/rendu.js');
    expect(v[0]).toContain('lignes 12, 40');
    expect(v[0]).toContain('planDeSeance');
    expect(v[0]).toContain('AUTORISATIONS');
  });
});

// ── 55-1 — UNE FONCTION, UN NOM, PAR MODULE ─────────────────────────────────
//
// Deux déclarations du même nom dans un même module : la seconde efface la
// première, en silence. Le 06/10/2026, `bilanDe(mois)` (le bilan du mois) a
// effacé `bilanDe(bloc)` (le bilan de fin de bloc) dans `app.js` — la carte
// de fin de bloc s'est vidée, et seul le banc « cycles » l'a vu.
describe('architecture — aucune fonction de premier niveau déclarée deux fois dans un module', () => {
  const fs = require('fs');
  const path = require('path');
  const dossier = path.join(__dirname, '../../v2/js');
  test('chaque module v2 : un nom, une déclaration', () => {
    const fautes = [];
    fs.readdirSync(dossier).filter((f) => f.endsWith('.js')).forEach((f) => {
      const src = fs.readFileSync(path.join(dossier, f), 'utf8');
      const vus = {};
      const re = /^  (?:async )?function (\w+)\s*\(/gm;
      let m;
      while ((m = re.exec(src))) vus[m[1]] = (vus[m[1]] || 0) + 1;
      Object.keys(vus).filter((k) => vus[k] > 1).forEach((k) => fautes.push(f + ' : ' + k + ' (' + vus[k] + ' fois)'));
    });
    expect(fautes).toEqual([]);
  });
  test('la garde voit vraiment un doublon', () => {
    const re = /^  (?:async )?function (\w+)\s*\(/gm;
    const src = '  function a() {}\n  function a(x) {}\n    function b() {}\n';
    const noms = [];
    let m;
    while ((m = re.exec(src))) noms.push(m[1]);
    expect(noms).toEqual(['a', 'a']);
  });
});

// ── 58-2 — LE JOURNAL DES RECORDS : LU DANS `faits.js`, ÉCRIT PAR LA SEULE FILE ──
//
// La lecture est au registre (`recordsDuJournal`, lecteurs : aucun hors du
// module). L'écriture a UN chemin, et cette garde refuse un second écrivain :
//   · en base, une seule fonction touche `records` en écriture —
//     `THDonnees.ajouterRecords`, un ajout qui ignore les doublons ;
//   · elle n'est appelée que par la vidange de la file (`app.js`, `executer`) ;
//   · une entrée du journal ne se pose que par `poserJournal` (`app.js`).
describe('architecture — le journal des records : un seul écrivain (58-2)', () => {
  const FICHIERS = perimetre();
  const parNom = {};
  FICHIERS.forEach((f) => { parNom[f.nom] = f; });
  const ECRITURE_RECORDS = /from\(\s*(['"])records\1\s*\)[\s\S]{0,120}?\.\s*(insert|upsert|update|delete)\s*\(/g;
  const compter = (texte, re) => (texte.match(new RegExp(re.source, 'g')) || []).length;

  test('⚠️ en base, `records` ne s’écrit que dans `ajouterRecords` (donnees.js)', () => {
    const fautes = [];
    FICHIERS.forEach((f) => {
      const code = nettoyer(f.src, true);
      const n = compter(code, ECRITURE_RECORDS);
      if (f.nom !== 'donnees.js') { if (n) fautes.push(f.nom + ' écrit `records` (' + n + ')'); return; }
      const corps = corpsDe(code, 'ajouterRecords');
      if (!corps) { fautes.push('ajouterRecords absente de donnees.js'); return; }
      if (compter(corps, ECRITURE_RECORDS) !== 1 || n !== 1) fautes.push('donnees.js : ' + n + ' écriture(s) de `records`, dont ' + compter(corps, ECRITURE_RECORDS) + ' dans ajouterRecords');
    });
    expect(fautes).toEqual([]);
  });

  test('⚠️ et c’est un ajout qui IGNORE les doublons — jamais un upsert qui modifie', () => {
    const corps = corpsDe(nettoyer(parNom['donnees.js'].src, true), 'ajouterRecords');
    expect(corps).toMatch(/onConflict:\s*'set_id,type'/);
    expect(corps).toMatch(/ignoreDuplicates:\s*true/);
  });

  test('⚠️ `ajouterRecords` n’est appelée que par la vidange (`executer`, app.js)', () => {
    const fautes = [];
    FICHIERS.forEach((f) => {
      if (f.nom === 'donnees.js') return;
      const a = appels(f.src, { fn: 'ajouterRecords' });
      if (!a.length) return;
      if (f.nom !== 'app.js') { fautes.push(f.nom + ' appelle ajouterRecords'); return; }
      const corps = corpsDe(nettoyer(f.src, false), 'executer');
      const dedans = corps ? (corps.match(/\.\s*ajouterRecords\s*\(/g) || []).length : 0;
      if (dedans !== a.length) fautes.push('app.js appelle ajouterRecords hors d’executer');
    });
    expect(fautes).toEqual([]);
    expect(appels(parNom['app.js'].src, { fn: 'ajouterRecords' }).length).toBe(1);
  });

  test('⚠️ une entrée du journal ne se pose que par `poserJournal` (app.js)', () => {
    const fautes = [];
    FICHIERS.forEach((f) => {
      if (f.nom === 'attente.js') return;
      const code = nettoyer(f.src, false);
      const n = (code.match(/\bAJOUTER\b/g) || []).length;
      if (!n) return;
      // 246 — `AJOUTER` sert aussi, hors du journal, à l'import des mesures de Hevy (un ajout seul de pesées) : il se pose
      // dans `poserPeseesImportees` et se lit dans `executer` (la branche `Attente.PESEES`). Nulle part ailleurs.
      const dedans = f.nom !== 'app.js' ? 0 : ['poserJournal', 'poserPeseesImportees', 'executer'].reduce((t, nom) => {
        const corps = corpsDe(code, nom);
        return t + (corps ? (corps.match(/\bAJOUTER\b/g) || []).length : 0);
      }, 0);
      if (dedans !== n) fautes.push(f.nom + ' pose une entrée du journal hors de poserJournal');
    });
    expect(fautes).toEqual([]);
  });

  test('la garde se lit vraiment : un second écrivain se voit', () => {
    const code = nettoyer("client().from('records').upsert(l);\nclient().from('records').select('id');", true);
    expect(compter(code, ECRITURE_RECORDS)).toBe(1);
    expect(compter(nettoyer("client().from(\"records\")\n  .delete().eq('id', x);", true), ECRITURE_RECORDS)).toBe(1);
  });
});

// ── 60-2a — LA PESÉE : ÉCRITE PAR LA SEULE FILE, ET CE QUI LA FUSIONNE ────────
//
// `body_weight_log` n'était que lue ; le questionnaire en écrit une. L'écriture a
// UN chemin, comme le journal des records, et cette garde refuse un second
// écrivain :
//   · en base, une seule fonction touche la table en écriture —
//     `THDonnees.enregistrerPesee`, un upsert sur (`user_id`, `date`) qui
//     FUSIONNE (deux pesées le même jour n'en font qu'une, la dernière l'emporte) ;
//   · elle n'est appelée que par la vidange de la file (`app.js`, `executer`) ;
//   · une entrée de la file ne se pose que par `poserPesee` (`app.js`).
// ── 69 — LE RATTACHEMENT D'UN NOM IMPORTÉ : ÉCRIT PAR LA SEULE FILE ────────────
//
// `alias_exercice` (`v2_076`) : le nom Hevy qu'une personne a rattaché à un
// exercice du catalogue. Une ligne retient un choix pour tous les imports
// suivants — elle a UN chemin, comme la pesée :
//   · en base, une seule fonction touche la table en écriture —
//     `THDonnees.enregistrerAlias`, un upsert sur (`user_id`, `alias_norme`) qui
//     FUSIONNE (rattacher de nouveau le même nom remplace le choix) ;
//   · elle n'est appelée que par la vidange de la file (`app.js`, `executer`) ;
//   · une entrée de la file ne se pose que par `poserAlias` (`app.js`).
describe('architecture — le rattachement d’un nom importé : un seul écrivain (69)', () => {
  const FICHIERS = perimetre();
  const parNom = {};
  FICHIERS.forEach((f) => { parNom[f.nom] = f; });
  const ECRITURE_ALIAS = /from\(\s*(['"])alias_exercice\1\s*\)[\s\S]{0,120}?\.\s*(insert|upsert|update|delete)\s*\(/g;
  const compter = (texte, re) => (texte.match(new RegExp(re.source, 'g')) || []).length;

  test('⚠️ en base, `alias_exercice` ne s’écrit que dans `enregistrerAlias` (donnees.js)', () => {
    const fautes = [];
    FICHIERS.forEach((f) => {
      const code = nettoyer(f.src, true);
      const n = compter(code, ECRITURE_ALIAS);
      if (f.nom !== 'donnees.js') { if (n) fautes.push(f.nom + ' écrit `alias_exercice` (' + n + ')'); return; }
      const corps = corpsDe(code, 'enregistrerAlias');
      if (!corps) { fautes.push('enregistrerAlias absente de donnees.js'); return; }
      if (compter(corps, ECRITURE_ALIAS) !== 1 || n !== 1) {
        fautes.push('donnees.js : ' + n + ' écriture(s) de `alias_exercice`, dont ' + compter(corps, ECRITURE_ALIAS) + ' dans enregistrerAlias');
      }
    });
    expect(fautes).toEqual([]);
  });

  test('⚠️ et c’est un upsert qui FUSIONNE sur (user_id, alias_norme), sans jamais envoyer la colonne générée', () => {
    const corps = corpsDe(nettoyer(parNom['donnees.js'].src, true), 'enregistrerAlias');
    expect(corps).toMatch(/onConflict:\s*'user_id,alias_norme'/);
    expect(corps).not.toMatch(/ignoreDuplicates/);
    const pose = corpsDe(nettoyer(parNom['app.js'].src, true), 'poserAlias');
    expect(pose).not.toMatch(/alias_norme/);
  });

  test('⚠️ `enregistrerAlias` n’est appelée que par la vidange (`executer`, app.js)', () => {
    const fautes = [];
    FICHIERS.forEach((f) => {
      if (f.nom === 'donnees.js') return;
      const a = appels(f.src, { fn: 'enregistrerAlias' });
      if (!a.length) return;
      if (f.nom !== 'app.js') { fautes.push(f.nom + ' appelle enregistrerAlias'); return; }
      const corps = corpsDe(nettoyer(f.src, false), 'executer');
      const dedans = corps ? (corps.match(/\.\s*enregistrerAlias\s*\(/g) || []).length : 0;
      if (dedans !== a.length) fautes.push('app.js appelle enregistrerAlias hors d’executer');
    });
    expect(fautes).toEqual([]);
    expect(appels(parNom['app.js'].src, { fn: 'enregistrerAlias' }).length).toBe(1);
  });

  test('⚠️ une entrée de la file pour un rattachement ne se pose que par `poserAlias` (app.js)', () => {
    const fautes = [];
    FICHIERS.forEach((f) => {
      if (f.nom === 'attente.js') return;
      const code = nettoyer(f.src, false);
      const poses = (code.match(/table:\s*Attente\.ALIAS\b/g) || []).length;
      if (!poses) return;
      const corps = f.nom === 'app.js' ? corpsDe(code, 'poserAlias') : null;
      const dedans = corps ? (corps.match(/table:\s*Attente\.ALIAS\b/g) || []).length : 0;
      if (dedans !== poses) fautes.push(f.nom + ' pose une entrée de rattachement hors de poserAlias');
    });
    expect(fautes).toEqual([]);
    expect(corpsDe(nettoyer(parNom['app.js'].src, false), 'poserAlias')).toMatch(/table:\s*Attente\.ALIAS\b/);
  });
});

describe('architecture — la pesée : un seul écrivain (60-2a)', () => {
  const FICHIERS = perimetre();
  const parNom = {};
  FICHIERS.forEach((f) => { parNom[f.nom] = f; });
  const ECRITURE_PESEES = /from\(\s*(['"])body_weight_log\1\s*\)[\s\S]{0,120}?\.\s*(insert|upsert|update|delete)\s*\(/g;
  const compter = (texte, re) => (texte.match(new RegExp(re.source, 'g')) || []).length;

  // 246 — DEUX écrivains de `body_weight_log`, conscients : `enregistrerPesee` (la pesée SAISIE : un upsert qui
  // FUSIONNE, une pesée se corrige) et `ajouterPesees` (l'import des mesures de Hevy : un AJOUT SEUL, `ignoreDuplicates`
  // — l'import ne remplace jamais une pesée). Une troisième fonction qui écrit la table fait échouer la garde.
  const ECRIVAINS = ['enregistrerPesee', 'ajouterPesees'];

  test('⚠️ en base, `body_weight_log` ne s’écrit que dans `enregistrerPesee` et `ajouterPesees` (donnees.js)', () => {
    const fautes = [];
    FICHIERS.forEach((f) => {
      const code = nettoyer(f.src, true);
      const n = compter(code, ECRITURE_PESEES);
      if (f.nom !== 'donnees.js') { if (n) fautes.push(f.nom + ' écrit `body_weight_log` (' + n + ')'); return; }
      let dedans = 0;
      ECRIVAINS.forEach((nom) => {
        const corps = corpsDe(code, nom);
        if (!corps) { fautes.push(nom + ' absente de donnees.js'); return; }
        if (compter(corps, ECRITURE_PESEES) !== 1) fautes.push(nom + ' : ' + compter(corps, ECRITURE_PESEES) + ' écriture(s) au lieu d’une');
        dedans += compter(corps, ECRITURE_PESEES);
      });
      if (n !== dedans) fautes.push('donnees.js : ' + n + ' écriture(s) de `body_weight_log`, dont ' + dedans + ' dans les deux écrivains');
    });
    expect(fautes).toEqual([]);
  });

  test('⚠️ `enregistrerPesee` FUSIONNE sur (user_id, date) ; `ajouterPesees` AJOUTE SEUL (`ignoreDuplicates: true`)', () => {
    const code = nettoyer(parNom['donnees.js'].src, true);
    const corps = corpsDe(code, 'enregistrerPesee');
    expect(corps).toMatch(/onConflict:\s*'user_id,date'/);
    expect(corps).not.toMatch(/ignoreDuplicates/);
    const ajout = corpsDe(code, 'ajouterPesees');
    expect(ajout).toMatch(/onConflict:\s*'user_id,date'/);
    expect(ajout).toMatch(/ignoreDuplicates:\s*true/);
  });

  test('⚠️ `enregistrerPesee` et `ajouterPesees` ne sont appelées que par la vidange (`executer`, app.js)', () => {
    const fautes = [];
    ECRIVAINS.forEach((nom) => {
      FICHIERS.forEach((f) => {
        if (f.nom === 'donnees.js') return;
        const a = appels(f.src, { fn: nom });
        if (!a.length) return;
        if (f.nom !== 'app.js') { fautes.push(f.nom + ' appelle ' + nom); return; }
        const corps = corpsDe(nettoyer(f.src, false), 'executer');
        const dedans = corps ? (corps.match(new RegExp('\\.\\s*' + nom + '\\s*\\(', 'g')) || []).length : 0;
        if (dedans !== a.length) fautes.push('app.js appelle ' + nom + ' hors d’executer');
      });
      expect([nom, appels(parNom['app.js'].src, { fn: nom }).length]).toEqual([nom, 1]);
    });
    expect(fautes).toEqual([]);
  });

  test('⚠️ une entrée de la file pour une pesée ne se pose que par `poserPesee` ou `poserPeseesImportees` (app.js)', () => {
    const fautes = [];
    FICHIERS.forEach((f) => {
      if (f.nom === 'attente.js') return;
      const code = nettoyer(f.src, false);
      // `Attente.PESEES` se lit aussi à l'exécution (`executer`) et à la synchronisation (`protegees`) : ce qui est
      // interdit, c'est de POSER une entrée de cette table ailleurs que dans les deux poseurs.
      const poses = (code.match(/table:\s*Attente\.PESEES\b/g) || []).length;
      if (!poses) return;
      let dedans = 0;
      if (f.nom === 'app.js') {
        ['poserPesee', 'poserPeseesImportees'].forEach((nom) => {
          const corps = corpsDe(code, nom);
          dedans += corps ? (corps.match(/table:\s*Attente\.PESEES\b/g) || []).length : 0;
        });
      }
      if (dedans !== poses) fautes.push(f.nom + ' pose une entrée de pesée hors des deux poseurs');
    });
    expect(fautes).toEqual([]);
    const code = nettoyer(parNom['app.js'].src, false);
    expect(corpsDe(code, 'poserPesee')).toMatch(/table:\s*Attente\.PESEES\b/);
    expect(corpsDe(code, 'poserPeseesImportees')).toMatch(/op:\s*Attente\.AJOUTER\b/);
  });

  test('la garde se lit vraiment : un second écrivain se voit, une lecture non', () => {
    const code = nettoyer("client().from('body_weight_log').upsert(l);\nclient().from('body_weight_log').select('id');", true);
    expect(compter(code, ECRITURE_PESEES)).toBe(1);
    expect(compter(nettoyer("client().from(\"body_weight_log\")\n  .delete().eq('id', x);", true), ECRITURE_PESEES)).toBe(1);
    expect(compter(nettoyer("return client().from('body_weight_log').select('id, date, poids_kg, source');", true), ECRITURE_PESEES)).toBe(0);
  });
});

// ══ 107 — LES GESTES SOCIAUX : UN SEUL CHEMIN, LA FILE (SOCIAL-V1 §8) ═══════════
//
// Un geste fait hors ligne part au retour du réseau, comme une séance. Il n'a donc QU'UN chemin : posé par
// `poserGesteSocial` (une entrée `social` par geste), envoyé par la vidange (`executer` → `executerGesteSocial`),
// écrit par l'écrivain de sa table dans `donnees.js`. Une écriture directe depuis un écran — l'ancien chemin d'avant
// 107, qui perdait le geste hors ligne — se voit ici.
describe('architecture — les gestes sociaux : un seul chemin, la file (107)', () => {
  const FICHIERS = perimetre();
  const parNom = {};
  FICHIERS.forEach((f) => { parNom[f.nom] = f; });
  const TABLES = {
    abonnements: ['sAbonner', 'retirerAbonnement', 'accepterDemande'],
    blocages: ['bloquer', 'debloquer'],
    reactions_seance: ['reagir', 'retirerReaction']
  };
  const ecriture = (table) => new RegExp('from\\(\\s*([\'"])' + table + '\\1\\s*\\)[\\s\\S]{0,120}?\\.\\s*(insert|upsert|update|delete)\\s*\\(', 'g');
  const compter = (texte, re) => (texte.match(new RegExp(re.source, 'g')) || []).length;

  test('⚠️ `abonnements`, `blocages`, `reactions_seance` ne s’écrivent que dans leurs écrivains (donnees.js)', () => {
    const fautes = [];
    Object.keys(TABLES).forEach((table) => {
      FICHIERS.forEach((f) => {
        const code = nettoyer(f.src, true);
        const n = compter(code, ecriture(table));
        if (f.nom !== 'donnees.js') { if (n) fautes.push(f.nom + ' écrit `' + table + '`'); return; }
        const dedans = TABLES[table].reduce((t, fn) => t + compter(corpsDe(code, fn) || '', ecriture(table)), 0);
        if (dedans !== n || n !== TABLES[table].length) fautes.push('donnees.js : ' + n + ' écriture(s) de `' + table + '`, dont ' + dedans + ' dans ses écrivains');
      });
    });
    expect(fautes).toEqual([]);
  });

  test('⚠️ une fonction de guilde qui écrit ne part que par `gesteDeGuilde` — et la liste est la même des deux côtés', () => {
    const Social = require('../../v2/js/social.js');
    const Donnees = require('../../v2/js/donnees.js');
    expect(Donnees.GESTES_GUILDE).toEqual(Social.GESTES_DE_GUILDE);
    const fautes = [];
    const appelDirect = new RegExp('rpc\\(\\s*([\'"])(' + Social.GESTES_DE_GUILDE.join('|') + ')\\1', 'g');
    FICHIERS.forEach((f) => {
      const n = compter(nettoyer(f.src, true), appelDirect);
      if (n) fautes.push(f.nom + ' appelle une fonction de guilde qui écrit sans passer par la file (' + n + ')');
    });
    expect(fautes).toEqual([]);
    expect(corpsDe(nettoyer(parNom['donnees.js'].src, false), 'gesteDeGuilde')).toMatch(/\.\s*rpc\s*\(\s*nom\b/);
  });

  test('⚠️ une entrée sociale de la file ne se pose que par `poserGesteSocial`, et ne part que par `executerGesteSocial`', () => {
    const fautes = [];
    FICHIERS.forEach((f) => {
      if (f.nom === 'attente.js') return;
      const code = nettoyer(f.src, false);
      const poses = (code.match(/table:\s*Attente\.SOCIAL\b/g) || []).length;
      if (!poses) return;
      const corps = f.nom === 'app.js' ? corpsDe(code, 'poserGesteSocial') : null;
      const dedans = corps ? (corps.match(/table:\s*Attente\.SOCIAL\b/g) || []).length : 0;
      if (dedans !== poses) fautes.push(f.nom + ' pose une entrée sociale hors de poserGesteSocial');
    });
    expect(fautes).toEqual([]);
    const app = nettoyer(parNom['app.js'].src, false);
    expect(corpsDe(app, 'executer')).toMatch(/Attente\.SOCIAL\)\s*return\s+executerGesteSocial\(/);
    // Chaque écrivain social a son appel dans `executerGesteSocial`, et nulle part ailleurs dans app.js.
    Object.keys(TABLES).reduce((t, k) => t.concat(TABLES[k]), ['gesteDeGuilde']).forEach((fn) => {
      const tous = (app.match(new RegExp('\\.\\s*' + fn + '\\s*\\(', 'g')) || []).length;
      const dedans = (corpsDe(app, 'executerGesteSocial').match(new RegExp('\\.\\s*' + fn + '\\s*\\(', 'g')) || []).length;
      if (!dedans || tous !== dedans) fautes.push(fn + ' : ' + tous + ' appel(s) dans app.js, ' + dedans + ' dans executerGesteSocial');
    });
    expect(fautes).toEqual([]);
  });

  test('la garde se lit vraiment : une écriture directe se voit, une lecture non', () => {
    expect(compter(nettoyer("client().from('abonnements').insert({ suiveur: a, suivi: b });", true), ecriture('abonnements'))).toBe(1);
    expect(compter(nettoyer("client().from('abonnements').select('suivi');", true), ecriture('abonnements'))).toBe(0);
    expect(compter(nettoyer("return client().rpc('guilde_creer', { p_nom: n });", true),
      new RegExp('rpc\\(\\s*([\'"])(guilde_creer)\\1', 'g'))).toBe(1);
  });
});

// ══ 73 — LA CARTE DES ÉCRITURES (fin de la passe sécurité, audit 72) ═══════════
//
// Toute écriture vers Supabase passe par une fonction de `donnees.js` (ou par `auth.js`, pour l'authentification),
// et chacune est AU REGISTRE : soit par la FILE (appelée seulement depuis `executer` ou ce qu'il appelle), soit en
// LISTE BLANCHE, avec ses appelants exacts et sa raison. Un écrivain hors registre, une entrée dont un appelant a
// disparu, un appel d'un appelant non déclaré, un `.from(variable)` : la garde échoue, avec le nom. Les appels par
// l'écrivain injecté (`ecrivain.x`, `routines.js`) comptent comme des appels de `x`. Les gardes « un seul écrivain »
// (records, pesées, `alias_exercice`) restent ; la carte les complète.
const RAISON_BIBLIOTHEQUE = 'geste de bibliothèque, fait hors de la salle, qui échoue avec un message et garde le brouillon';
// 107 — les GESTES sociaux passent par la file ; restent en liste blanche les PUBLICATIONS (mes scores), recalculées
// sur l'appareil à chaque ouverture et à chaque fin de séance.
const RAISON_PUBLICATION = 'publication recalculée sur l’appareil (seulement ce qui a changé) à chaque ouverture du social et à '
  + 'chaque fin de séance : un envoi raté repart à la suivante, rien n’est perdu';
// 117 (audit du 16/10, 06 #3) — le groupe de séance : en direct, jamais par la file (SOCIAL-V1 §7).
const RAISON_GROUPE = 'le groupe de séance est du temps réel, fait réseau présent (son écran se lit au serveur) ; « le direct '
  + 'est une décoration, jamais une dépendance » (SOCIAL-V1 §7) : hors de la file, un échec se dit et se refait';
const REGISTRE_ECRITURES = [
  // ── Par la file : `executer` (app.js) et ce qu'il appelle.
  { fn: 'enregistrerSeance', chemin: 'file' },
  { fn: 'supprimerSeance', chemin: 'file' },
  { fn: 'remplacerSeries', chemin: 'file' },
  { fn: 'enregistrerZone', chemin: 'file' },
  { fn: 'enregistrerMode', chemin: 'file' },
  { fn: 'enregistrerBloc', chemin: 'file' },
  { fn: 'enregistrerPrediction', chemin: 'file' },
  { fn: 'observerPrediction', chemin: 'file' },
  { fn: 'ajouterRecords', chemin: 'file' },
  { fn: 'enregistrerPesee', chemin: 'file' },
  { fn: 'ajouterPesees', chemin: 'file' },   // 246 — l'import des mesures de Hevy : un ajout seul, par la file (`executer`)
  { fn: 'enregistrerAlias', chemin: 'file' },
  { fn: 'enregistrerChoixDeSemaine', chemin: 'file' },
  { fn: 'enregistrerSalle', chemin: 'file' },   // 24/12/2026 (v2_193) — la salle qu'un texte désigne : un upsert fusionnant, par la file (`executer`)
  { fn: 'enregistrerInsolites', chemin: 'file' },   // 24/12/2026 (v2_194) — les succès insolites : un ajout qui n'écrase rien, puis « lu », par la file (`executer`)
  { fn: 'ajouterSalle', chemin: 'liste-blanche', appelants: ['app.js:ajouterLaSalle'], raison: 'un geste à part, en ligne : la base dit tout de suite un refus (adresse, plafond), la séance n’en dépend pas' },
  { fn: 'retirerSalle', chemin: 'liste-blanche', appelants: ['app.js:retirerMaSalle'], raison: 'en ligne : la base seule sait si quelqu’un d’autre l’utilise' },
  { fn: 'signalerSalle', chemin: 'liste-blanche', appelants: ['app.js:rendreChoixDeSalle'], raison: 'en ligne, comme un signalement de compte' },
  { fn: 'enregistrerMensuration', chemin: 'file' },   // carnet corporel (v2_131) — une mensuration : un upsert fusionnant, par la file (`executer`)
  // 107 (SOCIAL-V1 §8) — les gestes sociaux : `executer` → `executerGesteSocial`, dans l'ordre ; un geste qui annule le précédent le remplace (l'état final seul part).
  { fn: 'sAbonner', chemin: 'file' },
  { fn: 'retirerAbonnement', chemin: 'file' },
  { fn: 'accepterDemande', chemin: 'file' },
  { fn: 'bloquer', chemin: 'file' },
  { fn: 'debloquer', chemin: 'file' },
  { fn: 'reagir', chemin: 'file' },
  { fn: 'retirerReaction', chemin: 'file' },
  { fn: 'gesteDeGuilde', chemin: 'file' },

  { fn: 'enregistrerObjectif', chemin: 'file' },
  { fn: 'retirerObjectif', chemin: 'file' },
  { fn: 'enregistrerExercice', chemin: 'file' },
  { fn: 'supprimerExercice', chemin: 'file' },
  // ── En liste blanche : des appelants exacts, une raison.
  { fn: 'retirerMesures', chemin: 'liste-blanche', appelants: ['app.js:retirerLAccord'],
    raison: '30/12/2026 — le retrait de l’accord efface en base, d’un seul tenant, et l’app attend sa réponse avant de le dire : une file le promettrait sans le tenir' },
  { fn: 'supprimerCompte', chemin: 'liste-blanche', appelants: ['app.js:supprimerCompte'],
    raison: 'la suppression de compte exige le serveur ; rien n’est effacé localement avant sa réponse' },
  { fn: 'socialSignaler', chemin: 'liste-blanche', appelants: ['app.js:ouvrirFeuilleSignalement'],
    raison: 'un signalement exige le serveur et sa réponse (plafond du jour) ; rien n’est gardé localement, le signalé n’est jamais prévenu (v2_160)' },
  { fn: 'socialSignalerCommentaire', chemin: 'liste-blanche', appelants: ['app.js:ouvrirFeuilleSignalement'],
    raison: 'signaler un commentaire exige le serveur : il retrouve l’auteur, copie le texte et borne à 10 par jour avec les signalements de compte ; rien n’est gardé localement (v2_169)' },
  { fn: 'commenter', chemin: 'liste-blanche', appelants: ['app.js:envoyerCommentaire'],
    raison: 'un commentaire exige le serveur et sa réponse (280 caractères, sans lien, plafonds par minute, jour et séance, blocage) ; rien n’est gardé localement (v2_162)' },
  { fn: 'supprimerCommentaire', chemin: 'liste-blanche', appelants: ['app.js:supprimerCommentaire'],
    raison: 'la suppression d’un commentaire (le sien, ou sous sa séance) exige le serveur ; la ligne reste en base, marquée supprimée (v2_162)' },
  { fn: 'publierPoidsFlou', chemin: 'liste-blanche', appelants: ['app.js:publierScoresForce'], raison: RAISON_PUBLICATION + ' (mon poids rond, 10 kg près, jamais le vrai ; v2_165)' },
  { fn: 'socialActiviteVue', chemin: 'liste-blanche', appelants: ['app.js:vueActivite'],
    raison: '« Tout lu » pose la date de lecture de l’Activité côté serveur (le point non lu se lit sur tous mes appareils) ; sans réseau, rien n’est marqué (v2_165)' },
  { fn: 'listeInscrire', chemin: 'liste-blanche', appelants: ['app.js:ouvrirLaListe'],
    raison: 'sans compte : la liste d’attente n’a ni session ni file ; un échec se dit et la saisie reste à l’écran (v2_200) ; le pont vérifie l’anti-robot (v2_206)' },
  { fn: 'listeRetirer', chemin: 'liste-blanche', appelants: ['app.js:ouvrirLaListe'],
    raison: 'sans compte : se retirer exige le serveur, la personne attend la confirmation (v2_200)' },
  { fn: 'invitationCreer', chemin: 'liste-blanche', appelants: ['app.js:inviterUnAmi', 'app.js:liensDuPartage'],
    raison: 'un lien d’invitation exige le serveur (jeton unique, 7 jours, plafonds en attente et par jour) ; rien n’est gardé localement (v2_165)' },
  { fn: 'invitationRevoquer', chemin: 'liste-blanche', appelants: ['app.js:annulerLeDernierLien'],
    raison: 'annuler un lien exige le serveur : il doit cesser de servir tout de suite (v2_165)' },
  { fn: 'invitationUtiliser', chemin: 'liste-blanche', appelants: ['app.js:vueInvitation'],
    raison: 'suivre par un lien brûle le jeton côté serveur, qui décide du statut (accepté ou demande) ; rien n’est gardé localement (v2_165)' },
  { fn: 'envoyerPhotosSeance', chemin: 'liste-blanche', appelants: ['app.js:envoyerLaFileDesMedias'],
    raison: 'les photos et la vidéo de séance sont gardées dans le magasin `medias` puis partent quand la séance existe en base : téléversement privé puis ligne `seance_photos`, rejouables (le nom vient de l’identifiant du média), retirés ensemble si l’un échoue (v2_162, file des médias du 23/12)' },
  { fn: 'socialSignalerMedia', chemin: 'liste-blanche', appelants: ['app.js:ouvrirFeuilleSignalement'],
    raison: 'signaler une photo ou une vidéo exige le serveur, qui retrouve l’auteur et le fichier (10 par jour, v2_177) ; un échec se dit sur la feuille' },
  { fn: 'retirerPhotoSeance', chemin: 'liste-blanche', appelants: ['app.js:ligneDeVideo', 'app.js:ouvrirVideoDuFil', 'app.js:supprimerPhotoDuFil'],
    raison: 'supprimer sa photo ou sa vidéo exige le serveur : le fichier du stockage part d’abord, puis la ligne ; un échec laisse la photo affichée (v2_162)' },
  { fn: 'enregistrerProfil', chemin: 'liste-blanche', appelants: ['app.js:chargerProfil', 'app.js:envoyerProfilMaintenant'],
    raison: 'le profil a son propre canal, local d’abord, avec un drapeau persistant (60-2c)' },
  // Deux appelants, deux raisons : une par appelant (`raisons`), la garde exige qu'elles se correspondent.
  { fn: 'refermerSeance', chemin: 'liste-blanche',
    appelants: ['app.js:resoudreSeanceEnCoursDistante', 'app.js:refermerSeancesSauf', 'app.js:demanderPuisCommencer'],
    raisons: {
      'app.js:demanderPuisCommencer': 'la réponse de l’utilisateur (84) : « La terminer et commencer » referme la séance vivante '
        + 'd’un autre appareil avant d’en créer une ; si elle échoue, l’envoi de la nouvelle la refermera (`refermerSeancesSauf`)',
      'app.js:resoudreSeanceEnCoursDistante': 'ménage recalculé à chaque lancement : rien à perdre s’il échoue',
      'app.js:refermerSeancesSauf': 'réparation d’un conflit pendant l’envoi de la file : referme une séance restée ouverte en base, '
        + 'autre que celle qu’on envoie ; si elle échoue, l’envoi suivant la retente'
    } },
  // Une LECTURE par une fonction du serveur (`.rpc(`), que la règle d'écriture attrape : rien n'est écrit.
  { fn: 'pseudoPris', chemin: 'liste-blanche', appelants: ['app.js:var SAISIES', 'app.js:sonderPseudo'],
    raison: 'une lecture (ce pseudo est-il pris ?) par une fonction du serveur : rien n’est écrit' },
  // La bibliothèque de routines : les écrivains, appelés par `routines.js` (l'écrivain injecté) ou par un geste.
  // 23/12/2026 (v2_182) — une routine s'écrit en une transaction : `Routines.ecrire` lit l'état puis enregistre, et personne d'autre.
  { fn: 'appelerRoutines', chemin: 'liste-blanche', appelants: [], raison: 'l’appel des trois fonctions de `v2_182`, relayé par celles ci-dessous' },
  { fn: 'etatDeRoutine', chemin: 'liste-blanche', appelants: ['routines.js:ecrire'], raison: 'une lecture (la routine et sa version) par une fonction du serveur : rien n’est écrit' },
  { fn: 'enregistrerRoutine', chemin: 'liste-blanche', appelants: ['routines.js:ecrire'], raison: RAISON_BIBLIOTHEQUE },
  { fn: 'rangerRoutines', chemin: 'liste-blanche', appelants: ['app.js:enregistrerOrdreBibliotheque', 'app.js:rangerDansLOrdre'], raison: RAISON_BIBLIOTHEQUE },
  { fn: 'renommerDossier', chemin: 'liste-blanche', appelants: ['app.js:renommerDossier'], raison: RAISON_BIBLIOTHEQUE },
  { fn: 'supprimerRoutine', chemin: 'liste-blanche', appelants: ['app.js:supprimerCourante'], raison: RAISON_BIBLIOTHEQUE },
  // ── 87 (SOCIAL-V1) — les lectures sociales passent par les fonctions de la base (`.rpc(`) : rien n'est écrit. Les
  // GESTES (107) sont plus haut, par la file ; ceux de la guilde par `gesteDeGuilde`, seul à appeler une fonction qui écrit.
  { fn: 'rpc', chemin: 'liste-blanche', appelants: [],
    raison: 'les lectures sociales par les fonctions de la base (`social_*`, v2_078) : rien n’est écrit — `rpc` refuse '
      + 'les fonctions qui écrivent (`GESTES_GUILDE`, `GESTES_GROUPE`), garde « rpc ne fait que lire » (117)' },
  // ── 117 (audit du 16/10, 06 #3) — LE GROUPE DE SÉANCE (v2_082) : ses huit fonctions qui écrivent passaient par `rpc`,
  // inscrite comme une lecture. Elles ont leur écrivain (`groupeEcrire`) et sont au registre, EN DIRECT, hors file.
  { fn: 'groupeEcrire', chemin: 'liste-blanche', appelants: [],
    raison: 'l’écrivain unique des gestes du groupe (`GESTES_GROUPE`) ; relayé par les écrivains ci-dessous, jamais appelé d’ailleurs' },
  { fn: 'groupeGeste', chemin: 'liste-blanche', appelants: [], raison: 'relais de `groupeEcrire` pour les gestes sans réponse' },
  { fn: 'groupeCreer', chemin: 'liste-blanche', appelants: ['app.js:inviterAuGroupe'], raison: RAISON_GROUPE },
  { fn: 'groupeInviter', chemin: 'liste-blanche', appelants: ['app.js:inviterAuGroupe'], raison: RAISON_GROUPE },
  { fn: 'groupeAnnulerInvitation', chemin: 'liste-blanche', appelants: ['app.js:annulerInvitation'], raison: RAISON_GROUPE },
  { fn: 'groupeRejoindre', chemin: 'liste-blanche', appelants: ['app.js:rejoindre'], raison: RAISON_GROUPE },
  { fn: 'groupeRefuser', chemin: 'liste-blanche', appelants: ['app.js:refuserInvitation'], raison: RAISON_GROUPE },
  // 136 (audit du 16/10, 06 #14) — l'XP de fin et le départ à l'abandon passent par la file du groupe (`grp.file`,
  // `envoyerFileGroupe` → `envoyerGesteDuGroupe`), gardée sur l'appareil et renvoyée : plus d'envoi unique sans retour.
  { fn: 'groupePublier', chemin: 'liste-blanche', appelants: ['app.js:publierMesExercices', 'app.js:envoyerGesteDuGroupe'],
    raisons: {
      'app.js:publierMesExercices': RAISON_GROUPE + ' ; ma liste d’exercices se republie à chaque lecture du groupe si elle a changé',
      'app.js:envoyerGesteDuGroupe': RAISON_GROUPE + ' ; mon XP de fin de séance attend dans la file du groupe (`grp.file`), '
        + 'sur l’appareil, et repart au retour du réseau'
    } },
  { fn: 'groupeEnvoyer', chemin: 'liste-blanche', appelants: ['app.js:envoyerFileGroupe'],
    raison: RAISON_GROUPE + ' ; un message écrit hors ligne attend dans la file du groupe (`grp.file`), sur l’appareil' },
  { fn: 'groupeSupprimerMessage', chemin: 'liste-blanche', appelants: ['app.js:envoyerGesteDuGroupe', 'app.js:supprimerMonMessage'],
    raison: RAISON_GROUPE + ' ; supprimer son message attend dans la file du groupe (`grp.file`), comme l’écrire (v2_187)' },
  { fn: 'socialSignalerMessage', chemin: 'liste-blanche', appelants: ['app.js:ouvrirFeuilleSignalement'],
    raison: 'signaler un message du groupe exige le serveur, qui en copie le texte (10 par jour, v2_187) ; un échec se dit sur la feuille' },
  { fn: 'groupeFermer', chemin: 'liste-blanche', appelants: ['app.js:fermerRecapGroupe'], raison: RAISON_GROUPE },
  { fn: 'groupeQuitter', chemin: 'liste-blanche', appelants: ['app.js:envoyerGesteDuGroupe', 'app.js:quitterLeGroupe'],
    raison: RAISON_GROUPE + ' ; le départ à l’abandon attend dans la file du groupe (`grp.file`), sur l’appareil' },
  // ── 89 (SOCIAL-V1 « Étage 2 ») — mes scores de force (`scores_force`, v2_079) : le score et la charge, jamais le poids.
  { fn: 'publierScores', chemin: 'liste-blanche', appelants: ['app.js:publierScoresForce'], raison: RAISON_PUBLICATION },
  { fn: 'retirerScores', chemin: 'liste-blanche', appelants: ['app.js:publierScoresForce'], raison: RAISON_PUBLICATION },
  // ── 90 (SOCIAL-V1 « Guilde ») — mes nombres de guilde (`guilde_scores`, v2_080), déjà calculés sur l'appareil.
  { fn: 'publierScoresGuilde', chemin: 'liste-blanche', appelants: ['app.js:publierScoresGuilde', 'app.js:publierScoresGuildeDeLaFile'],
    raisons: {
      'app.js:publierScoresGuilde': RAISON_PUBLICATION + ' — à l’ouverture de la guilde, en direct (la jauge lue juste après les contient)',
      // 121 (audit du 16/10, 05 #5) — à la fin d'une séance et au démarrage : par la file (`poserScoresGuilde` →
      // `executerGesteSocial`), seulement membre (`guilde_moi`).
      'app.js:publierScoresGuildeDeLaFile': RAISON_PUBLICATION + ' — à la fin d’une séance et au démarrage, PAR LA FILE ' +
        '(`executerGesteSocial`), seulement si je suis membre'
    } },
  // ── 17/12/2026 — LE WIDGET D'ÉCRAN D'ACCUEIL (`widget_apercu`) : l'aperçu de la prochaine séance, recalculé sur l'appareil ; le lien est un geste de la personne.
  { fn: 'ecrireApercuDuWidget', chemin: 'liste-blanche', appelants: ['app.js:publierLApercuDuWidget'],
    raison: RAISON_PUBLICATION + ' — l’aperçu du widget d’accueil, réécrit à la fin d’une séance et à l’ouverture au-delà de 6 h, seulement si un lien existe' },
  // ── 18/12/2026 — LE JOURNAL D'ERREURS DE LA BÊTA (`erreurs_client`) : insertion seule, lignes nettoyées sur l'appareil, plafond serveur.
  { fn: 'ajouterErreursClient', chemin: 'liste-blanche', appelants: ['app.js:envoyerLesErreurs'],
    raison: 'journal d’erreurs de la bêta : notées sur l’appareil (`THErreurs`), envoyées après la connexion hors de la file — une erreur de la file ne doit pas dépendre de la file ; un échec garde tout sur l’appareil' },
  // ── 18/12/2026 — « ÉCRIRE À L'ÉQUIPE » (`retours_testeurs`) : insertion seule, le texte vient de la personne, plafond serveur.
  { fn: 'ajouterRetourTesteur', chemin: 'liste-blanche', appelants: ['app.js:ouvrirEcrireALEquipe'],
    raison: 'retours des testeurs de la bêta : un geste de la personne qui exige le réseau et le dit (« Pas parti : ton texte est gardé »), comme « Signaler » ; le brouillon reste sur l’appareil (`THRetours`) jusqu’à l’envoi réussi' },
  { fn: 'poserLienDuWidget', chemin: 'liste-blanche', appelants: ['app.js:creerLeLienDuWidget'],
    raison: 'créer ou remplacer le lien secret exige le serveur et sa réponse : le lien ne s’affiche qu’une fois posé ; seule l’empreinte part en base' },
  { fn: 'retirerLeWidget', chemin: 'liste-blanche', appelants: ['app.js:retirerLeLienDuWidget'],
    raison: 'retirer le lien est le geste de la personne et exige le serveur : un lien qu’on croit coupé doit l’être' },
  // ── 23/12/2026 — LES NOTIFICATIONS WEB DU SOCIAL (v2_174) : des gestes de la personne (interrupteur, heures calmes, déconnexion) qui exigent le serveur.
  { fn: 'poserReglagesNotifs', chemin: 'liste-blanche', appelants: ['app.js:poserUnReglageDeNotifs', 'app.js:mePrevenirDuFilm', 'app.js:nePlusPrevenirDuFilm'],
    raison: 'un réglage de notifications est le geste de la personne et exige le serveur : un échec se dit à l’écran et l’interrupteur garde l’état enregistré' },
  { fn: 'poserAppareilPush', chemin: 'liste-blanche', appelants: ['app.js:rangerCetAppareil', 'app.js:chargerLesNotifications'],
    raison: 'l’adresse d’envoi de CET appareil se pose sur le toucher de l’interrupteur ou de la carte du film (et rafraîchit le fuseau) ; sans réseau, rien n’est dit allumé' },
  { fn: 'quitterAppareilPush', chemin: 'liste-blanche', appelants: ['app.js:basculerLesNotifications', 'app.js:quitterLesNotifications', 'app.js:nePlusPrevenirDuFilm'],
    raison: 'éteindre ou se déconnecter efface l’adresse d’envoi de l’appareil : un envoi qu’on croit coupé doit l’être' },
  { fn: 'quitterMesAutresAppareilsPush', chemin: 'liste-blanche', appelants: ['app.js:retirerMesAutresAppareils'],
    raison: 'changer son mot de passe exige le serveur et coupe les envois vers les autres appareils (un téléphone perdu) ; celui-ci garde les siens' },
  // `executer` : une réponse du chantier 26 encore en file (une ligne, des champs) — par la file, elle aussi.
  { fn: 'majExercice', chemin: 'liste-blanche', appelants: ['app.js:executer'], raison: RAISON_BIBLIOTHEQUE }
];
// L'authentification : `auth.js`, qui ne touche que `.auth.*`.
const AUTHENTIFICATION = { fichier: 'auth.js', raison: 'l’authentification exige le serveur' };
// LES GESTES DE LA BIBLIOTHÈQUE (app.js) qui atteignent un écrivain de routine — directement, par l'écrivain injecté
// (`Routines.enregistrer`, `Routines.ecrire`), ou par un autre geste. `relais` : un geste qui n'est qu'un
// passage (tous ses appelants doivent être au registre).
const GESTES_BIBLIOTHEQUE = [
  { geste: 'enregistrerBrouillon', quoi: 'l’éditeur : « Enregistrer »', raison: RAISON_BIBLIOTHEQUE },
  { geste: 'dupliquerRoutine', quoi: '« Dupliquer »', raison: RAISON_BIBLIOTHEQUE },
  { geste: 'supprimerCourante', quoi: '« Supprimer »', raison: RAISON_BIBLIOTHEQUE },
  { geste: 'enregistrerOrdreBibliotheque', quoi: '« Réorganiser »', raison: RAISON_BIBLIOTHEQUE },
  { geste: 'remplacerMesSeances', quoi: '« Format de la semaine » (Profil) : les séances du programme remplacées', raison: RAISON_BIBLIOTHEQUE },
  { geste: 'rangerDansLOrdre', quoi: 'l’ordre de la semaine après un changement de format', raison: RAISON_BIBLIOTHEQUE },
  { geste: 'garderLesAnciennes', quoi: 'les séances d’avant un changement de format, copiées dans les anciennes séances', raison: RAISON_BIBLIOTHEQUE },
  { geste: 'renommerDossier', quoi: '« Renommer le dossier » (155)', raison: RAISON_BIBLIOTHEQUE },
  { geste: 'creerDansUnDossier', quoi: '« Retrouver mes routines », le programme du questionnaire', raison: RAISON_BIBLIOTHEQUE },
  { geste: 'creerRoutineDepuisSeance', quoi: '« En faire une routine »', raison: 'à passer par la file (noté le 11/10)' },
  // Par la file : le report de fin de séance (`executer` → `appliquerReportRoutine` → `Routines.ecrire`).
  { geste: 'appliquerReportRoutine', quoi: 'le report sur la routine, par la file', file: true }
];

describe('architecture — la carte des écritures (73, audit 72)', () => {
  const FICHIERS = perimetre().filter((f) => f.nom.endsWith('.js'));
  const parNom = {};
  FICHIERS.forEach((f) => { parNom[f.nom] = f; });
  const ECRITURE = /\.\s*(insert|upsert|update|delete|rpc)\s*\(/;

  // Les fonctions de premier niveau d'un source nettoyé : `{ nom, debut, fin }` (accolades appariées).
  function fonctionsDe(code) {
    const out = [];
    // Une fonction de premier niveau, ou une variable de premier niveau qui en contient (`var X = { f: function … }`).
    const re = /^ {2}(?:(?:async\s+)?function\s+(\w+)\s*\(|var\s+(\w+)\s*=\s*[{[])/mg;
    let m;
    while ((m = re.exec(code)) !== null) {
      const nom = m[1] || m[2];
      let i = m[1] ? code.indexOf('{', m.index) : m.index + m[0].length - 1, prof = 0, fin = code.length;
      const ouvre = code[i], ferme = ouvre === '[' ? ']' : '}';
      for (let j = i; j < code.length; j++) {
        if (code[j] === ouvre) prof++;
        else if (code[j] === ferme && --prof === 0) { fin = j; break; }
      }
      out.push({ nom: m[1] ? nom : 'var ' + nom, debut: m.index, fin });
    }
    return out;
  }
  const FONCTIONS = {};
  FICHIERS.forEach((f) => { f.code = nettoyer(f.src, false); f.codeChaines = nettoyer(f.src, true); FONCTIONS[f.nom] = fonctionsDe(f.code); });
  const englobante = (fichier, index) => {
    const g = FONCTIONS[fichier].filter((x) => x.debut <= index && index <= x.fin)[0];
    return fichier + ':' + (g ? g.nom : '(hors fonction)');
  };

  // Les appelants directs d'un écrivain `x` : `Donnees.x(`, `THDonnees.x(`, `ecrivain.x(`, hors de `donnees.js`.
  function appelantsDe(x) {
    const out = new Set();
    const re = new RegExp('\\b(?:Donnees|THDonnees|ecrivain)\\s*\\.\\s*' + x + '\\s*\\(', 'g');
    FICHIERS.forEach((f) => {
      if (f.nom === 'donnees.js') return;
      let m;
      while ((m = re.exec(f.code)) !== null) out.add(englobante(f.nom, m.index));
    });
    return Array.from(out).sort();
  }
  // Les appelants directs d'une fonction de app.js (`nom(`, sans point devant), dans app.js.
  function appelantsDansApp(nom) {
    const out = new Set();
    const re = new RegExp('(^|[^.\\w])' + nom + '\\s*\\(', 'g');
    let m;
    const app = parNom['app.js'];
    while ((m = re.exec(app.code)) !== null) {
      const i = m.index + m[1].length;
      const g = FONCTIONS['app.js'].filter((x) => x.debut <= i && i <= x.fin)[0];
      if (g && g.nom !== nom) out.add(g.nom);
    }
    return Array.from(out).sort();
  }

  // Ce qu'`executer` atteint : les fonctions de app.js qu'il appelle, et celles de routines.js (`Routines.x(`),
  // de proche en proche.
  function fermetureDeExecuter() {
    const vues = new Set(['app.js:executer']);
    const pile = ['app.js:executer'];
    while (pile.length) {
      const [fichier, nom] = pile.pop().split(':');
      const g = FONCTIONS[fichier].filter((x) => x.nom === nom)[0];
      if (!g) continue;
      const corps = parNom[fichier].code.slice(g.debut, g.fin);
      const re = /(Routines\s*\.\s*)?\b(\w+)\s*\(/g;
      let m;
      while ((m = re.exec(corps)) !== null) {
        const cible = m[1] ? 'routines.js' : fichier;
        if (!m[1] && /\.\s*$/.test(corps.slice(0, m.index))) continue;
        const cle = cible + ':' + m[2];
        if (!vues.has(cle) && FONCTIONS[cible].some((x) => x.nom === m[2])) { vues.add(cle); pile.push(cle); }
      }
    }
    return vues;
  }
  const FILE = fermetureDeExecuter();

  test('`client()` n’apparaît que dans `donnees.js` et `auth.js` ; `auth.js` ne touche que `.auth.*`', () => {
    const fautes = [];
    FICHIERS.forEach((f) => {
      const n = (f.code.match(/\bclient\s*\(\s*\)/g) || []).length;
      if (n && f.nom !== 'donnees.js' && f.nom !== 'auth.js') fautes.push(f.nom + ' appelle client() (' + n + ')');
    });
    const auth = parNom['auth.js'].code;
    (auth.match(/\bclient\s*\(\s*\)\s*\.\s*(\w+)/g) || []).forEach((x) => {
      if (!/\.\s*auth$/.test(x)) fautes.push('auth.js : ' + x.replace(/\s+/g, ''));
    });
    if (ECRITURE.test(auth.replace(/\.auth\.\w+\(/g, ''))) fautes.push('auth.js écrit hors de `.auth.*`');
    expect(fautes).toEqual([]);
    expect(AUTHENTIFICATION.raison).toBe('l’authentification exige le serveur');
  });

  // 271 — une seule exception, nommée : l'animation du mouvement lit SES fichiers statiques (le corps 3D et un JSON par
  // exercice, sous /mouvements/), jamais le serveur de données. Une lecture du site lui-même, aucune écriture.
  const FETCH_LOCAL = { 'mouvement.js': 'lit /mouvements/*.json, fichiers statiques du site (271)',
    'bilan-tonnes.js': 'lit /bilan/<objet>.glb, un fichier statique du site, en GET (bilan de l’année en 3D)',
    'bilan-socle.js': 'lit /fonts/archivo-variable.woff2, un fichier statique du site, en GET : la police embarquée dans le texte de la photo et de la vidéo (17/12/2026)',
    'secours.js': 'demande /service-worker.js?reparer=…, un fichier statique du site, en GET : le réseau répond-il avant de vider le cache des fichiers (23/12/2026)',
    'salles.js': 'lit /salles/france.json, un fichier statique du site, en GET : la liste officielle des salles (24/12/2026)',
    'client.js': 'n’écrit AUCUNE adresse : `fetchBorne` enveloppe le fetch du SDK Supabase (global.fetch) pour couper une LECTURE qui pend au bout de 20 s ; elle rend la requête du SDK telle quelle (17/12/2026)',
    'donnees.js': 'UN envoi, POST /api/liste : la liste d’attente passe par le pont qui vérifie l’anti-robot (30/12/2026) ; un `fetch` de donnees.js compte comme une écriture' };
  test('30/12 — le seul `fetch` de donnees.js est celui de la liste d’attente', () => {
    expect(parNom['donnees.js'].codeChaines.match(/\bfetch\s*\([^,]*/g)).toEqual(["fetch('/api/liste'"]);
  });
  test('17/12 — l’exception `fetch` de client.js ne fait que transmettre la requête du SDK, sans adresse écrite', () => {
    const src = parNom['client.js'].code;
    expect((src.match(/\bfetch\s*\(/g) || []).length).toBe(2);
    expect(src).toMatch(/racine\.fetch\(entree, init\)/);
    expect(src).toMatch(/racine\.fetch\(entree, suite\)/);
    expect(parNom['client.js'].codeChaines).not.toMatch(/https?:\/\//);
  });
  test('23/12 — l’exception `fetch` de secours.js ne demande que le service worker du site', () => {
    const src = parNom['secours.js'].code;
    expect((src.match(/\bfetch\s*\(/g) || []).length).toBe(1);
    expect(parNom['secours.js'].codeChaines).toMatch(/fetch\('\/service-worker\.js\?reparer=' \+ Date\.now\(\), \{ cache: 'no-store' \}\)/);
    expect(parNom['secours.js'].codeChaines).not.toMatch(/https?:\/\//);
  });
  test('271 — l’exception `fetch` de mouvement.js ne lit que des chemins du site, en GET', () => {
    const src = parNom['mouvement.js'].code;
    expect((src.match(/\bfetch\s*\(/g) || []).length).toBe(1);
    expect(src).toMatch(/\bfetch\s*\(\s*u\s*\)/);                 // un seul appel, sans options : un GET
    expect(parNom['mouvement.js'].codeChaines).toMatch(/var DOSSIER = '\/mouvements\/', CORPS = '\/mouvements\/corps-glb\.json'/);
    expect(parNom['mouvement.js'].codeChaines).not.toMatch(/https?:\/\//);
  });
  test('aucun `fetch` dans le code de l’app ; l’adresse du serveur n’est écrite que dans `config.js`', () => {
    const fautes = [];
    FICHIERS.forEach((f) => {
      if (/\bfetch\s*\(/.test(f.code) && !FETCH_LOCAL[f.nom]) fautes.push(f.nom + ' appelle fetch');
      if (f.nom !== 'config.js' && /supabase\.co/.test(f.codeChaines)) fautes.push(f.nom + ' écrit l’adresse de supabase.co');
    });
    expect(fautes).toEqual([]);
  });

  test('chaque `.from(` porte un nom de table littéral', () => {
    const fautes = [];
    FICHIERS.forEach((f) => {
      const re = /(\w*)\s*\.\s*from\s*\(\s*([^)]*)\)/g;
      let m;
      while ((m = re.exec(f.codeChaines)) !== null) {
        if (m[1] === 'Array') continue;
        if (!/^(['"])[a-z_]+\1$/.test(m[2].trim())) fautes.push(f.nom + ', ligne ' + ligneDe(f.codeChaines, m.index) + ' : from(' + m[2].trim() + ')');
      }
    });
    expect(fautes).toEqual([]);
  });

  // 117 (audit du 16/10, 06 #3) — UN ÉCRIVAIN SE VOIT AUSSI PAR CE QU'IL APPELLE. Les gestes du groupe appelaient
  // `rpc(` sans point devant : la règle `.rpc(` ne les voyait pas. Désormais, dans `donnees.js`, une fonction qui
  // appelle (sans point) un écrivain est un écrivain, de proche en proche — sauf `rpc`, dont la garde ci-dessous
  // prouve qu'elle ne fait que lire.
  function ecrivainsDeDonnees() {
    const d = parNom['donnees.js'];
    const corps = {};
    FONCTIONS['donnees.js'].forEach((g) => { corps[g.nom] = d.code.slice(g.debut, g.fin); });
    const ecrivains = new Set(Object.keys(corps).filter((n) => ECRITURE.test(corps[n]) || /\bfetch\s*\(/.test(corps[n])));
    let change = true;
    while (change) {
      change = false;
      Object.keys(corps).forEach((n) => {
        if (ecrivains.has(n)) return;
        const appelle = Array.from(ecrivains).some((w) => w !== 'rpc' &&
          new RegExp('(^|[^.\\w])' + w + '\\s*\\(').test(corps[n].slice(corps[n].indexOf('{') + 1)));
        if (appelle) { ecrivains.add(n); change = true; }
      });
    }
    return Array.from(ecrivains);
  }

  test('⚠️ 117 — `rpc` ne fait que lire : elle refuse les fonctions qui écrivent, et aucun appel ne lui en passe une', () => {
    const d = parNom['donnees.js'];
    const liste = (nom) => {
      const m = new RegExp('var ' + nom + ' = \\[([^\\]]*)\\]').exec(d.codeChaines);
      return m ? m[1].split(',').map((x) => x.trim().replace(/^['"]|['"]$/g, '')) : null;
    };
    const guilde = liste('GESTES_GUILDE'), groupe = liste('GESTES_GROUPE');
    expect(groupe).toEqual(['groupe_creer', 'groupe_inviter', 'groupe_annuler_invitation', 'groupe_repondre', 'groupe_publier',
      'groupe_envoyer', 'groupe_message_supprimer', 'groupe_fermer', 'groupe_quitter']);
    expect(guilde && guilde.length).toBeGreaterThan(0);
    const g = FONCTIONS['donnees.js'].filter((x) => x.nom === 'rpc')[0];
    expect(d.code.slice(g.debut, g.fin)).toMatch(/GESTES_GUILDE\.indexOf\(nom\) >= 0 \|\| GESTES_GROUPE\.indexOf\(nom\) >= 0/);
    const fautes = [];
    const re = /(^|[^.\w])rpc\s*\(\s*(['"])(\w+)\2/g;
    let m;
    while ((m = re.exec(d.codeChaines)) !== null) {
      if (guilde.indexOf(m[3]) >= 0 || groupe.indexOf(m[3]) >= 0) fautes.push(m[3] + ' passe par `rpc`');
    }
    // Toute fonction `groupe_*` qui écrit passe par `groupeEcrire` (ou son relais `groupeGeste`).
    const re2 = /(\w+)\s*\(\s*(['"])(groupe_\w+)\2/g;
    while ((m = re2.exec(d.codeChaines)) !== null) {
      if (groupe.indexOf(m[3]) >= 0 && ['groupeEcrire', 'groupeGeste'].indexOf(m[1]) < 0) fautes.push(m[3] + ' écrit par ' + m[1]);
    }
    expect(fautes).toEqual([]);
  });

  test('⚠️ toute fonction de `donnees.js` qui écrit est au registre, et le registre ne nomme que des écrivains', () => {
    const ecrivains = ecrivainsDeDonnees();
    const inscrits = REGISTRE_ECRITURES.map((e) => e.fn);
    expect(ecrivains.filter((x) => inscrits.indexOf(x) < 0).map((x) => x + ' écrit et n’est pas au registre')).toEqual([]);
    expect(inscrits.filter((x) => ecrivains.indexOf(x) < 0).map((x) => x + ' est au registre et n’écrit pas')).toEqual([]);
    expect(new Set(inscrits).size).toBe(inscrits.length);
  });

  test('⚠️ par la file : chaque appel vient d’`executer` ou de ce qu’il appelle', () => {
    const fautes = [];
    REGISTRE_ECRITURES.filter((e) => e.chemin === 'file').forEach((e) => {
      const a = appelantsDe(e.fn);
      if (!a.length) fautes.push(e.fn + ' : aucun appel');
      a.filter((x) => !FILE.has(x)).forEach((x) => fautes.push(e.fn + ' appelée hors de la file, par ' + x));
    });
    expect(fautes).toEqual([]);
  });

  test('⚠️ en liste blanche : exactement les appelants déclarés, chacun avec un appel réel, et une raison (une par appelant si `raisons`)', () => {
    const fautes = [];
    REGISTRE_ECRITURES.filter((e) => e.chemin === 'liste-blanche').forEach((e) => {
      if (e.raisons) {
        // Une raison par appelant : chaque appelant a la sienne, et aucune raison ne vise un appelant non déclaré.
        if (e.raison) fautes.push(e.fn + ' : `raison` et `raisons` à la fois');
        e.appelants.filter((x) => !(e.raisons[x] && e.raisons[x].trim())).forEach((x) => fautes.push(e.fn + ' : l’appelant ' + x + ' n’a pas de raison'));
        Object.keys(e.raisons).filter((x) => e.appelants.indexOf(x) < 0).forEach((x) => fautes.push(e.fn + ' : une raison pour ' + x + ', qui n’est pas un appelant déclaré'));
      } else if (!e.raison || !e.raison.trim()) fautes.push(e.fn + ' : pas de raison');
      const a = appelantsDe(e.fn);
      e.appelants.filter((x) => a.indexOf(x) < 0).forEach((x) => fautes.push(e.fn + ' : l’appelant ' + x + ' n’appelle plus'));
      a.filter((x) => e.appelants.indexOf(x) < 0).forEach((x) => fautes.push(e.fn + ' : appelée par ' + x + ', non déclaré'));
    });
    REGISTRE_ECRITURES.forEach((e) => {
      if (e.chemin !== 'file' && e.chemin !== 'liste-blanche') fautes.push(e.fn + ' : chemin inconnu « ' + e.chemin + ' »');
    });
    expect(fautes).toEqual([]);
  });

  test('⚠️ les gestes de la bibliothèque : chacun atteint un écrivain de routine, et tout ce qui en atteint un est déclaré', () => {
    const fautes = [];
    const ROUTINE = ['enregistrerRoutine', 'rangerRoutines', 'renommerDossier', 'supprimerRoutine', 'majExercice'];
    const declares = GESTES_BIBLIOTHEQUE.map((g) => g.geste);
    const app = parNom['app.js'];
    const corps = (nom) => { const g = FONCTIONS['app.js'].filter((x) => x.nom === nom)[0]; return g ? app.code.slice(g.debut, g.fin) : null; };
    const atteint = (c) => new RegExp('\\b(?:Donnees\\s*\\.\\s*(?:' + ROUTINE.join('|') + ')|Routines\\s*\\.\\s*(?:enregistrer|ecrire))\\s*\\(').test(c);
    // 1. Ce qui, dans app.js, atteint directement un écrivain de routine est un geste déclaré (ou `executer`).
    FONCTIONS['app.js'].forEach((g) => {
      if (g.nom === 'executer') return;
      if (atteint(app.code.slice(g.debut, g.fin)) && declares.indexOf(g.nom) < 0) fautes.push(g.nom + ' écrit une routine et n’est pas déclaré');
    });
    // 2. Chaque geste déclaré existe et atteint un écrivain (directement, ou par un relais déclaré) ; un relais n'a
    //    pour appelants que des gestes déclarés.
    GESTES_BIBLIOTHEQUE.forEach((g) => {
      const c = corps(g.geste);
      if (!c) { fautes.push(g.geste + ' : n’existe plus'); return; }
      const parRelais = GESTES_BIBLIOTHEQUE.filter((r) => r.relais && new RegExp('(^|[^.\\w])' + r.geste + '\\s*\\(').test(c)).length > 0;
      if (!atteint(c) && !parRelais) fautes.push(g.geste + ' : n’atteint plus aucun écrivain de routine');
      if (g.relais) appelantsDansApp(g.geste).filter((x) => declares.indexOf(x) < 0).forEach((x) => fautes.push(g.geste + ' : relayé par ' + x + ', non déclaré'));
      if (g.file && !FILE.has('app.js:' + g.geste)) fautes.push(g.geste + ' : déclaré par la file, hors d’`executer`');
      if (!g.relais && !g.file && !(g.raison && g.raison.trim())) fautes.push(g.geste + ' : pas de raison');
    });
    expect(fautes).toEqual([]);
  });

  test('les raisons de la liste blanche, au mot près (décidé le 11/10/2026)', () => {
    const raison = (fn) => REGISTRE_ECRITURES.filter((e) => e.fn === fn)[0].raison;
    expect(raison('supprimerCompte')).toBe('la suppression de compte exige le serveur ; rien n’est effacé localement avant sa réponse');
    expect(raison('enregistrerProfil')).toBe('le profil a son propre canal, local d’abord, avec un drapeau persistant (60-2c)');
    const refermer = REGISTRE_ECRITURES.filter((e) => e.fn === 'refermerSeance')[0].raisons;
    expect(refermer['app.js:resoudreSeanceEnCoursDistante']).toBe('ménage recalculé à chaque lancement : rien à perdre s’il échoue');
    expect(refermer['app.js:refermerSeancesSauf']).toBe('réparation d’un conflit pendant l’envoi de la file : referme une séance restée '
      + 'ouverte en base, autre que celle qu’on envoie ; si elle échoue, l’envoi suivant la retente');
    expect(RAISON_BIBLIOTHEQUE).toBe('geste de bibliothèque, fait hors de la salle, qui échoue avec un message et garde le brouillon');
    expect(GESTES_BIBLIOTHEQUE.filter((g) => g.geste === 'creerRoutineDepuisSeance')[0].raison).toBe('à passer par la file (noté le 11/10)');
  });
});

// ── 124 (audit du 16/10/2026, 06 #15-16, 01 #14) — LES CONSTANTES RECOPIÉES ─────────────────────────────────────
// Une valeur partagée s'écrit une fois, dans son module (`ou`), et se lit partout ailleurs. `motif` : la trace d'une
// recopie (une liste écrite en dur), cherchée dans le source sans les commentaires (chaînes gardées) de tous les
// fichiers servis sauf `ou`.
const CONSTANTES = [
  { quoi: 'les quatre barres (squat, couché, soulevé, militaire)', ou: 'modele.js',
    motif: /(['"])(?:squat_barre|developpe_couche_barre)\1\s*,\s*(['"])(?:developpe_couche_barre|squat_barre)\2/ },
  { quoi: 'les colonnes de `guilde_scores`', ou: 'social.js',
    motif: /(['"])prevues\1\s*,\s*(['"])records_semaine\2/ }
];

describe('architecture — une constante partagée ne s’écrit qu’une fois (124)', () => {
  const FICHIERS = perimetre();

  test('⚠️ aucune recopie hors de son module', () => {
    const fautes = [];
    CONSTANTES.forEach((c) => {
      FICHIERS.forEach((f) => {
        if (f.nom === c.ou) return;
        const code = nettoyer(f.src, true);
        const m = new RegExp(c.motif.source, 'g');
        let x;
        while ((x = m.exec(code)) !== null) fautes.push(c.quoi + ' : recopiées dans ' + f.nom + ', ligne ' + ligneDe(code, x.index) + ' — lis `' + c.ou + '`');
      });
    });
    expect(fautes).toEqual([]);
  });

  test('chaque constante existe bien dans son module (la garde lit le vrai source)', () => {
    const parNom = {};
    FICHIERS.forEach((f) => { parNom[f.nom] = f; });
    CONSTANTES.forEach((c) => expect([c.quoi, new RegExp(c.motif.source).test(nettoyer(parNom[c.ou].src, true))]).toEqual([c.quoi, true]));
  });

  test('01 #14 — un seuil, une valeur : le pas de l’escalier EST le seuil du compteur ; les jours civils, au moteur', () => {
    const moteur = FICHIERS.filter((f) => f.nom === 'moteur.js')[0].src;
    expect(/var PAS_ESCALIER = SEUIL_COMPTEUR;/.test(nettoyer(moteur, true))).toBe(true);
    global.self = global;
    require('../../v2/js/modele.js');
    require('../../v2/js/palier.js');
    const M = require('../../v2/js/moteur.js');
    expect(M.PAS_ESCALIER).toBe(M.SEUIL_COMPTEUR);
    const midi = new Date(2026, 9, 17, 12, 0, 0);
    expect(M.jourCivil(midi.getTime())).toBe('2026-10-17');            // un nombre de millisecondes (l'objectif en passe)
    expect(M.jourDuNumero(M.numeroDuJour('2026-10-17') + 15)).toBe('2026-11-01');
    expect(M.memeCharge(null, null)).toBe(false);                     // le moteur : une charge qui manque n'égale rien
    expect(M.memeCharge(12.2 - 10, 16.6 - 14.4)).toBe(true);
    // Les trois copies sont parties : ni `objectif.js` ni `deraille.js` ne refont `Date.UTC(+m[1]…`.
    ['objectif.js', 'deraille.js'].forEach((nom) => {
      const src = nettoyer(FICHIERS.filter((f) => f.nom === nom)[0].src, false);
      expect([nom, /Date\.UTC\(\s*\+m\[1\]/.test(src)]).toEqual([nom, false]);
    });
  });

  test('la garde se lit vraiment : une liste recopiée se voit, la lecture non', () => {
    const voit = (i, t) => new RegExp(CONSTANTES[i].motif.source).test(t);
    expect(voit(0, "var BARRES = ['developpe_couche_barre', 'squat_barre', 'souleve_de_terre_barre'];")).toBe(true);
    expect(voit(0, "var BARRES = racine.THModele.BARRES;")).toBe(false);
    expect(voit(1, "var C = ['semaine', 'seances', 'prevues', 'records_semaine'];")).toBe(true);
    expect(voit(1, "racine.THSocial.COLONNES_GUILDE.filter(f)")).toBe(false);
    const zf = NOTIONS.filter((n) => n.fonction === 'estZoneForce')[0].interditAilleurs.motif;
    expect(zf.test("if (c.zone === 'lourd' || c.zone === 'mix') return;")).toBe(true);
    expect(zf.test("var Z = ['lourd', 'mix'];")).toBe(true);
    expect(zf.test("if (Moteur.estZoneForce(c.zone)) return;")).toBe(false);
    expect(zf.test("if (k.zone === 'lourd' && elans.length > 1) {")).toBe(false);
    expect(zf.test("o = charge && zone !== 'lourd' && zone !== 'mix' && !!zone;")).toBe(true);
    expect(zf.test("if (reglage === 'franc' && zone.cle !== 'lourd') {")).toBe(false);
  });
});

// ── 124 (audit du 16/10/2026, 06 #12) — LA VOIX DES ÉCRANS ─────────────────────────────────────────────────────
// La garde de la voix (`v2-voix.test.js`, MOTEUR §20.2) lit chaque phrase que le COACH produit. Celle-ci lit les
// phrases que les ÉCRANS écrivent eux-mêmes : les chaînes du source qui ressemblent à une phrase (une espace, ou une
// majuscule en tête) et le texte de `index.html`. Mots interdits : « palier » (« ta charge de travail »), « bravo »
// (un fait, jamais un « bravo »), « moteur » (sans jargon), « échec » (« pas encore ») — sauf « l'échec » au sens de
// la série (« jusqu'à l'échec », « loin de l'échec ») et « en échec » d'un envoi (un état technique).
// Hors du relevé : les modules du coach (`moteur.js`, `plan.js`, `palier.js` — leurs phrases passent par la garde de
// la voix ; leurs autres chaînes sont des invariants et des raisons internes, jamais montrés) et l'outil de rejeu
// (`rejeu.js`, développement seulement).
const VOIX_HORS_RELEVE = ['moteur.js', 'plan.js', 'palier.js', 'rejeu.js'];
const VOIX_INTERDITS = [
  { mot: '« palier »', motif: /palier/i },
  { mot: '« bravo »', motif: /\bbravo\b/i },
  { mot: '« moteur »', motif: /moteur/i },
  { mot: '« échec »', motif: /(?<![lL]['’])(?<!en )échec/i }
];
// Une exception : son fichier, la chaîne exacte qui la porte, et sa raison. Elle doit encore servir.
const VOIX_EXCEPTIONS = [
  { fichier: 'donnees.js', chaine: 'palier_m', raison: '153 : le nom de la colonne `records.palier_m` (v2_109) dans la liste des colonnes lues ; ' +
    'jamais montré' },
  { fichier: 'modele.js', chaine: 'Bravo.', raison: '27/12/2026 (`.claude/rules/bravo.md`) : la seule fonction qui l’écrit, `Modele.bravo` ; `v2-bravo` garde ses deux lecteurs' },
  { fichier: 'app.js', chaine: ' · palier ', raison: 'le journal de la garde de développement (« contrôle consigne »), ' +
    'jamais en production' },
];
function phrasesDesEcrans(f) {
  const sortie = [];
  const code = nettoyer(f.src, true);
  const re = /(['"`])((?:\\.|(?!\1)[^\\\n])*)\1/g;
  let m;
  while ((m = re.exec(code)) !== null) {
    if (/\s/.test(m[2]) || /^[A-ZÀ-Ý]/.test(m[2])) sortie.push({ texte: m[2], ligne: ligneDe(code, m.index) });
  }
  if (f.nom === 'index.html') {
    const html = code.replace(/<script[\s\S]*?<\/script>/g, (x) => x.replace(/[^\n]/g, ' '))
      .replace(/<[^>]*>/g, (x) => x.replace(/[^\n]/g, ' '));
    html.split('\n').forEach((l, i) => { if (l.trim()) sortie.push({ texte: l.trim(), ligne: i + 1 }); });
  }
  return sortie;
}
function fautesDeVoix(fichiers) {
  const fautes = [];
  fichiers.forEach((f) => {
    if (VOIX_HORS_RELEVE.indexOf(f.nom) >= 0) return;
    phrasesDesEcrans(f).forEach((p) => {
      VOIX_INTERDITS.forEach((i) => {
        if (!i.motif.test(p.texte)) return;
        if (VOIX_EXCEPTIONS.some((e) => e.fichier === f.nom && p.texte.indexOf(e.chaine) >= 0)) return;
        fautes.push(i.mot + ' dans ' + f.nom + ', ligne ' + p.ligne + ' : « ' + p.texte.slice(0, 80) + ' »');
      });
    });
  });
  return fautes;
}

describe('architecture — la voix des écrans : ni « palier », ni « bravo », ni « moteur », ni « échec » (124)', () => {
  const FICHIERS = perimetre();

  test('⚠️ aucune phrase d’un écran ne dit un mot interdit', () => {
    expect(fautesDeVoix(FICHIERS)).toEqual([]);
  });

  test('chaque exception a sa raison, et sert encore', () => {
    VOIX_EXCEPTIONS.forEach((e) => {
      expect([e.chaine, typeof e.raison === 'string' && e.raison.length > 20]).toEqual([e.chaine, true]);
      const f = FICHIERS.filter((x) => x.nom === e.fichier)[0];
      expect([e.chaine, phrasesDesEcrans(f).some((p) => p.texte.indexOf(e.chaine) >= 0)]).toEqual([e.chaine, true]);
    });
  });

  test('la garde se lit vraiment : les phrases d’avant le 119 se voient ; « jusqu’à l’échec » et « Envoi en échec » non', () => {
    const f = (src) => fautesDeVoix([{ nom: 'rendu.js', src }]);
    expect(f("var t = 'Cet exercice se mesure en durée : il n’a pas de charge, donc pas de palier en kilos.';")).toHaveLength(1);
    expect(f("var t = 'Cet exercice se mesure en distance et en durée : il est hors du moteur.';")).toHaveLength(1);
    expect(f("var t = 'Bravo !';")).toHaveLength(1);
    expect(f("var t = 'Ta séance est un échec.';")).toHaveLength(1);
    expect(f("var t = '−20 à 25 %, sans repos, jusqu’à l’échec.'; var u = 'Envoi en échec — ';")).toEqual([]);
    expect(f("['zone', 'palier', 'etat'].forEach(f);")).toEqual([]);   // des clés, pas une phrase
    expect(fautesDeVoix([{ nom: 'index.html', src: '<p class="note">Bravo, tu as fini.</p>' }])).toHaveLength(1);
  });
});

describe('architecture — 245 : la garde de développement vérifie le vrai catalogue (I133)', () => {
  test('app.js appelle garde.signaler(Modele.verifierI133(…) sur le catalogue indexé', () => {
    const src = fs.readFileSync(path.join(__dirname, '../../v2/js/app.js'), 'utf8');
    expect(src).toContain("garde.signaler(Modele.verifierI133(catalogueMemo.index,");
  });
});

describe('architecture — 250 : « Lire mes notes » ne décide rien et n’écrit que par les chemins existants', () => {
  const lire = (f) => fs.readFileSync(path.join(__dirname, '../../v2/js', f), 'utf8');
  const sansCommentaires = (src) => src.split('\n').filter((l) => !/^\s*\/\//.test(l)).join('\n');

  test('notes-ia.js ne contient ni poser, ni executer, ni THDonnees, ni Cache. (un module pur : il lit, il ne range rien)', () => {
    const src = sansCommentaires(lire('notes-ia.js'));
    expect(src).not.toMatch(/\bposer[A-Z]\w*\(|\bposer\(|\bexecuter\(|THDonnees|\bCache\.|THCache|THAttente|localStorage|sessionStorage/);
  });

  test('notes-ia.js ne lit ni ne copie le texte d’une douleur dans le corps envoyé : la douleur ne passe que par `candidates().douleurs`', () => {
    const src = sansCommentaires(lire('notes-ia.js'));
    // `corps()` ne reçoit que `envoyer` (jamais `douleurs`)
    expect(src).toMatch(/function corps\(finie, envoyer, contexte\)/);
    const corpsSrc = src.slice(src.indexOf('function corps('), src.indexOf('function corps(') + 1400);
    expect(corpsSrc).not.toMatch(/douleurs?/);
  });

  test('`notes_ia_accord_a` et `notes_ia_question_a` ne s’écrivent que par `poserProfil` ou `ecrireProfil` (la file du profil), jamais ailleurs', () => {
    const fichiers = fs.readdirSync(path.join(__dirname, '../../v2/js')).filter((f) => /\.js$/.test(f));
    const fautes = [];
    fichiers.forEach((f) => {
      if (f === 'profil.js' || f === 'donnees.js') return;   // la liste blanche des colonnes et leur validation
      sansCommentaires(lire(f)).split('\n').forEach((l, k) => {
        if (!/notes_ia_(accord|question)_a\s*:/.test(l)) return;
        if (!/\b(?:poserProfil|ecrireProfil)\(\{/.test(l)) fautes.push(f + ':' + (k + 1) + ' ' + l.trim().slice(0, 120));
      });
    });
    expect(fautes).toEqual([]);
  });

  test('l’interrupteur « Lire mes notes » est éteint (12/12/2026, aucune note libre ne part vers l’IA) ; les résultats des 60 cas restent dans le dépôt', () => {
    expect(require('../../v2/js/config.js').NOTES_IA_OUVERTE).toBe(false);
    expect(fs.existsSync(path.join(__dirname, '../../v2-atelier/banc/notes-ia/RESULTATS-2026-11-06.md'))).toBe(true);
  });

  test('app.js ne lit rien des notes sans passer par `notesIAPossibles` : l’appel de lecture est gardé par l’accord', () => {
    const src = lire('app.js');
    const a = src.indexOf('function lancerNotesIA(');
    const bloc = src.slice(a, a + 1500);
    expect(bloc).toMatch(/notesIAPossibles\(\)/);
  });
});

// ── I196 (MOTEUR §9.51 ter, 15/11/2026) — AUCUNE DURÉE DE MOIS OU D'ANNÉE EN JOURS HORS DE `THPeriode` ─────────────────────────────────
// « 3 mois » = 90 j, « 6 mois » = 183 j, « 1 an » = 366 j sont des DURÉES de fenêtres contiguës de même longueur, nommées une fois dans
// `THPeriode.JOURS_DE` ; « il y a N mois » est une DATE (`THPeriode.moisAvant`). Un littéral de durée de mois ou d'année multiplié par un jour
// en millisecondes (365 × 86400000, 30 × 864e5, 31557600000, 365,25) ou un `jours: 365` est refusé hors de `periode.js`, sauf les durées nommées
// ci-dessous, chacune avec sa raison, et la liste blanche doit servir (une exception sans objet se retire).
describe('I196 — aucune durée de mois en jours hors de THPeriode', () => {
  const FICHIERS = perimetre().filter((f) => f.nom.endsWith('.js'));
  const MOTIF = /\b36[56]\s*\*\s*(?:864e5|86400000|JOUR(?:_MS)?\b)|(?:864e5|86400000|JOUR(?:_MS)?)\s*\*\s*36[56]\b|\b31557600000\b|\b2592000000\b|\b30\s*\*\s*(?:864e5|86400000)\b|\b365\.25\b|\bjours\s*:\s*36[56]\b/;
  const SAUF = {
    'profil.js': 'AN_MS = 365,25 × un jour : l’ANCIENNETÉ d’entraînement (années depuis la 1re séance, MOTEUR §9.16), une durée et non une date « il y a N mois »',
    'objectif.js': 'JOURS_PAR_MOIS = 365,25 / 12 (un TAUX en kg par mois, §9.25) et les plafonds `jours: 365` (« 20 % par an ») : des durées nommées, pas des dates'
  };
  test('⚠️ aucune durée de mois ou d’année littérale hors de periode.js et de la liste blanche', () => {
    const fautes = [];
    FICHIERS.forEach((f) => {
      if (f.nom === 'periode.js' || SAUF[f.nom]) return;
      const code = nettoyer(f.src, false);
      const m = new RegExp(MOTIF.source, 'g').exec(code);
      if (m) fautes.push(f.nom + ', ligne ' + ligneDe(code, m.index) + ' : « ' + m[0] + ' » — une date « il y a N mois » passe par `THPeriode`');
    });
    expect(fautes).toEqual([]);
  });
  test('la liste blanche sert encore, et chaque exception a sa raison', () => {
    Object.keys(SAUF).forEach((nom) => {
      const f = FICHIERS.filter((x) => x.nom === nom)[0];
      expect([nom, !!f && MOTIF.test(nettoyer(f.src, false)), SAUF[nom].length > 20]).toEqual([nom, true, true]);
    });
  });
  test('le motif se lit : les formes refusées se voient, les durées en jours courtes non', () => {
    expect(MOTIF.test('var plancher = t - 365 * 86400000;')).toBe(true);
    expect(MOTIF.test('var d = x - 864e5 * 366;')).toBe(true);
    expect(MOTIF.test('var AN = 365.25 * 864e5;')).toBe(true);
    expect(MOTIF.test('{ cle: \'1an\', jours: 365 }')).toBe(true);
    expect(MOTIF.test('var s = 7 * 864e5;')).toBe(false);
    expect(MOTIF.test('var CHAUFFES = 42 * JOUR;')).toBe(false);
  });
  test('I194 : le motif de l’arithmétique de mois se lit (setMonth, getMonth() − k se voient ; l’étiquette + 1 non)', () => {
    const n = NOTIONS.filter((x) => x.fonction === 'moisAvant')[0].interditAilleurs.motif;
    expect(n.test('d.setMonth(d.getMonth() - 3);')).toBe(true);
    expect(n.test('d.setUTCFullYear(2020);')).toBe(true);
    expect(n.test('new Date(a, m.getMonth() - 3, 1)')).toBe(true);
    expect(n.test('new Date(a, m.getMonth() + 12, 1)')).toBe(true);
    expect(n.test('new Date(a, m.getMonth() + 1, 0)')).toBe(false);
    expect(n.test('var etiquette = d.getMonth() + 1;')).toBe(false);
    expect(n.test('ref.getMonth() - d.getMonth()')).toBe(false);
  });
});


describe('architecture — le menu d’un exercice : une seule copie (PR 2 « sans coach par exercice »)', () => {
  const rendu = perimetre().filter((f) => f.nom === 'rendu.js')[0].src;
  test('⚠️ « Sans coach cette fois » ne s’écrit qu’une fois, dans `entreesDeLExercice`', () => {
    expect(rendu).not.toMatch(/'J’ai mal'/);
    expect((rendu.match(/'Sans coach cette fois'/g) || []).length).toBe(1);
    expect((rendu.match(/'Remettre le coach'/g) || []).length).toBe(1);
    const corps = rendu.slice(rendu.indexOf('function entreesDeLExercice'), rendu.indexOf('function rendreFeuilleExercice'));
    expect(corps).toMatch(/'Sans coach cette fois'/);
  });
  test('les deux menus (bloc d’un seul et exercice de superset) appellent la même fonction', () => {
    expect((rendu.match(/^\s+entreesDeLExercice\(menu, vue\);/gm) || []).length).toBe(2);
  });
});

// I251 (« Au max » disparaît, 20/11/2026, MOTEUR §9.30) — `au_max` et `au_max_reserve` ne se lisent ni ne s'écrivent dans `v2/js/`. Depuis le 21/11/2026
// (I253), la série de mesure a sa propre marque (`sets.serie_de_mesure`, `Modele.estSerieDeMesure`) : l'exception de la semaine de test est retirée.
// Reste I251 lui-même. La liste blanche dit chaque ligne, par fichier, avec sa raison ; une ligne de plus échoue, une ligne de moins aussi (la liste dit
// ce qui est). Les identifiants de l'objet retiré sont interdits.
describe('I251 — « Au max » n’existe plus dans v2/js', () => {
  const fs = require('fs'), path = require('path');
  const dossier = path.join(__dirname, '../../v2/js');
  const sansCommentaires = (src) => src.split('\n').map((l) => (/^\s*\/\//.test(l) ? '' : l.replace(/\s\/\/\s.*$/, '')));
  const LISTE_BLANCHE = {
    'seance.js': { n: 1, raison: 'I253, la passerelle d’un brouillon d’avant (`marquerLeBrouillonDAvant`) : au brouillon seulement, une série validée posée par le test avec une réserve de test reçoit la marque `serie_de_mesure`' },
    'plan.js': { n: 1, raison: 'I251 lui-même : `verifierSansAuMax` refuse un pari fondé sur `fondement.au_max`' }
  };
  const lignes = {};
  fs.readdirSync(dossier).filter((f) => f.endsWith('.js')).forEach((f) => {
    sansCommentaires(fs.readFileSync(path.join(dossier, f), 'utf8')).forEach((l, k) => {
      if (/\bau_max(_reserve)?\b/.test(l)) (lignes[f] = lignes[f] || []).push((k + 1) + ': ' + l.trim());
    });
  });
  test('aucune lecture ni écriture de `au_max` / `au_max_reserve` hors de la liste blanche', () => {
    Object.keys(lignes).forEach((f) => {
      expect([f, LISTE_BLANCHE[f] ? 'liste blanche' : 'hors liste']).toEqual([f, 'liste blanche']);
    });
  });
  test.each(Object.keys(LISTE_BLANCHE))('%s : exactement les lignes inscrites', (f) => {
    expect([f, (lignes[f] || []).length, lignes[f]]).toEqual([f, LISTE_BLANCHE[f].n, lignes[f]]);
  });
  // I253 (21/11/2026) — `serie_de_mesure` ne se LIT que par `Modele.estSerieDeMesure` et ne s'ÉCRIT que dans `seance.js` (la colonne, la relecture,
  // la pose par « Ajouter ces lignes », l'envoi) ; `donnees.js` la nomme dans ses colonnes facultatives. Le plan (`faitsDeTest`, I253) passe par
  // le prédicat.
  test('I253 — `serie_de_mesure` : une lecture (`Modele.estSerieDeMesure`), un écrivain (`seance.js`), exactement les lignes inscrites', () => {
    const ATTENDU = { 'modele.js': 1, 'seance.js': 6, 'donnees.js': 1 };   // seance.js : + 2 lignes de la passerelle du brouillon d'avant
    const vues = {};
    fs.readdirSync(dossier).filter((f) => f.endsWith('.js')).forEach((f) => {
      sansCommentaires(fs.readFileSync(path.join(dossier, f), 'utf8')).forEach((l) => {
        if (/\bserie_de_mesure\b/.test(l)) vues[f] = (vues[f] || 0) + 1;
      });
    });
    expect(vues).toEqual(ATTENDU);
    const modele = fs.readFileSync(path.join(dossier, 'modele.js'), 'utf8');
    expect(modele).toMatch(/function estSerieDeMesure\(serie\) \{\n\s+return [^\n]*serie\.serie_de_mesure === true;/);
  });
  test('les identifiants de l’objet retiré n’apparaissent plus dans le code servi', () => {
    const interdits = /\b(estSerieDuTestEnSerie|reserveDeLaSerieDuTest|reserveDuTest|estAuMax|reserveDemandee|reserveDemandeeAuMax|auMaxCommeDemande|auMaxDe|publicPrudentAuMax|motsDeLAuMax|consigneAuMax|constatAuMax|pourquoiAuMax\w*|niveauHorsAuMax|classeAuMax|auMaxFaitsDe|auMaxDuPlan|retirerLAuMax|propositionAuMax|propositionDAuMax|definirAuMax|poserAuMaxReserve|marquerAuMax|repondreAuMax|etiquetteAuMax|echecRecentDeBarre|echecsDeBarre|pasDAuMax|AU_MAX_RESERVE_PAR_DEFAUT)\b/;
    const trouves = [];
    fs.readdirSync(dossier).filter((f) => f.endsWith('.js')).forEach((f) => {
      sansCommentaires(fs.readFileSync(path.join(dossier, f), 'utf8')).forEach((l, k) => {
        if (interdits.test(l) && !/verifierSansAuMax|\['auMax', 'propositionAuMax'/.test(l)) trouves.push(f + ':' + (k + 1) + ' ' + l.trim());
      });
    });
    expect(trouves).toEqual([]);
  });
  // 21/11/2026 (I253) — l'exception de la semaine de test (« série au max ») est retirée : le mot est « série de mesure ». La garde lit les LITTÉRAUX
  // (une chaîne entre apostrophes ou guillemets, commentaires ôtés), en minuscules comme en majuscules, et s'étend aux phrases du coach (`moteur.js`).
  test('aucun texte affiché « au max » dans les écrans ni dans les phrases du coach (rendu.js, app.js, moteur.js, index.html)', () => {
    const trouves = [];
    ['rendu.js', 'app.js', 'moteur.js'].forEach((f) => {
      sansCommentaires(fs.readFileSync(path.join(dossier, f), 'utf8')).forEach((l, k) => {
        if (/['"][^'"]*\bau max\b/i.test(l)) trouves.push(f + ':' + (k + 1) + ' ' + l.trim());
      });
    });
    const html = fs.readFileSync(path.join(__dirname, '../../v2/index.html'), 'utf8');
    if (/\bau max\b/i.test(html)) trouves.push('index.html');
    expect(trouves).toEqual([]);
  });
});

// 26/12/2026 — trois gestes assemblaient chacun à la main les journaux des autres ; en oublier un perdait des séries.
describe('le journal des séances changées ne se lit et ne s’écrit que dans `journal-seances.js`', () => {
  test('aucun `ops` ailleurs, sauf celui qu’écrit la création du programme (`Priorite.journalDuProgramme`)', () => {
    const dossier = path.join(__dirname, '../../v2/js'), trouves = [];
    fs.readdirSync(dossier).filter((f) => /\.js$/.test(f) && f !== 'journal-seances.js').forEach((f) => {
      fs.readFileSync(path.join(dossier, f), 'utf8').split('\n').filter((l) => !/^\s*\/\//.test(l)).forEach((l) => { if (/\.ops\b|\bops:/.test(l)) trouves.push(f + ' : ' + l.trim().slice(0, 40)); });
    });
    expect(trouves).toEqual(['priorite.js : if (ops.length) etat[z] = { le: f.jour, ']);
  });
});

// 25/12/2026 (R109-1) — deux branches avaient déclaré la même fonction dans `app.js` : git les garde toutes les deux, et la seconde remplace la première sans un mot.
describe('un nom de fonction ne se déclare qu’une fois par fichier', () => {
  test('au premier niveau de chaque fichier de v2/js', () => {
    const dossier = path.join(__dirname, '../../v2/js'), doubles = [];
    fs.readdirSync(dossier).filter((f) => /\.js$/.test(f)).forEach((f) => {
      const vus = new Set();
      (fs.readFileSync(path.join(dossier, f), 'utf8').match(/^(?: {2})?(?:async )?function \w+/gm) || []).forEach((l) => {
        const nom = l.replace(/(?:async )?function /, '');   // le retrait compte : une fonction locale n'est pas un doublon
        if (vus.has(nom)) doubles.push(f + ' : ' + nom);
        vus.add(nom);
      });
    });
    expect(doubles).toEqual([]);
  });
});
