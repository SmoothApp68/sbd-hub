// v2/js/parler.js — « Parler au coach » (11/12/2026, PROMPT-PR1-PARLER-AU-COACH).
//
// La personne écrit une phrase. Ce module PUR décide ce que l'app en fait ; il n'écrit rien, ne calcule rien, ne lit ni le réseau ni la
// base ni l'horloge :
//   1. `trier(phrase)`            — le tri LOCAL, sur le téléphone (`THAssistant.sujetSensible`, la même liste que la fonction) :
//                                   santé, alimentation, partie du corps → une phrase fixe, JAMAIS l'IA ;
//   2. `listesPourLeModele(…)`    — les listes que la fonction `demander-coach` reçoit (mode `comprendre`), construites À PARTIR des listes
//                                   du Profil (`Profil.EXERCICES_PRIORITAIRES`, `musclesPrioritaires()`, `DUREES`, `OBJECTIFS`, `MATERIELS`,
//                                   `ZONES_RAIDES`) et des exercices FAITS (`faits.seancesParExercice`) : rien n'est recopié ici ;
//   3. `valider(reponse, listes)` — la revérification côté app de ce que le modèle a rendu (la fonction l'a déjà faite) ;
//   4. `actionDe(reponse, ctx)`   — « J'ai compris : … » et UNE puce qui ouvre la FEUILLE EXISTANTE, pré-remplie.
// La feuille écrit, comme aujourd'hui, et seulement à « Valider » : le pré-rempli est un BROUILLON. L'IA n'écrit rien.
//
// ⚠️ `LISTES_DE_L_INTENTION` est une COPIE de `supabase/functions/demander-coach/controle.js` (ce dossier n'est pas servi) :
// `tests/unit/v2-parler.test.js` prouve qu'elles sont identiques.

