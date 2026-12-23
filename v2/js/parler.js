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
    visee: 'Tu la vises : retirer',
    viseeDite: 'C’est noté : tu vises cette figure. Un programme de calisthénie la travaille dès que je le construis ; tes routines d’aujourd’hui ne changent pas.',
    retireeDite: 'C’est retiré.',
    figureSeulement: 'Je ne la construis pas encore dans ton programme : je te montre seulement où tu en es.',
    sansBlocage: 'C’est un repère, tu peux essayer avant.',
    sansPrerequis: 'Les sources que j’ai lues ne citent aucun prérequis de force dans un autre mouvement.',
    repereCourant: 'Repère courant',
    horsListe: 'Je ne sais pas encore faire ça.',
    panne: 'Je ne peux pas répondre pour l’instant, réessaie plus tard.',
    chargeATaper: 'Tape la charge dans la feuille : elle ne part pas chez l’IA.',
    pourquoiEntete: 'Voilà ce que je te proposerais si tu t’entraînais maintenant.',
    pourquoiSansHistorique: 'Pas encore d’historique sur cet exercice.',
    programme: 'Je te construis ça avec le questionnaire, déjà rempli avec ce que tu m’as dit.',
    accordTitre: 'Avant de parler au coach',
    // Le même gabarit que l'accord de « Demander au coach » (`Rendu.rendreFeuilleAccord`) : un morceau sur deux en gras.
    accord: [['', 'Tes phrases partent chez un service d’IA (Anthropic)', ' pour être comprises, avec les exercices que tu cites, sans ton nom ni ton compte. ', 'Rien n’est gardé dans Trainbase', ', Anthropic les efface sous 30 jours. Je ne lis jamais ce qui touche à ta santé.']],
    accordOk: 'J’ai compris, continuer',
    accordNon: 'Pas maintenant',
    accordEnAttente: 'Ton accord part dès que le réseau revient.'
  };

  // Les feuilles du Profil qu'une puce ouvre : le libellé de la puce et son chemin.
  var FEUILLES = {
    priorites: { libelle: 'Priorités', chemin: 'Profil › Priorités' },
    duree: { libelle: 'Durée d’une séance', chemin: 'Profil › Durée d’une séance' },
    seances: { libelle: 'Séances par semaine', chemin: 'Profil › Séances par semaine' },
    objectif: { libelle: 'But d’entraînement', chemin: 'Profil › But d’entraînement' },
    materiel: { libelle: 'Matériel', chemin: 'Profil › Matériel' },
    raides: { libelle: 'Zones raides', chemin: 'Profil › Zones raides' },
    ecartes: { libelle: 'Exercices écartés', chemin: 'Profil › Exercices écartés' },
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
  function trier(phrase) {
    var sujet = racine.THAssistant.sujetSensible(phrase);
    // 16/12/2026 : la détresse, les troubles alimentaires et le hors sujet reçoivent la phrase fixe de `THAssistant.REFUS` (la même qu'à « Pourquoi »).
    if (sujet === 'detresse') return { sujet: sujet, texte: racine.THAssistant.REFUS.detresse, puces: [] };
    if (sujet === 'qualifie' || sujet === 'hors_sujet') return { sujet: sujet, texte: racine.THAssistant.REFUS[sujet], puces: [puce('profil')] };
    if (sujet === 'sante') return { sujet: sujet, texte: TEXTES.sante, puces: [] };
    if (sujet === 'alimentation') return { sujet: sujet, texte: TEXTES.alimentation, puces: [] };
    if (sujet === 'gabarit') return { sujet: sujet, texte: racine.THAssistant.REFUS.gabarit, puces: [] };
    if (sujet === 'corps') return { sujet: sujet, texte: TEXTES.corps, puces: [puce('priorites')] };
    return null;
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
    'lundi mardi mercredi jeudi vendredi samedi dimanche haut bas grand travailler renforcer priorite focus full body split reprendre progresser garder').split(' ');
  var JAMAIS = /^(?:poids|corps|corporel\w*|gros\w*|gras\w*|maigre\w*|mince\w*|lourde?s?|legere?s?|obes\w*|ventre|tete)$/;
  var ENTIER_MAX = 7;                                      // un nombre de séances ou de jours ; ni un poids, ni une taille, ni un âge d'adulte
  var DUREE_MIN = 20, DUREE_MAX = 300, DUREE_PAS = 5;      // une durée de séance plausible, en minutes
  // L'unité qui interdit à un petit entier de partir, et celle qui s'en va avec son nombre.
  var UNITE_REFUSEE = /^(?:kgs?|kilos?|kilogrammes?|ans?|mois|semaines?|%|cm|m|metres?|s|sec|secondes?|reps?|repetitions?|series?|h|heures?|min|mn|minutes?|crans?)$/;
  var UNITE_RETIREE = /^(?:kgs?|kilos?|kilogrammes?|ans?|mois|semaines?|%|cm|m|metres?|s|sec|secondes?|h|heures?|min|mn|minutes?)$/;
  var UNITE_DE_CHARGE = /^(?:kgs?|kilos?|kilogrammes?)$/;
  // `texte` normalisé → le même, sans aucun nombre qui puisse dire un poids, une taille ou un âge. `cite` : la phrase nomme un exercice ; un
  // nombre retiré y laisse le mot « charge », sinon « passer de 80 à 100 au squat » ne voudrait plus rien dire.
  function nombresQuiPartent(texte, cite) {
    var enMinutes = function (n) { return n >= DUREE_MIN && n <= DUREE_MAX && n % DUREE_PAS === 0 ? ' ' + n + ' min ' : ' '; };
    var t = racine.THModele.nombresEnChiffres(texte)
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
      .replace(/\b\d+ ?x ?\d+\b/g, ' ').replace(/\b(\d+) ?x\b/g, '$1 fois').replace(/\b(\d+) ?j\b/g, '$1 jours');
    return t.replace(/(\d+(?:[.,]\d+)?)( ?)([a-z]+|%)?/g, function (tout, n, espace, unite) {
      var u = unite || '', v = /^\d+$/.test(n) ? Number(n) : 0;   // un nombre à virgule ne part jamais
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
  function vocabulaire(index, alias) {
    var v = {}, P = Profil(), M = racine.THModele;
    var poser = function (t) { motsDe(t).forEach(function (m) { if (/^[a-z]+$/.test(m) && !JAMAIS.test(m)) v[m] = true; }); };
    MOTS_DE_DEMANDE.forEach(poser);
    if (P) {
      [P.OBJECTIFS, P.MATERIELS, P.ZONES_RAIDES, P.EXERCICES_PRIORITAIRES, P.musclesPrioritaires()].forEach(function (l) {
        (l || []).forEach(function (x) { poser(String((x && x.libelle) || x)); });
      });
    }
    if (M && M.LIENS_DE_FIGURES) Object.keys(M.LIENS_DE_FIGURES).forEach(function (f) { poser(M.LIENS_DE_FIGURES[f].nom); });
    Object.keys(index || {}).forEach(function (s) { poser(String((index[s] && index[s].nom) || '')); });
    // Les noms alternatifs COMMUNS du catalogue (« DC », « SDT », « bench »), la même liste que la recherche ; jamais ceux que la personne a tapés.
    (alias || []).forEach(function (a) { poser(String((a && a.alias) || '')); });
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
  function motConnu(m, v) {
    if (JAMAIS.test(m)) return null;
    if (v[m] === true || estMotDEntrainement(m)) return m;
    if (m.length < LONGUEUR_CORRIGEE) return null;
    var proches = Object.keys(v).filter(function (k) { return k.length >= LONGUEUR_CORRIGEE && k[0] === m[0] && aUneLettrePres(m, k); }).sort();
    return proches[0] || null;
  }
  // Une virgule ou un point ENTRE deux chiffres (« 82,5 kg ») ne coupe pas.
  var COUPURES = /\s*(?:[;!?:\n]|[,.](?!\d)|\b(?:mais|parce que|parce qu['’]|car|puisque|puisqu['’]|donc|sauf que|sachant que|et que|alors que|sinon|et (?=je |j['’]))\b)\s*/i;
  var RE_AU_POIDS_DU_CORPS = /\bau poids (?:du|de) corps\b/g;
  // `epurer(phrase, index, alias)` → `{ phrase, ecarte }` (ce qui part, et si la personne a parlé de son gabarit), ou `null` : RIEN ne part. Échec fermé :
  // toute autre phrase sensible, ou une demande où il ne reste aucun mot d'entraînement.
  function epurer(phrase, index, alias) {
    var A = racine.THAssistant, sujet = A.sujetSensible(phrase);
    // `hors_sujet` se retente : une faute de frappe (« trations ») cachait le mot d'entraînement ; le reste recomposé repasse le même tri.
    if (sujet !== null && sujet !== 'gabarit' && sujet !== 'hors_sujet') return null;
    var texte = String(phrase || ''), sansNombres = false;
    if (sujet === 'gabarit') {
      var gardes = texte.split(COUPURES).filter(function (m) { return m && m.trim() && A.sujetSensible(m) !== 'gabarit'; });
      if (gardes.length) texte = gardes.join(' , ');
      sansNombres = !gardes.length;
    }
    var v = vocabulaire(index, alias), sortie = [];
    var q = nombresQuiPartent(A.normaliser(texte).replace(RE_AU_POIDS_DU_CORPS, 'aupoidsducorps'), citeUnExercice(texte, index, alias));
    motsDe(q).forEach(function (m) {
      if (m === 'aupoidsducorps') { sortie.push('au poids du corps'); return; }
      if (/^\d/.test(m)) { if (!sansNombres) sortie.push(m); return; }
      var c = motConnu(m, v);
      if (c) sortie.push(c);
    });
    var reste = sortie.join(' ');
    return reste && A.sujetSensible(reste) === null ? { phrase: reste, ecarte: sujet === 'gabarit' } : null;
  }

  // ── 2. Les listes envoyées au modèle ────────────────────────────────────
  function cles(liste) {
    return (liste || []).map(function (x) { return String(x && x.cle !== undefined ? x.cle : x); }).filter(function (c) { return RE_CLE.test(c); }).slice(0, MAX_LISTE);
  }
  // `parExercice` : `faits.seancesParExercice(corpus)` — `{ slug: nombre de séances }` ; `index` : `Modele.indexerExercices(catalogue)`
  // (un exercice hors catalogue n'est pas proposé). Les plus faits d'abord, 80 au plus.
  // 23/12/2026 (IA-2) — SEULEMENT ceux que la phrase CITE : l'historique entier partait avec chaque phrase, sans que l'accord le dise. Un exercice
  // est cité quand un mot de la phrase ouvre un mot de son nom ou d'un de ses noms alternatifs (la recherche du catalogue, `THRoutines`) ; un mot
  // de liaison ou de matériel (« barre », « machine ») ne cite rien.
  function exercicesCites(phrase, parExercice, index, alias) {
    var compte = parExercice || {}, R = racine.THRoutines;
    var fiches = Object.keys(compte).filter(function (s) { return RE_CLE.test(s) && index && index[s]; }).map(function (s) { return index[s]; });
    var materiels = {};
    Object.keys(index || {}).forEach(function (s) { if (index[s].equipement) materiels[index[s].equipement] = true; });
    var estMateriel = function (m) { return materiels[m] === true || materiels[m.replace(/s$/, '')] === true; };
    var mots = motsDe(phrase).filter(function (m) { return /^[a-z]{2,}$/.test(m) && MOTS_DE_DEMANDE.indexOf(m) < 0 && !estMateriel(m); });
    if (!mots.length || !fiches.length) return [];
    // « tractions » cite aussi « Traction Négative » : le pluriel tapé s'essaie au singulier.
    var formes = mots.map(function (m) { return m.length > 4 ? m.replace(/s$/, '') : m; });
    var ix = R.indexDeRecherche(fiches, alias || []);
    return ix.ordre.filter(function (s) { return ix.mots[s].some(function (l) { return formes.some(function (m) { return R.motTrouve(m, l); }); }); })
      .sort(function (a, b) { return (compte[b] - compte[a]) || (a < b ? -1 : a > b ? 1 : 0); }).slice(0, MAX_LISTE);
  }
  // La phrase nomme-t-elle un exercice du catalogue ? La même recherche, sur tout le catalogue.
  function citeUnExercice(phrase, index, alias) {
    var tous = {};
    Object.keys(index || {}).forEach(function (s) { tous[s] = 1; });
    return exercicesCites(phrase, tous, index, alias).length > 0;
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
        return { compris: { titre: 'Priorités : ' + P.libelleDePriorite(r.cle), sous: sous(Array.isArray(p.priorites) && p.priorites.length ? P.resumeDesPriorites(p.priorites) : null) },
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
      viser: oe.sansViser ? null : { cle: cle, vise: c.figureVisee === cle, libelle: 'Viser ' + def.le }
    };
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
  function repliLocal() { return { sujet: 'hors_liste', texte: TEXTES.horsListe, puces: [puce('profil')] }; }

  var api = {
    trier: trier, repliLocal: repliLocal, epurer: epurer, listesPourLeModele: listesPourLeModele, valider: valider, actionDe: actionDe, repliSansIA: repliSansIA, panne: panne,
    TEXTES: TEXTES, PHRASE_PRE: PHRASE_PRE, FEUILLES: FEUILLES, MAX_PHRASE: MAX_PHRASE,
    LISTES_DE_L_INTENTION: LISTES_DE_L_INTENTION, INTENTIONS: INTENTIONS, puce: puce
  };
  racine.THParler = api;
  if (typeof module !== 'undefined' && module.exports) module.exports = api;
})(typeof self !== 'undefined' ? self : globalThis);
