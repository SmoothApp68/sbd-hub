// v2/js/questionnaire.js — le questionnaire du coach (60-2a).
//
// QUESTIONNAIRE-COACH-V2 §2 et §3 : un parcours d'écrans, ouvert une fois à qui
// ne l'a jamais rempli, qui écrit chaque écran validé. Module PUR : aucune
// dépendance au DOM, au réseau, au stockage, à l'horloge. Il dit QUELS écrans,
// DANS QUEL ORDRE, QUAND « Continuer » s'allume, QUELLES COLONNES chaque écran
// écrit, et QUELS TEXTES il porte — l'écran (`rendu.js`) les dessine, les gestes
// (`app.js`) les branchent.
//
// ⚠️ UN SEUL CHEMIN D'ÉCRITURE (§1.4). Le questionnaire n'est pas un second
// profil : il présente les sections du profil dans un ordre, et ce qu'il écrit
// passe par `Profil.preparerChamps` — la fonction que le Profil appelle aussi.
// Les LISTES (matériel, sexe, rythmes, phases, objectifs…) sont celles de
// `profil.js` : un libellé par valeur, au questionnaire comme au Profil.
//
// ⚠️ AUCUNE RÉPONSE SANS LECTEUR… OU SANS SON NOM (§1.3). Ce que 60-2a ÉCRIT sans
// que rien le lise encore (objectif, priorités, temps) est dit au futur à
// l'écran. 60-2b a ajouté les lecteurs : les sous-lignes disent ce que le code
// FAIT (« Moins » ouvre la carte de « J'ai peu de temps » ; « Ça varie » montre
// la durée des longues séances).
//
// L'ÉCRAN « TON PROGRAMME » (8) existe depuis 60-3, SEULEMENT pour qui n'a aucune
// routine (QUESTIONNAIRE §3). Trois choix : « Garder ce que je fais » (seulement avec au moins
// une séance en base — sans séance, il n'a rien à retrouver) ouvre, après « Commencer », la
// feuille « Tes séances qui reviennent » (8a, ECRAN-SAISIE §7 quindecies.7) ; « Je crée mes
// routines moi-même » mène à la bibliothèque ; « Construis-le-moi » (60-4) mène aux questions du programme
// (les jours) puis, après « Commencer », l'aperçu du programme construit
// (QUESTIONNAIRE §5 bis). L'écran 8 a donc toujours deux choix au moins : il n'est plus
// caché sans séance (60-3b le cachait).