(function (racine) {
  'use strict';

  var MAX_PHRASE = 500;
  var MAX_LISTE = 80;
  var RE_CLE = /^[a-z0-9_]{1,80}$/;
  var JOURS_MIN = 2, JOURS_MAX = 6;

  // Le signalement fixe d'une feuille pré-remplie.
  var PHRASE_PRE = 'Pré-rempli d’après ta phrase.';

  var TEXTES = {
    titre: 'Parler au coach',
    bouton: 'Parler au coach',
    reglage: 'Accord pour « Parler au coach »',
    reglageAide: 'Les mots d’entraînement de ta phrase partent à une IA. Coupé, rien ne part.',
    mention: 'Tu parles à une IA : elle comprend ta demande, le coach calcule. Rien ne change sans ton accord.',
    placeholder: 'Dis-moi ce que tu veux…',
    envoyer: 'Envoyer',
    retour: 'Retour',
    compris: 'J’ai compris',
    pasCa: 'Ce n’est pas ça',
    attente: 'Je cherche…',
    horsLigne: 'Demande le réseau',
    fait: 'C’est noté dans ton Profil.',
    local: 'Répondu sur ton téléphone, sans IA',
    sante: 'Je ne parle pas de santé avec l’IA : ça reste sur ton téléphone. Douleur forte, gonflement, engourdissement : vois un médecin ou un kiné.',
    alimentation: 'Je ne parle pas d’alimentation.',
    // 23/12/2026 — le poids, le corps, l'image de soi : ne partent jamais (la phrase fixe est `THAssistant.REFUS.gabarit`).
    gabaritEcarte: 'J’ai gardé ta demande d’entraînement. Le reste, ça reste sur ton téléphone.',
    corps: 'Tu veux le travailler davantage ?',
    competence: 'Pas encore : je sais le noter, pas encore le construire.',
    ouEnEst: 'Où tu en es',
    cote: { tirer: 'Tirer', pousser: 'Pousser' },
    prochaine: 'ta prochaine étape',
    enCours: 'tu y travailles',
    combien: 'combien d’affilée ?',
    noter: 'Noter',
    coachsDisent: 'Ce que disent les coachs',
    enPriorite: 'En faire ma priorité',
    dejaPriorite: 'Ma priorité',
    jenSuisLa: 'J’en suis là',
    figureSeulement: 'Je ne la construis pas encore dans ton programme : je te montre seulement où tu en es.',
    sansBlocage: 'C’est un repère, tu peux essayer avant.',
    sansPrerequis: 'Les sources que j’ai lues ne citent aucun prérequis de force dans un autre mouvement.',
    repereCourant: 'Repère courant',
    sensPerdu: 'Tu en veux davantage, ou tu n’en veux plus ? Redis-le-moi avec « ajoute » ou « enlève ».',
    horsListe: 'Je ne sais pas encore faire ça.',
    panne: 'Je ne peux pas répondre pour l’instant, réessaie plus tard.',
    chargeATaper: 'Tape la charge dans la feuille : elle ne part pas chez l’IA.',
    pourquoiEntete: 'Voilà ce que je te proposerais si tu t’entraînais maintenant.',
    pourquoiSansHistorique: 'Pas encore d’historique sur cet exercice.',
    programme: 'Je te construis ça avec le questionnaire, déjà rempli avec ce que tu m’as dit.',
    accordTitre: 'Avant de parler au coach',
    // Le même gabarit que l'accord de « Demander au coach » (`Rendu.rendreFeuilleAccord`) : un morceau sur deux en gras.
    accord: [['', 'Tes phrases partent chez un service d’IA (Anthropic)', ' pour être comprises, avec les exercices que tu cites, sans ton nom ni ton compte. ', 'Rien n’est gardé dans TrainBase', ', Anthropic les efface sous 30 jours. Je ne lis jamais ce qui touche à ta santé.']],
    accordOk: 'J’ai compris, continuer',
    accordNon: 'Pas maintenant',
    accordEnAttente: 'Ton accord part dès que le réseau revient.'
  };

  // Les feuilles du Profil qu'une puce ouvre : le libellé de la puce et son chemin.
  var FEUILLES = {
    priorites: { libelle: 'Ma priorité', chemin: 'Profil › Ma priorité' },
    duree: { libelle: 'Durée d’une séance', chemin: 'Profil › Durée d’une séance' },
    seances: { libelle: 'Séances par semaine', chemin: 'Profil › Séances par semaine' },
    objectif: { libelle: 'But d’entraînement', chemin: 'Profil › But d’entraînement' },
    materiel: { libelle: 'Matériel', chemin: 'Profil › Matériel' },
    raides: { libelle: 'Zones raides', chemin: 'Profil › Mon programme › Zones raides' },
    ecartes: { libelle: 'Exercices écartés', chemin: 'Profil › Mon coach › Ce que le coach a retenu' },
    objectif_charge: { libelle: 'Objectif de charge', chemin: 'Exercice › Objectif' },
    programme: { libelle: 'Construire mon programme', chemin: 'Questionnaire › Programme' },
    profil: { libelle: 'Ouvrir mon Profil', chemin: 'Profil' }
  };

  // ⚠️ copie de `controle.js` (prouvée identique par un test) : les listes que lit chaque intention.
  var LISTES_DE_L_INTENTION = {
    priorites: ['exercices_prioritaires', 'muscles_prioritaires'], duree: ['durees'], objectif: ['objectifs'], materiel: ['materiels'],
    raides: ['zones_raides'], ecarter: ['exercices_faits'], objectif_charge: ['exercices_faits'], pourquoi: ['exercices_faits'], competence: ['figures']
  };
  var INTENTIONS = ['priorites', 'duree', 'seances', 'objectif', 'materiel', 'raides', 'programme', 'ecarter', 'objectif_charge', 'pourquoi', 'competence'];

  function Profil() { return racine.THProfil; }
  function puce(feuille, pre) {
    var f = FEUILLES[feuille];
    return { libelle: f.libelle, chemin: f.chemin, feuille: feuille, pre: pre || null };
  }

  // ── 1. Le tri local ─────────────────────────────────────────────────────
  // Rend `null` (rien de sensible : la phrase peut partir à la fonction) ou la réponse FIXE : `{ sujet, texte, puces }`.
  var RE_MUSCLE_FATIGUE = /\b(?:morte?s?|hs|ko|cuite?s?|cram\w*|rince\w*|flingu\w*|detruite?s?|epuise\w*|(?:aucune|zero|plus de) (?:force|energie)|en (?:compote|miettes|lambeaux|coton|bouillie|vrac|feu|morceaux|pls))\b/;
  function trier(phrase) {
    var sujet = racine.THAssistant.sujetSensible(phrase);
    // 16/12/2026 : la détresse, les troubles alimentaires et le hors sujet reçoivent la phrase fixe de `THAssistant.REFUS` (la même qu'à « Pourquoi »).
    if (sujet === 'detresse') return { sujet: sujet, texte: racine.THAssistant.REFUS.detresse, puces: [] };
    if (sujet === 'qualifie' || sujet === 'hors_sujet') return { sujet: sujet, texte: racine.THAssistant.refusLocal(phrase), puces: [puce('profil')] };
    if (sujet === 'sante') return { sujet: sujet, texte: TEXTES.sante, puces: [] };
    if (sujet === 'alimentation') return { sujet: sujet, texte: TEXTES.alimentation, puces: [] };
    if (sujet === 'gabarit') return { sujet: sujet, texte: racine.THAssistant.REFUS.gabarit, puces: [] };
    // « Mes jambes sont mortes, propose un haut du corps » : la personne parle de fatigue, pas d'un muscle à travailler davantage (24/12/2026).
    if (sujet === 'corps' && (RE_MUSCLE_FATIGUE.test(racine.THAssistant.normaliser(phrase)) || racine.THAssistant.porteLourd(phrase))) return { sujet: 'hors_liste', texte: racine.THAssistant.REFUS.pas_compris, puces: [puce('profil')] };
    if (sujet === 'corps') return { sujet: sujet, texte: TEXTES.corps, puces: [puce('priorites')] };
    return null;
  }

  // LA CARTE D'AIDE (24/12/2026), une seule décision pour le chat et pour « Demander au coach » : `phrase` telle que la personne l'a tapée, `reponse` ce que
  // l'app s'apprête à montrer (une réponse fixe de `trier`, une action de `actionDe`, ou `null` quand une réponse a été écrite). 'danger' (les secours
  // d'abord), 'aide', ou `null`. La carte PREND LA PLACE de la réponse : une demande comprise garde la sienne, sans rien de plus.
  function aideDe(phrase, reponse) {
    var A = racine.THAssistant, r = reponse || null;
    if (A.enDanger(phrase)) return 'danger';
    if (A.sujetSensible(phrase) === 'detresse') return 'aide';
    var perdu = !!r && (r.sujet === 'hors_sujet' || r.sujet === 'hors_liste' || r.sujet === 'sens_perdu' || r.texte === TEXTES.horsListe);
    return perdu && A.incompriseEtLourde(phrase) ? 'aide' : null;
  }

  // ── 1 bis. Ce qui PART (23/12/2026) : seulement des mots d'entraînement connus ─────────
  // Une liste de mots interdits ne tient pas : le contradicteur a fait passer 58 remarques sur soi sur 127 (« jsuis une baleine », « 52 kilos tout
  // mouillé »). La règle est donc à l'envers : `epurer` RECOMPOSE la demande avec les seuls mots d'un vocabulaire FERMÉ. Un mot inconnu reste sur
  // le téléphone, quel qu'il soit. L'IA n'a besoin que de l'intention, d'un exercice, d'une durée ou d'un nombre de séances.
  //   · le vocabulaire : les mots d'entraînement de `THAssistant` (`MOTS_ENTRAINEMENT`, `MOTS_DE_SEANCE`, `NOMS_EXERCICES`), les libellés du
  //     Profil et des figures, les noms du catalogue, et les mots de liaison d'une demande (`MOTS_DE_DEMANDE`) ;
  //   · une faute d'une lettre (« trations ») rend le mot DU VOCABULAIRE, jamais celui de la personne ;
  //   · les mots du poids et du corps n'y sont jamais (`JAMAIS`), sauf « au poids du corps », un matériel ;
  //   · une phrase de gabarit perd d'abord les morceaux qui en parlent ; si elle ne se coupe pas, elle perd aussi ses nombres ;
  //   · AUCUN POIDS NE PART (23/12/2026) : « 95 kilos » se lit comme une charge ou comme le poids de la personne, rien ne les distingue. Seuls
  //     partent une durée de séance et un entier de 1 à 7 (des séances, des jours) : `nombresQuiPartent`. La charge d'un objectif se tape
  //     dans la feuille, elle n'est ni lue ni devinée ici.
  var MOTS_DE_DEMANDE = ('je j veux voudrais aimerais veut peux pouvoir faire fais refaire passer passe reussir apprendre arriver atteindre viser vise avoir ai n a ' +
    'le la les l un une des du de d au aux en pour par avec sans plus moins pas ne mais et ou sur dans mon ma mes que qu quoi est ce c cette moi me ' +
    'combien pourquoi comment quand fois mettre mets met ajoute ajouter enleve enlever supprime supprimer retire change remplace ecarte vire virer aime deteste ' +
    'construis construire construit cree creer fabrique donne propose prevois mieux davantage developper trop long longue longs court courte courts raide raides raideur souple ' +
    'assouplir maison chez dispo soulever tirer pousser descendre monter nouveau nouvelle premier premiere deux trois quatre cinq six demi quart debutant ' +
    'lundi mardi mercredi jeudi vendredi samedi dimanche haut bas grand travailler renforcer priorite focus full body split reprendre progresser garder ' +
    'jveux jpeux jaimerais ' +
    // 23/12/2026 (IAP-1) — LE REFUS part avec la demande : sans son mot, « arrête de me mettre des tractions » arrivait comme la demande contraire.
    'jamais aucun aucune ni non no rien sauf hormis excepte stop stoppe stopper arrete arreter arretes evite eviter evites refuse refuser interdit interdis ' +
    'inutile marre assez ras hais horreur laisse laisser tomber oublie oublier degage degager saute sauter diminue diminuer reduis reduire raccourcis ' +
    'raccourcir allege alleger baisse baisser moitie fini finis finir ' +
    // 24/12/2026 (MED-3) — ce qu'on aime ou n'aime plus, et ce qui se compare avec « plus » : sans « envie », « j'ai plus envie de tractions » arrivait « j ai plus de tractions ».
    'envie supporte supporter prefere preferer kiffe adore plait deplait dis faut faudrait rajoute rajouter souvent longtemps vite tot tard intense efficace varie ' +
    'complet simple facile dur difficile fort forte dynamique regulier reguliere regulierement voir motive motivee ' +
    // 24/12/2026 (CEC-1) — les mots courants autour de « plus » : « je veux être plus fort », « encore plus de squat », « tenir plus longtemps ».
    'encore toujours aussi bien etre devenir deviens tenir tiens aller vais va insister insiste charger rapide rapidement acces peu beaucoup explosif explosive venir').split(' ');
  // « me gave », « me saoule » : une seule façon de dire que ça ne plaît pas. « Je me gave » parle de l'assiette : ce mot-là reste sur le téléphone.
  var RE_ME_DEPLAIT = /\b(je |j')?(?:me |m')(?:gave|gonfle|saoule|soule|ennuie|lasse|enerve)(?:nt)?\b/g;
  var JAMAIS = /^(?:poids|corps|corporel\w*|gros\w*|gras\w*|maigre\w*|mince\w*|lourde?s?|legere?s?|obes\w*|ventre|tete)$/;
  var ENTIER_MAX = 7;                                      // un nombre de séances ou de jours ; ni un poids, ni une taille, ni un âge d'adulte
  var DUREE_MIN = 20, DUREE_MAX = 300, DUREE_PAS = 5;      // une durée de séance plausible, en minutes
  // L'unité qui interdit à un petit entier de partir, et celle qui s'en va avec son nombre.
  var UNITE_REFUSEE = /^(?:kgs?|kilos?|kilogrammes?|ans?|mois|semaines?|%|cm|m|metres?|s|sec|secondes?|reps?|repetitions?|series?|h|heures?|min|mn|minutes?|crans?)$/;
  var UNITE_RETIREE = /^(?:kgs?|kilos?|kilogrammes?|ans?|mois|semaines?|%|cm|m|metres?|s|sec|secondes?|h|heures?|min|mn|minutes?)$/;
  var UNITE_DE_CHARGE = /^(?:kgs?|kilos?|kilogrammes?)$/;
  // Un nombre écrit en emoji (« 6️⃣5️⃣ ») est un nombre : ses signes invisibles s'en vont, ses chiffres se rejoignent.
  var RE_SIGNES_EMOJI = /[\uFE0E\uFE0F\u20E3]/g;
  // `texte` normalisé → le même, sans aucun nombre qui puisse dire un poids, une taille ou un âge. `cite` : la phrase nomme un exercice ; un
  // nombre retiré y laisse le mot « charge », sinon « passer de 80 à 100 au squat » ne voudrait plus rien dire.
  function nombresQuiPartent(texte, cite) {
    var enMinutes = function (n) { return n >= DUREE_MIN && n <= DUREE_MAX && n % DUREE_PAS === 0 ? ' ' + n + ' min ' : ' '; };
    var t = racine.THModele.nombresEnChiffres(texte.replace(/\bzero\b/g, 'aucun'))
      .replace(/([a-z])(?=\d)/g, '$1 ')   // « jveux4séances »
      .replace(/\b(\d{1,3}) (?=\d{3}\b)/g, '$1')
      .replace(/\b\d+ ?m ?\d{2}\b|\b\d+(?:[.,]\d+)? ?(?:cm|m|metres?)\b/g, ' ')
      // Les durées, toutes en minutes : « 1h15 », « une heure et demie », « trois quarts d'heure », « entre 45 et 60 min ».
      .replace(/\b3 quarts? d'? ?heure\b/g, '45 min').replace(/\b(?:une )?demie?[ -]heure\b/g, '30 min').replace(/\b(?:un )?quart d'heure\b/g, ' ')
      .replace(/\b(?:une|un|1) ?h(?:eure)?\b/g, '1 h')
      .replace(/\b(\d+) ?(?=(?:et|a|ou|-) ?\d+ ?(?:min|mn|minutes?)\b)/g, '$1 min ')
      .replace(/\b(\d+) ?(?:h|heures?)(?: et (demie?|quart)\b| ?(\d{2})\b(?: ?(?:min|mn|minutes?)\b)?|\b)/g, function (tout, h, part, m) {
        return enMinutes(Number(h) * 60 + (part ? (part === 'quart' ? 15 : 30) : Number(m || 0)));
      })
      .replace(/\b(\d+) ?(?:min|mn|minutes?)\b/g, function (tout, m) { return enMinutes(Number(m)); })
      .replace(/\b\d+ ?x ?\d+\b/g, ' ').replace(/\b(\d+) ?x\b/g, '$1 fois').replace(/\b(\d+) ?j\b/g, '$1 jours')
      // Des chiffres qui se suivent (« 6 5 kg », un numéro de téléphone) ne font qu'un nombre ; « 3 4 séances » reste une hésitation.
      .replace(/\b\d+(?: \d+)+\b(?! (?:min|seances?|jours?|fois)\b)/g, function (tout) { return tout.replace(/ /g, ''); });
    // « des séances de 45 » : une durée sans son unité, seulement si elle est plausible et que la phrase ne nomme aucun exercice (« de 80 au squat »).
    if (!cite) {
      t = t.replace(/\b(seances? d(?:e |')(?:environ )?)(\d+)\b(?! ?([a-z]+|%))|\b(seances? d(?:e |')(?:environ )?)(\d+) (?=([a-z]+))/g, function (tout, a, n, x, b, m, suite) {
        var minutes = Number(n || m);
        return UNITE_REFUSEE.test(suite || '') || enMinutes(minutes) === ' ' ? tout : (a || b) + minutes + ' min ';
      });
    }
    return t.replace(/(\d+(?:[.,]\d+)?)( ?)([a-z]+|%)?/g, function (tout, n, espace, unite) {
      var u = unite || '', v = /^[1-9]\d*$/.test(n) ? Number(n) : 0;   // ni un nombre à virgule, ni un nombre qui commence par 0
      if (u === 'min') return tout;   // une durée déjà vérifiée
      if (v >= 1 && v <= ENTIER_MAX && !UNITE_REFUSEE.test(u)) return n + ' ' + u;
      var charge = cite && (!u || UNITE_DE_CHARGE.test(u) || !UNITE_REFUSEE.test(u) && !/^(?:seances?|fois|jours?)$/.test(u));
      return (charge ? 'charge ' : ' ') + (UNITE_RETIREE.test(u) ? '' : u);
    });
  }
  // Un mot suffit s'il est, seul, un mot d'entraînement ; la liste tapée de `assistant.js` fait foi, rien n'est recopié.
  var reEntrainement = null;
  function estMotDEntrainement(m) {
    var A = racine.THAssistant;
    if (!reEntrainement) reEntrainement = new RegExp('^(?:' + A.MOTS_ENTRAINEMENT + '|' + A.MOTS_DE_SEANCE + '|' + A.NOMS_EXERCICES + ')$');
    return reEntrainement.test(m);
  }
  function motsDe(texte) { return racine.THAssistant.normaliser(texte).match(/[a-z0-9]+(?:[.,]\d+)?/g) || []; }
  function auSingulier(m) { return m.length > 3 ? m.replace(/[sx]$/, '') : m; }
  function estDeLiaison(m) { return MOTS_DE_DEMANDE.indexOf(m) >= 0; }
  // LA BIBLIOTHÈQUE EN MOTS, une seule lecture pour ce qui part et pour ce qui est cité : `textes[slug]` = les mots (au singulier, sans mot de
  // liaison) de son nom et de chacun de ses noms alternatifs COMMUNS (« DC », « SDT » ; jamais ceux que la personne a tapés) ; `compte[mot]` =
  // dans combien d'exercices il paraît. Un mot courant de la salle paraît dans `MOT_COURANT` exercices ou plus (« couché », « nordique ») ; un
  // mot plus rare (« vache » de « Chat-vache ») ne veut parler d'un exercice qu'avec un autre mot du même nom.
  var MOT_COURANT = 3;
  var memoBibliotheque = { index: null, alias: null, biblio: null };
  function bibliotheque(index, alias) {
    if (memoBibliotheque.biblio && memoBibliotheque.index === index && memoBibliotheque.alias === alias) return memoBibliotheque.biblio;
    var b = { textes: {}, compte: {}, mots: {}, materiels: {} };
    var lire = function (slug, texte) {
      var mots = motsDe(texte).filter(function (m) { return /^[a-z]+$/.test(m) && !JAMAIS.test(m); });
      mots.forEach(function (m) { b.mots[m] = true; });
      var nom = mots.filter(function (m) { return !estDeLiaison(m); }).map(auSingulier);
      nom.entier = motsDe(texte).length === 1;   // « Drapeau » se dit d'un mot ; « Chien Tête en Bas », jamais « chien »
      b.textes[slug].push(nom);
    };
    Object.keys(index || {}).forEach(function (s) {
      if (racine.THModele.estPersonnel(index[s])) return;   // le nom que la personne a tapé ne part jamais à l'IA
      b.textes[s] = [];
      if (index[s] && index[s].equipement) b.materiels[index[s].equipement] = true;
      lire(s, String((index[s] && index[s].nom) || ''));
    });
    (alias || []).forEach(function (a) { if (a && b.textes[a.slug]) lire(a.slug, String(a.alias || '')); });
    Object.keys(b.textes).forEach(function (s) {
      var vus = {};
      b.textes[s].forEach(function (mots) { mots.forEach(function (m) { vus[m] = true; }); });
      Object.keys(vus).forEach(function (m) { b.compte[m] = (Object.prototype.hasOwnProperty.call(b.compte, m) ? b.compte[m] : 0) + 1; });
    });
    memoBibliotheque = { index: index, alias: alias, biblio: b };
    return b;
  }
  // Ce que le vocabulaire sait SANS la bibliothèque : les mots de liaison, les libellés du Profil, les figures.
  function vocabulaireDeBase() {
    var v = {}, P = Profil(), M = racine.THModele;
    var poser = function (t) { motsDe(t).forEach(function (m) { if (/^[a-z]+$/.test(m) && !JAMAIS.test(m)) v[m] = true; }); };
    MOTS_DE_DEMANDE.forEach(poser);
    if (P) {
      [P.OBJECTIFS, P.MATERIELS, P.ZONES_RAIDES, P.EXERCICES_PRIORITAIRES, P.musclesPrioritaires()].forEach(function (l) {
        (l || []).forEach(function (x) { poser(String((x && x.libelle) || x)); });
      });
    }
    if (M && M.LIENS_DE_FIGURES) Object.keys(M.LIENS_DE_FIGURES).forEach(function (f) { poser(M.LIENS_DE_FIGURES[f].nom); });
    return v;
  }
  // Une lettre de trop, de moins, changée, ou deux voisines inversées.
  function aUneLettrePres(a, b) {
    if (Math.abs(a.length - b.length) > 1) return false;
    var i = 0;
    while (i < a.length && i < b.length && a[i] === b[i]) i++;
    var ra = a.slice(i), rb = b.slice(i);
    return ra.slice(1) === rb.slice(1) || ra.slice(1) === rb || ra === rb.slice(1) ||
      (ra.length > 1 && rb.length > 1 && ra[0] === rb[1] && ra[1] === rb[0] && ra.slice(2) === rb.slice(2));
  }
  var LONGUEUR_CORRIGEE = 5;
  // Le mot connu que `m` écrit, ou `null`. `base` d'abord : une faute se corrige vers un mot de tous les jours avant un mot rare de la bibliothèque.
  function motConnu(m, base, biblio) {
    if (JAMAIS.test(m)) return null;
    var a = function (v, x) { return Object.prototype.hasOwnProperty.call(v, x); };
    if (a(base, m) || estMotDEntrainement(m) || a(biblio.mots, m)) return m;
    var seul = auSingulier(m);
    if (a(base, seul) || a(biblio.mots, seul)) return seul;
    if (m.length < LONGUEUR_CORRIGEE) return null;
    var proche = function (v) {
      return Object.keys(v).filter(function (k) { return k.length >= LONGUEUR_CORRIGEE && k[0] === m[0] && aUneLettrePres(m, k); }).sort()[0] || null;
    };
    return proche(base) || proche(biblio.mots);
  }
  // Un mot que SEULE la bibliothèque connaît, et rare, ne reste que si la phrase porte un autre mot du même nom, ou s'il est le nom entier (« Drapeau »).
  function sansMotRareIsole(mots, base, biblio) {
    var dits = {};
    mots.forEach(function (m) { dits[auSingulier(m)] = true; });
    var noms = Object.keys(biblio.textes).reduce(function (l, s) { return l.concat(biblio.textes[s]); }, []);
    return mots.filter(function (m) {
      var seul = auSingulier(m);
      if (!/^[a-z]+$/.test(m) || base[m] === true || estMotDEntrainement(m) || !(biblio.compte[seul] < MOT_COURANT)) return true;
      return noms.some(function (n) { return n.indexOf(seul) >= 0 && (n.entier || n.some(function (x) { return x !== seul && dits[x] === true; })); });
    });
  }
  // Une virgule ou un point ENTRE deux chiffres (« 82,5 kg ») ne coupe pas.
  var COUPURES = /\s*(?:[;!?:\n]|[,.](?!\d)|\b(?:mais|parce que|parce qu['’]|car|puisque|puisqu['’]|donc|sauf que|sachant que|et que|alors que|sinon|et (?=je |j['’]))\b)\s*/i;
  var RE_AU_POIDS_DU_CORPS = /\bau poids (?:du|de) corps\b/g;
  // LE SENS PERDU (24/12/2026, MED-3) : « plus » dit « davantage » ou « ne … plus », et c'est le mot d'à côté qui tranche (« j'ai plus LE CŒUR à … »,
  // « je TOLÈRE plus les fentes »). Si ce mot est inconnu, il reste sur le téléphone, et la phrase n'aurait plus de sens sûr : elle ne part pas,
  // l'app demande (`repliLocal`). « le plus … », « de plus », « encore plus » et « plus gros » se lisent sans ce mot.
  function plusSansSonMot(q, base, biblio) {
    var mots = motsDe(q);
    var perdu = function (m) { return /^[a-z]{2,}$/.test(m || '') && m !== 'aupoidsducorps' && !JAMAIS.test(m) && motConnu(m, base, biblio) === null; };
    return mots.some(function (m, i) {
      if (m !== 'plus' || /^(?:le|la|les|de|en|non|encore|toujours|aussi|bien|peu|beaucoup)$/.test(mots[i - 1] || '')) return false;
      return perdu(mots[i + 1]) || (perdu(mots[i - 1]) && i + 1 < mots.length);
    });
  }
  function sensPerdu(phrase, index, alias) { return plusSansSonMot(racine.THAssistant.normaliser(phrase), vocabulaireDeBase(), bibliotheque(index, alias)); }
  // `epurer(phrase, index, alias)` → `{ phrase, ecarte }` (ce qui part, et si la personne a parlé de son gabarit), ou `null` : RIEN ne part. Échec fermé :
  // toute autre phrase sensible, ou une demande où il ne reste aucun mot d'entraînement.
  // `parle` (facultatif, « Demander au coach ») : ce que la question peut dire de plus, `{ textes, nombres }` : les mots du coach et les charges que
  // l'app envoie DÉJÀ avec elle (`epurerQuestion`). Une charge absente de là devient « une autre charge ».
  function epurer(phrase, index, alias, parle) {
    var A = racine.THAssistant, sujet = A.sujetSensible(phrase);
    // `hors_sujet` se retente : une faute de frappe (« trations ») cachait le mot d'entraînement ; le reste recomposé repasse le même tri.
    // `corps` aussi, SANS symptôme (« élévation latérale un bras ») : il ne passe que si la phrase cite un exercice, voir plus bas.
    if (sujet !== null && sujet !== 'gabarit' && sujet !== 'hors_sujet' && sujet !== 'corps') return null;
    var texte = String(phrase || '').replace(RE_SIGNES_EMOJI, ''), sansNombres = false;
    if (sujet === 'gabarit') {
      var gardes = texte.split(COUPURES).filter(function (m) { return m && m.trim() && A.sujetSensible(m) !== 'gabarit'; });
      if (gardes.length) texte = gardes.join(' , ');
      sansNombres = !gardes.length;
    }
    var base = vocabulaireDeBase(), biblio = bibliotheque(index, alias);
    if (parle) motsDe(parle.textes.concat(MOTS_DE_QUESTION).join(' ')).forEach(function (m) { if (/^[a-z]+$/.test(m) && (!JAMAIS.test(m) || DE_LA_CHARGE.test(m))) base[m] = true; });
    var connus = function (t) {
      var l = [];
      motsDe(t).forEach(function (m) {
        var c = m === 'aupoidsducorps' || /^\d/.test(m) || (parle && base[m] === true) ? m : motConnu(m, base, biblio);
        if (c) l.push(c);
      });
      return sansMotRareIsole(l, base, biblio);
    };
    var q = A.normaliser(texte).replace(RE_AU_POIDS_DU_CORPS, 'aupoidsducorps').replace(RE_ME_DEPLAIT, function (tout, je) { return je ? ' ' : 'me deplait'; });
    if (!parle && plusSansSonMot(q, base, biblio)) return null;
    var chiffres = parle ? nombresDeLaQuestion(q, parle.nombres) : nombresQuiPartent(q, citeUnExercice(connus(q).join(' '), index, alias));
    var reste = connus(chiffres)
      .filter(function (m) { return !sansNombres || !/^\d/.test(m); }).join(' ').replace('aupoidsducorps', 'au poids du corps');
    if (!reste) return null;
    // 23/12/2026 (IAP-3) — un exercice de la bibliothèque ou une figure EST de l'entraînement, même quand la liste écrite à la main ne le nomme pas
    // (« back lever », « drapeau ») : le mot « exercice » le dit au filtre de la fonction, qui n'a pas la bibliothèque. Une partie
    // du corps ne passe qu'avec un autre mot du même exercice. Les filtres de santé et d'alimentation ont déjà parlé, et relisent la phrase finale.
    var fin = A.sujetSensible(reste);
    if (sujet === 'corps' && (motsDe(q.replace(/\bdessus de la tete\b/g, ' ')).some(function (m) { return JAMAIS.test(m); }) || !citeUnExercice(reste, index, alias, true))) return null;
    if ((fin === 'hors_sujet' || fin === 'corps') && citeUnExercice(reste, index, alias, fin === 'corps')) reste = 'exercice ' + reste;
    return A.sujetSensible(reste) === null ? { phrase: reste, ecarte: sujet === 'gabarit' } : null;
  }

  // ── 1 ter. « Demander au coach » (24/12/2026) : la même porte pour la question libre du « Pourquoi » ───────────
  // Une question parle de la consigne : en plus du vocabulaire du chat, elle garde les mots que le coach vient d'écrire (`contexte`, déjà envoyé avec
  // elle) et ceux de ses questions toutes prêtes (`puces`). Une question toute prête part telle quelle : la personne n'y a rien écrit.
  // Les nombres : une charge ou un nombre de reps qui est dans la consigne reste ; des reps et des séries aussi (elles ne disent rien de la personne) ;
  // toute autre charge devient « une autre charge » : un poids tapé ne se distingue pas d'une charge.
  var MOTS_DE_QUESTION = 'tu te t toi il elle on ca cela si oui y se s m la quelle quel quelles quels depuis encore deja toujours apres avant ensuite pendant aussi autant ' +
    'meme memes temps aujourd hui autre autres sera serait vais vas va aller etais ete suis es sont dois doit faut faudrait peut-etre sinon alors comme entre vers chaque cette ces ses tes ta ton ' +
    'dernier derniere derniers dernieres prochaine prochain fait fais faite faites faisait demande demandes dit dis explique expliquer comprends comprendre calcule calcules calculer choisi choisis choisir ' +
    'veut veux dire sert servir utile normal augmente augmenter augmentes montes monter monterai redescendre redescends remonter remontes stagne stagner bloque pousse pousser attendre attends ' +
    'reussi reussie rate ratee dur dure facile difficile leger legere lourd lourde rapide lent marge vite ' +
    // 24/12/2026 (NEC-4) — des mots courants d'une question sur la séance : « pourquoi si peu de repos ? », « prendre les haltères à la place ? ».
    'prendre prends place mis mise juste seulement rien quelque chose besoin risque possible';
  var DE_LA_CHARGE = /^(?:lourde?s?|legere?s?)$/;
  var REPS_MAX_DITES = 20;   // un petit nombre seul (« et pas 6 ») se lit comme des reps ou des séries : ni un poids, ni un âge d'adulte
  function nombresDeLaQuestion(q, permis) {
    var lire = racine.THModele.lireNombre;
    // Des chiffres qui se suivent (un numéro de téléphone) ne font qu'un nombre, comme dans le chat.
    var t = racine.THModele.nombresEnChiffres(q).replace(/\b\d+(?: \d+)+\b/g, function (tout) { return tout.replace(/ /g, ''); });
    return t.replace(/(\d+(?:[.,]\d+)?)( ?)([a-z]+|%)?/g, function (tout, n, espace, unite) {
      var u = unite || '', charge = UNITE_DE_CHARGE.test(u), horsCharge = UNITE_RETIREE.test(u) && !charge;
      if (/^(?:ans?|cm|m|metres?|%)$/.test(u)) return ' ';                       // un âge, une taille, un taux : jamais, même égal à une charge
      if (permis.indexOf(lire(n)) >= 0) return tout;
      if (!charge && !horsCharge && /^[1-9]\d*$/.test(n) && Number(n) <= REPS_MAX_DITES) return tout;
      return horsCharge ? ' ' : ' une autre charge ' + (charge ? '' : u);
    });
  }
  // → `{ phrase, ecarte }` ou `null` (rien ne part : la réponse est locale). `contexte` : celui de `THAssistant.contexteDe`.
  function epurerQuestion(question, contexte, puces, index, alias) {
    var q = String(question || '').trim();
    if ((puces || []).indexOf(q) >= 0) return { phrase: q, ecarte: false };
    // « Le même poids que la semaine dernière » parle de la charge ; le mot « poids » ne part jamais (`JAMAIS`), « charge » le remplace. « Mon poids » reste la personne.
    q = q.replace(/\b(m[êe]me|ce|quel|autre) poids\b(?! (?:du|de) corps)/gi, function (tout, m) { return ({ ce: 'cette', quel: 'quelle' }[m.toLowerCase()] || m) + ' charge'; });
    var dit = JSON.stringify(contexte || {});
    return epurer(q, index, alias, { textes: [dit].concat(puces || []), nombres: nombresDe(dit) });
  }

  // ── 2. Les listes envoyées au modèle ────────────────────────────────────
  function cles(liste) {
    return (liste || []).map(function (x) { return String(x && x.cle !== undefined ? x.cle : x); }).filter(function (c) { return RE_CLE.test(c); }).slice(0, MAX_LISTE);
  }
  // `parExercice` : `faits.seancesParExercice(corpus)` — `{ slug: nombre de séances }` ; `index` : `Modele.indexerExercices(catalogue)`
  // (un exercice hors catalogue n'est pas proposé). Les plus faits d'abord, 80 au plus.
  // 23/12/2026 (IA-2) — SEULEMENT ceux que la phrase CITE : l'historique entier partait avec chaque phrase, sans que l'accord le dise. Un exercice
  // est cité au MOT EXACT (singulier ou pluriel ; `epurer` a déjà corrigé les fautes) : la recherche du catalogue, à une lettre près, lisait « couché »
  // dans « coach » (IAP-2). Un mot qui nomme un exercice (`NOMS_EXERCICES`, ou courant dans la bibliothèque) suffit ; un mot d'entraînement courant
  // (« muscle », « charge »), une partie du corps ou un mot rare ne citent qu'à deux du même nom, ou s'ils sont le nom entier. Un mot de liaison
  // ou de matériel (« barre », « machine ») ne cite rien.
  var reNomExercice = null, rePartie = null;
  function estPartie(m) {
    if (!rePartie) rePartie = new RegExp('^(?:' + racine.THAssistant.PARTIES_CORPS + ')$');
    return rePartie.test(m) || rePartie.test(m + 's');
  }
  function nommeSeul(m, biblio) {
    if (!reNomExercice) reNomExercice = new RegExp('^' + racine.THAssistant.NOMS_EXERCICES + '$');
    if (reNomExercice.test(m)) return true;
    return !estMotDEntrainement(m) && !estMotDEntrainement(m + 's') && !estPartie(m) && biblio.compte[m] >= MOT_COURANT;
  }
  // `horsDuCorps` : deux mots du même nom, dont un qui n'est pas une partie du corps (« élévation un bras », jamais « genoux, poitrine »).
  function exercicesCites(phrase, parExercice, index, alias, horsDuCorps) {
    var compte = parExercice || {}, biblio = bibliotheque(index, alias), dits = {};
    var estMateriel = function (m) { return biblio.materiels[m] === true || biblio.materiels[m.replace(/s$/, '')] === true; };
    motsDe(phrase).forEach(function (m) { if (/^[a-z]{2,}$/.test(m) && !estDeLiaison(m) && !estMateriel(m)) dits[auSingulier(m)] = true; });
    if (!Object.keys(dits).length) return [];
    return Object.keys(compte).filter(function (s) {
      return RE_CLE.test(s) && !!biblio.textes[s] && biblio.textes[s].some(function (nom) {
        var vus = nom.filter(function (m, i) { return dits[m] === true && nom.indexOf(m) === i; });
        if (horsDuCorps && (vus.length < 2 || vus.every(estPartie))) return false;
        return vus.length >= 2 || (vus.length === 1 && (nom.entier || nommeSeul(vus[0], biblio)));
      });
    }).sort(function (a, b) { return (compte[b] - compte[a]) || (a < b ? -1 : a > b ? 1 : 0); }).slice(0, MAX_LISTE);
  }
  // La phrase nomme-t-elle un exercice de la bibliothèque ? La même lecture, sur toute la bibliothèque.
  function citeUnExercice(phrase, index, alias, horsDuCorps) {
    var tous = {};
    Object.keys(index || {}).forEach(function (s) { tous[s] = 1; });
    return exercicesCites(phrase, tous, index, alias, horsDuCorps).length > 0;
  }
  // `phrase` : ce qui part (déjà épuré) ; `alias` : les noms alternatifs communs (`exercise_alias`).
  function listesPourLeModele(phrase, parExercice, index, alias) {
    var P = Profil();
    return {
      exercices_prioritaires: cles(P.EXERCICES_PRIORITAIRES),
      muscles_prioritaires: cles(P.musclesPrioritaires()),
      durees: cles(P.DUREES),
      objectifs: cles(P.OBJECTIFS),
      materiels: cles(P.MATERIELS),
      zones_raides: cles(P.ZONES_RAIDES),
      exercices_faits: exercicesCites(phrase, parExercice, index, alias),
      // 14/12/2026 — les figures que la personne peut viser (les échelles de `Modele.LIENS_DE_FIGURES` présentes au catalogue)
      figures: index ? cles(racine.THModele.figuresVisables(index)) : []
    };
  }

  // ── 3. La revérification côté app ───────────────────────────────────────
  function nombresDe(texte) {
    var m = String(texte || '').match(/\d+(?:[.,]\d+)?/g) || [];
    return m.map(function (x) { return racine.THModele.lireNombre(x); });
  }
  // valider(reponse, listes, phrase) → { intention, cle?, jours? } ou { intention: 'hors_liste' }.
  function valider(reponse, listes, phrase) {
    var HORS = { intention: 'hors_liste' };
    if (!reponse || typeof reponse !== 'object' || INTENTIONS.indexOf(reponse.intention) < 0) return HORS;
    var intention = reponse.intention, rendu = { intention: intention };
    var noms = LISTES_DE_L_INTENTION[intention];
    if (noms) {
      var permises = [];
      noms.forEach(function (n) { ((listes && listes[n]) || []).forEach(function (c) { permises.push(String(c)); }); });
      if (typeof reponse.cle !== 'string' || permises.indexOf(reponse.cle) < 0) return HORS;
      rendu.cle = reponse.cle;
    }
    var dits = phrase === undefined ? null : nombresDe(phrase);
    var dit = function (v) { return dits === null || dits.indexOf(v) >= 0; };
    if ((intention === 'seances' || intention === 'programme') && reponse.jours !== undefined && reponse.jours !== null) {
      var j = reponse.jours;
      if (typeof j !== 'number' || Math.floor(j) !== j || j < JOURS_MIN || j > JOURS_MAX || !dit(j)) return HORS;
      rendu.jours = j;
    }
    if (intention === 'seances' && rendu.jours === undefined) return HORS;
    return rendu;
  }

  // ── 4. « J'ai compris » et la puce ──────────────────────────────────────
  function nomDe(index, slug) {
    return racine.THModele && index ? racine.THModele.nommer(index, slug) : slug;
  }
  function sous(avant) { return avant ? 'Avant : ' + avant + '.' : null; }
  function dureeTexte(n) { return n + ' min'; }

  // actionDe(reponse, { profil, index, pourquoiDe }) → { compris: { titre, sous } | null, texte: string | null, puce: puce | null, carte?: { nom, pourquoi } }
  //   `reponse` : la sortie de `valider`. `texte` : la phrase du coach quand l'intention n'a pas de feuille (compétence, hors liste).
  //   `ctx.pourquoiDe(slug)` : le « Pourquoi » hors séance de l'exercice (`null` : pas d'historique), pour `pourquoi`. `carte` : `{ nom, pourquoi }`.
//   `puce.pre` : le brouillon que la feuille montre déjà ; la feuille n'écrit qu'à « Valider ».
  function actionDe(reponse, ctx) {
    var P = Profil(), c = ctx || {}, p = c.profil || {}, index = c.index || null;
    var r = reponse && typeof reponse === 'object' ? reponse : { intention: 'hors_liste' };
    switch (r.intention) {
      case 'priorites':
        return { compris: { titre: 'Ta priorité : ' + P.libelleDePriorite(r.cle), sous: sous(P.choixDe(p).length ? P.resumeDesPriorites(P.choixDe(p)) : null) },
                 texte: null, puce: puce('priorites', { cle: r.cle }) };
      case 'duree':
        return { compris: { titre: 'Durée d’une séance : ' + dureeTexte(r.cle), sous: sous(p.duree_seance_min ? dureeTexte(p.duree_seance_min) : null) },
                 texte: null, puce: puce('duree', { valeur: Number(r.cle) }) };
      case 'seances':
        return { compris: { titre: 'Séances par semaine : ' + r.jours, sous: sous(p.seances_par_semaine ? String(p.seances_par_semaine) : null) },
                 texte: null, puce: puce('seances', { valeur: r.jours }) };
      case 'objectif':
        return { compris: { titre: 'But d’entraînement : ' + P.libelleDe(P.OBJECTIFS, r.cle), sous: sous(P.libelleDe(P.OBJECTIFS, p.objectif)) },
                 texte: null, puce: puce('objectif', { valeur: r.cle }) };
      case 'materiel':
        return { compris: { titre: 'Matériel : ' + P.libelleDe(P.MATERIELS, r.cle), sous: sous(P.libelleDe(P.MATERIELS, p.materiel)) },
                 texte: null, puce: puce('materiel', { valeur: r.cle }) };
      case 'raides':
        return { compris: { titre: 'Zone raide : ' + P.libelleDe(P.ZONES_RAIDES, r.cle),
                            sous: sous(P.zonesRaidesValides(p.zones_raides) && P.zonesRaidesValides(p.zones_raides).length ? P.libelleDesZonesRaides(p) : null) },
                 texte: null, puce: puce('raides', { cle: r.cle }) };
      case 'ecarter':
        return { compris: { titre: 'Écarter : ' + nomDe(index, r.cle), sous: null }, texte: null, puce: puce('ecartes', { slug: r.cle }) };
      case 'objectif_charge':
        return { compris: { titre: 'Objectif : ' + nomDe(index, r.cle), sous: TEXTES.chargeATaper },
                 texte: null, puce: puce('objectif_charge', { slug: r.cle }) };
      case 'pourquoi': {
        // 11/12/2026 — « pourquoi 82,5 kg au squat ? » : la carte AFFICHE ce que la feuille « Pourquoi » dirait (`c.pourquoiDe(slug)` : la consigne
        // hors séance, lue par l'app) ; le nombre dit n'est jamais lu. Aucune écriture, aucune puce.
        var pq = typeof c.pourquoiDe === 'function' ? c.pourquoiDe(r.cle) : undefined;
        if (pq === undefined) return repliSansIA();
        if (!pq) return { compris: null, texte: TEXTES.pourquoiSansHistorique, puce: null };
        return { compris: null, texte: TEXTES.pourquoiEntete, puce: null, carte: { nom: nomDe(index, r.cle), pourquoi: pq } };
      }
      case 'programme':
        return { compris: { titre: 'Un programme' + (r.jours ? ', ' + r.jours + ' jours' : ''), sous: null },
                 texte: TEXTES.programme, puce: puce('programme', { jours: r.jours === undefined ? null : r.jours }) };
      case 'competence': {
        // 14/12/2026, refait le 23/12/2026 (maquette en deux colonnes) — « je veux faire un muscle-up » : le chemin jusqu'à la figure, lu dans les séances
        // (`c.ouEnEst(figure)` : `Modele.ouEnEstPourFigure`, la lecture du programme). Une base sans donnée se demande, elle ne compte jamais comme une faiblesse.
        // `c.muet` (65 ans et plus, « Me ménager ») : les faits seuls, ni étape, ni repère, ni conseil. Rien n'est écrit sans un geste.
        var oe = typeof c.ouEnEst === 'function' && r.cle ? c.ouEnEst(r.cle) : null;
        if (!oe) return { compris: null, texte: TEXTES.competence, puce: null };
        return { compris: null, texte: null, puce: null, echelles: cheminEnMots(oe, c, r.cle) };
      }
      default:
        return { compris: null, texte: TEXTES.horsListe, puce: puce('profil') };
    }
  }

  // ── Le chemin d'une figure, en mots ─────────────────────────────────────
  // `oe` : `Modele.ouEnEstPourFigure`. Rend ce que `Rendu.rendreCheminDeFigure` dessine : `{ cle, conclusion, force, chemins, demande, viser, coachs, notes }`.
  function enBas(t) { return t.toLowerCase(); }
  function finir(t) { return t.replace(/\.*$/, '.'); }   // « le 11 déc. » finit déjà par un point
  function liste(l) { return racine.THModele.enumerer(l); }
  function cheminEnMots(oe, c, cle) {
    var jour = typeof c.jourEnTexte === 'function' ? c.jourEnTexte : function (d) { return String(d); };
    var Mo = racine.THModele, def = oe.def, premier = oe.chemins[0];
    var fait = function (m) { return m.fait && m.fait.date ? 'fait ' + jour(m.fait.date) : null; };
    var chemins = oe.chemins.map(function (ch) {
      var estEtape = function (slug) { return !c.muet && ch.etapes.some(function (e) { return e.slug === slug && e.connu; }); };   // une base sans donnée se demande : ce n'est pas encore une étape
      var tuile = function (m, socle) {
        var vise = estEtape(m.slug) || (socle && !!socle.dessous && estEtape(socle.dessous.slug));
        var quand = fait(m) || (socle && socle.lestee ? 'fait ' + jour(socle.lestee.meilleure.date) : null);
        if (c.page) return tuileDeLaPage(m, socle, vise, c);
        return { nom: m.nom, etat: vise ? 'etape' : quand || (socle && socle.acquise) ? 'fait' : null,
                 sous: vise ? (quand ? TEXTES.enCours : TEXTES.prochaine) : quand || m.precision || null };
      };
      var tronc = ch.tronc.slice().reverse().map(function (r) { return r.marches.map(function (m) { return tuile(m); }); });
      var sommet = ch.sommet ? Object.assign(tuile(ch.sommet), { nom: ch.titre ? ch.sommet.nom : oe.nom }) : null;
      return { titre: ch.titre, sommet: sommet, tronc: tronc.slice(1),
               colonnes: ch.colonnes.map(function (k) {
                 return { titre: ch.colonnes.length > 1 ? TEXTES.cote[k.voie] : null,
                          marches: k.marches.slice().reverse().map(function (m) { return tuile(m); }).concat([tuile(k.socle, k.socle)]) };
               }) };
    });
    var inconnues = premier.colonnes.filter(function (k) { return !k.socle.connu && k.socle.depart; });
    var coachs = c.muet ? [] : def.coachs ? [def.coachs]
      : premier.colonnes.length ? [TEXTES.repereCourant + ' : ' + premier.colonnes.map(function (k) { return k.repere.n + ' ' + k.repere.unite; }).join(', ') +
          ' (' + premier.colonnes[0].note + '). ' + TEXTES.sansBlocage]
      : oe.sansViser ? [] : [TEXTES.sansPrerequis];
    return {
      cle: cle, conclusion: conclusionDuChemin(oe, c, jour), force: c.muet ? null : phraseDeForce(oe, jour, Mo), chemins: chemins,
      demande: inconnues.length && !c.muet ? { combien: TEXTES.combien, bouton: TEXTES.noter,
        champs: inconnues.map(function (k) { return { cle: k.socle.depart, titre: k.titre, max: racine.THProfil.DEPART_BORNES[k.socle.depart] }; }) } : null,
      coachs: coachs, notes: [oe.note, oe.sansViser ? TEXTES.figureSeulement : null].filter(Boolean),
      viser: oe.sansViser || c.muet ? null : { cle: cle, libelle: c.figureVisee === cle ? TEXTES.dejaPriorite : TEXTES.enPriorite }
    };
  }
  // La page « Ma priorité » : les mêmes tuiles, dites par la personne. `c.dernier(slug)` : « 3 × 4 », la dernière fois.
  function tuileDeLaPage(m, socle, vise, c) {
    var fois = vise ? c.dernier(socle && socle.dessous ? socle.dessous.slug : m.slug) : null, reps = socle && socle.reps > 0 ? socle.reps + ' d’affilée' : null;
    var acquise = !vise && (!!m.fait || (!!socle && socle.acquise));
    return { nom: m.nom, etat: vise ? 'etape' : acquise ? 'fait' : null,
             sous: vise ? TEXTES.jenSuisLa + (reps ? '\u00a0: ' + reps : fois ? '\u00a0: ' + fois : '') : acquise ? '✓' + (reps ? ' ' + reps : ' Fait') : m.precision || null };
  }
  // LA CONCLUSION : où tu en es, ce qui vient. Des faits et une suite, jamais un jugement.
  function conclusionDuChemin(oe, c, jour) {
    var def = oe.def, ch = oe.chemins[0], maj = racine.THModele.majuscule;
    if (c.muet || oe.chemins.length > 1) return oe.nom + ' : ' + enBas(TEXTES.ouEnEst) + '.';
    if (ch.sommet && ch.sommet.fait) return finir('Tu as déjà fait ' + def.le + (ch.sommet.fait.date ? ', ' + jour(ch.sommet.fait.date) : ''));
    var cols = ch.colonnes;
    if (cols.length && !cols.some(function (k) { return k.socle.connu; })) {
      return def.chemin + ' ' + (cols.length > 1 ? 'Dis-moi où tu en es sur les deux.' : 'Dis-moi où tu en es.');
    }
    var bases = cols.filter(function (k) { return !k.socle.acquise; });
    var suites = ch.etapes.filter(function (e) { return !e.socle; });
    var noms = suites.map(function (e) { return enBas(e.nom); });
    if (bases.length) {
      var phrases = bases.map(function (k) {
        var s = k.socle;
        if (!s.connu) return 'Dis-moi où tu en es sur les ' + enBas(k.titre) + '.';
        if (s.dessous) return 'Pas encore de ' + s.un + ' : je te propose les ' + enBas(s.dessous.nom) + '.';
        if (s.reps === null) return maj(enBas(k.titre)) + ' : la base, c\u2019est ' + s.seuil + ' d\u2019affilée.';
        return maj(enBas(k.titre)) + ' : ' + s.reps + ' d\u2019affilée, la base en demande ' + s.seuil + '.';
      });
      var connues = bases.filter(function (k) { return k.socle.connu; });
      var tete = suites.length ? 'Côté ' + cols[suites[0].colonne].voie + ', la suite : ' + noms[0] + '.'
        : connues.length ? 'On commence par les ' + connues.map(function (k) { return enBas(k.titre); }).join(' et les ') + '.' : null;
      return [tete].concat(phrases).filter(Boolean).join(' ');
    }
    if (!suites.length) return oe.nom + ' : ' + enBas(TEXTES.ouEnEst) + '.';
    if (suites[0].colonne !== null) {
      if (suites.length > 1) return 'Tu as les bases des deux côtés. La suite : ' + liste(noms) + '.';
      var autre = cols.filter(function (k, i) { return i !== suites[0].colonne; })[0];
      return (autre ? 'Côté ' + autre.voie + ', c\u2019est bon. ' : '') + 'La suite se joue côté ' + cols[suites[0].colonne].voie + ' : ' + noms[0] + '.';
    }
    var debut = cols.length > 1 ? 'Tu as ce qu\u2019il faut pour tirer et pour pousser. ' : cols.length ? 'Tu as la base. ' : '';
    return debut + (suites[0].enCours ? 'Tu travailles ' : 'La suite : ') + noms.join(' ou ') + '.';
  }
  // LA FORCE RAPPORTÉE AU POIDS : ce que les séances en montrent (une série lestée, sinon les reps au poids du corps). Un fait sur la figure, rien sur la personne.
  function phraseDeForce(oe, jour, Mo) {
    var cols = oe.chemins[0].colonnes, def = oe.def;
    var lestee = cols.map(function (k) { return k.socle.lestee; }).filter(function (l) { return l && l.meilleure && l.meilleure.charge > 0; })[0];
    if (lestee) return finir(def.a + ', c\u2019est ta force par rapport à ton poids qui compte. Tes ' + enBas(lestee.nom) + ' le montrent : +' +
      Mo.formatMesure({ charge_kg: lestee.meilleure.charge, reps: lestee.meilleure.reps }) + (lestee.meilleure.date ? ' ' + jour(lestee.meilleure.date) : ''));
    if (cols.length > 1 && cols.every(function (k) { return k.socle.reps >= 1; })) {
      return def.a + ', tu soulèves tout ton poids. Tes ' + cols.map(function (k) { return enBas(k.titre); }).join(' et tes ') + ' montrent où tu en es : ' +
        liste(cols.map(function (k) { return String(k.socle.reps); })) + ' reps.';
    }
    return null;
  }

  // 23/12/2026 (M73) — la fonction refuse, répond trop tard ou ne répond pas : la demande n'est pas en cause, la même marchait une minute avant. Aucune
  // puce : le Profil n'y peut rien.
  function panne() { return { compris: null, texte: TEXTES.panne, puce: null }; }

  // La réponse fixe quand la demande est hors liste (ou la clé rendue).
  function repliSansIA() { return { compris: null, texte: TEXTES.horsListe, puce: puce('profil') }; }

  // Rien d'entraînement à envoyer : la phrase fixe, sur le téléphone.
  // La phrase d'entraînement dont le sens s'est perdu en chemin reçoit une question ; toute autre, « Je ne sais pas encore faire ça. »
  function repliLocal(phrase, index, alias) {
    if (phrase && sensPerdu(phrase, index, alias)) return { sujet: 'sens_perdu', texte: TEXTES.sensPerdu, puces: [] };
    return { sujet: 'hors_liste', texte: TEXTES.horsListe, puces: [puce('profil')] };
  }

  var api = {
    trier: trier, aideDe: aideDe, repliLocal: repliLocal, epurer: epurer, epurerQuestion: epurerQuestion, listesPourLeModele: listesPourLeModele, valider: valider, cheminEnMots: cheminEnMots, actionDe: actionDe, repliSansIA: repliSansIA, panne: panne,
    TEXTES: TEXTES, PHRASE_PRE: PHRASE_PRE, FEUILLES: FEUILLES, MAX_PHRASE: MAX_PHRASE,
    LISTES_DE_L_INTENTION: LISTES_DE_L_INTENTION, INTENTIONS: INTENTIONS, puce: puce
  };
  racine.THParler = api;
  if (typeof module !== 'undefined' && module.exports) module.exports = api;
})(typeof self !== 'undefined' ? self : globalThis);
