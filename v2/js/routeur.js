// v2/js/routeur.js — routage d'URL et décisions de retour.
//
// Module PUR : aucune dépendance au DOM, à History, au réseau. Analyser un
// chemin, en construire un, dire quelle route est affichable — tout cela se
// teste sans navigateur, et c'est là que vivent les règles.
//
// SCHÉMA D'URL
//   /                       la semaine courante — la racine, onglet S’entraîner
//   /semaine/AAAA-MM-JJ     une semaine, désignée par son lundi
//   /seance/<uuid>          le détail d'une séance
//   /saisie                 onglet Programme — la bibliothèque de routines
//   /en-cours               la séance en cours (ou la correction d'une séance passée) ; sans séance, Programme
//   /routine/nouvelle       créer une routine
//   /routine/<uuid>         modifier une routine
//   /saisie/relecture[/<dossier>]   « Le coach relit ta semaine » (66B) : un dossier, encodé ; sans dossier, rien
//   /saisie/priorite        « Ta priorité » : où la personne en est, changer ou arrêter
//   /saisie/autre-sport     « Mon sport principal » : ses jours, ce que ça a changé dans ses séances, son renfort
//   /progression            le SOMMAIRE des statistiques (sous l'onglet Profil)
//   /progression/volume     le volume par muscle d'une semaine, et le radar
//   /progression/poids      le poids de corps
//   /progression/bilans     Bilans : l'année, le mois, le parcours, les blocs terminés
//   /progression/mois[/AAAA-MM]     le bilan d'un mois (le mois écoulé par défaut)
//   /progression/records[/AAAA-MM]  les records d'un mois
//   /profil                 onglet Profil
//   /profil/exercices       tous mes exercices, et leur dernière séance
//   /profil/reglages        les réglages (derrière la roue ⚙ du Profil)
//   /profil/coach           « Mon coach » ; /profil/programme : « Mon programme »
//   /jeu                    l'accueil du jeu, sous l'onglet Profil (« Niveau »)
//   /jeu/muscles            les muscles du jeu (les huit groupes + le cardio)
//   /jeu/succes             les succès, par catégorie, et les titres
//   /jeu/deblocages         les cadres
//   /jeu/fil                le fil des séances des personnes suivies (87, SOCIAL-V1) — l'onglet Social
//   /jeu/amis               trouver des amis, le lien d'invitation, la confidentialité
//   /a/<pseudo>             le profil social d'une personne (lien d'invitation)
//   /connexion              l'écran de connexion
//   /inscription            créer un compte
//
// Progression n'est pas une barre de sous-onglets mais un SOMMAIRE de blocs
// (ECRAN-SAISIE §7 bis.14) : chaque bloc s'ouvre sur une vue complète, qui a
// donc son propre chemin. Un sous-chemin plutôt qu'un segment à part entière —
// « /progression/poids » dit d'où l'on vient, et le retour d'Android remonte
// au sommaire sans qu'on ait à l'écrire.
//
// Les trois onglets reprennent la forme de /connexion : un segment, en clair,
// sans paramètre. Chaque onglet est une VUE du routeur, avec son URL — pas un
// basculement d'affichage : un rechargement direct rouvre le bon onglet.
//
// La semaine est désignée par la DATE de son lundi, pas par un numéro ISO :
// « /semaine/2026-09-07 » se lit sans décoder, se partage tel quel, et évite
// les pièges de la numérotation ISO (années à 53 semaines, semaine 1 à cheval).
// Un chemin qui pointe un autre jour que le lundi est accepté et ramené au
// lundi de sa semaine — un lien approximatif vaut mieux qu'un 404.

