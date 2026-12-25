// v2/js/reco.js — LA RECO DU COACH SUR UN CHOIX (18/12/2026, décision d'Aurélien : « chaque fois que l'utilisateur choisit quelque chose
// qui concerne le coaching, on montre la reco du coach selon le profil » ; vaut aussi pour les choix déjà en place).
//
// UNE SEULE SOURCE, PURE : `pour(choix, profil, ctx)` rend la ou les valeurs que le coach conseille à CE profil, UNE phrase de raison
// dite en fait (« tu », jamais un « bravo » ni un reproche), et sa source. Aucun écran ne décide une reco : il lit celle-ci
// (`rendu.js` pose le repère « Conseillé pour toi », la raison, « D'où ça vient » et la ligne de désaccord).
//
// RÈGLES DE LA CASE (elles sont testées) :
//   · pas de source lue → pas de reco (`null`). Un défaut écrit en dur n'est pas une reco ;
//   · une reco ne bloque jamais : choisir autre chose est permis, la ligne de désaccord le dit sans reproche (`divergence`) ;
//   · rien n'est écrit en base, rien n'est calculé ici qui existe ailleurs : une règle déjà décidée par le moteur
//     (`Moteur.dechargeParDefaut`) est LUE, jamais recopiée ;
//   · un FAIT (matériel, taille, sexe, zones raides) n'a pas de reco.
//
// `profil` : `{ objectif, anciennete, date_naissance }` (le profil, ou les réponses du questionnaire mises au même format : `profilDesReponses`).
// `ctx`    : `{ aujourdhui: Date }` (l'âge se lit sur la date, jamais devinée).
// Rend `{ choix, cles: [valeurs conseillées], raison, sources: [{ texte, type, etiquette }] }` : les lignes de « D'où ça vient » (Étude · Pratique
// de coachs · Convention), lues au registre `Moteur.SOURCES` : la MÊME ligne que le « Pourquoi » du coach. Aucune source n'est écrite ici.

