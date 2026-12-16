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
  var MAX_PAR_JOUR = 20;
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
    quota: 'Tu as posé tes ' + MAX_PAR_JOUR + ' questions du jour.',
    fait: 'C’est noté dans ton Profil.',
    local: 'Répondu sur ton téléphone, sans IA',
    sante: 'Je ne parle pas de santé avec l’IA : ça reste sur ton téléphone. Douleur forte, gonflement, engourdissement : vois un médecin ou un kiné.',
    alimentation: 'Je ne parle pas d’alimentation.',
    corps: 'Tu veux le travailler davantage ?',
    competence: 'Pas encore : je sais le noter, pas encore le construire.',
    ouEnEst: 'Où tu en es',
    cheminVers: 'Ton chemin : ',
    luDans: 'lu dans tes séances',
    pasDeDonnee: 'pas de donnée : je te demande',
    viser: 'Viser cette figure',
    visee: 'Tu la vises : retirer',
    viseeDite: 'C’est noté : tu vises cette figure. Ton programme ne change pas encore.',
    retireeDite: 'C’est retiré.',
    derniereFois: 'dernière fois ',
    figureSeulement: 'Je ne la construis pas encore dans ton programme : je te montre seulement où tu en es.',
    sansBlocage: 'Ce sont des repères, pas des conditions : rien ne t’empêche de commencer.',
    sansPrerequis: 'Les sources que j’ai lues ne citent aucun prérequis de force dans un autre mouvement.',
    conseille: 'conseillé',
    repereCourant: 'repère courant',
    horsListe: 'Je ne sais pas encore faire ça.',
    pourquoiEntete: 'Voilà ce que je te proposerais si tu t’entraînais maintenant.',
    pourquoiSansHistorique: 'Pas encore d’historique sur cet exercice.',
    programme: 'Je te construis ça avec le questionnaire, déjà rempli avec ce que tu m’as dit.',
    accordTitre: 'Avant de parler au coach',
    // Le même gabarit que l'accord de « Demander au coach » (`Rendu.rendreFeuilleAccord`) : un morceau sur deux en gras.
    accord: [['', 'Tes phrases partent chez un service d’IA (Anthropic)', ' pour être comprises, sans ton nom ni ton compte. ', 'Rien n’est gardé', '. Je ne lis jamais ce qui touche à ta santé.']],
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
    if (sujet === 'corps') return { sujet: sujet, texte: TEXTES.corps, puces: [puce('priorites')] };
    return null;
  }

  // ── 2. Les listes envoyées au modèle ────────────────────────────────────
  function cles(liste) {
    return (liste || []).map(function (x) { return String(x && x.cle !== undefined ? x.cle : x); }).filter(function (c) { return RE_CLE.test(c); }).slice(0, MAX_LISTE);
  }
  // `parExercice` : `faits.seancesParExercice(corpus)` — `{ slug: nombre de séances }` ; `index` : `Modele.indexerExercices(catalogue)`
  // (un exercice hors catalogue n'est pas proposé). Les plus faits d'abord, 80 au plus.
  function exercicesFaits(parExercice, index) {
    var compte = parExercice || {};
    return Object.keys(compte).filter(function (s) { return RE_CLE.test(s) && (!index || index[s]); })
      .sort(function (a, b) { return (compte[b] - compte[a]) || (a < b ? -1 : a > b ? 1 : 0); }).slice(0, MAX_LISTE);
  }
  function listesPourLeModele(parExercice, index) {
    var P = Profil();
    return {
      exercices_prioritaires: cles(P.EXERCICES_PRIORITAIRES),
      muscles_prioritaires: cles(P.musclesPrioritaires()),
      durees: cles(P.DUREES),
      objectifs: cles(P.OBJECTIFS),
      materiels: cles(P.MATERIELS),
      zones_raides: cles(P.ZONES_RAIDES),
      exercices_faits: exercicesFaits(parExercice, index),
      // 14/12/2026 — les figures que la personne peut viser (les échelles de `Modele.LIENS_DE_FIGURES` présentes au catalogue)
      figures: index ? cles(racine.THModele.figuresVisables(index)) : []
    };
  }

  // ── 3. La revérification côté app ───────────────────────────────────────
  function nombresDe(texte) {
    var m = String(texte || '').match(/\d+(?:[.,]\d+)?/g) || [];
    return m.map(function (x) { return racine.THModele.lireNombre(x); });
  }
  // valider(reponse, listes, phrase) → { intention, cle?, jours?, nombre? } ou { intention: 'hors_liste' }.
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
    if (intention === 'objectif_charge' && reponse.nombre !== undefined && reponse.nombre !== null) {
      var n = reponse.nombre;
      if (typeof n !== 'number' || !isFinite(n) || n <= 0 || !dit(n)) return HORS;
      rendu.nombre = n;
    }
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
        return { compris: { titre: 'Objectif : ' + nomDe(index, r.cle) + (r.nombre ? ', ' + racine.THModele.kgTexte(r.nombre) : ''), sous: null },
                 texte: null, puce: puce('objectif_charge', { slug: r.cle, charge: r.nombre === undefined ? null : r.nombre }) };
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
        // 14/12/2026 — « je veux faire un muscle-up » : la carte DIT où en est la personne, échelle par échelle, lu dans ses séances
        // (`c.ouEnEst(figure)` : `Modele.ouEnEstPourFigure`). Une échelle sans donnée se demande, elle ne compte jamais comme une faiblesse.
        // Un lien muet (`c.muet` : 65 ans et plus, « Me ménager ») ne montre aucun repère ni conseil. Rien n'est écrit, aucune puce.
        var oe = typeof c.ouEnEst === 'function' && r.cle ? c.ouEnEst(r.cle) : null;
        if (!oe) return { compris: null, texte: TEXTES.competence, puce: null };
        var jour = typeof c.jourEnTexte === 'function' ? c.jourEnTexte : function (d) { return String(d); };
        // 15/12/2026 (maquette « Où tu en es », validée) — UNE échelle par figure : la sienne, ses marches en pastilles (`marches` : fait, dernière, rien), le SOCLE en tête
        // (la marche utile des échelles voisines, jamais leur sommet). Les faits du socle et les conseils viennent des liens ; rien n'est écrit.
        var faitsDuSocle = oe.lignes.map(function (l) {
          return l.titre + ' : ' + (l.fait ? l.fait.nom + ' · ' + TEXTES.derniereFois + jour(l.fait.date) : TEXTES.pasDeDonnee);
        });
        var lignes = oe.echelles.map(function (e, i) {
          return { titre: e.titre || TEXTES.cheminVers + oe.nom,
                   valeur: e.fait ? e.fait.nom + ' · ' + TEXTES.derniereFois + jour(e.fait.date) : TEXTES.pasDeDonnee,
                   marches: e.marches.map(function (m) { return { nom: m.nom, etat: m.etat, socle: m.socle }; }),
                   faits: i === 0 ? faitsDuSocle : [] };
        });
        var conseils = c.muet ? [] : oe.lignes.map(function (l) {
          var q = l.repere ? TEXTES.repereCourant + ' : ' + l.repere.n + ' ' + l.repere.unite : TEXTES.conseille;
          return l.titre + ' : ' + q + ' (' + l.note + ')';
        });
        var notes = c.muet ? [] : (oe.lignes.length ? [TEXTES.sansBlocage] : [TEXTES.sansPrerequis]);
        if (oe.note) notes = [oe.note].concat(notes.filter(function (n) { return n !== TEXTES.sansPrerequis; }));
        if (oe.sansViser) notes = notes.concat([TEXTES.figureSeulement]);
        return { compris: null, texte: null, puce: null,
                 echelles: { titre: oe.nom + ' : ' + TEXTES.ouEnEst.toLowerCase(), sous: TEXTES.luDans, lignes: lignes, conseils: conseils, notes: notes,
                            viser: oe.sansViser ? null : { cle: r.cle, vise: c.figureVisee === r.cle } } };
      }
      default:
        return { compris: null, texte: TEXTES.horsListe, puce: puce('profil') };
    }
  }

  // La réponse fixe quand la fonction refuse, répond trop tard ou rend une clé hors liste.
  function repliSansIA() { return { compris: null, texte: TEXTES.horsListe, puce: puce('profil') }; }

  var api = {
    trier: trier, listesPourLeModele: listesPourLeModele, valider: valider, actionDe: actionDe, repliSansIA: repliSansIA,
    TEXTES: TEXTES, PHRASE_PRE: PHRASE_PRE, FEUILLES: FEUILLES, MAX_PHRASE: MAX_PHRASE, MAX_PAR_JOUR: MAX_PAR_JOUR,
    LISTES_DE_L_INTENTION: LISTES_DE_L_INTENTION, INTENTIONS: INTENTIONS, puce: puce
  };
  racine.THParler = api;
  if (typeof module !== 'undefined' && module.exports) module.exports = api;
})(typeof self !== 'undefined' ? self : globalThis);
