// v2/js/routines.js — la bibliothèque de routines, côté PUR.
//
// Tout ce qui décide vit ici : normaliser un nom, valider des bornes, fondre deux versions d'une même routine (`fusionner`) et l'écrire
// (`ecrire`). Aucun DOM, aucun réseau (l'écrivain est injecté) : c'est testable sans navigateur, et c'est là que sont les règles.
//
// ══ UNE ROUTINE S'ÉCRIT EN UNE FOIS (23/12/2026, v2_182) ═══════════════════
//
// La base écrit la routine entière dans une transaction (`routine_enregistrer`), et refuse si elle a bougé depuis qu'on l'a lue. Les rangs, qu'un
// index unique non différable empêchait d'écrire dans n'importe quel ordre (`routine_exos_rang_uniq`), sont posés par elle : la POSITION
// d'un exercice dans la liste est son rang.
//
// ══ CE QUE LA ROUTINE NE PORTE JAMAIS ══════════════════════════════════════
//
//   AUCUNE CHARGE OBSERVÉE. Pas de poids soulevé, pas de RM.
//
// Une charge écrite dans une routine est périmée dès qu'on progresse, et c'est
// précisément ce que le moteur sait calculer (ECRAN-SAISIE-V1 §1.1). La seule
// charge qu'elle porte est une CHARGE DE DÉPART (`routine_sets.charge_cible_kg`,
// §7 quindecies.3, chantier 52) : elle ne sert que la première fois qu'un
// exercice est fait — ensuite, le coach décide seul. La liste blanche
// `CHAMPS_EXERCICE` ci-dessous ne porte aucune charge (elle vit sur la ligne de
// série, `CHAMPS_SERIE`), et un test l'exige explicitement.