(function (racine) {
  'use strict';

  var RACINE = 'racine', SEMAINE = 'semaine', SEANCE = 'seance', CONNEXION = 'connexion';
  // 23/12/2026 — la séance en cours a SON adresse : elle partageait celle de Programme, qui rouvrait donc toujours la séance.
  var EN_COURS = 'en-cours';
  var SAISIE = 'saisie', PROGRESSION = 'progression', PROFIL = 'profil';
  // 64B (JEU-V1 §9.2) — l'onglet Jeu et ses six sous-vues. ⚠️ LE ROUTEUR NE
  // CONNAÎT PAS L'INTERRUPTEUR : il reste pur. Jeu éteint, c'est `app.js` qui
  // traite `/jeu…` comme une route inconnue.
  var JEU = 'jeu', MUSCLES = 'muscles', SUCCES = 'succes', DEBLOCAGES = 'deblocages';
  // 24/12/2026 — les succès insolites : la collection, les heures au compteur, les titres à porter.
  var INSOLITES = 'insolites', COMPTEUR = 'compteur', TITRES = 'titres';
  // 87 (SOCIAL-V1) — le social vit DANS l'onglet Jeu (« Jeu & amis »), mais il ne dépend pas de
  // l'interrupteur du jeu : `estVueDuJeu` ne le compte pas. `/a/<pseudo>` est le lien d'invitation.
  var FIL = 'fil', AMIS = 'amis', AMI = 'ami', COMPARER = 'comparer';
  // 20/12/2026 (social B) — l'Activité (« /jeu/activite », sous le social) et le lien d'une invitation à jeton (« /i/<jeton> »).
  var ACTIVITE = 'activite', INVITATION = 'invitation';
  // 21/12/2026 (social C) — Découvrir : les séances des profils publics, à côté du fil (« /jeu/decouvrir »).
  var DECOUVRIR = 'decouvrir';
  var RE_JETON = /^[0-9a-f]{32}$/;
  // 90 — la guilde : « /jeu/guilde », un sous-onglet social de plus (ouvert jeu allumé ou éteint).
  var GUILDE = 'guilde';
  var RE_PSEUDO = /^[A-Za-z0-9_.-]{1,40}$/;
  var VOLUME = 'volume', POIDS = 'poids';
  // MOTEUR §9.23 (55-1) — le bilan d'un mois et ses records, sous Progression.
  // Le mois est un segment de plus (« /progression/mois/2026-09 ») : tous les
  // mois restent consultables, et un rechargement rouvre le même.
  var MOIS = 'mois', RECORDS = 'records';
  // 75 (ECRAN-SAISIE §7 bis.14 ter) — « Ton parcours », sous Progression : « /progression/parcours ».
  var PARCOURS = 'parcours';
  // 25/12/2026 — « Bilans », l'écran de la tuile du Profil : « /progression/bilans ».
  var BILANS = 'bilans';
  var RE_MOIS = /^(\d{4})-(0[1-9]|1[0-2])$/;
  // L'inscription est une VUE, pas un repli de la connexion : un rechargement
  // direct la rouvre, et le retour d'Android ramène à la connexion sans qu'on
  // ait à l'écrire. Même règle que partout ailleurs — un écran, une URL.
  var INSCRIPTION = 'inscription';
  // §2.4 bis — la liste de TOUS les exercices vit sous le profil, comme le
  // volume et le poids vivent sous Progression. Chez nous la page d'exercice ne
  // s'atteignait que depuis une séance en cours et depuis Progression : pour
  // voir l'historique de son couché, il fallait démarrer une séance.
  var EXERCICES = 'exercices';
  // 69 (ECRAN-PROFIL §2.4 quater) — « Importer depuis Hevy », sous le profil :
  // « /profil/import ». L'aperçu vit en mémoire : un rechargement rouvre les
  // deux choix, rien n'ayant été écrit avant « Importer ».
  var IMPORT = 'import';
  // Navigation PR 2 (20/12/2026) — « Réglages », derrière la roue ⚙ du Profil : « /profil/reglages ».
  var REGLAGES = 'reglages';
  // 26/12/2026 — « Mon coach » et « Mon programme », deux pages du Profil : « /profil/coach », « /profil/programme ».
  var MON_COACH = 'coach', MON_PROGRAMME = 'programme';
  // « Ce que le coach a retenu », ouverte de Mon coach : « /profil/retenu ».
  var RETENU = 'retenu';
  // L'éditeur de routine est une VUE, avec son URL, sur le modèle de
  // `/seance/<uuid>` : un rechargement direct la rouvre, et le retour d'Android
  // remonte à la bibliothèque sans qu'on ait à l'écrire. `nouvelle` est le
  // même écran sans routine derrière — un mot réservé plutôt qu'un segment de
  // plus, parce que c'est le même formulaire et le même code.
  var ROUTINE = 'routine';
  // §7 quater — une seule page d'exercice, atteinte de partout, et chacun de ses
  // deux sous-onglets est adressable : la règle du routeur vaut pour elle aussi.
  // 125 (ECRAN-SAISIE §7 quater.5) — le troisième, « Comment faire » : « /exercice/<slug>/comment ».
  // Le routeur ne sait pas si l'exercice a une description : `app.js` le lui dit (`ongletExercice`).
  var EXERCICE = 'exercice', EXO_HISTORIQUE = 'historique', EXO_COMMENT = 'comment';
  var RE_SLUG = /^[a-z0-9][a-z0-9_-]{0,63}$/i;
  var ROUTINE_NEUVE = 'nouvelle';
  // 66B (QUESTIONNAIRE §5 ter.4 bis) — « Le coach relit ta semaine », une vue SOUS Saisie : « /saisie/relecture »
  // (les routines sans dossier) ou « /saisie/relecture/<dossier> » (le nom du dossier, encodé : c'est un texte libre).
  // L'onglet S’entraîner reste allumé. Le routeur ne sait pas si le dossier existe : `app.js` le vérifie.
  var RELECTURE = 'relecture';
  // 25/12/2026 — « Ta priorité », une vue sous Programme : « /saisie/priorite ».
  var PRIORITE = 'priorite';
  // 26/12/2026 — le sport que la personne fait à côté, une vue sous Programme : « /saisie/autre-sport ».
  var AUTRE_SPORT = 'autre-sport';

  // Les vues qui vivent SOUS Progression. Le chemin est « /progression/<clé> »
  // et l'onglet allumé reste Progression.
  var SOUS_PROGRESSION = {};
  SOUS_PROGRESSION[VOLUME] = true; SOUS_PROGRESSION[POIDS] = true;
  SOUS_PROGRESSION[MOIS] = true; SOUS_PROGRESSION[RECORDS] = true;
  SOUS_PROGRESSION[PARCOURS] = true; SOUS_PROGRESSION[BILANS] = true;
  // Celles qui portent un mois.
  var AVEC_MOIS = {};
  AVEC_MOIS[MOIS] = true; AVEC_MOIS[RECORDS] = true;

  // Et celles qui vivent SOUS Profil. Le chemin est « /profil/<clé> » et
  // l'onglet allumé reste Profil.
  var SOUS_PROFIL = {};
  SOUS_PROFIL[EXERCICES] = true; SOUS_PROFIL[IMPORT] = true; SOUS_PROFIL[REGLAGES] = true;
  SOUS_PROFIL[MON_COACH] = true; SOUS_PROFIL[MON_PROGRAMME] = true; SOUS_PROFIL[RETENU] = true;

  // Et celles qui vivent SOUS Jeu (64B), sur le même patron : « /jeu/<clé> »,
  // l'onglet Jeu reste allumé, le retour d'Android remonte à « /jeu ».
  var SOUS_JEU = {};
  SOUS_JEU[MUSCLES] = true; SOUS_JEU[SUCCES] = true; SOUS_JEU[DEBLOCAGES] = true;
  SOUS_JEU[INSOLITES] = true; SOUS_JEU[COMPTEUR] = true; SOUS_JEU[TITRES] = true;
  // 87 — les deux vues sociales sous « /jeu/ » (même onglet, hors interrupteur).
  var SOUS_SOCIAL = {};
  SOUS_SOCIAL[FIL] = true; SOUS_SOCIAL[AMIS] = true; SOUS_SOCIAL[GUILDE] = true; SOUS_SOCIAL[ACTIVITE] = true; SOUS_SOCIAL[DECOUVRIR] = true;

  // Vues à segment unique, sans paramètre. La racine n'y figure pas : elle est
  // le chemin « / », et c'est l'onglet Séances.
  var SEGMENTS = {};
  SEGMENTS[CONNEXION] = true; SEGMENTS[SAISIE] = true; SEGMENTS[EN_COURS] = true;
  SEGMENTS[PROGRESSION] = true; SEGMENTS[PROFIL] = true; SEGMENTS[JEU] = true;
  SEGMENTS[INSCRIPTION] = true;

  var RE_DATE = /^(\d{4})-(\d{2})-(\d{2})$/;
  var RE_UUID = /^[0-9a-f]{8}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{12}$/i;

  function deuxChiffres(n) { return (n < 10 ? '0' : '') + n; }

  // Date locale -> « AAAA-MM-JJ ». En composantes locales, jamais en ISO/UTC :
  // toISOString() décalerait la date d'un jour selon le fuseau.
  function versDate(d) {
    if (!(d instanceof Date) || isNaN(d.getTime())) return null;
    return d.getFullYear() + '-' + deuxChiffres(d.getMonth() + 1) + '-' + deuxChiffres(d.getDate());
  }

  // « AAAA-MM-JJ » -> Date locale à minuit. Rejette ce qui n'existe pas :
  // 2026-13-01 et 2026-02-30 ne sont pas des dates.
  function depuisDate(txt) {
    var m = RE_DATE.exec(String(txt || ''));
    if (!m) return null;
    var an = +m[1], mois = +m[2] - 1, jour = +m[3];
    var d = new Date(an, mois, jour, 0, 0, 0, 0);
    if (d.getFullYear() !== an || d.getMonth() !== mois || d.getDate() !== jour) return null;
    return d;
  }

  // Chemin -> { vue, params }. Une URL inconnue ou malformée retombe sur la
  // racine : l'app s'ouvre, elle ne montre jamais d'erreur de routage.
  function analyser(chemin) {
    var brut = String(chemin || '/').split('?')[0].split('#')[0];
    var bouts = brut.split('/').filter(Boolean);

    if (!bouts.length) return { vue: RACINE, params: {} };

    if (bouts.length === 1 && SEGMENTS[bouts[0]]) return { vue: bouts[0], params: {} };

    if (bouts[0] === PROGRESSION && bouts.length === 2) {
      // Un sous-chemin inconnu retombe sur le sommaire, pas sur la racine :
      // « /progression/nimporte » reste dans Progression, ce qui est le moins
      // surprenant pour un lien qui a vieilli.
      if (!SOUS_PROGRESSION[bouts[1]]) return { vue: PROGRESSION, params: {}, repli: 'sous-vue-inconnue' };
      return { vue: bouts[1], params: {} };
    }

    if (bouts[0] === PROGRESSION && bouts.length === 3 && AVEC_MOIS[bouts[1]]) {
      // Un mois malformé retombe sur la même vue, sans mois : le mois écoulé.
      if (!RE_MOIS.test(bouts[2])) return { vue: bouts[1], params: {}, repli: 'mois-invalide' };
      return { vue: bouts[1], params: { mois: bouts[2] } };
    }

    if (bouts[0] === PROFIL && bouts.length === 2) {
      // Même règle que Progression : un sous-chemin inconnu reste DANS le
      // profil. Un lien qui a vieilli ne renvoie pas à la racine.
      if (!SOUS_PROFIL[bouts[1]]) return { vue: PROFIL, params: {}, repli: 'sous-vue-inconnue' };
      return { vue: bouts[1], params: {} };
    }

    if (bouts[0] === JEU && bouts.length === 2 && SOUS_SOCIAL[bouts[1]]) return { vue: bouts[1], params: {} };

    // « /i/<jeton> » : le lien d'une invitation. Un jeton illisible retombe sur le fil, jamais sur une page vide.
    if (bouts[0] === 'i' && bouts.length === 2) {
      if (!RE_JETON.test(bouts[1])) return { vue: FIL, params: {}, repli: 'jeton-invalide' };
      return { vue: INVITATION, params: { jeton: bouts[1] } };
    }

    // 87 — le profil d'une personne : « /a/<pseudo> ». Un pseudo illisible retombe sur le fil.
    // 89 — l'étage 2 : « /a/<pseudo>/comparer » (se comparer sur la période) et « /a/<pseudo>/exercice/<slug> »
    // (son exercice). Un reste illisible retombe sur son profil.
    if (bouts[0] === 'a' && bouts.length >= 2 && bouts.length <= 4) {
      var pseudo = null;
      try { pseudo = decodeURIComponent(bouts[1]); } catch (e) { pseudo = null; }
      if (pseudo === null || !RE_PSEUDO.test(pseudo)) return { vue: FIL, params: {}, repli: 'pseudo-invalide' };
      if (bouts.length === 2) return { vue: AMI, params: { pseudo: pseudo } };
      if (bouts.length === 3 && bouts[2] === COMPARER) return { vue: AMI, params: { pseudo: pseudo, comparer: true } };
      if (bouts.length === 4 && bouts[2] === EXERCICE && RE_SLUG.test(bouts[3])) {
        return { vue: AMI, params: { pseudo: pseudo, slug: bouts[3] } };
      }
      return { vue: AMI, params: { pseudo: pseudo }, repli: 'sous-vue-inconnue' };
    }

    if (bouts[0] === JEU && bouts.length === 2) {
      // Même règle : un sous-chemin inconnu reste dans le jeu.
      if (!SOUS_JEU[bouts[1]]) return { vue: JEU, params: {}, repli: 'sous-vue-inconnue' };
      return { vue: bouts[1], params: {} };
    }

    if (bouts[0] === SAISIE && bouts[1] === PRIORITE && bouts.length === 2) return { vue: PRIORITE, params: {} };
    if (bouts[0] === SAISIE && bouts[1] === AUTRE_SPORT && bouts.length === 2) return { vue: AUTRE_SPORT, params: {} };
    if (bouts[0] === SAISIE && bouts[1] === RELECTURE && (bouts.length === 2 || bouts.length === 3)) {
      if (bouts.length === 2) return { vue: RELECTURE, params: { dossier: null } };
      var dossier = null;
      try { dossier = decodeURIComponent(bouts[2]); } catch (e) { dossier = null; }
      // Un segment illisible retombe sur la bibliothèque, pas sur la racine (comme un id de routine invalide).
      if (dossier === null || !dossier.trim()) return { vue: SAISIE, params: {}, repli: 'dossier-invalide' };
      return { vue: RELECTURE, params: { dossier: dossier } };
    }

    if (bouts[0] === SEMAINE && bouts.length === 2) {
      var d = depuisDate(bouts[1]);
      if (!d) return { vue: RACINE, params: {}, repli: 'date-invalide' };
      return { vue: SEMAINE, params: { lundi: d } };
    }

    if (bouts[0] === ROUTINE && bouts.length === 2) {
      if (bouts[1] === ROUTINE_NEUVE) return { vue: ROUTINE, params: { neuve: true } };
      if (!RE_UUID.test(bouts[1])) return { vue: SAISIE, params: {}, repli: 'id-invalide' };
      return { vue: ROUTINE, params: { id: bouts[1] } };
    }

    if (bouts[0] === EXERCICE && (bouts.length === 2 || bouts.length === 3)) {
      if (!RE_SLUG.test(bouts[1])) return { vue: RACINE, params: {}, repli: 'slug-invalide' };
      // Un sous-onglet inconnu retombe sur le Résumé, pas sur la racine : un lien
      // qui a vieilli reste dans la page qu'il visait (même règle que Progression).
      if (bouts.length === 3 && bouts[2] !== EXO_HISTORIQUE && bouts[2] !== EXO_COMMENT) {
        return { vue: EXERCICE, params: { slug: bouts[1] }, repli: 'sous-vue-inconnue' };
      }
      return { vue: EXERCICE, params: bouts.length === 3
        ? { slug: bouts[1], onglet: bouts[2] } : { slug: bouts[1] } };
    }

    if (bouts[0] === SEANCE && bouts.length === 2) {
      if (!RE_UUID.test(bouts[1])) return { vue: RACINE, params: {}, repli: 'id-invalide' };
      return { vue: SEANCE, params: { id: bouts[1] } };
    }

    return { vue: RACINE, params: {}, repli: 'inconnu' };
  }

  // 125 (ECRAN-SAISIE §7 quater.5) — L'ONGLET OUVERT de la page d'exercice, d'après l'adresse et deux faits que
  // `app.js` lit : l'exercice a-t-il des séances, a-t-il une description ? Résumé par défaut ; « Comment faire »
  // quand l'adresse le demande ET qu'il y a une description, ou quand l'adresse ne dit rien, qu'il n'y a AUCUNE
  // séance (son Résumé n'aurait rien à montrer) et qu'il y a une description. Jamais un onglet vide.
  function ongletExercice(demande, aDesSeances, aUneDescription) {
    if (demande === EXO_HISTORIQUE) return EXO_HISTORIQUE;
    if (demande === EXO_COMMENT) return aUneDescription ? EXO_COMMENT : 'resume';
    if (demande === undefined || demande === null) {
      return !aDesSeances && aUneDescription ? EXO_COMMENT : 'resume';
    }
    return 'resume';
  }

  // { vue, params } -> chemin. L'aller-retour avec analyser est idempotent.
  function construire(vue, params) {
    var p = params || {};
    if (vue === SEMAINE) {
      var d = versDate(p.lundi);
      return d ? '/' + SEMAINE + '/' + d : '/';
    }
    if (vue === SEANCE) return p.id && RE_UUID.test(p.id) ? '/' + SEANCE + '/' + p.id : '/';
    if (vue === EXERCICE) {
      if (!p.slug || !RE_SLUG.test(p.slug)) return '/';
      return '/' + EXERCICE + '/' + p.slug +
        (p.onglet === EXO_HISTORIQUE || p.onglet === EXO_COMMENT ? '/' + p.onglet : '');
    }
    if (vue === ROUTINE) {
      if (p.neuve) return '/' + ROUTINE + '/' + ROUTINE_NEUVE;
      return p.id && RE_UUID.test(p.id) ? '/' + ROUTINE + '/' + p.id : '/' + SAISIE;
    }
    if (vue === PRIORITE || vue === AUTRE_SPORT) return '/' + SAISIE + '/' + vue;
    if (vue === RELECTURE) {
      var d2 = p.dossier === null || p.dossier === undefined ? '' : String(p.dossier);
      return '/' + SAISIE + '/' + RELECTURE + (d2.trim() ? '/' + encodeURIComponent(d2) : '');
    }
    if (AVEC_MOIS[vue] && p.mois && RE_MOIS.test(p.mois)) return '/' + PROGRESSION + '/' + vue + '/' + p.mois;
    if (SOUS_PROGRESSION[vue]) return '/' + PROGRESSION + '/' + vue;
    if (SOUS_PROFIL[vue]) return '/' + PROFIL + '/' + vue;
    if (SOUS_JEU[vue]) return '/' + JEU + '/' + vue;
    if (SOUS_SOCIAL[vue]) return '/' + JEU + '/' + vue;
    if (vue === INVITATION) return p.jeton && RE_JETON.test(p.jeton) ? '/i/' + p.jeton : '/' + JEU + '/' + FIL;
    if (vue === AMI) {
      if (!p.pseudo || !RE_PSEUDO.test(p.pseudo)) return '/' + JEU + '/' + FIL;
      var base = '/a/' + encodeURIComponent(p.pseudo);
      if (p.slug && RE_SLUG.test(p.slug)) return base + '/' + EXERCICE + '/' + p.slug;
      return p.comparer ? base + '/' + COMPARER : base;
    }
    if (SEGMENTS[vue]) return '/' + vue;
    return '/';
  }

  // ── Onglets ─────────────────────────────────────────────────────────────
  //
  // Une semaine et le détail d'une séance sont des vues DE l'onglet Séances :
  // elles l'allument, elles n'en ouvrent pas un autre. La connexion n'allume
  // rien — la barre n'y est pas affichée.
  // QUATRE onglets (navigation PR 1) : S'entraîner (racine), Programme (saisie), Social (le fil, l'identifiant de
  // l'onglet reste `jeu`), Profil. Les identifiants ne changent pas (les tests et les `data-vue` les citent) ; seuls
  // les libellés ont changé. Progression n'est plus un onglet : ses écrans vivent sous Profil. Le jeu (accueil,
  // muscles, succès, déblocages) vit lui aussi sous Profil ; le social (fil, guilde, amis, profil d'un ami) est l'onglet `jeu`.
  var ONGLETS = [RACINE, SAISIE, JEU, PROFIL];

  function ongletDe(vue) {
    if (vue === SEMAINE || vue === SEANCE || vue === EXERCICE) return RACINE;
    if (vue === ROUTINE || vue === RELECTURE || vue === PRIORITE || vue === AUTRE_SPORT || vue === EN_COURS) return SAISIE;
    if (vue === PROGRESSION || SOUS_PROGRESSION[vue]) return PROFIL;
    if (SOUS_PROFIL[vue]) return PROFIL;
    if (vue === JEU || SOUS_JEU[vue]) return PROFIL;
    if (SOUS_SOCIAL[vue] || vue === AMI || vue === INVITATION) return JEU;
    for (var i = 0; i < ONGLETS.length; i++) if (ONGLETS[i] === vue) return vue;
    return null;
  }

  // ── Session et vues authentifiées ────────────────────────────────────────
  //
  // Toutes les vues sauf la connexion montrent les données d'un compte. Sans
  // session, elles ne sont pas rendues : on renvoie à la connexion. Ça ne
  // protège rien — le RLS reste seul juge côté serveur — mais afficher des
  // données à quelqu'un qui vient de se déconnecter est un défaut d'interface.
  // L'inscription non plus : c'est l'écran où l'on n'a, par définition, pas
  // encore de compte. La renvoyer à la connexion faute de session serait une
  // boucle — et c'est exactement le défaut qu'une liste blanche évite.
  function exigeSession(vue) { return vue !== CONNEXION && vue !== INSCRIPTION; }

  // L'envers de la précédente : les deux écrans d'entrée n'ont plus de sens une
  // fois la session ouverte. Un rechargement sur /connexion avec un jeton valide
  // doit rendre l'app, pas un formulaire de connexion.
  function interditAvecSession(vue) { return vue === CONNEXION || vue === INSCRIPTION; }

  // Route demandée -> route réellement affichable. `redirigeDepuis` dit d'où
  // l'on vient, pour que l'appelant puisse corriger l'URL.
  function routeAffichable(route, contexte) {
    var ctx = contexte || {};
    var vue = (route && route.vue) || RACINE;
    if (exigeSession(vue) && !ctx.session) {
      return { vue: CONNEXION, params: {}, redirigeDepuis: vue };
    }
    return route && route.vue ? route : { vue: RACINE, params: {} };
  }

  // ── Le point d'accroche des gardes ───────────────────────────────────────
  //
  // Une garde est une fonction qui rend un objet quand elle refuse la sortie
  // (avec de quoi se présenter), ou rien quand elle laisse passer. C'est ce
  // que l'écran de saisie utilisera pour retenir une séance en cours — avec sa
  // propre confirmation, légitime celle-là : elle protège un travail en cours,
  // elle ne prétend pas fermer l'application, ce qu'aucune page ne peut faire.
  //
  // Ce qui a disparu ici : `decisionRetour`. Le retour ne se décide plus par
  // la vue — il est absorbé au fond de la pile et navigue au-dessus — et cette
  // décision-là vit désormais avec l'historique, dans v2/js/sortie.js.
  // 23/12/2026 (SWK-3) — LA DERNIÈRE POSÉE RÉPOND D'ABORD : ce qui s'ouvre par-dessus se ferme en premier. Le retour pendant « Me peser »
  // fermait le récap derrière la feuille, et le poids tapé était perdu. Aucune garde n'a donc à demander si une feuille est ouverte.
  function premiereGardeBloquante(gardes) {
    var liste = gardes || [];
    for (var i = liste.length - 1; i >= 0; i--) {
      if (typeof liste[i] !== 'function') continue;
      var verdict = liste[i]();
      if (verdict) return verdict;
    }
    return null;
  }

  // 23/12/2026 — LES RACCOURCIS DE L'ICÔNE ANDROID (appui long sur l'icône). Une URL de lancement porte `?lancer=<geste>` ;
  // l'app le lit UNE fois à l'ouverture, fait le geste, puis le retire de l'adresse. `demarrer` = « Démarrer ma séance » (la séance
  // d'aujourd'hui, le même geste que le bouton de l'accueil), `pesee` = la feuille de pesée. « Choisir une séance » n'a pas besoin
  // de paramètre : c'est `/saisie`. La liste des gestes vit ICI ; android/…/shortcuts.xml n'est que l'adresse de chacun.
  // `partage` : un fichier reçu du menu « Partager » d'Android (`fichier-recu.js`), jamais un raccourci.
  var LANCEMENTS = ['demarrer', 'pesee', 'partage'];
  function lancementDemande(recherche) {
    var m = /[?&]lancer=([a-z]+)(?:&|$)/.exec(String(recherche || ''));
    return m && LANCEMENTS.indexOf(m[1]) >= 0 ? m[1] : null;
  }
  // L'adresse SANS le paramètre (les autres paramètres restent) : rejouer ou recharger ne refait pas le geste.
  function sansLancement(chemin, recherche) {
    var reste = String(recherche || '').replace(/^\?/, '').split('&').filter(function (x) { return x && !/^lancer=/.test(x); }).join('&');
    return String(chemin || '/') + (reste ? '?' + reste : '');
  }

  var api = {
    LANCEMENTS: LANCEMENTS, lancementDemande: lancementDemande, sansLancement: sansLancement,
    RACINE: RACINE, SEMAINE: SEMAINE, SEANCE: SEANCE, CONNEXION: CONNEXION,
    SAISIE: SAISIE, EN_COURS: EN_COURS, PROGRESSION: PROGRESSION, PROFIL: PROFIL,
    INSCRIPTION: INSCRIPTION, EXERCICES: EXERCICES, IMPORT: IMPORT, REGLAGES: REGLAGES, MON_COACH: MON_COACH, MON_PROGRAMME: MON_PROGRAMME, RETENU: RETENU,
    ROUTINE: ROUTINE,
    RELECTURE: RELECTURE, PRIORITE: PRIORITE, AUTRE_SPORT: AUTRE_SPORT,
    EXERCICE: EXERCICE,
    EXO_HISTORIQUE: EXO_HISTORIQUE, EXO_COMMENT: EXO_COMMENT, ongletExercice: ongletExercice, ROUTINE_NEUVE: ROUTINE_NEUVE,
    VOLUME: VOLUME, POIDS: POIDS, MOIS: MOIS, RECORDS: RECORDS, PARCOURS: PARCOURS, BILANS: BILANS,
    SOUS_PROGRESSION: SOUS_PROGRESSION,
    SOUS_PROFIL: SOUS_PROFIL,
    JEU: JEU, MUSCLES: MUSCLES, SUCCES: SUCCES, DEBLOCAGES: DEBLOCAGES, INSOLITES: INSOLITES, COMPTEUR: COMPTEUR, TITRES: TITRES, SOUS_JEU: SOUS_JEU,
    // 64B — une vue du jeu (l'onglet ou une sous-vue) : `app.js` la refuse quand le jeu est éteint.
    estVueDuJeu: function (vue) { return vue === JEU || !!SOUS_JEU[vue]; },
    // 87 — les vues sociales : ouvertes jeu allumé ou éteint.
    FIL: FIL, AMIS: AMIS, AMI: AMI, GUILDE: GUILDE, ACTIVITE: ACTIVITE, DECOUVRIR: DECOUVRIR, INVITATION: INVITATION, SOUS_SOCIAL: SOUS_SOCIAL,
    versDate: versDate,
    depuisDate: depuisDate,
    analyser: analyser,
    construire: construire,
    ONGLETS: ONGLETS,
    ongletDe: ongletDe,
    exigeSession: exigeSession,
    interditAvecSession: interditAvecSession,
    routeAffichable: routeAffichable,
    premiereGardeBloquante: premiereGardeBloquante
  };

  racine.THRouteur = api;
  if (typeof module !== 'undefined' && module.exports) module.exports = api;
})(typeof self !== 'undefined' ? self : globalThis);