(function (racine) {
  'use strict';

  function Profil() { return racine.THProfil; }
  function Poids() { return racine.THPoids; }
  function Modele() { return racine.THModele; }
  function Generateur() { return racine.THGenerateur; }
  function Moteur() { return racine.THMoteur; }
  function Reco() { return racine.THReco; }
  function AutreSport() { return racine.THAutreSport; }

  var INSECABLE = ' ';

  // ── Les écrans, dans l'ordre ─────────────────────────────────────────────
  var ANCIENNETE = 'anciennete', SAIT = 'sait';   // 26/11/2026 (lot 5, n° 4) : plus d'écran « Bienvenue », la première question parle
  var SALLE = 'salle', RAIDES = 'raides', RECENTE = 'recente';   // 194-1 : RAIDES, les zones raides (facultatif)
  //   // 187 : où tu t'entraînes, une série récente (la zone à ménager n'existe plus, décision d'Aurélien du 11/12/2026)
  var TOI = 'toi', BUT = 'but', PRIORITES = 'priorites', TEMPS = 'temps', PROGRAMME = 'programme';
  var COACH = 'coach', RECAP = 'recap';
  var SEXE = 'sexe';   // 24/12/2026 : la question seule, pour la carte « J'ai une question de plus » (`REPOSER`) ; dans le questionnaire, elle est sur « Qui es-tu ? »
  var SUPERSETS = 'supersets';   // 23/12/2026 : « Enchaîner des exercices ? » — facultatif, juste après les exercices en plus
  var ISOLATIONS = 'isolations';   // 23/12/2026 : « Des exercices en plus ? » — facultatif, juste après le volume, mêmes conditions
  var VOLUME = 'volume';   // 13/12/2026 : « Comment veux-tu travailler tes muscles ? » — Muscle, programme construit, sans historique
  var TRACTIONS = 'tractions';   // 23/12/2026 : « Combien de tractions fais-tu d’affilée ? » — facultatif, tous les buts sauf Calisthénie (`DEPART` la pose)
  var SPORT = 'sport';   // 26/12/2026 : « Mon autre sport » — l'inscription (« Oui » sur l'écran des jours), la carte de l'accueil et le Profil
  var PRET = 'pret';   // 25/12/2026 : « Ton programme est prêt » — l'inscription seulement, avant l'aperçu
  var DEPART = 'depart';   // 195 : « Où tu en es » — quatre chiffres, seulement en objectif Calisthénie
  // 14/12/2026 (décision d'Aurélien du 11/12 : « l'objectif avant la salle ») : qui tu es et ce que tu veux (TOI, BUT, DEPART) se demandent AVANT
  // la salle et ses détails ; le reste suit dans l'ordre d'avant.
  var ECRANS = [ANCIENNETE, SAIT, TOI, BUT, DEPART, SALLE, RAIDES, RECENTE, PRIORITES, TEMPS, PROGRAMME,
                TRACTIONS, VOLUME, ISOLATIONS, SUPERSETS, COACH, RECAP];

  // L'écran 3a (« Ce que je sais ») ET l'écran 3b (« Sans historique ») : l'un
  // OU l'autre. 3a si la personne a au moins une séance en base et n'a pas
  // répondu « je débute » ; 3b sinon. `contexte` :
  // `{ aDesSeances: bool, historique: 'import' | 'non_note' | 'debutant' | null,
  //    aDesRoutines: bool | null }`.
  //
  // L'écran 8 (« Ton programme », 60-3) : SEULEMENT quand on SAIT que la personne
  // n'a aucune routine (`aDesRoutines === false`), avec ou sans séance (60-4 : « Construis-le-moi »
  // lui donne toujours deux choix). Les routines vivent en ligne : tant qu'on ne les a pas lues
  // (`null`, hors ligne), l'écran n'existe pas — qui a déjà ses routines ne se voit jamais
  // proposer ses anciennes séances, et la ligne de Routines sert à tout le monde.
  // La suite de « Construis-le-moi » (60-4) vient après l'écran 8 quand ce choix est fait
  // (`contexte.programme === 'construis'`) : la barre de progression le compte alors.
  function aUnHistorique(contexte) {
    var c = contexte || {};
    return !!c.aDesSeances && c.historique !== 'debutant';
  }

  // 187 (A5) — « Une série récente ? » : pour qui s'entraîne depuis un an ou plus et n'a aucune séance en base.
  var DEPUIS_UN_AN = ['1_a_3_ans', '3_a_5_ans', 'plus_5_ans'];
  function aUneAnnee(contexte) { return !!contexte && DEPUIS_UN_AN.indexOf(contexte.depuis) >= 0; }

  // 30/12/2026 (maquette validée, delta « la reprise déclarée ») — « TU T'ENTRAÎNES EN CE MOMENT ? », sous l'expérience, pour les mêmes personnes. Facultative ; sa réponse vit dans `cartes_semaine`
  // (`Profil.cartesEnCeMoment`). « Non » : l'app ne sait rien de lui, il choisira des charges faciles ; une série d'avant la pause n'est plus un repère.
  var EN_CE_MOMENT = [{ cle: 'oui', libelle: 'Oui, même pas régulièrement' }, { cle: 'non', libelle: 'Non, en pause depuis 3 mois ou plus' }];
  function blocEnCeMoment(etat) {
    var rep = etat.rep;
    if (etat.refaire || etat.aDesSeances || !aUneAnnee(rep)) return [];
    return [{ type: 'puces', cle: 'enCeMoment', titre: 'Tu t’entraînes en ce moment ?', valeur: rep.enCeMoment, options: EN_CE_MOMENT }]
      .concat(rep.enCeMoment === 'non' ? [{ type: 'note', texte: 'Je te ferai partir de facile, puis on montera ensemble.' }] : []);
  }

  // ── 25/12/2026 — L'INSCRIPTION EN TROIS BLOCS (delta `2026-12-25-inscription-en-blocs.md`, maquette validée le 24/12) ───────────
  //
  // `contexte.court` : ce que voit un compte neuf. Une SÉLECTION d'écrans existants, rangés en blocs (même écriture, `Profil.preparerChamps`) :
  //   · l'essentiel ne se passe pas (« Ne pas le dire » est une réponse) ;
  //   · le programme se passe d'une touche : la salle (où un refus donnerait un programme de salle à qui est chez soi), les jours et la durée ;
  //   · sur mesure ne s'ouvre que sur « L'affiner d'abord » (`contexte.affiner`).
  // « Juste un carnet » (`contexte.carnet`) s'arrête à « Toi ». Avec un historique (un import), « Ce que je sais » et le chemin d'abord ; « Garder ce que
  // je fais » et « Je crée mes routines » finissent sur la salle. Des routines existent déjà : rien à construire.
  function blocsDInscription(contexte) {
    var c = contexte || {}, blocs = [{ nom: 'L’essentiel', ecrans: c.carnet ? [BUT, TOI] : [BUT, TOI, ANCIENNETE] }];
    if (c.carnet || c.aDesRoutines === true) return blocs;
    var avec = aUnHistorique(c), construit = !avec || c.programme === 'construis';
    blocs.push({ nom: 'Ton programme', ecrans: (avec ? [SAIT, PROGRAMME] : []).concat([SALLE],
      construit && calisthenieChoisie(c) ? [DEPART] : [], construit ? [TEMPS] : [], construit && c.sportPrincipal === 'non' ? [SPORT] : []) });
    if (!construit) return blocs;
    var programme = Object.assign({}, c, { court: false, aDesRoutines: false, programme: 'construis' });
    var affines = [PRIORITES].concat([TRACTIONS, VOLUME, ISOLATIONS, SUPERSETS].filter(function (id) { return ecransVisibles(programme).indexOf(id) >= 0; }));
    blocs.push({ nom: 'Sur mesure', ecrans: [PRET].concat(c.affiner ? affines : []) });
    return blocs;
  }
  function blocDeLEcran(blocs, id) {
    for (var i = 0; i < blocs.length; i++) if (blocs[i].ecrans.indexOf(id) >= 0) return i;
    return -1;
  }
  // Le dernier écran d'un bloc : c'est lui qui écrit que le bloc est fini (0 : l'essentiel, 1 : le programme).
  function finDeBloc(blocs, id, rang) {
    var e = blocs[rang] && blocs[rang].ecrans;
    return !!e && e[e.length - 1] === id;
  }
  // La barre : un trait par écran, groupés par bloc. « Ton programme est prêt » ouvre le dernier bloc, il n'est pas une question.
  function barreDesBlocs(blocs, id) {
    var ici = blocDeLEcran(blocs, id);
    return blocs.map(function (b, i) {
      var ecrans = b.ecrans.length > 1 ? b.ecrans.filter(function (e) { return e !== PRET; }) : b.ecrans;
      return { total: ecrans.length, faits: i < ici ? ecrans.length : i > ici ? 0 : Math.max(1, ecrans.indexOf(id) + 1) };
    });
  }

  // OÙ EN EST L'INSCRIPTION : une marque dans `cartes_semaine`, posée à la CRÉATION du compte (`app.js`), donc vraie sur tous les appareils et absente des
  // comptes d'avant, qui ne sont jamais bloqués. `ou` : 'essentiel' (rouvre l'inscription) · 'programme' (l'accueil propose de le finir) · 'tard' (écarté
  // de l'accueil, il reste dans Programme) · 'carnet' (le coach n'a jamais rien demandé). `proposees` (avec 'tard') : les séances proposées ce jour-là.
  var CLE_INSCRIPTION = 'inscription';
  function marqueDInscription(ou) { var m = {}; m[CLE_INSCRIPTION] = { ou: ou }; return m; }
  function ouEnEstLInscription(profil) {
    var c = profil && profil.cartes_semaine, m = c && typeof c === 'object' ? c[CLE_INSCRIPTION] : null, ou = m && m.ou;
    if (ou !== 'essentiel') return ou || null;
    // Répondu ailleurs (dans le Profil, sur un autre appareil) : plus rien d'essentiel ne manque.
    var rep = reponsesDInscription(profil);
    return premierSansReponse(blocsDInscription({ carnet: rep.carnet })[0].ecrans, rep) ? 'essentiel' : rep.carnet ? 'carnet' : 'programme';
  }
  function premierSansReponse(ecrans, rep) { return ecrans.filter(function (id) { return !ecranPret(id, rep, true); })[0] || null; }
  // Le brouillon de l'inscription. « Non précisé » est le défaut de la base : ce n'est une réponse que si la personne l'a donnée (`question:sexe`).
  function reponsesDInscription(profil, contexte) {
    var p = profil || {}, r = reponsesInitiales(p, contexte), cartes = p.cartes_semaine;
    if (r.sexe === 'non_precise' && !etatDeQuestion(cartes, 'sexe').vu) r.sexe = null;
    r.sansDate = !r.naissance && !!etatDeQuestion(cartes, 'naissance').vu;
    r.carnet = Moteur().coachSeTait(p.intention);
    return r;
  }
  // Du carnet au coach : l'ancienneté d'abord (un débutant sans elle perdrait sa prudence), puis le programme. Rend les cartes à écrire, ou `null`.
  function cartesApresLeCarnet(profil, intention) {
    if (intention !== 'progresser' || ouEnEstLInscription(profil) !== 'carnet') return null;
    return Object.assign({}, profil.cartes_semaine, marqueDInscription('essentiel'));
  }
  // Le programme de l'inscription reste à faire : 'construire' (les questions), 'voir' (répondu, jamais créé), ou `null`. `aDesRoutines` : actives.
  function programmeDeLInscription(profil, aDesRoutines) {
    var ou = ouEnEstLInscription(profil);
    if (aDesRoutines !== false || (ou !== 'programme' && ou !== 'tard') || Moteur().coachSeTait(profil.intention) || profil.programme_construit_le) return null;
    return !profil.programme_choix ? 'construire' : profil.programme_choix === 'construis' ? 'voir' : null;
  }
  // La carte de l'accueil. « Plus tard » la retire pour de bon et dit où le retrouver.
  function motsDuProgramme(quoi) {
    return quoi === 'voir'
      ? { fait: 'Ton programme n’est pas encore créé. Tes réponses sont gardées.', oui: 'Le voir', non: 'Plus tard' }
      : { fait: 'Ton programme n’est pas encore construit. Dis-moi où tu t’entraînes et combien de jours.', oui: 'Le construire', non: 'Plus tard' };
  }
  var PROGRAMME_REMIS = 'D’accord. Ton programme t’attend dans l’onglet Programme.';

  // 13/12/2026 — le volume ne se demande que là où la construction par cibles le lit : le but Muscle, un programme à construire
  // (« Construis-le-moi », ou « Refaire mon programme »), sans historique (avec lui, `completer` part des habitudes, pas du volume).
  // Le parcours qui CONSTRUIT un programme : sans historique, « Construis-le-moi » ou « Refaire mon programme ».
  function programmeAConstruire(c) { return c.refaire === true || (c.aDesRoutines === false && c.programme === 'construis'); }
  function construisVisible(c) { return !aUnHistorique(c) && programmeAConstruire(c); }
  // « Des exercices en plus ? » : un but dont la fiche porte l'écran (`isolationsEnPlus`), jamais un nom de but comparé ici.
  // 30/12/2026 — et seulement quand il y a un exercice à proposer (`contexte.isolations`, `isolationsProposees`) : l'écran s'affichait vide chez qui débute.
  function isolationsVisibles(contexte) {
    var c = contexte || {};
    return !!c.objectif && !!Modele().specialiteDe(c.objectif).isolationsEnPlus && construisVisible(c) && c.isolations !== false;
  }
  function isolationsProposees(rep) {
    return ((Reco() && Reco().lignesDesIsolations(Reco().profilDesReponses(rep), { aujourdhui: new Date() })) || []).filter(function (l) { return l.etat !== 'pas_utile'; });
  }
  // « Enchaîner des exercices ? » : un but dont la fiche porte la question (`supersetsAuProgramme`), un programme à construire, AVEC ou SANS
  // historique (`Generateur.associer` lit le choix sur les deux voies ; l'exclure privait de la question qui a déjà des séances), jamais pour une
  // personne qui débute (la question lui est inutile : l'option reste dans Programme, au programme créé).
  function supersetsVisibles(contexte) {
    var c = contexte || {};
    // Le niveau que le coach lit, quand il est connu (« Je commence » dit il y a des mois peut être dépassé) ; à défaut, la réponse.
    var debute = c.anciennete ? c.anciennete === Profil().ANCIENNETE_DEBUTANT : c.depuis === COMMENCE || c.historique === 'debutant';
    return !!c.objectif && !!Modele().specialiteDe(c.objectif).supersetsAuProgramme && programmeAConstruire(c) && !debute;
  }
  // « Combien de tractions fais-tu ? » : un programme à construire, quand la réponse peut y changer quelque chose : jamais en Calisthénie (`DEPART` la
  // pose déjà), ni à qui en a déjà fait dans ses séances (`contexte.faitDesTractions`), ni sans barre.
  function calisthenieChoisie(c) { return Modele().specialiteDe(c.objectif).programme.gabarit === 'calisthenie'; }
  function tractionsVisibles(contexte) {
    var c = contexte || {};
    return !!c.objectif && programmeAConstruire(c) && !calisthenieChoisie(c) && !c.faitDesTractions && !Generateur().barreDeTractionAbsente(c.materiel, c.barreTraction);
  }
  function volumeVisible(contexte) {
    var c = contexte || {};
    // Le réglage du volume n'a de sens que pour une spécialité bâtie sur des cibles par muscle (`programme.volume`), jamais un but comparé ici.
    return racine.THModele.specialiteDe(c.objectif).programme.volume === 'cibles' && construisVisible(c);
  }

  function ecransVisibles(contexte) {
    var avec = aUnHistorique(contexte);
    if (contexte && contexte.court) {
      return blocsDInscription(contexte).reduce(function (tous, b) { return tous.concat(b.ecrans); }, []);
    }
    // 15/12/2026 (décision d'Aurélien, maquette du 11/12 « voie tôt ») : avec des séances et sans routine, le CHEMIN du programme se
    // demande juste après « Ce que je sais » ; « Garder ce que je fais » saute alors les priorités (et, sur l'écran du temps, les jours) :
    // ce que la construction seule lit. La salle, l'objectif et la durée restent (d'autres écrans les lisent).
    var tot = voieTot(contexte);
    var liste = ECRANS.filter(function (id) {
      if (id === SAIT) return avec;
      if (id === DEPART) return !!contexte && calisthenieChoisie(contexte);
      if (id === TRACTIONS) return tractionsVisibles(contexte);
      if (id === RECENTE) return aUneAnnee(contexte) && !contexte.aDesSeances && contexte.enCeMoment !== 'non';
      if (id === PROGRAMME) return !!contexte && contexte.aDesRoutines === false;
      if (id === VOLUME) return volumeVisible(contexte);
      if (id === ISOLATIONS) return isolationsVisibles(contexte);
      if (id === SUPERSETS) return supersetsVisibles(contexte);
      if (id === PRIORITES) return !(tot && contexte.programme === 'deduit');
      return true;
    });
    if (tot) {
      liste = liste.filter(function (id) { return id !== PROGRAMME; });
      liste.splice(liste.indexOf(SAIT) + 1, 0, PROGRAMME);
    }
    return liste;
  }
  // La voie tôt : des séances lues, aucune routine, et l'écran « Ce que je sais » dans le parcours.
  function voieTot(contexte) {
    return !!contexte && contexte.aDesRoutines === false && aUnHistorique(contexte);
  }

  // La barre de progression compte les écrans VISIBLES : `rang` part de 0, et
  // le premier écran est à 0 %, le dernier à 100 %.
  function progression(visibles, id) {
    var i = visibles.indexOf(id);
    var total = visibles.length;
    return { rang: i < 0 ? 0 : i, total: total,
             pourcent: total > 1 && i >= 0 ? Math.round(100 * i / (total - 1)) : 0 };
  }

  // `deja` (facultatif) : des écrans déjà répondus à l'ouverture (« Terminer mon questionnaire », n° 3) qu'on ne remontre pas en avançant ;
  // « ← Retour » les rejoint toujours (`ecranPrecedent`), et le récapitulatif n'est jamais sauté.
  function ecranSuivant(visibles, id, deja) {
    var i = visibles.indexOf(id);
    if (i < 0) return null;
    for (var k = i + 1; k < visibles.length; k++) {
      if (visibles[k] === RECAP || !deja || deja.indexOf(visibles[k]) < 0) return visibles[k];
    }
    return null;
  }

  function ecranPrecedent(visibles, id) {
    var i = visibles.indexOf(id);
    return i > 0 ? visibles[i - 1] : null;
  }

  // ── Les réponses en cours ────────────────────────────────────────────────
  //
  // Un brouillon par écran : il part de ce qui est DÉJÀ en base (§1.2 — « ce
  // que la personne a déjà donné est pré-rempli : elle vérifie, elle ne
  // retape pas ») et ne s'écrit qu'à « Continuer ».

  function coachDe(profil) {
    var p = profil || {};
    return p.intention === 'entretien' ? 'carnet' : Profil().rythmeDe(p);
  }

  // La phase telle qu'on la RELIT à l'écran. « Je ne sais pas » écrit le vide (60-2c) : une phase
  // vide AVEC une date de confirmation est une réponse, « Je ne sais pas » — sans elle, rouvrir le
  // questionnaire la ferait passer pour « jamais répondu » et « Continuer » resterait éteint.
  function phaseSaisie(profil) {
    var v = profil && profil.phase;
    if (Profil().PHASES_EN_BASE.indexOf(v) >= 0) return v;   // les phases du profil, une liste (124)
    return profil && profil.phase_confirmee_le ? 'inconnue' : null;
  }

  // 187 (A1, A2) — UNE question d'ancienneté : « Je commence » (`historique_declare = debutant`,
  // `anciennete = moins_1_an`) ou une fourchette d'`anciennete`. Une question de plus : les séances sont-elles notées
  // quelque part ? « Hevy ou Strong » = `import`, « Non » = `non_note`. (« Dans mes notes » retiré le 05/11/2026, 243.)
  var COMMENCE = 'commence', NOTEES_IMPORT = 'import', NOTEES_NON = 'non';
  function depuisDe(p) {
    // « Je commence » ne vaut que tant que la durée le dit encore : passé un an, ou sorti du coaching de débutant, c'est la durée qui parle.
    if (p.historique_declare === 'debutant' && (!p.anciennete || p.anciennete === Profil().ANCIENNETE_DEBUTANT) && !p.debutant_fin) return COMMENCE;
    return Profil().libelleDe(Profil().ANCIENNETES, p.anciennete) ? p.anciennete : null;
  }
  function noteesDe(p) {
    if (p.historique_declare === 'import') return NOTEES_IMPORT;
    return p.historique_declare === 'non_note' ? NOTEES_NON : null;
  }
  // Les colonnes suivent la réponse : une seule vérité (`depuis`, `notees`), les deux colonnes en sont déduites.
  function synchroniserAnciennete(r) {
    if (!aUneAnnee(r)) r.enCeMoment = null;   // la question n'est plus posée
    if (r.depuis === COMMENCE) { r.anciennete = Profil().ANCIENNETE_DEBUTANT; r.historique = 'debutant'; r.notees = null; }
    else if (r.depuis) {
      r.anciennete = r.depuis;
      r.historique = r.notees === NOTEES_IMPORT ? 'import' : r.notees === NOTEES_NON ? 'non_note' : null;
    }
    return r;
  }

  function departDe(p, k) {
    var d = Profil().departCalisthenieValide(p && p.depart_calisthenie);
    return d && d[k] !== undefined ? d[k] : null;
  }
  // `contexte.poids` : la dernière pesée (un nombre), ou `null`.
  // 23/12/2026 — le profil au format de `THReco` (les mêmes faits qu'au Profil), et les exercices en plus déjà choisis (`null` : pas répondu).
  function profilPourReco(p) {
    return { objectif: Profil().objectifPourConstruire(p), anciennete: Profil().ancienneteDuCoach(p), priorites: Profil().prioritesDe(p), jours: p && p.seances_par_semaine };
  }
  function isolationsInitiales(p) {
    if (!Reco() || Profil().isolationsDe(p) === null) return null;   // `null` : pas répondu
    return Profil().isolationsAAjouter(p, Reco().isolationsProposees(profilPourReco(p), { aujourdhui: new Date() }));
  }
  function reponsesInitiales(profil, contexte) {
    var p = profil || {}, c = contexte || {};
    var nul = function (v) { return v === undefined ? null : v; };
    return Object.assign({
      historique: nul(p.historique_declare),
      anciennete: nul(p.anciennete),
      debutantFin: nul(p.debutant_fin),       // lu avec `anciennete` (`Reco.profilDesReponses`), jamais écrit par un écran
      depuis: depuisDe(p),
      notees: noteesDe(p),
      enCeMoment: (Profil().enCeMomentDe(p) || {}).r || null,
      seances: nul(p.seances_par_semaine),
      duree: nul(p.duree_seance_min),
      sexe: nul(p.sexe),
      naissance: nul(p.date_naissance),
      taille: nul(p.taille_cm),
      poids: nul(c.poids),
      objectif: nul(p.objectif),
      entretien: Profil().objectifsDe(p),     // 225 — les objectifs en entretien déjà écrits (`[]` : aucun)
      // 195 — le départ déjà écrit (`depart_calisthenie`) : un chiffre par champ, `null` = pas dit.
      dep_tractions: departDe(p, 'tractions'), dep_pompes: departDe(p, 'pompes'), dep_dips: departDe(p, 'dips'),
      dep_pistol: departDe(p, 'pistol'),
      phase: phaseSaisie(p),
      priorites: Profil().choixRepondu(p),
      temps: nul(p.temps_reponse),
      materiel: nul(p.materiel),
      // 190 — le plus petit disque (kg par côté) et la barre de traction (`true`, `false`), `null` : pas dit / « Je ne sais pas ».
      // 205 — la salle telle que déclarée (l'ancien disque, les disques absents, la barre) : le brouillon du Profil, jamais une copie.
      plusPetitDisque: Profil().brouillonSalle(p).plus_petit_disque,
      disquesAbsents: Profil().brouillonSalle(p).disques_absents,
      barreKg: Profil().brouillonSalle(p).barre_kg,
      barreTraction: Profil().barreTractionDe(p),
      programme: Profil().libelleDe(Profil().PROGRAMMES, p.programme_choix) ? p.programme_choix : null,
      // 194-1 — `null` : pas répondu ; `[]` : aucune.
      raides: Profil().zonesRaidesValides(p.zones_raides),
      volume: Profil().volumeDe(p),   // 13/12/2026 : `null` = pas répondu
      isolations: isolationsInitiales(p),   // 23/12/2026 : `null` = pas répondu ; `[]` = aucun
      supersets: Profil().choixDesSupersets(p),   // 23/12/2026 : 'oui' | 'non' | `null` = pas répondu
      coach: coachDe(p)
    }, AutreSport().brouillon(p.cartes_semaine));
  }

  // LES JOURS DE « CONSTRUIS-LE-MOI » (60-4) : 2 à 6, les bornes du générateur (jamais recopiées). Ceux que
  // la personne a déjà dits (`seances_par_semaine`, par 3b ou le Profil) d'abord, bornés ; sinon le rythme que
  // l'écran 3a lui a montré (`faits.rythme`), arrondi et borné ; sinon rien — elle choisit.
  // 01/12/2026 — la durée d'une séance, sous « Construis-le-moi » (parcours court) : un entier dans les bornes du Profil
  // (`profiles_duree_seance_bornee`). Les puces et le champ « Plus » n'en produisent pas d'autre.
  function dureeValide(n) {
    return typeof n === 'number' && Math.floor(n) === n && n >= Modele().BORNES_DE_DUREE_DE_SEANCE.min && n <= Modele().BORNES_DE_DUREE_DE_SEANCE.max;
  }
  // 15/12/2026 — l'écran du temps porte les jours AVEC la durée (maquette du 11/12), sauf pour qui garde ses séances : elles portent déjà son rythme.
  function joursAuTemps(rep) { return !(rep && rep.programme === 'deduit'); }
  function joursValides(n) {
    var G = Generateur();
    return typeof n === 'number' && Math.floor(n) === n && n >= G.JOURS_MIN && n <= G.JOURS_MAX;
  }
  function joursPrecoches(rep, faits) {
    var G = Generateur();
    var borne = function (x) { return Math.max(G.JOURS_MIN, Math.min(G.JOURS_MAX, Math.round(x))); };
    var declares = rep && Number(rep.seances);
    if (declares >= 1) return borne(declares);
    var rythme = faits && Number(faits.rythme);
    return rythme >= 1 ? borne(rythme) : null;
  }

  // 116 (audit du 16/10/2026, 03 #10) — UNE VALEUR DÉCLARÉE N'EST PAS RÉÉCRITE PAR SA PRÉ-COCHE. Le Profil permet 1 à
  // 14 séances par semaine (`profiles_rythme_borne`), le générateur en construit 2 à 6 : 7 déclarées arrivaient
  // pré-cochées à 6, et « Continuer » (ou « Voir mon programme », « Refaire ») ÉCRIVAIT 6 à la place du 7. Le brouillon
  // garde donc la marque de la pré-coche bornée (`joursBornes`) : tant que la personne ne touche pas les puces, la
  // colonne n'est pas écrite (le programme se construit sur la valeur bornée, `Generateur.bornerJours`). Une copie.
  function precocherJours(rep, faits) {
    var r = Object.assign({}, rep);
    if (joursValides(r.seances)) return r;
    var jours = joursPrecoches(r, faits);
    if (jours === null) return r;
    if (Number(r.seances) >= 1) r.joursBornes = jours;
    r.seances = jours;
    return r;
  }
  // Le nombre de séances à écrire : `undefined` (rien) quand c'est la pré-coche bornée d'une valeur déclarée.
  function seancesAEcrire(r) {
    return r.joursBornes !== undefined && r.joursBornes === r.seances ? undefined : r.seances;
  }

  // « Continuer » : actif partout, SAUF aux écrans qui ont une réponse
  // obligatoire — 2 (l'historique), 5 (l'objectif ET la phase), 8 (le chemin du
  // programme, §1.3 : « tout est facultatif sauf le chemin du programme »), les jours (« Temps », pour
  // « Construis-le-moi ») et 9 (le coach). Tout le reste est facultatif : sans réponse, rien n'est écrit.
  // `court` (l'inscription) : ce qu'un écran demande est exigé (delta du 25/12/2026) — « Ne pas le dire » et « Ne pas la donner » sont des réponses —,
  // sauf « Où tu en es » (Calisthénie) et le bloc « Sur mesure ».
  function ecranPret(id, rep, court) {
    var r = rep || {};
    if (id === ANCIENNETE) return !!r.depuis && (court || r.depuis === COMMENCE || !!r.notees);
    if (id === TOI) return !court || (!!r.sexe && (!!r.sansDate || !!r.naissance));
    if (id === SALLE) return !court || (!!r.materiel && (!demandeLaBarreDeTraction(r) || typeof r.barreTraction === 'boolean'));
    if (id === BUT) return court ? !!r.carnet || !!r.objectif : !!r.objectif && !!r.phase;
    if (id === PROGRAMME) return !!r.programme;
    if (id === TEMPS) return (!joursAuTemps(r) || joursValides(r.seances)) && (!court || dureeValide(r.duree));
    if (id === COACH) return !!r.coach;
    if (id === SPORT) return AutreSport().carteDuBrouillon(r, null, null) !== null;
    return true;   // VOLUME comprise : facultatif, sans réponse « Un bon rythme » reste le défaut de la construction
  }

  // Débutant, ou 65 ans et plus : le coach garde toutes leurs séries, leur sport n'y change rien.
  function garderSesSeries(r) {
    return Profil().estDebutant(Reco().profilDesReponses(r)) || Profil().plus65DuProfil({ date_naissance: r.naissance }, new Date()) === true;
  }

  // ── LE BANDEAU NE PARLE QUE D'UNE RÉPONSE UTILE (décision du 27/11/2026, n° 59) ──
  //
  // « Ton questionnaire n'est pas terminé » (bandeau de Saisie) et « Terminer mon questionnaire » (ligne du Profil) lisent CETTE seule
  // fonction : le questionnaire reste à achever tant que `questionnaire_fait_le` est vide ET qu'il manque une réponse NÉCESSAIRE au
  // chemin de la personne : depuis quand ; le programme, seulement si l'on
  // SAIT qu'elle n'a aucune routine (`aDesRoutines === false`, comme `ecransVisibles`) ; les jours, seulement sous « Construis-le-moi ».
  // Tout le reste est facultatif et a son défaut prudent (§1.3, §8.y) : une réponse qui manque parce qu'elle n'était pas nécessaire
  // ne ramène pas le bandeau. Le profil inconnu (colonne absente) ne dit rien, comme `Profil.questionnaireAFaire`. Aucune écriture.
  function reponseNecessaireManque(profil, aDesRoutines) {
    var r = reponsesInitiales(profil, null);
    if (!ecranPret(ANCIENNETE, r)) return true;
    if (aDesRoutines === false) {
      // La durée n'entre PAS dans le bandeau : seul l'écran l'exige (décision du 27/11/2026, n° 59, inchangée — un compte déjà
      // construit n'est pas rappelé pour une durée ; « Refaire mon programme » la redemande).
      if (!r.programme || (r.programme === 'construis' && !joursValides(r.seances))) return true;
    }
    return false;
  }
  function questionnaireAAchever(profil, aDesRoutines) {
    // 25/12/2026 — un compte passé par l'inscription en blocs a la carte de l'accueil pour ce qui reste : le bandeau se tait.
    return Profil().questionnaireAFaire(profil) && !ouEnEstLInscription(profil) && reponseNecessaireManque(profil, aDesRoutines);
  }

  // ── LE PROGRAMME CHOISI, JAMAIS CRÉÉ (décision d'Aurélien du 07/12/2026, §8.z) ──
  //
  // « Construis-le-moi » est répondu, mais l'aperçu a été fermé sans « Créer » : aucune routine active, aucune
  // `programme_construit_le` (posée à la première routine créée). Les réponses sont là, `questionnaireAAchever` se tait ;
  // c'est le PROGRAMME qui reste à finir. Le bandeau de Saisie le lit (le même bandeau, « Voir mon programme » rouvre
  // l'aperçu). Trois états, comme le reste : routines pas encore lues (`aDesRoutines` ≠ false) ou colonne absente du
  // profil → rien. « moi » et « deduit » ne sont jamais concernés. Aucune écriture.
  function programmeAFinir(profil, aDesRoutines) {
    return !!profil && profil.programme_choix === 'construis' && aDesRoutines === false &&
      Object.prototype.hasOwnProperty.call(profil, 'programme_construit_le') && !profil.programme_construit_le;
  }

  // ── Ce que chaque écran ÉCRIT ────────────────────────────────────────────
  //
  // Une écriture par écran validé ; « ‹ Retour » n'écrit rien. Les colonnes
  // passent toutes par `Profil.preparerChamps` (rien qui n'ait changé n'est
  // écrit, une valeur hors liste ne part pas). La PESÉE de l'écran « Toi » est à
  // part : elle va dans `body_weight_log`, par la file.
  //
  // « Me ménager · Normal · Me pousser » sont les rythmes du Profil, sous leurs
  // noms du Profil (Me ménager · Normal · Me pousser) — un seul langage ; « Juste un
  // carnet » est `intention = 'entretien'`, le rythme est gardé.
  function coachEnChamps(coach) {
    if (coach === 'carnet') return { intention: 'entretien' };
    if (coach === 'prudent' || coach === 'normal' || coach === 'franc') {
      return { intention: 'progresser', rythme_progression: coach };
    }
    return {};
  }

  // `contexte` : `{ pesees: lignes de body_weight_log, jour: 'AAAA-MM-JJ',
  // maintenant: Date }`. Rend `{ champs, pesee }` : les colonnes du profil à
  // écrire (un objet vide : rien à écrire) et la pesée à poser, ou `null`.
  function champsDeLEcran(id, rep, profil, contexte) {
    var r = rep || {}, c = contexte || {};
    var entrees = null, pesee = null, extra = {};
    // L'inscription : l'import est facultatif, ne pas le choisir vaut « rien de noté ailleurs ».
    if (id === ANCIENNETE) entrees = { anciennete: r.anciennete, historique_declare: r.historique || (c.court ? 'non_note' : null) };
    else if (id === TOI && c.court) {
      entrees = { sexe: r.sexe, date_naissance: r.sansDate ? undefined : r.naissance };   // ni la taille ni une pesée : l'écran ne les montre pas
      if (r.sansDate && profil && profil.date_naissance) extra.date_naissance = null;       // « Ne pas la donner » retire celle qui était donnée
    } else if (id === TOI) {
      entrees = { sexe: r.sexe, date_naissance: r.naissance, taille_cm: r.taille };
      pesee = Poids().peseeAEcrire(c.pesees, r.poids, c.jour);
    } else if (id === SEXE) {
      entrees = { sexe: r.sexe };
    } else if (id === BUT && c.court) {
      // Sans la phase (le coach la compte « maintien ») ni « Et tu veux aussi en garder ? ». « Juste un carnet » : le coach se tait, aucun but.
      entrees = c.sansIntention ? { objectif: r.objectif } : r.carnet ? coachEnChamps('carnet') : { objectif: r.objectif, intention: 'progresser' };
    } else if (id === BUT) entrees = { objectif: r.objectif, phase: r.phase, objectifs_entretien: Array.isArray(r.entretien) ? r.entretien : undefined };
    else if (id === DEPART || id === TRACTIONS) {
      entrees = { depart_calisthenie: { tractions: r.dep_tractions, pompes: r.dep_pompes, dips: r.dep_dips, pistol: r.dep_pistol } };
    }
    else if (id === PRIORITES) entrees = { priorites: r.priorites };
    else if (id === TEMPS) {
      // `duree_seance_min` : seulement si la personne l'a CHANGÉE — la médiane
      // qu'on lui montre n'est pas une réponse.
      // 60-2c : « Moins en ce moment » demande combien — la puce touchée EST la durée visée
      // (même colonne, même écriture) ; sans puce, la durée reste ce qu'elle était.
      entrees = { temps_reponse: r.temps,
                  duree_seance_min: r.temps === 'moins' && r.dureeMoins ? r.dureeMoins : r.duree };
      // L'inscription : la durée choisie est une vraie limite (« C'est mon maximum »), sinon `Moteur.cibleDuProgramme` n'aurait pas de cible.
      if (c.court || c.refaire) entrees.temps_reponse = r.temps || 'max';
      if ((c.refaire || joursAuTemps(r)) && joursValides(r.seances)) entrees.seances_par_semaine = seancesAEcrire(r);   // les jours, une seule écriture, à l'inscription comme dans « Refaire mon programme »
    } else if (id === PROGRAMME && !c.court) entrees = { programme_choix: r.programme };
    else if (id === SALLE) {
      entrees = { materiel: r.materiel, barre_traction: r.barreTraction };
      var salle = salleAEcrire(r, profil);
      if (salle !== undefined) extra.ma_salle = salle;
    } else if (id === RAIDES) entrees = Array.isArray(r.raides) ? { zones_raides: r.raides } : null;
    else if (id === RECENTE) entrees = null;   // rien en base : les séries partent au programme construit (`seriesRecentes`)
    else if (id === VOLUME) entrees = Profil().volumeDe({ volume_programme: r.volume }) ? { volume_programme: r.volume } : null;
    else if (id === SUPERSETS) entrees = r.supersets === 'oui' || r.supersets === 'non' ? { supersets: { choix: r.supersets, refus: Profil().refusDesSupersets(profil) } } : null;   // 23/12/2026 : les paires déjà séparées restent
    else if (id === ISOLATIONS) entrees = Array.isArray(r.isolations) ? { isolations_en_plus: r.isolations } : null;   // 23/12/2026 : la liste elle-même ([] = aucun)
    else if (id === COACH) entrees = coachEnChamps(r.coach);
    else if (id === RECAP) entrees = { fait: true };
    if (id === ANCIENNETE && !c.refaire && r.enCeMoment !== undefined) {
      var enCeMoment = Profil().cartesEnCeMoment(profil, r.enCeMoment, c.jour);
      if (enCeMoment !== undefined) extra.cartes_semaine = enCeMoment;
    }
    // L'inscription : le chemin du programme ne s'écrit qu'à la fin de son bloc. Fermée avant, rien ne dit qu'un programme est choisi.
    if (id === SPORT || (id === TEMPS && c.court && !c.refaire && r.sport_principal === 'oui')) {
      var cartes = (profil && profil.cartes_semaine) || {}, sport = AutreSport().carteDuBrouillon(r, cartes, c.jour);
      if (sport) { extra.cartes_semaine = Object.assign({}, cartes); extra.cartes_semaine[AutreSport().CARTE] = sport; }
    }
    if (c.finDuProgramme) entrees = Object.assign(entrees || {}, { programme_choix: aUnHistorique(c) ? r.programme : 'construis' });
    return {
      champs: Object.assign(entrees ? Profil().preparerChamps(profil, entrees, c.maintenant) : {}, extra),
      pesee: pesee
    };
  }

  // 187 (A3) — « Ajuster Ma salle » : les haltères (jusqu'à, de … en …), écrits dans `profiles.ma_salle` PAR la
  // fonction du Profil (`champsSalle`) — les barres, les élastiques déjà déclarés ne sont pas touchés. Rien quand rien
  // n'est dit, quand la salle a plusieurs tranches, ou quand la salle écrite serait la même.
  // 190 — AVEC LE PLUS PETIT DISQUE ET LA BARRE DE TRACTION (les deux lignes de `Profil.lignesMateriel`, le même éditeur que la
  // feuille « Ma salle » du Profil) : le brouillon part de la salle écrite, reçoit les trois réponses, et la salle est celle que
  // `champsSalle` normalise. « Je ne sais pas » (`null`) RETIRE la clé : si c'était la seule chose déclarée, la salle redevient
  // `NULL`. Rend `undefined` quand rien ne change (rien à écrire), sinon la salle à écrire (un objet, ou `null`).
  function salleAEcrire(r, profil) {
    var P = Profil(), b = P.brouillonSalle(profil);
    // 245 (D-H3) — `ma_salle.halteres` n'est plus ÉCRIT (personne ne le lit depuis 163) ; ce qui est déjà en base n'est pas effacé.
    var m = materielDe(r);
    b.plus_petit_disque = m.plus_petit_disque;
    b.disques_absents = m.disques_absents;
    b.barre_kg = m.barre_kg;
    b.barre_traction = typeof r.barreTraction === 'boolean' ? r.barreTraction : null;
    var champs = P.champsSalle(b);
    if (!champs) return undefined;
    var avant = P.salleDe(profil);
    return JSON.stringify(avant) === JSON.stringify(champs.ma_salle) ? undefined : champs.ma_salle;
  }

  // Ce qui vient d'être ÉCRIT est la durée visée : le brouillon la rejoint (60-2c). « Moins en ce moment »
  // l'écrit depuis `dureeMoins`, que `rep.duree` ne connaît pas — sans cela, « Retour » puis une autre
  // réponse montrerait l'habituelle (ou l'ancienne durée) pendant que la base garde la puce, et la
  // prochaine écriture la remplacerait en silence. Une COPIE, comme `appliquerChoix`.
  function apresEcriture(rep, champs) {
    var r = Object.assign({}, rep);
    var d = champs ? champs.duree_seance_min : undefined;
    if (d !== undefined && d !== null) r.duree = d;
    return r;
  }

  // Un choix touché, appliqué aux réponses en cours (une COPIE) : les noms de
  // réponse que l'écran connaît, et rien d'autre — un geste qui vise une clé
  // inconnue est sans effet.
  var CHOIX = ['depuis', 'notees', 'seances', 'duree', 'dureeMoins', 'sexe', 'objectif', 'phase',
               'temps', 'programme', 'volume', 'coach', 'salleOuverte', 'dep_pistol', 'supersets', 'affiner', 'sport_principal', 'as_zone'];

  function appliquerChoix(rep, cle, valeur) {
    var r = Object.assign({}, rep);
    if (cle === 'priorites') r.priorites = valeur;   // la liste telle que l'écran « Ma priorité » la rend
    else if (cle === 'sansDate') { r.sansDate = !r.sansDate; if (r.sansDate) r.naissance = null; }
    else if (cle === 'carnet') r.carnet = true;
    else if (cle === 'importer') { r.notees = r.notees === NOTEES_IMPORT ? NOTEES_NON : NOTEES_IMPORT; synchroniserAnciennete(r); }
    else if (cle === 'entretien') r.entretien = Profil().basculerEntretien(r.entretien, valeur, r.objectif);   // 225
    else if (cle === 'raide') r.raides = Profil().basculerZoneRaide(r.raides, valeur);
    else if (cle === 'isolation') r.isolations = Profil().basculerIsolation(r.isolations, valeur, Reco() ? Reco().isolationsProposees(Reco().profilDesReponses(r), { aujourdhui: new Date() }) : []);   // 23/12/2026
    else if (cle === 'duree') {
      // 137 — « Plus » ne porte pas de durée : elle ouvre le champ des minutes. Une durée déjà au-delà des
      // puces est gardée ; sinon rien n'est en réponse tant que la personne n'a pas tapé ses minutes.
      if (valeur === 'plus') {
        r.dureePlus = true;
        if (!(typeof r.duree === 'number' && r.duree >= DUREE_PLUS_MIN)) r.duree = null;
      } else { r.duree = valeur; r.dureePlus = false; }
    } else if (cle === 'notees' && valeur !== NOTEES_IMPORT && valeur !== NOTEES_NON) {
      // 243 — seules deux réponses existent (« Hevy ou Strong », « Non ») ; toute autre valeur est sans effet.
      return r;
    } else if (cle === 'disques' || cle === 'barre_kg' || cle === 'barre_traction') {
      // 190 — les deux lignes de Ma salle : le geste du Profil (`poserReglageMateriel`), sur les réponses en cours.
      var b = Profil().poserReglageMateriel(materielDe(r), cle, valeur);
      r.plusPetitDisque = b.plus_petit_disque;
      r.disquesAbsents = b.disques_absents;
      r.barreKg = b.barre_kg;
      r.barreTraction = b.barre_traction;
    } else if (cle === 'materiel') {
      if (Profil().changeDeLieu(r.materiel, valeur)) r.barreTraction = null;   // la réponse était celle de l'autre lieu
      r.materiel = valeur;
    } else if (cle === 'as_sport') { r.as_sport = valeur; r.as_zone = null; r.as_changer = false; }
    else if (cle === 'as_jour') { r.as_jours = AutreSport().basculerJour(r.as_jours, valeur); if (r.as_jours.length < 2 || r.as_jours.indexOf(r.as_gros) < 0) r.as_gros = null; }   // son plus gros jour est un de ses jours fixes
    else if (cle === 'as_gros') r.as_gros = AutreSport().basculerLeGrosJour(r.as_gros, valeur);
    else if (cle === 'as_changer') r.as_changer = true;
    else if (cle === 'enCeMoment') r.enCeMoment = r.enCeMoment === valeur ? null : valeur;   // facultative : la même puce, retouchée, la retire
    else if (CHOIX.indexOf(cle) >= 0) {
      r[cle] = valeur;
      if (cle === 'objectif') { r.carnet = false; r.entretien = Profil().entretienValide(r.entretien, valeur); }   // 225 — un principal ne s'entretient pas
      if (cle === 'depuis' || cle === 'notees') synchroniserAnciennete(r);
      if (cle === 'seances') delete r.joursBornes;   // 116 — une puce touchée : la valeur est une réponse
    }
    return r;
  }

  // Un champ tapé (la date de naissance, la taille, le poids) lu en nombre. `lireNombre` est
  // passée (le lecteur unique des nombres tapés, `modele.js`, vit chez l'écran) ;
  // `aujourdhui` borne la date. Rend `{ valeur, erreur }` : un champ vide n'est
  // pas une erreur (tout est facultatif), un nombre hors bornes n'est pas une
  // réponse — la phrase le dit, et la valeur reste `null`. Les bornes sont celles
  // du Profil et de la base, jamais d'autres.
  // Un autre sport tapé : ce qui était dit du premier (ce qu'il fatigue) ne vaut plus.
  function apresSaisie(rep, cle) { return cle === 'as_nom' ? Object.assign({}, rep, { as_zone: null, as_changer: false }) : rep; }
  function lireChamp(cle, texte, lireNombre, aujourdhui) {
    var t = String(texte === null || texte === undefined ? '' : texte).trim();
    if (t === '') return { valeur: null, erreur: null };
    if (cle === 'as_nom') return { valeur: AutreSport().nomPropre(t) || null, erreur: null };
    var n = lireNombre(t);
    var P = Profil();
    var rec = /^rec_(sq|co|so|mi)_(kg|reps)$/.exec(cle);
    if (rec) {
      if (rec[2] === 'kg') {
        var kg = n !== null && n > 0 && n <= RECENTE_KG_MAX ? Math.round(n * 100) / 100 : null;
        return { valeur: kg, erreur: kg === null ? 'Une charge entre 0 et ' + Modele().kgTexte(RECENTE_KG_MAX) + '.' : null };
      }
      var reps = n !== null && Math.floor(n) === n && n >= 1 && n <= RECENTE_REPS_MAX ? n : null;
      return { valeur: reps, erreur: reps === null ? 'Un nombre de reps entre 1 et ' + RECENTE_REPS_MAX + '.' : null };
    }
    var dep = /^dep_(tractions|pompes|dips)$/.exec(cle);
    if (dep) {
      var bm = { tractions: 100, pompes: 300, dips: 100 }[dep[1]];
      var dv = n !== null && Math.floor(n) === n && n >= 0 && n <= bm ? n : null;
      return { valeur: dv, erreur: dv === null ? 'Un nombre entre 0 et ' + bm + '.' : null };
    }
    if (cle === 'naissance') {
      // Les trois cases de l'inscription, pas encore toutes remplies : ni une réponse, ni une erreur.
      if (/^\d{0,4}-\d{0,2}-\d{0,2}$/.test(t) && !/^\d{4}-\d{2}-\d{2}$/.test(t)) return { valeur: null, erreur: null };
      // La date COMPLÈTE (le champ date rend AAAA-MM-JJ) : la même validation que la feuille du Profil, jamais un jour inventé.
      return { valeur: P.naissanceValide(t, aujourdhui), erreur: P.refusDeNaissance(t, aujourdhui) };
    }
    if (cle === 'taille') {
      var taille = n === null ? null : P.tailleValide(n);
      return { valeur: taille, erreur: taille === null ? 'Une taille entre ' + P.TAILLE_MIN + ' et ' + P.TAILLE_MAX + ' cm.' : null };
    }
    if (cle === 'duree') {
      // 137 — « Plus » : de 95 min à la borne de la base. Hors bornes : la phrase, rien n'est écrit.
      var duree = n !== null && Math.floor(n) === n && n >= DUREE_PLUS_MIN && n <= Modele().BORNES_DE_DUREE_DE_SEANCE.max ? n : null;
      return { valeur: duree, erreur: duree === null
        ? 'Une durée entre ' + DUREE_PLUS_MIN + ' et ' + Modele().BORNES_DE_DUREE_DE_SEANCE.max + ' min.' : null };
    }
    if (cle === 'poids') {
      var W = Poids();
      var poids = n === null ? null : W.poidsValide(n);
      return { valeur: poids, erreur: poids === null ? 'Un poids entre ' + W.POIDS_MIN + ' et ' + Modele().kgTexte(W.POIDS_MAX) + '.' : null };
    }
    return { valeur: null, erreur: null };
  }

  // ── Les chiffres montrés ─────────────────────────────────────────────────

  function en(n, unite) { return n + INSECABLE + unite; }

  // Les séances (« 164 séances · depuis mai 2025 »), le rythme, la durée
  // habituelle, les maximums aux barres, les autres activités : ce que dit
  // `faits.ceQueJeSais`, mis en mots. Une ligne dont le fait manque n'existe pas.
  // Les barres et leur nom court : écrits une fois, dans `THModele` (124, audit du 16/10/2026, 06 #16).
  var BARRES = racine.THModele.BARRES_DE_CE_QUE_JE_SAIS;
  var NOMS_DES_BARRES = racine.THModele.NOM_DE_BARRE;


  function lignesDeCeQueJeSais(f) {
    var lignes = [];
    if (!f) return lignes;
    var depuis = f.depuis ? Modele().moisAnnee(f.depuis) : '';
    lignes.push({ libelle: 'Historique',
      valeur: f.seances + (f.seances > 1 ? ' séances' : ' séance') + (depuis ? ' · depuis ' + depuis : '') });
    if (f.rythme) lignes.push({ libelle: 'Rythme habituel', valeur: 'environ ' + f.rythme + ' par semaine' });
    if (f.dureeMin) lignes.push({ libelle: 'Durée habituelle', valeur: '≈' + INSECABLE + en(f.dureeMin, 'min') });
    if (f.maximums && f.maximums.length) {
      lignes.push({
        libelle: Modele().majuscule(f.maximums.map(function (m) { return NOMS_DES_BARRES[m.slug] || m.slug; }).join(' · ')),
        valeur: Modele().kgListe(f.maximums.map(function (m) { return m.charge; }))
      });
    }
    if (f.autres && f.autres.length) lignes.push({ libelle: 'Autres activités', valeur: f.autres.join(', ') });
    return lignes;
  }

  // Deux durées, qu'il ne faut pas confondre (relevé de la relecture du 07/10) :
  //   · l'HABITUELLE — la médiane des séances (`faits.dureeMin`) : un FAIT, celui du
  //     titre « Tes séances durent environ 75 min. » ; la personne ne le corrige pas ;
  //   · la VISÉE — `duree_seance_min` : ce que la ligne « Durée visée » montre, ce que
  //     la feuille coche, ce que le récapitulatif dit. La réponse de la personne
  //     (ou celle déjà en base) d'abord, sinon l'habituelle. Montrer l'habituelle
  //     par-dessus une réponse faisait dire « 75 min » à l'écran pendant que la
  //     base écrivait 60.
  // `null` : on la lui demande.
  function dureeHabituelle(faits) {
    return faits && faits.dureeMin ? faits.dureeMin : null;
  }
  function dureeMontree(rep, faits) {
    if (rep && rep.duree) return rep.duree;
    return dureeHabituelle(faits);
  }

  // ── Les textes et la forme de chaque écran ───────────────────────────────
  //
  // `etat` : `{ rep, faits, profil, aDesSeances, textes, erreurs }`. `textes` :
  // ce qui est TAPÉ dans les champs (le brouillon des chiffres est un nombre, le
  // champ garde le texte). `erreurs` : `{ champ: phrase }`.
  // 137 (audit du 16/10, 03 #11 ; décision du 22/10) — « PLUS » NE VAUT PLUS 120 : choisie, elle demande COMBIEN,
  // juste dessous (un champ de 95 à `Profil.DUREE_MAX`, la borne de la base). 120 min aurait été inventé. Sans
  // minutes tapées, « Plus » n'écrit rien pour la durée.
  var DUREE_PLUS_MIN = 95;
  // Les durées sont celles de « Moins en ce moment » (`Profil.DUREES_DE_MOINS`) : une liste, un endroit.
  function pucesDeDuree() {
    return Profil().DUREES_DE_MOINS.map(function (n) {
      return { cle: n, libelle: n + ' min' };
    }).concat([{ cle: 'plus', libelle: 'Plus' }]);
  }

  // « Plus » est choisie quand la personne l'a touchée, ou quand la durée en réponse est déjà au-delà des puces.
  function plusChoisie(rep) {
    return !!(rep && (rep.dureePlus || (typeof rep.duree === 'number' && rep.duree >= DUREE_PLUS_MIN)));
  }

  // Les puces de la durée, et — « Plus » choisie — « Combien de minutes ? » juste dessous (un bloc `champs`).
  function blocsDeLaDuree(etat, titre) {
    var rep = etat.rep, erreurs = etat.erreurs || {};
    var plus = plusChoisie(rep);
    var blocs = [{ type: 'puces', cle: 'duree', titre: titre, valeur: plus ? 'plus' : rep.duree, options: pucesDeDuree() }];
    if (plus) {
      blocs.push({ type: 'champs', champs: [
        { cle: 'duree', libelle: 'Combien de minutes ?', unite: 'min', mode: 'numeric',
          valeur: texteDe(etat, 'duree', typeof rep.duree === 'number' && rep.duree >= DUREE_PLUS_MIN ? rep.duree : null),
          erreur: erreurs.duree || null, aide: null }
      ] });
    }
    return blocs;
  }

  var SOUS_NOTEES = {
    import: 'J’importe ton fichier ici : je connaîtrai tes charges dès la première séance.'
  };
  var DEPUIS = [
    { cle: COMMENCE, libelle: 'Je commence' },
    { cle: 'moins_1_an', libelle: 'Moins d’un an' },
    { cle: '1_a_3_ans', libelle: '1 à 3 ans' },
    { cle: '3_a_5_ans', libelle: '3 à 5 ans' },
    { cle: 'plus_5_ans', libelle: 'Plus de 5 ans' }
  ];
  var SOUS_TEMPS = {
    moins: 'Je te proposerai des séances plus courtes',
    varie: 'Je te montrerai la durée des longues séances'
  };
  var SOUS_PHASE = { maintien: 'Je ne change rien à ton programme', inconnue: 'Je compte comme maintien' };
  // 23/12/2026 (T02 Q43/44 et Q6 B, 16/12) — la phrase de la phase choisie : aucune nutrition, aucune promesse de kilos.
  var VOIX_PHASE = {
    seche: 'Si tu perds du gras, ta muscu aide à garder ton muscle.',
    maintien: 'Recomposition : prendre du muscle et perdre du gras, à peu près au même poids. Ça arrive surtout quand on débute ou qu\u2019on reprend. ' +
      'Ça se compte en mois, et plus lentement avec les années.'
  };
  // L'écran 8 : les sous-lignes de la maquette v4, ce que le code fait de la réponse.
  var SOUS_PROGRAMME = {
    deduit: 'Je retrouve tes séances qui reviennent et j’en fais tes routines',
    moi: 'L’éditeur de routines, à ton rythme',
    construis: 'Quelques questions, et je te propose des séances toutes prêtes'
  };
  // 18/12/2026 — LA RECO DU COACH SUR UN CHOIX (règle d'Aurélien) : la vue de `THReco` pour les réponses en cours, ou `null` (aucune source lue pour ce profil).
  // Elle se relit à chaque dessin : changer l'objectif ou l'ancienneté change la reco des écrans suivants. L'écran ne calcule rien.
  function recoDe(choix, rep, choisi) {
    if (!Reco()) return null;
    return Reco().vue(choix, Reco().profilDesReponses(rep), choisi === undefined ? null : choisi, { aujourdhui: new Date() });
  }

  function avecSous(liste, sous) {
    return liste.map(function (o) {
      var x = { cle: o.cle, libelle: o.libelle };
      if (sous[o.cle]) x.sous = sous[o.cle];
      return x;
    });
  }

  // Ce que le champ affiche : ce qui y est TAPÉ, sinon la valeur déjà connue.
  // `decimal` : le poids (« 84,5 ») passe par le formateur unique des nombres.
  function texteDe(etat, cle, nombre, decimal) {
    var t = etat.textes && etat.textes[cle];
    if (t !== undefined && t !== null) return t;
    if (nombre === null || nombre === undefined) return '';
    return decimal ? Modele().nombreSigne(nombre) : String(nombre);
  }

  // Cet écran se quitte-t-il par l'import ? À l'ancienneté, pour qui ne commence pas ; à « Toi », le dernier écran de « Juste un carnet ».
  function versLImport(id, rep) {
    var r = rep || {};
    return r.notees === NOTEES_IMPORT && (id === ANCIENNETE ? r.depuis !== COMMENCE : id === TOI && !!r.carnet);
  }

  function ecranAnciennete(etat) {
    var rep = etat.rep;
    if (etat.court || etat.refaire) {
      var suite = etat.refaire || !rep.depuis || rep.depuis === COMMENCE ? [] : [{ type: 'options', cle: 'importer', titre: 'Facultatif', valeur: rep.notees === NOTEES_IMPORT,
        options: [{ cle: true, libelle: Modele().IMPORTER_MES_SEANCES, sous: 'Tes charges sont connues dès la première séance.' }] }];
      return {
        id: ANCIENNETE, etape: 'Ton programme', titre: 'Tu t’entraînes depuis combien de temps ?', voix: 'Ça règle la taille de tes montées de charge.',
        blocs: [{ type: 'puces', cle: 'depuis', valeur: rep.depuis,
                  options: DEPUIS.map(function (o) { return { cle: o.cle, libelle: o.cle === COMMENCE ? 'Je commence' : o.libelle }; }) }].concat(blocEnCeMoment(etat), suite)
      };
    }
    var blocs = [{ type: 'puces', cle: 'depuis', valeur: rep.depuis, options: DEPUIS }].concat(blocEnCeMoment(etat));
    if (rep.depuis && rep.depuis !== COMMENCE) {
      blocs.push({ type: 'options', cle: 'notees', titre: 'Tes séances sont notées quelque part ?', valeur: rep.notees,
        options: [
          { cle: NOTEES_IMPORT, libelle: 'Oui, dans Hevy ou Strong', sous: SOUS_NOTEES.import },
          { cle: NOTEES_NON, libelle: 'Non' }
        ] });
    }
    // Lot 5, n° 4 (26/11/2026) : la voix de l'ancien écran « Bienvenue » est celle de la première question, avec sa note.
    blocs.push({ type: 'note', texte: 'Presque tout se change ensuite, dans ton Profil ou en refaisant ton programme.' });
    return {
      id: ANCIENNETE, etape: 'Tes données',
      titre: 'Tu t’entraînes depuis combien de temps ?',
      voix: 'Je te propose la charge de chaque série et je te dis pourquoi. Tu décides toujours.',
      blocs: blocs
    };
  }

  function ecranSait(etat) {
    return {
      id: SAIT, etape: 'Tes données',
      titre: 'Voici ce que tes séances me disent.',
      voix: null,
      blocs: [{ type: 'faits', lignes: lignesDeCeQueJeSais(etat.faits) }]
    };
  }


  // ── 187 (A3) — « Où tu t'entraînes ? » ────────────────────────────────────────
  // Chaque salle avec sa sous-ligne, reprise du Profil (`MATERIELS`). « Ajuster Ma salle », replié, donne les crans
  // des haltères, le plus petit disque et la barre de traction (190, v2_119 : `profiles.ma_salle`, écrit par `Profil.champsSalle`).
  function phraseDeLaSalle(rep) {
    var dit = [];
    // 190 — ce qui est réglé, tel quel (le même résumé que le Profil).
    var materiel = Profil().resumeSalle({ ma_salle: materielDe(rep) });
    if (materiel) dit.push(materiel);
    return dit.length ? dit.join('. ') + '.' : 'Rien de réglé : je pars de disques de 1,25 kg.';
  }
  // 205 — les réponses du matériel, au format de la salle du profil (ce que lisent `lignesMateriel`, `resumeSalle`, le moteur).
  function materielDe(r) {
    return { plus_petit_disque: typeof r.plusPetitDisque === 'number' ? r.plusPetitDisque : null,
             disques_absents: Array.isArray(r.disquesAbsents) ? r.disquesAbsents : null,
             barre_kg: typeof r.barreKg === 'number' ? r.barreKg : null,
             barre_traction: typeof r.barreTraction === 'boolean' ? r.barreTraction : null };
  }
  // 30/12/2026 (maquette validée) — hors d'une salle, le programme dépend de la barre de traction (`Generateur.faisable`) : l'inscription la demande avec le lieu, et la réponse est exigée.
  // Sans réponse, le coach la supposait absente à « Maison, minimum » et présente ailleurs.
  function demandeLaBarreDeTraction(rep) { return !!rep.materiel && !Profil().enSalle(rep.materiel); }
  function questionDeLaBarre(rep) {
    var l = Profil().lignesMateriel(materielDe(rep)).filter(function (x) { return x.cle === 'barre_traction'; })[0];
    return { type: 'puces', cle: l.cle, titre: 'Une barre de traction, chez toi ou dehors\u00a0?', valeur: l.valeur,
             options: l.options.filter(function (o) { return o.cle === 'oui' || o.cle === 'non'; }) };
  }
  function ecranSalle(etat) {
    var rep = etat.rep;
    var salles = { type: 'options', cle: 'materiel', valeur: rep.materiel, options: Profil().MATERIELS.map(function (m) { return { cle: m.cle, libelle: m.libelle, sous: m.sous }; }) };
    // « Refaire mon programme » la redemande à qui ne l'a jamais dite (`etat.refaire`) : le même écran, sans les réglages fins, qui sont dans « Ma salle ».
    if (etat.court || etat.refaire) {
      return { id: SALLE, etape: 'Ton programme', titre: 'Où tu t’entraînes ?', blocs: demandeLaBarreDeTraction(rep) ? [salles, questionDeLaBarre(rep)] : [salles],
               voix: etat.court ? 'Avec ça et tes jours, je te prépare des séances toutes prêtes.' : 'Ça choisit les exercices que je te propose.' };
    }
    var ajuster = [];
    ajuster.push({ type: 'note', texte: 'Aux haltères, tu notes le poids des deux ensemble.' });
    // 190 — le plus petit disque et la barre de traction : les lignes de `Profil.lignesMateriel`, comme dans « Ma salle ».
    Profil().lignesMateriel(materielDe(rep)).forEach(function (l) {
      ajuster.push({ type: 'puces', cle: l.cle, titre: l.titre, valeur: l.valeur, multiple: l.multiple, valeurs: l.valeurs, absence: l.absence, options: l.options });
      ajuster.push({ type: 'note', texte: l.aide });
    });
    return {
      id: SALLE, etape: 'Ta salle',
      titre: 'Où tu t’entraînes ?',
      voix: null,
      blocs: [
        salles,
        { type: 'replie', cle: 'salleOuverte', libelle: 'Ajuster Ma salle', ouvert: !!rep.salleOuverte,
          resume: phraseDeLaSalle(rep), blocs: ajuster }
      ]
    };
  }

  // ── 194-1 — « Des zones raides ? », facultative ──────────────────────────────────────────────────────────────
  function ecranRaides(etat) {
    var rep = etat.rep;
    var zones = Profil().ZONES_RAIDES.concat([{ cle: 'aucune', libelle: 'Aucune' }]);
    var choisies = Array.isArray(rep.raides) ? (rep.raides.length ? rep.raides : ['aucune']) : [];
    return {
      id: RAIDES, etape: 'Ton corps \u00b7 facultatif',
      titre: 'Des zones raides ?',
      voix: 'Celles où tu manques d\u2019amplitude. Je t\u2019ajoute un bloc court en fin de séance pour elles\u00a0; ' + racine.THModele.enLettres(Moteur().MOBILITE_ZONES_MAX, 'f') + ' zones au plus.',
      blocs: [{ type: 'puces', cle: 'raide', multiple: true, valeurs: choisies, options: zones }]
    };
  }

  // ── 187 (A5) — « Une série récente ? », facultative ───────────────────────────
  // Une série, pas un « max » : charge × reps, pour chacune des quatre barres. Elle devient la charge de départ de la
  // barre (`charge_cible_kg`, MOTEUR §9.21) ; sans elle, la première séance la trouve avec la personne (§9.21, calage).
  var RECENTES = [
    { cle: 'sq', slug: 'squat_barre', nom: 'Squat' },
    { cle: 'co', slug: 'developpe_couche_barre', nom: 'Couché' },
    { cle: 'so', slug: 'souleve_de_terre_barre', nom: 'Soulevé' },
    { cle: 'mi', slug: 'developpe_militaire_barre', nom: 'Militaire' }
  ];
  var RECENTE_KG_MAX = 600, RECENTE_REPS_MAX = 30;
  // Les séries données EN ENTIER (charge ET reps), dans l'ordre des barres : `[{ slug, nom, kg, reps }]`.
  // `depart` : la charge de départ de la barre — la charge de la série récente, ramenée au cran de la barre en dessous
  // (le pas de la barre, `Moteur.pasDeLaBarre` : 2,5 kg sans disque déclaré ; jamais au-dessus de ce que la personne a fait). Ni 1RM estimé, ni pourcentage, ni poids du corps : une série
  // faite, rien de deviné. Dès la première série validée, le coach décide seul (MOTEUR §9.21).
  // 190 — le cran de la barre est celui du moteur, jamais une valeur écrite ici : `plusPetitDisque` (kg par côté) est la réponse
  // en cours de l'écran « Où tu t'entraînes ? », pas encore forcément écrite en base.
  function departDeLaSerie(kg, plusPetitDisque) {
    var pas = Moteur().pasDeLaBarre(plusPetitDisque);
    return Math.round(Math.floor(kg / pas + 1e-9) * pas * 100) / 100;
  }
  function seriesRecentes(rep) {
    var r = rep || {};
    if (r.enCeMoment === 'non') return [];   // tapées avant de dire « en pause » : une charge d'avant la pause ne sert plus de départ
    return RECENTES.filter(function (x) { return r['rec_' + x.cle + '_kg'] > 0 && r['rec_' + x.cle + '_reps'] >= 1; })
      .map(function (x) {
        return { slug: x.slug, nom: x.nom, kg: r['rec_' + x.cle + '_kg'], reps: r['rec_' + x.cle + '_reps'],
                 depart: departDeLaSerie(r['rec_' + x.cle + '_kg'], Moteur().plusPetitDisquePresent(materielDe(r))) };
      });
  }
  function ecranRecente(etat) {
    var rep = etat.rep, erreurs = etat.erreurs || {};
    var champs = [];
    RECENTES.forEach(function (x) {
      champs.push({ cle: 'rec_' + x.cle + '_kg', libelle: x.nom, unite: 'kg', mode: 'decimal',
        valeur: texteDe(etat, 'rec_' + x.cle + '_kg', rep['rec_' + x.cle + '_kg'] || null, true),
        erreur: erreurs['rec_' + x.cle + '_kg'] || null, aide: null });
      champs.push({ cle: 'rec_' + x.cle + '_reps', libelle: x.nom + ', reps', unite: 'reps', mode: 'numeric',
        valeur: texteDe(etat, 'rec_' + x.cle + '_reps', rep['rec_' + x.cle + '_reps'] || null),
        erreur: erreurs['rec_' + x.cle + '_reps'] || null, aide: null });
    });
    return {
      id: RECENTE, etape: 'Ta force · facultatif',
      titre: 'Une série récente ?',
      voix: 'Si tu t’en souviens, ta première séance aura de vraies charges. Sinon, on les trouve ensemble.',
      blocs: [{ type: 'champs', champs: champs }]
    };
  }

  var AIDE_NAISSANCE = 'Elle règle la prudence de tes montées de charge, jamais ta charge de départ.';
  function ecranToi(etat) {
    var rep = etat.rep, erreurs = etat.erreurs || {};
    if (etat.court) {
      return {
        id: TOI, titre: 'Toi', voix: 'Homme ou femme change tes dessins, ton bilan de l’année et tes repères. Jamais tes charges.',
        blocs: [
          { type: 'puces', cle: 'sexe', titre: 'Tu es', valeur: rep.sexe,
            options: Profil().SEXES.map(function (x) { return { cle: x.cle, libelle: x.cle === 'non_precise' ? 'Ne pas le dire' : x.libelle }; }) },
          { type: 'note', titre: 'Date de naissance', texte: rep.carnet ? 'Elle reste dans ton Profil, pour le jour où tu allumes le coach.'
              : 'À partir de ' + Moteur().PRUDENCE.agePlafondBas + ' ans, tes charges montent plus prudemment.' }
        ].concat(rep.sansDate ? [] : [{ type: 'date', cle: 'naissance', valeur: texteDe(etat, 'naissance', rep.naissance), erreur: erreurs.naissance || null }],
          [{ type: 'puces', cle: 'sansDate', valeur: rep.sansDate || null, options: [{ cle: true, libelle: 'Ne pas la donner' }] }],
          // « Juste un carnet » s'arrête ici : sans cette case, l'import ne se voyait jamais à l'inscription (27/12/2026).
          rep.carnet ? [{ type: 'options', cle: 'importer', titre: 'Facultatif', valeur: rep.notees === NOTEES_IMPORT,
            options: [{ cle: true, libelle: Modele().IMPORTER_MES_SEANCES, sous: 'Tes séances d’avant sont là dès le premier jour.' }] }] : [])
      };
    }
    return {
      id: TOI, etape: 'Toi · facultatif',
      titre: 'Qui es-tu ?',
      // L39 (24/12/2026) — dit seulement si quelque chose est rempli : un compte neuf arrive ici sans avoir rien donné.
      voix: [rep.sexe, rep.naissance, rep.taille, rep.poids].some(function (v) { return v !== null && v !== undefined && v !== ''; })
        ? 'Ce que tu m’as déjà donné est rempli : vérifie seulement.' : null,
      blocs: [
        { type: 'puces', cle: 'sexe', valeur: rep.sexe, options: Profil().SEXES },
        { type: 'champs', champs: [
          { cle: 'naissance', libelle: 'Date de naissance', unite: null, mode: 'date',
            valeur: texteDe(etat, 'naissance', rep.naissance), erreur: erreurs.naissance || null,
            // 116 (audit du 16/10/2026, 03 #9), puis 191 (30/10/2026) : la date a un lecteur — la prudence de montée
            // (`THMoteur.prudenceDeMontee`, QUESTIONNAIRE §1.3). Elle ne change JAMAIS la charge de départ : la phrase le dit.
            aide: AIDE_NAISSANCE },
          { cle: 'taille', libelle: 'Taille', unite: 'cm', mode: 'numeric',
            valeur: texteDe(etat, 'taille', rep.taille), erreur: erreurs.taille || null,
            aide: 'Je ne m’en sers pas pour l’instant.' },
          { cle: 'poids', libelle: 'Poids', unite: 'kg', mode: 'decimal',
            valeur: texteDe(etat, 'poids', rep.poids, true), erreur: erreurs.poids || null,
            aide: 'Tractions, dips et pompes, et ta force rapportée à ton poids.' }
        ] }
      ]
    };
  }

  function ecranBut(etat) {
    var rep = etat.rep;
    if (etat.court || etat.refaire) {
      return {
        id: BUT, etape: 'Ton programme', titre: 'Tu viens pour quoi ?',
        voix: etat.court ? 'Je te propose la charge de chaque série et je te dis pourquoi. Tu décides toujours.' : 'Ton but choisit tes exercices et tes reps.',
        blocs: [{ type: 'options', cle: 'objectif', valeur: rep.carnet ? null : rep.objectif, options: Profil().optionsDesButs() }]
      };
    }
    return {
      id: BUT, etape: 'Ton but',
      titre: 'Ton objectif principal ?',
      voix: VOIX_PHASE[rep.phase] || null,
      blocs: [
        { type: 'options', cle: 'objectif', valeur: rep.objectif, options: Profil().optionsDesButs() },
        // 225 — « Et tu veux garder… ? » : jusqu'à trois objectifs en entretien, facultatif ; aucune série de plus au programme (25/12/2026).
        { type: 'puces', cle: 'entretien', titre: 'Et tu veux aussi en garder ? Facultatif, trois au plus. Ton programme suit ton but principal.', multiple: true,
          valeurs: Profil().entretienValide(rep.entretien, rep.objectif), options: Profil().optionsEntretien({ objectif: rep.objectif }) },
        { type: 'options', cle: 'phase', titre: 'Ta phase en ce moment ?',
          valeur: rep.phase, options: avecSous(Profil().PHASES, SOUS_PHASE) }
      ]
    };
  }

  // 195 — « Où tu en es » : quatre chiffres, pas une séance de test. Un champ laissé vide : le coach part d'une
  // marche prudente et ajuste en deux séances. Les marches de départ se lisent sur la table du générateur, jamais ici.
  var PISTOL = [{ cle: true, libelle: 'Oui' }, { cle: false, libelle: 'Non' }];
  function champDeDepart(etat, cle, libelle) {
    return { cle: cle, libelle: libelle, unite: 'reps', mode: 'numeric', valeur: texteDe(etat, cle, etat.rep[cle]),
             erreur: (etat.erreurs || {})[cle] || null, aide: null };
  }
  // 23/12/2026 — la même réponse que « Où tu en es » (`depart_calisthenie.tractions`), posée seule aux autres buts.
  function ecranTractions(etat) {
    return {
      id: TRACTIONS, etape: 'Ton programme · facultatif',
      titre: 'Combien de tractions fais-tu d’affilée ?',
      voix: 'Des tractions complètes : bras tendus en bas, menton au-dessus de la barre. Zéro est une réponse comme une autre. ' +
        'Si tu n’en tiens pas encore assez, je pars d’un tirage à la poulie et de tractions avec une aide que tu règles. Sans réponse, je ne mets pas de tractions d’office.',
      blocs: [{ type: 'champs', champs: [champDeDepart(etat, 'dep_tractions', 'Tractions strictes, d’affilée')] }]
    };
  }
  function ecranDepart(etat) {
    var rep = etat.rep;
    var champ = function (cle, libelle) { return champDeDepart(etat, cle, libelle); };
    var marches = Generateur().departDeCalisthenie({ tractions: rep.dep_tractions, pompes: rep.dep_pompes, dips: rep.dep_dips, pistol: rep.dep_pistol },
      { qui: Profil().quiPourLeCoach(Reco().profilDesReponses(rep)), debutant: Profil().estDebutant(Reco().profilDesReponses(rep)),
        ok: function (s) { var e = Profil().equipementsDe(rep.materiel), f = etat.catalogue && etat.catalogue[s]; return !f || e === null || e.indexOf(f.equipement) >= 0; } });
    var nom = function (s) { return (etat.catalogue && etat.catalogue[s] && etat.catalogue[s].nom) || s; };
    return {
      id: DEPART, etape: 'Où tu en es · facultatif',
      titre: 'Où tu en es ?',
      voix: 'Quatre chiffres, pas une séance de test. Laisse vide ce que tu ne sais pas : je pars d’une marche prudente et je t’ajuste en deux séances.',
      blocs: [
        { type: 'champs', champs: [champ('dep_tractions', 'Tractions strictes, d’affilée'), champ('dep_pompes', 'Pompes, d’affilée'),
                                    champ('dep_dips', 'Dips aux barres, d’affilée')] },
        { type: 'puces', cle: 'dep_pistol', titre: 'Squat sur une jambe (pistol)', valeur: rep.dep_pistol, options: PISTOL },
        { type: 'faits', titre: 'Tes marches de départ', lignes: [
          { libelle: 'Tractions', valeur: marches.tractions.map(nom).join(' · ') },
          { libelle: 'Pompes', valeur: marches.pompes.map(nom).join(' · ') },
          { libelle: 'Dips', valeur: marches.dips.map(nom).join(' · ') },
          { libelle: 'Jambes', valeur: marches.jambes.map(nom).join(' · ') } ] }
      ]
    };
  }

  // 26/12/2026 — le même écran qu'au Profil (`THMaPriorite`) : la phrase, la liste, la recherche et les choix viennent d'un seul bloc.
  function ecranPriorites() {
    return { id: PRIORITES, etape: 'Ton but', titre: 'Où veux-tu progresser en priorité ?', blocs: [{ type: 'ma-priorite' }] };
  }

  function pucesDesJours(rep) {
    var G = Generateur(), jours = [];
    for (var n = G.JOURS_MIN; n <= G.JOURS_MAX; n++) jours.push({ cle: n, libelle: String(n) });
    return { type: 'puces', cle: 'seances', valeur: rep.seances, options: jours, reco: recoDe('seances', rep, rep.seances) };
  }
  var TITRE_JOURS_ET_TEMPS = 'Combien de jours, combien de temps ?';
  function ecranTemps(etat) {
    var rep = etat.rep;
    // « Refaire mon programme » (30/12/2026) : le même écran, déjà rempli. Le sport principal a sa ligne au Profil : il ne s'y redemande pas.
    if (etat.refaire) {
      return { id: TEMPS, etape: 'Ton programme', titre: TITRE_JOURS_ET_TEMPS, voix: joursValides(rep.seances) && dureeValide(rep.duree) ? 'Tes réponses actuelles sont déjà là.' : null,
               blocs: [Object.assign(pucesDesJours(rep), { titre: 'Jours par semaine' })].concat(etat.pre ? [{ type: 'voix', texte: etat.pre }] : [], blocsDeLaDuree(etat, 'Temps par séance')) };
    }
    if (etat.court) {
      return { id: TEMPS, titre: TITRE_JOURS_ET_TEMPS, voix: 'Réalistement : tu pourras changer.',
               blocs: [Object.assign(pucesDesJours(rep), { titre: 'Jours par semaine' })].concat(blocsDeLaDuree(etat, 'Temps par séance'),
                 // Facultative : rien de coché, « Continuer » n'attend pas (une réponse que personne n'a donnée ne s'écrit pas).
                 [{ type: 'puces', cle: 'sport_principal', valeur: rep.sport_principal, titre: 'La muscu est ton sport principal ?', options: [{ cle: 'oui', libelle: 'Oui' }, { cle: 'non', libelle: 'Non' }] }]) };
    }
    var habituelle = dureeHabituelle(etat.faits);
    var visee = dureeMontree(rep, etat.faits);
    var blocs = [];
    // 187 (A6) — la durée n'est plus rendue comme un fait : le titre est la question. Sans durée connue (ni
    // séances ni réponse), les puces de la durée la demandent d'abord.
    var titre = 'Combien de temps pour t’entraîner, en ce moment ?';
    // 15/12/2026 — les jours d'abord, la durée ensuite, sur le même écran (aussi le premier écran de « Refaire mon programme »).
    if (joursAuTemps(rep)) {
      titre = 'Combien de jours par semaine, réalistement, et combien de temps ?';
      blocs.push(pucesDesJours(rep));
      if (etat.pre) blocs.push({ type: 'voix', texte: etat.pre });
    }
    if (!habituelle && !visee) blocsDeLaDuree(etat, 'Une séance dure en général').forEach(function (b) { blocs.push(b); });
    // 60-2c : « Moins en ce moment », choisi, demande combien JUSTE DESSOUS — quatre puces, la
    // même fonction que la feuille du Profil. Les autres réponses gardent la ligne « Durée visée ».
    var options = avecSous(Profil().TEMPS_REPONSES, SOUS_TEMPS);
    var moins = rep.temps === 'moins';
    if (moins) {
      options.forEach(function (o) {
        if (o.cle === 'moins') o.apres = Profil().pucesDeMoins(rep.duree, habituelle, rep.dureeMoins);
      });
    }
    blocs.push({ type: 'options', cle: 'temps', valeur: rep.temps, options: options });
    // La durée VISÉE : celle du Profil (`duree_seance_min`), ou l'habituelle tant
    // que la personne n'a rien dit. Elle ouvre la feuille du Profil.
    if (visee && !moins) blocs.push({ type: 'ligne', cle: 'duree', libelle: 'Durée visée', valeur: en(visee, 'min') });
    return { id: TEMPS, etape: 'Ton temps', titre: titre, voix: null, blocs: blocs };
  }

  // « MON SPORT PRINCIPAL » (delta `2026-12-26-mon-sport-principal.md`), quand ce n'est pas la muscu : lequel, ses jours fixes s'il en a, et son plus gros jour dès qu'il en a deux. Un sport tapé se reconnaît dans la liste du coach ; inconnu,
  // l'écran demande ce qu'il fatigue. `etat.finDeFrappe` : la personne a fini d'écrire (avant, « Le coach ne connaît pas » clignoterait à chaque lettre).
  function ecranSport(etat) {
    var A = AutreSport(), rep = etat.rep, x = A.sportDuBrouillon(rep), autre = rep.as_sport === A.AUTRE, blocs = [{ type: 'note', texte: 'Celui que la muscu doit aider.' }];
    blocs.push({ type: 'puces', titre: 'Lequel ?', cle: 'as_sport', valeur: rep.as_sport, options: A.SPORTS.map(function (s) { return { cle: s.cle, libelle: s.libelle }; }) });
    if (autre) {
      blocs.push({ type: 'champs', suite: true, champs: [{ cle: 'as_nom', libelle: 'Quel sport ?', mode: 'texte', long: A.NOM_MAX, valeur: etat.textes && etat.textes.as_nom !== undefined ? etat.textes.as_nom : rep.as_nom }] });
      var demander = !!x && (rep.as_changer || !!rep.as_zone && !x.reconnu || !x.zone);
      if (x && x.zone) blocs.push(demander ? { type: 'note', texte: A.phraseDuSport(x.mots.nom, x.zone) } : { type: 'lien', cle: 'as_changer', texte: A.phraseDuSport(x.mots.nom, x.zone), libelle: 'Changer' });
      if (x && !x.zone && etat.finDeFrappe !== false) blocs.push({ type: 'note', texte: A.PHRASE_INCONNU });
      if (demander && (x.zone || etat.finDeFrappe !== false)) blocs.push({ type: 'puces', cle: 'as_zone', valeur: x.zone, options: A.FATIGUES.map(function (f) { return { cle: f.cle, libelle: f.libelle }; }) });
    }
    if (rep.as_sport) {
      blocs.push({ type: 'note', titre: 'Mes jours fixes', texte: 'Aucun jour fixe\u00a0? Ne touche rien.' });
      blocs.push({ type: 'puces', cle: 'as_jour', multiple: true, jours: true, valeurs: rep.as_jours, options: Modele().JOURS_COURTS.map(function (j, i) { return { cle: i + 1, libelle: j }; }) });
      if (x && A.demandeLeGrosJour(rep.as_jours, x.zone)) {
        blocs.push({ type: 'note', titre: 'Mon plus gros jour', texte: A.aideDuGrosJour(x.zone) });
        blocs.push({ type: 'puces', cle: 'as_gros', jours: true, valeur: rep.as_gros, options: rep.as_jours.map(function (j) { return { cle: j, libelle: Modele().JOURS_COURTS[j - 1] }; }) });
      }
    }
    return { id: SPORT, titre: 'Mon sport principal', voix: null, blocs: blocs };
  }

  function recoDuProgramme(etat) {
    return Reco() ? Reco().vue('programme', Object.assign(Reco().profilDesReponses(etat.rep), { sansSeance: !etat.aDesSeances }), null, { aujourdhui: new Date() }) : null;
  }

  // L'écran 8 (60-3) : les trois chemins. « Garder ce que je fais » n'est proposé qu'avec au moins une
  // séance en base (60-4) : sans elle, il n'aurait rien à retrouver ; les deux autres le sont toujours.
  function ecranProgramme(etat) {
    var options = avecSous(Profil().PROGRAMMES, SOUS_PROGRAMME).filter(function (o) {
      return o.cle !== 'deduit' || !!etat.aDesSeances;
    });
    // 23/12/2026 (revue des écrans, M63) — sans aucune séance, le chemin conseillé (`THReco`) passe en premier. Avec un historique : l'ordre d'avant, aucun conseil.
    var reco = recoDuProgramme(etat);
    if (reco) options.sort(function (a, b) { return reco.cles.indexOf(b.cle) - reco.cles.indexOf(a.cle); });
    return {
      id: PROGRAMME, etape: 'Ton programme',
      titre: 'Comment veux-tu t’entraîner ?',
      voix: null,
      blocs: [{ type: 'options', cle: 'programme', valeur: etat.rep.programme, options: options, reco: reco }]
    };
  }

  // 25/12/2026 — les questions du programme sont finies : ce qu'il sera, en une carte. Le voir est le gros bouton, l'affiner un choix.
  function ecranProgrammePret(etat) {
    var rep = etat.rep, P = Profil();
    return {
      id: PRET, titre: 'Ton programme est prêt', voix: 'Il est équilibré. Tu peux le voir maintenant, ou me dire ce que tu veux mettre en avant.',
      blocs: [{ type: 'carte', tete: P.libelleDe(P.OBJECTIFS, rep.objectif), titre: en(rep.seances, 'séances par semaine'),
                sous: [P.libelleDe(P.MATERIELS, rep.materiel), en(rep.duree, 'min')].join(' · ') }]
    };
  }

  // 13/12/2026 — « Comment veux-tu travailler tes muscles ? » : trois façons, dites par ce que la personne ressent (les libellés et
  // les phrases sont ceux de `Profil.VOLUMES`, aucun nombre de séries par muscle). Facultatif.
  function ecranVolume(etat) {
    var options = Profil().VOLUMES.map(function (v) { return { cle: v.cle, libelle: v.libelle, sous: v.sous }; });
    return {
      id: VOLUME, etape: 'Ta façon de travailler',
      titre: 'Comment veux-tu travailler tes muscles ?',
      voix: 'Ça règle combien d’exercices je mets dans chaque séance. Sans réponse, je pars sur « Un bon rythme ». Tu pourras le changer plus tard.',
      blocs: [{ type: 'options', cle: 'volume', valeur: etat.rep.volume, options: options }]
    };
  }

  // 23/12/2026 — « Enchaîner des exercices ? » (maquette validée par Aurélien le 23/12) : Non par défaut, expliqué par un exemple dessiné. « Oui » : le coach
  // propose seulement des PAIRES, sur les vraies séances, que la personne sépare d'un geste ; trois exercices s'enchaînent en triset, quatre et plus en série
  // géante (la personne les compose elle-même). Rien ne se calcule ici : la reco vient de `THReco`, les paires du générateur.
  function ecranSupersets(etat) {
    return {
      id: SUPERSETS, etape: 'Ton programme · facultatif',
      titre: 'Tu veux enchaîner certains exercices sans te reposer entre les deux ?',
      voix: 'Un superset, ce sont deux exercices qui s’enchaînent sans repos entre les deux, puis tu te reposes. À trois, c’est un triset ; à quatre ou plus, une série géante. ' +
        'Par exemple : curl biceps, puis triceps à la poulie, puis repos. Avec « Oui », je te propose seulement des paires, sur tes vraies séances, et tu peux les séparer d’un geste. Je n’en force aucune.',
      blocs: [{ type: 'options', cle: 'supersets', valeur: etat.rep.supersets, reco: recoDe('supersets', etat.rep, etat.rep.supersets),
                options: [{ cle: 'non', libelle: 'Non', sous: 'Je ne te propose aucune paire.' }, { cle: 'oui', libelle: 'Oui', sous: 'Je te propose des paires, tu les gardes ou tu les sépares.' }] }]
    };
  }

  // 23/12/2026 — « Des exercices en plus ? » (maquette validée par Aurélien le 20/12) : facultatif, éteint par défaut. Chaque exercice que la règle
  // propose à CE profil est une puce ; la ligne de dessous dit pourquoi (utile ou facultatif) ; la reco du coach (`THReco`) marque ceux qu'elle juge
  // utiles. Rien ne se calcule ici : tout vient de `Reco().lignesDesIsolations`.
  function ecranIsolations(etat) {
    var proposees = isolationsProposees(etat.rep);
    var blocs = proposees.map(function (l) {
      return { type: 'voix', texte: l.libelle + ' · ' + (l.etat === 'utile' ? 'utile' : 'facultatif') + ', jusqu\u2019à ' + Modele().nombre(l.seriesMax, 0) + ' séries de plus par semaine' +
        (etat.minutes && etat.minutes[l.cle] ? ', ' + Modele().dureeEnMinutes(etat.minutes[l.cle]) + ' de plus dans la séance qui le reçoit' : '') + '. ' + l.texte };
    });
    blocs.push({ type: 'puces', cle: 'isolation', multiple: true, valeurs: Array.isArray(etat.rep.isolations) ? etat.rep.isolations : [],
                 options: proposees.map(function (l) { return { cle: l.cle, libelle: l.libelle }; }),
                 reco: recoDe('isolations', etat.rep, null) });
    return {
      id: ISOLATIONS, etape: 'Ton programme · facultatif',
      titre: 'Des exercices en plus ?',
      voix: 'Facultatif : ton programme contient déjà l’essentiel. Sans réponse, je n’en ajoute aucun. Conseil du coach, pas une règle scientifique.',
      blocs: blocs
    };
  }

  function ecranCoach(etat) {
    var options = Profil().RYTHMES.map(function (r) { return { cle: r.cle, libelle: r.libelle, sous: r.phrase }; });
    options.push({ cle: 'carnet', libelle: Profil().libelleDe(Profil().INTENTIONS, 'entretien'),
                   sous: 'Je me tais : aucune proposition, aucune phrase.' });
    return {
      id: COACH, etape: 'Ton coach',
      titre: 'Comment veux-tu être coaché ?',
      voix: null,
      blocs: [{ type: 'options', cle: 'coach', valeur: etat.rep.coach, options: options, reco: recoDe('rythme', etat.rep, etat.rep.coach) }]
    };
  }

  // Lot 5, n° 5 (26/11/2026) — LA phrase qui dit ce que sera la première charge : celle du récapitulatif ET celle de l'aperçu du
  // programme (un libellé ne contredit jamais son chiffre : l'aperçu ne dit pas « je te propose tes charges » sans historique).
  function phraseDeLaPremiereSeance(avecHistorique) {
    return avecHistorique
      ? 'À ta première séance, je te propose tes charges. Tu peux toujours taper autre chose.'
      : 'À ta première séance, on trouve ta charge ensemble. Tu peux toujours taper autre chose.';
  }

  // Le récapitulatif : chaque ligne se change d'un tap (`ecran` : l'écran où
  // elle se répond), et on y REVIENT.
  function ecranRecap(etat) {
    var rep = etat.rep, P = Profil();
    // « Je ne sais pas » écrit une phase vide que le coach compte « maintien » : le récapitulatif
    // le dit (« Maintien (par défaut) »), au mot près comme le Profil — pas « Je ne sais pas ».
    var phase = rep.phase === 'inconnue' ? P.LIBELLE_PHASE_VIDE : (rep.phase ? P.libelleDe(P.PHASES, rep.phase) : null);
    var priorites = Array.isArray(rep.priorites)
      ? (rep.priorites.length ? rep.priorites.map(function (c) { return libelleDePriorite(c); }).join(', ') : 'Pas de priorité')
      : null;
    // « Moins en ce moment » : la durée dite est la puce touchée (ou la durée déjà déclarée) — jamais
    // l'habituelle, qui est un fait et que rien n'écrit.
    var duree = rep.temps === 'moins' ? (rep.dureeMoins || rep.duree || null) : dureeMontree(rep, etat.faits);
    var temps = rep.temps ? P.libelleDe(P.TEMPS_REPONSES, rep.temps) : null;
    var tempsTexte = [duree ? en(duree, 'min') : null, temps ? temps.charAt(0).toLowerCase() + temps.slice(1) : null]
      .filter(Boolean).join(' · ');
    var coach = rep.coach === 'carnet' ? P.libelleDe(P.INTENTIONS, 'entretien') : P.libelleDe(P.RYTHMES, rep.coach);
    var tiret = '—';
    // La ligne « Programme » : seulement si l'écran 8 est du parcours (60-3).
    var visibles = etat.visibles || ecransVisibles({ aDesSeances: etat.aDesSeances, historique: rep.historique,
                                                    programme: rep.programme, depuis: rep.depuis, enCeMoment: rep.enCeMoment });
    var choixProgramme = (rep.programme && P.libelleDe(P.PROGRAMMES, rep.programme)) || tiret;
    // « Construis-le-moi · 4 jours » : les jours suivent le choix.
    if (rep.programme === 'construis' && visibles.indexOf(TEMPS) >= 0 && joursValides(rep.seances)) {
      choixProgramme += ' · ' + en(rep.seances, 'jours');
    }
    // 195 — « Où tu en es » : seulement si l'écran est du parcours (objectif Calisthénie) ; « — » pour ce qui n'est pas dit.
    var ou = function (v, unite) { return typeof v === 'number' ? v + INSECABLE + unite : null; };
    var departTexte = [ou(rep.dep_tractions, 'tractions'), ou(rep.dep_pompes, 'pompes'), ou(rep.dep_dips, 'dips'),
      rep.dep_pistol === true ? 'pistol : oui' : rep.dep_pistol === false ? 'pistol : non' : null].filter(Boolean).join(' · ');
    var depart = visibles.indexOf(DEPART) >= 0
      ? [{ libelle: 'Où tu en es', valeur: departTexte || tiret, ecran: DEPART }]
      : [];
    if (visibles.indexOf(TRACTIONS) >= 0) depart = [{ libelle: 'Tractions d’affilée', valeur: typeof rep.dep_tractions === 'number' ? String(rep.dep_tractions) : tiret, ecran: TRACTIONS }];
    var programme = visibles.indexOf(PROGRAMME) >= 0
      ? [{ libelle: 'Programme', valeur: choixProgramme, ecran: PROGRAMME }]
      : [];
    var volume = visibles.indexOf(VOLUME) >= 0
      ? [{ libelle: 'Ta façon de travailler', valeur: (rep.volume && Profil().libelleDe(Profil().VOLUMES, rep.volume)) || 'Un bon rythme (par défaut)', ecran: VOLUME }]
      : [];
    var isolations = visibles.indexOf(ISOLATIONS) >= 0
      ? [{ libelle: 'Des exercices en plus', valeur: Array.isArray(rep.isolations) ? (rep.isolations.length ? Modele().enumerer(rep.isolations.map(function (k) { return (Modele().ISOLATIONS_EN_PLUS.filter(function (d) { return d.cle === k; })[0] || { libelle: k }).libelle.toLowerCase(); })) : 'Aucun') : 'Aucun (par défaut)', ecran: ISOLATIONS }]
      : [];
    var supersets = visibles.indexOf(SUPERSETS) >= 0
      ? [{ libelle: 'Enchaîner des exercices', valeur: rep.supersets === 'oui' ? 'Oui, des paires proposées' : rep.supersets === 'non' ? 'Non' : '—', ecran: SUPERSETS }]
      : [];
    return {
      id: RECAP, etape: 'C’est noté',
      titre: 'Voici ce que j’ai compris.',
      voix: rep.coach === 'carnet'
        ? 'Je me tais. Un geste dans Profil si tu veux mes propositions.'
        // 184 (C1) : « je te propose tes charges » n'est vrai que s'il existe un historique (séances,
        // import, carnet) d'où le coach peut les tirer. Sans lui, la première séance n'a aucune charge à
        // proposer : le coach le dit tel quel. Lot 5, n° 5 : UNE source, que l'aperçu du programme lit aussi.
        : phraseDeLaPremiereSeance(!!etat.aDesSeances),
      blocs: [{ type: 'resume', lignes: [
        { libelle: 'But d’entraînement', valeur: (rep.objectif && P.libelleDe(P.OBJECTIFS, rep.objectif)) || tiret, ecran: BUT },
        { libelle: 'Phase', valeur: phase || tiret, ecran: BUT }
      ].concat(depart, [
        { libelle: 'Priorités', valeur: priorites || tiret, ecran: PRIORITES },
        { libelle: 'Temps', valeur: tempsTexte || tiret, ecran: TEMPS },
        { libelle: 'Matériel', valeur: (rep.materiel && P.libelleDe(P.MATERIELS, rep.materiel)) || tiret, ecran: SALLE },
        // 190 — ce qui est réglé dans « Ajuster Ma salle » ; « — » quand c'est « Je ne sais pas ».
        { libelle: 'Plus petit disque', valeur: Moteur().plusPetitDisquePresent(materielDe(rep)) !== null
            ? Modele().kgTexte(Moteur().plusPetitDisquePresent(materielDe(rep))) : tiret, ecran: SALLE },
        { libelle: 'Barre de traction', valeur: rep.barreTraction === true ? 'Oui' : rep.barreTraction === false ? 'Non' : tiret, ecran: SALLE },
        { libelle: 'Zones raides', valeur: Array.isArray(rep.raides) ? (rep.raides.length ? rep.raides.map(function (z) { return Profil().libelleDe(Profil().ZONES_RAIDES, z) || z; }).join(', ') : 'Aucune') : tiret, ecran: RAIDES }
      ]).concat(programme, volume, isolations, supersets, [
        { libelle: 'Coach', valeur: coach || tiret, ecran: COACH }
      ]) }].concat(premiereSeance(rep, etat))
    };
  }

  // 187 (A7) — « Ta première séance » : le récapitulatif DIT VRAI, exercice par exercice. Des charges proposées quand
  // on en a (un historique, ou une série récente donnée), « on la trouve ensemble » pour le reste.
  function premiereSeance(rep, etat) {
    if (rep.coach === 'carnet') return [];
    var lignes = [];
    var recentes = seriesRecentes(rep);
    var sansSeance = !etat.aDesSeances;
    if (!sansSeance) {
      lignes.push({ libelle: 'Tes exercices', valeur: 'je te propose tes charges, d’après tes séances.' });
    } else {
      if (recentes.length) {
        lignes.push({ libelle: Modele().majuscule(Modele().enumerer(recentes.map(function (x) { return x.nom.toLowerCase(); }))),
                      valeur: 'je te propose tes charges, à partir de tes séries récentes.' });
      }
      lignes.push({ libelle: recentes.length ? 'Les autres exercices' : 'Tous les exercices',
                    valeur: 'on trouve ta charge ensemble à la première séance, en 2 ou 3 séries qui comptent.' });
    }
    return [{ type: 'faits', titre: 'Ta première séance', lignes: lignes }];
  }

  function libelleDePriorite(cle) { return Profil().libelleDePriorite(cle); }

  var FABRIQUES = {};
    FABRIQUES[ANCIENNETE] = ecranAnciennete;
  FABRIQUES[SAIT] = ecranSait;
  FABRIQUES[SALLE] = ecranSalle;
  FABRIQUES[RAIDES] = ecranRaides;
  FABRIQUES[RECENTE] = ecranRecente;
    FABRIQUES[TOI] = ecranToi;
  FABRIQUES[BUT] = ecranBut;
  FABRIQUES[DEPART] = ecranDepart;
  FABRIQUES[TRACTIONS] = ecranTractions;
  FABRIQUES[PRIORITES] = ecranPriorites;
  FABRIQUES[TEMPS] = ecranTemps;
  FABRIQUES[PROGRAMME] = ecranProgramme;
  FABRIQUES[VOLUME] = ecranVolume;
  FABRIQUES[ISOLATIONS] = ecranIsolations;
  FABRIQUES[SUPERSETS] = ecranSupersets;
  FABRIQUES[SEXE] = ecranSexe;
  FABRIQUES[SPORT] = ecranSport;
  FABRIQUES[PRET] = ecranProgrammePret;
  FABRIQUES[COACH] = ecranCoach;
  FABRIQUES[RECAP] = ecranRecap;

  // La vue d'un écran : ce que `Rendu.rendreQuestionnaire` dessine, et rien de
  // plus. Le bouton du bas dit « C'est parti » au premier écran, « Commencer »
  // au dernier, « Continuer » ailleurs. `etat.visibles` : les écrans visibles,
  // dans l'ordre.
  function vueDe(id, etat) {
    var e = etat || {};
    var fabrique = FABRIQUES[id];
    if (!fabrique) return null;
    var vue = fabrique(e);
    var visibles = e.visibles || ecransVisibles({ aDesSeances: e.aDesSeances, historique: e.rep && e.rep.historique,
                                                 programme: e.rep && e.rep.programme, depuis: e.rep && e.rep.depuis, enCeMoment: e.rep && e.rep.enCeMoment, objectif: e.rep && e.rep.objectif,
                                                 court: !!e.court });
    if (e.reposer) return vueAReposer(vue, id, visibles, e);
    if (e.court) return vueDInscription(vue, id, e);
    var rang = visibles.indexOf(id);
    vue.progression = progression(visibles, id);
    vue.retour = rang > 0;
    vue.bouton = {
      libelle: rang === visibles.length - 1 ? 'Commencer'
        : id === ANCIENNETE && versLImport(id, e.rep) ? 'Importer mon fichier' : 'Continuer',
      actif: ecranPret(id, e.rep)
    };
    // « Refaire mon programme » (Profil) rejoue les écrans du programme de l'inscription : pas de barre, pas de « Plus tard », un
    // retour qui ramène au Profil, et un bouton qui dit où il mène (le même que sur la maquette de l'écran).
    // 13/12/2026 — la question du volume (Muscle, sans historique) suit les jours : « Continuer » sur les jours, « Voir mon programme » sur la dernière.
    if (e.refaire && (id === BUT || id === ANCIENNETE || id === SALLE || id === TEMPS || id === TRACTIONS || id === VOLUME || id === ISOLATIONS || id === SUPERSETS)) {
      vue.progression = null;
      vue.sansPlusTard = true;
      vue.retour = true;
      vue.bouton.libelle = rang === visibles.length - 1 ? 'Voir mon programme' : 'Continuer';
      vue.bouton.actif = ecranPret(id, e.rep, true);
    }
    return vue;
  }

  // 25/12/2026 — un écran de l'inscription : le nom du bloc, la barre en blocs, un seul gros bouton, et dessous le geste qui passe ou qui choisit
  // autrement (`vue.gestes` ; le rendu les pose, `app.js` les joue). `e.blocs`, `e.premier` (aucun écran avant celui-ci) viennent de l'appelant.
  function vueDInscription(vue, id, e) {
    var blocs = e.blocs, ici = blocDeLEcran(blocs, id), dernier = blocs[blocs.length - 1];
    var fin = dernier.ecrans[dernier.ecrans.length - 1] === id, voir = 'Voir mon programme';
    vue.etape = blocs[ici].nom;
    vue.progression = null;
    vue.barre = barreDesBlocs(blocs, id);
    vue.sansPlusTard = true;
    vue.retour = !e.premier;
    vue.collant = true;
    vue.bouton = { libelle: id === PRET || (ici === 2 && fin) ? voir : fin && !versLImport(id, e.rep) ? 'Commencer' : 'Continuer', actif: ecranPret(id, e.rep, true) };
    vue.gestes = id === BUT ? [{ cle: 'carnet', libelle: 'Juste un carnet', sous: 'Tu notes tes séances, sans coach ni conseil de charge.', choisi: !!e.rep.carnet }]
      : id === PRET ? [{ cle: 'affiner', libelle: 'L’affiner d’abord', sous: 'Muscles en priorité et quelques réglages' }]
      : ici === 1 ? [{ cle: 'passer', libelle: 'Passer cette partie', note: 'Tu crées tes séances. Le programme reste proposé.' }]
      : ici === 2 && !fin ? [{ cle: 'voir', libelle: voir }] : [];
    return vue;
  }

  // ── Lot 5, n° 3 — « Terminer mon questionnaire » reprend au premier écran SANS RÉPONSE ───────────────────────────────────────
  //
  // « Rouvert, il repart du début, chaque écran pré-rempli » (§2) devenait, après le parcours court, 13 écrans à retraverser dont 6 déjà
  // répondus. La réouverture se fait désormais au premier écran de la liste COMPLÈTE dont la réponse manque ; « ← Retour », « Plus tard »
  // et la barre (la liste complète) ne changent pas. La lecture est celle de « pré-rempli » (`reponsesInitiales`) : rien de plus n'est lu.
  //
  // ⚠️ Deux écrans n'ont AUCUN état « pas répondu » en base : le coach
  // (« Normal » est le défaut) et « Une série récente ? » (qui n'écrit rien). On n'en invente pas, ni en base ni sur l'appareil (option
  // « l'appareil retient les écrans passés » écartée, décision du 26/11/2026) : ils se REMONTRENT, déjà remplis. Et « Qui es-tu ? » n'est
  // répondu que si le sexe l'est : l'année seule ne le ferme pas.
  function ecranRepondu(id, rep) {
    var r = rep || {};
    if (id === ANCIENNETE) return ecranPret(ANCIENNETE, r);
    if (id === SAIT) return ecranPret(ANCIENNETE, r);               // une lecture, qui suit l'ancienneté : répondue avec elle, jamais une ancre
    if (id === SALLE) return !!r.materiel;
    if (id === RAIDES) return Array.isArray(r.raides);
    if (id === RECENTE || id === COACH) return false;               // aucun état : remontrés
    if (id === TOI || id === SEXE) return !!r.sexe;
    if (id === BUT) return !!r.objectif && !!r.phase;
    if (id === DEPART) return ['dep_tractions', 'dep_pompes', 'dep_dips'].some(function (k) { return typeof r[k] === 'number'; }) || typeof r.dep_pistol === 'boolean';
    if (id === TRACTIONS) return typeof r.dep_tractions === 'number';
    if (id === PRIORITES) return Array.isArray(r.priorites);
    if (id === TEMPS) return !!r.temps && (!joursAuTemps(r) || joursValides(r.seances));
    if (id === PROGRAMME) return !!r.programme;
    if (id === VOLUME) return !!r.volume;
    if (id === ISOLATIONS) return Array.isArray(r.isolations);
    if (id === SUPERSETS) return r.supersets === 'oui' || r.supersets === 'non';
    if (id === SPORT) return ecranPret(SPORT, r);
    return false;                                                   // le récapitulatif : toujours à faire
  }

  // `visibles` : la liste complète ; `rep` : `reponsesInitiales`. Rend `{ ecran, repondus }` : où l'on reprend, et les écrans répondus
  // à l'ouverture (qu'on ne remontre pas en avançant ; « ← Retour » les rejoint).
  function reprise(visibles, rep) {
    var repondus = visibles.filter(function (id) { return id !== RECAP && ecranRepondu(id, rep); });
    var premier = visibles.filter(function (id) { return repondus.indexOf(id) < 0; })[0];
    return { ecran: premier || RECAP, repondus: repondus };
  }

  // ── 24/12/2026 — REPOSER UNE QUESTION AJOUTÉE APRÈS COUP (delta `2026-12-24-questions-a-reposer.md`) ──────────────────────────
  //
  // Une question ajoutée au questionnaire n'était jamais vue par qui l'avait déjà rempli. UNE table : chaque réponse que le questionnaire demande y a sa
  // fiche (un test refuse une question sans fiche), et sa fiche dit quoi faire de qui ne l'a pas vue :
  //   · 'accueil' : la réponse change tout de suite un écran ou une proposition ; une carte de l'accueil la pose ;
  //   · 'refaire' : elle ne sert qu'à construire un programme ; « Refaire mon programme » la pose déjà ;
  //   · 'jamais'  : posée à tous depuis le début, sans lecteur, ou trop proche du corps pour qu'on y revienne. `pourquoi` le dit.
  // Une fiche 'accueil' porte aussi : `ecran`, `change` (ce que la réponse change, la suite de « Tes réponses changent »), `voix`, `concerne` et `manque`
  // (lus sur le profil), `carnet` (elle garde un sens en « Juste un carnet »), `avecLeQuestionnaire` (qui l'a terminé l'a forcément vue), `refus` (le
  // lien pour ne plus la voir ; sans lui, une des réponses le dit déjà).
  var DEPUIS_LE_DEBUT = 'Posée à tous dès l’inscription ; elle se change dans le Profil.';
  var DU_SPORT = 'Un détail de « Mon sport principal », sur le même écran.';
  var POUR_CONSTRUIRE = 'Lue à la construction d’un programme.';
  function possede(o, c) { return !!o && Object.prototype.hasOwnProperty.call(o, c); }
  var REPOSER = {
    sexe: { quand: 'accueil', ecran: SEXE, carnet: true, avecLeQuestionnaire: true, change: 'tes dessins',
      voix: 'Ça change le dessin de tes muscles, ton bilan de l’année, tes repères au squat et au couché, et ta place entre amis. Jamais tes charges.',
      concerne: function () { return true; },
      manque: function (p) { return p.sexe === 'non_precise'; } },
    supersets: { quand: 'accueil', ecran: SUPERSETS, change: 'ce que je te propose quand tu manques de temps',
      voix: 'Par exemple : curl biceps, puis triceps à la poulie, puis repos. Ça raccourcit la séance quand tu manques de temps.',
      refus: 'Passer cette question, ne plus me la poser',
      concerne: function (p) { return !!Modele().specialiteDe(Profil().objectifPourConstruire(p)).supersetsAuProgramme && !Profil().estDebutant(p); },
      manque: function (p) { return possede(p, 'supersets') && Profil().choixDesSupersets(p) === null; } },
    // `seule` : la carte de l'accueil la pose telle quelle. `reponse` : le bouton qui répond ; l'autre (`ouvre`) mène à l'écran. `carte` : sa réponse vit dans `cartes_semaine`, pas dans une colonne.
    sport_principal: { quand: 'accueil', ecran: SPORT, seule: true, reponse: 'oui', ouvre: 'non', carte: 'autre_sport', change: 'tes séances de jambes',
      fait: 'La muscu est ton sport principal\u00a0? Si c’est le trail, le foot ou le vélo, j’en tiens compte dans tes séances.', voix: null, refus: 'La muscu est mon sport principal',
      concerne: function () { return true; },
      manque: function (p) { var r = AutreSport().reponse(p.cartes_semaine); return r === null || r.aConfirmer === true; } },
    as_sport: { quand: 'jamais', pourquoi: DU_SPORT }, as_nom: { quand: 'jamais', pourquoi: DU_SPORT }, as_zone: { quand: 'jamais', pourquoi: DU_SPORT },
    as_jour: { quand: 'jamais', pourquoi: DU_SPORT }, as_gros: { quand: 'jamais', pourquoi: DU_SPORT }, as_changer: { quand: 'jamais', pourquoi: DU_SPORT },
    seances: { quand: 'refaire', pourquoi: POUR_CONSTRUIRE },
    dep_tractions: { quand: 'refaire', pourquoi: POUR_CONSTRUIRE },
    volume: { quand: 'refaire', pourquoi: POUR_CONSTRUIRE },
    isolation: { quand: 'refaire', pourquoi: POUR_CONSTRUIRE },
    depuis: { quand: 'jamais', pourquoi: DEPUIS_LE_DEBUT },
    notees: { quand: 'jamais', pourquoi: DEPUIS_LE_DEBUT },
    enCeMoment: { quand: 'jamais', pourquoi: 'Elle ne compte que les premières semaines, tant que l’app n’a pas d’histoire de la personne ; ensuite, ses séances le disent.' },
    naissance: { quand: 'jamais', pourquoi: DEPUIS_LE_DEBUT },
    sansDate: { quand: 'jamais', pourquoi: 'Le refus de donner sa date de naissance : une réponse, elle ne se redemande pas.' },
    importer: { quand: 'jamais', pourquoi: 'L’import, facultatif : il reste dans le Profil.' },
    objectif: { quand: 'jamais', pourquoi: DEPUIS_LE_DEBUT },
    materiel: { quand: 'jamais', pourquoi: DEPUIS_LE_DEBUT },
    programme: { quand: 'jamais', pourquoi: DEPUIS_LE_DEBUT },
    duree: { quand: 'jamais', pourquoi: DEPUIS_LE_DEBUT },
    temps: { quand: 'jamais', pourquoi: DEPUIS_LE_DEBUT },
    dureeMoins: { quand: 'jamais', pourquoi: DEPUIS_LE_DEBUT },
    entretien: { quand: 'jamais', pourquoi: 'Facultative, dans « Mon but » du Profil.' },
    phase: { quand: 'jamais', pourquoi: 'Elle a déjà son rappel (la phase se reconfirme).' },
    priorite: { quand: 'jamais', pourquoi: 'Facultative, dans « Mon but » du Profil.' },
    coach: { quand: 'jamais', pourquoi: 'Un défaut existe (« Normal ») ; le réglage est en tête du Profil.' },
    disques: { quand: 'jamais', pourquoi: 'Facultative, dans « Ma salle ».' },
    barre_kg: { quand: 'jamais', pourquoi: 'Facultative, dans « Ma salle ».' },
    barre_traction: { quand: 'refaire', pourquoi: POUR_CONSTRUIRE },
    dep_pompes: { quand: 'jamais', pourquoi: 'Le départ d’un programme de Calisthénie, posé avec ce but.' },
    dep_dips: { quand: 'jamais', pourquoi: 'Le départ d’un programme de Calisthénie, posé avec ce but.' },
    dep_pistol: { quand: 'jamais', pourquoi: 'Le départ d’un programme de Calisthénie, posé avec ce but.' },
    recente: { quand: 'jamais', pourquoi: 'Une charge de départ : l’historique la remplace.' },
    raide: { quand: 'jamais', pourquoi: 'Proche de la santé : on n’y revient pas.' },
    taille: { quand: 'jamais', pourquoi: 'Aucun lecteur.' },
    poids: { quand: 'jamais', pourquoi: 'Une pesée, pas une réponse : elle a ses propres écrans.' }
  };
  // Conventions, aucune source : dites comme telles dans la spec.
  var QUESTIONS_MAX = 3, SEANCES_AVANT_QUESTIONS = 3, PAUSE_JOURS = 7, REPORTS_MAX = 2;
  // Une question tranchée ou remise se note dans `cartes_semaine`, une clé par question (deux appareils fusionnent) : `{ vu }` ne se repose plus,
  // `{ tard, fois }` attend.
  function cleDeQuestion(id) { return 'question:' + id; }
  function etatDeQuestion(cartes, id) {
    var e = (cartes || {})[cleDeQuestion(id)];
    return e && typeof e === 'object' && !Array.isArray(e) ? e : {};
  }
  function aReposer() { return Object.keys(REPOSER).filter(function (id) { return REPOSER[id].quand === 'accueil'; }); }
  // La question concerne cette personne, elle n'y a pas répondu et ne l'a pas écartée. Lue par la carte de l'accueil et par « À compléter » du Profil.
  function questionManque(id, profil) {
    var q = REPOSER[id], p = profil;
    if (!q || q.quand !== 'accueil' || !p || !possede(p, 'cartes_semaine')) return false;
    if (Moteur().coachSeTait(p.intention) && !q.carnet) return false;
    if (q.avecLeQuestionnaire && p.questionnaire_fait_le) return false;
    return q.concerne(p) && q.manque(p) && !etatDeQuestion(p.cartes_semaine, id).vu;
  }
  // Les questions de la carte d'aujourd'hui, dans l'ordre de la table. `faits` : `{ seances: le nombre de séances faites, jour: 'AAAA-MM-JJ' }`.
  function questionsAReposer(profil, faits) {
    var f = faits || {}, cartes = (profil && profil.cartes_semaine) || {};
    if (!(f.seances >= SEANCES_AVANT_QUESTIONS)) return [];
    var midi = function (jour) { return new Date(jour + 'T12:00:00'); };
    var depuis = function (jour) { return Modele().joursEntre(midi(jour), midi(f.jour)); };
    // Une réponse vient d'être donnée, ou une question remise à plus tard : rien de neuf pendant quelques jours.
    if (aReposer().some(function (id) { var e = etatDeQuestion(cartes, id), jour = e.vu || e.tard; return !!jour && depuis(jour) < PAUSE_JOURS; })) return [];
    var dues = aReposer().filter(function (id) {
      var e = etatDeQuestion(cartes, id);
      return questionManque(id, profil) && (!e.tard || e.fois < REPORTS_MAX);
    }), ensemble = dues.filter(function (id) { return !REPOSER[id].seule; });
    return ensemble.length ? ensemble.slice(0, QUESTIONS_MAX) : dues.slice(0, 1);   // une question posée seule attend son tour
  }
  function avecEtats(cartes, ids, faire) {
    var out = Object.assign({}, cartes);
    ids.forEach(function (id) { out[cleDeQuestion(id)] = faire(etatDeQuestion(cartes, id)); });
    return out;
  }
  function questionsVues(cartes, ids, jour) { return avecEtats(cartes, ids, function () { return { vu: jour }; }); }
  function questionsRemises(cartes, ids, jour) { return avecEtats(cartes, ids, function (e) { return { tard: jour, fois: (e.fois || 0) + 1 }; }); }
  // Un écran du questionnaire validé SANS réponse à une question qui se repose : elle a été vue. Rend les cartes à écrire, ou `null`.
  function questionsPassees(id, rep, cartes, jour, court) {
    // L'inscription : un refus est une réponse, la date aussi (« Ne pas la donner ») ; ni l'un ni l'autre ne se redemande.
    var vues = id === TOI ? (rep.sexe === 'non_precise' ? ['sexe'] : []).concat(court && rep.sansDate ? ['naissance'] : []) : id === SUPERSETS && !ecranRepondu(SUPERSETS, rep) ? ['supersets']
      : id === TEMPS && court && !rep.sport_principal ? ['sport_principal'] : [];
    return vues.length ? questionsVues(cartes, vues, jour) : null;
  }
  // Les mots de la carte et de ses suites : ici, jamais dans l'écran.
  function motsDesQuestions(ids, carnet) {
    var une = ids.length === 1, seule = une ? REPOSER[ids[0]] : {};
    if (seule.seule) return { tete: 'Le coach te dit', fait: seule.fait, oui: 'Oui', non: 'Non' };
    return {
      tete: carnet ? 'Pour ton profil' : 'Le coach te dit',
      fait: 'J’ai ' + (une ? 'une question' : Modele().nombre(ids.length, 0) + ' questions') + ' de plus pour toi. ' + (une ? 'Ta réponse change ' : 'Tes réponses changent ') +
        Modele().enumerer(ids.map(function (id) { return REPOSER[id].change; })) + '.',
      oui: 'Répondre', non: 'Plus tard'
    };
  }
  // `cartes` : après `questionsRemises`. Une seule relance ; ensuite, le Profil.
  function phraseDesQuestionsRemises(ids, cartes) {
    var la = ids.length === 1 ? 'la' : 'les';
    return ids.some(function (id) { return etatDeQuestion(cartes, id).fois < REPORTS_MAX; })
      ? 'D’accord. Je te ' + la + ' repose dans ' + PAUSE_JOURS + ' jours.' : 'D’accord. Tu ' + la + ' retrouves dans ton Profil.';
  }
  var QUESTIONS_NOTEES = 'Noté. Tout se change dans ton Profil.', REFUS_NOTE = 'Noté. Si ça change, dis-le dans ton Profil.', QUESTIONS_ECARTEES = 'D’accord. Je ne te repose pas la question.';
  // Le brouillon : une valeur par défaut de la base (« Non précisé ») n'est pas une réponse, rien n'est pré-coché.
  // `ids` : la question posée seule est déjà répondue par « Oui » sur la carte (ou par la ligne du Profil touchée) : l'écran s'ouvre sur la suite.
  function reponsesAReposer(profil, ids) {
    var r = Object.assign(reponsesInitiales(profil), { sexe: null });
    (ids || []).forEach(function (id) { if (REPOSER[id].seule) r[id] = REPOSER[id].ouvre; });
    return r;
  }
  // Une question posée seule se répond sur sa carte : le brouillon qui porte cette réponse, ou `null` (les autres questions n'ont que leur écran, et se passent sans rien écrire).
  function reponsesDeLaCarte(id, rep) { return REPOSER[id].seule ? appliquerChoix(rep, id, REPOSER[id].reponse) : null; }

  function ecranSexe(etat) {
    return {
      id: SEXE, etape: 'Toi', titre: 'Tu es un homme ou une femme ?', voix: REPOSER.sexe.voix,
      blocs: [{ type: 'options', cle: 'sexe', valeur: etat.rep.sexe,
                options: Profil().SEXES.map(function (s) { return { cle: s.cle, libelle: s.cle === 'non_precise' ? 'Je préfère ne pas le dire' : s.libelle }; }) }]
    };
  }
  // Un écran existant, habillé pour la carte : son rang, sa voix courte, son lien « Passer ».
  function vueAReposer(vue, id, visibles, etat) {
    var rep = etat.rep, rang = visibles.indexOf(id), total = visibles.length, q = aReposer().filter(function (k) { return REPOSER[k].ecran === id; }).map(function (k) { return REPOSER[k]; })[0];
    vue.etape = etat.modifier ? 'Mon programme' : total > 1 ? 'Question ' + (rang + 1) + ' sur ' + total : 'Une question de plus';
    vue.voix = q.voix;
    vue.progression = total > 1 ? { rang: rang, total: total, pourcent: Math.round(100 * (rang + 1) / total) } : null;
    vue.bouton = { libelle: etat.modifier ? 'Enregistrer' : rang === total - 1 ? 'Terminer' : 'Continuer', actif: ecranRepondu(id, rep) };
    vue.passer = etat.modifier ? null : q.refus || null;
    // « Mon sport principal » : la suite montre l'avant / après, quand il peut y en avoir un.
    if (id === SPORT && !etat.modifier) vue.bouton.libelle = AutreSport().changeLesSeances(AutreSport().sportDuBrouillon(rep)) && !garderSesSeries(rep) ? 'Voir ce qui change' : 'Enregistrer';
    return vue;
  }

  var api = {
    SEXE: SEXE, SPORT: SPORT, REPOSER: REPOSER, questionManque: questionManque, questionsAReposer: questionsAReposer, questionsVues: questionsVues, questionsRemises: questionsRemises, cleDeQuestion: cleDeQuestion,
    questionsPassees: questionsPassees, motsDesQuestions: motsDesQuestions, phraseDesQuestionsRemises: phraseDesQuestionsRemises,
    QUESTIONS_NOTEES: QUESTIONS_NOTEES, REFUS_NOTE: REFUS_NOTE, QUESTIONS_ECARTEES: QUESTIONS_ECARTEES, reponsesAReposer: reponsesAReposer, reponsesDeLaCarte: reponsesDeLaCarte, garderSesSeries: garderSesSeries, apresSaisie: apresSaisie,
    ECRANS: ECRANS, ANCIENNETE: ANCIENNETE, SAIT: SAIT, COMMENCE: COMMENCE, DEPUIS: DEPUIS, depuisDe: depuisDe, SALLE: SALLE, RAIDES: RAIDES, RECENTE: RECENTE, RECENTES: RECENTES,
    seriesRecentes: seriesRecentes, phraseDeLaSalle: phraseDeLaSalle, phraseDeLaPremiereSeance: phraseDeLaPremiereSeance,
    TOI: TOI, BUT: BUT, DEPART: DEPART, TRACTIONS: TRACTIONS, PRIORITES: PRIORITES, TEMPS: TEMPS, PROGRAMME: PROGRAMME, VOLUME: VOLUME, ISOLATIONS: ISOLATIONS, SUPERSETS: SUPERSETS,
    COACH: COACH, RECAP: RECAP,
    BARRES: BARRES, get PUCES_DUREES() { return pucesDeDuree(); }, DUREE_PLUS_MIN: DUREE_PLUS_MIN, plusChoisie: plusChoisie,
    aUnHistorique: aUnHistorique,
    blocsDInscription: blocsDInscription, blocDeLEcran: blocDeLEcran, finDeBloc: finDeBloc, marqueDInscription: marqueDInscription, CLE_INSCRIPTION: CLE_INSCRIPTION,
    ouEnEstLInscription: ouEnEstLInscription, premierSansReponse: premierSansReponse, reponsesDInscription: reponsesDInscription, cartesApresLeCarnet: cartesApresLeCarnet,
    programmeDeLInscription: programmeDeLInscription, motsDuProgramme: motsDuProgramme, PROGRAMME_REMIS: PROGRAMME_REMIS, PRET: PRET,
    joursValides: joursValides, joursAuTemps: joursAuTemps, voieTot: voieTot, joursPrecoches: joursPrecoches, precocherJours: precocherJours,
    ecransVisibles: ecransVisibles, isolationsProposees: isolationsProposees,
    progression: progression,
    ecranSuivant: ecranSuivant,
    questionnaireAAchever: questionnaireAAchever, programmeAFinir: programmeAFinir, reprise: reprise, ecranRepondu: ecranRepondu,
    ecranPrecedent: ecranPrecedent,
    reponsesInitiales: reponsesInitiales,
    coachDe: coachDe,
    ecranPret: ecranPret,
    versLImport: versLImport,
    coachEnChamps: coachEnChamps,
    champsDeLEcran: champsDeLEcran,
    appliquerChoix: appliquerChoix, apresEcriture: apresEcriture,
    lireChamp: lireChamp,
    lignesDeCeQueJeSais: lignesDeCeQueJeSais,
    dureeMontree: dureeMontree, dureeHabituelle: dureeHabituelle,
    vueDe: vueDe
  };

  racine.THQuestionnaire = api;
  if (typeof module !== 'undefined' && module.exports) module.exports = api;
})(typeof self !== 'undefined' ? self : globalThis);