(function (racine) {
  'use strict';

  // Bornes relevées sur les CHECK de la base, pas supposées.
  //
  // `routine_exercises` :
  //   routines_nom_court         char_length(nom) entre 1 et 60
  //   routine_exos_repos_borne    repos_cible_s NULL ou 5 à 1800
  //   routine_exos_superset_positif  groupe_superset NULL ou >= 0
  //   routine_exos_rang_positif                 rang >= 0
  //
  // `routine_sets` (`v2_042_routine_sets`) — ⚠️ SES BORNES NE SONT PAS CELLES
  // DE LA TABLE PARENTE, et les confondre donne un 23514 à chaque première
  // série : le rang y commence à **1**, là où celui d'un exercice accepte 0.
  //   routine_sets_rang_positif                 rang >= 1
  //   type_serie          'travail'|'echauffement'|'degressive'|'echec'|'recul' (v2_120, 193-1)
  //   reps_visees                          NULL ou 1 à 100
  //   duree_cible_s                        NULL ou 1 à 35999
  //   distance_cible_m                     NULL ou 0 à 100000
  //
  // ⚠️ `routine_exos_series_bornees` (series 1..20) EXISTE ENCORE EN BASE mais
  // ne contraint plus rien ici : la colonne n'est plus écrite depuis le
  // chantier 43 (§7 quindecies), et son défaut vaut pour les lignes anciennes.
  var NOM_MAX = 60;
  // `routines_dossier_ok` (v2_057) : NULL, ou 1 à 40 caractères sans espace au
  // bord. Relevé sur le CHECK de la base, pas supposé.
  var DOSSIER_MAX = 40;

  // ⚠️ LISTE BLANCHE DE `routines` (chantier 52). Une création ou une mise à jour n'envoie que ces colonnes. Le propriétaire et le rang
  // d'une routine neuve, c'est la base qui les pose (`routine_enregistrer`, v2_182).
  var CHAMPS_ROUTINE = ['nom', 'dossier', 'jours'];
  var REPS_MIN = 1, REPS_MAX = 100;

  // ⚠️ LISTE BLANCHE. Ce qui n'y figure pas ne part pas en base. Elle ne
  // contient aucun champ de charge, et c'est le point : la routine porte la
  // structure, le moteur décide du poids.
  //
  // `groupe_superset` et `note` y sont entrés au chantier 28, et il fallait les
  // deux ensemble. Jusque-là ils étaient tenus DEHORS pour que l'éditeur ne
  // puisse pas les écraser avec le `null` de son brouillon — une protection par
  // omission. Elle ne tient plus dès que l'éditeur doit ÉCRIRE le groupement :
  // la protection est maintenant que le brouillon les TRANSPORTE (`brouillonDe`,
  // app.js). Omettre l'un des deux aurait remplacé une garde par un effacement.
  // ⚠️ `series` ET `reps_visees` EN SONT SORTIES (chantier 43). Depuis
  // `v2_042_routine_sets`, la structure est une LIGNE PAR SÉRIE : les deux
  // entiers disaient la même chose sous une forme plus pauvre, et deux sources
  // pour une même information sont ce que `CADRAGE-V2` §2 undecies interdit.
  // Les colonnes restent en base le temps de la conversion — ce code ne les
  // touche plus, ni en lecture ni en écriture.
  // 193-3 (v2_122) — `zone` : la zone que la routine fixe à cet exercice pour ce jour (NULL = Automatique : le coach la
  // lit dans les séances, comme avant). Un choix EXPLICITE de la personne (l'éditeur, le générateur) : elle ne se déduit
  // jamais des reps visées.
  // 20/11/2026 (MOTEUR §9.41 delta, I250) — `chauffes_du_coach` : le coach choisit les chauffes de cet exercice (un programme qu'il a
  // construit) ; colonne FACULTATIVE (`donnees.js`), partie seulement si l'appelant la porte.
  var CHAMPS_EXERCICE = ['routine_id', 'exercise_slug', 'rang',
                         'repos_cible_s', 'groupe_superset', 'note', 'zone', 'chauffes_du_coach'];
  // `routine_exercises_zone_ok` : NULL ou l'une des cinq clés — LA table des zones est celle du moteur (`THMoteur.zoneParCle`,
  // lu à l'appel) : une autre valeur ne part pas en base, elle devient NULL.
  function zoneValide(v) {
    var Mo = racine.THMoteur;
    return typeof v === 'string' && Mo && Mo.zoneParCle(v) ? v : null;
  }

  // Le miroir de `sets`. Mêmes quatre types, et `rang` commence à 1 — pas à 0
  // comme celui de `routine_exercises`. Relevé sur les CHECK, pas supposé.
  var CHAMPS_SERIE = ['routine_exercise_id', 'user_id', 'rang', 'type_serie',
                      'reps_visees', 'charge_cible_kg', 'duree_cible_s', 'distance_cible_m'];
  // « Au max » disparaît (20/11/2026, I251) : `routine_sets.au_max` (v2_123) n'est plus ni lue ni écrite ; la colonne reste en base (défaut `false`)
  // tant que des versions installées d'avant la lisent (SCHEMA-REEL ; Claude.ai la passera à `false`, puis la retirera).
  var TYPES_SERIE = ['travail', 'echauffement', 'degressive', 'echec', 'recul'];   // `recul` : v2_120 (193-1) ; `test` n'est pas un type de routine
  var DUREE_MIN = 1, DUREE_MAX = 35999;
  var DISTANCE_MIN = 0, DISTANCE_MAX = 100000;

  // ── Le nom ──────────────────────────────────────────────────────────────
  //
  // L'index d'unicité est `lower(btrim(nom))` : « Push », « push » et « Push  »
  // sont le MÊME nom pour la base. On normalise donc pareil pour prévenir avant
  // l'aller-retour — mais la base reste l'autorité, et l'erreur 23505 est
  // rattrapée quand même (deux appareils peuvent créer le même nom en même
  // temps, et aucune vérification locale ne couvre ça).
  function normaliserNom(nom) {
    return String(nom === null || nom === undefined ? '' : nom).trim().toLowerCase();
  }

  // Ce qui part en base : le nom TEL QUE TAPÉ, aux espaces de bord près. La
  // casse de l'utilisateur est la sienne ; seule la comparaison est repliée.
  function nomPropre(nom) {
    return String(nom === null || nom === undefined ? '' : nom).trim();
  }

  function nomValide(nom) {
    var n = nomPropre(nom);
    return n.length >= 1 && n.length <= NOM_MAX;
  }

  // ── Le dossier (ECRAN-SAISIE §7 duodecies.3, chantier 52) ──────────────
  //
  // UNE ÉTIQUETTE, SANS ORDRE NI CYCLE. `null` veut dire « Sans dossier ».
  // Le texte part tel que tapé, aux espaces de bord près : `routines_dossier_ok`
  // refuse un espace au bord, et un dossier vide n'est pas un dossier.
  function dossierPropre(v) {
    if (v === null || v === undefined) return null;
    var t = String(v).trim();
    return t ? t : null;
  }

  function dossierValide(v) {
    var d = dossierPropre(v);
    return d === null || d.length <= DOSSIER_MAX;
  }

  // ── RENOMMER UN DOSSIER (155, décision d'Aurélien du 24/10/2026) ───────
  //
  // UNE FONCTION PURE : elle ne lit rien, n'écrit rien, elle dit CE QU'IL FAUT
  // écrire. Toutes les routines du dossier, ARCHIVÉES COMPRISES (restaurer une
  // routine ne doit pas ressusciter l'ancien nom), et TOUS ses cycles, en cours
  // et passés (l'historique les relie par le nom), `modifie_a` à jour pour que
  // la fusion des blocs garde la copie renommée. Un nom déjà pris est REFUSÉ,
  // jamais fusionné — la casse suit la règle de `dossiersDe` : « sèche » et
  // « Sèche » sont deux dossiers, le renommage de l'un en l'autre est donc permis.
  // `maintenant` : l'instant ISO posé sur les cycles (injecté, la fonction reste pure).
  function planRenommageDossier(routines, blocs, ancien, nouveau, maintenant) {
    var a = dossierPropre(ancien), n = dossierPropre(nouveau);
    function refus(raison, message) {
      return { ok: false, raison: raison, message: message || '', routines: [], blocs: [] };
    }
    if (a === null) return refus('ancien');
    if (n === null) return refus('vide', 'Donne un nom au dossier.');
    if (!dossierValide(n)) return refus('trop-long', 'Le nom du dossier fait plus de ' + DOSSIER_MAX + ' caractères.');
    if (n === a) return refus('identique');
    var pris = (routines || []).some(function (r) { return r && dossierPropre(r.dossier) === n; }) ||
      (blocs || []).some(function (b) { return b && dossierPropre(b.dossier) === n; });
    if (pris) return refus('pris', 'Un dossier s\'appelle déjà « ' + n + ' ».');
    var quand = maintenant || new Date().toISOString();
    var rs = (routines || []).filter(function (r) { return r && dossierPropre(r.dossier) === a; });
    var bs = (blocs || []).filter(function (b) { return b && dossierPropre(b.dossier) === a; });
    return {
      ok: true, raison: null, message: '', ancien: a, nouveau: n,
      routines: rs.map(function (r) { return r.id; }),
      actives: rs.filter(function (r) { return !r.archivee_a; }).length,
      blocs: bs.map(function (b) { return Object.assign({}, b, { dossier: n, modifie_a: quand }); }),
      enCours: bs.some(function (b) { return b.statut === 'en_cours'; })
    };
  }

  // La phrase de la feuille : ce qui suit le nouveau nom, sans rien promettre de plus.
  function phraseRenommage(actives, cycle) {
    if (actives > 0) {
      var sujet = actives === 1 ? 'Ta routine' : 'Tes ' + actives + ' routines';
      var verbe = actives === 1 && !cycle ? 'suit' : 'suivent';
      return sujet + (cycle ? ' et ton cycle en cours' : '') + ' ' + verbe + ' le nouveau nom.';
    }
    return cycle ? 'Ton cycle en cours suit le nouveau nom.' : '';
  }

  // Les dossiers de la bibliothèque, dans l'ordre où ils apparaissent (l'ordre
  // global, `visibles`) : c'est l'utilisateur qui range, rien ne se trie à part.
  // Deux dossiers qui ne diffèrent que par la casse sont DEUX dossiers : le
  // texte est celui que la personne a tapé, et la base ne les confond pas.
  function dossiersDe(routines) {
    var vus = {}, liste = [];
    visibles(routines).forEach(function (r) {
      var d = dossierPropre(r.dossier);
      if (d === null || vus[d]) return;
      vus[d] = true;
      liste.push(d);
    });
    return liste;
  }

  // LA BIBLIOTHÈQUE REGROUPÉE : `[{ dossier, routines }]`, chaque dossier dans
  // l'ordre global, « Sans dossier » (`dossier: null`) EN DERNIER. Une
  // bibliothèque où aucune routine n'a de dossier rend `null` : elle reste une
  // liste plate, sans un « Sans dossier » seul en tête qui n'apprendrait rien.
  function parDossier(routines) {
    var tri = visibles(routines);
    if (!tri.some(function (r) { return dossierPropre(r.dossier) !== null; })) return null;
    var groupes = dossiersDe(tri).map(function (d) {
      return { dossier: d, routines: tri.filter(function (r) { return dossierPropre(r.dossier) === d; }) };
    });
    var sans = tri.filter(function (r) { return dossierPropre(r.dossier) === null; });
    if (sans.length) groupes.push({ dossier: null, routines: sans });
    return groupes;
  }

  // ── UN NOM LIBRE (chantier 52) — UNE SEULE FONCTION ────────────────────
  //
  // Le nom d'une routine créée depuis une séance (« (2) », « (3) »…) et celui
  // d'une copie (« (copie) », « (copie 2) »…). La comparaison est celle de
  // l'index `routines_user_nom_actif_uniq` — `lower(btrim(nom))` —, donc
  // `normaliserNom`, comme `nomEnConflit` : la casse et les espaces de bord ne
  // font pas deux noms. `existants` : les noms qui réservent déjà le leur (les
  // non archivées — l'appelant les choisit, comme pour `nomEnConflit`).
  //
  // Le nom reste sous `NOM_MAX` : c'est la BASE qu'on raccourcit, jamais le
  // suffixe, et par caractères entiers (un emoji ne se coupe pas en deux).
  function nomLibre(nom, existants, mode) {
    var copie = mode === 'copie';
    var base = nomPropre(nom) || 'Routine';
    var pris = {};
    (existants || []).forEach(function (n) { pris[normaliserNom(n)] = true; });
    var avec = function (suffixe) {
      var b = Array.from(base);
      var place = NOM_MAX - suffixe.length;
      return (b.length > place ? b.slice(0, Math.max(1, place)).join('').trim() : base) + suffixe;
    };
    if (!copie && !pris[normaliserNom(avec(''))]) return avec('');
    for (var k = copie ? 1 : 2; k < 1000; k++) {
      var s = copie ? (k === 1 ? ' (copie)' : ' (copie ' + k + ')') : ' (' + k + ')';
      var candidat = avec(s);
      if (!pris[normaliserNom(candidat)]) return candidat;
    }
    return avec('');
  }

  // Conflit détecté LOCALEMENT, sur la liste déjà chargée. `saufId` permet de
  // renommer une routine sans qu'elle se heurte à elle-même.
  function nomEnConflit(nom, routines, saufId) {
    var cible = normaliserNom(nom);
    if (!cible) return false;
    return (routines || []).some(function (r) {
      if (!r || r.archivee_a) return false;          // une archivée ne bloque plus
      if (saufId && r.id === saufId) return false;
      return normaliserNom(r.nom) === cible;
    });
  }

  // ── Les nombres ─────────────────────────────────────────────────────────
  //
  // `null` veut dire « non renseigné » et c'est une valeur VALIDE pour les reps
  // visées comme pour le repos. Une valeur inventée serait pire qu'une absence :
  // elle se lirait comme une prescription.
  function entierOuNul(v) {
    if (v === null || v === undefined || v === '') return null;
    var n = Number(v);
    if (!isFinite(n) || Math.floor(n) !== n) return undefined;   // ni vide ni entier
    return n;
  }

  function borne(v, min, max) {
    var n = entierOuNul(v);
    if (n === undefined) return { ok: false, valeur: null };
    if (n === null) return { ok: true, valeur: null };
    return { ok: n >= min && n <= max, valeur: n };
  }

  function repsValides(v) { return borne(v, REPS_MIN, REPS_MAX); }
  function reposValide(v) { var b = racine.THModele.BORNES_DE_REPOS; return borne(v, b.cibleMin, b.cibleMax); }

  // ⚠️ NORMALISER, C'EST BORNER — PAS SEULEMENT CONVERTIR (chantier 36, D5).
  //
  // `borne` rend `{ok, valeur}` : `valeur` est la valeur LUE, hors bornes
  // comprise. `valider()` regarde `ok` — mais `valider()` n'est appelée QUE par
  // l'éditeur. Le report de fin de séance, lui, passe droit : il prenait
  // `valeur` et l'envoyait telle quelle, et la base répondait `23514`, code
  // DÉFINITIF — l'entrée devenait la tête de file et bloquait tout ce qui suit,
  // pour toujours. Posée APRÈS la séance, rien n'était perdu sur le coup : le
  // blocage ne se voyait que les jours suivants.
  //
  // LA RÈGLE : on ANNULE ce qui peut être absent. `reps_visees`, `repos_cible_s`
  // et les trois autres cibles acceptent NULL, et NULL veut dire « non
  // renseigné » — plus honnête qu'une valeur inventée par un cap.
  //
  // ⚠️ IL N'Y A PLUS DE CAS « BORNER PLUTÔT QU'ANNULER » (chantier 43).
  // C'était `series`, NOT NULL, dont la seule issue était de revenir dans la
  // plage. La colonne n'est plus écrite : `serieBornee` et `seriesValides` sont
  // parties avec elle, plutôt que de rester en entonnoir que plus rien ne
  // traverse (leçon de `palier.js`, chantier 17).
  function nulSiHorsBornes(r) { return r && r.ok ? r.valeur : null; }

  // Un nombre facultatif, borné, qui accepte les décimales : `charge_cible_kg`
  // et `distance_cible_m` sont `numeric`, pas des entiers.
  function decimalOuNul(v, min, max) {
    var n = racine.THModele.lireNombre(v);
    if (n === null || n < min || n > max) return null;
    return n;
  }

  // ══ UNE SÉRIE PROGRAMMÉE — LES DEUX VOCABULAIRES D'UNE MÊME LIGNE ═════
  //
  // ⚠️ UNE SEULE TABLE, ET ELLE SERT DANS LES DEUX SENS.
  //
  // L'éditeur de routine EST l'écran de séance (§7 quindecies) : ses lignes
  // portent donc les noms de la SAISIE — `reps`, `charge_kg`, `duree_s`,
  // `distance_m` — ceux que `Modele.champDeMesure` nomme et que
  // `rangeeDeSerie` lit. `routine_sets`, elle, porte les noms de la CIBLE.
  //
  // Deux vocabulaires pour la même ligne, et deux traversées : la base vers
  // l'écran (`enSaisie`) et l'écran vers la base (`normaliserSerie`). Les
  // écrire séparément, c'était garantir qu'un jour l'une gagne une colonne que
  // l'autre n'a pas — et qu'une valeur saisie disparaisse à l'enregistrement
  // sans que rien ne le signale. Ici elles ne peuvent pas diverger.
  //
  // `borner` dit AUSSI comment chaque colonne se borne, parce que c'est la
  // même connaissance : `reps_visees` est entière et 1..100, `charge_cible_kg`
  // décimale et 0..1000. Une colonne de plus s'ajoute à un seul endroit.
  var CIBLES = [
    { saisie: 'reps', cible: 'reps_visees',
      borner: function (v) { return repsEcrites(v); } },
    { saisie: 'charge_kg', cible: 'charge_cible_kg',
      borner: function (v) { return decimalOuNul(v, 0, 1000); } },
    { saisie: 'duree_s', cible: 'duree_cible_s',
      borner: function (v) { return nulSiHorsBornes(borne(v, DUREE_MIN, DUREE_MAX)); } },
    { saisie: 'distance_m', cible: 'distance_cible_m',
      borner: function (v) { return decimalOuNul(v, DISTANCE_MIN, DISTANCE_MAX); } }
  ];

  // ⚠️ LA GRILLE PASSE LE NOM DU CHAMP DE SAISIE, PAS CELUI DE LA COLONNE (audit 130
  // n°1, P0). `rangeeDeSerie` rappelle `surChamp` avec `duree` ou `distance_km` — les
  // noms de `THModele.CHAMPS_MESURE` —, alors que la ligne du brouillon porte `duree_s`
  // et `distance_m`, ceux que `CIBLES` lit. Sans traduction, une durée ou une distance
  // cible tapée se posait sous un nom que personne ne relisait, et disparaissait à
  // l'enregistrement, sans un mot. La séance traduit par la même table
  // (`THSeance.modifierSerie`) : on ne la réécrit pas, on la lit.
  //
  // La distance se tape en kilomètres et se range en mètres (le facteur de la table) ;
  // la durée arrive déjà en secondes (le pavé). La charge et les reps gardent le texte
  // tapé : leur nom de saisie EST leur nom de colonne, et `CIBLES` les borne.
  function champDeLEditeur(nom, valeur) {
    var c = racine.THModele.champDeMesure(nom);
    if (!c || c.cle === nom) return { cle: nom, valeur: valeur };
    if (c.facteur === 1) return { cle: c.cle, valeur: valeur };
    var n = racine.THModele.lireNombre(valeur);
    return { cle: c.cle, valeur: n === null ? null : Math.round(n * c.facteur) };
  }

  function typePropre(t) { return TYPES_SERIE.indexOf(t) >= 0 ? t : 'travail'; }

  // La base vers l'écran. La ligne rendue est une ligne de SAISIE : c'est
  // `rangeeDeSerie` qui la lira, et elle ne connaît que ces noms-là.
  //
  // `note`, `rpe`, `ressenti`, `validee_a` n'existent pas dans `routine_sets` —
  // une routine ne porte aucune trace d'exécution. On les pose à `null` plutôt
  // que de les omettre : la rangée les lit, et une propriété absente et une
  // propriété nulle ne se comportent pas pareil au rendu.
  function enSaisie(set) {
    var ligne = {
      id: (set && set.id) || null,
      type_serie: typePropre(set && set.type_serie),
      note: null, rpe: null, ressenti: null, validee_a: null
    };
    CIBLES.forEach(function (c) {
      var v = set ? set[c.cible] : null;
      ligne[c.saisie] = (v === undefined) ? null : v;
    });
    return ligne;
  }

  // ⚠️ `rang` COMMENCE À 1. `routine_sets_rang_unique` porte `rang >= 1`, là où
  // `routine_exercises.rang` accepte 0 : les deux tables ne comptent pas pareil,
  // et les confondre donnerait un 23514 à chaque première série.
  //
  // ⚠️ LA CHARGE CIBLE EST FACULTATIVE ET NE PRIME JAMAIS (§7 quindecies.3).
  // La routine dit la structure, le moteur dit les charges. On l'écrit si elle
  // est là, on ne l'invente jamais.
  function normaliserSerie(s, routineExerciceId, rang, userId) {
    var l = {
      routine_exercise_id: routineExerciceId,
      user_id: userId || null,
      rang: rang,
      type_serie: typePropre(s && s.type_serie)
    };
    CIBLES.forEach(function (c) { l[c.cible] = c.borner(s ? s[c.saisie] : null); });
    return l;
  }

  // Les lignes à écrire pour UN exercice, dans l'ordre de la liste. Le rang est
  // la POSITION, comme pour les exercices : il ne se saisit pas.
  //
  // ⚠️ UNE ENTRÉE DE FILE POSÉE AVANT LE CHANTIER 43 PORTE UN ENTIER.
  //
  // Le report de fin de séance pose son intention SUR DISQUE, et elle peut y
  // dormir des jours — une mise à jour de l'app la retrouve telle quelle. Avant
  // ce chantier, `voulues[].series` était le NOMBRE de séries ; depuis, c'est la
  // liste. Sur une forme ancienne, on rend `null` : l'appelant ne touche alors
  // PAS aux séries programmées de cet exercice.
  //
  // C'est le choix conservateur, et c'est le bon : traiter l'entier comme une
  // liste vide effacerait la structure d'une routine à la première vidange, et
  // lever bloquerait la file définitivement — les deux pires issues possibles
  // pour une entrée qu'on ne peut plus corriger.
  // Le nombre de lignes d'échauffement d'un exercice de routine (sa forme écrite), ou `null` quand ses séries ne sont pas lisibles.
  function nombreDeChauffes(exo) {
    var l = seriesEcrites(exo, null, null);
    return l === null ? null : l.filter(function (s) { return s && s.type_serie === 'echauffement'; }).length;
  }

  function seriesEcrites(exo, routineExerciceId, userId) {
    var liste = exo && exo.series;
    if (!Array.isArray(liste)) return null;
    return liste.map(function (s, i) {
      return normaliserSerie(s, routineExerciceId, i + 1, userId);
    });
  }

  // ⚠️ CE QUI SERA ÉCRIT, NOMMÉ UNE FOIS. `normaliserExercice` composait ces
  // deux expressions et l'écran en composait d'autres : la carte pouvait donc
  // afficher un nombre que la base ne recevrait jamais. C'est le défaut trouvé
  // par la mutation M7 au chantier 41, sur les séries ; les deux colonnes
  // NULLABLES tombent dans le même piège, et pour la même raison.
  //
  // Une valeur hors bornes rend `null` — PAS le plafond : `reps_visees` et
  // `repos_cible_s` acceptent NULL, et « non renseigné » est plus honnête
  // qu'un nombre que personne n'a saisi. `series`, elle, est NOT NULL : c'est
  // pour ça, et seulement pour ça, que `serieBornee` ramène dans la plage.
  function repsEcrites(v) { return nulSiHorsBornes(repsValides(v)); }
  function reposEcrit(v) { return nulSiHorsBornes(reposValide(v)); }

  // Valide une routine complète avant écriture. Rend la liste des problèmes,
  // pas un booléen : l'écran doit pouvoir dire LEQUEL est en cause.
  function valider(brouillon, routines) {
    var b = brouillon || {};
    var soucis = [];
    if (!nomValide(b.nom)) {
      soucis.push({ champ: 'nom', raison: nomPropre(b.nom) ? 'trop-long' : 'vide' });
    } else if (nomEnConflit(b.nom, routines, b.id || b.idNeuf)) {
      soucis.push({ champ: 'nom', raison: 'doublon' });
    }
    if (!dossierValide(b.dossier)) soucis.push({ champ: 'dossier', raison: 'trop-long' });
    (b.exercices || []).forEach(function (e, i) {
      if (!e || !e.exercise_slug) soucis.push({ champ: 'exercice', rang: i, raison: 'sans-exercice' });
      if (!reposValide(e && e.repos_cible_s).ok) soucis.push({ champ: 'repos_cible_s', rang: i, raison: 'hors-bornes' });
      // ⚠️ UN EXERCICE SANS AUCUNE SÉRIE N'EST PAS UNE STRUCTURE (chantier 43).
      // L'ancien modèle l'interdisait par construction — `series` était bornée à
      // 1 minimum. Avec une ligne par série, la liste peut se vider : on le
      // refuse ici, sinon la routine démarrerait une séance sans rien à faire.
      //
      // ⚠️ ET ON NE JUGE QUE CE QU'ON VOIT. Une forme ANCIENNE — `series` entier,
      // posée en file avant ce chantier — n'est pas une liste vide : c'est une
      // liste qu'on ne connaît pas. `seriesEcrites` ne touche alors à rien, et
      // refuser ici prétendrait savoir qu'il n'y a aucune série. Les deux
      // fonctions tiennent le même raisonnement, sur le même test.
      var lignes = (e && e.series);
      if (Array.isArray(lignes)) {
        if (!lignes.length) soucis.push({ champ: 'series', rang: i, raison: 'aucune-serie' });
        lignes.forEach(function (ligne, j) {
          if (!repsValides(ligne && ligne.reps).ok) {
            soucis.push({ champ: 'reps_visees', rang: i, serie: j, raison: 'hors-bornes' });
          }
        });
      }
    });
    return { valide: soucis.length === 0, soucis: soucis };
  }

  // ── Deux versions d'une même routine (23/12/2026, GEN-2) ────────────────
  //
  // Une routine se change à plusieurs endroits : deux appareils, la file d'un téléphone resté hors ligne, l'éditeur ouvert depuis une heure.
  // Écrire la liste voulue telle quelle effaçait ce que l'autre avait ajouté. On compare donc TROIS états :
  //   `depart` : la routine telle que la personne l'avait sous les yeux avant son geste ;
  //   `base`   : ce que la base porte maintenant ;
  //   `voulu`  : ce que le geste a laissé.
  // Ce que le geste a changé l'emporte ; ce qu'il n'a pas touché vient de la base. Exercice par exercice (`id`), champ par champ.
  // `depart` absent (une intention posée par une version d'avant) : on ne sait pas ce que le geste a changé, `voulu` l'emporte en entier.
  // Rien n'est modifié en place. La POSITION dans la liste rendue est le rang.
  var CHAMPS_FUSIONNES = ['exercise_slug', 'repos_cible_s', 'note', 'zone', 'chauffes_du_coach'];

  // La valeur d'un champ telle qu'elle s'écrirait ; `undefined` : cette liste ne porte pas le champ, elle n'en dit rien.
  function valeurDuChamp(e, champ) {
    if (!e || e[champ] === undefined) return undefined;
    return normaliserExercice(e, null, 0)[champ];
  }
  function empreinteDesSeries(e) {
    var l = seriesEcrites(e, null, null);
    return l === null ? undefined : JSON.stringify(l);
  }
  function parIdentifiant(liste) {
    var o = {};
    (liste || []).forEach(function (e, i) { if (e && e.id) o[e.id] = { e: e, i: i }; });
    return o;
  }
  // Un exercice que les deux portent : le champ que le geste n'a pas changé reprend celui de la base.
  function exerciceFusionne(d, b, v) {
    var sortie = Object.assign({}, b, v);
    CHAMPS_FUSIONNES.forEach(function (c) {
      var vv = valeurDuChamp(v, c), dd = d ? valeurDuChamp(d, c) : undefined;
      if (vv === undefined || (d && (dd === undefined ? null : dd) === vv)) sortie[c] = b[c];
    });
    var sv = empreinteDesSeries(v);
    if (sv === undefined || (d && empreinteDesSeries(d) === sv)) sortie.series = b.series;
    return sortie;
  }
  function modifie(d, v) {
    return empreinteDesSeries(d) !== empreinteDesSeries(v) ||
      CHAMPS_FUSIONNES.some(function (c) { var x = valeurDuChamp(v, c); return x !== undefined && x !== valeurDuChamp(d, c); });
  }
  // Deux exercices sont-ils du même superset dans cette liste ? `null` : elle ne porte pas les deux.
  function enSuperset(liste, index, a, b) {
    var x = index[a], y = index[b];
    if (!x || !y) return null;
    var bloc = blocDe(liste, x.i);
    return y.i >= bloc.debut && y.i <= bloc.fin;
  }

  function fusionner(depart, base, voulu) {
    var B = base || [], V = voulu || [], D = depart || null;
    var iB = parIdentifiant(B), iV = parIdentifiant(V), iD = parIdentifiant(D);
    var garde = {};
    B.forEach(function (b) {
      if (iV[b.id]) garde[b.id] = exerciceFusionne(iD[b.id] && iD[b.id].e, b, iV[b.id].e);
      else if (D && !iD[b.id]) garde[b.id] = b;                       // ajouté ailleurs depuis
    });
    V.forEach(function (v) {
      if (!v || !v.id || iB[v.id]) return;
      // Retiré ailleurs : il ne revient que si ce geste-ci l'a changé (un travail ne s'efface pas en silence).
      if (!iD[v.id] || modifie(iD[v.id].e, v)) garde[v.id] = v;
    });
    var ids = function (liste, dans) { return (liste || []).filter(function (e) { return e && e.id && dans[e.id]; }).map(function (e) { return e.id; }); };
    // L'ordre : celui du geste s'il a déplacé quelque chose, sinon celui de la base ; ce que l'autre liste a en plus se range après son
    // voisin de devant.
    var deplace = !D || ids(D, iV).join() !== ids(V, iD).join();
    var ordre = ids(deplace ? V : B, garde), autre = ids(deplace ? B : V, garde);
    autre.forEach(function (id, k) {
      if (ordre.indexOf(id) >= 0) return;
      var j = k - 1;
      while (j >= 0 && ordre.indexOf(autre[j]) < 0) j--;
      ordre.splice(j < 0 ? 0 : ordre.indexOf(autre[j]) + 1, 0, id);
    });
    var l = [];
    for (var n = 0; n + 1 < ordre.length; n++) {
      var v = enSuperset(V, iV, ordre[n], ordre[n + 1]), b = enSuperset(B, iB, ordre[n], ordre[n + 1]);
      var d = D ? enSuperset(D, iD, ordre[n], ordre[n + 1]) : null;
      l.push((v === null || (b !== null && v === d) ? b : v) === true);
    }
    return appliquerLiens(ordre.map(function (id) { return garde[id]; }), l);
  }

  // Ce qui s'écrirait : deux listes de même empreinte sont la même routine.
  function empreinteDesExercices(liste) {
    return JSON.stringify(appliquerLiens(liste || [], liens(liste)).map(function (e) { return ligneDExercice(e); }));
  }

  // Ce que contient une routine, sans aucun identifiant : la même avant l'envoi et relue de la base.
  function signatureDeRoutine(r) {
    var sansId = function (x) { var y = Object.assign({}, x); delete y.id; return y; };
    var lignes = JSON.parse(empreinteDesExercices((r && r.exercices) || [])).map(function (e) {
      var l = sansId(e);
      if (l.series) l.series = l.series.map(sansId);
      return l;
    });
    return JSON.stringify([nomPropre(r && r.nom), lignes]);
  }

  // LES GESTES QUI SE SUIVENT. `etapes` : le départ, puis ce que chaque geste d'avant avait laissé et dont on ne sait pas s'il est arrivé
  // (envoyé, la réponse perdue). Le départ à comparer est la dernière étape que la base porte déjà : sans ça, « Annuler » un geste déjà
  // arrivé passait pour « rien de changé » et le geste restait.
  function fusionnerDepuis(etapes, base, voulu) {
    var depart = (etapes && etapes[0]) || null;
    var ici = empreinteDesExercices(base);
    if (depart) etapes.slice(1).forEach(function (e) {
      if (empreinteDesExercices(fusionner(depart, base, e)) === ici) depart = e;
    });
    return fusionner(depart, base, voulu);
  }

  // Un exercice prêt pour `routine_enregistrer` : la liste blanche, et ses séries dans l'ordre. `series` absente (une forme ancienne qu'on ne
  // sait pas lire) : la base garde les siennes.
  function ligneDExercice(e, enBase) {
    var l = normaliserExercice(e, null, 0), series = seriesEcrites(e, null, null);
    delete l.rang;
    // CONTRA-725 D5 — « le moteur propose, l'utilisateur décide » : quand la personne fixe elle-même le nombre de chauffes d'un exercice
    // dont le coach les choisissait (des lignes d'échauffement ajoutées ou retirées, dans l'éditeur ou par le report de fin de séance),
    // la marque s'efface : ses lignes sont les siennes (nombre fixé), et le coach ne les repose plus d'office.
    if (enBase && enBase.chauffes_du_coach === true) {
      var nA = nombreDeChauffes(enBase), nV = nombreDeChauffes(e);
      if (nA !== null && nV !== null && nA !== nV) l.chauffes_du_coach = false;
    }
    if (series !== null) l.series = series.map(function (s) {
      var x = Object.assign({}, s);
      delete x.routine_exercise_id; delete x.user_id; delete x.rang;
      return x;
    });
    return l;
  }

  // ── L'écriture d'une routine, la seule ──────────────────────────────────
  //
  // Une transaction en base (`routine_enregistrer`, v2_182) : la routine entière, ou rien. Lire l'état, fusionner, écrire en disant quelle
  // version on a lue ; la base a bougé entre les deux, on refait la fusion sur le nouvel état. L'éditeur, la file et les créations passent
  // tous ici.
  //   `d` : { id, champs, etapes, voulues, creer, dejaEnvoyee }. `dejaEnvoyee` : cette création est peut-être arrivée, la réponse perdue ; la
  // routine se lit d'abord, pour se fondre avec ce qu'un autre appareil y a mis depuis au lieu de l'écraser. `voulues` absente : les exercices ne changent pas.
  // Rend `{ routine }` (telle que la base la porte, brute) ou `{ absente: true }`. Une erreur remonte telle quelle.
  var ESSAIS_MAX = 3;
  async function ecrire(d, ecrivain) {
    var champs = ligneRoutine(d.champs || {});
    var etat = d.creer && !d.dejaEnvoyee ? null : await ecrivain.etatDeRoutine(d.id);
    if (!etat && !d.creer) return { absente: true };
    for (var essai = 0; essai < ESSAIS_MAX; essai++) {
      var lignes = null;
      if (d.voulues) {
        var base = etat ? exercicesDeLaBase(etat.routine) : [], enBase = parIdentifiant(base);
        lignes = (etat ? fusionnerDepuis(d.etapes, base, d.voulues) : d.voulues).map(function (e) {
          return ligneDExercice(e, enBase[e.id] && enBase[e.id].e);
        });
        // Déjà dans l'état voulu (une vidange rejouée) : rien à écrire. Comparé à la base TELLE QU'ELLE EST, jamais à sa version remise
        // d'aplomb : un superset resté à un seul exercice est un écart, l'écriture le dissout.
        var enPlace = JSON.stringify(base.map(function (e) { return ligneDExercice(e); }));
        if (etat && !Object.keys(champs).length && JSON.stringify(lignes) === enPlace) return { routine: etat.routine };
      }
      var r = await ecrivain.enregistrerRoutine(d.id, champs, lignes, etat ? etat.version : null, !!d.creer);
      if (!r || r.absente) return { absente: true };
      if (!r.conflit) return { routine: r.etat.routine };
      etat = r.etat;
    }
    // Une écriture ailleurs à chaque essai : on repassera (40001, que la file retente).
    var e = new Error('la routine change en même temps ailleurs');
    e.code = '40001';
    throw e;
  }

  // Les exercices d'une routine lue, dans l'ordre, au vocabulaire de la SAISIE. PostgREST ne garantit aucun ordre dans une ressource imbriquée.
  function exercicesDeLaBase(brute) {
    var parRang = function (a, b) { return (a.rang || 0) - (b.rang || 0); };
    return ((brute && brute.routine_exercises) || []).slice().sort(parRang).map(function (e) {
      return Object.assign({}, e, { series: (e.routine_sets || []).slice().sort(parRang).map(enSaisie) });
    });
  }

  // Une ligne prête pour la base : rien d'autre que la liste blanche, et les
  // valeurs déjà bornées. `routine_id` est omis quand il n'est pas connu — une
  // mise à jour ne le renvoie pas.
  function normaliserExercice(e, routineId, rang) {
    var o = {
      exercise_slug: (e && e.exercise_slug) || null,
      rang: rang,
      repos_cible_s: reposEcrit(e && e.repos_cible_s),
      groupe_superset: groupeValide(e && e.groupe_superset),
      note: texteOuNul(e && e.note)
    };
    // 193-3 — la zone ne part que si l'appelant la porte : une intention posée avant la 193-3 (sans la clé) n'efface pas la
    // zone d'une ligne qui en a une.
    if (e && e.zone !== undefined) o.zone = zoneValide(e.zone);
    if (e && e.chauffes_du_coach !== undefined && e.chauffes_du_coach !== null) o.chauffes_du_coach = e.chauffes_du_coach === true;
    if (routineId) o.routine_id = routineId;
    // ⚠️ L'IDENTIFIANT, QUAND L'APPELANT EN FOURNIT UN. `routine_exercises.id`
    // a `gen_random_uuid()` en défaut : l'app peut donc fabriquer le sien, et
    // c'est ce qui rend le report de fin de séance IDEMPOTENT — rejoué, il
    // retrouve la ligne au lieu d'en insérer une seconde.
    //
    // ⚠️ L'ÉDITEUR EN FOURNIT UN DEPUIS LE CHANTIER 43, et il le DOIT : les
    // séries programmées visent leur exercice par clé étrangère, donc un
    // exercice créé sans identifiant connu d'avance ne pourrait pas emporter sa
    // structure dans le même passage.
    if (e && e.id) o.id = e.id;
    return o;
  }

  // `routine_exos_superset_positif` : NULL ou >= 0. Relevé sur le CHECK de la
  // base, pas supposé — comme les autres bornes de ce fichier.
  function groupeValide(v) {
    if (v === null || v === undefined || v === '') return null;
    var n = Number(v);
    if (!isFinite(n) || Math.floor(n) !== n || n < 0) return null;
    return n;
  }

  function texteOuNul(v) {
    if (v === null || v === undefined) return null;
    var t = String(v).trim();
    return t ? t : null;
  }

  // ══ LE GROUPEMENT DANS L'ÉDITEUR (chantier 28) ═══════════════════════════
  //
  // Un superset est une suite CONTIGUË : `THModele.memeBloc` compare des lignes
  // voisines. Dans une liste, la seule chose qui définit un groupe est donc
  // « untel est collé au suivant » — un LIEN entre deux voisins.
  //
  // C'est aussi ce qui rend le geste juste ici : l'éditeur est une liste où l'on
  // range librement, et un lien entre voisins se pose d'un seul appui. Le mode
  // sélection du §5.7 existe pour la SÉANCE, où les blocs sont loin les uns des
  // autres et où l'on ne veut pas réordonner pour grouper.
  //
  // ⚠️ Les numéros de groupe ne sont jamais saisis ni conservés : ils se
  // recalculent depuis les liens, comme les étiquettes A1/B1 se recalculent
  // depuis les blocs (§2.4).
  function liens(exercices) {
    var l = [];
    var liste = exercices || [];
    for (var i = 0; i + 1 < liste.length; i++) {
      var a = liste[i].groupe_superset, b = liste[i + 1].groupe_superset;
      l.push(a !== null && a !== undefined && a === b);
    }
    return l;
  }

  function appliquerLiens(exercices, l) {
    var liste = (exercices || []).map(function (e) { return Object.assign({}, e); });
    var n = 0, i = 0;
    while (i < liste.length) {
      var j = i;
      while (j + 1 < liste.length && l[j]) j++;
      var groupe = (j > i) ? ++n : null;
      for (var k = i; k <= j; k++) liste[k].groupe_superset = groupe;
      i = j + 1;
    }
    return liste;
  }

  // Bascule le lien entre `i` et `i+1`, et renumérote tout derrière.
  function basculerLien(exercices, i) {
    var l = liens(exercices);
    if (i < 0 || i >= l.length) return (exercices || []).slice();
    l[i] = !l[i];
    return appliquerLiens(exercices, l);
  }

  // ⚠️ DÉGROUPER S'ÉCRIT AVEC LES LIENS, PAS À CÔTÉ D'EUX. Sortir l'exercice
  // `i` de son groupe, c'est couper les DEUX liens qui l'y tenaient — celui de
  // gauche et celui de droite. Rien d'autre à faire : `appliquerLiens`
  // renumérote, et un groupe qui tombe à un seul exercice se dissout de
  // lui-même (§7 decies — il n'existe pas de superset à un).
  //
  // C'est le pendant de `THSeance.degrouperExercice` côté routine, et il n'en
  // recopie pas la logique : ici un groupe EST une suite de liens.
  function degrouper(exercices, i) {
    var l = liens(exercices);
    if (i > 0) l[i - 1] = false;
    if (i < l.length) l[i] = false;
    return appliquerLiens(exercices, l);
  }

  // Ce que le menu a le droit de proposer, lu sur les mêmes liens. Sans ça,
  // l'écran redéciderait tout seul ce qu'est un groupe.
  function estGroupe(exercices, i) {
    var l = liens(exercices);
    return (i > 0 && l[i - 1] === true) || (i < l.length && l[i] === true);
  }

  function peutGrouper(exercices, i) {
    var l = liens(exercices);
    return i < l.length && l[i] !== true;
  }

  // Remet les numéros d'aplomb après un déplacement ou un retrait : les liens se
  // relisent de la NOUVELLE adjacence. Déplacer un exercice au milieu d'un
  // superset le coupe donc en deux, et le sortir le dégroupe — ce qui est
  // exactement ce que montre la liste, à l'endroit où on vient de le lâcher.
  function renumeroter(exercices) {
    return appliquerLiens(exercices, liens(exercices));
  }

  // ══ LES GESTES DE « LE COACH RELIT TA SEMAINE » (66B, QUESTIONNAIRE §5 ter.4 bis) ══
  //
  // Deux fonctions pures. Chacune rend la liste VOULUE complète d'une routine — la forme que le report de fin de
  // séance pose dans la file (`ROUTINE_EXOS` / `PLAN`, les exercices tels que l'app les tient, séries comprises) —
  // ou `null` si la routine ne correspond plus à la proposition (elle a changé depuis la relecture). Rien n'est
  // modifié en place : une copie, toujours.

  // Le bloc d'un exercice : lui seul, ou tout son groupe de superset CONTIGU (les liens entre voisins, `liens`).
  function blocDe(exercices, i) {
    var l = liens(exercices), debut = i, fin = i;
    while (debut > 0 && l[debut - 1]) debut--;
    while (fin < l.length && l[fin]) fin++;
    return { debut: debut, fin: fin };
  }
  function indexDuSlug(exercices, slug) {
    for (var i = 0; i < exercices.length; i++) if (exercices[i] && exercices[i].exercise_slug === slug) return i;
    return -1;
  }
  function copieExercice(e) { return Object.assign({}, e, { series: (e.series || []).slice() }); }

  // LE RETRAIT (« Retirer ces séries ») : `lignes` — celles de la proposition pour CETTE routine, `{ exercise_slug,
  // de, a }`. Pour chacune, l'exercice au slug `exercise_slug` qui a EXACTEMENT `de` séries de travail
  // (`Modele.estTravail`) — le premier s'il y en a deux ; on retire ses DERNIÈRES séries de travail jusqu'à `a`.
  // Chauffes et autres séries intactes ; l'ordre et les groupes de superset intacts. Une ligne sans exercice
  // correspondant : `null`.
  function retraitDeSeries(routine, lignes) {
    var M = racine.THModele;
    var exercices = ((routine && routine.exercices) || []).map(copieExercice);
    var pris = {};
    for (var k = 0; k < (lignes || []).length; k++) {
      var l = lignes[k], trouve = -1;
      for (var i = 0; i < exercices.length; i++) {
        if (pris[i] || exercices[i].exercise_slug !== l.exercise_slug) continue;
        if (exercices[i].series.filter(function (s) { return M.estTravail(s); }).length === l.de) { trouve = i; break; }
      }
      if (trouve < 0 || !(l.a >= 1 && l.a < l.de)) return null;
      pris[trouve] = true;
      var aRetirer = l.de - l.a, series = exercices[trouve].series;
      for (var j = series.length - 1; j >= 0 && aRetirer > 0; j--) {
        if (M.estTravail(series[j])) { series.splice(j, 1); aRetirer--; }
      }
    }
    return exercices;
  }

  // LA MISE EN TÊTE (« En faire ma priorité ») : le bloc de `exerciceSlug` passe juste avant le bloc d'`avant` (même
  // définition du bloc). Introuvable, ou déjà avant : `null` (rien à écrire). Les numéros de superset se relisent
  // de la nouvelle adjacence (`renumeroter`), comme après un déplacement dans l'éditeur.
  function miseEnTete(routine, exerciceSlug, avant) {
    var exercices = ((routine && routine.exercices) || []).map(copieExercice);
    var i = indexDuSlug(exercices, exerciceSlug), j = indexDuSlug(exercices, avant);
    if (i < 0 || j < 0) return null;
    var lui = blocDe(exercices, i), cible = blocDe(exercices, j);
    if (lui.debut <= cible.debut) return null;
    var bloc = exercices.slice(lui.debut, lui.fin + 1);
    var reste = exercices.slice(0, lui.debut).concat(exercices.slice(lui.fin + 1));
    return renumeroter(reste.slice(0, cible.debut).concat(bloc, reste.slice(cible.debut)));
  }

  // ══ 188-1 — LES GESTES DES CARTES D'ÉQUILIBRE (MOTEUR §9.27) ═══════════════════════════════════════════════════════
  //
  // Deux fonctions pures de plus, sur le modèle de `retraitDeSeries` et `miseEnTete` : chacune rend la liste VOULUE
  // complète de la routine (la forme que `poserRoutineVoulue` envoie par la file), ou `null` si la routine ne correspond
  // plus à la proposition. Une copie, toujours. AUCUN NOMBRE FIXE : le nombre de séries d'un exercice ajouté est celui que
  // l'appelant donne (l'habitude de la personne), la série ajoutée copie la dernière série de travail de l'exercice.

  // 224 (MOTEUR §9.27, amendé) — LA PLACE D'UN EXERCICE AJOUTÉ PAR UNE CARTE : UNE FONCTION, lue par la carte (« après Tirage vertical »)
  // ET par l'écriture (`ajoutDExercice`) — le texte dit la place réelle parce que les deux lisent celle-ci.
  //   1. juste après le dernier exercice de la même famille (un muscle principal en commun) ;
  //   2. sinon, un gros mouvement après le dernier gros mouvement, avant les petits (27/12/2026) ; tout autre, avant les finitions de fin de séance ;
  //   3. jamais après une finition : une famille trouvée au-delà des finitions finales est ramenée avant elles.
  // Une FINITION : ce qui ne porte pas de volume (le cardio, le tapis : `Semaine.porteDuVolume`), un exercice au temps (une durée
  // cible), le gainage (le seul principal est les abdominaux — le rôle « T » du générateur). Seule la SUITE de finitions qui ferme
  // la routine compte : un tapis d'échauffement en tête n'en est pas une.
  // `cat` : le catalogue indexé par slug. Sans catalogue (ou slug inconnu), la fin de la routine.
  // Rend `{ index, apres, avant }` : où insérer, le slug qu'elle suit (ou `null`), le slug qu'elle précède (ou `null`, en dernier).
  function estFinition(ex, cat) {
    var f = cat && cat[ex.exercise_slug], prim = (f && f.muscles_primaires) || [];
    if (f && !racine.THSemaine.porteDuVolume(f)) return true;
    // 16/11/2026 (contradicteur du rôle) — la mobilité est une finition, même comptée en reps et même avec un muscle primaire
    // (`nature = 'mobilite'`, v2_096) : elle ne fait ni le dernier exercice de travail d'une routine ni la place d'un ajout.
    if (f && f.nature === 'mobilite') return true;
    if (prim.length === 1 && prim[0] === 'abdominaux') return true;
    return (ex.series || []).some(function (s) { return !!s && !!(s.duree_s || s.duree_cible_s); });
  }
  function estGrosMouvement(slug, fiche) {
    return !!fiche && racine.THMoteur.estPolyarticulaire({ slug: slug, prim: fiche.muscles_primaires, sec: fiche.muscles_secondaires, stab: fiche.muscles_stabilisateurs });
  }
  function placeDAjout(routine, slug, cat) {
    var exercices = (routine && routine.exercices) || [];
    var n = exercices.length, fin = n;
    while (fin > 0 && estFinition(exercices[fin - 1], cat)) fin--;
    if (fin > 0) fin = blocDe(exercices, fin - 1).fin + 1;   // une finition liée à un exercice de travail travaille avec lui : l'ajout ne coupe jamais leur superset
    var f = cat && cat[slug], prim = (f && f.muscles_primaires) || [], dernier = -1, dernierGros = -1;
    for (var i = 0; i < fin; i++) {
      var g = cat && cat[exercices[i].exercise_slug];
      if (g && (g.muscles_primaires || []).some(function (m) { return prim.indexOf(m) >= 0; })) dernier = i;
      if (estGrosMouvement(exercices[i].exercise_slug, g)) dernierGros = i;
    }
    if (dernier < 0 && estGrosMouvement(slug, f)) dernier = dernierGros;
    var index = fin;
    if (dernier >= 0) index = blocDe(exercices, dernier).fin + 1;
    if (index > fin) index = fin;
    return { index: index, apres: index > 0 ? exercices[index - 1].exercise_slug : null, avant: index < n ? exercices[index].exercise_slug : null };
  }

  // 16/11/2026 (MOTEUR §9.27 quater, I217) — LE RÔLE D'UN EXERCICE DANS SA ROUTINE : par rapport au PREMIER et au DERNIER exercice
  // qui porte du volume et n'est pas une finition (`estFinition`) — avant le premier : `ouverture` ; après le dernier : `fin` ;
  // entre (bornes comprises) : `travail`. Un exercice dans un superset prend le rôle de son BLOC (`blocDe`) : une finition liée
  // à un exercice de travail travaille. Une routine sans exercice de volume : `null` (pas de regroupement entre routines).
  // Exercice absent : `null`. Ni les séries, ni les reps, ni la zone, ni le superset ne séparent deux routines : le rôle seul.
  function roleDansLaRoutine(routine, slug, cat) {
    var exercices = (routine && routine.exercices) || [];
    var i = indexDuSlug(exercices, slug);
    if (i < 0) return null;
    var premier = -1, dernier = -1;
    for (var k = 0; k < exercices.length; k++) {
      if (exercices[k] && !estFinition(exercices[k], cat)) { if (premier < 0) premier = k; dernier = k; }
    }
    if (premier < 0) return null;
    var b = blocDe(exercices, i);
    if (b.fin < premier) return 'ouverture';
    if (b.debut > dernier) return 'fin';
    return 'travail';
  }

  // 16/11/2026 (I219) — LA SIGNATURE des exercices qu'un geste a écrits : tout ce qui s'écrirait (`ligneDExercice`), dans l'ordre. « Annuler »
  // ne rend une routine que si ses exercices portent ENCORE cette signature (sinon elle a changé depuis : on n'y touche pas). N'y entrent
  // pas les identifiants (posés par la file) ni la marque des chauffes du coach, que l'écriture peut effacer elle-même (D5).
  function signatureDesExercices(exercices) {
    return JSON.stringify(renumeroter(exercices).map(function (e) {
      var l = ligneDExercice(e);
      // La zone toujours en dernier : absente, elle s'écrit NULL, et la place d'une clé ne fait pas deux routines différentes.
      var zone = l.zone || null;
      delete l.id; delete l.chauffes_du_coach; delete l.zone;
      l.zone = zone;
      return l;
    }));
  }

  // L'AJOUT d'un exercice avec `nSeries` séries de travail (au moins une), chacune avec ses `reps` visées quand l'appelant les donne
  // (jamais une ligne sans reps pour une carte : 224). La PLACE vient de `placeDAjout` quand `cat` est donné, sinon la fin de routine.
  // Déjà là : `null`. `opts` : `{ reps, cat }`.
  function ajoutDExercice(routine, slug, nSeries, opts) {
    var exercices = ((routine && routine.exercices) || []).map(copieExercice);
    if (!slug || indexDuSlug(exercices, slug) >= 0) return null;
    var n = nSeries >= 1 ? Math.floor(nSeries) : 1;
    var reps = opts && opts.reps >= 1 ? opts.reps : null;
    var series = [];
    for (var i = 0; i < n; i++) series.push(enSaisie({ type_serie: 'travail', reps_visees: reps, duree_cible_s: (opts && opts.duree_s) || null }));
    var neuf = { exercise_slug: slug, series: series, repos_cible_s: null, groupe_superset: null, note: null, zone: null };
    var place = opts && opts.cat ? placeDAjout(routine, slug, opts.cat).index : exercices.length;
    exercices.splice(place, 0, neuf);
    return renumeroter(exercices);
  }

  // LA SÉRIE DE PLUS d'un exercice de la routine : une copie de sa dernière série de travail, posée juste après. Sans
  // série de travail, ou exercice absent : `null`.
  function ajoutDeSerie(routine, slug) {
    var M = racine.THModele;
    var exercices = ((routine && routine.exercices) || []).map(copieExercice);
    var i = indexDuSlug(exercices, slug);
    if (i < 0) return null;
    var series = exercices[i].series, dernier = -1;
    // 193-1 — la série de plus est une grosse série : elle suit la dernière série de travail qui n'est pas un recul, et la copie.
    for (var j = 0; j < series.length; j++) if (M.estTravailHorsRecul(series[j])) dernier = j;
    if (dernier < 0) return null;
    series.splice(dernier + 1, 0, Object.assign({}, series[dernier], { id: null }));
    return renumeroter(exercices);
  }

  // 18/12/2026 (MOTEUR « Delta du 18/12/2026 — les séries plus légères se proposent ») — « UNE GROSSE SÉRIE, PUIS DES SÉRIES PLUS LÉGÈRES » sur UN exercice du
  // brouillon : la première série de travail reste la grosse série, les suivantes deviennent des `recul` à `repsReculs` reps (la charge n'est jamais écrite ici :
  // le coach la calcule le jour même, 193-1 et 193-5). `null` : moins de trois séries de travail, ou déjà des reculs. Une copie, toujours.
  function passerEnReculs(exo, repsReculs) {
    var M = racine.THModele;
    if (!exo || !(repsReculs >= 1)) return null;
    var copie = copieExercice(exo), vues = 0;
    var travail = copie.series.filter(function (s) { return M.estTravailHorsRecul(s); });
    if (travail.length < 3 || copie.series.some(function (s) { return M.estRecul(s); })) return null;
    copie.series = copie.series.map(function (s) {
      if (!M.estTravailHorsRecul(s)) return s;
      return ++vues === 1 ? s : Object.assign({}, s, { type_serie: 'recul', reps: repsReculs });
    });
    return copie;
  }
  // Le même geste sur une ROUTINE enregistrée (la carte de l'ouverture du bloc) : les exercices voulus, ou `null` (exercice absent ou qui ne s'y prête pas).
  function reculsDansLaRoutine(routine, slug, repsReculs) {
    var exercices = ((routine && routine.exercices) || []).map(copieExercice);
    var i = indexDuSlug(exercices, slug);
    if (i < 0) return null;
    var neuf = passerEnReculs(exercices[i], repsReculs);
    if (!neuf) return null;
    exercices[i] = neuf;
    return renumeroter(exercices);
  }
  // Le même retour sur une ROUTINE enregistrée (le bouton de la carte « Pourquoi ces charges ? » en séance) : les exercices voulus, ou `null` (exercice absent, ou sans recul).
  // `avant` (facultatif) : les reps d'avant le « Oui » (`repsDeTravail`), que « Annuler » remet telles quelles.
  function seriesEgalesDansLaRoutine(routine, slug, avant) {
    var exercices = ((routine && routine.exercices) || []).map(copieExercice);
    var i = indexDuSlug(exercices, slug);
    if (i < 0) return null;
    var neuf = revenirAuxSeriesEgales(exercices[i], avant);
    if (!neuf) return null;
    exercices[i] = neuf;
    return renumeroter(exercices);
  }
  // Les reps des séries de travail d'un exercice de la routine, dans l'ordre ; `null` : exercice absent.
  function repsDeTravail(routine, slug) {
    var exos = (routine && routine.exercices) || [], i = indexDuSlug(exos, slug);
    return i < 0 ? null : (exos[i].series || []).filter(function (s) { return racine.THModele.estTravailHorsRecul(s); }).map(function (s) { return s.reps; });
  }
  // L'inverse (« Revenir à des séries égales ») : chaque recul redevient une série de travail aux reps de la grosse série. `null` : aucun recul.
  // Avec `avant`, les reps de chaque série de travail avant le passage en reculs (5 / 8 / 10 ne revient pas en 5 / 5 / 5) ; une série ajoutée depuis : les reps de la grosse série.
  function revenirAuxSeriesEgales(exo, avant) {
    var M = racine.THModele;
    if (!exo) return null;
    var copie = copieExercice(exo);
    var grosse = copie.series.filter(function (s) { return M.estTravailHorsRecul(s); })[0];
    if (!grosse || !copie.series.some(function (s) { return M.estRecul(s); })) return null;
    var rang = -1;
    copie.series = copie.series.map(function (s) {
      if (M.estTravailHorsRecul(s) || M.estRecul(s)) rang++;
      return M.estRecul(s) ? Object.assign({}, s, { type_serie: 'travail', reps: Array.isArray(avant) && avant[rang] >= 1 ? avant[rang] : grosse.reps }) : s;
    });
    return copie;
  }

  // 16/11/2026 (MOTEUR §9.27 quater) — LE RETRAIT D'UN EXERCICE ENTIER (« la routine apprend de tes gestes ») : l'exercice
  // au slug `slug` quitte la routine ; `report` (facultatif, `{ vers, ajout }`) ajoute `ajout` séries de plus à l'exercice
  // `vers`, chacune une copie de sa dernière série de travail (`ajoutDeSerie` : la même charge). Les supersets se relisent de la nouvelle adjacence (`renumeroter`) : un groupe tombé à un seul exercice se
  // dissout. Exercice absent, remplaçant absent ou sans série de travail : `null` (rien à écrire). Une copie, toujours.
  function retraitDExercice(routine, slug, report) {
    var base = { exercices: ((routine && routine.exercices) || []).map(copieExercice) };
    if (indexDuSlug(base.exercices, slug) < 0) return null;
    if (report) {
      if (!report.vers || report.vers === slug || !(report.ajout >= 1)) return null;
      for (var k = 0; k < Math.floor(report.ajout); k++) {
        var plus = ajoutDeSerie(base, report.vers);
        if (!plus) return null;
        base = { exercices: plus };
      }
    }
    return renumeroter(base.exercices.filter(function (x) { return !x || x.exercise_slug !== slug; }));
  }

  // ── L'aperçu de la liste ────────────────────────────────────────────────
  //
  // « 6 exercices · 21 séries ».
  //
  // ⚠️ « 3 SÉRIES × 8 REPS » N'A PLUS DE SENS (chantier 43) : depuis
  // `v2_042_routine_sets`, les lignes ne sont plus identiques — une routine
  // porte des chauffes, des dégressives et des reps qui varient d'une ligne à
  // l'autre. On annonce donc ce qui se compte : les séries de TRAVAIL.
  //
  // ⚠️ ET PLUS LES CHAUFFES (§7 septendecies.1, chantier 44). Le chantier 43
  // les disait à part — « + 5 de chauffe » — pour lever une ambiguïté de
  // compte. Le détail est inutile dans un résumé : il se voit en ouvrant la
  // routine. `nbChauffes` est parti avec son seul lecteur, plutôt que de rester
  // un champ calculé que personne ne lit (leçon de C1, chantier 39).
  //
  // ⚠️ ET C'EST LE MÊME COMPTE QUE PARTOUT AILLEURS. `THSemaine.compteSeriesPrevues`
  // (chantier 39) répond déjà à « combien de séries de travail », la règle du
  // volume comprise — un tapis programmé ne compte pas plus qu'un tapis fait.
  // En écrire un second pour les routines, c'est la maladie du §2 undecies.
  //
  // Les séries programmées ne portent pas leur slug — il vit sur l'exercice
  // parent. On le leur prête ici, le temps du comptage.
  function apercu(exercices, catalogue) {
    var liste = exercices || [];
    var plat = [];
    liste.forEach(function (e) {
      ((e && e.series) || []).forEach(function (s) {
        plat.push({ type_serie: (s && s.type_serie) || 'travail', reps: s && s.reps, validee_a: s && s.validee_a,
                    exercise_slug: e && e.exercise_slug });
      });
    });
    return {
      nbExercices: liste.length,
      nbSeries: racine.THSemaine.compteSeriesPrevues(plat, catalogue)
    };
  }

  // ══ DUPLIQUER (ECRAN-SAISIE §7 quindecies.4, chantier 52) ═══════════════
  //
  // UNE COPIE COMPLÈTE, PAR LE CHEMIN DE CRÉATION. Le brouillon rendu est celui
  // d'une routine NEUVE (`id: null`, aucune ligne existante) : `enregistrer` la
  // crée comme n'importe quelle routine, entière ou pas du tout. Rien n'est partagé avec l'originale : chaque
  // exercice et chaque série est recopié, SANS son identifiant (la copie a les
  // siens, fabriqués à l'écriture), et l'originale n'est jamais touchée.
  // Tout passe : exercices, séries, repos, notes, charges de départ, dossier.
  function copieDeRoutine(routine, nom) {
    var r = routine || {};
    return {
      id: null, nom: nom, nomChange: true,
      dossier: dossierPropre(r.dossier),
      existantes: [],
      exercices: renumeroter((r.exercices || []).map(function (e) {
        return {
          id: null, exercise_slug: e.exercise_slug,
          series: (e.series || []).map(function (l) { return Object.assign({}, l, { id: null }); }),
          repos_cible_s: e.repos_cible_s === undefined ? null : e.repos_cible_s,
          groupe_superset: e.groupe_superset === undefined ? null : e.groupe_superset,
          note: e.note === undefined ? null : e.note,
          zone: zoneValide(e.zone),
          chauffes_du_coach: e.chauffes_du_coach === true ? true : undefined
        };
      }))
    };
  }

  // ══ CHANGER DE FORMAT : CE QUE LA PERSONNE A MIS SUR UN EXERCICE LE SUIT ════
  //
  // Le dossier qui reçoit les séances d'avant : rien n'y est jamais supprimé.
  var DOSSIER_DES_ANCIENNES = 'Anciennes séances';

  // Pour chaque exercice des séances nouvelles ([{ nom, exercices: [{ exercise_slug }] }]), la ligne d'avant à reprendre :
  // d'abord dans la séance du même nom, puis ailleurs, chaque ligne d'avant une seule fois. Rend [i][j] = { seance, ligne } | null.
  function lignesAReprendre(anciennes, nouvelles) {
    var pris = new Map();
    var sortie = (nouvelles || []).map(function (rt) { return rt.exercices.map(function () { return null; }); });
    [true, false].forEach(function (memeNom) {
      (nouvelles || []).forEach(function (rt, i) {
        rt.exercices.forEach(function (e, j) {
          if (sortie[i][j]) return;
          (anciennes || []).some(function (a, k) {
            if (memeNom && a.nom !== rt.nom) return false;
            return (a.exercices || []).some(function (o) {
              if (o.exercise_slug !== e.exercise_slug || pris.has(o)) return false;
              pris.set(o, true);
              sortie[i][j] = { seance: k, ligne: o, exercices: a.exercices };
              return true;
            });
          });
        });
      });
    });
    return sortie;
  }

  // Les exercices d'un brouillon neuf, habillés de ce que la personne avait mis sur les mêmes : note, repos, charges écrites,
  // ses échauffements, ses séries plus légères et dégressives, et le superset quand tous ses membres se retrouvent dans la séance.
  // La structure (séries, reps, zone) reste celle du format choisi.
  function reprendreLesReglages(exercices, reprises) {
    var M = racine.THModele;
    var copie = function (s) { return Object.assign({}, s, { id: null }); };
    var sortie = exercices.map(function (e, j) {
      var r = reprises && reprises[j], o = r && r.ligne;
      if (!o) return e;
      var x = copieExercice(e), avant = o.series || [];
      if (o.note) x.note = o.note;
      if (o.repos_cible_s !== null && o.repos_cible_s !== undefined) x.repos_cible_s = o.repos_cible_s;
      var recul = avant.filter(function (s) { return M.estRecul(s); })[0];
      if (recul) { var y = passerEnReculs(x, recul.reps); if (y) x = y; }
      // La charge écrite suit la série de même rang et de même sorte ; au-delà, la dernière écrite.
      [M.estTravailHorsRecul, M.estRecul].forEach(function (sorte) {
        var vieilles = avant.filter(sorte), ecrites = vieilles.filter(function (s) { return s.charge_kg !== null && s.charge_kg !== undefined; });
        if (!ecrites.length) return;
        var rang = 0;
        x.series = x.series.map(function (s) {
          if (!sorte(s) || s.duree_s) return s;
          var v = vieilles[rang++], charge = v && v.charge_kg !== null && v.charge_kg !== undefined ? v.charge_kg : ecrites[ecrites.length - 1].charge_kg;
          return Object.assign({}, s, { charge_kg: charge });
        });
      });
      var sesChauffes = avant.filter(function (s) { return M.typeDe(s) === 'echauffement'; });
      if (o.chauffes_du_coach !== true && sesChauffes.length) {
        x.series = sesChauffes.map(copie).concat(x.series.filter(function (s) { return M.typeDe(s) !== 'echauffement'; }));
        delete x.chauffes_du_coach;
      }
      var enPlus = avant.filter(function (s) { return ['travail', 'echauffement', 'recul'].indexOf(M.typeDe(s)) < 0; });
      if (enPlus.length) x.series = x.series.concat(enPlus.map(copie));
      return x;
    });
    // Les supersets : le groupe entier ou rien, sans défaire un groupe du format choisi.
    var groupes = {};
    sortie.forEach(function (x, j) {
      var r = reprises && reprises[j], g = r && r.ligne.groupe_superset;
      if (g === null || g === undefined) return;
      var cle = r.seance + ':' + g;
      (groupes[cle] = groupes[cle] || { membres: [], taille: r.exercices.filter(function (o) { return o.groupe_superset === g; }).length }).membres.push(x);
    });
    var numero = 100;
    Object.keys(groupes).forEach(function (cle) {
      var gr = groupes[cle];
      if (gr.taille < 2 || gr.membres.length !== gr.taille || gr.membres.some(function (x) { return x.groupe_superset !== null && x.groupe_superset !== undefined; })) return;
      numero++;
      gr.membres.forEach(function (x) { x.groupe_superset = numero; });
      var ou = sortie.indexOf(gr.membres[0]);
      var reste = sortie.filter(function (x) { return gr.membres.indexOf(x) < 0; });
      Array.prototype.splice.apply(reste, [ou, 0].concat(gr.membres));
      sortie = reste;
    });
    return renumeroter(sortie);
  }

  // ══ EN FAIRE UNE ROUTINE (ECRAN-SAISIE §7 quindecies.4, chantier 52) ═══════
  //
  // ⚠️ LA STRUCTURE, JAMAIS LA CHARGE. Une séance faite — importée de Hevy ou
  // saisie dans l'app — devient une routine : ses exercices dans l'ordre, ses
  // supersets, ses séries par type, ses reps comme REPÈRES (`reps_visees`), la
  // durée et la distance du cardio. Aucune charge : la routine ne fige pas de
  // poids, c'est le coach qui les propose à chaque séance.
  //
  // ⚠️ LES BLOCS SONT CEUX DU DÉTAIL (`THModele.construireBlocs`), pas un second
  // découpage : une occurrence = un bloc (deux occurrences voisines aux
  // identifiants différents restent deux blocs ; sans identifiant — une séance
  // importée —, le voisinage regroupe), et dans un superset les séries d'un même
  // exercice forment un seul exercice. Un groupe se renumérote 1, 2… dans
  // l'ordre de la séance.
  //
  // LE REPOS, absent de l'export Hevy : celui de l'exercice dans la routine la
  // plus récemment modifiée qui le contient, sinon le repos CONSEILLÉ DE BASE
  // (20/11/2026, `reposParDefaut` : famille × reps visées, MOTEUR §9.52), rien
  // pour un exercice sans muscle ni reps visées.
  // L'origine se dit toujours. Dans un superset, seul le DERNIER exercice porte
  // le repos (celui qu'on prend après le tour) ; les autres disent « superset ».
  // Ce sont des valeurs par défaut, pas une règle du coach.
  //
  // `series` : des lignes de `sets` (exercise_slug, rang, type_serie, reps,
  // duree_s, distance_m, groupe_superset, occurrence). `options` : `titre`,
  // `exercices` (le catalogue), `routines` (celles de la personne, avec
  // `modifiee_a`), `existants` (les noms qui réservent le leur).
  // Rend `{ nom, exercices: [{ exercise_slug, groupe_superset, repos_cible_s,
  // repos_origine, series: [{ type_serie, reps_visees, duree_cible_s,
  // distance_cible_m }] }] }` — au vocabulaire de `routine_sets`.
  // 20/11/2026 (MOTEUR §9.52, décision d'Aurélien, I262) — LE REPOS PAR DÉFAUT EST LE REPOS CONSEILLÉ DE BASE : `Moteur.reposConseilleDeBase`, la même
  // fonction que la molette du minuteur, avec les reps visées de la 1re série de travail + la garde Normal (`GARDE_DE_ROUTINE`, une convention) pour P. Les
  // anciennes valeurs (180 le premier polyarticulaire, 120 les autres, 90 une isolation) disparaissent pour les routines CRÉÉES ou GÉNÉRÉES à l'avenir ;
  // les routines existantes ne changent pas (aucune migration, aucune écriture de masse). Sans reps visées (une durée), aucun repos : le coach n'en invente pas.
  // 12/12/2026 : la garde de routine vit dans `Moteur.GARDE_DE_ROUTINE` (l'estimation de durée la lit aussi) ; lecture tardive.
  function gardeDeRoutine() { return racine.THMoteur.GARDE_DE_ROUTINE; }
  function reposParDefaut(muscles, series) {
    var Mo = racine.THMoteur;
    var premiere = (series || []).filter(function (q) { return q && racine.THModele.estTravail(q); })[0];
    var r = Mo.reposConseilleDeBase({ famille: Mo.familleDeRepos(muscles), reps: premiere ? premiere.reps_visees : null, garde: gardeDeRoutine() });
    return r ? r.s : null;
  }
  var ORIGINE_DEFAUT = 'par défaut', ORIGINE_SUPERSET = 'superset', ORIGINE_RACCOURCI = 'raccourci';

  function reposDansLesRoutines(slug, routines) {
    var recentes = (routines || []).filter(Boolean).slice().sort(function (a, b) {
      return String(b.modifiee_a || '').localeCompare(String(a.modifiee_a || ''));
    });
    for (var i = 0; i < recentes.length; i++) {
      var e = (recentes[i].exercices || []).filter(function (x) { return x && x.exercise_slug === slug; })[0];
      if (e) {
        return { repos: e.repos_cible_s === undefined ? null : reposEcrit(e.repos_cible_s),
                 origine: nomPropre(recentes[i].nom) || null };
      }
    }
    return null;
  }

  function serieDeStructure(ligne) {
    var t = typePropre(ligne && ligne.type_serie);
    // Un « échec » est une tentative, pas une intention : la routine programme
    // une série de travail.
    if (t === 'echec') t = 'travail';
    var l = normaliserSerie(ligne, null, 1, null);
    return { type_serie: t, reps_visees: l.reps_visees,
             duree_cible_s: l.duree_cible_s, distance_cible_m: l.distance_cible_m };
  }

  function routineDepuisSeance(series, options) {
    var o = options || {};
    var catalogue = o.exercices || [];
    var index = racine.THModele.indexerExercices(catalogue);
    var blocs = racine.THModele.construireBlocs(series || [], catalogue);
    var groupe = 0;
    var exercices = [];
    blocs.forEach(function (bloc) {
      var g = bloc.superset ? ++groupe : null;
      bloc.exercices.forEach(function (x, k) {
        var cat = index[x.slug] || {};
        var muscles = { prim: cat.muscles_primaires || [], sec: cat.muscles_secondaires || [],
                        stab: cat.muscles_stabilisateurs || [] };
        var repos = null, origine = null;
        if (bloc.superset && k < bloc.exercices.length - 1) {
          origine = ORIGINE_SUPERSET;
        } else {
          var dejaRegle = reposDansLesRoutines(x.slug, o.routines);
          if (dejaRegle) { repos = dejaRegle.repos; origine = dejaRegle.origine; }
          else {
            // `equipement` : la barre fait le grand mouvement (la famille de repos), jamais lue ailleurs qu'au catalogue.
            repos = reposParDefaut(Object.assign({ equipement: cat.equipement }, muscles), (x.series || []).map(serieDeStructure));
            if (repos !== null) origine = ORIGINE_DEFAUT;
          }
        }
        exercices.push({
          exercise_slug: x.slug, groupe_superset: g,
          repos_cible_s: repos, repos_origine: origine,
          series: (x.series || []).map(serieDeStructure)
        });
      });
    });
    return { nom: nomLibre(o.titre, o.existants), exercices: exercices };
  }

  // ══ « EN FAIRE UNE ROUTINE » depuis la séance d'un mutuel (social 3) ══════════════════════════════════════════════
  //
  // `lignes` : ce que rend `social_structure_seance` (v2_144) — `[{ exercise_slug, rang, type_serie, reps, duree_s,
  // groupe_superset, repos_s }]`, jamais une charge. Le chemin est CELUI de ma séance (`routineDepuisSeance` : les blocs, les
  // supersets, le repos par défaut, le nom libre) ; ici, seulement la porte : les séries de TRAVAIL (une chauffe, un recul ne
  // sont pas une intention), RIEN d'autre que les champs de la structure (aucune charge ne passe, même si on en donne une).
  // `options` : celles de `routineDepuisSeance`, plus `auteur` (« Léo ») : le nom devient « Haut du corps (Léo) ».
  // Rend la structure, ou `null` sans série de travail : pas de routine.
  var TYPES_HORS_STRUCTURE = ['echauffement', 'recul'];
  function structureDepuisLignesSociales(lignes, options) {
    var o = options || {};
    var rows = (lignes || []).filter(function (l) {
      return l && l.exercise_slug && TYPES_HORS_STRUCTURE.indexOf(l.type_serie) < 0;
    }).map(function (l) {
      return { exercise_slug: l.exercise_slug, rang: l.rang, type_serie: l.type_serie, reps: l.reps,
               duree_s: l.duree_s, groupe_superset: l.groupe_superset };
    });
    if (!rows.length) return null;
    var auteur = nomPropre(o.auteur);
    var titre = nomPropre(o.titre) || 'Séance';
    return routineDepuisSeance(rows, Object.assign({}, o, { titre: auteur ? titre + ' (' + auteur + ')' : titre }));
  }

  // ══ LES SÉANCES QUI REVIENNENT (QUESTIONNAIRE §5, ES §7 quindecies.7, 60-3) ══
  //
  // ⚠️ LE PORTAGE DE `deduire()` (`deduit60b.py`), PROUVÉ PAR LES CAS
  // `cas-60-3-deduit.json` (trois profils inventés) rejoués à l'égalité stricte.
  // Un cas qui semble faux se rapporte, il ne se corrige pas ici.
  //
  //   · LA FENÊTRE : les 84 jours qui finissent à la DERNIÈRE SÉANCE de la
  //     personne — jours du calendrier local, celui-ci compris
  //     (`THPeriode.fenetres`, la fenêtre de Progression), jamais l'horloge :
  //     un historique arrêté en juin se lit sur ses 12 dernières semaines ;
  //   · LA SIGNATURE d'une séance : ses exercices mesurés en reps (`charge_reps`
  //     ou `reps`) avec au moins une série de travail ou d'échec ; moins de 2,
  //     la séance ne compte pas ;
  //   · LE REGROUPEMENT, dans l'ordre chronologique (deux séances au même instant :
  //     par identifiant, 60-5) : le groupe dont le profil
  //     ressemble le plus (Jaccard), s'il atteint 0,35, sinon un groupe neuf ;
  //     à égalité, le plus ancien. Le profil : les exercices présents dans au
  //     moins la moitié des séances du groupe. Puis deux passages de
  //     réaffectation sur les profils stabilisés — une séance qu'aucun profil
  //     n'atteint reste dans son groupe ;
  //   · UNE ROUTINE : un groupe d'au moins 4 séances. Ses exercices, ceux du
  //     profil, rangés par position médiane (rang de leur première série ÷ rang
  //     le plus haut de la séance ; égalité : par slug), sur les séances du
  //     groupe où ils paraissent. Séries (travail et échec), reps et chauffes :
  //     les médianes, arrondies au plus proche, .5 vers le haut ; la médiane
  //     des reps ne lit que les séries qui ont au moins une répétition (60-5) ;
  //   · LE NOM : le titre le plus fréquent (égalité : le plus récent ; sans
  //     titre, « Routine ») ; deux routines au même nom — la comparaison de
  //     l'index, `normaliserNom` —
  //     deviennent « … A », « … B » dans l'ordre d'affichage : le plus de
  //     séances d'abord, puis la dernière séance la plus récente (60-7c) ;
  //   · `cochee` : faux quand la dernière séance du groupe précède de plus de
  //     28 jours la dernière séance de la personne.
  //
  // `seances` : `[{ debut, titre, series: [{ rang, exercise_slug, type_serie,
  // reps }] }]` — les faits de `faits.js`. `mesures` : `{ slug: mesure }`, la
  // mesure du catalogue. Rend `[{ nom, fois, derniere ('AAAA-MM-JJ', jour
  // local), cochee, exercices: [{ exercise_slug, series, reps, chauffes }] }]`.
  // Pur : ni DOM, ni base, ni horloge.
  var DEDUIT = { jours: 84, seuil: 0.35, exercicesMin: 2, seancesMin: 4, passes: 2, ancienneJours: 28 };
  var LETTRES_DEDUIT = 'ABCDEFGHIJKLMNOPQRSTUVWXYZ';

  function jaccard(a, b) {
    var inter = 0, union = 0, k;
    for (k in a) { union++; if (b[k]) inter++; }
    for (k in b) { if (!a[k]) union++; }
    return union ? inter / union : 0;
  }

  // Le plus proche des profils, à égalité le plus ancien (le premier rencontré).
  function plusProche(sig, profils) {
    var g = -1, j = -1;
    profils.forEach(function (p, i) {
      if (!p) return;
      var x = jaccard(sig, p);
      if (x > j) { j = x; g = i; }
    });
    return { groupe: g, jaccard: j };
  }

  function arrondiDeduit(v) { return v === null ? null : Math.floor(v + 0.5); }

  function jourCle(d) {
    var deux = function (n) { return (n < 10 ? '0' : '') + n; };
    return d.getFullYear() + '-' + deux(d.getMonth() + 1) + '-' + deux(d.getDate());
  }

  function joursDuCalendrier(avant, apres) {
    return racine.THModele.joursEntre(avant, apres);
  }

  // LA FENÊTRE DE LA PERSONNE (QUESTIONNAIRE-COACH-V2 §5) : les `DEDUIT.jours` jours qui finissent à SA dernière
  // séance — pas aujourd'hui, un historique arrêté en juin se lit sur ses 12 dernières semaines. Une seule fonction :
  // le programme déduit et l'historique du programme construit (60-4, `Faits.historiqueDesExercices`) la partagent.
  function fenetreDeLaPersonne(derniere) {
    return racine.THPeriode.fenetres(DEDUIT.jours, new Date(derniere)).courante;
  }

  // Deux séances au même instant se départagent par leur identifiant (la référence trie sur `(debut, id)`) : sans
  // cela, l'ordre d'arrivée — celui du cache, de la plus récente à la plus ancienne — décidait du regroupement.
  function comparerIds(a, b) {
    var x = a === undefined || a === null ? '' : String(a), y = b === undefined || b === null ? '' : String(b);
    return x < y ? -1 : x > y ? 1 : 0;
  }

  // LA SIGNATURE D'UNE SÉANCE DU PROGRAMME DÉDUIT (66C, extraite de `seancesQuiReviennent`, sans rien y changer) :
  // `{ slug: true }` des exercices mesurés en charge × reps ou en reps qui ont une série de travail ou d'échec, ou
  // `null` sous `DEDUIT.exercicesMin` exercices — la séance ne compte pas. UNE définition, lue par le programme déduit
  // et par les habitudes (`faits.habitudes`, QUESTIONNAIRE §5 quater.2). `mesures` : `{ slug: mesure }`.
  function signatureDeSeance(seance, mesures) {
    var M = racine.THModele, m = mesures || {};
    var compte = function (x) { return M.estTravail(x) || M.typeDe(x) === 'echec'; };
    var sig = {}, n = 0;
    ((seance && seance.series) || []).forEach(function (x) {
      if (!x || sig[x.exercise_slug]) return;
      var mesure = m[x.exercise_slug];
      if ((mesure === 'charge_reps' || mesure === 'reps') && compte(x)) { sig[x.exercise_slug] = true; n++; }
    });
    return n >= DEDUIT.exercicesMin ? sig : null;
  }

  // 266 (QUESTIONNAIRE §5 quater.5) — LE SUPERSET QUE LA PERSONNE FAIT DÉJÀ. `routine` : `{ exercices: [{ exercise_slug, … }] }` (déjà
  // ordonnée) ; `seances` : les séances de SON groupe, de la plus ancienne à la plus récente ; `catalogue` : `{ slug: { prim, sec, stab } }`.
  // Une paire (a, b) est gardée si les deux sont des ISOLATIONS (`THMoteur.estIsolation`) sans muscle principal commun, enchaînées
  // (même `groupe_superset` non nul sur une série de travail de chacun) dans au moins `DEDUIT.seancesMin` séances ET dans plus de la
  // moitié des (au plus 8) dernières séances où les deux ont une série de travail. Rend `[{ a, b, n, m }]` : le plus enchaîné d'abord,
  // un exercice dans une seule paire. Jamais une paire inventée : sans `groupe_superset` dans l'historique, rien.
  var DEDUIT_SUPERSET_FENETRE = 8;
  function supersetsHabituels(routine, seances, catalogue) {
    var M = racine.THModele, Mo = racine.THMoteur, cat = catalogue || {};
    var exos = (routine && routine.exercices) || [];
    var principaux = function (f) {
      var p = f && f.muscles_primaires;
      return Array.isArray(p) ? p.filter(Boolean) : String(p || '').split('/').filter(Boolean);
    };
    var isolation = function (slug) {
      var f = cat[slug];
      return !!f && Mo.estIsolation({ prim: f.muscles_primaires, sec: f.muscles_secondaires, stab: f.muscles_stabilisateurs });
    };
    var travail = function (s, slug) {
      return ((s && s.series) || []).filter(function (x) { return x && x.exercise_slug === slug && M.estTravail(x); });
    };
    var candidats = [];
    exos.forEach(function (ea, i) {
      if (!isolation(ea.exercise_slug)) return;
      exos.forEach(function (eb, j) {
        if (j <= i || !isolation(eb.exercise_slug)) return;
        var pa = principaux(cat[ea.exercise_slug]), pb = principaux(cat[eb.exercise_slug]);
        if (pa.some(function (x) { return pb.indexOf(x) >= 0; })) return;
        var ensemble = (seances || []).filter(function (s) {
          return travail(s, ea.exercise_slug).length > 0 && travail(s, eb.exercise_slug).length > 0;
        }).slice(-DEDUIT_SUPERSET_FENETRE);
        var n = ensemble.filter(function (s) {
          return travail(s, ea.exercise_slug).some(function (x) {
            var g = x.groupe_superset;
            return g !== null && g !== undefined && travail(s, eb.exercise_slug).some(function (y) { return y.groupe_superset === g; });
          });
        }).length;
        var m = ensemble.length;
        if (n >= DEDUIT.seancesMin && 2 * n > m) candidats.push({ a: ea.exercise_slug, b: eb.exercise_slug, n: n, m: m, i: i, j: j });
      });
    });
    candidats.sort(function (x, y) { return y.n - x.n || x.i - y.i || x.j - y.j; });
    var pris = {}, gardes = [];
    candidats.forEach(function (c) {
      if (pris[c.a] || pris[c.b]) return;
      pris[c.a] = pris[c.b] = true;
      gardes.push({ a: c.a, b: c.b, n: c.n, m: c.m, i: c.i });
    });
    gardes.sort(function (x, y) { return x.i - y.i; });
    return gardes.map(function (c) { return { a: c.a, b: c.b, n: c.n, m: c.m }; });
  }

  // 24/12/2026 (écart 1.17) — LA FORME D'UN EXERCICE DANS UNE SÉANCE : des grosses séries, puis des séries plus légères et plus longues (« 100 × 4, puis 85 × 8, 85 × 8 »).
  // `travail` : ses séries de travail, dans l'ordre. Rend `{ grosses, reculs }` (leurs reps), ou `null` : des séries égales, une montée, une fatigue (mêmes reps, moins lourd).
  // Une série de type `recul` le dit elle-même ; sinon chaque série légère pèse au plus `Moteur.RECUL_PART` de la plus légère des grosses, et leurs reps, au milieu, sont plus
  // hautes que celles des grosses (une dernière série ratée ne défait pas la forme). Un essai (type `test`, ou 1 rep) n'est pas une série de programme.
  function grossesEtReculs(travail) {
    var M = racine.THModele, charge = function (x) { return M.lireNombre(x.charge_kg); }, reps = function (x) { return M.lireNombre(x.reps); };
    var l = travail.filter(function (x) { return M.typeDe(x) !== 'test' && reps(x) !== 1; }), i = l.map(function (x) { return M.typeDe(x) === 'recul'; }).indexOf(true);
    var legere = function (x) { return charge(x) !== null && charge(l[0]) > 0 && charge(x) <= racine.THMoteur.RECUL_PART * charge(l[0]) + 1e-9; };
    if (i < 0) i = l.map(legere).indexOf(true);
    if (i < 1) return null;
    var faites = function (t) { return t.map(reps).filter(function (n) { return n !== null && n > 0; }); };
    var grosses = l.slice(0, i), suite = l.slice(i), hautes = faites(grosses), basses = faites(suite);
    if (!hautes.length || !basses.length || !suite.every(function (x) { return M.typeDe(x) === 'recul' || legere(x); })) return null;
    return M.mediane(basses) > Math.max.apply(null, hautes)
      ? { series: grosses.length, reps: hautes, reculs: suite.length, repsRecul: basses, dits: suite.every(function (x) { return M.typeDe(x) === 'recul'; }) } : null;
  }

  // La forme d'un exercice sur plusieurs séances (`formes`, de la plus ancienne à la plus récente) : le couple « grosses + légères » le plus fréquent, le plus récent à égalité, avec
  // SES reps. Jamais deux médianes à part : « 1 + 3 » et « 2 + 2 » donnaient « 2 + 3 », un total qu'aucune séance n'avait.
  function formeHabituelle(formes) {
    var parCouple = {}, garde = null;
    formes.forEach(function (f, i) {
      var c = f.series + '+' + f.reculs;
      (parCouple[c] = parCouple[c] || { n: 0, dernier: 0, formes: [] }).n++;
      parCouple[c].dernier = i; parCouple[c].formes.push(f);
    });
    Object.keys(parCouple).forEach(function (c) {
      var p = parCouple[c];
      if (!garde || p.n > garde.n || (p.n === garde.n && p.dernier > garde.dernier)) garde = p;
    });
    var milieu = function (lire) { return arrondiDeduit(racine.THModele.mediane([].concat.apply([], garde.formes.map(lire)))); };
    var derniere = garde.formes[garde.formes.length - 1];
    return { series: derniere.series, reculs: derniere.reculs, dits: derniere.dits,
             reps: milieu(function (f) { return f.reps; }), reps_recul: milieu(function (f) { return f.repsRecul; }) };
  }

  // `gardeSesReculs(slug, forme)` (4e argument) : cet exercice garde-t-il sa grosse série et ses reculs (`Moteur.reculsGardes`) ? Sans lui, une seule médiane, comme avant.
  function seancesQuiReviennent(seances, mesures, catalogue, gardeSesReculs) {
    var M = racine.THModele, P = racine.THPeriode;
    var m = mesures || {};
    var datees = (seances || []).filter(function (s) {
      return s && s.debut && !isNaN(new Date(s.debut).getTime());
    }).slice().sort(function (a, b) { return new Date(a.debut) - new Date(b.debut) || comparerIds(a.id, b.id); });
    if (!datees.length) return [];
    var finale = new Date(datees[datees.length - 1].debut);
    var fenetre = fenetreDeLaPersonne(finale);
    var compte = function (x) { return M.estTravail(x) || M.typeDe(x) === 'echec'; };

    var items = [];
    datees.forEach(function (s) {
      if (!P.dans(s.debut, fenetre)) return;
      var sig = signatureDeSeance(s, m);
      if (sig) items.push({ seance: s, sig: sig });
    });

    var profilDe = function (membres) {
      if (!membres.length) return null;
      var vus = {}, p = {};
      membres.forEach(function (i) { for (var k in items[i].sig) vus[k] = (vus[k] || 0) + 1; });
      for (var k in vus) if (vus[k] * 2 >= membres.length) p[k] = true;
      return p;
    };

    var groupes = [];
    items.forEach(function (it, i) {
      var pp = plusProche(it.sig, groupes.map(profilDe));
      if (pp.groupe >= 0 && pp.jaccard >= DEDUIT.seuil) groupes[pp.groupe].push(i);
      else groupes.push([i]);
    });
    for (var passe = 0; passe < DEDUIT.passes; passe++) {
      var profils = groupes.map(profilDe), ou = {};
      groupes.forEach(function (membres, g) { membres.forEach(function (i) { ou[i] = g; }); });
      var nouveaux = groupes.map(function () { return []; });
      items.forEach(function (it, i) {
        var pp = plusProche(it.sig, profils);
        nouveaux[pp.groupe >= 0 && pp.jaccard >= DEDUIT.seuil ? pp.groupe : ou[i]].push(i);
      });
      groupes = nouveaux;
    }

    var routines = [];
    groupes.forEach(function (membres) {
      if (membres.length < DEDUIT.seancesMin) return;
      var ss = membres.slice().sort(function (a, b) { return a - b; }).map(function (i) { return items[i].seance; });   // de la plus ancienne à la plus récente
      var profil = profilDe(membres);
      var exercices = Object.keys(profil).map(function (slug) {
        var positions = [], series = [], reps = [], chauffes = [], formes = [];
        ss.forEach(function (s) {
          var toutes = (s.series || []).filter(Boolean);
          var siennes = toutes.filter(function (x) { return x.exercise_slug === slug; });
          if (!siennes.length) return;
          var haut = Math.max.apply(null, toutes.map(function (x) { return Number(x.rang) || 0; }));
          var premier = Math.min.apply(null, siennes.map(function (x) { return Number(x.rang) || 0; }));
          positions.push(haut > 0 ? premier / haut : 0);
          var travail = siennes.filter(compte), f = grossesEtReculs(travail.slice().sort(function (x, y) { return (Number(x.rang) || 0) - (Number(y.rang) || 0); }));
          if (f) formes.push(f);
          series.push(travail.length);
          chauffes.push(siennes.filter(function (x) { return M.typeDe(x) === 'echauffement'; }).length);
          // La médiane des reps ne lit que les séries qui ont AU MOINS UNE répétition (la référence : `if x['reps']`) :
          // un échec à 0 rep compte comme série (`travail.length` ci-dessus), pas comme « 0 reps ».
          travail.forEach(function (x) {
            var r = M.lireNombre(x.reps);
            if (r !== null && r !== 0) reps.push(r);
          });
        });
        var place = { position: racine.THModele.mediane(positions), exercise_slug: slug,
                 series: arrondiDeduit(racine.THModele.mediane(series)), reps: arrondiDeduit(racine.THModele.mediane(reps)),
                 chauffes: arrondiDeduit(racine.THModele.mediane(chauffes)) };
        // La forme la plus fréquente (plus d'une séance sur deux) : la grosse série et ses reculs restent deux choses, une seule médiane en faisait « 3 × 6 ».
        if (2 * formes.length > series.length && typeof gardeSesReculs === 'function') {
          var forme = formeHabituelle(formes);
          if (gardeSesReculs(slug, forme)) { place.series = forme.series; place.reps = forme.reps; place.reculs = forme.reculs; place.reps_recul = forme.reps_recul; }
        }
        return place;
      }).sort(function (a, b) {
        return a.position - b.position || (a.exercise_slug < b.exercise_slug ? -1 : a.exercise_slug > b.exercise_slug ? 1 : 0);
      }).map(function (e) {
        return Object.assign({ exercise_slug: e.exercise_slug, series: e.series, reps: e.reps, chauffes: e.chauffes }, e.reculs > 0 ? { reculs: e.reculs, reps_recul: e.reps_recul } : {});
      });

      // 266 — le superset habituel (le 3e argument ; sans lui, rien ne change). Le second membre se place juste après le premier ;
      // les groupes se numérotent dans l'ordre de la routine.
      if (catalogue) {
        var paires = supersetsHabituels({ exercices: exercices }, ss, catalogue);
        if (paires.length) {
          var apres = exercices.slice();
          paires.forEach(function (p) {
            var ib = apres.map(function (x) { return x.exercise_slug; }).indexOf(p.b);
            var xb = apres.splice(ib, 1)[0];
            apres.splice(apres.map(function (x) { return x.exercise_slug; }).indexOf(p.a) + 1, 0, xb);
          });
          paires.sort(function (x, y) {
            var s2 = apres.map(function (e) { return e.exercise_slug; });
            return s2.indexOf(x.a) - s2.indexOf(y.a);
          });
          paires.forEach(function (p, k) {
            apres.forEach(function (x) {
              if (x.exercise_slug === p.a || x.exercise_slug === p.b) {
                x.groupe_superset = k + 1;
                x.superset_habituel = { n: p.n, m: p.m };
              }
            });
          });
          exercices = apres;
        }
      }

      var titres = {}, nom = null;
      ss.forEach(function (s, k) {
        var t = nomPropre(s.titre);
        if (!t) return;
        titres[t] = { fois: ((titres[t] && titres[t].fois) || 0) + 1, dernier: k };
      });
      Object.keys(titres).forEach(function (t) {
        if (nom === null || titres[t].fois > titres[nom].fois ||
            (titres[t].fois === titres[nom].fois && titres[t].dernier > titres[nom].dernier)) nom = t;
      });
      // Sans titre (une séance libre de l'app n'en a pas) : « Routine », le repli de
      // `nomLibre` — AVANT les lettres, pour que deux groupes sans titre se lisent
      // « Routine A » et « Routine B » sur la feuille comme à la création.
      if (nom === null) nom = 'Routine';
      var derniere = new Date(ss[ss.length - 1].debut);
      routines.push({
        nom: nom, fois: ss.length, derniere: jourCle(derniere),
        cochee: joursDuCalendrier(derniere, finale) <= DEDUIT.ancienneJours,
        exercices: exercices, instant: derniere.getTime()
      });
    });

    // Le plus de séances d'abord ; à égalité, la dernière séance la plus RÉCENTE (60-7c, décidé le 09/10/2026 — ce
    // fut la plus ancienne). Le tri est stable : deux routines qui finissent au même instant restent dans l'ordre des groupes.
    routines.sort(function (a, b) { return b.fois - a.fois || b.instant - a.instant; });
    var memes = {}, vus = {};
    routines.forEach(function (r) { memes[normaliserNom(r.nom)] = (memes[normaliserNom(r.nom)] || 0) + 1; });
    return routines.map(function (r) {
      var cle = normaliserNom(r.nom);
      var nom = r.nom;
      if (memes[cle] > 1) {
        nom = r.nom + ' ' + LETTRES_DEDUIT.charAt(vus[cle] || 0);
        vus[cle] = (vus[cle] || 0) + 1;
      }
      return { nom: nom, fois: r.fois, derniere: r.derniere, cochee: r.cochee, exercices: r.exercices };
    });
  }

  // Une routine déduite devient LA MÊME STRUCTURE que « En faire une routine »
  // (§7 quindecies.4) : on lui donne la forme d'une séance — `chauffes` séries
  // d'échauffement puis `series` séries de travail à `reps` — et c'est
  // `routineDepuisSeance` qui la construit. Un exercice, un bloc ; le repos par
  // `reposDansLesRoutines`, puis le défaut, avec leur origine ; jamais de
  // charge. Pas une seconde règle des repos. `options` : celles de
  // `routineDepuisSeance` (`exercices`, `routines`, `existants`).
  // 66D (QUESTIONNAIRE-COACH-V2 §5 quater.5) : un exercice qui porte un
  // `groupe_superset` le donne à chacune de ses lignes — `construireBlocs`
  // forme le bloc, et `routineDepuisSeance` écrit le superset (le membre non
  // final : le repos du superset). Sans groupe : rien ne change.
  function routineDeduite(deduite, options) {
    var d = deduite || {};
    var lignes = [], rang = 0;
    // Une ligne de la routine déduite = un exercice écrit (24/12/2026) : l'appelant a déjà fondu les voisines qui n'en font qu'une (`Construction.fondreLesVoisins`) ; celles qui restent
    // sont deux places (la même barre, deux zones), et leur occurrence le dit à `memeBloc`. Sans elle, l'écriture en faisait une seule et la durée se lisait sur la mauvaise ligne.
    (d.exercices || []).forEach(function (e, place) {
      var k, g = e.groupe_superset === undefined ? null : e.groupe_superset, ici = lignes.length;
      for (k = 0; k < (e.chauffes || 0); k++) {
        lignes.push({ exercise_slug: e.exercise_slug, rang: ++rang, type_serie: 'echauffement', reps: null, groupe_superset: g });
      }
      for (k = 0; k < (e.series || 0); k++) {
        // 195 — une figure se tient en secondes : `duree_s` (la cible `duree_cible_s`), et pas de reps.
        if (e.duree_s > 0) lignes.push({ exercise_slug: e.exercise_slug, rang: ++rang, type_serie: 'travail', reps: null, duree_s: e.duree_s, groupe_superset: g });
        else lignes.push({ exercise_slug: e.exercise_slug, rang: ++rang, type_serie: 'travail', reps: e.reps, groupe_superset: g });
      }
      // 193-2 — une grosse série est suivie de ses reculs (193-1) : `reculs` séries de type `recul`, à `reps_recul` reps.
      for (k = 0; k < (e.reculs || 0); k++) {
        lignes.push({ exercise_slug: e.exercise_slug, rang: ++rang, type_serie: 'recul', reps: e.reps_recul, groupe_superset: g });
      }
      lignes.slice(ici).forEach(function (l) { l.occurrence = place + 1; });
    });
    var routine = routineDepuisSeance(lignes, Object.assign({}, options, { titre: d.nom }));
    // Ce que la routine déduite porte en plus de ses séries se pose PAR POSITION (23/12/2026, GEN-11) : cherché par nom, un exercice présent deux fois dans la séance (la
    // même barre, deux zones) recevait les champs de l'autre. Seules deux lignes voisines du même exercice dans le même SUPERSET ne font qu'un exercice (`construireBlocs`).
    var position = -1, avant = null;
    (d.exercices || []).forEach(function (e) {
      if (!((e.chauffes || 0) + (e.series || 0) + (e.reculs || 0) > 0)) return;
      var g = e.groupe_superset === undefined ? null : e.groupe_superset;
      if (avant === null || g === null || avant.slug !== e.exercise_slug || avant.groupe !== g) position++;
      avant = { slug: e.exercise_slug, groupe: g };
      var x = routine.exercices[position];
      if (!x || x.exercise_slug !== e.exercise_slug) return;
      // 188-2 — un repos RACCOURCI pour tenir la durée (l'ordre de compression, étape 2) : son origine le dit.
      var rs = e.repos_raccourci_s > 0 ? reposEcrit(e.repos_raccourci_s) : null;
      if (rs !== null) { x.repos_cible_s = rs; x.repos_origine = ORIGINE_RACCOURCI; }
      // 20/11/2026 (I250) — un exercice que le coach ajoute à son programme : il en choisit les chauffes (aucune ligne écrite, la marque).
      if (e.chauffes_du_coach === true) x.chauffes_du_coach = true;
      // 193-2 — la ZONE du jour (193-3) : jamais devinée.
      if (e.zone) x.zone = e.zone;
      // 187 (A5) — une CHARGE DE DÉPART donnée (MOTEUR §9.21) va sur les séries de travail. Sans elle, une routine déduite ne porte jamais de charge.
      if (e.charge_cible_kg > 0) x.series.forEach(function (sr) { if (racine.THModele.estTravailHorsRecul(sr)) sr.charge_cible_kg = e.charge_cible_kg; });
    });
    return routine;
  }

  // ══ « REMPLACER » DANS L'ÉDITEUR (ECRAN-SAISIE §7 quindecies.8, 60-3) ═════
  //
  // Le remplaçant prend la place de l'exercice : même position (donc même
  // rang), même groupe de superset (§7 decies reste vrai : le groupe ne perd
  // personne), mêmes séries — types, reps visées, durée, distance —, même
  // repos, même note. ⚠️ LA CHARGE DE DÉPART EST RETIRÉE : elle valait pour
  // l'ancien exercice (MOTEUR §9.21). C'est une LIGNE NEUVE de la routine
  // (`id: null`) : un autre exercice n'hérite pas de la ligne d'un autre —
  // comme en séance, où le remplaçant n'a pas de `routine_exercise_id`. Rien
  // n'est écrit ici : l'éditeur enregistre.
  //
  // 144-5 — QUAND LA MESURE CHANGE (squat → planche), les cibles qui n'ont plus de sens pour la nouvelle mesure sont
  // vidées : reps pour une durée, durée pour des reps, distance hors `distance_temps`. Sans cela une planche était
  // enregistrée avec 8 reps visées (donnée cachée, recopiée dans chaque séance). `mesures` : { avant, apres } ; même
  // mesure, ou une mesure inconnue : rien ne change.
  var CIBLES_DE = {
    charge_reps: ['reps'], reps: ['reps'], temps: ['duree_s'], distance_temps: ['duree_s', 'distance_m'],
    charge_distance: ['distance_m'], charge_temps: ['duree_s']   // 268 (C)
  };
  function viderCiblesHorsMesure(ligne, apres) {
    var gardees = CIBLES_DE[apres] || null;
    if (!gardees) return ligne;
    var l = Object.assign({}, ligne);
    ['reps', 'duree_s', 'distance_m'].forEach(function (c) { if (gardees.indexOf(c) < 0) l[c] = null; });
    return l;
  }
  function exerciceRemplace(exo, slug, mesures) {
    var e = exo || {};
    // Le même exercice choisi (le catalogue, ou un aller-retour) : rien ne change —
    // ni sa ligne, ni sa charge de départ.
    if (e.exercise_slug === slug) return e;
    var change = !!(mesures && mesures.avant && mesures.apres && mesures.avant !== mesures.apres);
    return Object.assign({}, e, {
      id: null,
      exercise_slug: slug,
      series: (e.series || []).map(function (l) {
        var n = Object.assign({}, l, { id: null, charge_kg: null });
        return change ? viderCiblesHorsMesure(n, mesures.apres) : n;
      })
    });
  }

  // ══ METTRE À JOUR UNE ROUTINE DEPUIS UNE SÉANCE (§7 quindecies.4) ═══════
  //
  // ⚠️ PAS UN SECOND MÉCANISME : le chemin de la question de fin de séance
  // (§6.3). Cette fonction ne fait que RATTACHER la structure d'une séance à la
  // routine choisie, pour que `THSeance.ecartsRoutine` la compare comme une
  // séance issue de cette routine — les mêmes écarts, le même aperçu, la même
  // écriture par la file.
  //
  // Une séance relue ne porte pas sa ligne de routine (`sets` n'a pas la
  // colonne) : on la retrouve par l'EXERCICE, dans l'ordre — la première ligne
  // de la routine encore libre au même slug. Une ligne retrouvée garde SES
  // repos et SA note (« tes repos et tes notes restent ceux de ta routine ») ;
  // un exercice que la routine n'a pas arrive avec le repos de la structure
  // (`routineDepuisSeance`). Rend une séance au vocabulaire de la saisie.
  function seanceSurRoutine(structure, routine) {
    var r = routine || {};
    var lignes = (r.exercices || []).slice().sort(function (a, b) { return (a.rang || 0) - (b.rang || 0); });
    var prises = {};
    return {
      routine_id: r.id || null,
      exercices: ((structure && structure.exercices) || []).map(function (e) {
        var ligne = lignes.filter(function (l) {
          return l && l.id && !prises[l.id] && l.exercise_slug === e.exercise_slug;
        })[0] || null;
        if (ligne) prises[ligne.id] = true;
        return {
          exercise_slug: e.exercise_slug,
          routine_exercise_id: ligne ? ligne.id : null,
          repos_cible_s: ligne ? (ligne.repos_cible_s === undefined ? null : ligne.repos_cible_s)
            : (e.repos_cible_s === undefined ? null : e.repos_cible_s),
          note: ligne ? (ligne.note === undefined ? null : ligne.note) : null,
          groupe_superset: e.groupe_superset === undefined ? null : e.groupe_superset,
          series: (e.series || []).map(enSaisie)
        };
      })
    };
  }

  // ══ LE BROUILLON LOCAL (§7 octodecies) ══════════════════════════════════
  //
  // ⚠️ DEUX QUESTIONS DIFFÉRENTES, DEUX FONCTIONS. « Y a-t-il un brouillon à
  // signaler ? » n'est pas « ce brouillon est-il celui de CETTE routine ? » —
  // la bibliothèque pose la première, l'éditeur la seconde, et les confondre
  // ferait soit disparaître le bandeau, soit déverser le brouillon de Y dans
  // l'éditeur de X.
  //
  // Un enregistrement local vaut `{ modifie_a, nom, brouillon }`. On ne fait
  // confiance à rien : il vient du disque, il a pu être écrit par une version
  // précédente de l'app, et une forme inattendue ne doit pas casser l'écran.
  function brouillonValide(local) {
    return !!(local && local.brouillon && Array.isArray(local.brouillon.exercices));
  }

  // 24/12/2026 (deltas/2026-12-24-rien-d-ecrit-ne-disparait.md) — UN BROUILLON PAR ROUTINE. Le disque porte `{ brouillons: [entrée, …] }`, la plus
  // récente d'abord. Il n'y avait qu'une case : modifier la routine Y effaçait en silence ce qui attendait sur X. Ce qu'une version d'avant a
  // écrit (une entrée seule) se lit comme une liste d'une entrée.
  function brouillonsGardes(local) {
    var l = local && Array.isArray(local.brouillons) ? local.brouillons : [local];
    return l.filter(brouillonValide);
  }
  // Ce qui distingue un brouillon d'un autre : sa routine, ou l'identifiant qu'une création a reçu à son premier envoi ; `null` avant.
  function cleDuBrouillon(b) { return (b && (b.id || b.idNeuf)) || null; }
  function sansLeBrouillon(local, brouillon) {
    var cle = cleDuBrouillon(brouillon);
    return brouillonsGardes(local).filter(function (x) { return x.brouillon !== brouillon && cleDuBrouillon(x.brouillon) !== cle; });
  }
  function garderLeBrouillon(local, entree) { return { brouillons: [entree].concat(sansLeBrouillon(local, entree.brouillon)) }; }
  // `null` quand il n'en reste aucun : le disque s'efface.
  function retirerLeBrouillon(local, brouillon) {
    var reste = sansLeBrouillon(local, brouillon);
    return reste.length ? { brouillons: reste } : null;
  }

  // Ce que la bibliothèque signale, le plus récent d'abord. Vide quand il n'y a rien à dire.
  function brouillonsASignaler(local) {
    return brouillonsGardes(local).map(function (x) {
      return {
        id: cleDuBrouillon(x.brouillon),
        nom: nomPropre(x.nom) || nomPropre(x.brouillon.nom) || '',
        modifie_a: x.modifie_a || null,
        nbExercices: x.brouillon.exercices.length,
        brouillon: x.brouillon
      };
    });
  }

  // ⚠️ `id` DOIT CORRESPONDRE, `null` COMPRIS. Une routine neuve porte `null` : « Nouvelle routine » retrouve la création laissée en route.
  // `undefined` et `null` sont ramenés l'un sur l'autre, sinon un appelant qui passe l'un ne retrouverait jamais ce que l'autre a écrit.
  function brouillonReprenable(local, id) {
    var voulu = id || null, gardes = brouillonsGardes(local);
    var sien = gardes.filter(function (x) { return cleDuBrouillon(x.brouillon) === voulu; })[0];
    // Sans identifiant demandé : la création jamais envoyée d'abord (elle n'a que ce chemin-là), sinon celle qu'un premier envoi a nommée.
    if (!sien && !voulu) sien = gardes.filter(function (x) { return !x.brouillon.id; })[0];
    return sien ? sien.brouillon : null;
  }

  // Les routines de la bibliothèque, dans un ordre stable. Le tri est par nom
  // replié — c'est la seule clé que l'utilisateur voit et contrôle ; trier par
  // date de création ferait bouger la liste sans raison lisible.
  //
  // ⚠️ `archivee_a` NE CACHE PLUS RIEN (§7 duodecies.1). L'archivage est
  // supprimé : plus rien n'écrit la colonne, et une routine archivée par erreur
  // n'avait AUCUN chemin de retour depuis l'app — il a fallu une écriture en
  // base le 13/09. Les deux routines qui la portent encore reviennent donc dans
  // la liste, où elles peuvent enfin être supprimées.
  //
  // ⚠️ MAIS `nomEnConflit` CONTINUE DE L'HONORER, et ce n'est pas une seconde
  // lecture de la même règle : `routines_user_nom_actif_uniq` est un index
  // PARTIEL (`WHERE archivee_a IS NULL`). Une archivée ne réserve réellement
  // pas son nom, et refuser localement ce que la base accepte bloquerait un
  // enregistrement pour rien. Deux questions, deux réponses, une seule colonne.
  //
  // ⚠️ L'ORDRE EST DÉSORMAIS CELUI DE L'UTILISATEUR (§7 vicies.4, chantier 46).
  // `routines.rang` existe depuis la migration v2_043, initialisée sur l'ordre
  // alphabétique d'alors — donc rien n'a bougé au premier rendu. Le nom ne
  // reste qu'un DÉPARTAGEUR, pour deux cas réels :
  //
  //   · une routine créée par une version qui n'écrivait pas `rang` (la colonne
  //     est NULLABLE en base, sans valeur par défaut) ;
  //   · une routine ARCHIVÉE — l'index `routines_user_rang_uniq` est PARTIEL
  //     (`WHERE archivee_a IS NULL`), donc deux archivées peuvent partager un
  //     rang, et `visibles` les affiche quand même depuis le chantier 41.
  //
  // Sans rang, on passe DERRIÈRE celles qui en ont un : une routine rangée à la
  // main a été rangée exprès, elle ne se fait pas doubler par une inconnue.
  // Les routines EN SERVICE : visibles, ni archivées ni rangées dans les anciennes séances d'un changement de format. Tout lecteur qui
  // propose, compte une semaine prévue ou analyse le programme lit celle-ci ; la bibliothèque, elle, montre tout (`visibles`).
  // CE QUI SUIT D'HABITUDE (carnet importé) : ses séances d'avant se rattachent à la routine qui leur ressemble (le seuil du programme déduit), puis la routine qui a le plus souvent suivi
  // celle de la dernière séance ; à égalité, celle qui attend depuis le plus longtemps. `null` : la dernière séance ne ressemble à aucune routine, ou ce dossier n'est pas ses séances d'avant (une routine vue
  // trop peu) ; un programme neuf commence par sa première.
  function suiteHabituelle(groupe, passees) {
    var profils = groupe.map(function (r) {
      var p = {};
      (r.exercices || []).forEach(function (x) { p[x.exercise_slug] = true; });
      return p;
    });
    var rangs = (passees || []).map(function (s) {
      var p = plusProche(s.signature, profils);
      return p.jaccard >= DEDUIT.seuil ? p.groupe : -1;
    });
    var fin = rangs.length ? rangs[rangs.length - 1] : -1;
    var connues = groupe.every(function (r, i) { return rangs.filter(function (g) { return g === i; }).length >= DEDUIT.seancesMin; });
    if (fin < 0 || !connues) return null;
    var suite = rangs.filter(function (g) { return g >= 0; }), apres = groupe.map(function () { return 0; });
    for (var i = 1; i < suite.length; i++) if (suite[i - 1] === fin) apres[suite[i]]++;
    var choix = null;
    groupe.forEach(function (r, g) {
      if (choix === null || apres[g] > apres[choix] || (apres[g] === apres[choix] && suite.lastIndexOf(g) < suite.lastIndexOf(choix))) choix = g;
    });
    return groupe[choix];
  }

  function enService(routines) {
    return visibles(routines).filter(function (r) { return !r.archivee_a && dossierPropre(r.dossier) !== DOSSIER_DES_ANCIENNES; });
  }

  function visibles(routines) {
    return (routines || [])
      .filter(function (r) { return !!r; })
      .slice()
      .sort(function (a, b) {
        var ra = rangOuNul(a.rang), rb = rangOuNul(b.rang);
        if (ra !== rb) {
          if (ra === null) return 1;
          if (rb === null) return -1;
          return ra - rb;
        }
        return normaliserNom(a.nom).localeCompare(normaliserNom(b.nom), 'fr');
      });
  }

  // ══ LA PROCHAINE SÉANCE ══ (173 ; le tour : 30/12/2026, delta 2026-12-30-prochaine-seance-le-tour.md)
  // UN TOUR, C'EST CHAQUE SÉANCE DU DOSSIER UNE FOIS, dans l'ordre que la personne range (`visibles`). La prochaine est la première qui reste à faire dans le tour ; toutes faites,
  // ou un tour neuf commencé, on repart : rien à rattraper. Avant, c'était la suivante de la dernière faite : après A, B, C, E, D, l'app annonçait E, qui venait d'être faite.
  // `n` : combien de séances ; `faites` : leurs rangs (0 à n - 1), de la plus ancienne à la plus récente. Rend le rang de la prochaine. PURE.
  // Chaque séance a une PLACE (tour × n + rang). Une séance faite prend sa place libre la plus proche de la dernière prise, à égale distance celle d'après, jamais dans un tour clos.
  // La première séance, quand il ne restait qu'elle, ouvre le tour suivant.
  function prochaineDuTour(n, faites) {
    if (!faites.length) return 0;
    var prises = {}, pos = faites[0], premiere = pos, loin = pos;
    prises[pos] = true;
    // Reste à faire : une place vide. Avant la dernière prise, c'est une séance laissée : elle reste à faire, sauf si elle l'était déjà au tour d'avant (une séance que la personne ne
    // fait pas ne retient pas les autres, elle revient à son rang) ou si la personne a commencé le programme après elle.
    var resteAFaire = function (q) { return !prises[q] && (q > loin || (q > premiere && !(q - n > premiere && !prises[q - n]))); };
    // La première place du tour `t` qui reste à faire, à partir de `de` ; `null` : aucune.
    var premierReste = function (t, de) {
      for (var q = t * n + de; q < t * n + n; q++) if (resteAFaire(q)) return q;
      return null;
    };
    for (var i = 1; i < faites.length; i++) {
      var tour = Math.floor(loin / n), choix = null;
      for (var t = tour; choix === null || t <= tour + 1; t++) {
        var p = t * n + faites[i], ouvre = faites[i] === 0 && n > 1 && premierReste(t, 1) === null;
        if (!prises[p] && !ouvre && (choix === null || Math.abs(p - pos) <= Math.abs(choix - pos))) choix = p;
      }
      prises[choix] = true;
      pos = choix;
      loin = Math.max(loin, pos);
    }
    var reste = premierReste(Math.floor(loin / n), 0);
    return reste === null ? 0 : reste % n;
  }

  // LE DÉBUT DE SEMAINE (30/12/2026, règle commune des habitudes) : la semaine commence et le tour n'est pas fini. Repartir sur la première séance ('+') ou faire celle qui reste
  // ('-') est un geste clair ; `Moteur.habitudeDesGestes` compte. Une habitude de la PERSONNE : un programme changé ne l'efface pas, ses séances d'avant se lisent dans leur
  // programme à elles (même dossier, archivées le même jour). Deux semaines qui ne se suivent pas (une coupure) ne disent rien. `oubli` : effacée au Profil à cet instant.
  function lundiDe(debut) { return racine.THModele.lundiDuJour(racine.THMoteur.jourCivil(new Date(debut))); }
  function programmeDe(r) { return JSON.stringify([dossierPropre(r.dossier), r.archivee_a ? racine.THMoteur.jourCivil(new Date(r.archivee_a)) : null]); }
  function marquesDuDebutDeSemaine(routines, seances, oubli) {
    var groupes = {}, ou = {}, marques = [], efface = Date.parse(oubli);
    visibles(routines).forEach(function (r) {
      if (!r.id || dossierPropre(r.dossier) === DOSSIER_DES_ANCIENNES) return;
      var g = groupes[programmeDe(r)] = groupes[programmeDe(r)] || { n: 0, faites: [], lundi: null };
      ou[r.id] = { groupe: g, rang: g.n++ };
    });
    seancesDuProgramme(seances, ou).forEach(function (s) {
      var g = ou[s.id].groupe, lundi = lundiDe(s.t);
      if (g.lundi && racine.THMoteur.ajouterJours(g.lundi, 7) === lundi && !(s.t <= efface)) {
        var reste = prochaineDuTour(g.n, g.faites);
        if (reste !== 0 && (ou[s.id].rang === 0 || ou[s.id].rang === reste)) marques.push(ou[s.id].rang === 0 ? '+' : '-');
      }
      g.faites.push(ou[s.id].rang);
      g.lundi = lundi;
    });
    return marques;
  }
  // Les séances de ces routines, de la plus ancienne à la plus récente : `[{ id: la routine tenue, t }]`. Une séance copiée « à la place de » fait avancer le programme.
  function seancesDuProgramme(seances, parId) {
    return (seances || []).map(function (s) { return { id: racine.THModele.routineTenue(s), t: s && s.debut ? new Date(s.debut).getTime() : NaN }; })
      .filter(function (s) { return !!s.id && !!parId[s.id] && !isNaN(s.t); }).sort(function (a, b) { return a.t - b.t; });
  }

  // Le dossier en cours est celui de la dernière routine faite. SANS SÉANCE FAITE d'une routine encore là, un PROGRAMME a un début : la première routine de son dossier (23/12/2026,
  // F10). `dossiersOrdonnes` : le dossier que le coach suit (`dossierSuivi`), le premier qui a une routine gagne. Sans programme, rien ne se déduit (des routines faites à la main
  // n'ont pas d'ordre voulu) : `null`.
  // `seances` : `[{ routine_id, gestes, debut }]`, dans n'importe quel ordre. `passees` : fonction qui rend ses séances d'avant (`Faits.signaturesDesSeances`), lue seulement quand
  // aucune routine n'est faite. `semaine` : `{ jour: 'AAAA-MM-JJ', marques: fonction }` : le jour où la question se pose et l'habitude du début de semaine ; absent, elle ne joue pas.
  function routineSuivante(routines, seances, dossiersOrdonnes, passees, semaine) {
    var vis = enService(routines).filter(function (r) { return r.id; });
    var parId = {};
    vis.forEach(function (r) { parId[r.id] = r; });
    var duDossier = function (d) { return vis.filter(function (r) { return dossierPropre(r.dossier) === d; }); };
    var faites = seancesDuProgramme(seances, parId), fin = faites[faites.length - 1];
    if (!fin) {
      var premier = (dossiersOrdonnes || []).filter(function (d) { return !!d && duDossier(d).length > 0; })[0];
      return premier ? { routine: suiteHabituelle(duDossier(premier), passees ? passees() : []) || duDossier(premier)[0], derniere: null } : null;
    }
    var derniere = parId[fin.id], groupe = duDossier(dossierPropre(derniere.dossier));
    var i = prochaineDuTour(groupe.length, faites.map(function (s) { return groupe.indexOf(parId[s.id]); }).filter(function (k) { return k >= 0; }));
    if (i > 0 && derniere !== groupe[0] && semaine && racine.THModele.lundiDuJour(semaine.jour) > lundiDe(fin.t) && racine.THMoteur.habitudeDesGestes(semaine.marques()) === 'toujours') i = 0;
    return { routine: groupe[i], derniere: derniere };
  }

  // ══ LE DOSSIER QUE LE COACH SUIT (26/12/2026, delta 2026-12-26-le-coach-suit-un-dossier.md) ══ UNE réponse à « quel est ton programme ? », lue par l'accueil et par le coach.
  // Le dernier CHOIX de la personne tient (programme créé, cycle lancé, réponse à la carte, menu du dossier) ; une séance ne le change jamais en silence. Deux séances de suite d'un autre
  // dossier, faites à partir du lundi qui suit le choix : `question`, une carte. Aucun choix, ou le coach se tait : le dossier de la dernière séance.
  // `e` : `{ routines, seances: [{ routine_id, gestes, debut, statut }], choix: [{ dossier, quand, autres }], maintenant, muet }` ; `autres` : les dossiers déjà laissés, tant que ce choix tient.
  // Rend `{ dossier, routines (les siennes, en service), choisi, question: null | { dossier, autre, ecartes } }` ; `routines` vaut `null` quand rien ne dit lequel.
  var CARTE_DU_DOSSIER = 'dossier_suivi';
  function dossierSuivi(e) {
    var M = racine.THModele, vis = enService(e.routines).filter(function (r) { return r.id; }), parId = {};
    vis.forEach(function (r) { parId[r.id] = r; });
    var instant = function (v) { var t = v ? new Date(v).getTime() : NaN; return isNaN(t) ? 0 : t; };
    var faites = (e.seances || []).map(function (s) {
      var tenue = s && s.statut !== 'en_cours' && s.debut ? M.routineTenue(s) : null;
      return tenue && parId[tenue] ? { dossier: dossierPropre(parId[tenue].dossier), t: instant(s.debut) } : null;
    }).filter(function (f) { return !!f && f.t > 0; }).sort(function (a, b) { return b.t - a.t; });
    var ecartes = [], rendre = function (d, choisi, autre) {
      return { dossier: d, routines: vis.filter(function (r) { return dossierPropre(r.dossier) === d; }), choisi: choisi, question: autre ? { dossier: d, autre: autre, ecartes: ecartes } : null };
    };
    var choix = e.muet && faites.length ? null : (e.choix || []).filter(function (c) {
      return !!c && dossierPropre(c.dossier) !== null && vis.some(function (r) { return dossierPropre(r.dossier) === dossierPropre(c.dossier); });
    }).reduce(function (a, c) { return a === null || instant(c.quand) > instant(a.quand) ? c : a; }, null);
    if (choix === null) return faites.length ? rendre(faites[0].dossier, false, null) : { dossier: null, routines: null, choisi: false, question: null };
    var suivi = dossierPropre(choix.dossier), depuis = instant(choix.quand), a = faites[0], b = faites[1];
    var lundi = M.lundiQuiSuit(racine.THMoteur.jourCivil(new Date(depuis))), ici = racine.THMoteur.jourCivil;
    ecartes = (choix.autres || []).map(dossierPropre);
    // « En ce moment » : les deux dernières séances sont ailleurs, et la dernière est récente.
    if (e.muet || !a || !b || a.dossier === suivi || b.dossier === suivi || ici(new Date(b.t)) < lundi || M.joursEntre(new Date(a.t), e.maintenant) > M.JOURS_EN_COURS) return rendre(suivi, true, null);
    var sienne = faites.filter(function (f) { return f.dossier === suivi; })[0];
    var delaisse = M.joursEntre(new Date(Math.max(depuis, sienne ? sienne.t : 0)), e.maintenant) > M.JOURS_EN_COURS;
    // Le programme laissé depuis quatre semaines ne se propose plus en silence : le coach demande, même entre plusieurs dossiers, même après une réponse. « Sans dossier » ne se
    // choisit pas : aucune question, la dernière séance décide.
    if (delaisse) return a.dossier === null ? rendre(null, false, null) : rendre(suivi, true, a.dossier);
    return rendre(suivi, true, a.dossier === null || a.dossier !== b.dossier || ecartes.indexOf(a.dossier) >= 0 ? null : a.dossier);
  }
  // Les dossiers laissés après une réponse : garder le même dossier les ajoute, en changer repart du seul qu'on quitte.
  function dossiersLaisses(q, choisi) {
    return choisi === q.dossier ? q.ecartes.filter(function (d) { return d !== q.autre; }).concat(q.autre) : [q.dossier];
  }
  // La carte de l'accueil, et sa note après la réponse.
  function carteDuDossier(q) {
    return { fait: 'Tu fais «\u00a0' + q.autre + '\u00a0» en ce moment, et le coach suit «\u00a0' + q.dossier + '\u00a0». Lequel doit-il suivre\u00a0?',
             note: 'Il propose la prochaine séance et l\u2019améliore. L\u2019autre dossier reste dans Programme.' };
  }
  function noteDuDossier(dossier) { return 'Noté\u00a0: le coach suit «\u00a0' + dossier + '\u00a0». Pour changer\u00a0: Programme, menu «\u00a0\u22ef\u00a0» du dossier.'; }
  // Un dossier renommé garde sa réponse. Rend `reponse` telle quelle quand elle ne le nomme pas.
  function reponseRenommee(reponse, ancien, nouveau) {
    if (!reponse || [reponse.dossier].concat(reponse.autres || []).indexOf(ancien) < 0) return reponse;
    var change = function (d) { return d === ancien ? nouveau : d; };
    return Object.assign({}, reponse, { dossier: change(reponse.dossier), autres: (reponse.autres || []).map(change) });
  }

  // ⚠️ UNE CHAÎNE VIDE N'EST PAS LE RANG ZÉRO. `Number('')` et `Number('  ')`
  // valent 0 : sans ce filtre, une routine au rang vide passerait DEVANT tout le
  // monde et réclamerait un 0 peut-être déjà pris — donc un 23505 sur
  // `routines_user_rang_uniq`. Le vide veut dire « pas de rang », rien d'autre.
  function rangOuNul(v) {
    if (v === null || v === undefined) return null;
    if (typeof v === 'string' && v.trim() === '') return null;
    var n = Number(v);
    return isFinite(n) ? n : null;
  }

  // Ce que la bibliothèque propose au réordonnancement : les non archivées,
  // dans l'ordre affiché. Une archivée reste à sa place et ne prend pas de rang.
  function reordonnables(routines) {
    return visibles(routines).filter(function (r) { return !r.archivee_a; });
  }

  // ══ LA RECHERCHE D'EXERCICE (ECRAN-SAISIE §7 quindecies.11, chantier 126) ══════════════════════════════════════
  //
  // UNE SEULE RECHERCHE pour tous les écrans qui ouvrent le catalogue (ajouter en séance, la séance libre, l'éditeur
  // de routine, « Chercher dans le catalogue » depuis « Remplacer », « Rattacher » de l'import) et pour « Mes
  // exercices » du Profil. La référence est `tests/unit/fixtures/recherche126.py`, fonction pour fonction ; ses cas
  // (`cas-126.json`) se rejouent à 0 écart (`tests/unit/v2-recherche.test.js`).

  // LE REPLI : minuscules, sans accents, et tout ce qui n'est ni lettre ni chiffre devient un espace — « Développé
  // Couché - (Haltère) » et « developpe couche haltere » sont le même texte.
  // L'apostrophe typographique (’) comprise, comme le dit la spec (§7 quindecies.11) : on retire les seuls accents (les
  // marques combinantes après NFD), et tout le reste qui n'est ni lettre ni chiffre ASCII devient un espace —
  // « Haussement d’Épaules » donne « haussement d epaules ». La référence fait de même depuis le 21/10 (129 ; elle
  // l'effaçait par `encode('ascii', 'ignore')`, écart rapporté en 126) : test de concordance dans `v2-recherche.test.js`.
  function replier(txt) {
    return String(txt === null || txt === undefined ? '' : txt)
      .normalize('NFD').replace(/[\u0300-\u036f]/g, '').toLowerCase()
      .replace(/[^a-z0-9]+/g, ' ').trim();
  }
  function motsDe(t) { return t ? t.split(' ') : []; }

  // UNE FAUTE AU PLUS : une lettre en plus, en moins, changée, ou deux voisines inversées.
  function aUneFaute(a, b) {
    if (a === b) return true;
    var la = a.length, lb = b.length;
    if (Math.abs(la - lb) > 1) return false;
    if (la === lb) {
      var d = [];
      for (var k = 0; k < la; k++) if (a[k] !== b[k]) d.push(k);
      if (d.length === 1) return true;
      return d.length === 2 && d[1] === d[0] + 1 && a[d[0]] === b[d[1]] && a[d[1]] === b[d[0]];
    }
    if (la > lb) { var t = a; a = b; b = t; }
    var i = 0;
    while (i < a.length && a[i] === b[i]) i++;
    return a.slice(i) === b.slice(i + 1);
  }

  // UN MOT TAPÉ SE TROUVE s'il est le DÉBUT d'un mot du texte (« halt » trouve « haltère », « lat » ne trouve pas
  // « plateau »). À `MIN_FAUTE` lettres et plus, une faute est tolérée, la première lettre juste : comparé au début du
  // mot de même longueur, d'une lettre de moins, d'une lettre de plus. En dessous, aucune faute.
  var MIN_FAUTE = 5;
  function motTrouve(m, mots) {
    var k;
    for (k = 0; k < mots.length; k++) if (mots[k].indexOf(m) === 0) return true;
    if (m.length < MIN_FAUTE) return false;
    for (k = 0; k < mots.length; k++) {
      var w = mots[k];
      if (w.length < MIN_FAUTE - 1 || w[0] !== m[0]) continue;
      for (var d = -1; d <= 1; d++) if (aUneFaute(m, w.slice(0, m.length + d))) return true;
    }
    return false;
  }

  // L'INDEX DES TEXTES d'un exercice : son nom, puis ses noms alternatifs (`exercise_alias`), dans l'ordre
  // alphabétique de l'alias BRUT (celui que « comme … » de Rattacher cite), sans doublon de texte replié. Construit
  // UNE FOIS par catalogue et par liste d'alias (les mêmes tableaux, le même index) : la recherche se relance à
  // chaque frappe, l'index non. `index.ordre` : les slugs dans l'ordre du catalogue.
  var memoIndex = { exercices: null, alias: null, index: null };
  function indexDeRecherche(exercices, alias) {
    if (memoIndex.index && memoIndex.exercices === exercices && memoIndex.alias === alias) return memoIndex.index;
    var ix = { ex: {}, ordre: [], textes: {}, mots: {}, bruts: {}, replie: {} };
    (exercices || []).forEach(function (e) {
      if (!e || !e.slug || Object.prototype.hasOwnProperty.call(ix.ex, e.slug)) return;
      var nom = replier(e.nom || e.slug);
      ix.ex[e.slug] = e; ix.ordre.push(e.slug);
      ix.textes[e.slug] = [nom]; ix.mots[e.slug] = [motsDe(nom)]; ix.bruts[e.slug] = [e.nom || e.slug];
      ix.replie[e.slug] = nom;
    });
    (alias || []).filter(function (a) { return a && typeof a.alias === 'string'; }).slice()
      .sort(function (a, b) { return a.alias < b.alias ? -1 : a.alias > b.alias ? 1 : 0; })
      .forEach(function (a) {
        var t = ix.textes[a.slug];
        if (!t) return;
        var r = replier(a.alias);
        if (!r || t.indexOf(r) >= 0) return;
        t.push(r); ix.mots[a.slug].push(motsDe(r)); ix.bruts[a.slug].push(a.alias);
      });
    memoIndex = { exercices: exercices, alias: alias, index: ix };
    return ix;
  }

  // Tous les mots tapés, dans un MÊME texte (le nom, ou un seul de ses noms alternatifs).
  function trouve(ix, slug, mots) {
    return ix.mots[slug].some(function (tm) { return mots.every(function (m) { return motTrouve(m, tm); }); });
  }
  // 0 : le nom commence par le premier mot tapé ; 1 : un nom alternatif ; 2 : aucun.
  function commence(ix, slug, mots) {
    var t = ix.textes[slug];
    if (t[0].indexOf(mots[0]) === 0) return 0;
    for (var k = 1; k < t.length; k++) if (t[k].indexOf(mots[0]) === 0) return 1;
    return 2;
  }

  // LE MATÉRIEL : la règle de « Ma salle » (60-1), `Profil.estHorsMateriel` — appelée, jamais recopiée.
  // `equipements` : les équipements du matériel déclaré (`Profil.equipementsDe`), `null` sans matériel à ranger.
  // 190 — `sansBarre` : Ma salle dit « pas de barre de traction » ; ce qui en demande une passe après aussi (`estHorsDeMaSalle`).
  function horsMateriel(e, equipements, sansBarre) {
    if (!equipements && sansBarre !== true) return false;
    return racine.THProfil.estHorsDeMaSalle(e && e.slug, e, equipements, sansBarre);
  }
  // La force (la musculation) ; une fiche SANS `nature` (cache d'avant 125, faux serveur) compte comme la force :
  // on ne rétrograde pas ce qu'on ne sait pas.
  function estForce(e) { return (e.nature || 'force') === 'force'; }
  function aEnCommun(a, b) {
    var l = b || [];
    return (a || []).some(function (m) { return l.indexOf(m) >= 0; });
  }
  // Deux exercices qui travaillent un même muscle principal : le « pourquoi » d'un remplaçant conseillé (delta « un refus vaut partout »).
  function memeMuscle(index, a, b) { return !!index[a] && !!index[b] && aEnCommun(index[a].muscles_primaires, index[b].muscles_primaires); }
  function nombre(faits, s) { var n = faits && faits[s]; return n > 0 ? n : 0; }

  // « Va avec le contexte » : 0 un frère (le même mouvement que l'exercice remplacé), 1 un muscle principal en commun
  // avec la séance ou la routine, 2 sinon.
  function vaAvec(e, s, ctx) {
    if ((ctx.freres || []).indexOf(s) >= 0) return 0;
    return aEnCommun(e.muscles_primaires, ctx.muscles) ? 1 : 2;
  }

  // LA CLÉ D'ORDRE (`cle()` de la référence), critère pour critère : les écartés à la fin ; commence / ne commence pas ;
  // le groupe (la musculation ou déjà fait, puis street/mobilité/cardio de salle, puis hors salle) ; le nom avant
  // l'alias ; le plus fait d'abord ; le contexte ; le matériel ; l'alphabet du nom replié.
  // Carnet (11/12/2026, Aurélien) — LE DÉPARTAGE avant l'alphabet : TON MATÉRIEL HABITUEL (les séances faites avec ce
  // matériel, tous exercices confondus : `habitudesDuMateriel`), puis LE NOM LE PLUS COURT (la version de base avant ses
  // variantes : « Élévation Latérale (Haltère) » avant « … Appui Poitrine (Haltère) »), puis l'alphabet. Avant, l'alphabet
  // du nom entier rangeait toutes les variantes longues devant la base. Les critères d'avant ne changent pas. SEULEMENT UNE RECHERCHE
  // TAPÉE : le champ vide (« Mes exercices », un filtre seul) reste dans l'ordre alphabétique, où l'on parcourt.
  function cle(ix, s, mots, o, habitudes) {
    var e = ix.ex[s], n = nombre(o.faits, s);
    var c = mots.length ? commence(ix, s, mots) : 0;
    var g = (n || estForce(e)) && !(!n && e.hors_salle) ? 0 : (e.hors_salle ? 2 : 1);
    return [o.ecartes.indexOf(s) >= 0 ? 1 : 0, c < 2 ? 0 : 1, g, c, -n, vaAvec(e, s, o.contexte),
            !n && horsMateriel(e, o.equipements, o.sansBarre) ? 1 : 0,
            mots.length ? -(habitudes[e.equipement || 'aucun'] || 0) : 0, mots.length ? ix.replie[s].length : 0, ix.replie[s]];
  }
  // Le nombre de séances par matériel (`equipement`, « aucun » sans matériel), sommé sur les exercices faits.
  function habitudesDuMateriel(ix, faits) {
    var h = {};
    Object.keys(faits || {}).forEach(function (s) {
      var e = ix.ex[s], n = nombre(faits, s);
      if (!e || !n) return;
      var k = e.equipement || 'aucun';
      h[k] = (h[k] || 0) + n;
    });
    return h;
  }
  // Les noms repliés se comparent PAR CODES DE CARACTÈRES (`a < b`), comme la référence — pas `localeCompare`, qui
  // rangerait autrement les espaces et les chiffres.
  function comparerCles(a, b) {
    for (var k = 0; k < a.length; k++) {
      if (a[k] < b[k]) return -1;
      if (a[k] > b[k]) return 1;
    }
    return 0;
  }

  // 67B (ES §7 quindecies.10) — `filtres` : `{ equipement, muscle }`, l'un, l'autre ou aucun, appliqués AVANT l'ordre
  // et la limite (un exercice filtré au-delà de la trentième place n'est jamais perdu). Le matériel : la valeur exacte
  // d'`equipement` ; le muscle : un des muscles PRINCIPAUX seulement — un exercice sans muscle (le cardio) ne sort
  // donc qu'avec « Tous les muscles ». Nom ET matériel ET muscle.
  function retenu(e, filtres) {
    var f = filtres || {};
    if (f.equipement !== null && f.equipement !== undefined && e.equipement !== f.equipement) return false;
    if (f.muscle !== null && f.muscle !== undefined && (e.muscles_primaires || []).indexOf(f.muscle) < 0) return false;
    // 268 (E) — l'onglet « Nouveaux » : seulement ces slugs.
    if (Array.isArray(f.slugs) && f.slugs.indexOf(e.slug) < 0) return false;
    return true;
  }

  function optionsDe(options) {
    var o = options || {};
    return {
      alias: o.alias || [],
      limite: o.limite || 30,
      filtres: o.filtres || null,
      faits: o.faits || {},
      contexte: o.contexte || {},
      equipements: o.equipements || null,
      ecartes: Array.isArray(o.ecartes) ? o.ecartes : [],
      exclu: o.exclu || null
    };
  }

  // LA RECHERCHE. `options` :
  //   · `alias` — les noms alternatifs communs (`[{ alias, slug }]`, le cache local) ;
  //   · `limite` (30), `filtres` (67B) ;
  //   · `faits` — `{ slug: nombre de séances }` (`faits.seancesParExercice`) ;
  //   · `contexte` — `{ freres: [slugs], muscles: [muscles] }`, « va avec le contexte » ;
  //   · `equipements` — le matériel déclaré (`Profil.equipementsDe`), `null` sans matériel ;
  //   · `ecartes` — les exercices écartés (§7 quindecies.9) ; `exclu` — l'exercice remplacé, qui n'apparaît jamais.
  // Rend les fiches du catalogue, rangées, puis coupées à la limite.
  function chercher(exercices, requete, options) {
    var o = optionsDe(options);
    var ix = indexDeRecherche(exercices, o.alias);
    var mots = motsDe(replier(requete));
    var liste = ix.ordre.filter(function (s) {
      return s !== o.exclu && retenu(ix.ex[s], o.filtres) && (!mots.length || trouve(ix, s, mots));
    });
    var cles = {}, habitudes = habitudesDuMateriel(ix, o.faits);
    liste.forEach(function (s) { cles[s] = cle(ix, s, mots, o, habitudes); });
    return liste.sort(function (a, b) { return comparerCles(cles[a], cles[b]); })
      .slice(0, o.limite).map(function (s) { return ix.ex[s]; });
  }

  // 30/12/2026 (delta `2026-12-30-mon-exercice.md`) — « AUCUN NOM EXACT. PEUT-ÊTRE : ». Seulement quand `chercher` ne trouve rien : les mots tapés
  // se cherchent aussi dans le muscle principal et le matériel (« machine ischios »), sinon on montre les noms les plus proches. Le même ordre,
  // les mêmes filtres, les mêmes écartés ; rien n'est choisi à la place de la personne.
  var MOTS_VIDES = ['a', 'au', 'aux', 'avec', 'd', 'de', 'des', 'du', 'en', 'et', 'exercice', 'exo', 'l', 'la', 'le', 'les', 'mes', 'mon', 'pour', 'sur', 'un', 'une'];
  var PEUT_ETRE_MAX = 12;
  function peutEtre(exercices, requete, options) {
    var o = optionsDe(options), ix = indexDeRecherche(exercices, o.alias);
    var mots = motsDe(replier(requete)).filter(function (m) { return MOTS_VIDES.indexOf(m) < 0; });
    if (!mots.length) return [];
    var admis = ix.ordre.filter(function (s) { return s !== o.exclu && retenu(ix.ex[s], o.filtres); });
    var habitudes = habitudesDuMateriel(ix, o.faits), cles = {};
    var parIndice = admis.filter(function (s) {
      var e = ix.ex[s];
      var indices = motsDe(replier((e.muscles_primaires || []).map(racine.THSemaine.motsDuMuscle).join(' ') + ' ' +
        (e.equipement ? racine.THProfil.libelleEquipement(e.equipement) : '')));
      return ix.mots[s].some(function (nom) { return mots.every(function (m) { return motTrouve(m, nom.concat(indices)); }); });
    });
    if (!parIndice.length) {
      return plusProches(exercices, requete, Object.assign({}, options, { limite: Infinity })).filter(function (p) { return admis.indexOf(p.slug) >= 0; })
        .slice(0, SUGGESTIONS).map(function (p) { return ix.ex[p.slug]; });
    }
    parIndice.forEach(function (s) { cles[s] = cle(ix, s, mots, o, habitudes); });
    return parIndice.sort(function (a, b) { return comparerCles(cles[a], cles[b]); }).slice(0, PEUT_ETRE_MAX).map(function (s) { return ix.ex[s]; });
  }

  // CHOISIR UN EXERCICE (11/12/2026, ECRAN-SAISIE §7 quindecies.13) — LA RECHERCHE PAR REGROUPEMENT. Les exercices
  // trouvés par `chercher` (la même règle : faute tolérée, accents repliés, historique d'abord, filtres AVANT), rangés
  // sous leur regroupement (`Modele.regroupementDe`, jamais recalculé ici), dans l'ordre de leur meilleur exercice ;
  // le regroupement dont le nom EST la requête passe devant, puis celui dont le nom la commence. Chaque entrée :
  //   `nom` ; `membres` (les exercices du regroupement retenus par les filtres, sans l'exclu, dans l'ordre de la fiche,
  //   `Modele.membresRanges`) ; `total` (tous ses exercices) ; `trouves` (ceux que la requête trouve, dans l'ordre de la
  //   recherche) ; `deplier` (la requête porte un mot absent du nom du regroupement — « squat AVANT » —, ou elle en trouve
  //   3 au plus : on les montre) ; `faites` (tes variantes faites, la plus faite d'abord, 3 au plus).
  // Un regroupement d'un seul exercice se montre comme aujourd'hui : une ligne, un toucher.
  var DEPLIER_JUSQUA = 3;
  function chercherParRegroupement(exercices, requete, options) {
    var o = optionsDe(options);
    var M = racine.THModele;
    var ix = indexDeRecherche(exercices, o.alias);
    var trouves = chercher(exercices, requete, Object.assign({}, options || {}, { limite: Infinity }));
    var mots = motsDe(replier(requete)), rq = replier(requete);
    var ordre = [], par = {};
    trouves.forEach(function (e) {
      var g = M.regroupementDe(ix.ex, e.slug);
      if (!par[g]) { par[g] = []; ordre.push(g); }
      par[g].push(e);
    });
    var rang = {};
    ordre.forEach(function (g, i) {
      var r = replier(g);
      rang[g] = [!rq ? 2 : r === rq ? 0 : r.indexOf(rq) === 0 ? 1 : 2, i];
    });
    ordre.sort(function (a, b) { return comparerCles(rang[a], rang[b]); });
    return ordre.slice(0, o.limite).map(function (g) {
      var membres = M.membresRanges(ix.ex, g).filter(function (s) {
        return s !== o.exclu && retenu(ix.ex[s], o.filtres);
      }).map(function (s) { return ix.ex[s]; });
      var motsDuNom = motsDe(replier(g));
      var faites = membres.filter(function (e) { return nombre(o.faits, e.slug) > 0; })
        .sort(function (a, b) { return nombre(o.faits, b.slug) - nombre(o.faits, a.slug); }).slice(0, DEPLIER_JUSQUA);
      return {
        nom: g, membres: membres, total: M.membresDuRegroupement(ix.ex, g).length, trouves: par[g], faites: faites,
        deplier: par[g].length <= DEPLIER_JUSQUA || mots.some(function (m) { return !motTrouve(m, motsDuNom); })
      };
    });
  }

  // La fiche d'un regroupement (§7 quindecies.13) : ses exercices dans l'ordre de la fiche (`Modele.membresRanges`),
  // retenus par les filtres, sans l'exclu ; tes variantes faites (la plus faite d'abord) ; `echelle` quand la fiche se
  // lit comme une échelle (`Modele.echelleDuRegroupement`).
  function ficheDuRegroupement(exercices, nom, options) {
    var o = optionsDe(options);
    var M = racine.THModele;
    var ix = indexDeRecherche(exercices, o.alias);
    var tous = M.membresRanges(ix.ex, nom);
    var membres = tous.filter(function (s) { return s !== o.exclu && retenu(ix.ex[s], o.filtres); })
      .map(function (s) { return ix.ex[s]; });
    var faites = membres.filter(function (e) { return nombre(o.faits, e.slug) > 0; })
      .sort(function (a, b) { return nombre(o.faits, b.slug) - nombre(o.faits, a.slug); });
    return { nom: nom, membres: membres, total: tous.length, faites: faites, echelle: M.echelleDuRegroupement(ix.ex, tous) };
  }

  // ── Le champ vide : les suggestions selon le contexte (`suggestions()` de la référence) ──
  //
  // « Pour les mêmes muscles » / « Les mêmes muscles » : de la force, un muscle principal en commun ; ni déjà là, ni
  // l'exclu, ni écarté, ni hors salle jamais fait ; le plus fait d'abord, puis le matériel, puis l'alphabet.
  function memesMuscles(ix, muscles, o, deja, exclu, n) {
    var l = ix.ordre.filter(function (s) {
      var e = ix.ex[s];
      return estForce(e) && aEnCommun(e.muscles_primaires, muscles) && !deja[s] && s !== exclu &&
        o.ecartes.indexOf(s) < 0 && !(e.hors_salle && !nombre(o.faits, s));
    });
    var cles = {};
    l.forEach(function (s) {
      var f = nombre(o.faits, s);
      cles[s] = [-f, !f && horsMateriel(ix.ex[s], o.equipements, o.sansBarre) ? 1 : 0, ix.replie[s]];
    });
    return l.sort(function (a, b) { return comparerCles(cles[a], cles[b]); }).slice(0, n);
  }
  // Une liste déjà rangée (l'historique, les frères), nettoyée : au catalogue, ni écarté, ni l'exclu, ni hors salle
  // jamais fait.
  function propre(ix, l, o, exclu) {
    return (l || []).filter(function (s) {
      return Object.prototype.hasOwnProperty.call(ix.ex, s) && o.ecartes.indexOf(s) < 0 && s !== exclu &&
        !(ix.ex[s].hors_salle && !nombre(o.faits, s));
    });
  }
  function musclesDe(ix, slugs) {
    var m = [];
    (slugs || []).forEach(function (s) {
      ((ix.ex[s] && ix.ex[s].muscles_primaires) || []).forEach(function (x) { if (m.indexOf(x) < 0) m.push(x); });
    });
    return m;
  }
  function ensemble(l) { var o = {}; (l || []).forEach(function (s) { o[s] = true; }); return o; }
  function sauf(l, a, b) {
    return (l || []).filter(function (s) { return (a || []).indexOf(s) < 0 && (b || []).indexOf(s) < 0; });
  }

  var SUGGESTIONS = 5;
  var TITRES_SUGGESTIONS = {
    souvent: 'Souvent avec cette séance', muscles: 'Pour les mêmes muscles', recents: 'Récents',
    plusFaits: 'Les plus faits', leMemeExercice: 'Le même exercice', leMemeMouvement: 'Le même mouvement', memesMuscles: 'Les mêmes muscles',
    proches: 'Les plus proches'
  };

  // `contexte` : `{ type: 'seance_routine' | 'seance_libre' | 'routine' | 'remplacer', dans: [slugs], … }` —
  // `souvent` (seance_routine, déjà rangé : le plus fréquent d'abord), `recents` et `plus_faits_3_mois`
  // (seance_libre), `remplace` et `freres` (remplacer, les frères dans l'ordre de `Seance.freresProposes`).
  // `options` : `alias`, `faits`, `equipements`, `ecartes`, comme `chercher`. Rend `[{ titre, slugs }]`, sans section
  // vide.
  function suggestions(exercices, contexte, options) {
    var o = optionsDe(options);
    var ix = indexDeRecherche(exercices, o.alias);
    var c = contexte || {}, t = c.type, out = [];
    var dans = (c.dans || []).slice();
    if (t === 'seance_routine') {
      var souvent = propre(ix, sauf(c.souvent, dans), o).slice(0, SUGGESTIONS);
      out = [{ titre: TITRES_SUGGESTIONS.souvent, slugs: souvent },
             { titre: TITRES_SUGGESTIONS.muscles,
               slugs: memesMuscles(ix, musclesDe(ix, dans), o, ensemble(dans.concat(souvent)), null, SUGGESTIONS) }];
    } else if (t === 'seance_libre') {
      var rec = propre(ix, sauf(c.recents, dans), o).slice(0, SUGGESTIONS);
      var plus = propre(ix, sauf(c.plus_faits_3_mois, dans, rec), o).slice(0, SUGGESTIONS);
      out = [{ titre: TITRES_SUGGESTIONS.recents, slugs: rec }, { titre: TITRES_SUGGESTIONS.plusFaits, slugs: plus }];
    } else if (t === 'routine') {
      out = dans.length ? [{ titre: TITRES_SUGGESTIONS.muscles,
        slugs: memesMuscles(ix, musclesDe(ix, dans), o, ensemble(dans), null, SUGGESTIONS) }] : [];
    } else if (t === 'remplacer' && c.remplace && ix.ex[c.remplace]) {
      var x = c.remplace;
      // ECRAN-SAISIE §7 quindecies.13 (11/12/2026) — « Le même exercice » d'abord : son regroupement
      // (`Modele.regroupementDe`), la même variante avec un autre matériel en tête (Développé Couché (Barre) → (Haltère)),
      // puis les autres variantes ; ni déjà là, ni écarté, ni hors salle jamais fait. Les frères qui y sont déjà ne se
      // répètent pas dans « Le même mouvement ».
      var M = racine.THModele, nomX = M.regroupementDe(ix.ex, x), teteX = M.teteDuNom(ix.ex[x].nom);
      var memeEx = propre(ix, sauf(M.membresRanges(ix.ex, nomX), dans), o, x);
      memeEx = memeEx.filter(function (s) { return M.teteDuNom(ix.ex[s].nom) === teteX; })
        .concat(memeEx.filter(function (s) { return M.teteDuNom(ix.ex[s].nom) !== teteX; })).slice(0, SUGGESTIONS);
      var dejaVus = ensemble(memeEx);
      var fr = propre(ix, c.freres, o, x).filter(function (s) { return !dejaVus[s]; }).slice(0, SUGGESTIONS);
      // « Autre mouvement » : pas un frère de l'exercice remplacé — les frères ont UNE définition
      // (`Modele.freresDe`, la seule lecture de `mouvement`) ; sans mouvement, aucun frère, rien n'est retiré.
      var memeMouvement = ensemble(racine.THModele.freresDe(ix.ex, x));
      var mus = memesMuscles(ix, ix.ex[x].muscles_primaires || [], o, ensemble(fr.concat(dans, memeEx)), x, 50)
        .filter(function (s) { return !memeMouvement[s]; }).slice(0, SUGGESTIONS);
      out = [{ titre: TITRES_SUGGESTIONS.leMemeExercice, slugs: memeEx },
             { titre: TITRES_SUGGESTIONS.leMemeMouvement, slugs: fr }, { titre: TITRES_SUGGESTIONS.memesMuscles, slugs: mus }];
    }
    return out.filter(function (s) { return s.slugs.length; });
  }

  // « LES PLUS PROCHES » (Rattacher, import Hevy) : les mots de 3 lettres et plus en commun entre le nom Hevy et le
  // meilleur texte de chaque exercice (le nom, ou un seul nom alternatif) ; au moins 2 (1 si le nom Hevy n'a qu'un
  // mot). Le plus de mots en commun ; puis le texte le plus proche (en commun sur le tout, des deux côtés) ; puis le
  // déjà fait ; puis l'alphabet ; au plus 5. `comme` : l'alias BRUT qui rapproche (null : le nom). Rien n'est jamais
  // rattaché tout seul : c'est la personne qui choisit.
  function grandsMots(t) {
    var o = {};
    motsDe(t).forEach(function (w) { if (w.length >= 3) o[w] = true; });
    return o;
  }
  function plusProches(exercices, nomHevy, options) {
    var o = optionsDe(options);
    var limite = (options && options.limite) || SUGGESTIONS;
    var ix = indexDeRecherche(exercices, o.alias);
    var cible = grandsMots(replier(nomHevy)), nc = Object.keys(cible).length;
    var seuil = nc <= 1 ? 1 : 2;
    var r = [];
    ix.ordre.forEach(function (s) {
      var best = null, bi = 0;
      ix.textes[s].forEach(function (t, i) {
        var mots = grandsMots(t), nm = Object.keys(mots).length;
        var k = Object.keys(mots).filter(function (w) { return cible[w]; }).length;
        var note = [k, nm ? k / (nc + nm - k) : 0, -i];
        if (best === null || comparerCles(note, best) > 0) { best = note; bi = i; }
      });
      if (best && best[0] >= seuil) r.push({ slug: s, comme: bi > 0 ? ix.bruts[s][bi] : null, communs: best[0], prox: best[1] });
    });
    var cles = {};
    r.forEach(function (x) { cles[x.slug] = [-x.communs, -x.prox, -nombre(o.faits, x.slug), ix.replie[x.slug]]; });
    return r.sort(function (a, b) { return comparerCles(cles[a.slug], cles[b.slug]); }).slice(0, limite)
      .map(function (x) { return { slug: x.slug, comme: x.comme, communs: x.communs }; });
  }

  // 67B — LES CHOIX DES DEUX FILTRES : seulement ce que le catalogue local contient. Le matériel dans l'ordre de la
  // liste des équipements du profil (`Profil.EQUIPEMENTS`), le muscle dans l'ordre du radar (`Semaine.ZONES`, les
  // zones puis leurs muscles) ; une valeur hors de ces tables n'est jamais cachée : elle vient après, par ordre
  // alphabétique. Rend `{ equipements: [cle], muscles: [cle] }`.
  function filtresDuCatalogue(exercices) {
    var Profil = racine.THProfil, Semaine = racine.THSemaine;
    var eq = {}, mu = {};
    (exercices || []).forEach(function (e) {
      if (!e || !e.slug) return;
      if (e.equipement !== null && e.equipement !== undefined && e.equipement !== '') eq[e.equipement] = true;
      (e.muscles_primaires || []).forEach(function (m) { if (m) mu[m] = true; });
    });
    var ordonner = function (presents, table) {
      var connus = table.filter(function (x) { return presents[x]; });
      var autres = Object.keys(presents).filter(function (x) { return table.indexOf(x) < 0; }).sort();
      return connus.concat(autres);
    };
    var radar = [];
    Semaine.ZONES.forEach(function (z) { z.muscles.forEach(function (m) { radar.push(m); }); });
    return { equipements: ordonner(eq, Profil.EQUIPEMENTS), muscles: ordonner(mu, radar) };
  }

  // APRÈS L'ENVOI d'une copie (`envoye`) : la personne a-t-elle changé quelque chose entre-temps ? `false` : le brouillon a fini son travail.
  // `true` : il repart de ce qui vient d'être écrit, la suite est ce qu'elle a changé depuis. Le point de départ est la version ENVOYÉE, jamais la
  // routine relue : ce qu'un autre appareil y a ajouté se lirait comme un exercice retiré ici.
  function suiteDeLEnvoi(brouillon, envoye, id) {
    var lu = function (b) { return JSON.stringify([nomPropre(b.nom), dossierPropre(b.dossier), empreinteDesExercices(b.exercices), b.refus || []]); };
    if (lu(brouillon) === lu(envoye)) return false;
    Object.assign(brouillon, { id: id, existantes: envoye.exercices, envoyees: [], nomDepart: envoye.nom, nomChange: false, dossierDepart: dossierPropre(envoye.dossier), dossierChange: false });
    delete brouillon.idNeuf;
    return true;
  }

  // ── Enregistrer un brouillon (l'éditeur, une copie, « En faire une routine », un programme) ──
  //
  // `ecrivain` est injecté : en production c'est `THDonnees`, au banc c'est une base de papier.
  //
  // LES IDENTIFIANTS SONT DANS LE BROUILLON AVANT L'ENVOI (`identifier`) : la réponse perdue, le même brouillon renvoyé retrouve la même
  // routine et les mêmes exercices, jamais une seconde (GEN-3). `id` reste vide tant que la routine n'existe pas pour l'écran ;
  // `idNeuf` est celui qu'elle aura.
  function identifier(brouillon, uuid) {
    var b = brouillon || {};
    if (!b.id && !b.idNeuf) b.idNeuf = uuid();
    b.exercices = (b.exercices || []).map(function (e) { return e && e.id ? e : Object.assign({}, e, { id: uuid() }); });
    return b;
  }

  async function enregistrer(brouillon, ecrivain, contexte) {
    // 30/12/2026 — un identifiant posé par un envoi d'avant : la création a pu arriver.
    var dejaEnvoyee = !!(brouillon && !brouillon.id && (brouillon.envoyees || []).length);
    var b = identifier(brouillon, contexte.uuid), champs = {};
    if (!b.id || b.nomChange) champs.nom = nomPropre(b.nom);
    if (b.id ? b.dossierChange : dossierPropre(b.dossier) !== null) champs.dossier = dossierPropre(b.dossier);
    // 99 (MOTEUR §9.24, v2_084) — les jours prévus, posés par le générateur à la création. Ensuite, un renommage ou un réordonnancement ne
    // les écrit pas : ils restent attachés à la routine.
    if (!b.id && Array.isArray(b.jours) && b.jours.length) champs.jours = b.jours.slice();
    var etapes = [b.existantes || []].concat(b.envoyees || []);
    try {
      var r = await ecrire({ id: b.id || b.idNeuf, champs: champs, etapes: etapes, voulues: b.exercices, creer: !b.id, dejaEnvoyee: dejaEnvoyee }, ecrivain);
      if (r.absente) return { ok: false, erreur: 'absente' };
      return { ok: true, routine: r.routine };
    } catch (e) {
      // Peut-être arrivé quand même : cette version devient une étape, le prochain essai saura la reconnaître.
      b.envoyees = etapes.slice(1).concat([racine.THModele.copieProfonde(b.exercices)]);
      return { ok: false, erreur: classerErreur(e), brut: e };
    }
  }

  // Ce qui part vers `routines` : la liste blanche, rien d'autre.
  function ligneRoutine(champs) {
    var l = {};
    CHAMPS_ROUTINE.forEach(function (c) {
      if (champs && Object.prototype.hasOwnProperty.call(champs, c)) l[c] = champs[c];
    });
    return l;
  }

  // Traduire une erreur Postgres en cause, jamais en texte brut à l'écran.
  //
  // ⚠️ 23505 ne veut PAS dire « nom en double » à lui seul : c'est aussi ce que rend une collision de rang ou d'identifiant. On regarde donc
  // quelle contrainte a sauté.
  function classerErreur(e) {
    if (!e) return 'inconnue';
    var code = e.code || '';
    var texte = String(e.message || '') + ' ' + String(e.details || '');
    if (code === '23505') {
      return /routines_user_nom_actif_uniq/.test(texte) ? 'doublon' : 'collision';
    }
    if (code === 'LECTEUR') return 'lecture';
    if (code === '40001') return 'conflit';
    if (code === '42501' || /row-level security/i.test(texte)) return 'refuse';
    if (racine.THModele.estErreurReseau(texte)) return 'reseau';
    return 'inconnue';
  }

  // Le message montré, par cause. ⚠️ UNE RÉPONSE PERDUE N'EST PAS UN REFUS : l'écriture a pu arriver. « Rien n'a été enregistré » était donc
  // faux une fois sur deux ; ce qui est sûr, c'est que recommencer ne crée rien en double.
  var MESSAGES = {
    'doublon': 'Tu as déjà une routine de ce nom.',
    'collision': 'Conflit à l\u2019enregistrement.',
    'conflit': 'Cette routine est en train de changer sur un autre appareil.',
    'absente': 'Cette routine a été supprimée sur un autre appareil. Touche encore « Enregistrer » pour la recréer.',
    'refuse': 'Écriture refusée par le serveur.',
    'reseau': 'Le serveur n\u2019a pas répondu : l\u2019enregistrement n\u2019est pas confirmé. Réessaie, rien ne sera en double.',
    'hors-ligne': 'Pas de réseau : rien n\u2019a été enregistré.',
    'lecture': 'Ouvert dans une autre fenêtre : ici, tu peux lire, pas modifier.',
    'inconnue': 'Enregistrement impossible.'
  };
  var SE_SUFFISENT = ['reseau', 'hors-ligne', 'absente', 'lecture'];

  function messageErreur(resultat) {
    var cause = (resultat || {}).erreur;
    var base = MESSAGES[cause] || MESSAGES.inconnue;
    return SE_SUFFISENT.indexOf(cause) >= 0 ? base : base + ' Rien n\u2019est perdu, tu peux réessayer.';
  }

  var api = {
    NOM_MAX: NOM_MAX,
    REPS_MIN: REPS_MIN, REPS_MAX: REPS_MAX,
    CHAMPS_EXERCICE: CHAMPS_EXERCICE,
    zoneValide: zoneValide,
    CHAMPS_ROUTINE: CHAMPS_ROUTINE,
    DOSSIER_MAX: DOSSIER_MAX,
    get GARDE_DE_ROUTINE() { return gardeDeRoutine(); }, reposParDefaut: reposParDefaut,
    ORIGINE_DEFAUT: ORIGINE_DEFAUT,
    ORIGINE_SUPERSET: ORIGINE_SUPERSET,
    ORIGINE_RACCOURCI: ORIGINE_RACCOURCI,
    dossierPropre: dossierPropre, memeMuscle: memeMuscle,
    dossierValide: dossierValide,
    planRenommageDossier: planRenommageDossier,
    phraseRenommage: phraseRenommage,
    dossiersDe: dossiersDe,
    parDossier: parDossier,
    routineSuivante: routineSuivante, prochaineDuTour: prochaineDuTour, marquesDuDebutDeSemaine: marquesDuDebutDeSemaine,
    dossierSuivi: dossierSuivi, CARTE_DU_DOSSIER: CARTE_DU_DOSSIER, carteDuDossier: carteDuDossier, noteDuDossier: noteDuDossier, reponseRenommee: reponseRenommee, dossiersLaisses: dossiersLaisses,
    nomLibre: nomLibre,
    copieDeRoutine: copieDeRoutine, signatureDeRoutine: signatureDeRoutine,
    DOSSIER_DES_ANCIENNES: DOSSIER_DES_ANCIENNES,
    enService: enService,
    lignesAReprendre: lignesAReprendre,
    reprendreLesReglages: reprendreLesReglages,
    routineDepuisSeance: routineDepuisSeance,
    structureDepuisLignesSociales: structureDepuisLignesSociales,
    seancesQuiReviennent: seancesQuiReviennent,
    supersetsHabituels: supersetsHabituels,
    signatureDeSeance: signatureDeSeance,
    arrondiDeduit: arrondiDeduit,
    fenetreDeLaPersonne: fenetreDeLaPersonne,
    routineDeduite: routineDeduite,
    exerciceRemplace: exerciceRemplace,
    DEDUIT: DEDUIT,
    seanceSurRoutine: seanceSurRoutine,
    ligneRoutine: ligneRoutine,
    normaliserNom: normaliserNom,
    nomPropre: nomPropre,
    nomValide: nomValide,
    nomEnConflit: nomEnConflit,
    nulSiHorsBornes: nulSiHorsBornes,
    repsEcrites: repsEcrites,
    reposEcrit: reposEcrit,
    repsValides: repsValides,
    reposValide: reposValide,
    valider: valider,
    fusionner: fusionner,
    fusionnerDepuis: fusionnerDepuis,
    empreinteDesExercices: empreinteDesExercices,
    exercicesDeLaBase: exercicesDeLaBase,
    ecrire: ecrire,
    identifier: identifier,
    normaliserExercice: normaliserExercice,
    normaliserSerie: normaliserSerie,
    enSaisie: enSaisie,
    champDeLEditeur: champDeLEditeur,
    seriesEcrites: seriesEcrites,
    TYPES_SERIE: TYPES_SERIE,
    CHAMPS_SERIE: CHAMPS_SERIE,
    liens: liens,
    appliquerLiens: appliquerLiens,
    basculerLien: basculerLien,
    degrouper: degrouper,
    estGroupe: estGroupe,
    peutGrouper: peutGrouper,
    ajoutDExercice: ajoutDExercice,
    placeDAjout: placeDAjout,
    ajoutDeSerie: ajoutDeSerie,
    passerEnReculs: passerEnReculs,
    reculsDansLaRoutine: reculsDansLaRoutine,
    revenirAuxSeriesEgales: revenirAuxSeriesEgales,
    seriesEgalesDansLaRoutine: seriesEgalesDansLaRoutine,
    repsDeTravail: repsDeTravail,
    retraitDExercice: retraitDExercice,
    roleDansLaRoutine: roleDansLaRoutine,
    signatureDesExercices: signatureDesExercices,
    renumeroter: renumeroter,
    retraitDeSeries: retraitDeSeries,
    miseEnTete: miseEnTete,
    apercu: apercu,
    enregistrer: enregistrer,
    classerErreur: classerErreur,
    messageErreur: messageErreur,
    MESSAGES: MESSAGES,
    brouillonsASignaler: brouillonsASignaler,
    garderLeBrouillon: garderLeBrouillon,
    suiteDeLEnvoi: suiteDeLEnvoi,
    retirerLeBrouillon: retirerLeBrouillon,
    brouillonReprenable: brouillonReprenable,
    visibles: visibles,
    rangOuNul: rangOuNul,
    reordonnables: reordonnables,
    replier: replier,
    aUneFaute: aUneFaute,
    motTrouve: motTrouve,
    MIN_FAUTE: MIN_FAUTE,
    indexDeRecherche: indexDeRecherche,
    chercher: chercher,
    chercherParRegroupement: chercherParRegroupement, peutEtre: peutEtre,
    ficheDuRegroupement: ficheDuRegroupement,
    suggestions: suggestions,
    TITRES_SUGGESTIONS: TITRES_SUGGESTIONS,
    plusProches: plusProches,
    filtresDuCatalogue: filtresDuCatalogue
  };

  racine.THRoutines = api;
  if (typeof module !== 'undefined' && module.exports) module.exports = api;
})(typeof self !== 'undefined' ? self : globalThis);