(function (racine) {
  'use strict';

  var CHOIX = { SEANCES: 'seances', RYTHME: 'rythme', DECHARGE: 'decharge', BLOC: 'bloc', ISOLATIONS: 'isolations', SUPERSETS: 'supersets', DEGRESSIVE: 'degressive', PROGRAMME: 'programme', REPRISE: 'reprise' };

  function Moteur() { return racine.THMoteur; }
  function Profil() { return racine.THProfil; }
  function Modele() { return racine.THModele; }

  // Les faits du profil qu'une reco lit. `plus65` : `true`, `false` ou `null` (pas de date : rien de deviné).
  function faitsDe(profil, ctx) {
    var p = profil || {};
    var anc = p.anciennete || null;
    return {
      objectif: p.objectif || null,
      anciennete: anc,
      debutant: anc === Profil().ANCIENNETE_DEBUTANT,
      plus65: Profil().plus65DuProfil(p, ctx && ctx.aujourdhui ? ctx.aujourdhui : new Date()),
      priorites: Array.isArray(p.priorites) ? p.priorites : [],
      jours: Number(p.jours) > 0 ? Number(p.jours) : null,
      temps: p.temps || p.temps_reponse || null   // « C'est mon maximum », « J'ai de la marge »… (`Profil.TEMPS_REPONSES`)
    };
  }

  // Les réponses du questionnaire, au format du profil : une seule lecture des faits, au questionnaire comme au Profil. Le niveau est celui que le coach lit
  // (`Profil.ancienneteDuCoach`) : sorti du coaching de débutant avant un an (`debutantFin`), on ne conseille plus « tu commences ».
  function profilDesReponses(rep) {
    var r = rep || {};
    var anc = r.anciennete || (r.depuis === 'commence' ? Profil().ANCIENNETE_DEBUTANT : r.depuis) || null;
    return { objectif: r.objectif || null, anciennete: Profil().ancienneteDuCoach({ anciennete: anc, debutant_fin: r.debutantFin }), date_naissance: r.naissance || null, priorites: r.priorites, jours: r.seances, temps: r.temps };
  }

  function nombre(n) { return n + ''; }

  // ── SÉANCES PAR SEMAINE ─────────────────────────────────────────────────────────────────────────────────────────────
  // La reco est une DONNÉE de la fiche de spécialité (`Modele.specialiteDe(objectif).reco.seances`, par niveau), jamais un `if objectif` écrit ici
  // (règle d'Aurélien : rien en dur, tout se lit selon le profil). Sources : ACSM 2009 (novice 2-3, intermédiaire 3-4, avancé 4-6) et les coachs lus
  // (`recherche/RECHERCHE-REPARTITION-SEANCES-14-12.md`) ; l'effet de la fréquence est petit à volume égal (Schoenfeld 2019, Ralston 2018) : la raison le dit.
  // Niveau : moins d'un an = débutant, 1 à 3 ans = intermédiaire, 3 ans et plus = avancé ; ancienneté inconnue : rien de deviné.
  var NIVEAU_DE = { moins_1_an: 'debutant', '1_a_3_ans': 'intermediaire', '3_a_5_ans': 'avance', plus_5_ans: 'avance' };
  function seances(f) {
    var niveau = NIVEAU_DE[f.anciennete];
    if (!niveau) return null;
    var r = Modele().specialiteDe(f.objectif).reco.seances;
    var e = r && r[niveau];
    return e ? { cles: e.cles.slice(), raison: e.raison, sources: e.sources.slice() } : null;
  }

  // ── RYTHME DE PROGRESSION (« Me ménager » · « Normal » · « Me pousser ») ────────────────────────────────────────────
  // JAMAIS « meilleur » : mesuré au banc M11, les montées tiennent 79 à 81 fois sur 100 quel que soit le réglage ; le réglage change la
  // VITESSE, pas la qualité (CADRAGE §2 terdecies). La reco est donc un fait sur ce que le réglage fait pour CE profil.
  //   · 65 ans et plus CONNUS : « Me ménager » (un choix de prudence ; ACSM 2009 : progression prudente) ;
  //   · sinon « Normal », le réglage du milieu.
  function rythme(f) {
    if (f.plus65 === true) {
      return { cles: ['prudent'],
        raison: 'À ' + Moteur().PRUDENCE.agePlafondBas + ' ans et plus, je te conseille Me ménager, qui monte plus lentement. C’est un choix de prudence de l’app ; l’ACSM conseille aussi une progression prudente.',
        sources: ['reco.rythme.age'] };
    }
    return { cles: ['normal'],
      raison: 'Normal est le réglage du milieu. Tes montées tiennent à peu près aussi souvent avec les autres : seule la vitesse change.',
      sources: ['reco.rythme.mesure'] };
  }

  // ── DÉCHARGE PRÉVUE ─────────────────────────────────────────────────────────────────────────────────────────────────
  // La règle est celle du moteur (`Moteur.dechargeParDefaut`, MOTEUR « Delta du 15/12/2026 ») : elle est LUE, jamais recopiée.
  function decharge(f) {
    var d = Moteur().dechargeParDefaut({ objectif: f.objectif, anciennete: f.anciennete });
    if (d === 'continuer') {
      return { cles: ['continuer'],
        raison: 'À ton niveau et pour ton but, une décharge structurée est moins utile : tu peux garder ta semaine normale, et en faire une si tu te sens fatigué.',
        sources: ['reco.decharge.niveau'] };
    }
    return { cles: ['decharge'],
      raison: 'Beaucoup de coachs prévoient une semaine plus légère en fin de bloc pour laisser la fatigue retomber.',
      sources: ['allegee'] };
  }

  // ── DURÉE D'UN BLOC (21/12/2026) ───────────────────────────────────────────────────────────────────────────────────
  // Aucune étude n'a comparé des longueurs de bloc : c'est la pratique des coachs (Renaissance Periodization : plus on est avancé, plus on
  // fatigue vite et plus on s'adapte lentement, donc des blocs plus courts). La reco est dite pour ce qu'elle est (« Pratique de coachs »), par
  // niveau seulement ; elle reste dans la plage que l'app propose (`SEMAINES_BLOC_MIN` à `SEMAINES_BLOC_MAX`). Ancienneté inconnue : rien.
  var SEMAINES_PAR_NIVEAU = { debutant: [6], intermediaire: [4, 5], avance: [4] };
  function bloc(f) {
    var niveau = NIVEAU_DE[f.anciennete];
    var base = niveau ? SEMAINES_PAR_NIVEAU[niveau] : null;
    if (!base) return null;
    var m = Moteur();
    var cles = base.filter(function (n) { return n >= m.SEMAINES_BLOC_MIN && n <= m.SEMAINES_BLOC_MAX; });
    if (!cles.length) return null;
    return { cles: cles,
      raison: 'Les coachs de Renaissance Periodization font des blocs plus courts à mesure qu’on avance : on fatigue plus vite et on s’adapte plus lentement. Aucune étude n’a comparé des longueurs de bloc.',
      sources: ['reco.bloc.semaines'] };
  }

  // ── DES EXERCICES EN PLUS ? (23/12/2026) ───────────────────────────────────────────────────────────────────────────────
  // UNE règle d'utilité, lue sur une table de DONNÉES (`Modele.ISOLATIONS_EN_PLUS`) et sur la fiche de spécialité (`isolationsEnPlus`) : jamais un
  // nom de but ni de muscle ici. Un exercice est « utile » quand la zone qu'il travaille est en priorité, ou (selon la table) pour qui n'est pas
  // débutant et s'entraîne assez souvent ; « facultatif » quand la table le propose à tous ; sinon « pas utile » (rien n'est proposé).
  // Conseil de coachs, pas une règle scientifique : la raison et la source le disent.
  function etatDeLIsolation(d, f) {
    var enPriorite = !!d.zone && f.priorites.indexOf(d.zone) >= 0;
    var avance = !!f.anciennete && !f.debutant && f.jours !== null && f.jours >= d.joursMin;
    if (enPriorite || (d.utileSiAvance && avance)) return 'utile';
    return d.facultatif ? 'facultatif' : 'pas_utile';
  }
  // Les lignes de l'écran : { cle, libelle, famille, etat, texte, seriesMax, source } ; `null` : ce but n'a pas cet écran.
  function lignesDesIsolations(profil, ctx) {
    var f = faitsDe(profil, ctx);
    if (!Modele().specialiteDe(f.objectif).isolationsEnPlus) return null;
    return Modele().ISOLATIONS_EN_PLUS.map(function (d) {
      var etat = etatDeLIsolation(d, f);
      return { cle: d.cle, libelle: d.libelle, famille: d.famille, etat: etat,
               texte: etat === 'utile' ? d.textes.utile : etat === 'facultatif' ? d.textes.facultatif : d.textes.pasUtile,
               seriesMax: f.debutant ? d.series.debutant : d.series.autres, source: d.source };
    });
  }
  // La reco : les exercices JUGÉS UTILES (leurs clés), ou aucun (`cles` vide : tout est facultatif). Jamais « tous » : le choix reste à la personne.
  function isolations(f, profil, ctx) {
    var lignes = lignesDesIsolations(profil, ctx);
    if (!lignes) return null;
    var proposees = lignes.filter(function (l) { return l.etat !== 'pas_utile'; });
    if (!proposees.length) return null;
    var utiles = proposees.filter(function (l) { return l.etat === 'utile'; });
    return utiles.length
      ? { cles: utiles.map(function (l) { return l.cle; }),
          raison: 'Pour toi : ' + Modele().enumerer(utiles.map(function (l) { return l.libelle.toLowerCase(); })) + '. Les autres sont facultatifs.',
          sources: utiles.map(function (l) { return l.source; }) }
      : { cles: [], raison: 'Ton programme couvre déjà ces muscles : tout est facultatif, tu peux t’en passer et changer d’avis plus tard.',
          sources: proposees.map(function (l) { return l.source; }) };
  }
  // Les exercices (clés) que la règle propose à ce profil (utiles ou facultatifs) : le seul ensemble qu'une réponse peut contenir.
  function isolationsProposees(profil, ctx) {
    var l = lignesDesIsolations(profil, ctx);
    return l ? l.filter(function (x) { return x.etat !== 'pas_utile'; }).map(function (x) { return x.cle; }) : [];
  }

  // ── ENCHAÎNER DES EXERCICES ? (23/12/2026) ───────────────────────────────────────────────────────────────────
  // Conseillé seulement quand la personne a dit que son temps est limité (« C'est mon maximum », « J'ai moins de temps en ce moment ») : c'est
  // le seul bénéfice que la source lue mesure (la séance raccourcit). Un autre temps, ou pas de réponse : aucune reco (pas de source lue, pas de reco).
  var TEMPS_LIMITES = ['max', 'moins'];
  function supersets(f) {
    if (f.plus65 === true || f.temps === null || TEMPS_LIMITES.indexOf(f.temps) < 0) return null;   // 25/12/2026 : aucune étude lue à 65 ans et plus, pas de reco
    return { cles: ['oui'],
             raison: 'Tu m’as dit que ton temps est limité : des paires bien choisies raccourcissent la séance. Les études n’ont pas vu de différence nette de force ni de muscle avec des séries classiques, mais très peu l’ont comparé sur la durée.',
             sources: ['reco.supersets.temps'] };
  }
  // ── LA DÉGRESSIVE (23/12/2026) ───────────────────────────────────────────────────────────────────────────────
  // Une note sous la carte « Ajouter une dégressive » (la règle qui la propose est `Moteur.degressivePossible`, jamais relue ici). Rien pour un
  // débutant ni pour 65 ans et plus ; la raison dit ce que l'étude a mesuré et QUI elle a mesuré.
  function degressive(f, profil) {
    if (f.debutant || f.plus65 === true || (profil && (profil.debutant === true || profil.plus65 === true))) return null;
    return { cles: ['temps'],
             raison: 'C’est une option, pas un besoin : la méta-analyse qui la compare aux séries classiques compte six études et 142 personnes de 19 à 27 ans. Peu de recul, donc, pour une personne qui n’est pas dans cette tranche d’âge.',
             sources: ['reco.degressive.temps'] };
  }

  // ── LE CHEMIN DU PROGRAMME (23/12/2026, revue des écrans) ──────────────────────────────────────────────
  // « Construis-le-moi » n'est conseillé qu'à qui n'a AUCUNE séance (`profil.sansSeance`). Avec un historique, rien : l'app ne pousse pas à refaire.
  function programme(f, profil) {
    if (!profil || profil.sansSeance !== true) return null;
    return { cles: ['construis'],
             raison: 'Je n’ai encore aucune séance de toi : tu auras des séances prêtes dès le premier jour, et tu pourras tout changer.',
             sources: ['reco.programme.debut'] };
  }

  // ── ON REPART EN DOUCEUR ? (23/12/2026) ───────────────────────────────────────────────────────────────────────────────
  // La carte de l'accueil après une coupure (`Moteur.coupureDuRetour`, `Moteur.invitationDeReprise`). La même reco pour tous les profils : aucune source lue ne chiffre la
  // baisse par niveau ni par âge. La raison dit ce que « Oui » change POUR CETTE COUPURE (`ctx.remontee`, celle que la carte dit) et rien de plus que les sources :
  //   `marche` (de quatre semaines à un an)  « Oui » fait partir plus léger : ce qui est mesuré (la force baisse un peu), ce que font les coachs lus, et que la taille est un repère ;
  //   `cran` (plus d'un an)                   les deux réponses partent plus léger (décision du 14/12) : « Oui » remonte un cran par séance, ce que fait un des coachs lus.
  var RAISONS_DE_LA_REPRISE = {
    marche: 'Après plusieurs semaines sans s’entraîner, la force mesurée baisse un peu, et les coachs lus repartent plus léger. La taille de la baisse est un repère, pas une règle prouvée.',
    cran: 'Les deux réponses partent plus léger. Avec « Oui », la charge remonte à chaque séance tant qu’il te reste de la marge, comme le fait un des coachs lus. Ce rythme est un repère, pas une règle prouvée.'
  };
  function reprise(f, profil, ctx) {
    return { cles: ['oui'], raison: RAISONS_DE_LA_REPRISE[ctx && ctx.remontee === 'cran' ? 'cran' : 'marche'], sources: ['reprise.dose'] };
  }

  var REGLES = {};
  REGLES[CHOIX.BLOC] = bloc;
  REGLES[CHOIX.SEANCES] = seances;
  REGLES[CHOIX.RYTHME] = rythme;
  REGLES[CHOIX.DECHARGE] = decharge;
  REGLES[CHOIX.ISOLATIONS] = isolations;
  REGLES[CHOIX.SUPERSETS] = supersets;
  REGLES[CHOIX.DEGRESSIVE] = degressive;
  REGLES[CHOIX.PROGRAMME] = programme;
  REGLES[CHOIX.REPRISE] = reprise;

  // La reco d'un choix pour un profil, ou `null` (choix inconnu, ou aucune source lue pour ce profil).
  function pour(choix, profil, ctx) {
    if (!Object.prototype.hasOwnProperty.call(REGLES, choix)) return null;
    var r = REGLES[choix](faitsDe(profil, ctx), profil, ctx);
    if (!r) return null;
    // Les sources sont lues au registre du moteur (« D'où ça vient » du Pourquoi) : une clé sans entrée n'ajoute rien, jamais devinée.
    return Object.assign({ choix: choix }, r, { sources: Moteur().sourcesDeRegles(r.sources) });
  }

  // La ligne de désaccord : rien ne bloque, aucun reproche. `null` quand le choix suit la reco (ou qu'il n'y a pas de reco).
  var DIVERGENCES = {};
  DIVERGENCES[CHOIX.SEANCES] = function (c, reco) {
    var n = Number(c), max = reco.cles[reco.cles.length - 1];
    return n > max
      ? 'Tu en choisis ' + nombre(n) + ' : je répartis le même travail sur des séances plus courtes. Ton choix est gardé.'
      : 'Tu en choisis ' + nombre(n) + ' : chaque mouvement passe moins souvent dans ta semaine. Ton choix est gardé.';
  };
  DIVERGENCES[CHOIX.RYTHME] = function (c) {
    // « Juste un carnet » n'est pas un réglage de vitesse : aucune ligne.
    if (!Profil().RYTHMES.some(function (r) { return r.cle === c; })) return null;
    return 'Tu choisis un autre réglage : il change la vitesse des montées, pas la qualité de ton travail.';
  };
  DIVERGENCES[CHOIX.DECHARGE] = function (c) {
    return c === 'continuer'
      ? 'Tu continues : je garde ta semaine normale et je lis tes séries comme d’habitude.'
      : 'Tu décharges cette semaine : je baisse le volume, tu reprends la suivante.';
  };
  DIVERGENCES[CHOIX.BLOC] = function (c) {
    return 'Tu choisis ' + nombre(Number(c)) + ' semaines : ton bloc dure ce que tu as choisi, et ta décharge reste en dernière semaine si tu la gardes.';
  };
  DIVERGENCES[CHOIX.SUPERSETS] = function (c) {
    return c === 'non' ? 'Tu choisis de ne pas enchaîner : je ne te propose aucune paire. Ton choix est gardé.'
                       : 'Tu choisis d’enchaîner : je te propose des paires et tu peux les séparer d’un geste.';
  };
  function divergence(choix, choisi, reco) {
    if (!reco || choisi === null || choisi === undefined || reco.cles.indexOf(choisi) >= 0) return null;
    var f = DIVERGENCES[choix];
    return f ? f(choisi, reco) : null;
  }

  // Ce que la reco CONSEILLE, dit en mots (l'en-tête de la note : « Conseillé pour toi : 3 à 4 séances »).
  function dit(choix, reco) {
    var c = reco.cles;
    if (choix === CHOIX.SEANCES) return (c.length === 1 ? c[0] : c[0] + ' à ' + c[c.length - 1]) + ' séances';
    if (choix === CHOIX.RYTHME) {
      var l = Profil().RYTHMES.filter(function (r) { return r.cle === c[0]; })[0];
      return l ? l.libelle : c[0];
    }
    if (choix === CHOIX.BLOC) return c.length === 1 ? c[0] + ' semaines' : c[0] + ' à ' + c[c.length - 1] + ' semaines';
    if (choix === CHOIX.ISOLATIONS) return c.length ? Modele().enumerer(c.map(function (k) { return Modele().ISOLATIONS_EN_PLUS.filter(function (d) { return d.cle === k; })[0].libelle.toLowerCase(); })) : 'aucun, c’est facultatif';
    if (choix === CHOIX.SUPERSETS) return c[0] === 'oui' ? 'Oui, pour gagner du temps' : 'Non';
    if (choix === CHOIX.PROGRAMME) return Profil().PROGRAMMES.filter(function (p) { return p.cle === c[0]; })[0].libelle;
    if (choix === CHOIX.DEGRESSIVE) return 'une option si le temps te manque';
    if (choix === CHOIX.DECHARGE) return c[0] === 'continuer' ? 'Continuer' : 'Décharge';
    if (choix === CHOIX.REPRISE) return Moteur().MOTS_DE_LA_REPRISE.oui;   // le libellé du bouton, jamais recopié
    return c.join(', ');
  }

  // CE QUE L'ÉCRAN LIT : la reco, ce qu'elle conseille en mots, et — si la personne a choisi autre chose — la ligne de désaccord. `null` : rien à montrer.
  // `choisi` : la valeur en vigueur (ou `null`). Aucun écran ne calcule la reco : il passe ici.
  function vue(choix, profil, choisi, ctx) {
    var r = pour(choix, profil, ctx);
    if (!r) return null;
    return { choix: choix, cles: r.cles, dit: dit(choix, r), raison: r.raison, sources: r.sources, divergence: divergence(choix, choisi, r) };
  }

  var api = { CHOIX: CHOIX, lignesDesIsolations: lignesDesIsolations, isolationsProposees: isolationsProposees, pour: pour, vue: vue, divergence: divergence, faitsDe: faitsDe, profilDesReponses: profilDesReponses };
  if (typeof module !== 'undefined' && module.exports) module.exports = api;
  racine.THReco = api;
})(typeof self !== 'undefined' ? self : globalThis);
