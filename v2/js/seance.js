// v2/js/seance.js — la séance en cours. Module PUR.
//
// Aucun DOM, aucun réseau, aucun IndexedDB : la séance est une VALEUR, et
// chaque geste rend une nouvelle valeur. C'est ce qui rend l'ensemble testable
// sans navigateur — et c'est surtout ce qui permet de l'écrire entière sur le
// disque après chaque geste, sans se demander ce qui a changé.
//
// ══ CE QUE LA BASE IMPOSE, RELEVÉ AU SCHÉMA ════════════════════════════════
//
//   sets_validee_si_saisie   source <> 'app' OR validee_a IS NOT NULL
//     → une série non validée NE PEUT PAS être insérée. Pré-créer les lignes
//       vides d'une routine au démarrage est mécaniquement impossible, et c'est
//       tant mieux : la chronologie ne peut plus être fausse dès le premier
//       jour. Les séries vides vivent donc EN LOCAL uniquement.
//
//   sets_rang_positif        rang >= 1        (et non 0)
//   sets_rang_unique         UNIQUE (session_id, rang) DEFERRABLE INITIALLY DEFERRED
//   sets_type_serie_ok       echauffement | travail | degressive | echec | test (v2_117, 186) | recul (v2_120, 193-1)
//   sets_ressenti_ok         reste_3_plus | reste_2 | reste_1 | reste_0 | reste_3_5 | reste_6_9 | reste_10_plus (v2_168)
//   sets_rpe_ok              rpe > 0 AND rpe <= 10
//   sets_repos_borne         repos_s BETWEEN 0 AND 3600
//   sets_source_ok           app | hevy | import | collage
//   sessions_statut_ok       en_cours | terminee   — DÉFAUT 'terminee'
//
// ⚠️ `sessions.statut` vaut **'terminee' par défaut**. Une séance créée sans
// statut explicite serait immédiatement réputée finie et polluerait
// l'historique et le moteur. On l'écrit toujours.

(function (racine) {
  'use strict';

  var TYPES = ['travail', 'echauffement', 'degressive', 'echec', 'test', 'recul'];   // `test` : v2_117 (186) ; `recul` : v2_120 (193-1)
  var RESSENTIS = ['reste_3_plus', 'reste_2', 'reste_1', 'reste_0', 'reste_3_5', 'reste_6_9', 'reste_10_plus'];   // les trois dernières : v2_168 (la recherche de charge)
  var EN_COURS = 'en_cours', TERMINEE = 'terminee';
  // 12/12/2026 : les bornes d'un repos sont lues dans `Modele.BORNES_DE_REPOS`, jamais recopiées (lecture tardive : `THModele` se charge avant, mais pas dans tous les bancs).
  function bornesDeRepos() { return racine.THModele.BORNES_DE_REPOS; }
  // Bornes relevées sur les CHECK de la base, pas supposées :
  //   routine_exos_repos_borne   repos_cible_s NULL ou 5 à 1800
  //   sessions_salle_non_vide    salle NULL ou 1 à 60 caractères
  var SALLE_MAX = 60;
  // 23/12/2026 (SEC-7) — le titre se lit chez les autres (fil, Découvrir) : 120 signes (le plus long déjà écrit en fait 92).
  var TITRE_MAX = 120;
  // v2_162 — la légende d'une séance, visible dans le fil : 280 signes (la base le vérifie aussi).
  var LEGENDE_MAX = 280;

  // ⚠️ LISTE BLANCHE des colonnes de `sets` que cet écran écrit. Ce qui n'y
  // figure pas ne part pas : tempo, élastique et superset appartiennent à
  // d'autres chantiers, et `elastique_norme`/`salle_norme` sont GÉNÉRÉES —
  // les écrire ferait échouer la requête. `note` en fait partie depuis le
  // chantier 26 (§7 septies.1) ; elle est projetée par `noteDeSerie`.
  // ⚠️ `CHAMPS_SERIE` a été SUPPRIMÉE ici au chantier 24. Posée au chantier 22
  // comme « liste blanche des colonnes envoyées », elle était exportée et
  // **lue par personne** — `lignes()` construit sa ligne à la main. Le banc de
  // mutation l'a établi : la retirer ne faisait tomber aucun test, ni unitaire
  // ni d'écran. Une liste blanche que rien n'applique n'est pas une garantie,
  // c'est une garantie APPARENTE — exactement le piège n° 2 de
  // `SCHEMA-REEL.md`, la valeur écrite dont personne ne se sert. La seule
  // source des colonnes envoyées est `lignes()`, plus bas.

  // ══ LES COLONNES, DÉCLARÉES UNE SEULE FOIS ═══════════════════════════════
  //
  // ⚠️ CE QUI S'ÉCRIT DOIT SE RELIRE. C'est la cause du chantier 34, et elle
  // n'était pas dans les trois colonnes oubliées : elle était dans le fait que
  // DEUX listes existaient, l'une dans ce fichier (ce que `lignes()` envoie),
  // l'autre dans `donnees.js` (ce que le `select` demande), et que rien ne les
  // reliait. La seconde était plus COURTE de trois colonnes — `user_id`,
  // `ressenti`, `repos_s` — et un écart de cette forme ne peut produire qu'une
  // chose : la valeur part en base, ne revient pas, et la correction suivante
  // la réécrit à null. Trois pertes de données pour une liste mal recopiée.
  //
  // `donnees.js` CONSTRUIT désormais ses `select` à partir d'ici. La liste lue
  // est donc un SUR-ENSEMBLE de la liste écrite par construction : l'écart
  // n'est plus corrigé, il est devenu impossible. Et `verifierColonnes()`
  // (plus bas) compare ce que `lignes()` émet RÉELLEMENT à cette déclaration,
  // au démarrage — parce qu'une déclaration que le code contourne serait
  // exactement la garantie apparente que ce dépôt traque.
  //
  // Ce qui n'y figure pas ne part PAS : `elastique_norme` et `salle_norme` sont
  // GÉNÉRÉES (les écrire fait échouer la requête), `poids_corps_kg`,
  // `elastique` et les `tempo_*` appartiennent à d'autres chantiers. Le SDK
  // pose `?columns=` avec l'union des clés envoyées, donc une colonne absente
  // de la charge utile n'est NI insérée NI mise à jour : elle garde sa valeur.
  var COLONNES_SET = [
    'id', 'session_id', 'user_id', 'exercise_slug', 'source', 'type_serie',
    'charge_kg', 'reps', 'duree_s', 'distance_m', 'rpe', 'ressenti', 'note',
    'groupe_superset', 'validee_a', 'rang', 'repos_s',
    // §9.20 (51-3, migration `v2_056`) — la marque « douleur » de la série, et
    // l'occurrence de son exercice dans la séance (uuid ; NULL pour une ligne
    // importée ou d'avant la colonne).
    'douleur', 'occurrence',
    // PR 2 « Sans coach par exercice » (migration lancée par Claude.ai, pas par le dépôt) — la marque « Sans coach cette fois » de la série,
    // DISTINCTE de la douleur (boolean NOT NULL DEFAULT false). FACULTATIVE tant que la migration n'est pas lancée (`donnees.js`,
    // COLONNES_SERIE_FACULTATIVES, le modèle de `pente_pct`) : la marque vit alors dans le brouillon local et dans `sessions.gestes`.
    'sans_coach',
    // 31/12/2026 (v2_214) — la série faite sur une autre machine (boolean NOT NULL DEFAULT false), lue ET écrite, toujours envoyée. `Modele.estAutreMachine`, sa seule lecture.
    'autre_machine',
    // ECRAN §3 ter.5 (prompt 131, v2_101) — les champs en plus : le D+ et les étages, lus
    // ET écrits, comme la durée et la distance. Ils viennent de `THModele.colonnesDeSerie()`
    // (`lignes()` les envoie par elle) ; `verifierColonnes()` vérifie l'accord au démarrage.
    'denivele_m', 'etages',
    // 268 (B, v2_140) — la pente moyenne du tapis (numeric(4,1), NULL, 0 à 40). FACULTATIVE : tant que la migration n'est pas lancée, la base
    // répond « colonne absente » ; `donnees.js` la retire alors de la lecture et de l'écriture POUR LA SESSION (rien n'est perdu : la valeur reste
    // sur l'appareil, et part avec la prochaine écriture une fois la colonne là).
    'pente_pct',
    // 132 (MOTEUR §10 ter, ECRAN-SAISIE §3 ter.6, v2_034) — le NOM de l'élastique d'une série notée par nom, lu ET écrit
    // (audit 130 #12 : `sets.elastique` n'était ni écrit ni relu). Il part toujours, à null compris, comme la note.
    'elastique',
    // 185 (v2_116) — « série gardée au journal, mais exclue des records, des crans et du moteur » : la réponse « Non, ne
    // compte pas » à la question de vraisemblance. NOT NULL, défaut false ; lue ET écrite, toujours envoyée.
    'hors_calcul',
    // 21/11/2026 (MOTEUR §9.32, I253) — la marque de la SÉRIE DE MESURE (v2_1xx, NOT NULL DEFAULT false) : lue ET écrite, toujours envoyée,
    // `false` compris. FACULTATIVE tant que la migration n'est pas passée (`donnees.js`, COLONNES_SERIE_FACULTATIVES). Elle remplace
    // `au_max_reserve` (193-6, v2_123), qui n'est plus ni lue ni écrite : la colonne reste en base, les versions d'avant l'écrivent encore.
    'serie_de_mesure'
  ];
  // Lues, jamais écrites : le serveur les pose lui-même.
  var COLONNES_SET_EN_PLUS = ['created_at', 'modifie_a'];

  // 69 (ECRAN-PROFIL §2.4 quater) — `source_ref`, la référence d'import
  // (`hevy:<id>`), lue ET écrite : sans elle, une séance importée ne se
  // reconnaîtrait pas au prochain import, et sa correction l'effacerait.
  var COLONNES_SESSION = [
    'id', 'user_id', 'debut', 'fin', 'titre', 'note', 'salle', 'routine_id',
    'source', 'source_ref', 'statut',
    // v2_162 (19/12/2026) — LA LÉGENDE : le texte VISIBLE de la séance dans le fil (280 signes au plus), à part de la note, privée pour toujours.
    'legende',
    // 188-1 (v2_118) — les gestes de la séance (« J'ai peu de temps », « Machine prise », remplacement à la main, série
    // ajoutée, exercice retiré) : `[{ geste, slug, vers?, n?, retires? }]`, NOT NULL DEFAULT '[]'. Lue ET écrite, toujours envoyée.
    'gestes',
    // 23/12/2026 (FAI-3) — ce que la routine prévoyait au démarrage, `[{ slug, n }]` (`THEquilibres.prevuDeLaRoutine`), ou `null` (séance vide,
    // importée, ou d'avant cette colonne). Écrit une fois : une routine changée ensuite ne rejuge pas une séance passée.
    'prevu'
  ];
  // `salle_norme` est GÉNÉRÉE : lue pour l'affichage, jamais envoyée.
  var COLONNES_SESSION_EN_PLUS = ['created_at', 'salle_norme'];

  function copie(o) { return Object.assign({}, o); }

  // ECRAN §3 ter.5 (prompt 131) — LES COLONNES DE MESURE D'UNE SÉRIE, toutes celles que la
  // table des champs connaît (charge, reps, durée, distance, D+, étages) : `THModele.
  // colonnesDeSerie()`, la seule fonction qui dit les champs d'une série. Lue à l'appel
  // (`modele.js` se charge avant).
  function colonnesDeMesure() { return racine.THModele.colonnesDeSerie(); }
  // Les colonnes de mesure d'une ligne, recopiées ; une absente vaut `null`.
  function mesuresDe(ligne) {
    var o = {};
    colonnesDeMesure().forEach(function (c) {
      o[c] = !ligne || ligne[c] === undefined ? null : ligne[c];
    });
    return o;
  }

  // Recopie la séance en ne clonant QUE la branche touchée. Une séance fait
  // quelques dizaines de séries : le coût est nul, et l'immuabilité vaut mieux
  // qu'une micro-économie sur un écran qu'on écrit sur disque à chaque geste.
  // ── L'OCCURRENCE D'UN EXERCICE DANS LA SÉANCE ───────────────────────────
  //
  // Un même exercice peut figurer DEUX FOIS dans une séance — le tapis en
  // échauffement puis en cardio, le couché en ouverture puis en finition
  // (mesuré par Claude.ai : 151 séances sur 611 chez Aurélien). Chaque entrée
  // de `seance.exercices` porte donc son identifiant d'occurrence,
  // `occurrence`, posé UNE FOIS — à la première construction qui la voit, sur
  // l'identifiant de sa première série (`o-<id>`) — puis gardé tel quel, quoi
  // qu'on fasse de ses séries ou de sa place. Depuis v2_056 (§9.20, 51-3), il
  // est aussi ÉCRIT en base : la colonne `sets.occurrence` (`COLONNES_SET`)
  // reçoit son uuid, sans le préfixe `o-` (`uuidDOccurrence`), ou NULL pour une
  // occurrence posée sans série ; une séance reprise depuis la base le relit
  // (`o-<uuid>`), et une ligne importée ou d'avant la colonne (NULL) en reçoit
  // un neuf, ici. Ses paris s'y rattachent par la série qu'ils observent
  // (`parisDeLOccurrence`). (133, audit 130 #13 : ce commentaire disait que
  // `sets` n'avait pas de colonne pour lui.)
  function avecOccurrences(exercices) {
    var vu = false;
    var sortie = (exercices || []).map(function (e, i) {
      if (!e || e.occurrence) return e;
      vu = true;
      var s0 = (e.series || [])[0];
      return Object.assign({}, e, { occurrence: 'o-' + (s0 && s0.id ? s0.id : (e.exercise_slug || 'x') + '-' + i) });
    });
    return vu ? sortie : exercices;
  }

  function avecExercices(seance, exercices) {
    return Object.assign({}, seance, { exercices: avecOccurrences(exercices) });
  }

  function avecSerie(seance, iExo, iSerie, champs) {
    var exos = seance.exercices.slice();
    var exo = copie(exos[iExo]);
    exo.series = exo.series.slice();
    exo.series[iSerie] = Object.assign({}, exo.series[iSerie], champs);
    exos[iExo] = exo;
    return avecExercices(seance, exos);
  }

  // ── Créer ───────────────────────────────────────────────────────────────
  //
  // `id` est fabriqué par l'appelant (uuid v4). C'est lui qui rend l'envoi
  // idempotent : la même séance envoyée deux fois écrase la même ligne.
  function creer(options) {
    var o = options || {};
    // ⚠️ NORMALISÉE À LA CRÉATION (§7 decies). Une routine peut porter un
    // `groupe_superset` à UN seul exercice — 13 blocs dans cet état ont été
    // trouvés en base et nettoyés par `v2_041`. Sans ce passage, la séance le
    // recopierait, puis `lignes()` le réécrirait dans `sets` : l'état interdit
    // se recréerait tout seul, depuis une routine ancienne.
    return normaliserGroupes({
      id: o.id,
      user_id: o.userId || null,
      debut: o.debut || new Date().toISOString(),
      fin: null,
      titre: o.titre || null,
      routine_id: (o.routine && o.routine.id) || null,
      statut: EN_COURS,
      gestes: [],
      prevu: Array.isArray(o.prevu) && o.prevu.length ? o.prevu : null,
      // 23/12/2026 — la routine telle qu'elle était au départ (une copie, avant tout raccourci), pour la revoir pendant la séance même si
      // elle change ou disparaît. Dans le brouillon seulement : la base n'a pas de colonne pour elle (sur un autre appareil : la routine d'aujourd'hui).
      routine_depart: o.routineDepart ? racine.THModele.copieProfonde(o.routineDepart) : null,
      // La structure vient de la routine, JAMAIS les charges (ECRAN-SAISIE §1.1).
      exercices: ((o.routine && o.routine.exercices) || []).map(function (e) {
        return exerciceDepuisRoutine(e, o.idSerie);
      })
    });
  }

  // ⚠️ `routine_exercise_id` est la SEULE jointure fiable vers la ligne de
  // routine dont cet exercice est issu. Le slug ne suffit pas : rien n'interdit
  // le même exercice deux fois dans une routine, et la question de fin (§6)
  // écrirait alors sur la mauvaise ligne. Un exercice ajouté en séance n'en a
  // pas — c'est une déviation de structure, hors périmètre de ce chantier.
  //
  // `note` vient de `routine_exercises.note` : c'est ce qui fait qu'une note
  // SUIT l'exercice quand on réutilise la routine (§7 septies.1).
  // ⚠️ LA SÉANCE REPRODUIT CHAQUE LIGNE PROGRAMMÉE, AVEC SON TYPE (ch. 43).
  //
  // Avant `v2_042_routine_sets`, la routine ne portait qu'un ENTIER : démarrer
  // fabriquait N séries de travail identiques, et une rampe d'échauffement
  // 15-10-5-1 était tout simplement impossible à programmer. Une séance démarrée
  // depuis une routine arrive maintenant avec ses chauffes et ses dégressives
  // déjà en place.
  //
  // ⚠️ LE TYPE ET LES REPS VISÉES ; LA CHARGE DE DÉPART SEULEMENT COMME
  // INTENTION (§7 quindecies.3, chantier 52). La routine dit la structure, le
  // moteur dit les charges : `charge_cible_kg` descend sur la ligne pour que
  // le coach et le fantôme la LISENT, et elle ne sert que la première fois
  // qu'un exercice est fait — ensuite, le coach décide seul.
  //
  // Une routine sans aucune ligne programmée donne une série vide plutôt qu'un
  // exercice sans rien : un exercice à zéro série ne se saisit pas.
  function exerciceDepuisRoutine(e, idSerie) {
    var programmees = (e && e.series) || [];
    var series = programmees.map(function (p) {
      var ligne = serieVide(idSerie);
      ligne.type_serie = (p && p.type_serie) || 'travail';
      // ⚠️ `p.reps`, PAS `p.reps_visees` — ET LES DEUX NOMS SONT JUSTES.
      // La ligne de routine arrive au vocabulaire de la SAISIE
      // (`THRoutines.enSaisie`), parce que l'éditeur de routine est l'écran de
      // séance et l'édite telle quelle. En séance, la même valeur change de
      // rôle : ce qui était la case qu'on remplit devient la cible qu'on vise,
      // donc elle passe dans `reps_visees` et la case part vide.
      ligne.reps_visees = (!p || p.reps === undefined) ? null : p.reps;
      // ⚠️ LA CHARGE DE DÉPART DESCEND, ET NE SERT QUE LA PREMIÈRE FOIS
      // (§7 quindecies.3, chantier 52). Le fantôme est une CASCADE — ce qu'on
      // vient de taper, le plan du coach, la dernière séance, puis la charge de
      // départ, sur un exercice JAMAIS FAIT seulement (plus « faute de séance
      // au même rang »). Le coach part d'elle la première fois (MOTEUR §9.21).
      ligne.charge_cible_kg = (!p || p.charge_kg === undefined) ? null : p.charge_kg;
      // ECRAN-SAISIE §7 septendecies.3 (54-1) — la durée et la distance d'un
      // cardio descendent aussi, en INTENTION : « tapis, 7 min / 600 m ».
      ligne.duree_cible_s = (!p || p.duree_s === undefined) ? null : p.duree_s;
      ligne.distance_cible_m = (!p || p.distance_m === undefined) ? null : p.distance_m;
      return ligne;
    });
    if (!series.length) series.push(serieVide(idSerie));
    // 25/12/2026 — une séance du coach sans routine : la marque « il en choisit les chauffes » vit sur l'exercice ; avec une routine, elle se lit sur sa ligne.
    return Object.assign({
      exercise_slug: e.exercise_slug,
      routine_exercise_id: e.id === undefined ? null : e.id,
      repos_cible_s: e.repos_cible_s === undefined ? null : e.repos_cible_s,
      note: texteOuNul(e.note),
      // Le superset VIENT de la routine ; on peut aussi grouper EN séance (`grouperBlocs`, qui retire alors
      // le repos des têtes : le repos ne vit qu'en fin de tour, #845).
      groupe_superset: e.groupe_superset === undefined ? null : e.groupe_superset,
      // 193-3 — LA ZONE QUE LA ROUTINE FIXE pour ce jour, copiée au démarrage : la séance en cours fait foi, une édition de la
      // routine pendant la séance ne la change pas. « Juste pour aujourd'hui » la réécrit ICI (brouillon de l'appareil, rien
      // en base) ; `null` : Automatique. Le moteur la lit par `optionsDeConsigne` (`zonePlan`).
      zone_plan: zoneDePlanValide(e.zone),
      series: series
    }, e.chauffes_du_coach === true && !e.id ? { chauffes_du_coach: true } : {});
  }
  function zoneDePlanValide(z) {
    var Mo = racine.THMoteur;
    return typeof z === 'string' && Mo && Mo.zoneParCle(z) ? z : null;   // la table des zones est celle du moteur
  }

  // ══ LES GESTES SUR UNE SÉANCE TERMINÉE (§7 octies) ═══════════════════════
  //
  // ⚠️ LES DEUX PARTENT DES *BLOCS*, PAS DES LIGNES BRUTES. Recomposer des
  // exercices depuis `sets` demande de savoir où un bloc commence et quelles
  // lignes appartiennent à quelle branche — c'est exactement le travail de
  // `THModele.construireBlocs`, qui rend déjà le détail. En écrire une seconde
  // version ici, c'est deux découpages à tenir d'accord : l'appelant passe les
  // blocs, comme il passe déjà les tours faits à `avancerTours`.

  function exercicesDepuisBlocs(blocs, options) {
    var o = options || {};
    return (blocs || []).reduce(function (acc, bloc) {
      bloc.exercices.forEach(function (exo) {
        // La note d'exercice est PROJETÉE sur chaque série à l'écriture
        // (`noteDeSerie`). Au retour, une note partagée par toutes les lignes
        // est donc la note de l'exercice ; sinon elle appartient aux lignes.
        var notes = exo.series.map(function (s) { return texteOuNul(s.note); });
        var commune = notes.length && notes.every(function (n) { return n === notes[0]; })
          ? notes[0] : null;
        // §9.20 — l'occurrence et la marque relues de la base (une séance
        // reprise), jamais recopiées dans une séance refaite : c'est une autre
        // séance.
        var occ = o.vider ? null : uuidDOccurrence(exo.series.length ? exo.series[0].occurrence : null);
        var marque = false;   // PR Z2 : `sets.douleur` n'est plus lu
        var marqueSansCoach = !o.vider && !marque && exo.series.some(function (l) { return l.sans_coach === true; });
        var marqueAutreMachine = !o.vider && exo.series.some(racine.THModele.estAutreMachine);
        acc.push(Object.assign({
          exercise_slug: exo.slug,
          // `sets` ne porte pas la ligne de routine : une séance reprise ou
          // refaite n'en dépend plus, et c'est juste — elle a pu diverger.
          routine_exercise_id: null,
          repos_cible_s: null,
          note: commune,
          // §7 decies — le numéro est recopié tel quel, et c'est
          // `normaliserGroupes` (en sortie des deux fonctions ci-dessous) qui
          // dissout les groupes à un seul exercice. ⚠️ Un `bloc.superset ? … :
          // null` a été écrit ici puis RETIRÉ : la campagne de mutation l'a
          // montré strictement équivalent — une seconde garde devant celle qui
          // fait le travail ne protège de rien et laisse croire l'inverse.
          groupe_superset: bloc.groupe === undefined ? null : bloc.groupe,
          series: exo.series.map(function (ligne) {
            // Refaire reprend la STRUCTURE et les notes, jamais les charges :
            // le moteur décide des charges (§1, §7 septies.1).
            if (o.vider) {
              var vide = serieVide(o.idSerie);
              vide.type_serie = ligne.type_serie || 'travail';
              return vide;
            }
            return Object.assign({
              id: ligne.id,
              // ⚠️ DEUX CHAMPS QUI NE S'AFFICHENT PAS ET QUI COMPTENT (ch. 34).
              // `source` dit d'où vient la ligne — c'est lui qui décide si elle
              // doit EXISTER en base (voir `partEnBase`) ; `rang_origine` porte
              // le rang lu en base, pour ne pas renuméroter une séance qu'on
              // n'a fait que rouvrir. Ni l'un ni l'autre n'est une colonne du
              // modèle affiché : `lignes()` les traduit, `rendu.js` les ignore.
              source: ligne.source === undefined ? null : ligne.source,
              rang_origine: typeof ligne.rang === 'number' ? ligne.rang : null,
              type_serie: ligne.type_serie || 'travail'
            }, mesuresDe(ligne), {
              // Prompt 131 — les colonnes de mesure (D+ et étages compris) viennent de
              // `mesuresDe` : sans elles, « Modifier » remettrait le D+ à null.
              rpe: ligne.rpe === undefined ? null : ligne.rpe,
              ressenti: ligne.ressenti === undefined ? null : ligne.ressenti,
              note: commune === null ? texteOuNul(ligne.note) : null,
              validee_a: ligne.validee_a || null,
              repos_s: ligne.repos_s === undefined ? null : ligne.repos_s,
              // 132 — le nom de l'élastique : « Modifier » ne le perd pas (27/12/2026).
              elastique: ligne.elastique === undefined ? null : ligne.elastique,
              // 185 (v2_116) — « Non, ne compte pas » relu de la base : rouvrir une séance ne le perd pas.
              hors_calcul: ligne.hors_calcul === true,
              // 21/11/2026 (I253) — la marque de la série de mesure relue de la base : « Modifier » ne la perd pas. (`refaire` passe par `vider` :
              // une séance neuve ne la recopie jamais.)
              serie_de_mesure: ligne.serie_de_mesure === true
            });
          })
        }, occ ? { occurrence: 'o-' + occ } : {}, marque ? { douleur: true } : {}, marqueSansCoach ? { sans_coach: true } : {}, marqueAutreMachine ? { autre_machine: true } : {}));
      });
      return acc;
    }, []);
  }

  // ROUVRIR une séance terminée pour la corriger (§7 octies.2).
  //
  // ⚠️ ELLE RESTE `terminee`, ET SA FIN NE BOUGE PAS. La repasser `en_cours`
  // la ferait sortir des totaux et du relevé pendant l'édition (§7 quinquies,
  // filtre du chantier 23) : les chiffres de la semaine changeraient sous les
  // yeux, et une app tuée au milieu laisserait la séance invisible dans
  // l'historique jusqu'à ce qu'on pense à la rouvrir. Corriger une séance ne
  // doit pas la faire disparaître.
  function reprendre(session, blocs) {
    if (!session) return null;
    return avecProvenance(normaliserGroupes({
      id: session.id,
      user_id: session.user_id || null,
      debut: session.debut,
      fin: session.fin || null,
      titre: session.titre || null,
      routine_id: session.routine_id || null,
      salle: session.salle || null,
      note: session.note || null,
      // Toute colonne écrite par `ligneSession` se recopie ici : une correction renvoie la ligne entière, une absente l'effacerait en base.
      legende: session.legende || null,
      statut: session.statut || TERMINEE,
      gestes: gestesPropres(session.gestes),
      prevu: Array.isArray(session.prevu) ? session.prevu : null,
      relue_de_la_base: true,
      exercices: exercicesDepuisBlocs(blocs)
    }), session);
  }
  // 24/12/2026 — UNE SÉANCE RELUE DE LA BASE NE SAIT PLUS CE QUI ÉTAIT PRÉVU CE JOUR-LÀ (specs/deltas/2026-12-24-fin-de-seance-machine-prise-et-seance-relue.md).
  // La base ne garde que les séries VALIDÉES : les exercices pas encore faits, les séries à faire, les repos, le lien de chaque exercice avec sa
  // ligne de routine et la routine du départ ne vivent que dans le brouillon du téléphone. Ce qui manque n'a donc pas été retiré par la personne.
  // LE fait, posé par `reprendre` seulement (jamais envoyé : `ligneSession` ne le porte pas) ; ses lecteurs comparent la séance à sa routine
  // (`ecartsRoutine`, la fiche de la routine) et se taisent.
  function relueDeLaBase(seance) { return !!seance && seance.relue_de_la_base === true; }

  // 69 — LA PROVENANCE SUIT LA SÉANCE ROUVERTE. Une séance Hevy corrigée en
  // Édition repartait en `'app'` (`ligneSession` l'écrivait en dur) : trois
  // séances d'août en portent la trace. `source` et `source_ref` sont recopiées
  // de la ligne lue quand elle les porte.
  function avecProvenance(seance, session) {
    var o = Object.assign({}, seance);
    if (session.source !== undefined && session.source !== null) o.source = session.source;
    if (session.source_ref !== undefined) o.source_ref = session.source_ref;
    return o;
  }

  // REFAIRE une séance (§7 octies.3) — ce n'est pas une copie dans l'historique,
  // c'est un DÉMARRAGE : une troisième entrée vers la saisie, à côté de la
  // routine et de la séance vide. La structure et les notes reviennent, aucune
  // charge ne revient.
  function refaire(options) {
    var o = options || {};
    return normaliserGroupes({
      id: o.id,
      user_id: o.userId || null,
      debut: o.debut || new Date().toISOString(),
      fin: null,
      titre: o.titre || null,
      // La routine d'origine n'est PAS reprise : refaire une séance, ce n'est
      // pas dérouler la routine, et la question de fin (§6) n'aurait rien de
      // sensé à comparer.
      routine_id: null,
      statut: EN_COURS,
      gestes: [],
      exercices: exercicesDepuisBlocs(o.blocs, { vider: true, idSerie: o.idSerie })
    });
  }

  // ⚠️ UNE CHAÎNE EST UN IDENTIFIANT VALIDE (chantier 33). Ce contrat
  // n'acceptait qu'une FONCTION et rendait `null` pour tout le reste :
  // `ajouterSerie` et `ajouterExercice` lui passaient `uuid()`, donc une
  // chaîne, donc toute série ajoutée À LA MAIN naissait sans identité. Elle
  // partait ensuite en base où `sets.id` est uuid NOT NULL — 23502, que la
  // file classe DÉFINITIF — et l'entrée se bloquait avec toute la file
  // derrière elle. Corriger les deux appelants aurait laissé la mine armée
  // pour le prochain : c'est le contrat qui était faux.
  // ⚠️ `reps_visees` ET `charge_cible_kg` SONT DES INTENTIONS, PAS DES
  // OBSERVATIONS (chantiers 43 et 44). Elles viennent de `routine_sets` et
  // servent au FANTÔME ; elles n'ont aucune colonne dans `sets` et
  // `COLONNES_SET` ne les laisse donc pas partir. Elles sont LUES — c'est
  // l'inverse exact du champ écrit que personne ne relit.
  function serieVide(idSerie) {
    return Object.assign({
      id: typeof idSerie === 'function' ? idSerie() : (idSerie || null),
      type_serie: 'travail'
    }, mesuresDe(null), {
      rpe: null, ressenti: null, note: null,
      // 132 — le nom de l'élastique (une série notée par nom) : vide à la naissance.
      elastique: null,
      validee_a: null, repos_s: null, reps_visees: null, charge_cible_kg: null,
      // ECRAN-SAISIE §7 septendecies.3 (54-1) — la durée et la distance d'un
      // cardio de routine : des INTENTIONS, comme `reps_visees`, lues par le
      // fantôme et jamais écrites (`COLONNES_SET` ne les connaît pas).
      duree_cible_s: null, distance_cible_m: null
    });
  }

  function sansIdentifiant(serie) { return !serie || !serie.id; }

  // ⚠️ UN CACHE ÉCRIT PAR LA VERSION D'AVANT NE PORTE PAS `source` (ch. 34).
  // Rouvrir une telle séance en correction la ferait passer pour absente de la
  // base — c'est le défaut qu'on vient de corriger, rejoué depuis le disque.
  // Pur et exporté : c'est `app.js` qui décide quoi en faire, mais c'est ici
  // que la règle est éprouvable.
  function provenanceIncomplete(series) {
    var liste = series || [];
    return liste.length > 0 && liste.some(function (s) { return !s || s.source === undefined; });
  }

  // ⚠️ DEUX MANQUES, UNE SEULE QUESTION : « ai-je vraiment les séries de cette
  // séance ? » (chantier 47)
  //
  //   · AUCUNE série en cache — la synchronisation initiale ne les a pas encore
  //     apportées. Mesuré en base le 18/09 : 0 séance vide sur 1 235, sorties
  //     comprises. Une séance sans série n'est donc pas un fait, c'est un
  //     MANQUE — et c'est la règle que `THModele.resumerSeance` appelle
  //     `incomplet` depuis le chantier 40 ;
  //   · des séries SANS PROVENANCE — un cache écrit par une version d'avant,
  //     où `source` manque (chantier 34, D1).
  //
  // Les deux rendent une modification DESTRUCTRICE : la séance rouverte est
  // vide, et « Enregistrer » pose `remplacerSeries(id, [])`, ce qui efface en
  // base les séries qu'on n'avait pas encore reçues.
  //
  // ⚠️ ET ELLES SE POSAIENT À UN ENDROIT SUR DEUX. La carte de la liste refusait
  // son menu sur la première (`rendu.js`, `r.incomplet`) ; la garde de
  // `modifierSeance` ne voyait que la seconde — et `provenanceIncomplete([])`
  // rend FAUX, parce qu'elle parle de la provenance de séries qui existent.
  // Une séance dont RIEN n'était arrivé passait donc entre les deux gardes.
  // C'est `CADRAGE-V2` §2 undecies dans sa forme la plus coûteuse : pas du code
  // dupliqué, une règle appliquée à un endroit sur deux.
  //
  // Une seule porte, désormais, et les trois surfaces la franchissent : la
  // carte, le détail, et la garde de la réouverture.
  function seriesIncompletes(series) {
    var liste = series || [];
    return liste.length === 0 || provenanceIncomplete(liste);
  }

  // ⚠️ AUCUNE SÉRIE NE DOIT EXISTER SANS IDENTIFIANT (chantier 33).
  //
  // On SÈME plutôt que de refuser : la série est déjà faite, et du travail fait
  // est irrécupérable. Refuser ici perdrait ce qu'on essaie de sauver.
  //
  // Rend la séance INCHANGÉE, à l'identité près, quand rien ne manque : l'appel
  // est donc gratuit sur le chemin normal, et sûr à répéter. C'est ce qui
  // permet de l'appeler depuis la sauvegarde, par où passe chaque geste.
  function semerIdentifiants(seance, idSerie) {
    if (!seance || !seance.exercices) return seance;
    var change = false;
    var exos = seance.exercices.map(function (exo) {
      if (!exo || !exo.series || !exo.series.some(sansIdentifiant)) return exo;
      change = true;
      var neuf = copie(exo);
      neuf.series = exo.series.map(function (serie) {
        if (!sansIdentifiant(serie)) return serie;
        return Object.assign({}, serie, { id: serieVide(idSerie).id });
      });
      return neuf;
    });
    return change ? avecExercices(seance, exos) : seance;
  }

  // Un texte saisi, ou rien. `''` n'est PAS une valeur : une note vide est une
  // absence de note, et `sessions_salle_non_vide` (CHECK, 1 à 60 caractères)
  // refuserait la chaîne vide — la séance ne monterait alors plus jamais.
  function texteOuNul(v, max) {
    if (v === null || v === undefined) return null;
    var t = String(v).trim();
    if (!t) return null;
    // ⚠️ ON TRONQUE PLUTÔT QUE DE REFUSER. Un dépassement de borne remonte en
    // 23514, que la file classe DÉFINITIVE : la séance serait perdue pour une
    // salle trop longue. Perdre trois caractères vaut mieux que perdre la
    // séance — et le champ porte déjà un `maxlength` qui rend le cas théorique.
    return max ? racine.THModele.couperTexte(t, max) : t;
  }

  // ── Structure ───────────────────────────────────────────────────────────
  // ⚠️ L'INTENTION VA SUR LA LIGNE, PLUS SUR L'EXERCICE (chantier 43). Le
  // fantôme lit `reps_visees` de SA série : la poser sur l'exercice la
  // rendrait invisible, c'est-à-dire un champ écrit que personne ne relit.
  // §9.13 (49-C) — `options.series` : le nombre de séries de travail posées
  // d'emblée (`THPlan.seriesDeDepart`), une par défaut. ⚠️ Plus d'une série demande
  // un `idSerie` FONCTION : une chaîne ne fait qu'un identifiant, et deux
  // séries qui le partageraient heurteraient `sets_pkey`.
  function seriesInitiales(idSerie, o) {
    var nb = Number(o.series);
    if (!isFinite(nb) || nb < 1 || Math.floor(nb) !== nb) nb = 1;
    if (typeof idSerie !== 'function') nb = 1;
    var series = [];
    for (var i = 0; i < nb; i++) {
      var s = serieVide(idSerie);
      if (o.reps_visees !== undefined) s.reps_visees = o.reps_visees;
      series.push(s);
    }
    return series;
  }

  function ajouterExercice(seance, slug, idSerie, options) {
    var o = options || {};
    var exos = seance.exercices.concat([{
      exercise_slug: slug,
      routine_exercise_id: null,
      repos_cible_s: o.repos_cible_s === undefined ? null : o.repos_cible_s,
      note: texteOuNul(o.note),
      // Un exercice ajouté en séance est un bloc d'un seul : on ne groupe pas
      // ici (§5 du chantier 27).
      groupe_superset: null,
      series: seriesInitiales(idSerie, o)
    }]);
    return avecExercices(seance, exos);
  }

  // « + Série » — la nouvelle série de travail se place APRÈS LA DERNIÈRE
  // SÉRIE DE TRAVAIL, avant les dégressives qui terminent l'exercice,
  // tant qu'aucune n'est faite (consolidation 4/7) : une
  // dégressive se fait sur la dernière série de travail, une série ajoutée
  // ensuite ne doit pas la laisser au milieu. Sans dégressive en attente en
  // fin d'exercice, la série s'ajoute à la fin, comme avant.
  function placeDeLaSerie(series) {
    var i = series.length;
    while (i > 0 && series[i - 1] && series[i - 1].type_serie === 'degressive') {
      // Une dégressive déjà faite : la séquence est entamée, on ajoute à la fin.
      if (series[i - 1].validee_a) return series.length;
      i--;
    }
    if (i === series.length) return i;
    for (var j = i - 1; j >= 0; j--) {
      if (series[j] && estTravail(series[j])) return i;
    }
    return series.length;
  }

  function ajouterSerie(seance, iExo, idSerie) {
    var exos = seance.exercices.slice();
    var exo = copie(exos[iExo]);
    var place = placeDeLaSerie(exo.series);
    exo.series = exo.series.slice(0, place).concat([serieVide(idSerie)], exo.series.slice(place));
    exos[iExo] = exo;
    return avecExercices(seance, exos);
  }

  // MOTEUR §14 (111) — « Ajouter une dégressive » : la dégressive proposée par
  // le coach, une ligne typée dégressive APRÈS les séries de l'exercice (elle
  // suit la dernière série de travail) ; charge et reps vides : le plan la
  // remplit (§9.15.3). Jamais écrite dans une série existante.
  function ajouterDegressive(seance, iExo, idSerie) {
    var exos = seance.exercices.slice();
    var exo = copie(exos[iExo]);
    var s = serieVide(idSerie);
    s.type_serie = 'degressive';
    exo.series = exo.series.concat([s]);
    exos[iExo] = exo;
    return avecExercices(seance, exos);
  }

  // MOTEUR §9.15.2 (49-U10) — « Ajouter » : les chauffes proposées par le
  // coach, typées échauffement, AU-DESSUS des séries de travail (avant la
  // première ; en tête s'il n'y en a pas). Une ligne par marche, avec ses reps
  // visées ; la charge reste vide : le plan la remplit, comme pour une routine.
  // `lignes` : `[[charge, reps]]`, la proposition telle que le plan la porte.
  function insererChauffes(seance, iExo, lignes, idSerie, apres) {
    var exos = seance.exercices.slice();
    var exo = copie(exos[iExo]);
    var series = exo.series.slice();
    var a = 0;
    while (a < series.length && !estTravail(series[a])) a++;
    if (a === series.length) a = 0;
    // 193-4 — la suite d'une semaine de mesure (`apres` : « test ») : juste après la dernière ligne que le test a posée.
    if (apres === 'test') {
      var dernier = -1;
      series.forEach(function (q, j) { if (q && q.test_pose === true) dernier = j; });
      if (dernier >= 0) a = dernier + 1;
    }
    if (apres === 'fin') a = series.length;   // « Je tente mon max » : après tout ce qui est déjà fait
    // 26/12/2026 — « Série d'approche » après une série ratée (`apres` : « reste ») : juste avant la prochaine série de travail pas faite.
    if (apres === 'reste') {
      var suivante = series.findIndex(function (q) { return q && estTravail(q) && !partEnBase(q); });
      if (suivante >= 0) a = suivante;
    }
    var neuves = (lignes || []).map(function (q) {
      var s = serieVide(idSerie);
      s.type_serie = 'echauffement';
      s.reps_visees = q && q[1] !== undefined ? q[1] : null;
      // 193-4 (MOTEUR §9.32) — une ligne de la semaine de mesure porte sa charge, son type et sa marque (`test_pose`, pour « Annuler »).
      if (q && q.test === true) {
        s.type_serie = q.type || 'echauffement';
        s.test_pose = true;
        if (q[0] !== null && q[0] !== undefined) { s.charge_kg = q[0]; s.test_kg = q[0]; }
        // 21/11/2026 (I253) — la série de mesure (mode « série ») : LA marque, posée par ce seul geste. Ni réserve, ni place.
        if (q.mesure === true) s.serie_de_mesure = true;   // (le plan ne la pose que sur la ligne de travail ; le prédicat relit le type)
      }
      return s;
    });
    exo.series = series.slice(0, a).concat(neuves, series.slice(a));
    exos[iExo] = exo;
    return avecExercices(seance, exos);
  }

  // 194-1 (MOTEUR §9.31) — « AJOUTER » LE BLOC DE MOBILITÉ : les exercices du bloc, chacun avec ses séries VIDES (la durée est une
  // proposition du plan, jamais écrite dans une série), à la fin de la séance ou, pour la préparation, avant le premier exercice. Le
  // geste seul écrit ; la note de l'exercice porte la consigne. `lignes` : `[{ slug, series }]`.
  function insererMobilite(seance, lignes, idSerie, ou, note) {
    var neufs = (lignes || []).map(function (l) {
      var nb = Math.max(1, Math.min(6, Number(l.series) || 1));
      var series = [];
      for (var i = 0; i < nb; i++) series.push(serieVide(idSerie()));
      return { exercise_slug: l.slug, routine_exercise_id: null, repos_cible_s: null, note: texteOuNul(note, 60),
               groupe_superset: null, series: series };
    });
    var exos = ou === 'avant' ? neufs.concat(seance.exercices) : seance.exercices.concat(neufs);
    return avecExercices(seance, exos);

  }

  // 21/11/2026 (MOTEUR §9.32, I253) — LA PASSERELLE D'UN BROUILLON D'AVANT. Un brouillon posé par une version d'avant la marque porte sa série
  // de mesure sous l'ancienne forme (`test_pose` et `au_max_reserve`), sans `serie_de_mesure` : relu tel quel, le plan reproposerait « Ajouter
  // ces lignes ». À la relecture d'un BROUILLON seulement (`chargerSeanceLocale`), une série VALIDÉE posée par le test et qui porte une
  // réserve de test reçoit la marque. Jamais sur une séance lue de la base : là, `au_max_reserve` est aussi la marque d'un « Au max » de routine.
  function marquerLeBrouillonDAvant(seance) {
    if (!seance || !seance.exercices) return seance;
    var change = false;
    var exos = seance.exercices.map(function (e) {
      if (!e || !e.series) return e;
      var series = e.series.map(function (q) {
        if (!q || q.test_pose !== true || !q.validee_a || q.serie_de_mesure === true) return q;
        if (racine.THModele.lireNombre(q.au_max_reserve) === null) return q;
        change = true;
        return Object.assign({}, q, { serie_de_mesure: true });
      });
      return Object.assign({}, e, { series: series });
    });
    return change ? Object.assign({}, seance, { exercices: exos }) : seance;
  }

  // 193-4 — « Annuler » la semaine de mesure dans la séance : retire les lignes que le test a posées et que personne n'a validées.
  function retirerLignesDeTest(seance, iExo) {
    var exos = seance.exercices.slice();
    var exo = copie(exos[iExo]);
    exo.series = (exo.series || []).filter(function (q) { return !(q && q.test_pose === true && !q.validee_a); });
    exos[iExo] = exo;
    return avecExercices(seance, exos);
  }

  // 237 — « Annuler » l'ajout automatique : les chauffes de l'exercice qui ne sont pas faites partent ; une série validée n'est jamais touchée.
  function retirerChauffesNonFaites(seance, iExo) {
    var exos = seance.exercices.slice();
    var exo = copie(exos[iExo]);
    exo.series = (exo.series || []).filter(function (q) { return !(q && typeDe(q) === 'echauffement' && !q.validee_a); });
    exos[iExo] = exo;
    return avecExercices(seance, exos);
  }

  function retirerSerie(seance, iExo, iSerie) {
    var exos = seance.exercices.slice();
    var exo = copie(exos[iExo]);
    exo.series = exo.series.slice();
    exo.series.splice(iSerie, 1);
    exos[iExo] = exo;
    return avecExercices(seance, exos);
  }

  // 23/12/2026 — LES LIGNES QUE LA SEMAINE ALLÉGÉE RETIRE (`Plan.lignesARetirer`) se gardent sur l'exercice (`allegees`, dans le brouillon seulement, avec leur
  // place) : si la personne répond « Continuer » à la carte de la décharge, elles reviennent telles quelles. Une série ajoutée ou faite entre-temps ne bouge pas.
  // 24/12/2026 — `place` est un RANG hors échauffements (`indiceDuRang`) : les chauffes posées après l'allègement ne décalent plus rien (la grosse série passait derrière ses séries plus légères).
  function horsEchauffement(sr) { return typeDe(sr) !== 'echauffement'; }
  function indiceDuRang(series, rang) {
    var vues = 0;
    for (var i = 0; i < series.length; i++) if (horsEchauffement(series[i])) { if (vues === rang) return i; vues += 1; }
    return series.length;
  }
  function allegerSeries(seance, aRetirer) {
    return (aRetirer || []).reduce(function (s, r) {
      var serie = s.exercices[r.iExo].series[r.iSerie];
      var apres = retirerSerie(s, r.iExo, r.iSerie);
      var exo = apres.exercices[r.iExo];
      exo.allegees = [{ place: s.exercices[r.iExo].series.slice(0, r.iSerie).filter(horsEchauffement).length, serie: serie }].concat(exo.allegees || []);
      return apres;
    }, seance);
  }
  function rendreSeriesAllegees(seance) {
    var exos = ((seance && seance.exercices) || []).map(function (e) {
      if (!e || !(e.allegees || []).length) return e;
      var exo = copie(e);
      exo.series = exo.series.slice();
      // La dernière retirée était la plus haute de la liste (de bas en haut) : remises dans l'ordre inverse, chacune retrouve sa place.
      e.allegees.forEach(function (a) { exo.series.splice(indiceDuRang(exo.series, a.place), 0, a.serie); });
      delete exo.allegees;
      return exo;
    });
    return avecExercices(seance, exos);
  }

  // 122 (le défaut trouvé au 115 ; MOTEUR §9.13 bis, I8 : « un rang figé n'est jamais repris ») — LE RANG QU'UNE
  // SÉRIE FAITE QUITTE. Supprimée, ou passée de travail à un autre type, une série validée laisse son pari, non
  // observé (§9.11) ; son rang, lui, n'appartient plus à aucune série — et la couverture le redonnait à la suivante :
  // un nouveau pari du même rang et de la même révision a le MÊME identifiant (`Moteur.idDePrediction`), il ne
  // s'écrivait pas, et la série nouvelle observait l'ancien pari (une ligne « test » jugée par un pari « ligne »).
  // L'exercice retient ces rangs (`rangsQuittes`, sur l'appareil seulement : une série de la séance en cours) ; la
  // couverture ne les redonne plus. `rendreRang` : « Annuler » remet la série, son rang lui revient.
  function quitterRang(seance, iExo, rang) {
    var r = Number(rang);
    if (!isFinite(r) || r < 1 || Math.floor(r) !== r || !seance.exercices[iExo]) return seance;
    var exos = seance.exercices.slice();
    var exo = copie(exos[iExo]);
    var l = (exo.rangsQuittes || []).slice();
    if (l.indexOf(r) < 0) l.push(r);
    exo.rangsQuittes = l.sort(function (a, b) { return a - b; });
    exos[iExo] = exo;
    return avecExercices(seance, exos);
  }
  function rendreRang(seance, iExo, rang) {
    var r = Number(rang);
    var exo0 = seance.exercices[iExo];
    if (!exo0 || !exo0.rangsQuittes || exo0.rangsQuittes.indexOf(r) < 0) return seance;
    var exos = seance.exercices.slice();
    var exo = copie(exo0);
    exo.rangsQuittes = exo.rangsQuittes.filter(function (x) { return x !== r; });
    exos[iExo] = exo;
    return avecExercices(seance, exos);
  }

  // 115 (audit du 16/10/2026, E2 ; décision d'Aurélien D10) — L'INVERSE EXACT DE `retirerSerie`. « Annuler »,
  // après un glissement qui a retiré une série faite, la remet ENTIÈRE à sa place : le même objet (identifiant,
  // charge, reps, type, effort, `validee_a`, `source`), au même indice, donc au même rang de sortie. Rien n'est
  // recalculé ; l'appelant vérifie que l'exercice n'a pas bougé entre-temps.
  function remettreSerie(seance, iExo, iSerie, serie) {
    var exos = seance.exercices.slice();
    var exo = copie(exos[iExo]);
    var series = exo.series.slice();
    var place = Math.max(0, Math.min(iSerie, series.length));
    exo.series = series.slice(0, place).concat([serie], series.slice(place));
    exos[iExo] = exo;
    return avecExercices(seance, exos);
  }

  // ══ LA DÉVIATION — ÉDITION DE LISTE, PAS CALCUL (§5.1) ═══════════════════
  //
  // « Le moteur ne sait même pas qu'il y a eu déviation. » Tout ce qui suit
  // déplace, groupe et remplace des entrées d'un tableau ; rien n'y calcule,
  // rien n'y suppose, et aucune de ces fonctions ne connaît la notion de bloc.
  // Les indices de bloc arrivent de l'appelant (`THModele.blocsDeSeance`) —
  // même règle que `avancerTours`, et c'est ce qui garde ce module pur.
  //
  // ⚠️ UN SUPERSET EST UNE SUITE CONTIGUË. `THModele.memeBloc` compare des
  // lignes VOISINES : deux exercices du même groupe séparés par un troisième
  // ne forment plus un bloc. Chaque geste ci-dessous préserve donc la
  // contiguïté, et `normaliserGroupes` la rétablit quoi qu'il arrive.

  // Renumérote les groupes d'après la SEULE chose qui compte : qui est collé à
  // qui. Une suite d'au moins deux exercices de même groupe devient un bloc
  // numéroté ; un exercice isolé perd son groupe (§5.9 — « un superset tombé à
  // un seul exercice cesse d'être un superset »).
  //
  // ⚠️ LES MARQUES DE TOUR PARTENT AVEC. `seance.tours` est indexé par numéro de
  // groupe : renuméroter sans les jeter ferait pointer la marque d'un bloc sur
  // un autre. On les efface, et l'appelant les re-sème depuis l'état courant
  // (`avancerTours`) — le repère se reconstruit tout seul, à un cran près : une
  // dévalidation suivie d'un regroupement perd le point haut. C'est un
  // indicateur, pas une donnée ; le prix est juste.
  function normaliserGroupes(seance) {
    var exos = (seance.exercices || []).slice();
    var n = 0, i = 0;
    while (i < exos.length) {
      var j = i;
      var g = exos[i].groupe_superset;
      while (j + 1 < exos.length && g !== null && g !== undefined &&
             exos[j + 1].groupe_superset === g) j++;
      var neuf = (j > i) ? ++n : null;
      for (var k = i; k <= j; k++) {
        if (exos[k].groupe_superset !== neuf) {
          exos[k] = Object.assign({}, exos[k], { groupe_superset: neuf });
        }
      }
      i = j + 1;
    }
    var s = avecExercices(seance, exos);
    if (s.tours) { s = Object.assign({}, s); delete s.tours; }
    return s;
  }

  // Extrait une tranche d'exercices et la réinsère ailleurs. Toutes les
  // structures du chantier se ramènent à ça.
  function bouger(exos, indices, ou) {
    var pris = indices.map(function (i) { return exos[i]; });
    var reste = exos.filter(function (_, i) { return indices.indexOf(i) < 0; });
    // `ou` est compté dans le tableau D'ORIGINE : on le corrige du nombre
    // d'entrées retirées AVANT lui, sinon un déplacement vers le bas atterrit
    // toujours un cran trop haut.
    var decalage = indices.filter(function (i) { return i < ou; }).length;
    var cible = Math.max(0, Math.min(reste.length, ou - decalage));
    return reste.slice(0, cible).concat(pris, reste.slice(cible));
  }

  // ⚠️ DÉPLACER EXPLICITEMENT EFFACE LA MÉMOIRE DES RANGS LUS (chantier 35, D2).
  //
  // Le chantier 34 garde les rangs d'origine tant qu'ils sont TOUS connus et
  // TOUS distincts — pour qu'une séance importée qu'on n'a fait que rouvrir ne
  // soit pas renumérotée, ce qui aplatirait les 53 supersets entrelacés de la
  // base. Cette garde couvrait trop large : après un déplacement, les rangs
  // d'origine sont toujours tous connus et tous distincts. Ils décrivaient
  // simplement l'ANCIEN ordre — et c'est lui qui repartait en base, intact.
  // Mesuré au banc : « Monter le bloc » bougeait le bloc à l'écran, et la base
  // ne bougeait pas d'un rang.
  //
  // La distinction n'est pas dans les nombres, elle est dans le GESTE :
  // enregistrer sans rien changer ne renumérote rien ; déplacer explicitement
  // s'écrit. Un geste qui change l'ORDRE ou le GROUPEMENT oublie donc les rangs
  // lus — ils ne décrivent plus cette séance — et `rangsDeSortie` renumérote
  // depuis la position, ce qu'il sait déjà faire.
  function oublierRangsOrigine(seance) {
    if (!seance || !seance.exercices) return seance;
    return Object.assign({}, seance, {
      exercices: seance.exercices.map(function (e) {
        return Object.assign({}, e, {
          series: (e.series || []).map(function (s) {
            return Object.assign({}, s, { rang_origine: null });
          })
        });
      })
    });
  }

  // §5.5 — Déplacer agit sur le BLOC entier, jamais sur une de ses branches :
  // sortir un exercice d'un superset est un autre geste (§5.8). L'appelant sait
  // où vont les blocs ; ce module ne fait que réaliser le mouvement. `ou` est
  // l'indice, dans le tableau D'ORIGINE, devant lequel la tranche vient se
  // placer.
  function deplacerVers(seance, indices, ou) {
    var idx = (indices || []).slice().sort(function (a, b) { return a - b; });
    if (!idx.length) return seance;
    return oublierRangsOrigine(
      normaliserGroupes(avecExercices(seance, bouger(seance.exercices, idx, ou))));
  }

  // 233 — DÉPLACER UN EXERCICE, L'EXERCICE ENTIER (ses séries, sa note, son groupe de superset le suivent) : il se pose AVANT ou
  // APRÈS l'exercice `iCible`, dans le même chemin que le bloc (`deplacerVers` : groupes renumérotés, rangs d'origine oubliés).
  // Sans `iCible` valide, ou sur lui-même, la séance est rendue INCHANGÉE. Le coach suit l'exercice (son slug, ses séries), pas
  // sa position : rien ici ne touche à une série.
  function deplacerExercice(seance, iExo, iCible, apres) {
    var n = ((seance && seance.exercices) || []).length;
    if (typeof iExo !== 'number' || typeof iCible !== 'number' || iExo === iCible ||
        iExo < 0 || iCible < 0 || iExo >= n || iCible >= n) return seance;
    var ou = apres ? iCible + 1 : iCible;
    if (ou === iExo || ou === iExo + 1) return seance;           // déjà à cette place
    return deplacerVers(seance, [iExo], ou);
  }

  // ⚠️ RÉORDONNER EN UNE FOIS (§7 vicies, chantier 46). Le mode Réorganiser
  // bouge PLUSIEURS blocs avant d'enregistrer : rejouer une suite de
  // `deplacerVers` reviendrait à recalculer des indices qui ont bougé entre
  // deux, et c'est exactement le genre de décalage d'un cran qui a coûté le
  // commentaire de `bouger`. On pose donc l'ordre voulu d'un seul coup.
  //
  // `tranches` est une liste de TRANCHES d'indices — un bloc par tranche, dans
  // l'ordre voulu. Un superset est une tranche de plusieurs : il se déplace
  // d'un tenant sans que cette fonction ait à le savoir (chantier 28).
  //
  // ⚠️ MÊME SORTIE QUE `deplacerVers` : groupes renumérotés depuis la nouvelle
  // adjacence, rangs d'origine OUBLIÉS (chantier 35, D2). Sans l'oubli, l'ordre
  // affiché changerait et la base garderait l'ancien — le défaut exact que D2 a
  // corrigé.
  //
  // Une tranche inconnue, un indice répété ou un oubli rendent la séance
  // INCHANGÉE : on ne devine pas un ordre partiel, on refuse.
  function reordonnerBlocs(seance, tranches) {
    var exos = (seance && seance.exercices) || [];
    var plat = [];
    (tranches || []).forEach(function (t) {
      (t || []).forEach(function (i) { plat.push(i); });
    });
    if (plat.length !== exos.length) return seance;
    var vus = {};
    for (var k = 0; k < plat.length; k++) {
      var i = plat[k];
      if (typeof i !== 'number' || i < 0 || i >= exos.length || vus[i]) return seance;
      vus[i] = true;
    }
    var neufs = plat.map(function (i) { return exos[i]; });
    return oublierRangsOrigine(normaliserGroupes(avecExercices(seance, neufs)));
  }

  // §5.7 — Grouper est une opération sur une PAIRE de blocs. Le second vient se
  // coller au premier et les deux prennent le même groupe.
  //
  // ⚠️ CE QUI EST DÉJÀ SAISI NE SE PERD PAS. On ne touche qu'à l'ordre et au
  // numéro de groupe : les séries, leurs validations, leurs notes et le repos
  // cible voyagent avec leur exercice, intacts.
  function grouperBlocs(seance, indicesA, indicesB) {
    var a = (indicesA || []).slice().sort(function (x, y) { return x - y; });
    var b = (indicesB || []).slice().sort(function (x, y) { return x - y; });
    if (!a.length || !b.length) return seance;
    if (a.some(function (i) { return b.indexOf(i) >= 0; })) return seance;
    a.concat(b).forEach(function (i) { seance = quitterLaTentative(seance, i); });

    // Un numéro provisoire, unique : `normaliserGroupes` renumérotera derrière.
    var g = 0;
    (seance.exercices || []).forEach(function (e) {
      var v = Number(e.groupe_superset);
      if (isFinite(v) && v > g) g = v;
    });
    g++;

    // 11/12/2026 (décision d'Aurélien, ECRAN-SAISIE §5.7 bis) — LE REPOS SE PREND EN FIN DE TOUR. Seul le DERNIER exercice du
    // nouveau superset (le dernier de B) garde un repos : le plus long des repos réglés du groupe, pour ne rien raccourcir. Les
    // autres n'en ont plus (`null`, « jamais réglé » : le conseil du plan ne vit que sur le dernier membre, ils n'arment donc
    // rien). Chacun garde son repos d'avant dans `repos_avant_groupe` (brouillon de la séance, jamais écrit) : le dégrouper le
    // lui rend. La séance seulement ; la routine ne change qu'à la question de fin, sur « Oui », comme le groupement lui-même.
    var membres = a.concat(b);
    var dernier = b[b.length - 1];
    var plusLong = null;
    membres.forEach(function (i) {
      var r = nombreOuNul(seance.exercices[i] && seance.exercices[i].repos_cible_s);
      if (r !== null && r > 0 && (plusLong === null || r > plusLong)) plusLong = r;
    });
    var exos = seance.exercices.map(function (e, i) {
      if (membres.indexOf(i) < 0) return e;
      var avant = e.repos_cible_s === undefined ? null : e.repos_cible_s;
      var memoire = e.repos_avant_groupe !== undefined ? e.repos_avant_groupe : avant;
      var repos = i === dernier ? (plusLong !== null ? plusLong : avant) : null;
      if (repos === avant) return Object.assign({}, e, { groupe_superset: g });
      return Object.assign({}, e, { groupe_superset: g, repos_cible_s: repos, repos_avant_groupe: memoire,
                                    repos_desactive: i === dernier ? e.repos_desactive : undefined });
    });
    // B se pose juste APRÈS A, dans l'ordre où on les a tapés.
    var apres = a[a.length - 1] + 1;
    return oublierRangsOrigine(
      normaliserGroupes(avecExercices(seance, bouger(exos, b, apres))));
  }

  // Le repos d'avant le groupement (§5.7 bis), rendu à l'exercice qui sort d'un superset.
  function avecSonReposDAvant(e) {
    if (!e || e.repos_avant_groupe === undefined) return e;
    var r = Object.assign({}, e, { repos_cible_s: e.repos_avant_groupe });
    delete r.repos_avant_groupe;
    return r;
  }

  // §5.8 — Dégrouper agit sur UN exercice, jamais sur le bloc entier. Il sort et
  // se place JUSTE APRÈS son bloc d'origine : il ne remonte pas en fin de séance.
  function degrouperExercice(seance, iExo, indicesBloc) {
    var bloc = (indicesBloc || []).slice().sort(function (a, b) { return a - b; });
    if (bloc.indexOf(iExo) < 0 || bloc.length < 2) return seance;
    // §5.7 bis — qui sort retrouve son repos d'avant ; à deux, l'autre aussi (le superset se dissout).
    var exos = seance.exercices.map(function (e, i) {
      if (i === iExo) return avecSonReposDAvant(Object.assign({}, e, { groupe_superset: null }));
      return bloc.length <= 2 && bloc.indexOf(i) >= 0 ? avecSonReposDAvant(e) : e;
    });
    // Il ne se dépose derrière son bloc QUE s'il reste un bloc derrière lui.
    // À deux, le superset se dissout en entier (§5.9) : plus rien ne retient
    // l'ordre, et faire passer le sortant derrière l'autre réordonnerait la
    // séance sans que personne l'ait demandé.
    // ⚠️ ET LES RANGS NE S'OUBLIENT QUE S'IL BOUGE VRAIMENT (chantier 35).
    // À deux, le superset se dissout sans que rien ne change de place : la
    // séance n'a pas été réordonnée, donc les rangs lus la décrivent toujours,
    // et les jeter renumérterait une séance que personne n'a déplacée. La
    // campagne de mutations l'a montré — retirer l'oubli ici ne cassait rien,
    // parce que le seul cas testé passait par `grouperBlocs`, qui avait déjà
    // oublié les rangs.
    if (bloc.length <= 2) return normaliserGroupes(avecExercices(seance, exos));
    exos = bouger(exos, [iExo], bloc[bloc.length - 1] + 1);
    return oublierRangsOrigine(normaliserGroupes(avecExercices(seance, exos)));
  }

  // ══ « MACHINE PRISE » (MOTEUR §9.19, chantier 51) ═══════════════════════
  //
  // D'abord « Plus tard » : l'exercice prévu, un peu plus loin. Sinon un frère,
  // avec sa propre consigne. Deux fonctions pures, comme les gestes ci-dessus :
  // elles disent OÙ va le bloc et QUELS frères proposer ; le geste lui-même est
  // `reordonnerBlocs` (déplacer) ou `remplacerExercice` (un frère), déjà là.
  //
  // `blocs` : `[{ id, exercices: [{ slug, travail_valide }] }]`, dans l'ordre
  // de la séance. `travail_valide` : une série de travail du bloc est validée.
  // Rend `{ possible: true, ordre: [id…] }`, ou `{ possible: false, raison }` —
  // « dernier » (rien derrière lui) ou « commencé » (on ne coupe pas un
  // exercice commencé : seul le frère reste).
  //
  // ⚠️ LE BLOC PASSE JUSTE APRÈS LE BLOC SUIVANT, ET C'EST TOUT. Un superset est
  // un bloc : il bouge en entier, sans que cette fonction ait à le savoir. Le
  // geste se répète — deux fois, il recule de deux. La consigne ne change pas :
  // la charge ne dépend pas de la position (mesuré, 2 089 cas), et §12 bis
  // interdit une règle d'ordre sans mesure.
  function plusTard(blocs, i) {
    var liste = blocs || [];
    var bloc = liste[i];
    if (!bloc || i >= liste.length - 1) return { possible: false, raison: 'dernier' };
    var commence = (bloc.exercices || []).some(function (e) { return !!(e && e.travail_valide); });
    if (commence) return { possible: false, raison: 'commencé' };
    var ordre = liste.map(function (b) { return b.id; });
    ordre[i] = liste[i + 1].id;
    ordre[i + 1] = bloc.id;
    return { possible: true, ordre: ordre };
  }

  // Les frères à proposer pour `slug` : même `mouvement` au catalogue
  // (`THModele.freresDe`, la seule lecture de la colonne), lui excepté.
  //
  // `catalogue` : l'index du catalogue (`{ slug: { nom, mouvement } }`).
  // `faits` : `{ slug: fait }`, le dernier chiffre de chaque frère — CE QUE DIT
  // « Dernière séance » sur sa page d'exercice, calculé par l'appelant avec la
  // même fonction (jamais ici : ce module ne lit pas l'historique). Un frère
  // absent de `faits` n'a jamais été fait (« Première fois ici »).
  // `presents` : les slugs déjà dans la séance.
  //
  // L'ORDRE (X08, 18/12/2026) : d'abord ceux qui ne sont pas déjà dans la séance ; parmi eux, ceux que la personne a DÉJÀ mis à la
  // place de cet exercice au moins `CHOISI_AU_MOINS` fois (`choisis`, lu par l'appelant dans `sessions.gestes` : le plus de fois, puis le
  // plus récent), puis ceux qui ont un historique, le plus récent d'abord, puis les autres : ceux que le matériel de la personne n'a pas
  // (`horsMateriel(slug)`, facultatif, 60-1) passant APRÈS les autres, jamais retirés, le muscle étiré (196) puis le nom les départageant. Un frère déjà
  // dans la séance reste proposé, à la fin (`rang`, facultatif : parmi les jamais faits, le matériel que la fiche du but préfère passe d'abord) : il y serait une seconde
  // occurrence, libre (§9.13 bis).
  function freresProposes(slug, catalogue, faits, presents, horsMateriel, choisis, rang) {
    return exercicesProposes(racine.THModele.freresPourRemplacer(catalogue || {}, slug), catalogue, faits, presents, horsMateriel, choisis, rang);
  }

  // MOTEUR §13.6 bis (67A) — AU PLUS 5 EXERCICES DE LA MÊME FAMILLE sous les frères : assez pour trouver une machine
  // libre, pas assez pour noyer les frères (une famille compte jusqu'à 40 abdos). Le catalogue garde le reste
  // (« Chercher dans le catalogue »). Une convention de l'app (C).
  var COUSINS_PROPOSES = 5;

  // L'ORDRE DE PRÉSENTATION d'une liste d'exercices de remplacement — celui des frères (ci-dessus), et, depuis 67A,
  // celui de la même famille (MOTEUR §13.6 bis, `Modele.cousinsDe`) : une seule règle, jamais recopiée.
  // X08 — « déjà mis à la place » : une seule fois, le remplaçant est devenu un exercice FAIT et l'historique le place déjà ; une habitude
  // commence à la deuxième.
  var CHOISI_AU_MOINS = 2;
  // La même lecture dit la phrase : combien de fois la personne a mis `slug` à la place (0 sous le seuil d'une habitude). UNE fonction,
  // lue par l'ordre ci-dessous et par la ligne grise de la feuille (`phraseDeLHabitude`).
  function foisChoisi(choisis, slug) {
    var h = choisis && choisis[slug];
    return h && h.n >= CHOISI_AU_MOINS ? h.n : 0;
  }
  // X08 (pourquoi) — le fait qui a placé le remplaçant en tête, dit tel quel, jamais un conseil ; null sous le seuil.
  function phraseDeLHabitude(n) {
    return n >= CHOISI_AU_MOINS ? 'Tu l\u2019as mis ' + n + ' fois à la place' : null;
  }
  function exercicesProposes(slugs, catalogue, faits, presents, horsMateriel, choisis, rang) {
    var index = catalogue || {};
    var connus = faits || {};
    var habitudes = choisis || {};
    var ici = {};
    (presents || []).forEach(function (s) { ici[s] = true; });
    // 60-1 — LE MATÉRIEL RANGE : un frère que le matériel de la personne n'a
    // pas passe après les autres, jamais retiré. Un frère qu'elle a déjà fait
    // n'est jamais rétrogradé : c'est son historique qui parle. À côté de la
    // liste, pas dedans : la forme `{ slug, fait, deja_dans_la_seance }` est
    // celle des cas de référence (`cas-51-2`).
    var hors = {};
    var liste = (slugs || []).map(function (s) {
      hors[s] = !connus[s] && typeof horsMateriel === 'function' && !!horsMateriel(s);
      return { slug: s, fait: connus[s] || null, deja_dans_la_seance: !!ici[s] };
    });
    var nom = function (s) { return racine.THModele.nommer(index, s); };
    var quand = function (f) { var t = new Date(f.date).getTime(); return isNaN(t) ? -Infinity : t; };
    var fois = function (s) { return foisChoisi(habitudes, s); };
    var dernier = function (s) { var h = habitudes[s]; var t = h && h.dernier ? new Date(h.dernier).getTime() : NaN; return isNaN(t) ? -Infinity : t; };
    return liste.sort(function (a, b) {
      if (a.deja_dans_la_seance !== b.deja_dans_la_seance) return a.deja_dans_la_seance ? 1 : -1;
      // X08 — ce que la personne met d'habitude à la place de cet exercice : le plus de fois, puis le plus récent.
      if (fois(a.slug) !== fois(b.slug)) return fois(b.slug) - fois(a.slug);
      if (fois(a.slug) && dernier(a.slug) !== dernier(b.slug)) return dernier(b.slug) - dernier(a.slug);
      if (!a.fait !== !b.fait) return a.fait ? -1 : 1;
      // Deux exercices déjà faits : le plus récent d'abord, c'est le plus probable ; le muscle étiré ne passe plus devant (X08, revient
      // sur 196 pour les seuls exercices faits). Jamais faits : le matériel range, puis le muscle étiré (196), puis le nom.
      if (a.fait && b.fait && quand(a.fait) !== quand(b.fait)) return quand(b.fait) - quand(a.fait);
      if (!a.fait) {
        if (hors[a.slug] !== hors[b.slug]) return hors[a.slug] ? 1 : -1;
        // 23/12/2026 — le rang du coach (`Generateur.rangDuRemplacant`), jamais devant ce que la personne a fait.
        if (typeof rang === 'function' && rang(a.slug) !== rang(b.slug)) return rang(a.slug) - rang(b.slug);
        var ea = racine.THModele.estAccentAllonge(index[a.slug]), eb = racine.THModele.estAccentAllonge(index[b.slug]);
        if (ea !== eb) return ea ? -1 : 1;
      }
      return nom(a.slug).localeCompare(nom(b.slug), 'fr') || (a.slug < b.slug ? -1 : a.slug > b.slug ? 1 : 0);
    });
  }

  // QUI A POSÉ LES CHAUFFES D'UN EXERCICE : le dernier geste fait foi. Rend le geste du coach (`chauffes_auto` : d'office ; `chauffes_ajoutees` : sur
  // « Ajouter » ou « + Chauffe »), ou `null` (la personne, sa routine, ou « Annuler »). UNE lecture, pour le plan et pour « Remplacer ».
  function gesteDesChauffes(gestes, slug) {
    var pose = null;
    (Array.isArray(gestes) ? gestes : []).forEach(function (g) {
      if (!g || g.slug !== slug) return;
      if (g.geste === 'chauffes_auto' || g.geste === 'chauffes_ajoutees') pose = g;
      else if (g.geste === 'chauffes_annulees') pose = null;
    });
    return pose;
  }
  // 26/12/2026 — UN JOUR QUI NE DIT RIEN D'UNE HABITUDE, lu sur les gestes de la séance entière : écourté (« J'ai peu de temps », « Je manque de temps ») ou de reprise
  // (le coach a retiré des séries), même si le geste vient après. LA seule lecture (la marque, le plan du jour, la routine).
  function jourHorsHabitude(gestes) {
    return (Array.isArray(gestes) ? gestes : []).some(function (g) { return !!g && (g.geste === 'raccourci' || g.geste === 'reprise_series'); });
  }
  // 26/12/2026 — CE QU'UNE SÉANCE DIT DES CHAUFFES D'UN EXERCICE, une seule marque : le dernier geste clair (`null` : rien). `sens` : '+' ajoutée, '-' refusée ou
  // enlevée, '=' posée d'office et laissée, 'acquis' posée d'office avant le 26/12/2026 (l'habitude d'alors, gardée), '0' « Me la reproposer ». Annuler sa propre demande, ou son refus, efface ce geste-là. `routine` : c'était une ligne de sa
  // routine (l'habitude des routines, `Equilibres`). LA seule lecture (le plan pour aujourd'hui, `faits` pour les séances d'avant).
  function marqueDesChauffes(gestes, slug) {
    var pile = [], jourNeutre = jourHorsHabitude(gestes);
    var retirer = function (sens) { if (pile.length && pile[pile.length - 1].sens === sens) pile.pop(); };
    (Array.isArray(gestes) ? gestes : []).forEach(function (g) {
      if (!g || g.slug !== slug || GESTES_CHAUFFES.indexOf(g.geste) < 0) return;
      // Avant le 26/12/2026, la place ne s'écrivait pas : « Ajouter » n'existait qu'au premier exercice du muscle ; les autres gestes ne disent pas la leur.
      var place = g.place || (g.geste === 'chauffes_ajoutees' ? 'premier' : null);
      var poser = function (sens, routine) { pile.push({ sens: sens, place: place, neutre: jourNeutre || g.neutre === true || place === null, routine: routine === true, ancien: !g.place }); };
      if (g.geste === 'chauffes_ajoutees' || g.geste === 'chauffe_plus') poser('+');
      else if (g.geste === 'chauffes_auto') {
        if (g.place || g.programme === true) poser('=');
        else pile.push({ sens: 'acquis', place: 'premier', neutre: false, routine: false });
      }
      else if (g.geste === 'chauffes_refusees') poser('-');
      else if (g.geste === 'chauffes_remises') poser('0');
      else if (g.geste === 'chauffes_annulees') {
        if (g.du_coach === true) poser('-');
        else if (pile.length && pile[pile.length - 1].sens === 'acquis') pile[pile.length - 1].sens = '0';
        else retirer('+');
      }
      else if (g.geste === 'chauffe_retiree') { if (g.de === 'personne') retirer('+'); else poser('-', g.de === 'routine'); }
      else if (g.geste === 'chauffes_silence_annule') retirer('-');
    });
    return pile.length ? pile[pile.length - 1] : null;
  }
  // 26/12/2026 — CE QU'UNE SÉANCE DIT DE LA MOBILITÉ, `{ sens, refusee, neutre }` ou `null`. `refusee` : « Non merci » aujourd'hui, elle ne se repropose pas dans cette
  // séance. `sens` : '-' refusée ; '0' ajoutée, avant ou après la séance (un oui fait repartir le compte, même si l'autre bloc est refusé). « Annuler » retire le dernier refus.
  function marqueDeLaMobilite(gestes) {
    var refus = [], oui = false, cle = racine.THMoteur.MOBILITE_REFUS_CLE;
    (Array.isArray(gestes) ? gestes : []).forEach(function (g) {
      if (!g) return;
      if (g.geste === 'mobilite_refusee') refus.push(g);
      else if (g.geste === 'mobilite_ajoutee') oui = true;
      else if (g.geste === 'chauffes_silence_annule' && g.slug === cle) refus.pop();
    });
    if (!refus.length && !oui) return null;
    return { sens: oui ? '0' : '-', refusee: refus.length > 0, neutre: !oui && (jourHorsHabitude(gestes) || refus[refus.length - 1].neutre === true) };
  }
  // La dernière ligne de chauffe pas faite vient d'être supprimée (`avant` : la séance d'avant, `serie` : la ligne) : le geste qui le dit, ou `null` (il en reste une, ou
  // ce n'était pas une chauffe). La place s'y ajoute à l'écriture.
  function gesteDeLaChauffeRetiree(avant, apres, iExo, serie) {
    var exo = ((apres && apres.exercices) || [])[iExo];
    if (!exo || !serie || typeDe(serie) !== 'echauffement' || serie.test_pose === true || partEnBase(serie)) return null;
    if ((exo.series || []).some(function (s) { return s && typeDe(s) === 'echauffement'; })) return null;
    var slug = exo.exercise_slug, pose = gesteDesChauffes(avant.gestes, slug);
    var plus = (avant.gestes || []).some(function (g) { return g && g.geste === 'chauffe_plus' && g.slug === slug && g.serie === serie.id; });
    var de = plus || (pose && pose.geste === 'chauffes_ajoutees') ? 'personne' : pose ? 'coach' : exo.routine_exercise_id ? 'routine' : 'personne';
    return { geste: 'chauffe_retiree', slug: slug, de: de };
  }
  // 23/12/2026 — les chauffes du coach qui restent à faire sur cet exercice, et dont le nombre est toujours le sien : `{ geste, programme }`, ou `null`. Une ligne ajoutée par « + Chauffe » rend le nombre à la personne : rien n'est recalculé.
  function chauffesPoseesParLeCoach(seance, iExo) {
    var exo = ((seance && seance.exercices) || [])[iExo];
    var pose = exo && seance.statut !== TERMINEE ? gesteDesChauffes(seance.gestes, exo.exercise_slug) : null;
    if (!pose) return null;
    var restantes = (exo.series || []).filter(function (s) { return s && typeDe(s) === 'echauffement' && s.test_pose !== true && !partEnBase(s); });
    var enPlus = (seance.gestes || []).some(function (g) {
      return g && g.geste === 'chauffe_plus' && g.slug === exo.exercise_slug && restantes.some(function (s) { return s.id === g.serie; });
    });
    if (!restantes.length || enPlus) return null;
    return { geste: pose.geste, programme: pose.programme === true };
  }

  // ── Remplacer (§5.2) ────────────────────────────────────────────────────
  //
  // « Remplacer est un ajouter suivi d'un sauter, en gardant la position. »
  // Et « sauter » n'existe pas : un exercice sans série validée n'est pas dans
  // la séance enregistrée.
  //
  // D'où la règle, qui tombe du §5.2 sans rien inventer :
  //
  //   · l'ancien N'A RIEN de validé → il n'a jamais eu lieu : il disparaît ;
  //   · l'ancien A des séries validées → elles RESTENT, sous son nom, et ses
  //     lignes vides partent. On ne récrit pas du travail réellement fait sous
  //     un autre exercice : ce serait une donnée fausse, pas un raccourci.
  //
  // Le nouveau hérite du SLOT — repos cible, groupe de superset — et des
  // lignes que l'ancien N'A PAS ENCORE FAITES, avec leurs types (une chauffe non
  // faite reste une chauffe), vides : rien de plus (prérequis d'« adapter »,
  // 04/10/2026). Avant, il recevait autant de lignes que l'ancien en avait,
  // faites et chauffes comprises, toutes en travail : 3 séries faites sur 4,
  // et la séance passait de 4 à 7 lignes. « Faite » se lit comme partout
  // (`partEnBase`, chantier 35) : une série importée est faite sans
  // `validee_a`. Il hérite du reste de rien d'autre. Pas la note (« barre basse » ne veut rien dire
  // sur une presse), pas les reps visées (la routine les prescrivait pour
  // l'ancien mouvement), pas `routine_exercise_id` : ce n'est plus cette ligne
  // de routine.
  // 23/12/2026 — et pas les chauffes que le COACH a posées (`chauffesPoseesParLeCoach`) : elles étaient calculées pour l'ancien mouvement (trois
  // à la barre, une à la machine). L'app pose celles du remplaçant (`chauffesDuRemplacant`). Celles de la personne ou de sa routine passent.
  function remplacerExercice(seance, iExo, slug, idSerie, zonePlan, repsVisees) {
    seance = quitterLaTentative(seance, iExo);
    var ancien = (seance.exercices || [])[iExo];
    if (!ancien || !slug) return seance;
    var faites = (ancien.series || []).filter(function (s) { return partEnBase(s); });
    var duCoach = chauffesPoseesParLeCoach(seance, iExo) !== null;
    var restantes = (ancien.series || []).filter(function (s) { return !partEnBase(s) && !(duCoach && typeDe(s) === 'echauffement'); });
    var neuf = {
      exercise_slug: slug,
      routine_exercise_id: null,
      // 23/12/2026 (SEQ-5) — LA LIGNE DE ROUTINE DONT IL TIENT LA PLACE, quand l'ancien disparaît (rien de fait) : ce n'est plus cette ligne
      // (note, reps visées : `routine_exercise_id` reste vide), mais c'est SA place. Un remplaçant remplacé la transmet (A, puis B, puis C).
      // Lu par la coupe seulement (`appliquerLeRaccourci`) : un remplaçant retiré par « Je manque de temps » ne fait pas retirer la ligne.
      place_de: faites.length ? null : ligneTenue(ancien),
      // 15/12/2026 — la zone que le MOTEUR pose au remplaçant (`Moteur.zoneDuRemplacant`) ; absente : Automatique, comme avant.
      zone_plan: zoneDePlanValide(zonePlan),
      repos_cible_s: ancien.repos_cible_s === undefined ? null : ancien.repos_cible_s,
      note: null,
      groupe_superset: ancien.groupe_superset === undefined ? null : ancien.groupe_superset,
      series: []
    };
    restantes.forEach(function (s) {
      var ligne = serieVide(idSerie);
      ligne.type_serie = s.type_serie || 'travail';
      // 16/12/2026 — la visée du remplaçant (le bas de sa zone, posée par l'app) : sans elle, la case reps d'un recul reste vide et le calage part à 10.
      if (ligne.type_serie !== 'echauffement' && Number.isInteger(repsVisees) && repsVisees >= 1) ligne.reps_visees = repsVisees;
      neuf.series.push(ligne);
    });
    // Un exercice sans ligne ne se saisit pas : tout était fait, il en reçoit une.
    if (!neuf.series.length) neuf.series.push(serieVide(idSerie));

    var exos = seance.exercices.slice();
    if (faites.length) {
      exos[iExo] = Object.assign({}, ancien, { series: faites });
      exos.splice(iExo + 1, 0, neuf);
    } else {
      exos[iExo] = neuf;
    }
    return normaliserGroupes(avecExercices(seance, exos));
  }
  // « Annuler » un « Remplacer » sans série faite : l'exercice `ancien` reprend sa place tel qu'il était, et le geste noté part avec lui (il n'a pas eu lieu : ni la fin de séance,
  // ni l'habitude de « Remplacer » ne doivent le lire).
  function defaireLeRemplacement(seance, iExo, ancien) {
    var exos = seance.exercices.slice(), vers = exos[iExo].exercise_slug, dernier = -1;
    var gestes = gestesPropres(seance.gestes);
    gestes.forEach(function (g, i) { if (g.geste === 'remplacement' && g.slug === ancien.exercise_slug && g.vers === vers) dernier = i; });
    exos[iExo] = ancien;
    return normaliserGroupes(avecExercices(Object.assign({}, seance, { gestes: gestes.filter(function (g, i) { return i !== dernier && !(GESTES_BARRE.indexOf(g.geste) >= 0 && g.slug === ancien.exercise_slug && g.vers === vers); }) }), exos));
  }
  // La ligne de routine qu'un exercice de la séance occupe : la sienne, sinon celle dont il tient la place (`place_de`) ; `null` : hors routine.
  function ligneTenue(exo) {
    var id = exo ? exo.routine_exercise_id : null;
    if (id !== null && id !== undefined) return id;
    return exo && exo.place_de !== null && exo.place_de !== undefined ? exo.place_de : null;
  }
  // ARRIVÉ PAR UN GESTE (« Remplacer », « Machine prise », la reprise d'une figure, « Essayer la marche ») : `remplacerExercice` pose toujours `place_de`, même nul ;
  // « Ajouter » ne le pose jamais. Un brouillon d'avant cette clé (23/12/2026) ne la porte pas : ses exercices se lisent « ajoutés », la fin propose, la personne décide.
  function arriveParUnGeste(exo) {
    return !!exo && Object.prototype.hasOwnProperty.call(exo, 'place_de');
  }

  // ── 16/11/2026 — ESSAYER LA MARCHE (MOTEUR §9.17 bis, delta du 16/11/2026 ; I220 à I223) ─────────────────────────
  //
  // « Essayer <marche> » : le geste de « Remplacer » (`remplacerExercice` : la marche prend la place, reçoit les séries
  // restantes vides, garde repos et groupe ; les séries faites restent sur le départ), et la marche porte `essai_marche` :
  //   · `depart` : le slug du départ ; `origine` : une COPIE de l'objet du départ tel qu'il était (ligne de routine, note,
  //     zones, séries) — « Annuler » le remet tel quel ; `bas` : le bas de la zone de la ligne (le seuil de tenue) ;
  //   · `repli` : `null`, puis `continuer` ou `remis` (une seule proposition de repli).
  // La marque vit dans le brouillon seulement (la séance en base n'a pas de colonne pour elle) ; elle fait taire la question
  // de fin « mettre à jour la routine » sur ce remplacement (`ecartsRoutine`) : seule la carte de fin en parle.
  function essayerMarche(seance, iExo, slug, idSerie, info) {
    var ancien = (seance && seance.exercices || [])[iExo];
    if (!ancien || !slug || ancien.essai_marche) return seance;
    seance = quitterLaTentative(seance, iExo); ancien = seance.exercices[iExo];
    var o = info || {};
    var origine = racine.THModele.copieProfonde(ancien);
    var avecFaites = (ancien.series || []).some(function (q) { return partEnBase(q); });
    var apres = remplacerExercice(seance, iExo, slug, idSerie);
    var iM = avecFaites ? iExo + 1 : iExo;
    var exos = apres.exercices.slice();
    if (!exos[iM] || exos[iM].exercise_slug !== slug) return seance;
    exos[iM] = Object.assign({}, exos[iM], { essai_marche: {
      depart: ancien.exercise_slug, nomDepart: typeof o.nomDepart === 'string' && o.nomDepart ? o.nomDepart : null,
      origine: origine, bas: typeof o.bas === 'number' ? o.bas : null, repli: null } });
    if (o.secondes === true) exos[iM].essai_marche.secondes = true;   // une tenue de force : l'essai se lit en secondes (`THTenues`)
    if (o.lest === true) exos[iM].essai_marche.lest = true;   // 26/12/2026 — le lest accepté sur sa carte : la question de fin seulement, ni « Annuler » ni repli
    // 23/12/2026 — vers une version PLUS FACILE (le départ est à 0 rep) ; `durable` : la fin de séance peut la proposer pour la routine.
    if (o.dessous === true) Object.assign(exos[iM].essai_marche, { dessous: true, durable: o.durable === true });
    return avecExercices(apres, exos);
  }
  // ── 23/12/2026 — FINIR EN VERSION PLUS FACILE (au poids du corps, specs/deltas/2026-12-23-poids-du-corps.md) ─────────
  //
  // `garde` séries de travail restent dans la version dure (les faites comptent) ; les autres, pas encore faites, passent sur `slug`, posé après l'exercice (après son
  // superset). `garde` 0 : `slug` prend la place des séries restantes. Une série faite ne bouge jamais ; rien à déplacer : `SERIES_MARCHE` séries de plus.
  function finirEnPlusFacile(seance, iExo, slug, idSerie, garde) {
    var ancien = ((seance && seance.exercices) || [])[iExo];
    if (!ancien || !slug) return seance;
    if (!(garde > 0)) return remplacerExercice(seance, iExo, slug, idSerie);
    var dures = 0, partent = 0;
    var series = (ancien.series || []).filter(function (q) {
      if (!racine.THModele.estTravail(q)) return true;
      dures++;
      if (dures <= garde || partEnBase(q)) return true;
      partent++;
      return false;
    });
    var exos = seance.exercices.slice();
    exos[iExo] = Object.assign({}, ancien, { series: series });
    var apres = iExo + 1;
    while (ancien.groupe_superset && exos[apres] && exos[apres].groupe_superset === ancien.groupe_superset) apres++;
    return insererExercice(avecExercices(seance, exos), apres, slug, idSerie, { series: partent || racine.THMoteur.SERIES_MARCHE, repos_cible_s: ancien.repos_cible_s });
  }
  // L'index du départ resté dans la séance ; -1 s'il n'y est plus (aucune série faite : la marche a pris toute sa place).
  // 23/12/2026 — le départ se reconnaît à ses séries FAITES (leurs identifiants sont ceux de `origine`, copiée à l'essai),
  // jamais à sa position : « Ajouter après » ou « Plus tard » peuvent glisser un bloc entre lui et la marche, et un autre
  // exercice du même slug juste avant n'est pas le départ.
  function departResteDe(seance, iM) {
    var exos = (seance && seance.exercices) || [];
    var m = exos[iM];
    if (!m || !m.essai_marche) return -1;
    var origine = m.essai_marche.origine;
    var faites = {}, nb = 0;
    ((origine && origine.series) || []).forEach(function (q) {
      if (q && q.id && partEnBase(q)) { faites[q.id] = true; nb++; }
    });
    if (!nb) return -1;
    for (var i = 0; i < exos.length; i++) {
      var e = exos[i];
      if (i === iM || !e || e.essai_marche) continue;
      if ((e.series || []).some(function (q) { return q && faites[q.id]; })) return i;
    }
    return -1;
  }
  // « Annuler » : tant qu'aucune série de la marche n'est faite, le départ revient TEL QUEL (sa ligne de routine, sa note,
  // ses zones, ses lignes vides avec leurs identifiants) ; ses séries faites entre-temps restent les siennes.
  function annulerEssaiMarche(seance, iM) {
    var exos = ((seance && seance.exercices) || []).slice();
    var m = exos[iM];
    if (!m || !m.essai_marche || (m.series || []).some(function (q) { return partEnBase(q); })) return seance;
    var origine = racine.THModele.copieProfonde(m.essai_marche.origine);
    if (!origine) return seance;
    // SEQ-8 — le superset est celui d'AUJOURD'HUI (la marche ou le départ resté) : dégroupé ou renuméroté depuis l'essai, l'ancien
    // numéro recollait le départ à un autre superset.
    var iD = departResteDe(seance, iM);
    origine.groupe_superset = exos[iD >= 0 ? iD : iM].groupe_superset;
    var vides = (origine.series || []).filter(function (q) { return !partEnBase(q); });
    if (iD >= 0) {
      // Le départ reprend ses lignes vides à SA place ; la marche s'en va, où qu'elle soit.
      exos[iD] = Object.assign({}, origine, { series: (exos[iD].series || []).concat(vides) });
      exos.splice(iM, 1);
    } else {
      // Le départ n'est plus là : aucune série n'y était faite, ou la personne l'a supprimé depuis avec les siennes. Seules
      // ses lignes vides reviennent : une série faite puis supprimée ne ressuscite jamais.
      if (vides.length) exos[iM] = Object.assign({}, origine, { series: vides });
      else exos.splice(iM, 1);
    }
    return normaliserGroupes(avecExercices(seance, exos));
  }
  // « Remettre <départ> » (le repli) : la marche garde ses séries faites, ses lignes vides passent au départ — à la suite
  // de ses séries faites s'il est resté dans la séance, sinon le départ revient d'après l'origine (ligne de routine, note,
  // zones), juste après la marche. Aucune série validée n'est touchée.
  function remettreDepartApresMarche(seance, iM, idSerie) {
    var exos = ((seance && seance.exercices) || []).slice();
    var m = exos[iM];
    if (!m || !m.essai_marche || m.essai_marche.repli) return seance;
    var faites = (m.series || []).filter(function (q) { return partEnBase(q); });
    var vides = (m.series || []).filter(function (q) { return !partEnBase(q); }).map(function (q) {
      var l = serieVide(idSerie);
      l.type_serie = q.type_serie || 'travail';
      return l;
    });
    exos[iM] = Object.assign({}, m, { series: faites.length ? faites : m.series,
      essai_marche: Object.assign({}, m.essai_marche, { repli: 'remis' }) });
    if (vides.length) {
      var iD = departResteDe(seance, iM);
      if (iD >= 0) {
        exos[iD] = Object.assign({}, exos[iD], { series: (exos[iD].series || []).concat(vides) });
      } else {
        var origine = racine.THModele.copieProfonde(m.essai_marche.origine) || { exercise_slug: m.essai_marche.depart };
        exos.splice(iM + 1, 0, Object.assign({}, origine, { series: vides }));
      }
    }
    return normaliserGroupes(avecExercices(seance, exos));
  }
  // « Continuer » : la marche reste ; la proposition de repli ne revient pas.
  function continuerMarche(seance, iM) {
    var exos = ((seance && seance.exercices) || []).slice();
    var m = exos[iM];
    if (!m || !m.essai_marche || m.essai_marche.repli) return seance;
    exos[iM] = Object.assign({}, m, { essai_marche: Object.assign({}, m.essai_marche, { repli: 'continuer' }) });
    return avecExercices(seance, exos);
  }
  // Les exercices de la séance tels que la question de fin les compare à la routine : un essai de marche n'est JAMAIS un
  // écart — la marche n'y est pas, et le départ y est à sa place (d'après l'origine) s'il n'est plus dans la séance.
  // Un exercice qui TIENT LA PLACE d'un autre pour ce jour-là (`placesTenuesPourLeJour`) n'est pas un écart non plus : l'exercice de la routine y est à sa
  // place (il se reconnaît à son exercice, F3 ; `place_du_jour` : sa ligne garde son repos et sa note), sauf s'il est aussi dans la séance.
  function exercicesPourLaRoutine(seance) {
    var exos = (seance && seance.exercices) || [];
    var sortie = [];
    var places = placesTenuesPourLeJour(seance);
    var essaiDePriorite = gestesPropres(seance && seance.gestes).some(function (g) { return g.geste === 'essai_priorite'; });
    // 24/12/2026 (relecture) — UNE LIGNE NE SE TIENT QU'UNE FOIS : par son propre exercice, s'il est dans la séance À SA PLACE ; sinon par le premier qui tient sa place
    // pour ce jour-là. « Présent dans la séance » ne suffisait pas : A, dont la machine s'est libérée, peut y tenir la place de B (machine prise A vers X, puis B vers A) ;
    // X tient alors toujours celle de A, et la routine reste A, B. Lu sans cela, X était écarté et la fin disait « A, retiré ».
    // La place qu'un exercice de la séance tient pour ce jour-là : seulement l'exercice ARRIVÉ PAR UN GESTE (la table se lit par ici, jamais par le nom seul). Celui de
    // la routine qui porte le même nom tient sa propre ligne, et celui que la personne a ajouté (« Ajouter ») n'en tient aucune : la fin le dit « ajouté ».
    var placeDe = function (e) {
      if (e.essai_remis) return e.essai_remis;   // la variante essayée, rendue pendant la séance : la routine a déjà repris l'ancien exercice
      return arriveParUnGeste(e) && Object.prototype.hasOwnProperty.call(places, e.exercise_slug) ? places[e.exercise_slug] : null;
    };
    // `depannes` : les exercices dont la place est tenue ce jour-là (par un autre, ou par eux-mêmes une fois revenus : ceux-là se reconnaissent plus bas à leur `origine`).
    var tenues = {}, depannes = {};
    exos.forEach(function (e) {
      if (!e || e.ajout) return;
      var s = e.exercise_slug;
      var p = placeDe(e);
      if (p === null || p === s) tenues[s] = true;
      if (p !== null) depannes[p] = true;
    });
    exos.forEach(function (exo) {
      if (!exo || exo.ajout) return;
      var origine = placeDe(exo);
      // 24/12/2026 (R58-2) — REVENU PAR « AJOUTER » pendant que son dépanneur est encore dans la séance : le même retour que par un geste, sa ligne garde son repos et sa note
      // (l'exercice ajouté n'en porte pas : comparé tel quel, la fin proposait d'effacer le repos de la routine).
      if (origine === null && !exo.routine_exercise_id && exo.essai_rep !== true && !exo.essai_marche && depannes[exo.exercise_slug] === true) { sortie.push(Object.assign({}, exo, { place_du_jour: true })); return; }
      // REVENU à l'exercice d'où la suite de gestes était partie (la machine s'est libérée) : il tient sa propre place, jamais écarté de la liste (un exercice fait dans la
      // séance ne peut pas se lire « retiré »).
      if (origine === exo.exercise_slug) { sortie.push(Object.assign({}, exo, { place_du_jour: true })); return; }
      if (origine) {
        // L'exercice de la routine resté dans la séance À SA PLACE (des séries faites avant la machine prise, « Reprendre ma figure ») tient lui-même sa ligne.
        if (!tenues[origine]) { tenues[origine] = true; sortie.push(Object.assign({}, exo, { exercise_slug: origine, place_du_jour: true })); }
        return;
      }
      // 23/12/2026 — « Essayer une rep » : l'essai n'est un écart avec la routine que si une rep est passée. Celui de « Ta priorité » jamais : sa carte propose la suite.
      if (exo.essai_rep === true && (essaiDePriorite || !(exo.series || []).some(function (q) { return partEnBase(q) && Number(q.reps) >= 1; }))) return;
      // Un lest qui n'a pas deux séries au seuil n'a pas sa propre question : celle de la routine le dit, comme pour tout exercice remplacé.
      if (!exo.essai_marche || (exo.essai_marche.lest === true && !racine.THMoteur.versionGardable({ series: (exo.series || []).filter(partEnBase), bas: exo.essai_marche.bas }))) { sortie.push(exo); return; }
      var dep = exo.essai_marche.depart;
      var present = exos.some(function (e) { return e && e !== exo && !e.essai_marche && e.exercise_slug === dep; });
      if (!present && exo.essai_marche.origine) sortie.push(exo.essai_marche.origine);
    });
    return sortie;
  }
  // 24/12/2026 — LES PLACES TENUES POUR CE JOUR-LÀ, lues sur les gestes : `{ exercice de la séance : exercice dont il tient la place }`.
  //   · la marche d'en dessous d'une figure en reprise (`reprise_figure`, `de`) ;
  //   · le dépanneur de « Machine prise » (`machine_prise`, `vers`) : la machine était prise, la routine n'a pas changé d'avis ;
  //   · et ce qui en DESCEND : un dépanneur remplacé à son tour (« Remplacer », une autre machine prise) reste un dépannage.
  // Un vrai « Remplacer » d'un exercice de la routine n'y est pas : la question de fin le propose. Les gestes se lisent dans l'ordre où ils ont été notés.
  // (La fiche de la routine suit les mêmes gestes dans l'autre sens, `routineEtSeance` : elle montre toute suite, du jour ou non.)
  // 24/12/2026 (relecture, NEC-1) — UN RETOUR FERME LA SUITE. La machine se libère, la personne reprend son exercice (« Machine prise » ou « Remplacer », de B vers A) : la
  // table écrivait « A tient la place de A », et A, trouvé dans la séance, n'était plus comparé à rien : la fin disait « A, retiré », et « Modifier ma routine »
  // l'effaçait. Chaque suite de gestes garde donc son point de départ (`racines`) : revenir à lui, par un geste ou par l'autre, rend l'exercice à lui-même
  // (`places[A] === A` : il tient sa propre place, sa ligne garde son repos et sa note). Un geste qui REPART d'un exercice revenu repart de zéro.
  function placesTenuesPourLeJour(seance) {
    var places = {}, racines = {};
    var lu = function (table, slug) { return Object.prototype.hasOwnProperty.call(table, slug) ? table[slug] : null; };
    // La reprise d'une figure se pose à la création de la séance, avant tout geste de la personne.
    figuresRemplaceesPourLaReprise(seance).forEach(function (f) { places[f.slug] = f.de; racines[f.slug] = f.de; });
    // RESTÉS : les exercices arrivés par un geste et encore dans la séance. Les gestes ne disent pas si l'exercice quitté a disparu (rien de fait) ou s'il est resté
    // (des séries faites) : la séance le dit. Un exercice resté l'est depuis le DERNIER geste qui l'a fait arriver (`arrivee`) ; avant, c'était une autre venue, repartie.
    // (`arrivee` ne voit que ces deux gestes : un exercice parti, puis revenu par un autre chemin (un essai de marche, le plafond) garde la lecture de sa venue d'avant,
    // comme avant le 24/12.)
    var restes = {}, arrivee = {};
    ((seance && seance.exercices) || []).forEach(function (e) { if (arriveParUnGeste(e)) restes[e.exercise_slug] = true; });
    var gestes = gestesPropres(seance && seance.gestes).filter(function (g) {
      return g.vers && g.vers !== g.slug && (g.geste === 'machine_prise' || g.geste === 'remplacement');
    });
    gestes.forEach(function (g, i) { arrivee[g.vers] = i; });
    gestes.forEach(function (g, i) {
      var racine = lu(racines, g.slug) || g.slug;
      // La place que tenait l'exercice quitté ; un exercice qui tient la sienne n'en tient pas pour un autre.
      var tenait = lu(places, g.slug) === g.slug ? null : lu(places, g.slug);
      var tenue = g.geste === 'machine_prise' ? tenait || g.slug : tenait;
      // 24/12/2026 (relecture, R58-2 puis R74-1) — UN EXERCICE QUI A QUITTÉ LA SÉANCE NE TIENT PLUS DE PLACE. S'il y revient par « Ajouter », c'est un exercice que la
      // personne a ajouté, et la fin le dit ; lu « dépanneur » d'après un geste périmé, il était écarté de la comparaison et la fin se taisait. Mais un exercice quitté avec
      // des séries FAITES reste dans la séance (`remplacerExercice`) : il garde sa place, c'est toujours le dépannage de ce jour-là.
      var reste = restes[g.slug] === true && !(lu(arrivee, g.slug) > i);
      if (!reste) {
        delete racines[g.slug];
        delete places[g.slug];
      }
      delete racines[g.vers];
      delete places[g.vers];
      if (g.vers === racine) { places[g.vers] = g.vers; return; }
      racines[g.vers] = racine;
      if (tenue) places[g.vers] = tenue;
    });
    return places;
  }
  // Les exercices que « Machine prise » a touchés ce jour-là (repoussé à « Plus tard », ou dépanné) : leur place dans la séance n'est pas un choix d'ordre.
  function exercicesDeMachinePrise(seance) {
    return gestesPropres(seance && seance.gestes).filter(function (g) { return g.geste === 'machine_prise'; }).map(function (g) { return g.slug; });
  }

  // 26/12/2026 (« Où ça lâche ? ») — L'ESSAI RENDU PENDANT LA SÉANCE : la routine reprend `de` tout de suite. L'exercice `iExo` (la variante avec ses séries faites, ou `de` revenu)
  // tient sa ligne : la fin de séance n'a rien à demander.
  function essaiRemis(seance, iExo, de) {
    var exos = seance.exercices.slice();
    exos[iExo] = Object.assign({}, exos[iExo], { essai_remis: de, routine_exercise_id: null });
    return avecExercices(seance, exos);
  }

  // Ajouter un exercice APRÈS un bloc (§5 bis). L'ajout en fin de séance reste
  // `ajouterExercice` — c'est le même geste, sans position.
  function insererExercice(seance, apres, slug, idSerie, options) {
    var o = options || {};
    var exos = seance.exercices.slice();
    exos.splice(Math.max(0, Math.min(exos.length, apres)), 0, {
      exercise_slug: slug,
      routine_exercise_id: null,
      repos_cible_s: o.repos_cible_s === undefined ? null : o.repos_cible_s,
      note: texteOuNul(o.note),
      groupe_superset: null,
      series: seriesInitiales(idSerie, o)
    });
    return normaliserGroupes(avecExercices(seance, exos));
  }

  // 23/12/2026 — « Essayer une rep » : une seule série de l'exercice quitté à 0 rep, juste avant la version plus facile (avant son superset),
  // qui garde toutes ses séries.
  function essayerUneRep(seance, iExo, slug, idSerie, repos) {
    var avant = seance.exercices, i = iExo, g = avant[iExo] && avant[iExo].groupe_superset;
    while (g && i > 0 && avant[i - 1].groupe_superset === g) i--;
    var apres = insererExercice(seance, i, slug, idSerie, { series: 1, repos_cible_s: repos });
    var exos = apres.exercices.slice();
    exos[i] = Object.assign({}, exos[i], { essai_rep: true });
    return avecExercices(apres, exos);
  }

  // Supprimer un bloc entier, ou une seule de ses branches. Les deux passent
  // par la même porte : une liste d'indices.
  function retirerExercices(seance, indices) {
    var idx = (indices || []).slice();
    var exos = (seance.exercices || []).filter(function (_, i) { return idx.indexOf(i) < 0; });
    return normaliserGroupes(avecExercices(seance, exos));
  }

  // L01 (23/12/2026) — « Annuler » après « Supprimer l'exercice » : `avant` (la liste d'avant), `indices` (ce qui en était parti). Les exercices
  // reviennent entiers, à leur place ; les autres sont ceux d'AUJOURD'HUI (une série tapée entre-temps reste), avec leur groupe d'avant (retirer
  // une branche d'un superset l'avait défait). Le geste « retrait » noté pour eux s'efface. `null` : la liste a changé, aucune place à deviner.
  function remettreExercices(seance, avant, indices) {
    var idx = indices || [], restants = (avant || []).filter(function (_, i) { return idx.indexOf(i) < 0; });
    var ici = (seance && seance.exercices) || [];
    if (restants.length !== ici.length || restants.some(function (e, i) { return e.exercise_slug !== ici[i].exercise_slug; })) return null;
    var k = 0;
    var exos = avant.map(function (e, i) {
      return idx.indexOf(i) >= 0 ? e : Object.assign(copie(ici[k++]), { groupe_superset: e.groupe_superset });
    });
    var gestes = gestesPropres(seance.gestes).slice();
    idx.forEach(function (i) {
      for (var g = gestes.length - 1; g >= 0; g--) {
        if (gestes[g].geste === 'retrait' && gestes[g].slug === avant[i].exercise_slug) { gestes.splice(g, 1); return; }
      }
    });
    return Object.assign({}, avecExercices(seance, exos), { gestes: gestes });
  }

  // Combien de séries FAITES dans une tranche — ce que la confirmation de
  // suppression doit annoncer, parce qu'une suppression silencieuse de travail
  // fait est exactement ce qu'on s'interdit.
  //
  // ⚠️ `validee_a` NE SUFFIT PAS, ET C'EST UNE SUPPRESSION SILENCIEUSE (ch. 35,
  // D3). Les 28 103 séries importées l'ont à NULL : sur une séance rouverte en
  // correction, ce compte rendait 0, donc la question n'était JAMAIS posée, donc
  // trois semaines de travail partaient sur un seul tap. `partEnBase` dit la
  // vraie chose — « cette série existe, elle a été faite » — qu'elle porte une
  // date de validation ou qu'elle vienne de la base.
  // ⚠️ ET IL COMPTE DES LIGNES, PAS DES SÉRIES DE TRAVAIL (chantier 39, C1).
  //
  // Partout ailleurs, « série » veut dire série de TRAVAIL — les chauffes n'en
  // sont pas. Mais un écran qui annonce une suppression dit ce qu'il va
  // VRAIMENT effacer : six lignes partent, il annonce six lignes. Le compte
  // n'est donc pas le même, et c'est voulu — d'où le détail, qui évite qu'un
  // nombre nu se lise comme les autres.
  function compterAEffacer(seance, indices) {
    var idx = (indices || []).slice();
    var lignes = 0, chauffes = 0;
    ((seance && seance.exercices) || []).forEach(function (e, i) {
      if (idx.indexOf(i) < 0) return;
      (e.series || []).forEach(function (s) {
        if (!partEnBase(s)) return;
        lignes++;
        if (typeDe(s) === 'echauffement') chauffes++;
      });
    });
    return { lignes: lignes, chauffes: chauffes };
  }

  // ── Saisie ──────────────────────────────────────────────────────────────
  // ⚠️ LES COLONNES `integer` DE `sets`, ET CE QU'ELLES REFUSENT (ch. 36, D6).
  //
  // `sets.reps` et `sets.duree_s` sont `integer` et ne portent AUCUN CHECK :
  // rien ne les bornait, ni en base, ni dans l'app, et le champ de saisie est
  // un `type="text"` sans `max`. Onze chiffres dépassent `int4` → `22003` ;
  // au-delà de 1e21, le nombre part en notation exponentielle dans le JSON →
  // `22P02`, code DÉFINITIF, file morte.
  //
  // `distance_m` et `charge_kg` sont `numeric` — sans précision déclarée, donc
  // sans dépassement possible. C'est la différence qui compte, et elle se lit
  // dans le schéma, pas dans l'intuition : « c'est un nombre » ne dit pas si la
  // base l'acceptera.
  //
  // Les plafonds sont GÉNÉREUX, pas justes : ils écartent l'absurde sans
  // prétendre dire ce qui est physiologiquement plausible. 104 reps existent en
  // base sur une vraie série, et une randonnée dépasse l'heure — borner à
  // `REPS_MAX` de routine (100) ou à `sets_repos_borne` (3600) effacerait des
  // données réelles. On borne pour que la base accepte, rien de plus.
  var REPS_MAX_SERIE = 9999;
  // 119 (audit du 16/10/2026, E18) — LA DURÉE N'A QU'UNE BORNE, ET C'EST LA VALEUR : 9:59:59 (ECRAN §3 ter.2 ter),
  // celle du pavé (`THModele.MAX_DUREE_S`). La réparation de la file bornait à 24 h : une entrée réparée pouvait
  // repartir avec une durée que la saisie n'aurait jamais produite. Lue à l'appel : `modele.js` se charge avant
  // `seance.js`.
  function dureeMax() { return racine.THModele.MAX_DUREE_S; }

  // La lecture d'un nombre tapé est celle du formateur (`THModele.lireNombre`,
  // correctif du 03/10/2026) : elle relit tout ce qu'il affiche, le vrai signe
  // moins compris. Une copie locale relisait « −25 » comme rien.
  function nombreOuNul(v) { return racine.THModele.lireNombre(v); }

  // Ramène dans [0, max]. `null` traverse — « non renseigné » n'est pas zéro.
  function plafonne(n, max) {
    if (n === null) return null;
    return Math.min(max, Math.max(0, n));
  }

  // Un entier positif ou rien, après conversion depuis l'unité de SAISIE.
  //
  // `facteur` est ce qui sépare ce qu'on tape de ce que porte la colonne : on
  // saisit une rando en minutes et en kilomètres, la base stocke des secondes
  // et des mètres. Une valeur négative n'existe pas — une durée ni une distance
  // ne se comptent à rebours — et on la rejette plutôt que de la stocker.
  function entierOuNul(v, facteur, max) {
    var n = nombreOuNul(v);
    if (n === null) return null;
    var e = Math.round(n * (facteur || 1));
    if (e < 0) return null;
    return max === undefined ? e : Math.min(max, e);
  }

  // Les clés d'entrée nomment le CHAMP DE SAISIE, pas la colonne : `distance_km`
  // arrive de la grille `distance_temps`, `duree` des grilles `temps` et
  // `distance_temps`. Une seule table les relie (`THModele.CHAMPS_MESURE`) ;
  // ici on applique, on ne redécide pas.
  //
  // `duree` arrive DÉJÀ EN SECONDES : le pavé de chronométrage (chantier 25)
  // fait la conversion, et il n'y a plus qu'une seule unité de durée. Le
  // `duree_min` du chantier 24, avec son facteur 60, a disparu avec la règle
  // « l'unité suit la mesure » qu'il servait.
  // ⚠️ UNE SEULE EXPRESSION PAR COLONNE, ET DEUX APPELANTS (chantier 37).
  //
  // La saisie passe par `modifierSerie` ; la RÉPARATION d'une file déjà bloquée
  // passe par `bornerLigne`. Les deux doivent borner à l'identique, sinon une
  // entrée réparée repartirait avec une valeur que la saisie n'aurait jamais
  // produite — et on aurait trois jeux de règles pour deux colonnes.
  function repsBornees(v) {
    var r = nombreOuNul(v);
    return r === null ? null : plafonne(Math.round(r), REPS_MAX_SERIE);
  }
  // Prompt 131 (audit 130 n°8, n°9) — les bornes des mesures vivent dans UNE table
  // (`THModele.BORNES_DES_COLONNES`) : jamais 0 ; la distance au plus 300 km. Hors
  // borne, la valeur n'est pas écrite (`null`). La durée garde son plafond d'avant
  // (le pavé ne produit jamais plus de 9:59:59) ; son 0 devient `null`.
  function dureeBornee(v) { return racine.THModele.borneDeColonne('duree_s', entierOuNul(v, 1, dureeMax())); }
  function distanceBornee(v, facteur) { return racine.THModele.borneDeColonne('distance_m', entierOuNul(v, facteur)); }
  // Les champs en plus (§3 ter.5) : des entiers, bornés par la même table (D+ ≤ 10 000 m,
  // étages ≤ 2 000, jamais 0).
  function enPlusBorne(cle, v) { return racine.THModele.borneDeColonne(cle, entierOuNul(v, 1)); }
  // 268 (B) — la pente moyenne : UNE décimale (4,5), 0 accepté (à plat), 0 à 40 %, sinon `null` (la valeur n'est pas écrite).
  function penteBornee(v) {
    var n = nombreOuNul(v);
    return n === null ? null : racine.THModele.borneDeColonne('pente_pct', Math.round(n * 10) / 10);
  }

  // ⚠️ BORNER UNE LIGNE DÉJÀ CALCULÉE, ET DIRE SI ÇA A CHANGÉ QUELQUE CHOSE.
  //
  // Une entrée `sets` de la file porte des lignes figées au moment du geste,
  // donc calculées AVANT le correctif du chantier 36 : les rejouer telles quelles
  // échouerait à l'identique. C'est la différence avec une intention
  // `routine_exos`, dont les bornes s'appliquent à la VIDANGE.
  //
  // Le drapeau `change` n'est pas cosmétique : il décide si on a le droit de
  // lever le blocage. Une entrée refusée en `23514` pour une raison qu'aucune
  // borne ne touche — un `type_serie` inconnu, un `rpe` hors plage — ne doit PAS
  // être débloquée : elle échouerait à l'identique, et le déblocage masquerait
  // le vrai défaut derrière une nouvelle tentative.
  function bornerLigne(ligne) {
    if (!ligne || typeof ligne !== 'object') return { ligne: ligne, change: false };
    var c = {}, change = false;
    if ('reps' in ligne) {
      c.reps = repsBornees(ligne.reps);
      if (c.reps !== ligne.reps) change = true;
    }
    if ('duree_s' in ligne) {
      c.duree_s = dureeBornee(ligne.duree_s);
      if (c.duree_s !== ligne.duree_s) change = true;
    }
    if ('distance_m' in ligne) {
      c.distance_m = distanceBornee(ligne.distance_m, 1);
      if (c.distance_m !== ligne.distance_m) change = true;
    }
    ['denivele_m', 'etages'].forEach(function (cle) {
      if (!(cle in ligne)) return;
      c[cle] = enPlusBorne(cle, ligne[cle]);
      if (c[cle] !== ligne[cle]) change = true;
    });
    if ('pente_pct' in ligne) {
      c.pente_pct = penteBornee(ligne.pente_pct);
      if (c.pente_pct !== ligne.pente_pct) change = true;
    }
    return change ? { ligne: Object.assign({}, ligne, c), change: true }
                  : { ligne: ligne, change: false };
  }

  function modifierSerie(seance, iExo, iSerie, champs) {
    var c = {};
    if ('charge_kg' in champs) c.charge_kg = nombreOuNul(champs.charge_kg);
    if ('reps' in champs) c.reps = repsBornees(champs.reps);
    if ('duree' in champs) c.duree_s = dureeBornee(champs.duree);
    if ('duree_s' in champs) c.duree_s = dureeBornee(champs.duree_s);
    if ('distance_m' in champs) c.distance_m = distanceBornee(champs.distance_m, 1);
    if ('distance_km' in champs) c.distance_m = distanceBornee(champs.distance_km, 1000);
    if ('denivele_m' in champs) c.denivele_m = enPlusBorne('denivele_m', champs.denivele_m);
    if ('etages' in champs) c.etages = enPlusBorne('etages', champs.etages);
    if ('pente_pct' in champs) c.pente_pct = penteBornee(champs.pente_pct);
    // 132 — le nom de l'élastique : un texte non vide (une liste de Ma salle le donne), sinon rien.
    if ('elastique' in champs) c.elastique = typeof champs.elastique === 'string' && champs.elastique ? champs.elastique : null;
    // 245 (D-S3) — « Non, ne compte pas » parle de CETTE série telle qu'elle était : si la charge ou les reps changent vraiment, la
    // réponse ne tient plus (une faute de frappe corrigée est de nouveau une série qui compte). Le menu ⋯ la rend aussi à la main.
    var avant = seance && seance.exercices && seance.exercices[iExo] && seance.exercices[iExo].series ? seance.exercices[iExo].series[iSerie] : null;
    if (avant && racine.THModele.estHorsCalcul(avant) &&
        (('charge_kg' in c && c.charge_kg !== avant.charge_kg) || ('reps' in c && c.reps !== avant.reps))) c.hors_calcul = false;
    return avecSerie(seance, iExo, iSerie, c);
  }

  // « Au max » disparaît (20/11/2026, MOTEUR §9.30, I251) : ni « Au max » posé sur une série (menu ⋯, carte), ni réserve demandée écrite à la validation.

  // 185 (v2_116) — « Non, ne compte pas » : la série reste au journal et au détail, mais n'entre ni dans les records, ni dans le
  // palier, le niveau et les crans voisins, ni dans les paris et le jeu (`THModele.estTravail` la lit). Posée par UNE réponse de
  // la personne à la question de vraisemblance, jamais déduite.
  function marquerHorsCalcul(seance, iExo, iSerie, horsCalcul) {
    return avecSerie(seance, iExo, iSerie, { hors_calcul: horsCalcul !== false });
  }

  function changerType(seance, iExo, iSerie, type) {
    if (TYPES.indexOf(type) < 0) return seance;
    return avecSerie(seance, iExo, iSerie, { type_serie: type });
  }

  // « Oui, manquée » et « J'ai eu mal » (0 rep, `app.js` `repondreQuestionDeSaisie`) : la série devient une tentative manquée (`echec`), SAUF un essai
  // de la semaine de mesure (`test`) et une dégressive, qui GARDENT leur type : le raté se lit alors par `reps === 0`. Un essai retypé `echec` sortait de
  // `faitsDeTest` (le plan proposait encore l'essai suivant, I92 ; le max mesuré n'était pas rangé, I93) et se lisait comme un zéro de travail. Le
  // recul GARDE le sien depuis R1 (20/11/2026, MOTEUR §9.39 (6)) : un recul manquée reste un recul (hors volume à 0 rep, hors stagnation : son origine reste `recul`, une phrase Z2 seule). `changerType` (le menu « ⋯ », un choix explicite) reste intact.
  var TYPES_QUI_GARDENT_LE_LEUR = ['test', 'degressive', 'recul'];
  function marquerManquee(seance, iExo, iSerie) {
    var s = seance && seance.exercices && seance.exercices[iExo] && seance.exercices[iExo].series[iSerie];
    if (s && TYPES_QUI_GARDENT_LE_LEUR.indexOf(racine.THModele.typeDe(s)) >= 0) return seance;
    return changerType(seance, iExo, iSerie, 'echec');
  }

  // 234 — LE TYPE ENREGISTRÉ SUIT LE PLAN : en bloc Hypertrophie à grosse série (MOTEUR §19.2), le plan lit les séries de travail suivant la
  // première comme des RECULS (`Moteur.seriesEnGrosseEtReculs`), mais la séance les ouvre `travail` (la routine ne porte pas le type). Une
  // série NON VALIDÉE de type `travail` que le plan porte `recul` s'écrit `recul`, juste avant sa validation ; une série déjà validée ou
  // importée (`partEnBase`), une chauffe, une dégressive ou un échec ne sont jamais réécrits. Aucune décision ici : `typePlan` vient du plan.
  var NON_TRAVAIL = ['echauffement', 'degressive', 'echec', 'test', 'recul'];
  //
  // 251 (D3) — LE RECUL PORTE LA VISÉE DU BLOC : la série `travail` de la routine porte les reps de la routine (5) ; le plan la lit recul
  // à la visée du bloc (8, `seriesEnGrosseEtReculs`). Réécrite `recul`, elle s'écrit AUSSI avec cette visée (`viseePlan`, celle que le plan
  // affiche sur la ligne) : sinon la base reçoit un faux `reps_visees = 5`, et le recul suivant remonte (le plan lisait la visée du jour sur le
  // premier recul). Sans visée entière ≥ 1, `reps_visees` n'est pas touchée.
  function typerSelonLePlan(seance, iExo, iSerie, typePlan, viseePlan) {
    var exo = seance && seance.exercices ? seance.exercices[iExo] : null;
    var s = exo && exo.series ? exo.series[iSerie] : null;
    if (typePlan !== 'recul' || !s || partEnBase(s) || s.validee_a || NON_TRAVAIL.indexOf(racine.THModele.typeDe(s)) >= 0) return seance;
    var v = Number(viseePlan);
    var patch = { type_serie: 'recul' };
    if (viseePlan !== null && viseePlan !== undefined && viseePlan !== '' && Number.isInteger(v) && v >= 1) patch.reps_visees = v;
    return avecSerie(seance, iExo, iSerie, patch);
  }

  // 19/12/2026 — « REVENIR À DES SÉRIES ÉGALES » EN SÉANCE : les séries de recul NON VALIDÉES de l'exercice redeviennent des séries de travail, à la visée de la
  // grosse série ; une série validée, une chauffe, une dégressive ne bougent jamais. Aucune décision : le geste est celui de la personne (`Routines.revenirAuxSeriesEgales`
  // fait le même retour sur la routine). Sans recul à rendre, la séance revient telle quelle.
  function reculsEnSeriesEgales(seance, iExo) {
    var exo = seance && seance.exercices ? seance.exercices[iExo] : null;
    if (!exo || !exo.series) return seance;
    var M = racine.THModele, grosse = exo.series.filter(function (q) { return M.estTravailHorsRecul(q); })[0];
    var visee = grosse && Number.isInteger(Number(grosse.reps_visees)) && Number(grosse.reps_visees) >= 1 ? Number(grosse.reps_visees) : null;
    var change = false, series = exo.series.map(function (q) {
      if (!q || partEnBase(q) || q.validee_a || M.typeDe(q) !== 'recul') return q;
      change = true;
      return Object.assign({}, q, visee !== null ? { type_serie: 'travail', reps_visees: visee } : { type_serie: 'travail' });
    });
    if (!change) return seance;
    var exos = seance.exercices.slice();
    exos[iExo] = Object.assign({}, copie(exo), { series: series });
    return avecExercices(seance, exos);
  }

  // L'ANNULATION du retour aux séries égales (« Annuler » du toast) : les séries listées (`{ id, reps_visees }`, lues AVANT le retour) redeviennent des reculs, à leurs reps
  // d'avant, tant qu'elles ne sont pas faites et sont toujours du travail ; une série faite entre-temps ne bouge jamais.
  function seriesEnReculsDeNouveau(seance, iExo, anciennes) {
    var exo = seance && seance.exercices ? seance.exercices[iExo] : null;
    if (!exo || !exo.series || !Array.isArray(anciennes) || !anciennes.length) return seance;
    var M = racine.THModele, change = false, series = exo.series.map(function (q) {
      var a = q && anciennes.filter(function (x) { return x.id === q.id; })[0];
      if (!a || partEnBase(q) || q.validee_a || !M.estTravailHorsRecul(q)) return q;
      change = true;
      return Object.assign({}, q, { type_serie: 'recul', reps_visees: a.reps_visees });
    });
    if (!change) return seance;
    var exos = seance.exercices.slice();
    exos[iExo] = Object.assign({}, copie(exo), { series: series });
    return avecExercices(seance, exos);
  }

  // ⚠️ RPE et ressenti sont EXCLUSIFS, et c'est un choix.
  //
  // Les deux mesurent la même chose — la proximité de l'échec — dans deux
  // langues. Les autoriser ensemble ouvrirait la question « lequel fait foi »
  // le jour où ils se contredisent (RPE 7 et « il m'en restait 0 »), et
  // personne n'aurait la réponse. La colonne EFFORT n'en affiche qu'un de toute
  // façon : 40 px ne tiennent pas deux valeurs.
  //
  // Choisir l'un EFFACE l'autre. C'est la seule règle qui ne puisse pas mentir.
  function definirEffort(seance, iExo, iSerie, effort) {
    var e = effort || {};
    if (e.rpe !== undefined && e.rpe !== null && e.rpe !== '') {
      var n = nombreOuNul(e.rpe);
      if (n === null || n <= 0 || n > 10) return seance;
      return avecSerie(seance, iExo, iSerie, { rpe: n, ressenti: null });
    }
    if (e.ressenti) {
      if (RESSENTIS.indexOf(e.ressenti) < 0) return seance;
      return avecSerie(seance, iExo, iSerie, { ressenti: e.ressenti, rpe: null });
    }
    return avecSerie(seance, iExo, iSerie, { rpe: null, ressenti: null });
  }

  // ── La note, et le repos cible ──────────────────────────────────────────
  //
  // ══ LA NOTE EST UNE NOTE D'EXERCICE (§7 septies.1) ═══════════════════════
  //
  // Relevé en base : sur 196 couples séance-exercice portant une note, 185
  // portent EXACTEMENT la même sur toutes leurs séries. La note de Hevy est une
  // note d'exercice, dupliquée sur chaque série à l'export.
  //
  // On garde ce modèle SANS table nouvelle : la note vit UNE FOIS sur
  // l'exercice, et `lignes()` la projette sur chaque série au moment d'écrire.
  // Une série ajoutée après coup la reçoit donc sans rien recopier — c'est la
  // conséquence directe de n'avoir qu'une source.
  //
  // Les 11 couples (5 %) qui portent des notes réellement différentes d'une
  // série à l'autre restent possibles : `serie.note`, quand elle existe, GAGNE
  // sur celle de l'exercice. Le cas existe en base, il ne se supprime pas.
  function avecExercice(seance, iExo, champs) {
    var exos = seance.exercices.slice();
    exos[iExo] = Object.assign({}, exos[iExo], champs);
    return avecExercices(seance, exos);
  }

  function definirNoteExercice(seance, iExo, texte) {
    // `note_tapee` : écrite pendant cette séance, jamais envoyée en base (L02 : sans les routines, elle seule est « Ta note » à coup sûr).
    return avecExercice(seance, iExo, { note: texteOuNul(texte), note_tapee: texteOuNul(texte) !== null });
  }

  function definirNoteSerie(seance, iExo, iSerie, texte) {
    return avecSerie(seance, iExo, iSerie, { note: texteOuNul(texte) });
  }

  // Le repos cible se change EN SÉANCE (§7 septies.2), et rien n'est écrit dans
  // la routine à ce moment-là — la question se pose à la fin (§6).
  //
  // Bornes de `routine_exos_repos_borne` : 5 à 1800, ou NULL. On les applique
  // ICI, alors que la séance n'a aucune contrainte là-dessus, parce que cette
  // valeur est exactement celle qui PEUT partir dans la routine à la fin. Une
  // valeur que la routine refuserait n'a pas à exister en séance.
  function definirReposCible(seance, iExo, secondes) {
    var n = nombreOuNul(secondes);
    if (n !== null) {
      n = Math.round(n);
      if (n < bornesDeRepos().cibleMin || n > bornesDeRepos().cibleMax) return seance;
    }
    // 02/12/2026 (décision 126) — « Désactiver » (`null`) se DIT : `repos_desactive`, sur l'exercice de la séance (brouillon de l'appareil, jamais
    // écrit en base ni dans la routine). Il distingue « désactivé » de « jamais réglé » : le repos conseillé n'arme alors JAMAIS le minuteur.
    return avecExercice(seance, iExo, { repos_cible_s: n, repos_desactive: n === null ? true : undefined });
  }

  // 25/12/2026 — le repos d'un essai du coach, posé avec la séance. La marque (`repos_essai`, brouillon de l'appareil) dit que ce n'est pas un écart à reporter sur la routine : la
  // question se pose le jour où la personne l'accepte, pas à chaque séance. Un repos changé à la main ce jour-là redevient un écart.
  function poserLeReposDeLEssai(seance, iExo, secondes) {
    var suite = definirReposCible(seance, iExo, secondes);
    return suite === seance ? seance : avecExercice(suite, iExo, { repos_essai: suite.exercices[iExo].repos_cible_s });
  }

  // ── Ce que l'écran de fin déclare (§7 septies.4) ────────────────────────
  //
  // ⚠️ `salle_norme` est GÉNÉRÉE : elle n'apparaît nulle part ici, et l'écrire
  // ferait échouer la requête entière. La salle se DÉCLARE, elle ne se déduit
  // pas — c'est la doctrine posée quand la colonne a été créée.
  function decrire(seance, champs) {
    var c = champs || {};
    var maj = {};
    if ('titre' in c) maj.titre = texteOuNul(c.titre, TITRE_MAX);
    if ('note' in c) maj.note = texteOuNul(c.note);
    if ('salle' in c) maj.salle = texteOuNul(c.salle, SALLE_MAX);
    if ('legende' in c) maj.legende = texteOuNul(c.legende, LEGENDE_MAX);
    return Object.assign({}, seance, maj);
  }

  // lot 3 (25/11/2026, changement 3) — LA SALLE DE L'ÉCRAN DE FIN : celle que la séance porte (tapée), sinon la salle
  // PROPOSÉE (celle de la dernière séance terminée qui en a déclaré une, `faits.derniereSalleDeclaree`) tant que la
  // personne ne l'a pas vidée. Une seule règle : l'écran l'écrit en clair sur sa ligne, et « Terminer » écrit exactement
  // cette valeur (`avecSalleDeFin`) — jamais avant, jamais une autre. `effacee` : la personne a vidé le champ.
  function salleDeFin(seance, proposee, effacee) {
    var propre = texteOuNul(seance && seance.salle, SALLE_MAX);
    if (propre) return propre;
    if (effacee) return '';
    return texteOuNul(proposee, SALLE_MAX) || '';
  }
  function avecSalleDeFin(seance, proposee, effacee) {
    var salle = salleDeFin(seance, proposee, effacee);
    if (!salle || texteOuNul(seance.salle, SALLE_MAX)) return seance;
    return decrire(seance, { salle: salle });
  }

  // ── Les écarts avec la routine (§6) ─────────────────────────────────────
  //
  // UNE SEULE QUESTION, À LA FIN, et seulement s'il y a vraiment un écart :
  // « une séance conforme n'ouvre aucune question, sinon la question devient un
  // bruit qu'on tape sans lire » (§6.2).
  //
  // Ce chantier ne connaît que deux écarts — le repos cible et la note. La
  // déviation de STRUCTURE (exercice remplacé, ajouté, réordonné) est hors
  // périmètre : un exercice sans `routine_exercise_id` n'est donc pas comparé,
  // il est ignoré.
  // Rend :
  //
  //   { ecarts: [ {type, ...} ],     ce qu'on montre, en français
  //     voulues: [ ligne de routine ] }   ce qu'on écrit si on reporte
  //
  // `voulues` est la routine TELLE QUE LA SÉANCE VIENT DE SE FAIRE. Elle est
  // toujours calculée, même sans écart — c'est `ecarts` qui décide si la
  // question se pose, et lui seul (§6.2 : une séance conforme n'ouvre aucune
  // question).
  //
  // ⚠️ LE NOMBRE DE SÉRIES NE SE REPORTE PAS (§6.3). Une ligne qui existe déjà
  // garde CELUI DE LA ROUTINE : « une séance écourtée par manque de temps
  // amputerait la routine pour toujours ». Un exercice ajouté n'a pas de valeur
  // de référence — on prend son nombre de lignes, qui est ce qu'on a prévu de
  // faire, pas ce qu'on a eu le temps de faire.
  //
  // ⚠️ « METTRE À JOUR UNE ROUTINE » DEPUIS UNE SÉANCE PASSÉE (ECRAN-SAISIE
  // §7 quindecies.4, chantier 52) PASSE ICI, PAS AILLEURS. `options.series` :
  // la personne a CHOISI cette séance comme modèle et voit l'aperçu avant
  // d'écrire — la raison du §6.3 (« une séance écourtée amputerait la
  // routine ») ne tient plus. Une ligne dont la STRUCTURE a changé (le nombre
  // ou le type de ses séries, dans l'ordre) prend celle de la séance, reps
  // comprises comme repères, et l'écart `series` le dit ; une structure égale
  // garde les lignes de la routine telles quelles, reps et charges de départ
  // comprises. Un exercice ajouté garde ses lignes au lieu de lignes vides.
  // Sans l'option — la question de fin de séance —, rien ne change.
  function lignesDansLOrdre(routine) {
    return (routine.exercices || []).slice().sort(function (a, b) { return (a.rang || 0) - (b.rang || 0); });
  }
  // LA LIGNE DE ROUTINE DE CHAQUE EXERCICE (même ordre que `exos`, `null` sans ligne) : UNE lecture, pour la question de fin et pour la
  // fiche de la routine. Par l'id de la ligne d'abord, puis par l'exercice (F3) ; une ligne retirée par le raccourci n'est jamais adoptée.
  function lignesDesExercices(exos, lignes, retires) {
    var parId = {}, prises = {};
    lignes.forEach(function (l) { if (l && l.id) parId[l.id] = l; });
    exos.forEach(function (exo) { if (parId[exo.routine_exercise_id]) prises[exo.routine_exercise_id] = true; });
    return exos.map(function (exo) {
      if (parId[exo.routine_exercise_id]) return parId[exo.routine_exercise_id];
      for (var k = 0; k < lignes.length; k++) {
        var l = lignes[k];
        if (!l || !l.id || prises[l.id] || retires.indexOf(l.id) >= 0) continue;
        if (l.exercise_slug && l.exercise_slug === exo.exercise_slug) { prises[l.id] = true; return l; }
      }
      return null;
    });
  }
  // ── 23/12/2026 — LA ROUTINE FACE À LA SÉANCE (specs/deltas/2026-12-23-fiche-de-routine.md) ──────────────────────────
  //
  // Ce que la fiche de la routine montre pendant la séance : chaque ligne PRÉVUE, dans l'ordre de la routine, et ce qu'elle est devenue
  // aujourd'hui. Des faits lus, rien n'est écrit. Rend `{ lignes: [{ ligne, prevues, series, faites, suite, retire }], enPlus: [{ slug, series, faites }] }` :
  //   · `prevues` / `series` / `faites` : les séries de travail de la routine, de la séance (l'exercice et sa suite), et validées ;
  //   · `suite` : le slug qui a pris la suite (« Remplacer », « Machine prise », « Essayer la marche »), lu sur les gestes notés ; sinon `null` ;
  //   · `entier` : la suite a pris toute la place (plus une série de l'exercice prévu) ; `retire` : plus rien dans la séance.
  function routineEtSeance(seance, routine) {
    var M = racine.THModele, s0 = seance || {}, exos = s0.exercices || [], lignes = lignesDansLOrdre(routine || {});
    var paires = lignesDesExercices(exos, lignes, (s0.raccourcie && s0.raccourcie.retires) || []);
    var travail = function (e) { return ((e && e.series) || []).filter(function (s) { return M.estTravailOuEssai(s); }); };
    var compte = function (liste) {
      var s = [];
      liste.forEach(function (e) { s = s.concat(travail(e)); });
      return { series: s.length, faites: s.filter(partEnBase).length };
    };
    var suivants = {};
    gestesPropres(s0.gestes).forEach(function (g) {
      if (g.vers && g.vers !== g.slug) (suivants[g.slug] = suivants[g.slug] || []).push(g.vers);
    });
    var pris = paires.map(function (l) { return !!l; });
    // L'exercice hors routine qui descend de `slug`, geste après geste (A remplacé par B, puis B par C).
    function suiteDe(slug) {
      var vus = {}, file = [slug];
      vus[slug] = true;
      while (file.length) {
        var v = suivants[file.shift()] || [];
        for (var k = v.length - 1; k >= 0; k--) {
          if (vus[v[k]]) continue;
          vus[v[k]] = true;
          for (var i = 0; i < exos.length; i++) if (!pris[i] && exos[i].exercise_slug === v[k]) { pris[i] = true; return exos[i]; }
          file.push(v[k]);
        }
      }
      return null;
    }
    return {
      lignes: lignes.map(function (l) {
        var ici = exos.filter(function (e, i) { return paires[i] === l; }), suite = suiteDe(l.exercise_slug);
        var c = compte(suite ? ici.concat([suite]) : ici);
        return { ligne: l, prevues: travail(l).length, series: c.series, faites: c.faites, suite: suite ? suite.exercise_slug : null,
                 entier: !!suite && !compte(ici).series, retire: !ici.length && !suite };
      }),
      enPlus: exos.filter(function (e, i) { return !pris[i]; }).map(function (e) {
        return Object.assign({ slug: e.exercise_slug }, compte([e]));
      })
    };
  }

  // Les lignes du départ, plus celles ajoutées ailleurs depuis que la séance a ajoutées aussi (le même exercice : une seule ligne).
  function lignesDuDepart(seance, lignes) {
    var depart = lignesDansLOrdre(seance.routine_depart), connues = {};
    depart.forEach(function (l) { connues[l.id] = true; });
    var toutes = depart.concat(lignes.filter(function (l) { return !connues[l.id]; }));
    var prises = lignesDesExercices(exercicesPourLaRoutine(seance), toutes, (seance.raccourcie && seance.raccourcie.retires) || []);
    return toutes.filter(function (l) { return connues[l.id] || prises.indexOf(l) >= 0; });
  }
  // La fusion des routines (`Routines.fusionner`), la même qu'à l'envoi. Elle reconnaît une ligne à son identifiant : un exercice neuf en
  // reçoit un le temps de la fusion.
  function poseesSurLaRoutine(depart, lignes, voulues) {
    var neufs = {};
    return racine.THRoutines.fusionner(depart, lignes, voulues.map(function (v, i) {
      if (v.id) return v;
      neufs['neuf-' + i] = true;
      return Object.assign({}, v, { id: 'neuf-' + i });
    })).map(function (v) { return neufs[v.id] ? Object.assign({}, v, { id: null }) : v; });
  }

  // Les séries de la personne : ce que le coach a posé pour un essai (`test_pose`) n'entre jamais dans une routine, ce qu'elle a rangé pour tenter son max (`mises_de_cote`) y reste.
  function seriesDeLaPersonne(exo) {
    var siennes = (exo.series || []).filter(function (q) { return !(q && q.test_pose === true); }).concat(exo.mises_de_cote || []);
    return siennes.length ? siennes : exo.series || [];
  }
  function ecartsRoutine(seance, routine, options) {
    var o = options || {};
    var vide = { ecarts: [], voulues: [] };
    if (!seance || !routine || !routine.id) return vide;
    if (seance.routine_id !== routine.id) return vide;
    // 24/12/2026 — une séance relue de la base ne sait plus ce qui était prévu : ce qui lui manque (exercices pas encore faits, repos) n'est pas un écart,
    // et « Reporter » viderait la routine. Elle ne propose rien.
    if (relueDeLaBase(seance)) return vide;

    var lignes = lignesDansLOrdre(routine);
    // 23/12/2026 (ROU-2) — LA SÉANCE SE COMPARE À LA ROUTINE DE SON DÉPART (`routine_depart`) : ce qui a changé ailleurs depuis n'est pas un
    // écart de la séance. Sans cette copie (reprise d'un autre appareil) : la routine d'aujourd'hui.
    var depart = !o.series && seance.routine_depart && seance.routine_depart.id === routine.id ? lignesDuDepart(seance, lignes) : null;
    var reference = depart || lignes;

    // 26/12/2026 — `chauffesEnlevees` (`Equilibres.chauffesEnleveesDeLaRoutine`) : les chauffes de la routine enlevées d'habitude, un écart ; « Reporter » les enlève.
    var sansChauffe = function (ligne) {
      if (!ligne || (o.chauffesEnlevees || []).indexOf(ligne.exercise_slug) < 0) return null;
      var restent = (ligne.series || []).filter(function (x) { return typeDe(x) !== 'echauffement'; });
      return restent.length && restent.length < ligne.series.length ? restent : null;
    };

    var changees = [];
    // 99 (MOTEUR §9.24) — un exercice ajouté pour la semaine qui déraille est pour cette semaine seulement : la
    // question de fin ne propose jamais de l'écrire dans la routine.
    // 16/11/2026 (« Essayer la marche ») — un essai de marche n'est pas un écart (`exercicesPourLaRoutine`) : seule la carte
    // de fin en parle.
    var exosDeSeance = exercicesPourLaRoutine(seance);
    // F3 (27/11/2026) — UN EXERCICE SE RECONNAÎT PAR SON EXERCICE, pas par l'id de sa ligne : sorti puis rentré, ou remplacé
    // par lui-même, il perd son `routine_exercise_id` et n'est ni « retiré » ni « ajouté ». Un exercice sans ligne valable
    // adopte la première ligne libre de la routine du même `exercise_slug` (dans l'ordre du rang) ; une ligne enlevée par
    // le raccourci reste hors d'atteinte. Reporter ne supprime donc jamais la ligne d'origine.
    var apparies = lignesDesExercices(exosDeSeance, reference, (seance.raccourcie && seance.raccourcie.retires) || []);
    var voulues = exosDeSeance.map(function (exo, iVoulue) {
      var ligne = apparies[iVoulue];
      var duJour = exo.place_du_jour === true && !!ligne;
      var reposDeLaLigne = duJour || (!!ligne && typeof exo.repos_essai === 'number' && exo.repos_essai === exo.repos_cible_s);
      if (o.series) {
        var deSeance = (exo.series || []).map(structureDeLigne);
        var garder = ligne && formeDesSeries(ligne.series) === formeDesSeries(deSeance);
        if (ligne && !garder) changees.push({ i: iVoulue, avant: ligne.series || [], apres: deSeance });
      }
      return {
        id: ligne ? ligne.id : (exo.routine_exercise_id || null),
        exercise_slug: exo.exercise_slug,
        // ⚠️ LES SÉRIES PROGRAMMÉES PASSENT, ELLES NE S'EFFACENT PAS (ch. 43).
        // `planEcritures` REMPLACE les lignes de chaque exercice : envoyer une
        // liste vide ici viderait `routine_sets` d'une routine à chaque report
        // de fin de séance. On rend donc ce que la routine porte déjà — et,
        // pour un exercice AJOUTÉ en séance qui n'a pas de ligne de routine, on
        // le déduit de ce qui a été fait, types compris. Même forme qu'avant,
        // où l'entier était repris de la routine ou compté sur la séance.
        series: o.series
          ? (garder ? (ligne.series || []) : deSeance)
          : ligne ? (sansChauffe(ligne) || ligne.series || []) : seriesDeLaPersonne(exo).map(function (x) {
            return { type_serie: (x && x.type_serie) || 'travail', reps: null };
          }),
        // 24/12/2026 — celui qui tient la place d'une ligne pour ce jour-là la laisse telle quelle : son repos et sa note du jour ne sont pas ceux de la ligne.
        repos_cible_s: reposDeLaLigne ? (ligne.repos_cible_s === undefined ? null : ligne.repos_cible_s) : exo.repos_cible_s === undefined ? null : exo.repos_cible_s,
        note: texteOuNul(duJour ? ligne.note : exo.note),
        groupe_superset: exo.groupe_superset === undefined ? null : exo.groupe_superset,
        // 193-3 — LA ZONE DE LA ROUTINE PASSE, elle ne s'efface pas : c'est celle de la LIGNE (pas `zone_plan`, qui peut
        // porter un « juste pour aujourd'hui »). Un exercice ajouté en séance n'a pas de zone de routine.
        zone: ligne && ligne.zone !== undefined ? ligne.zone : null
      };
    });

    // §9.18 (51-1 ter) — LES EXERCICES ENLEVÉS PAR LE RACCOURCI RESTENT DANS LA
    // ROUTINE. La séance raccourcie n'en a plus trace, mais la question de fin
    // ne propose jamais de les retirer (ECRAN-SAISIE §6.3) — et une mise à jour
    // demandée pour une autre raison ne doit pas les effacer en silence : ils
    // reprennent leur place, et leur superset, dans ce qui serait écrit.
    var retires = (seance.raccourcie && seance.raccourcie.retires) || [];
    if (retires.length) voulues = avecRetires(voulues, reference, retires);
    // 24/12/2026 — « MACHINE PRISE » NE VAUT QUE POUR CE JOUR-LÀ : l'exercice repoussé à « Plus tard » (ou dépanné) reprend sa place de routine dans ce
    // qui serait écrit. Ni « l'ordre a changé » à cause de lui, ni un ordre du jour emporté par un report demandé pour une autre raison.
    voulues = aLeurPlaceDeRoutine(voulues, reference, exercicesDeMachinePrise(seance));
    // Ce qui s'écrirait : les changements de la séance, posés sur la routine d'aujourd'hui. Les écarts se lisent dessus.
    if (depart) voulues = poseesSurLaRoutine(depart, lignes, voulues);
    // L'essai rendu pendant la séance (`essaiRemis`) : l'exercice revenu a son rang dans la routine d'aujourd'hui, pas celui de la variante.
    voulues = aLeurPlaceDeRoutine(voulues, lignes, (seance.exercices || []).map(function (e) { return e && e.essai_remis; }).filter(Boolean));

    var parId = {}, ecarts = [];
    lignes.forEach(function (e) { if (e && e.id) parId[e.id] = e; });

    // ── Les écarts de RÉGLAGE, ligne à ligne (repos et note) ──────────────
    voulues.forEach(function (v) {
      var ligne = v.id ? parId[v.id] : null;
      if (!ligne) return;
      var reposAvant = ligne.repos_cible_s === undefined ? null : ligne.repos_cible_s;
      var noteAvant = texteOuNul(ligne.note);
      if (v.repos_cible_s !== reposAvant) {
        ecarts.push({ type: 'repos', exercise_slug: v.exercise_slug,
                      avant: reposAvant, apres: v.repos_cible_s });
      }
      if (v.note !== noteAvant) {
        ecarts.push({ type: 'note', exercise_slug: v.exercise_slug, apres: v.note });
      }
      if (sansChauffe(ligne) && !sansChauffe(v)) ecarts.push({ type: 'chauffe', exercise_slug: v.exercise_slug });
    });

    // ── Les écarts de STRUCTURE (§6.2) ───────────────────────────────────
    //
    // Retirés, ajoutés, puis — seulement si la composition est restée la même —
    // l'ordre. Annoncer « déplacé » en plus de « retiré » sur la même séance
    // dirait deux fois la même chose : quand la composition change, l'ordre n'a
    // plus de sens à comparer.
    var idsAvant = lignes.map(function (e) { return e.id; });
    var idsApres = voulues.map(function (v) { return v.id; }).filter(Boolean);

    lignes.forEach(function (e) {
      if (idsApres.indexOf(e.id) < 0) {
        ecarts.push({ type: 'retire', exercise_slug: e.exercise_slug });
      }
    });
    voulues.forEach(function (v, i) {
      if (!v.id || idsAvant.indexOf(v.id) < 0) {
        // Avec `series`, l'aperçu a besoin de la ligne voulue (ses séries, son
        // repos) : l'écart dit laquelle. La question de fin n'en a pas besoin.
        ecarts.push(o.series ? { type: 'ajoute', exercise_slug: v.exercise_slug, i: i }
          : { type: 'ajoute', exercise_slug: v.exercise_slug });
      }
    });
    // §7 quindecies.4 — la structure changée d'une ligne gardée (option `series`).
    changees.forEach(function (c) {
      ecarts.push({ type: 'series', exercise_slug: voulues[c.i].exercise_slug, i: c.i,
                    avant: compteDesSeries(c.avant), apres: compteDesSeries(c.apres) });
    });

    var memeComposition = idsApres.length === voulues.length &&
      idsApres.length === idsAvant.length &&
      idsApres.every(function (id) { return idsAvant.indexOf(id) >= 0; });
    if (memeComposition) {
      if (idsApres.join('|') !== idsAvant.join('|')) ecarts.push({ type: 'ordre' });
      // Le GROUPEMENT se compare par la FORME, pas par les numéros : un
      // superset renuméroté d'un cran n'est pas une déviation. Et il ne se
      // compare qu'à composition égale — ajouter un exercice change forcément
      // la forme, et le dire deux fois n'apprend rien.
      if (formeDesGroupes(lignes) !== formeDesGroupes(voulues)) {
        ecarts.push({ type: 'groupement' });
      }
    }

    return { ecarts: ecarts, voulues: voulues };
  }

  // La STRUCTURE d'une ligne, au vocabulaire de la saisie : son type et ses
  // repères (reps, durée, distance). Jamais sa charge — « Mettre à jour »
  // n'écrit aucune charge (§7 quindecies.4).
  function structureDeLigne(x) {
    return { type_serie: (x && x.type_serie) || 'travail',
             reps: x && x.reps !== undefined ? x.reps : null,
             charge_kg: null,
             duree_s: x && x.duree_s !== undefined ? x.duree_s : null,
             distance_m: x && x.distance_m !== undefined ? x.distance_m : null };
  }

  // La forme d'une suite de séries : leurs types, dans l'ordre. Les reps sont
  // des repères — 8 programmées et 7 faites ne sont pas une autre structure.
  function formeDesSeries(series) {
    return (series || []).map(function (x) { return (x && x.type_serie) || 'travail'; }).join('|');
  }

  // Ce que l'aperçu dit d'une suite de séries : les séries (tout sauf les
  // chauffes), dont les dégressives, et les chauffes à part.
  function compteDesSeries(series) {
    var c = { series: 0, chauffes: 0, degressives: 0 };
    (series || []).forEach(function (x) {
      var t = (x && x.type_serie) || 'travail';
      if (t === 'echauffement') c.chauffes++;
      else { c.series++; if (t === 'degressive') c.degressives++; }
    });
    return c;
  }

  // Où une ligne de routine (de rang `k`) revient dans une liste d'ids : après la dernière ligne qui la précédait dans la routine et que la liste garde.
  function placeDeRoutine(ids, rangDe, k) {
    var pos = 0;
    ids.forEach(function (id, j) { if (id && rangDe[id] !== undefined && rangDe[id] < k) pos = j + 1; });
    return pos;
  }
  // Les lignes des exercices `slugs` (et celles de leur superset : « Plus tard » déplace le bloc entier), sorties de `voulues` puis remises à leur place
  // de routine, les autres gardant l'ordre de la séance. Le contenu de chaque ligne ne change pas.
  function aLeurPlaceDeRoutine(voulues, lignes, slugs) {
    if (!slugs.length) return voulues;
    var rangDe = {}, groupes = {};
    lignes.forEach(function (l, k) { if (l && l.id) rangDe[l.id] = k; });
    var connue = function (v) { return !!v.id && rangDe[v.id] !== undefined; };
    voulues.forEach(function (v) {
      if (connue(v) && slugs.indexOf(v.exercise_slug) >= 0 && v.groupe_superset !== null && v.groupe_superset !== undefined) groupes[v.groupe_superset] = true;
    });
    var bouge = function (v) {
      return connue(v) && (slugs.indexOf(v.exercise_slug) >= 0 || (v.groupe_superset !== null && v.groupe_superset !== undefined && groupes[v.groupe_superset] === true));
    };
    var sortie = voulues.filter(function (v) { return !bouge(v); });
    voulues.filter(bouge).sort(function (a, b) { return rangDe[a.id] - rangDe[b.id]; }).forEach(function (v) {
      sortie.splice(placeDeRoutine(sortie.map(function (x) { return x.id; }), rangDe, rangDe[v.id]), 0, v);
    });
    return sortie;
  }

  // Les lignes de routine retirées par le raccourci, remises à leur place —
  // après la dernière ligne de la routine qui les précédait et que la séance
  // garde —, et les supersets qu'elles partageaient refaits : la séance avait
  // dissous un groupe devenu seul (§7 decies), la routine, elle, le garde. Les
  // groupes se renumérotent par blocs contigus, comme `normaliserGroupes`.
  function avecRetires(voulues, lignes, retires) {
    var estRetire = {}, rangDe = {}, touches = {};
    retires.forEach(function (id) { estRetire[id] = true; });
    lignes.forEach(function (l, k) {
      if (!l || !l.id) return;
      rangDe[l.id] = k;
      if (estRetire[l.id] && l.groupe_superset !== null && l.groupe_superset !== undefined) touches[l.groupe_superset] = true;
    });
    var cleDe = function (ligne, groupe) {
      if (ligne && ligne.groupe_superset !== null && ligne.groupe_superset !== undefined && touches[ligne.groupe_superset]) {
        return 'r' + ligne.groupe_superset;
      }
      return groupe === null || groupe === undefined ? null : 's' + groupe;
    };
    var parId = {};
    lignes.forEach(function (l) { if (l && l.id) parId[l.id] = l; });
    var liste = voulues.map(function (v) {
      return { v: v, cle: cleDe(v.id ? parId[v.id] : null, v.groupe_superset) };
    });
    lignes.forEach(function (l, k) {
      if (!l || !estRetire[l.id] || liste.some(function (x) { return x.v.id === l.id; })) return;
      liste.splice(placeDeRoutine(liste.map(function (x) { return x.v.id; }), rangDe, k), 0, { v: {
        id: l.id, exercise_slug: l.exercise_slug, series: l.series || [],
        repos_cible_s: l.repos_cible_s === undefined ? null : l.repos_cible_s,
        note: texteOuNul(l.note),
        groupe_superset: l.groupe_superset === undefined ? null : l.groupe_superset,
        zone: l.zone === undefined ? null : l.zone
      }, cle: cleDe(l, null) });
    });
    var n = 0, i = 0, sortie = [];
    while (i < liste.length) {
      var j = i;
      while (liste[i].cle !== null && j + 1 < liste.length && liste[j + 1].cle === liste[i].cle) j++;
      var g = j > i ? ++n : null;
      for (var k2 = i; k2 <= j; k2++) sortie.push(Object.assign({}, liste[k2].v, { groupe_superset: g }));
      i = j + 1;
    }
    return sortie;
  }

  // « A A B · · C C » — les positions groupées ensemble, sans leurs numéros.
  function formeDesGroupes(liste) {
    var vus = {}, n = 0;
    return (liste || []).map(function (e) {
      var g = e.groupe_superset;
      if (g === null || g === undefined) return '.';
      if (vus[g] === undefined) vus[g] = ++n;
      return String(vus[g]);
    }).join('|');
  }

  // ── Valider ─────────────────────────────────────────────────────────────
  //
  // `validee_a` s'écrit ICI, à la validation, JAMAIS à l'insertion (§7.4).
  // La base l'impose désormais ; on l'écrit quand même explicitement, parce
  // qu'une garantie qu'on ne s'applique pas à soi-même finit par sauter
  // ailleurs.
  //
  // ⚠️ DEUX MESURES, DEUX FAITS (câblage du repos, 12/12/2026) : `repos_s` = l'écart avec la dernière série validée de N'IMPORTE QUEL exercice (le
  // temps de la personne entre deux séries, écrit en base, jamais lu pour décider) ; `Moteur.reposReel` = l'écart entre deux séries du MÊME
  // exercice, recalculé depuis `validee_a`, lu par les règles. Ce ne sont pas des doublons : ne pas en retirer une pour l'autre.
  // `repos_s` est le repos AVANT cette série : le temps écoulé depuis la
  // validation précédente. Le temps d'exécution n'y entre donc pas — la valeur
  // est juste PAR CONSTRUCTION, et non déduite d'un écart qui contiendrait les
  // deux (§7 ter.1).
  function valider(seance, iExo, iSerie, maintenant) {
    var t = maintenant instanceof Date ? maintenant : new Date(maintenant || Date.now());
    var precedente = derniereValidation(seance);
    var repos = null;
    if (precedente) {
      var s = Math.round((t.getTime() - precedente.getTime()) / 1000);
      // Au-delà d'une heure, ce n'est plus un repos : c'est une interruption.
      // On rend NULL plutôt que de plafonner à 3600 — un chiffre faux se
      // propage, une absence se voit.
      repos = (s >= 0 && s <= bornesDeRepos().mesureMax) ? s : null;
    }
    return avecSerie(seance, iExo, iSerie, {
      validee_a: t.toISOString(), repos_s: repos
    });
  }

  // Dévalider RETIRE la ligne de la base (§2.3 du prompt) : une série non
  // validée ne peut pas y exister. `repos_s` part avec elle — il décrivait un
  // intervalle qui n'a plus de fin.
  //
  // ⚠️ `source` PART AUSSI, SINON LE GESTE NE FAIT RIEN (chantier 35, D3).
  // `partEnBase` garde en base ce qui VIENT de la base — c'est la protection du
  // chantier 34, et elle est juste. Mais depuis que ces séries s'affichent comme
  // faites, l'utilisateur peut les dévalider : sans retirer `source`, la ligne
  // resterait « venue de la base », donc en base, et la case se recocherait à la
  // réouverture. Un geste qui ne fait rien est pire qu'un geste absent.
  //
  // `source: null` dit exactement ce qui vient de se passer : cette ligne ne
  // vient plus de la base. Revalidée, elle repart comme une ligne de l'app
  // (`lignes()` écrit `source || 'app'`) — ce qu'elle est devenue.
  function devalider(seance, iExo, iSerie) {
    return avecSerie(seance, iExo, iSerie, { validee_a: null, repos_s: null, source: null });
  }

  // Dévalider puis revalider RÉÉCRIT `validee_a` (§7.5) : la série a été refaite
  // plus tard, elle ne garde pas sa place d'origine dans les tours.

  function derniereValidation(seance) {
    var max = null;
    toutesLesSeries(seance).forEach(function (s) {
      if (!s.serie.validee_a) return;
      var d = new Date(s.serie.validee_a);
      if (isNaN(d.getTime())) return;
      if (!max || d.getTime() > max.getTime()) max = d;
    });
    return max;
  }

  // ══ 147 (23/10/2026, décision d'Aurélien) — UNE SÉANCE TROP LONGUE : L'APP LE DIT ET DEMANDE ═══════════
  //
  // ECRAN-SAISIE §7 septies.4. PURE : « maintenant » (ou la fin choisie en Édition) est un PARAMÈTRE. L'écran ne
  // calcule rien, il lit ce que cette fonction rend. Elle décide de l'ALERTE, jamais d'une écriture.
  //   · La séance compte au moins un exercice FAIT qui n'est pas une sortie (`THModele.estExerciceSortie`) : une
  //     randonnée, un trail, un vélo seuls ne demandent JAMAIS rien, leur durée est réelle.
  //   · ET (a) elle dure plus de 5 h (strict), OU (b) — « Terminer » seulement — sa dernière série validée date de
  //     plus d'1 h (strict).
  //   · Sans série validée (la séance vide de 137) : null, la feuille « Aucune série validée » reste la sienne.
  // `mode` : 'terminer' (défaut) ou 'edition' (la fin choisie ; pas de dernière série à proposer, l'Édition fixe déjà
  // `validee_a`). Rend null ou `{ duree_ms, duree, longue, derniere }` ; `derniere` (iso) n'est rendue que si
  // « Terminer à <heure> » est proposable (mode 'terminer', dernière série de plus d'1 h avant la fin).
  var SEUIL_DERNIERE_SERIE_MS = 3600000;
  function seuilSeanceLongue() { return racine.THModele.SEANCE_LONGUE_MS; }   // 5 h : la borne de `Modele`, jamais une copie

  // « 6 h 12 » : la durée, en heures et minutes, comme l'heure de l'app.
  function dureeDite(ms) { return racine.THModele.dureeEnMinutes(ms / 60000); }

  // Au moins un exercice FAIT qui n'est pas une sortie (randonnée, trail, vélo : leur durée est réelle, rien ne se demande).
  function aUneSerieDeMuscu(seance, index) {
    return toutesLesSeries(seance).some(function (p) {
      return partEnBase(p.serie) && !racine.THModele.estExerciceSortie((index || {})[p.exo.exercise_slug]);
    });
  }

  // 16/12/2026 (décision d'Aurélien, maquette « Fin d'une séance oubliée ») — UNE SÉANCE RESTÉE OUVERTE : la carte de l'accueil la propose
  // à la fin, sans rien écrire. MÊME fonction que la feuille de « Terminer » pour le prédicat de musculation (`aUneSerieDeMuscu`) et pour
  // l'heure proposée (la dernière série validée). PURE : « maintenant » est un paramètre. Rend `null` (rien à dire) ou
  // `{ derniere: iso | null, depuis_ms, duree_ms | null, vide }` :
  //   · une série de musculation validée dont la dernière date de plus de 6 h (strict) → `derniere` est l'heure de fin proposée ;
  //   · aucune série validée et un début de plus de 6 h → `vide` : seulement « Reprendre » et « Abandonner » (rien à terminer à une heure).
  // Une séance de sortie seule (rando, vélo) ne demande jamais rien. Seuil : décision du 16/12/2026, 6 h.
  var SEUIL_FIN_OUBLIEE_MS = 6 * 3600000;
  function finOubliee(seance, index, maintenant) {
    if (!seance || seance.statut === TERMINEE) return null;   // une séance finie, rouverte pour la corriger, n'est pas oubliée
    var t1 = maintenant instanceof Date ? maintenant.getTime() : Date.parse(maintenant);
    var t0 = Date.parse(seance.debut);
    if (isNaN(t1) || isNaN(t0)) return null;
    var derniere = derniereValidation(seance);
    if (!derniere) {
      if (toutesLesSeries(seance).some(function (p) { return partEnBase(p.serie); })) return null;
      return t1 - t0 > SEUIL_FIN_OUBLIEE_MS ? { derniere: null, depuis_ms: t1 - t0, duree_ms: null, vide: true } : null;
    }
    if (!aUneSerieDeMuscu(seance, index)) return null;
    var depuis = t1 - derniere.getTime();
    if (depuis <= SEUIL_FIN_OUBLIEE_MS) return null;
    return { derniere: derniere.toISOString(), depuis_ms: depuis, duree_ms: Math.max(0, derniere.getTime() - t0), vide: false };
  }

  function alerteDeDuree(seance, index, fin, mode) {
    if (!seance) return null;
    var edition = mode === 'edition';
    var t0 = Date.parse(seance.debut);
    var t1 = fin instanceof Date ? fin.getTime() : Date.parse(fin);
    if (isNaN(t0) || isNaN(t1)) return null;
    var derniere = derniereValidation(seance);
    if (!edition && !derniere) return null;
    if (!aUneSerieDeMuscu(seance, index)) return null;
    var duree = t1 - t0 - racine.THModele.pauseMs(pausesMesurees(seance));
    var longue = duree > seuilSeanceLongue();
    var ancienne = !edition && !!derniere && t1 - derniere.getTime() > SEUIL_DERNIERE_SERIE_MS;
    if (!longue && !ancienne) return null;
    return { duree_ms: duree, duree: dureeDite(duree), longue: longue,
             derniere: ancienne ? derniere.toISOString() : null };
  }

  // ══ « GARDER LA SÉANCE OUVERTE » ══ (30/12/2026, maquette validée, delta 2026-12-30-garder-la-seance-ouverte.md)
  // LA PAUSE : la personne l'a dite (le geste), et plus d'une heure passe entre deux séries validées. Moins d'une heure : elle est revenue tout de suite, c'est du temps de
  // séance. Un trou sans geste ne se devine pas (des séries notées d'un coup à la fin lui ressemblent). PURES.
  function instantsValides(seance) {
    return toutesLesSeries(seance).map(function (p) { return { fin: Date.parse(p.serie.validee_a), duree: (Number(p.serie.duree_s) || 0) * 1000 }; })
      .filter(function (x) { return !isNaN(x.fin); }).sort(function (a, b) { return a.fin - b.fin; });
  }
  function garderOuverte(seance, maintenant) { return noterGeste(seance, { geste: GESTE_PAUSE, a: maintenant.toISOString() }); }
  // Les gestes, chaque pause mesurée (`s`) : de la dernière série validée avant elle au début de la première d'après, ou à `maintenant` si rien n'a été refait (la barre d'une séance
  // en cours). Une pause d'une heure ou moins, ou sans suite, n'en est pas une : elle part. Un trou ne se retire qu'une fois, dit une fois ou plusieurs. Une pause déjà mesurée garde sa mesure.
  function pausesMesurees(seance, maintenant) {
    var faites = instantsValides(seance), trous = {};
    return gestesPropres(seance.gestes).filter(function (g) {
      if (g.geste !== GESTE_PAUSE || g.s) return true;
      var a = Date.parse(g.a), avant = faites.filter(function (x) { return x.fin <= a; }).pop(), apres = faites.filter(function (x) { return x.fin > a; })[0];
      var reprise = apres ? apres.fin - apres.duree : maintenant;
      if (!avant || trous[avant.fin] || !(reprise - avant.fin > SEUIL_DERNIERE_SERIE_MS)) return false;
      trous[avant.fin] = true;
      g.s = Math.round((reprise - avant.fin) / 1000);
      return true;
    });
  }
  // Le début que lit la durée de la barre : celui de la séance, poussé de ses pauses.
  function debutSansPause(seance, maintenant) {
    var pause = racine.THModele.pauseMs(pausesMesurees(seance, maintenant));
    return pause ? new Date(Date.parse(seance.debut) + pause).toISOString() : seance.debut;
  }

  function terminer(seance, fin) {
    var t = fin instanceof Date ? fin : new Date(fin || Date.now());
    return Object.assign({}, seance, { statut: TERMINEE, fin: t.toISOString(), gestes: pausesMesurees(seance) });
  }

  // ── Le tour atteint d'un superset (§2.7) ────────────────────────────────
  //
  // ⚠️ MONOTONE, ET C'EST TOUTE LA RAISON DE SON EXISTENCE.
  //
  // « Le tour avance quand toutes ses séries de travail sont validées, dans
  // n'importe quel ordre. **Dévalider ne fait pas reculer le tour** — asymétrie
  // assumée. » Une valeur qui se recalcule entièrement à chaque rendu
  // reculerait ; il faut donc une marque, et une marque qui ne descend jamais.
  //
  // Elle vit sur la séance — donc dans le brouillon, donc elle survit à l'app
  // tuée — et **nulle part ailleurs** : ni dans `lignes()`, ni dans
  // `ligneSession()`. Ce n'est pas une donnée de la séance, c'est où l'on en
  // est. Les étiquettes A1/B1, elles, ne sont stockées nulle part (§2.4) : elles
  // se recalculent à l'affichage.
  //
  // `faits` arrive déjà calculé (`THModele.toursFaitsParGroupe`) : ce module
  // reste pur et ignore tout des blocs.
  function avancerTours(seance, faits) {
    var f = faits || {};
    var tours = Object.assign({}, seance.tours || {});
    var change = false;
    Object.keys(f).forEach(function (cle) {
      var n = Number(f[cle]) || 0;
      if (n > (tours[cle] || 0)) { tours[cle] = n; change = true; }
    });
    return change ? Object.assign({}, seance, { tours: tours }) : seance;
  }

  function tourAtteint(seance, groupe) {
    if (groupe === null || groupe === undefined) return 0;
    return ((seance && seance.tours) || {})[String(groupe)] || 0;
  }

  // ── Lecture à plat ──────────────────────────────────────────────────────
  //
  // L'ordre d'affichage : exercice par exercice, série par série. C'est lui qui
  // donne le `rang`, et le rang commence à 1 (`sets_rang_positif`).
  function toutesLesSeries(seance) {
    var plat = [];
    (seance.exercices || []).forEach(function (exo, iExo) {
      (exo.series || []).forEach(function (serie, iSerie) {
        plat.push({ exo: exo, serie: serie, iExo: iExo, iSerie: iSerie, rang: plat.length + 1 });
      });
    });
    return plat;
  }

  // `travail` : les séries de travail FAITES, sur la règle unique
  // (`THSemaine.compteSeriesTravail`, celle de la carte, de la barre et de
  // la page d'exercice — PR 6 de la consolidation). « Faite » est
  // `partEnBase` : validée, ou importée — une séance importée rouverte en
  // modification disait « 0 série de travail » quand sa carte en disait 23.
  // `exercices` : le catalogue, pour la règle du volume (le tapis ne compte
  // pas) ; sans lui, rien n'est retranché.
  function compter(seance, exercices) {
    var plat = toutesLesSeries(seance);
    var faites = plat.filter(function (p) { return partEnBase(p.serie); })
      .map(function (p) { return Object.assign({}, p.serie, { exercise_slug: p.exo.exercise_slug }); });
    // 119 (audit du 16/10/2026, E12) — CE QUI PART SANS ÊTRE DE LA MUSCULATION : les séries de travail du cardio et des
    // sorties (le tapis, une randonnée), leur durée et leur distance. Une séance de cardio seul se terminait sur
    // « 0 série de travail enregistrée » alors que ses lignes partaient bien.
    var cat = racine.THModele.indexerExercices(exercices);
    var autres = { series: 0, duree_s: 0, distance_m: 0 };
    faites.forEach(function (x) {
      if (!racine.THModele.compteAuVolume(x) || racine.THSemaine.estSerieDeMusculation(x, cat[x.exercise_slug])) return;
      autres.series++;
      autres.duree_s += Number(x.duree_s) || 0;
      autres.distance_m += Number(x.distance_m) || 0;
    });
    return {
      series: plat.length,
      validees: plat.filter(function (p) { return !!p.serie.validee_a; }).length,
      travail: racine.THSemaine.compteSeriesTravail(faites, exercices),
      // Lot 2 (n° 2, 25/11/2026) — LES SÉRIES DE TRAVAIL PRÉVUES : la même règle (`compteSeriesTravail`, chauffes et sorties exclues) lue sur
      // TOUTES les lignes de la séance, faites ou non. « 7 sur 12 séries » : `travail` sur `prevues`. Une série ajoutée ou supprimée le fait bouger.
      prevues: racine.THSemaine.compteSeriesPrevues(plat.map(function (p) {
        return Object.assign({}, p.serie, { exercise_slug: p.exo.exercise_slug });
      }), exercices),
      horsMusculation: autres
    };
  }

  // 26/12/2026 (écrans légers) — tout est coché, chauffes comprises : le « Terminer » du haut devient le bouton plein, celui du bas ne l'est plus.
  function toutEstCoche(compte) { return !!compte && compte.series > 0 && compte.validees >= compte.series; }

  // ECRAN §7 septies.4 et §3 ter.5 (prompt 131, écran 6) — LA DONNÉE FACULTATIVE RESTÉE VIDE, une seule : la
  // PREMIÈRE, dans l'ordre de la séance, sur une série de travail validée — un champ en plus du catalogue (D+,
  // étages, dans l'ordre de `THModele.champsDeSerie`), sinon la distance d'un `distance_temps` dont la durée est
  // remplie. Une donnée obligatoire bloque déjà la série et n'arrive jamais ici. Rend `{ iExo, iSerie, slug, nom }`
  // (`nom` : le champ, `CHAMPS_MESURE`), ou `null`. `exercices` : le catalogue. `enMinutes` (26/12/2026) : comme `faits.ceQuiManque`, la distance n'est pas réclamée.
  function donneeFacultativeVide(seance, exercices, enMinutes) {
    var M = racine.THModele;
    var cat = M.indexerExercices(exercices || []);
    var vide = function (v) { return v === null || v === undefined || v === ''; };
    var plat = toutesLesSeries(seance || {});
    for (var k = 0; k < plat.length; k++) {
      var p = plat[k];
      if (!p.serie || !p.serie.validee_a || !M.estTravail(p.serie)) continue;
      var exo = cat[p.exo.exercise_slug];
      var noms = M.champsDeSerie(exo);
      var g = M.gabaritDe(exo);
      var candidats = noms.slice(g.champs.length);
      if (!enMinutes && g.mesure === 'distance_temps' && !vide(p.serie.duree_s)) candidats.push('distance_km');
      for (var j = 0; j < candidats.length; j++) {
        var c = M.champDeMesure(candidats[j]);
        if (c && !c.sansRelance && vide(p.serie[c.cle])) {
          return { iExo: p.iExo, iSerie: p.iSerie, slug: p.exo.exercise_slug, nom: candidats[j] };
        }
      }
    }
    return null;
  }

  // 115 (audit du 16/10/2026, E4 ; décision d'Aurélien D10) — LES SÉRIES REMPLIES, PAS VALIDÉES. Une valeur
  // tapée (charge, reps, durée, distance) sur une ligne qui ne part pas en base (`partEnBase`) : « Terminer » la
  // laisserait derrière lui sans un mot (§5.2 : seul ce qui est validé entre dans la séance enregistrée). La
  // feuille de fin le dit d'abord. Les INTENTIONS (`reps_visees`, `charge_cible_kg`, `duree_cible_s`…) et les
  // fantômes du plan ne sont pas des valeurs tapées : une ligne qui ne porte qu'eux est vide. Rend les positions,
  // dans l'ordre de la séance.
  // Prompt 131 — les colonnes tapées sont celles de `THModele.colonnesDeSerie()` (D+ et étages
  // compris) : la table des champs, pas une liste recopiée.
  function rempliesNonValidees(seance) {
    var tapes = colonnesDeMesure();
    return toutesLesSeries(seance).filter(function (p) {
      if (!p.serie || partEnBase(p.serie)) return false;
      return tapes.some(function (c) {
        var v = p.serie[c];
        return v !== null && v !== undefined && v !== '';
      });
    }).map(function (p) { return { iExo: p.iExo, iSerie: p.iSerie }; });
  }

  // ══ CE QU'IL RESTE À FAIRE, ET LE RACCOURCI EN COURS DE SÉANCE (23/12/2026, MOTEUR « Delta du 23/12/2026 — le temps restant ») ═════════
  //
  // « Il me reste 20 minutes » : la MÊME compression que « J'ai peu de temps » (`Moteur.raccourcirRoutine`, `Moteur.appliquerRaccourci`, jamais une
  // seconde règle), appliquée à ce qui reste. Une série est « à faire » quand elle n'est ni validée, ni venue de la base, ni déjà remplie
  // (`rempliesNonValidees` : ce que la personne a tapé reste). `resteAFaire` rend une pseudo-routine au vocabulaire des routines (chaque exercice de
  // la séance, à sa place, ne portant que ses séries à faire ; `id` = son rang dans la séance) : `Moteur.structureDeRoutine` la lit telle quelle,
  // et les exercices finis y valent zéro, mais gardent leur place (les paires de voisins d'un superset restent des voisins de la séance).
  function estAFaire(serie, tapes) {
    if (!serie || partEnBase(serie)) return false;
    return !tapes.some(function (c) { var v = serie[c]; return v !== null && v !== undefined && v !== ''; });
  }
  // 23/12/2026 (SEQ-2) — UNE CHAUFFE PAS COCHÉE D'UN EXERCICE ENTAMÉ N'EST PLUS À FAIRE : on ne s'échauffe pas après le travail. « Entamé » se lit
  // dans l'exercice : une série placée après elle est déjà faite. La ligne reste à l'écran, la coupe ne la touche pas ; elle ne compte plus.
  function chauffePassee(series, j) {
    if (racine.THModele.typeDe(series[j]) !== 'echauffement') return false;
    for (var k = j + 1; k < series.length; k++) if (partEnBase(series[k])) return true;
    return false;
  }
  // Les séries à faire de chaque exercice, telles que la séance les porte, à leur place.
  function lignesAFaire(seance) {
    var tapes = colonnesDeMesure();
    return ((seance && seance.exercices) || []).map(function (e) {
      var series = e.series || [];
      return series.filter(function (q, j) { return estAFaire(q, tapes) && !chauffePassee(series, j); });
    });
  }
  // 23/12/2026 (SEQ-1, SEQ-3) — `series` est au VOCABULAIRE DES ROUTINES, par la table des routines (`THRoutines.enSaisie`, jamais une seconde) :
  // une ligne de séance porte sa durée visée sous le nom de la base (`duree_cible_s`), que la structure ne lit pas (un tapis de 20 min valait 0),
  // et une série de test, qui n'est pas un type de routine, y compte comme une série de travail (son temps est dû). `lignes` : les mêmes séries,
  // telles que la séance les porte, au même rang (ce que `appliquerLeRaccourci` retire ou garde). `exemptes` : les exercices dont une série de
  // test reste à faire ; la coupe ne les touche pas (`Moteur.raccourcirRoutine`, son troisième argument), une mesure ne part jamais sans un mot.
  function resteAFaire(seance) {
    var M = racine.THModele, enSaisie = racine.THRoutines.enSaisie, exemptes = [];
    var exercices = lignesAFaire(seance).map(function (lignes, i) {
      var e = seance.exercices[i];
      if (lignes.some(function (q) { return M.estTest(q); }) && exemptes.indexOf(e.exercise_slug) < 0) exemptes.push(e.exercise_slug);
      return { id: i, exercise_slug: e.exercise_slug, repos_cible_s: e.repos_cible_s === undefined ? null : e.repos_cible_s,
               groupe_superset: e.groupe_superset === undefined ? null : e.groupe_superset,
               series: lignes.map(enSaisie), lignes: lignes };
    });
    return { exercices: exercices, exemptes: exemptes };
  }
  // Combien d'exercices attendent encore, sans une seule série faite (« 1 sur 3 exercices »).
  function exercicesPasFaits(seance) {
    return lignesAFaire(seance).filter(function (l, i) { return l.length > 0 && !seance.exercices[i].series.some(partEnBase); }).length;
  }
  // Applique le résultat d'un raccourci (`applique` = `Moteur.appliquerRaccourci(resteAFaire(seance), resultat)`) à la SÉANCE : seules des séries « à
  // faire » partent (jamais une série faite, validée ou remplie), un exercice sans plus aucune série s'en va, un superset ou un repos raccourci
  // s'écrit sur la ligne. La séance reçue n'est jamais modifiée.
  // 23/12/2026 (SEQ-4) — RIEN NE PART, RIEN NE S'ÉCRIT : la séance est rendue telle quelle, sans geste `raccourci`.
  function appliquerLeRaccourci(seance, reste, applique) {
    var seriesComptees = function (e) { return (e.series || []).map(racine.THModele.typeLu).filter(racine.THModele.estSerieComptee).length; };
    var gardes = {}, touche = false;
    ((applique && applique.routine && applique.routine.exercices) || []).forEach(function (x) { gardes[x.id] = x; });
    var exos = (seance.exercices || []).map(function (e, i) {
      var r = reste.exercices[i];
      if (!r || !r.series.length) return e;                       // rien à faire ici : l'exercice reste tel quel
      var x = gardes[i];
      // Ce que la coupe garde, redit en séries de la séance (même rang que dans `r.series`). Retiré : aucune série à faire ne reste.
      var gardees = (x ? x.series : []).map(function (q) { return r.lignes[r.series.indexOf(q)]; });
      var exo = copie(e);
      exo.series = (e.series || []).filter(function (q) { return r.lignes.indexOf(q) < 0 || gardees.indexOf(q) >= 0; });
      if (exo.series.length !== (e.series || []).length) touche = true;
      // Dans le brouillon seulement, comme `allegees` : « Pourquoi » dit alors que c'est la coupe, pas la personne, qui a retiré les séries.
      if (seriesComptees(exo) < seriesComptees(e)) exo.gardeesParLaCoupe = seriesComptees(exo);
      delete exo.allegees;   // le temps manque : les séries retirées par la décharge ne reviennent plus
      if (x) {
        if (x.groupe_superset !== undefined && x.groupe_superset !== r.groupe_superset) { exo.groupe_superset = x.groupe_superset; touche = true; }
        if (x.repos_cible_s !== undefined && x.repos_cible_s !== r.repos_cible_s) { exo.repos_cible_s = x.repos_cible_s; touche = true; }
      }
      return exo;
    });
    if (!touche) return seance;
    // Un exercice qui n'a plus aucune série s'en va. Comme au démarrage (`creerSeance`), sa ligne de routine est notée dans `raccourcie.retires` :
    // la question de fin ne propose jamais de la retirer de la routine, et le geste `raccourci` s'écrit avec la séance (le coach de la semaine
    // le lit comme « J'ai peu de temps »). Une séance déjà raccourcie au départ garde son souvenir ; on y ajoute seulement les lignes retirées.
    // 23/12/2026 (SEQ-5) — la ligne d'un REMPLAÇANT est celle dont il tient la place (`ligneTenue`) : « Machine prise », puis la coupe.
    var partis = exos.filter(function (e) { return (e.series || []).length === 0; });
    var suivants = exos.filter(function (e) { return (e.series || []).length > 0; });
    var sortie = normaliserGroupes(avecExercices(seance, suivants));
    var ids = partis.map(ligneTenue).filter(function (x) { return x !== null; });
    if (ids.length) {
      var avant = seance.raccourcie || {};
      sortie = Object.assign({}, sortie, { raccourcie: Object.assign({}, avant, { retires: (avant.retires || []).concat(ids) }) });
    }
    return noterGeste(sortie, { geste: 'raccourci', retires: partis.map(function (e) { return e.exercise_slug; }) });
  }
  // Ce que le raccourci retire, dit en séries : le nombre de séries à faire avant et après (pour la phrase de l'écran).
  function nombreDeSeriesAFaire(seance) {
    return lignesAFaire(seance).reduce(function (n, lignes) { return n + lignes.length; }, 0);
  }

  // ══ LA DURÉE DE LA BARRE DE SÉANCE (62, ECRAN-SAISIE §7 octies bis) ══════
  //
  // ⚠️ ELLE SE RECALCULE TOUJOURS DEPUIS `debut`, JAMAIS PAR UN COMPTEUR QU'ON
  // INCRÉMENTE. Une app mise en veille puis rouverte, un minuteur du navigateur
  // retardé de deux minutes : un compteur aurait dérivé, une soustraction ne le
  // peut pas. C'est la règle du chronomètre de repos (`depuis`), appliquée ici.
  //
  // Les minutes sont ARRONDIES, comme l'était le bandeau avant la barre (le
  // texte « N min » ne change pas d'un octet) : une date invalide ou une date
  // d'avant le départ — horloge réglée à la main — valent zéro, jamais un
  // nombre négatif ni « NaN min ».
  function minutesEcoulees(debut, maintenant) {
    var d = debut ? new Date(debut) : null;
    if (!d || isNaN(d.getTime())) return 0;
    var t = maintenant === undefined ? Date.now() : Number(maintenant);
    if (!isFinite(t)) return 0;
    return Math.max(0, Math.round((t - d.getTime()) / 60000));
  }

  // Dans combien de millisecondes `minutesEcoulees` change-t-elle de valeur ?
  // Le rafraîchissement se pose EXACTEMENT là : ni une seconde trop tôt (un
  // réveil pour rien), ni une demi-minute trop tard (une durée qui retarde).
  // Borné à une seconde par le bas — une horloge étrange ne fait pas tourner le
  // minuteur à vide — et à une minute et demie par le haut.
  var MARGE_MINUTE_MS = 50;
  function delaiProchaineMinute(debut, maintenant) {
    var d = debut ? new Date(debut) : null;
    var t = maintenant === undefined ? Date.now() : Number(maintenant);
    if (!d || isNaN(d.getTime()) || !isFinite(t)) return 60000;
    var ecoule = t - d.getTime();
    var m = Math.max(0, Math.round(ecoule / 60000));
    var delai = (m + 0.5) * 60000 - ecoule + MARGE_MINUTE_MS;
    return Math.min(90000, Math.max(1000, delai));
  }

  // ── Ce qui part en base ─────────────────────────────────────────────────
  //
  // ⚠️ « VALIDÉE » N'EST PAS LE BON CRITÈRE, ET ÇA A COÛTÉ LE CORPUS ENTIER.
  //
  // Ce filtre ne retenait que `validee_a`. Or les 28 103 séries importées ont
  // `validee_a` À NULL — la contrainte `sets_validee_si_saisie` ne l'exige que
  // pour `source = 'app'`. Pour une séance importée, `lignes()` rendait donc
  // une liste VIDE ; `remplacerSeries` lit « absente de la liste » comme
  // « supprimée » ; et le geste « Modifier » effaçait les 23 séries de la
  // séance, en silence, avec un 201 et un « À jour » à l'écran.
  //
  // La question n'est pas « cette série a-t-elle été validée ? » mais
  // « cette série doit-elle EXISTER en base ? ». Deux raisons, et deux
  // seulement : elle a été validée dans l'app, ou elle VIENT de la base.
  // Une série importée a été faite ; `validee_a` dit seulement qu'on ne sait
  // pas quand.
  //
  // Une case vide jamais validée reste dehors — c'était vrai et ça le reste :
  // elle n'a pas de `source`, elle ne vient de nulle part.
  function partEnBase(serie) {
    if (!serie) return false;
    if (serie.validee_a) return true;
    // `source` ne vaut quelque chose que si la ligne a été LUE en base.
    return !!serie.source && serie.source !== 'app';
  }

  // ⚠️ LES RANGS D'ORIGINE, QUAND ILS SONT TOUS LÀ ET TOUS DISTINCTS.
  //
  // `toutesLesSeries` numérote par POSITION DANS LE MODÈLE. Or le modèle d'une
  // séance importée est reconstruit par `construireBlocs`, qui GROUPE par
  // exercice tant qu'aucune chronologie n'existe — mesuré : 53 blocs de la base
  // sont entrelacés (A1 B1 A2 B2) contre 1 031 groupés. Renuméroter par
  // position aplatirait ces 53 blocs, sur 47 séances : une altération
  // silencieuse de l'ordre enregistré, à l'occasion d'une simple correction.
  //
  // On garde donc les rangs lus en base quand la séance est intacte, et on
  // renumérote dès qu'elle ne l'est plus (une série ajoutée n'a pas de rang
  // d'origine, une série retirée en laisse un absent). La règle est la même
  // dans les deux cas : les rangs doivent être TOUS connus et TOUS distincts,
  // sinon on repart de 1 — `sets_rang_positif` et `sets_rang_unique` ne
  // tolèrent rien d'autre.
  function rangsDeSortie(plat) {
    var portes = plat.map(function (p) { return p.serie.rang_origine; });
    var tous = portes.every(function (r) { return typeof r === 'number' && r >= 1; });
    var distincts = new Set(portes).size === portes.length;
    // ⚠️ LE REPLI EST LA POSITION DANS L'ÉNUMÉRATION COMPLÈTE, PAS DANS LA
    // LISTE FILTRÉE. Dévalider une série ne RESSERRE pas les rangs (§7.5) :
    // la ligne dévalidée quitte la base mais garde sa place dans la séance, et
    // celles qui la suivent ne bougent pas. Renuméroter sur la liste filtrée
    // ferait bouger le rang d'une série que personne n'a touchée.
    return (tous && distincts) ? portes : plat.map(function (p) { return p.rang; });
  }

  // ⚠️ CE QUE LE CACHE DE LECTURE DOIT OUBLIER (chantier 35, D1).
  //
  // Le pendant local de `Donnees.remplacerSeries` : celui-là met la BASE à
  // l'image de la séance, celui-ci dit ce que le CACHE doit en retirer. Sans
  // lui, une série supprimée restait dans le cache pour toujours — `sets` se
  // synchronise à l'INCRÉMENT (`created_at`/`modifie_a`) et une ligne effacée ne
  // revient par définition jamais dire qu'elle n'est plus là. L'écran la
  // remontrait, et la correction suivante la RÉÉCRIRAIT en base.
  //
  // ⚠️ LE PÉRIMÈTRE EST LA SÉANCE, ET RIEN QU'ELLE. Une série d'une AUTRE
  // séance n'est jamais candidate : elle n'est pas dans `lignes(seance)` par
  // construction, et la confondre viderait le cache de tout le reste.
  function idsRetires(seriesEnCache, seance) {
    if (!seance) return [];
    var gardes = {};
    lignes(seance).forEach(function (l) { gardes[l.id] = true; });
    return (seriesEnCache || []).filter(function (s) {
      return s && s.session_id === seance.id && !gardes[s.id];
    }).map(function (s) { return s.id; });
  }

  function lignes(seance) {
    var plat = toutesLesSeries(seance).filter(function (p) { return partEnBase(p.serie); });
    var rangs = rangsDeSortie(plat);
    // ⚠️ L'UNICITÉ, PAS SEULEMENT LA PRÉSENCE (chantier 34, défaut D4).
    //
    // La garde du chantier 33 vérifiait qu'un identifiant existe. Elle ne
    // vérifiait pas qu'il soit UNIQUE — et depuis que `serieVide` accepte une
    // chaîne, une boucle qui lui passe la même chaîne produit N séries portant
    // la MÊME clé primaire. `sets_pkey` répond 23505, code DÉFINITIF, donc la
    // file se bloque et la séance est perdue. Sauvé jusqu'ici par la seule
    // discipline des sites d'appel : c'est la définition d'une garantie
    // apparente, et c'est la dernière porte avant le fil.
    var vus = {};
    plat.forEach(function (p) {
      if (sansIdentifiant(p.serie)) {
        throw new Error('Série sans identifiant (' + p.exo.exercise_slug +
          ', rang ' + p.rang + ') : elle ne peut pas être envoyée.');
      }
      if (vus[p.serie.id]) {
        throw new Error('Deux séries portent le même identifiant (' + p.serie.id +
          ', ' + p.exo.exercise_slug + ') : elles ne peuvent pas être envoyées.');
      }
      vus[p.serie.id] = true;
    });
    return plat
      .map(function (p, i) {
        return {
          id: p.serie.id,
          session_id: seance.id,
          user_id: seance.user_id,
          exercise_slug: p.exo.exercise_slug,
          // ⚠️ LA PROVENANCE NE SE RÉÉCRIT PAS. Corriger une charge ne rend pas
          // la série « saisie dans l'app » : elle reste ce qu'elle est. Et la
          // repasser en `'app'` exigerait un `validee_a`
          // (`sets_validee_si_saisie`), qu'une ligne importée n'a pas — 23514,
          // définitif, file bloquée.
          source: p.serie.source || 'app',
          type_serie: p.serie.type_serie || 'travail',
          charge_kg: p.serie.charge_kg,
          reps: p.serie.reps,
          // Toujours envoyées, y compris à null : la mesure décide de ce qui
          // est REMPLI, pas de ce qui est ENVOYÉ. Omettre la colonne laisserait
          // une valeur périmée en base après un changement d'exercice.
          duree_s: p.serie.duree_s === undefined ? null : p.serie.duree_s,
          distance_m: p.serie.distance_m === undefined ? null : p.serie.distance_m,
          // Prompt 131 — le D+ et les étages, toujours envoyés, à null compris (même raison).
          denivele_m: p.serie.denivele_m === undefined ? null : p.serie.denivele_m,
          etages: p.serie.etages === undefined ? null : p.serie.etages,
          // 268 (B) — la pente moyenne du tapis, toujours envoyée, à null compris (même raison).
          pente_pct: p.serie.pente_pct === undefined ? null : p.serie.pente_pct,
          // 132 — le nom de l'élastique (une série notée par nom), toujours envoyé, à null compris.
          elastique: p.serie.elastique === undefined ? null : p.serie.elastique,
          rpe: p.serie.rpe,
          ressenti: p.serie.ressenti,
          // La note de l'EXERCICE, projetée sur chaque série — c'est la forme
          // que la base porte déjà (185 couples sur 196). Une note propre à la
          // série la remplace quand elle existe : les 11 couples restants.
          // Toujours envoyée, y compris à null, pour la même raison que la
          // durée et la distance — omettre la colonne laisserait une valeur
          // périmée en base après une note effacée.
          note: noteDeSerie(p.exo, p.serie),
          // ⚠️ SANS ELLE, LE SUPERSET DISPARAÎT À L'ENREGISTREMENT. La séance
          // s'afficherait entrelacée pendant qu'on la fait, puis en exercices
          // séparés au détail — deux lectures contradictoires de la même
          // séance. `groupe_superset` n'est pas écrit par un geste : il vient
          // de la routine et il la suit jusqu'en base.
          groupe_superset: p.exo.groupe_superset === undefined ? null : p.exo.groupe_superset,
          validee_a: p.serie.validee_a,
          rang: rangs[i],
          repos_s: p.serie.repos_s,
          // §9.20 — la marque de l'OCCURRENCE, sur chacune de ses séries (déjà
          // validées et à venir) : une donnée de la série, la charge et les reps
          // ne changent pas. Toujours envoyée : `false` efface une marque.
          douleur: false,   // `sets.douleur` n'est plus lu (« J'ai mal » est retiré) ; la colonne reste écrite à false, comme avant
          // PR 2 — la marque « Sans coach cette fois » (colonne facultative, `donnees.js`) : toujours envoyée, `false` efface le geste.
          sans_coach: occurrenceSansCoachChoisie(p.exo),
          autre_machine: occurrenceAutreMachine(p.exo),
          occurrence: uuidDOccurrence(p.exo.occurrence),
          // 185 (v2_116) — la série « Non, ne compte pas » : gardée au journal, exclue du calcul. Toujours envoyée, `false` compris
          // (la colonne est NOT NULL) ; jamais déduite d'autre chose que de ce que l'utilisateur a répondu.
          hors_calcul: p.serie.hors_calcul === true,
          // 21/11/2026 (MOTEUR §9.32, I253) — la marque de la série de mesure, posée par « Ajouter ces lignes » seulement. Toujours envoyée,
          // `false` compris (la colonne est NOT NULL) ; facultative tant que la migration n'est pas passée (`donnees.js`).
          serie_de_mesure: p.serie.serie_de_mesure === true
        };
      });
  }

  // PR 2 « SANS COACH PAR EXERCICE » — UNE marque de silence. `occurrenceSansCoach` est LE prédicat du SILENCE et de la NEUTRALITÉ (plan :
  // aucune ligne, pari, message, carte, calage ; moteur : la séance-exercice ne vote pas) : la marque posée par le geste « Sans coach cette
  // fois ». Une occurrence relue de la base la tient de ses séries (une ancienne `sets.douleur` n'est plus lue, 15/12/2026). `occurrenceSansCoachChoisie`
  // en est le synonyme : c'est elle que « Remettre le coach » retire et que l'envoi écrit dans `sets.sans_coach`.
  function marqueSansCoachPosee(exo) {
    if (!exo) return false;
    if (exo.sans_coach === true) return true;
    return (exo.series || []).some(function (s) { return !!s && s.sans_coach === true; });
  }
  function occurrenceSansCoach(exo) {
    return marqueSansCoachPosee(exo);
  }
  function occurrenceSansCoachChoisie(exo) {
    return occurrenceSansCoach(exo);
  }

  // « Sans coach cette fois » : la marque de silence de l'occurrence `iExo`, pour la séance. Ses séries déjà validées la reçoivent aussi
  // (elles repartent en base par la file, comme une série corrigée) ; leurs charges et leurs reps ne changent pas.
  function marquerSansCoach(seance, iExo) {
    var exos = (seance.exercices || []).slice();
    var exo = exos[iExo];
    if (!exo || exo.sans_coach === true) return seance;
    seance = quitterLaTentative(seance, iExo); exos = seance.exercices.slice(); exo = exos[iExo];
    exos[iExo] = Object.assign({}, exo, { sans_coach: true,
      series: (exo.series || []).map(function (sr) { return Object.assign({}, sr, { sans_coach: true }); }) });
    return avecExercices(seance, exos);
  }

  // « Remettre le coach » : l'EXACT INVERSE de `marquerSansCoach`. Une occurrence qui n'a pas la marque revient INCHANGÉE.
  function retirerSansCoach(seance, iExo) {
    var exos = (seance.exercices || []).slice();
    var exo = exos[iExo];
    if (!exo || !occurrenceSansCoachChoisie(exo)) return seance;
    exos[iExo] = Object.assign({}, exo, { sans_coach: false,
      series: (exo.series || []).map(function (sr) { return Object.assign({}, sr, { sans_coach: false }); }) });
    return avecExercices(seance, exos);
  }

  // 31/12/2026 — « AUTRE MACHINE AUJOURD'HUI » : la marque de l'OCCURRENCE (toutes ses séries, faites et à venir). `occurrenceAutreMachine` est sa seule lecture dans la séance ;
  // la règle (lesquelles, quand le demander) vit dans `autre-machine.js`.
  function occurrenceAutreMachine(exo) {
    return !!exo && (exo.autre_machine === true || (exo.series || []).some(racine.THModele.estAutreMachine));
  }
  // Pose (`oui`) ou retire la marque. Les séries faites repartent en base par la file ; leurs charges et leurs reps ne changent pas.
  function marquerAutreMachine(seance, iExo, oui) {
    var exos = (seance.exercices || []).slice(), exo = exos[iExo];
    if (!exo || occurrenceAutreMachine(exo) === oui) return seance;
    if (oui) { seance = quitterLaTentative(seance, iExo); exos = seance.exercices.slice(); exo = exos[iExo]; }
    exos[iExo] = Object.assign({}, exo, { autre_machine: oui,
      series: (exo.series || []).map(function (sr) { return Object.assign({}, sr, { autre_machine: oui }); }) });
    var s = avecExercices(seance, exos);
    // Sa réponse à « Ta charge habituelle ? » parlait de l'autre machine.
    if ((s.habituelles || {})[exo.exercise_slug] !== undefined) {
      var h = Object.assign({}, s.habituelles);
      delete h[exo.exercise_slug];
      s = Object.assign({}, s, { habituelles: h });
    }
    return s;
  }

  // 187 (MOTEUR §9.21 bis) — « Ta charge habituelle ? » : la réponse de CETTE séance, par exercice — un nombre de kg, ou `0`
  // (« Je ne sais pas : on la trouve ensemble »). Elle vit dans le brouillon, comme le choix de la carte de reprise : ce
  // n'est pas une série, rien n'en est écrit en base ; le plan la lit pour PROPOSER (en gris) la première série.
  function poserHabituelle(seance, slug, valeur) {
    var h = {};
    Object.keys(seance.habituelles || {}).forEach(function (k) { h[k] = seance.habituelles[k]; });
    h[slug] = valeur;
    return Object.assign({}, seance, { habituelles: h });
  }

  // L'identifiant d'occurrence de l'app est `o-<uuid>` (l'identifiant de sa
  // première série) ; la colonne `sets.occurrence` est un uuid. On écrit le
  // uuid, et NULL pour une occurrence qui n'en porte pas (un exercice posé sans
  // série) : la relecture retombe alors sur le regroupement par voisinage.
  var UUID = /^[0-9a-f]{8}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{12}$/i;
  function uuidDOccurrence(occurrence) {
    var o = typeof occurrence === 'string' ? occurrence.replace(/^o-/, '') : '';
    return UUID.test(o) ? o : null;
  }

  // ⚠️ LA DÉCLARATION NE DOIT PAS POUVOIR ÊTRE CONTOURNÉE (chantier 34).
  //
  // `donnees.js` construit ses `select` depuis `COLONNES_SET`/`COLONNES_SESSION`,
  // donc la liste LUE est un sur-ensemble de la liste DÉCLARÉE par construction.
  // Reste l'autre moitié de l'écart : `lignes()` et `ligneSession()` construisent
  // leur objet à la main, et rien n'obligerait une colonne ajoutée là à entrer
  // aussi dans la déclaration. C'est exactement par là que `ressenti` et
  // `repos_s` sont entrés en écriture sans entrer en lecture.
  //
  // On compare donc ce qui est ÉMIS à ce qui est DÉCLARÉ, sur une séance-sonde,
  // et on lève. Au démarrage, avant la moindre écriture — un écart découvert au
  // premier enregistrement se paierait en données.
  // Sorti de `verifierColonnes` pour être éprouvé sur de VRAIS écarts : une
  // vérification qu'on ne peut tester que sur du code juste ne prouve pas
  // qu'elle sait dire non.
  function ecartDeColonnes(quoi, emises, declarees) {
    var ecarts = [];
    emises.forEach(function (c) {
      if (declarees.indexOf(c) < 0) ecarts.push(quoi + ' : « ' + c + ' » est ÉCRITE et non déclarée');
    });
    declarees.forEach(function (c) {
      if (emises.indexOf(c) < 0) ecarts.push(quoi + ' : « ' + c + ' » est déclarée et jamais écrite');
    });
    return ecarts;
  }

  function verifierColonnes() {
    var sonde = {
      id: 's', user_id: 'u', debut: 'd', fin: null, titre: null, note: null,
      salle: null, legende: null, routine_id: null, statut: EN_COURS, source: 'hevy', source_ref: 'hevy:sonde', gestes: [],
      exercices: [{
        exercise_slug: 'x', groupe_superset: null, note: null,
        series: [Object.assign(serieVide('sonde'), {
          validee_a: 'v', source: 'app', rang_origine: 1
        })]
      }]
    };
    var ecarts = ecartDeColonnes('sets', Object.keys(lignes(sonde)[0] || {}), COLONNES_SET)
      .concat(ecartDeColonnes('sessions', Object.keys(ligneSession(sonde)), COLONNES_SESSION));
    if (ecarts.length) {
      throw new Error('Colonnes désaccordées — ce qui s\'écrit ne se relira pas : ' +
        ecarts.join(' · '));
    }
    return true;
  }

  function noteDeSerie(exo, serie) {
    var propre = texteOuNul(serie && serie.note);
    if (propre !== null) return propre;
    return texteOuNul(exo && exo.note);
  }

  function ligneSession(seance) {
    return {
      id: seance.id,
      user_id: seance.user_id,
      debut: seance.debut,
      fin: seance.fin,
      titre: texteOuNul(seance.titre, TITRE_MAX),
      // §7 septies.4 — déclarées à l'écran de fin. `salle_norme` est GÉNÉRÉE et
      // n'apparaît PAS ici : l'envoyer ferait échouer la requête.
      note: texteOuNul(seance.note),
      salle: texteOuNul(seance.salle, SALLE_MAX),
      legende: texteOuNul(seance.legende, LEGENDE_MAX),
      routine_id: seance.routine_id,
      // ⚠️ 69 — LA PROVENANCE D'UNE SÉANCE NE SE RÉÉCRIT PAS, comme celle de ses
      // séries (`lignes`). Elle était écrite `'app'` en dur : une séance Hevy
      // retouchée en Édition passait en `app` (les 3 séances d'août en `app`
      // avec une référence `hevy:`), et une séance importée serait partie en
      // `app`.
      source: seance.source || 'app',
      // La référence d'import (`hevy:<id>`), qu'une correction recopie telle
      // quelle (`reprendre`). Toujours envoyée, comme les autres colonnes.
      // ⚠️ Fenêtre connue : une ligne d'un cache écrit AVANT cette version ne
      // la porte pas ; corrigée hors ligne avant la première synchronisation
      // (qui relit `sessions` en entier), elle l'écrirait à null. L'anti-doublon
      // reconnaît encore la séance à la minute de son début.
      source_ref: seance.source_ref === undefined ? null : seance.source_ref,
      // Toujours explicite : le défaut de la colonne est 'terminee'.
      statut: seance.statut || EN_COURS,
      // 188-1 — les gestes, toujours envoyés (NOT NULL) : une séance sans geste part avec `[]`.
      gestes: gestesPropres(seance.gestes),
      prevu: Array.isArray(seance.prevu) ? seance.prevu : null
    };
  }

  // 225 — « AJOUTER UNE ACTIVITÉ » : une séance COURTE, faite d'une seule série validée, sur un exercice du catalogue mesuré au temps
  // (`temps`, `distance_temps`). Les mêmes tables que toute séance (`sessions`, `sets`) : rien de nouveau en base. L'intensité est un RPE
  // (`THMoteur.ACTIVITE_RPE` : légère 3, moyenne 6, intense 9), la distance facultative est en km. Pure : `options` = { id, userId, slug,
  // titre, minutes, km, intensite (clé), rpe (nombre, prime sur l'intensité), fin (Date, défaut maintenant), idSerie }. Rend la séance
  // TERMINÉE, ou `null` si la durée n'est pas un nombre de minutes entre 1 et 1 440 (aucune série sans durée n'est inventée).
  function activite(options) {
    var o = options || {};
    var min = Number(o.minutes);
    if (!o.slug || !isFinite(min) || min < 1 || min > 1440 || Math.floor(min) !== min) return null;
    var fin = o.fin instanceof Date ? o.fin : new Date(o.fin || Date.now());
    var debut = new Date(fin.getTime() - min * 60000);
    var m = racine.THMoteur;
    var rpe = o.rpe !== undefined && o.rpe !== null ? Number(o.rpe)
      : (m && m.ACTIVITE_RPE && Object.prototype.hasOwnProperty.call(m.ACTIVITE_RPE, o.intensite) ? m.ACTIVITE_RPE[o.intensite] : null);
    var id = o.idSerie || function () { return null; };
    var s = creer({ id: o.id, userId: o.userId, titre: o.titre || null, debut: debut.toISOString(), routine: null, idSerie: id });
    s = ajouterExercice(s, o.slug, id, { series: 1 });
    var champs = { duree_s: min * 60 };
    var km = o.km === undefined || o.km === null || o.km === '' ? null : Number(o.km);
    if (km !== null && isFinite(km) && km > 0) champs.distance_km = km;
    s = modifierSerie(s, 0, 0, champs);
    if (rpe !== null && isFinite(rpe) && rpe > 0 && rpe <= 10) s = definirEffort(s, 0, 0, { rpe: rpe });
    s = valider(s, 0, 0, fin);
    return terminer(s, fin);
  }

  // 193-3 — « JUSTE POUR AUJOURD'HUI » : la zone de plan d'UN exercice de la séance en cours (`null` : Automatique pour la journée). Une
  // copie, jamais en place ; rien n'est écrit en base (ni `sets`, ni `sessions` n'ont de colonne pour elle) : le brouillon de
  // l'appareil la garde jusqu'à la fin de la séance, qui alimente alors la sous-histoire de la zone FAITE. Une zone inconnue
  // vaut Automatique.
  function poserZoneDePlan(seance, iExo, zone) {
    if (!seance || !seance.exercices || !seance.exercices[iExo]) return seance;
    var exos = seance.exercices.slice();
    exos[iExo] = Object.assign({}, exos[iExo], { zone_plan: zoneDePlanValide(zone) });
    return Object.assign({}, seance, { exercices: exos });
  }

  // ══ 188-1 — LES GESTES DE LA SÉANCE (`sessions.gestes`, v2_118) ═══════════════════════════════════════════
  //
  // Ce que la personne a fait pour dévier de la routine, écrit AVEC la séance : le coach de la semaine
  // (`equilibres.js`) en tire ses causes en faits. Cinq gestes, et rien d'autre :
  //   · `raccourci`      — « J'ai peu de temps » : `{ geste, retires: [slugs] }` (les exercices retirés) ;
  //   · `machine_prise`  — « Machine prise » : `{ geste, slug, vers? }` (`vers` : le remplaçant, absent s'il n'y en a pas) ;
  //   · `remplacement`   — un remplacement à la main : `{ geste, slug, vers }` ;
  //   · `ajout_serie`    — une série ajoutée à la main : `{ geste, slug, n }` ;
  //   · `retrait`        — un exercice retiré à la main : `{ geste, slug }`.
  // Une liste, jamais deux fois le même geste fusionné : l'ordre des gestes est celui de la séance. Un geste mal formé
  // ne s'écrit pas (la colonne est un tableau, `CHECK jsonb_typeof = 'array'`).
  //   236 (MOTEUR §9.39) — la MESURE du coach en temps réel, pour recaler ses seuils : `rate_prise` / `rate_ignoree` (`{ slug, rang, bouton?, kg? }` ; `rate_ignoree` porte en plus `cas` et `boutons`, les clés proposées, vide = une phrase seule :
  //   la réaction sous la série `rang`, le bouton touché), `forme_ajustee` / `forme_gardee` (`{ slug, implicite? }` : la carte de la forme du jour
  //   posée sur l'exercice `slug`), `paris_cran` / `paris_retente` (`{ slug }`). `equilibres.js` ne lit que les cinq premiers.
  //   251 (D2) — la porte du cran : `cran_tente` (« Tenter 110 kg quand même », `{ slug, rang }` : la série qui a fermé la porte) et `cran_tente_annule`
  //   (« Annuler ») ; `plan.js` (`cranTenteDe`) les lit, `equilibres.js` non.
  //   253 (X2) — la veille d'une activité dure : `veille_legere` (« <barre> plus léger aujourd'hui », `{ slug }`) et `veille_legere_annulee` (« Changer ») ;
  //   une séance terminée qui garde un `veille_legere` non annulé est NEUTRE pour la suite (`Plan.veilleLegereDesGestes`), comme une séance ajustée à la forme.
  //   27/12/2026 — `rate_cause` (`{ slug, rang, serie, reps, cause? }`) : la réponse à « Qu'est-ce qui t'a arrêté ? » sous une série ratée de loin ; sans `cause`, la réponse est retirée
  //   (« Changer ma réponse »). `Moteur.avecLesCauses` est sa seule lecture.
  var GESTES_DU_COACH = ['rate_prise', 'rate_ignoree', 'rate_cause', 'forme_ajustee', 'forme_gardee', 'paris_cran', 'paris_retente', 'cran_tente', 'cran_tente_annule',
                         'veille_legere', 'veille_legere_annulee',
                         'cran_zero_tente', 'cran_zero_tente_annule',
                         'gros_retente', 'gros_retente_annulee'];
  // PR 4b (R-A, SPEC §1.10) — la sortie du plafond après un zéro : `cran_zero_tente` (« Tenter 102,5 kg », `{ slug, rang }`) et `cran_zero_tente_annule`
  // (« Annuler ») ; `plan.js` (`zeroTenteDe`) les lit : pour la séance, la consigne affichée est celle d'avant plafond. Aucune série passée n'est touchée.
  // 02/12/2026 (Q4, décision 125, MOTEUR §9.7 delta, I293) — « Retenter 6 kg » sur la carte des leviers d'un gros cran (`gros_retente`, `{ slug }`) et « Annuler » (`gros_retente_annulee`) :
  // pour la séance, UNE série est posée au cran ; `plan.js` (`retenteDe`) les lit, la routine ne change pas. `equilibres.js` ne les lit pas.
  // 237 (MOTEUR §9.41) — les chauffes : `chauffes_ajoutees` (« Ajouter »), `chauffes_auto` (ajoutées d'elles-mêmes), `chauffes_annulees`
  // (« Annuler ») — `{ slug }` ; le fait que `faits.chauffesAjoutees` relit. 237-bis : `chauffes_silence` (le 2e « Non merci » met l'exercice en silence,
  // dit une fois) et `chauffes_silence_annule` (« Annuler » retire ce refus).
  // 20/11/2026 (MOTEUR §9.15.5 delta) — `chauffe_plus` (`{ slug, serie }`) : « + Chauffe » sur un exercice qui a déjà ses chauffes ; la série
  // nommée est hors de la montée, chargée au milieu du dernier saut (I247).
  // 26/12/2026 (les habitudes) — `chauffes_refusees` (« Non merci »), `chauffe_retiree` (la dernière ligne pas faite, supprimée ; `de` : 'coach' posée par lui, 'routine'
  // écrite dans la routine, 'personne' ajoutée par elle) et `chauffes_remises` (« Me la reproposer »). Tous portent `place` ('premier' ou 'deja' : le muscle a déjà
  // travaillé), écrite CE JOUR-LÀ, et `neutre: true` un jour qui ne dit rien d'une habitude. `chauffes_annulees` porte `du_coach` quand il les avait posées d'office.
  // `chauffes_auto` peut porter `programme: true` (un programme du
  // coach, I250 : le fait « la personne les ajoute » ne le compte pas).
  var GESTES_CHAUFFES = ['chauffes_ajoutees', 'chauffes_auto', 'chauffes_annulees', 'chauffes_silence', 'chauffes_silence_annule', 'chauffe_plus', 'chauffes_refusees', 'chauffe_retiree', 'chauffes_remises'];
  var PLACES_DE_CHAUFFE = ['premier', 'deja'];
  // 26/12/2026 — la mobilité : « Non merci » (`neutre: true` un jour qui ne dit rien d'une habitude) et « Ajouter ». Sans exercice. `marqueDeLaMobilite`, leur seule lecture.
  var GESTES_MOBILITE = ['mobilite_refusee', 'mobilite_ajoutee'];
  var ORIGINES_DE_CHAUFFE = ['coach', 'routine', 'personne'];
  // 250 (L9, « Lire mes notes ») — les RÉPONSES de la personne aux propositions du coach sur ses notes : `note_prise` (✓), `note_refusee` (✕),
  // `note_annulee` (« Annuler »), `{ geste, slug, genre }`, `genre` ∈ `effort` · `type_serie` · `reglage` (sinon le geste ne s'écrit
  // pas). AUCUN TEXTE DE NOTE dans un geste. Écrits par `Seance.noterGeste` depuis `app.js`, jamais ailleurs ; `equilibres.js` ne les lit pas
  // (il ne lit que les cinq premiers gestes). Le carnet (A7) les compte par genre.
  var GESTES_NOTES = ['note_prise', 'note_refusee', 'note_annulee'];
  var GENRES_NOTES = ['effort', 'type_serie', 'reglage'];
  // PR 2 — « Sans coach cette fois » et « Remettre le coach » : `{ geste, slug }` (mesure ; la marque elle-même vit sur l'occurrence).
  var GESTES_SANS_COACH = ['sans_coach', 'coach_remis'];
  // 23/12/2026 — `calage_question` (`{ slug }`) : la recherche de charge a POSÉ la question « Il t'en restait combien ? » sur cet exercice, dans cette séance (écrit au geste de validation, jamais au rendu). Le moteur compte les séances où elle est restée sans réponse (`chargeARechercher` : deux de suite arrêtent la recherche). Aucune colonne : `sessions.gestes`.
  // 24/12/2026 — `vise` : les reps visées par la recherche (`x.calage.n`). La base ne garde pas la visée d'une série : sans elle, la séance d'après ne pourrait pas relire si la charge a été trouvée (`chargeDeLaRecherche`).
  // 24/12/2026 (les essais guidés) — `essai_de_plus` (`{ slug, serie }`) : « Un essai de plus » a posé la série `serie` (jamais lu comme « + Série » : la routine ne change pas) ;
  // `essai_refus` (`{ slug }`) : « M'arrêter là » ; `barre_gardee` (`{ slug }`) : « Garder cette barre ». `plan.js` (`calageDuPlan`) les lit.
  // 29/12/2026 (la barre trop lourde) — `barre_halteres` (`{ slug: la barre, vers: les haltères }`) : ils tiennent sa place aujourd'hui ; puis `barre_routine` (« Oui, changer ma routine », avec les routines
  // changées) ou `barre_aujourdhui` (« Juste aujourd'hui », ou « Annuler » après un oui). Le retour, dans l'autre sens (`{ slug: les haltères, vers: la barre }`) : `barre_revenue` et `barre_refusee`.
  // `faits.barreEnAttente` et `faits.barreRevenue` les lisent ; dans la séance, `plan.js`.
  var GESTES_BARRE = ['barre_halteres', 'barre_routine', 'barre_aujourdhui', 'barre_revenue', 'barre_refusee'];
  var GESTES_CALAGE = ['calage_question', 'essai_de_plus', 'essai_refus', 'barre_gardee'];
  // 16/11/2026 (« Essayer la marche ») — `{ geste, slug: départ, vers: marche }` : « Essayer », « Annuler », « Remettre <départ> »,
  // « Continuer », et « Oui, dans <routine> » à la fin. Une mesure : `equilibres.js` ne les lit pas.
  var GESTES_MARCHE = ['marche_essayee', 'marche_annulee', 'marche_remise', 'marche_continuee', 'marche_routine', 'marche_gardee'];
  // 23/12/2026 (second lot de la reprise) — `reprise_series` (`{ slug }`) : le COACH a retiré des séries de cet exercice à la séance où il revient (`Plan.lignesARetirer`,
  // lignes marquées `reprise`). Écrit quand les lignes partent, jamais au rendu. `equilibres.js` le lit : une telle séance n'est pas jugée « écourtée ».
  // `reprise_figure` (`{ slug }` ou `{ slug, de }`) : la séance de REPRISE d'une figure (`Moteur.repriseDeLaFigure`). Sans `de` : la figure `slug` est gardée, sans ligne de
  // max ce jour-là ; avec `de` : la marche d'en dessous `slug` tient pour cette séance la place de la figure `de`. Écrit à la création de la séance, jamais au rendu.
  // LE fait de la reprise : `repriseDeFigure` est sa seule lecture (le plan, les faits, la question de fin).
  var GESTES_REPRISE = ['reprise_series', 'reprise_figure'];
  // 24/12/2026 (SOCIAL-V1 delta « Copier la séance ») — `a_la_place` (`{ geste, routine }`) : cette séance copiée tient la place d'une séance du programme, choisie au
  // départ. `Modele.routineTenue` est sa seule lecture.
  var A_LA_PLACE = 'a_la_place';
  // 24/12/2026 (la tenue max espacée) — `{ slug }` : ce que la séance fait d'une figure. `tenues_sans_max` : pas de tenue max ce jour-là (le coach l'écrit à la première
  // série validée, ou la personne choisit « Pas de max aujourd'hui ») ; `tenue_max` : la personne l'a demandée. Le dernier des deux fait foi (`choixDeLaTenueMax`).
  var GESTES_TENUE_MAX = ['tenue_max', 'tenues_sans_max'];
  // 24/12/2026 (« Séance libre ») — LE SILENCE D'UNE SÉANCE ENTIÈRE : `coach_tait` (« Tu notes, le coach se tait », au départ) et `coach_reprend` (« Remettre le coach »),
  // sans exercice. Le dernier des deux fait foi. `leCoachSeTait` est leur seule lecture. Rien à voir avec la marque `sans_coach` d'un exercice : les séries d'une séance
  // silencieuse restent lues pour les charges suivantes. `coach_reprend` nomme dans `sauf` les exercices déjà commencés sans lui : il y reste muet jusqu'au bout
  // (sinon un pari posé sur la dernière série jugerait celles que la personne a faites sans consigne). `slug` (facultatif) : la question pour cet exercice.
  var GESTES_SILENCE = ['coach_tait', 'coach_reprend'];
  function leCoachSeTait(seance, slug) {
    var dits = (Array.isArray(seance && seance.gestes) ? seance.gestes : []).filter(function (g) { return !!g && GESTES_SILENCE.indexOf(g.geste) >= 0; });
    if (!dits.length) return false;
    var dernier = dits[dits.length - 1];
    return dernier.geste === 'coach_tait' || (!!slug && (dernier.sauf || []).indexOf(slug) >= 0);
  }
  // « Remettre le coach » : il revient, sauf sur les exercices qui ont déjà une série faite (une chauffe n'en est pas une).
  function remettreLeCoach(seance) {
    var commences = ((seance && seance.exercices) || []).filter(function (x) {
      return x && x.exercise_slug && (x.series || []).some(function (q) { return !!q.validee_a && typeDe(q) !== 'echauffement'; });
    }).map(function (x) { return x.exercise_slug; });
    return noterGeste(seance, { geste: 'coach_reprend', sauf: commences });
  }
  // 25/12/2026 (« Le coach te propose une séance ») — le fait qu'elle vient de lui, sans rien d'autre : `THSeanceProposee.carteDuProgramme` les compte.
  var GESTE_PROPOSEE = 'seance_proposee';
  // 25/12/2026 (« Ta priorité », l'essai) — `essai_priorite` (`{ slug, vise }`) : « Essayer », la première série vise une rep de plus ; `essai_priorite_annule` : « Annuler » ;
  // `essai_priorite_refus` : « Pas aujourd'hui ». Le dernier des trois fait foi (`Priorite.essaiDeLaSeance`, leur seule lecture).
  var GESTES_ESSAI_PRIORITE = ['essai_priorite', 'essai_priorite_annule', 'essai_priorite_refus'];
  // 26/12/2026 (« Tu t'étires ») — la séance vient de cette page : le guide la termine tout seul au dernier étirement (`estDesEtirements`, sa seule lecture).
  var GESTE_ETIREMENTS = 'etirements';
  function estDesEtirements(seance) {
    return !!seance && Array.isArray(seance.gestes) && seance.gestes.some(function (g) { return !!g && g.geste === GESTE_ETIREMENTS; });
  }
  // 27/12/2026 — « JE TENTE MON MAX » : `max_tente` (`{ slug, kg }`, la charge visée ; sans `kg`, une série de mesure), `max_arrete` (« Je m'arrête là ») et `max_annule`
  // (« Revenir à mes séries prévues »). `tentativeDeMax` est leur seule lecture : le dernier `max_tente` non annulé fait foi.
  var GESTES_MAX = ['max_tente', 'max_arrete', 'max_annule'];
  // 31/12/2026 (`autre-machine.js`, leur seule lecture) — `autres_machines` (la liste validée : `suivent`, une machine ajoutée ensuite l'est aussi ; `sauf`, celles que la personne a laissées
  // chez elle ; le dernier fait foi) ; à la fin, par salle : `memes_machines` (« Non, les mêmes »), `salle_de_passage` (« Non, de passage ») et `nouvelle_salle` (« Oui, repars de ces machines »).
  var GESTE_AUTRES_MACHINES = 'autres_machines';
  var GESTES_SALLE = ['memes_machines', 'salle_de_passage', 'nouvelle_salle'];
  var GESTE_PAUSE = 'pause';
  var GESTES = ['raccourci', GESTE_PAUSE, 'machine_prise', 'remplacement', 'ajout_serie', 'retrait', 'serie_comptee'].concat([A_LA_PLACE, GESTE_PROPOSEE, GESTE_ETIREMENTS, GESTE_AUTRES_MACHINES], GESTES_SALLE, GESTES_DU_COACH, GESTES_CHAUFFES, GESTES_MOBILITE, GESTES_NOTES, GESTES_SANS_COACH, GESTES_MARCHE, GESTES_BARRE, GESTES_CALAGE, GESTES_REPRISE, GESTES_TENUE_MAX, GESTES_MAX, GESTES_SILENCE, GESTES_ESSAI_PRIORITE);
  function gestePropre(g) {
    if (!g || typeof g !== 'object' || GESTES.indexOf(g.geste) < 0) return null;
    var o = { geste: g.geste };
    var slug = function (x) { return typeof x === 'string' && x ? x : null; };
    if (g.geste === 'raccourci') {
      o.retires = Array.isArray(g.retires) ? g.retires.filter(function (x) { return slug(x); }) : [];
      return o;
    }
    if (g.geste === GESTE_PAUSE) {
      if (isNaN(Date.parse(g.a))) return null;
      o.a = g.a;
      if (g.s > 0 && isFinite(g.s)) o.s = Math.round(g.s);
      return o;
    }
    if (GESTES_SILENCE.indexOf(g.geste) >= 0) {
      var sauf = g.geste === 'coach_reprend' && Array.isArray(g.sauf) ? g.sauf.filter(function (x) { return slug(x); }) : [];
      if (sauf.length) o.sauf = sauf;
      return o;
    }
    if (g.geste === GESTE_PROPOSEE || g.geste === GESTE_ETIREMENTS) return o;
    if (g.geste === GESTE_AUTRES_MACHINES) {
      o.suivent = g.suivent === true;
      o.sauf = (Array.isArray(g.sauf) ? g.sauf : []).filter(function (x) { return slug(x); });
      return o;
    }
    if (GESTES_SALLE.indexOf(g.geste) >= 0) {
      if (!slug(g.salle)) return null;
      o.salle = g.salle;
      return o;
    }
    if (GESTES_MOBILITE.indexOf(g.geste) >= 0) { if (g.neutre === true) o.neutre = true; return o; }
    if (g.geste === A_LA_PLACE) {
      if (!slug(g.routine)) return null;
      o.routine = g.routine;
      return o;
    }
    if (!slug(g.slug)) return null;
    o.slug = g.slug;
    if ((g.geste === 'remplacement' || GESTES_MARCHE.indexOf(g.geste) >= 0 || GESTES_BARRE.indexOf(g.geste) >= 0) && !slug(g.vers)) return null;
    if (g.geste === 'barre_routine') o.routines = (Array.isArray(g.routines) ? g.routines : []).filter(function (x) { return slug(x); });
    if (slug(g.vers)) o.vers = g.vers;
    if (g.geste === 'ajout_serie') o.n = g.n > 0 ? Math.floor(g.n) : 1;
    if ((g.geste === 'calage_question' || g.geste === 'essai_priorite') && typeof g.vise === 'number' && g.vise >= 1 && isFinite(g.vise)) o.vise = Math.round(g.vise);
    if (g.geste === 'reprise_figure' && slug(g.de) && g.de !== g.slug) o.de = g.de;
    // X08 — « Machine prise » et « Remplacer » : le rang du choix dans la liste montrée et le nombre de lignes montrées (deux entiers, rien
    // d'autre) ; absents quand le choix vient du catalogue.
    if ((g.geste === 'remplacement' || g.geste === 'machine_prise') && typeof g.rang === 'number' && g.rang >= 0 && isFinite(g.rang) &&
        typeof g.lignes === 'number' && g.lignes > g.rang && isFinite(g.lignes)) { o.rang = Math.floor(g.rang); o.lignes = Math.floor(g.lignes); }
    if (g.geste === 'chauffe_plus' || g.geste === 'essai_de_plus') { if (typeof g.serie !== 'string' || !g.serie) return null; o.serie = g.serie; }
    if (g.geste === 'max_tente' && typeof g.kg === 'number' && g.kg > 0 && isFinite(g.kg)) o.kg = g.kg;
    if (g.geste === 'chauffes_auto' && g.programme === true) o.programme = true;
    if (GESTES_CHAUFFES.indexOf(g.geste) >= 0) {
      if (PLACES_DE_CHAUFFE.indexOf(g.place) >= 0) o.place = g.place;
      if (g.neutre === true) o.neutre = true;
      if (g.geste === 'chauffes_annulees' && g.du_coach === true) o.du_coach = true;
      if (g.geste === 'chauffe_retiree') { if (ORIGINES_DE_CHAUFFE.indexOf(g.de) < 0) return null; o.de = g.de; }
    }
    if (GESTES_NOTES.indexOf(g.geste) >= 0) {
      if (GENRES_NOTES.indexOf(g.genre) < 0) return null;
      o.genre = g.genre;
    }
    if (GESTES_DU_COACH.indexOf(g.geste) >= 0) {
      if (typeof g.rang === 'number' && g.rang >= 0 && isFinite(g.rang)) o.rang = Math.floor(g.rang);
      if (typeof g.bouton === 'string' && g.bouton) o.bouton = g.bouton;
      if (typeof g.kg === 'number' && isFinite(g.kg)) o.kg = g.kg;
      if (g.implicite === true) o.implicite = true;
      // MOTEUR §9.39 — `rate_ignoree` : le cas de la réaction et les clés de ses boutons (vide = une phrase seule).
      // 19/11/2026 — « Prendre X kg » sous une réaction au zéro : le cas (`Z1`) suit le geste (la décision reste appliquée si le zéro est corrigé).
      if (g.geste === 'rate_prise' && g.cas === 'Z1') o.cas = g.cas;
      if (g.geste === 'rate_prise' && typeof g.serie === 'string' && g.serie) o.serie = g.serie;   // 23/12/2026 — la série sous laquelle il est posé (son rang bouge)
      if (g.geste === 'rate_cause') {
        if (typeof g.serie !== 'string' || !g.serie) return null;
        o.serie = g.serie;
        if (racine.THMoteur.CAUSES_DU_RATE.indexOf(g.cause) >= 0) o.cause = g.cause;
        if (typeof g.reps === 'number' && isFinite(g.reps)) o.reps = g.reps;
      }
      if (g.geste === 'rate_ignoree') {
        if (typeof g.cas === 'string' && g.cas) o.cas = g.cas;
        if (Array.isArray(g.boutons)) o.boutons = g.boutons.filter(function (b) { return typeof b === 'string' && b; });
      }
    }
    return o;
  }
  function gestesPropres(liste) {
    return (Array.isArray(liste) ? liste : []).map(gestePropre).filter(function (g) { return g !== null; });
  }
  // Ajoute un geste à la séance (une copie, jamais en place). Un geste mal formé est ignoré.
  function noterGeste(seance, geste) {
    var g = gestePropre(geste);
    if (!g || !seance) return seance;
    return Object.assign({}, seance, { gestes: gestesPropres(seance.gestes).concat([g]) });
  }

  // Revenir sur une réponse donnée dans CETTE séance (« Annuler ») : ces gestes-là s'effacent, les autres restent.
  function oublierGestes(seance, noms) {
    return Object.assign({}, seance, { gestes: gestesPropres(seance.gestes).filter(function (g) { return noms.indexOf(g.geste) < 0; }) });
  }

  // LA TENTATIVE DE MAX d'un exercice dans une séance (`{ gestes }`) : `{ kg, arretee }` ou `null`. `kg` nul : la personne fait une série de mesure.
  function tentativeDeMax(seance, slug) {
    return gestesPropres(seance && seance.gestes).reduce(function (t, g) {
      if (g.slug !== slug || GESTES_MAX.indexOf(g.geste) < 0) return t;
      if (g.geste === 'max_tente') return { kg: g.kg || null, arretee: false };
      return g.geste === 'max_annule' ? null : t && { kg: t.kg, arretee: true };
    }, null);
  }
  // Les séries prévues et pas faites se rangent À CÔTÉ de l'exercice (`mises_de_cote`), telles quelles : ni « série suivante », ni compte ne les voit. `remettre` les rend.
  function rangerLesPrevues(seance, iExo) {
    var exos = seance.exercices.slice(), exo = copie(exos[iExo]);
    var cote = (exo.series || []).filter(function (q) { return !partEnBase(q) && q.test_pose !== true; });
    exo.series = (exo.series || []).filter(function (q) { return cote.indexOf(q) < 0; });
    exo.mises_de_cote = (exo.mises_de_cote || []).concat(cote);
    exos[iExo] = exo;
    return avecExercices(seance, exos);
  }
  // L'essai posé et pas encore fait suit la réponse d'effort corrigée : sa charge change (`charge`), ou il part (`null`). Une charge retapée par la personne reste la sienne.
  function ajusterLEssaiPose(seance, iExo, charge) {
    var exos = seance.exercices.slice(), exo = copie(exos[iExo]), change = false;
    exo.series = (exo.series || []).map(function (q) {
      if (!q || q.test_pose !== true || q.validee_a || typeDe(q) !== 'test' || q.charge_kg !== q.test_kg || q.charge_kg === charge) return q;
      change = true;
      return charge === null ? null : Object.assign({}, q, { charge_kg: charge, test_kg: charge });
    }).filter(Boolean);
    if (!change) return seance;
    exos[iExo] = exo;
    return avecExercices(seance, exos);
  }
  // LA SORTIE d'une tentative, une seule : les lignes du test pas faites partent, les séries prévues reviennent. « Revenir à mes séries prévues » et tout geste qui fait quitter l'exercice
  // à son coach (changer d'exercice, essayer une marche, « Sans coach cette fois », grouper en superset) passent par elle. Sans tentative : la séance telle quelle.
  function quitterLaTentative(seance, iExo) {
    var exo = ((seance && seance.exercices) || [])[iExo];
    if (!exo || !tentativeDeMax(seance, exo.exercise_slug)) return seance;
    return remettreLesPrevues(retirerLignesDeTest(noterGeste(seance, { geste: 'max_annule', slug: exo.exercise_slug }), iExo), iExo);
  }
  function remettreLesPrevues(seance, iExo) {
    var exos = seance.exercices.slice(), exo = copie(exos[iExo]);
    exo.series = (exo.series || []).concat(exo.mises_de_cote || []);
    delete exo.mises_de_cote;
    exos[iExo] = exo;
    return avecExercices(seance, exos);
  }

  // 23/12/2026 — LA REPRISE D'UNE FIGURE, LUE SUR LES GESTES d'une séance (celle qui est ouverte, ou une séance de l'historique : `{ gestes }`) : `{ de }` quand `slug`
  // y est en reprise (`de` : la figure dont il tient la place, `null` quand c'est la figure elle-même, gardée), sinon `null`. `revenue` : la figure `de` est revenue
  // dans la séance (la personne l'a reprise après une tenue sur la marche d'en dessous) : il n'y a plus rien à reprendre.
  function repriseDeFigure(seance, slug) {
    var g = gestesPropres(seance && seance.gestes).filter(function (x) { return x.geste === 'reprise_figure' && x.slug === slug; })[0];
    if (!g) return null;
    return { de: g.de || null, revenue: !!g.de && ((seance && seance.exercices) || []).some(function (e) { return e && e.exercise_slug === g.de; }) };
  }
  // LA TENUE MAX D'UNE FIGURE, DANS UNE SÉANCE (ouverte, ou de l'historique : `{ gestes }`) : `'max'` (demandée), `'sans'` (pas de tenue max ce jour-là) ou `null` (rien
  // d'écrit : avant le 24/12/2026, chaque séance en portait une). LA seule lecture (le plan, les faits).
  function choixDeLaTenueMax(seance, slug) {
    var g = gestesPropres(seance && seance.gestes).filter(function (x) { return GESTES_TENUE_MAX.indexOf(x.geste) >= 0 && x.slug === slug; }).pop();
    return g ? (g.geste === 'tenue_max' ? 'max' : 'sans') : null;
  }
  // Écrit le choix (`'max'` ou `'sans'`) ; la même séance si rien ne change.
  function choisirLaTenueMax(seance, slug, choix) {
    if (!seance || !slug || choixDeLaTenueMax(seance, slug) === choix) return seance;
    return noterGeste(seance, { geste: choix === 'max' ? 'tenue_max' : 'tenues_sans_max', slug: slug });
  }
  // Les figures dont une marche d'en dessous tient la place dans cette séance : `[{ slug, de }]`.
  function figuresRemplaceesPourLaReprise(seance) {
    return gestesPropres(seance && seance.gestes).filter(function (x) { return x.geste === 'reprise_figure' && x.de; }).map(function (x) { return { slug: x.slug, de: x.de }; });
  }
  // LE COACH POSE LA REPRISE d'une figure sur l'exercice `iExo` (à la création de la séance). `par` nul : la figure est gardée, le geste seul ; `par` : la marche d'en
  // dessous prend sa place (le geste de « Remplacer » : mêmes lignes, vides ; la routine ne change pas) et le geste dit de qui. Rien si une série est déjà faite.
  function poserLaRepriseDeFigure(seance, iExo, par, idSerie) {
    var exo = ((seance && seance.exercices) || [])[iExo];
    if (!exo || repriseDeFigure(seance, exo.exercise_slug) || (exo.series || []).some(function (q) { return partEnBase(q); })) return seance;
    if (!par) return noterGeste(seance, { geste: 'reprise_figure', slug: exo.exercise_slug });
    if (par === exo.exercise_slug || (seance.exercices || []).some(function (e) { return e && e.exercise_slug === par; })) return seance;
    return noterGeste(remplacerExercice(seance, iExo, par, idSerie), { geste: 'reprise_figure', slug: par, de: exo.exercise_slug });
  }
  // « REPRENDRE MA FIGURE » : la personne reprend d'elle-même la figure dont l'exercice `iExo` tient la place. La figure revient sur les lignes pas encore faites, et
  // elle revient GARDÉE (le geste de la figure, sans `de`) : c'est l'autre façon de repartir en douceur, pas une tenue max le jour du retour. Une tenue déjà faite
  // sur la marche d'en dessous reste un fait, et son geste aussi (elle a tenu la place ce jour-là) ; sans tenue faite, il s'efface avec l'exercice.
  function reprendreSaFigure(seance, iExo, idSerie) {
    var exo = ((seance && seance.exercices) || [])[iExo];
    var r = exo ? repriseDeFigure(seance, exo.exercise_slug) : null;
    if (!r || !r.de || r.revenue) return seance;
    var entame = (exo.series || []).some(function (q) { return partEnBase(q); });
    var apres = remplacerExercice(seance, iExo, r.de, idSerie);
    var gestes = gestesPropres(apres.gestes).filter(function (x) { return entame || !(x.geste === 'reprise_figure' && x.slug === exo.exercise_slug); });
    return noterGeste(Object.assign({}, apres, { gestes: gestes }), { geste: 'reprise_figure', slug: r.de });
  }

  // ── Le précédent, et les valeurs fantômes ───────────────────────────────
  //
  // La colonne « précédent » est FACTUELLE (§3.4) : ce qui a été fait la
  // dernière fois, série par série. C'est elle qui porte la rampe — 100, 110,
  // 120, 120 se lit en face de chaque ligne. Le moteur n'a rien à prédire.
  //
  // On cherche la séance la plus récente qui contient cet exercice, en
  // excluant celle qui est en cours.
  // `garder` (31/12/2026, facultatif) : ne regarder que certaines séries (chez soi, ou sur une autre machine).
  function precedent(slug, seances, seriesDe, saufId, garder) {
    for (var i = 0; i < (seances || []).length; i++) {
      var s = seances[i];
      if (!s || s.id === saufId) continue;
      var series = (seriesDe(s.id) || [])
        .filter(function (x) { return x && x.exercise_slug === slug && (!garder || garder(x)); })
        .sort(function (a, b) { return (a.rang || 0) - (b.rang || 0); });
      if (series.length) {
        return {
          seance: s,
          series: series.map(function (x) {
            // 132 — et le nom de l'élastique : « préc. » le dit (« Noir × 12 »), le plan le lit (MOTEUR §10 ter).
            return { charge_kg: x.charge_kg, reps: x.reps,
                     duree_s: x.duree_s, distance_m: x.distance_m,
                     type_serie: x.type_serie, elastique: x.elastique === undefined ? null : x.elastique,
                     occurrence: x.occurrence || undefined };
          })
        };
      }
    }
    return null;
  }

  // 23/12/2026 (PLA2-2) — LE MÊME EXERCICE DEUX FOIS DANS LA SÉANCE : la Nᵉ occurrence d'aujourd'hui regarde la Nᵉ de la séance d'avant (`sets.occurrence`), et
  // rien si elle n'y était pas. Avant, le second bloc (4 × 12) recevait en gris les charges du premier (3 × 5). Une séance qui ne sépare pas ses occurrences
  // (importée, ou d'avant la colonne) est une seule occurrence, la première.
  function precedentDeLOccurrence(prec, exercices, iExo) {
    var exo = (exercices || [])[iExo];
    if (!prec || !Array.isArray(prec.series) || !exo) return prec || null;
    var n = 0;
    for (var i = 0; i < iExo; i++) if (exercices[i] && exercices[i].exercise_slug === exo.exercise_slug) n++;
    var vues = [];
    var siennes = prec.series.filter(function (s) {
      var o = s.occurrence || (vues.length ? vues[vues.length - 1] : '');
      if (vues.indexOf(o) < 0) vues.push(o);
      return vues.indexOf(o) === n;
    });
    return siennes.length ? Object.assign({}, prec, { series: siennes }) : null;
  }

  // 01/12/2026 (I60, MOTEUR §9.28) — UNE SÉANCE D'UNE PÉRIODE ALLÉGÉE NE SERT JAMAIS DE RÉFÉRENCE AUX RECULS : la liste des séances sans celles dont le
  // jour civil tombe dans une période allégée (`[{ debut, fin }]` en jours civils, `periodesAllegees()` de l'app). À passer à `seancesAReculs` AVANT
  // sa limite : les séances écartées ne mangent pas les 12 lues. Pure ; sans période, la liste rendue est la même.
  function sansPeriodesAllegees(seances, periodes) {
    var ps = (periodes || []).filter(function (p) { return p && p.debut && p.fin; });
    if (!ps.length) return seances || [];
    return (seances || []).filter(function (s) { return !dansUnePeriodeAllegee(s, ps); });
  }
  // 09/12/2026 (décision 183) — UN SEUL prédicat : le jour civil de la séance tombe dans une période allégée (`[{ debut, fin }]`, `periodesAllegees()` de l'app). Lu par
  // `sansPeriodesAllegees` (les reculs) et par la bande « Mardi 1er déc. (décharge) : … » (`bandeDePrecedent`).
  function dansUnePeriodeAllegee(s, periodes) {
    var Mo = racine.THMoteur;
    var d = s && s.debut && Mo ? Mo.jourCivil(s.debut) : null;
    return !!(d && (periodes || []).some(function (p) { return p && p.debut && p.fin && p.debut <= d && d <= p.fin; }));
  }

  // 193-5 (MOTEUR §9.28) — LES SÉANCES À RECULS de l'exercice, la plus récente d'abord (jusqu'à `max`) : la correction du max du jour se
  // rejoue sur elles. Même forme que `precedent`, plus le `routine_id` de la séance (les reps visées de la routine d'alors, quand l'app la
  // retrouve) et l'effort noté de chaque série (`rpe`, `ressenti`), que la marge lit.
  // `garder(series)` : une autre façon de choisir les séances (24/12/2026, celles qui portent une série longue, marquée « recul » ou non).
  function seancesAReculs(slug, seances, seriesDe, saufId, max, garder) {
    var sortie = [];
    for (var i = 0; i < (seances || []).length && sortie.length < (max || 6); i++) {
      var s = seances[i];
      if (!s || s.id === saufId) continue;
      var series = (seriesDe(s.id) || [])
        .filter(function (x) { return x && x.exercise_slug === slug; })
        .sort(function (a, b) { return (a.rang || 0) - (b.rang || 0); });
      if (garder ? garder(series) : series.some(function (x) { return racine.THModele.estRecul(x); })) {
        sortie.push({
          seance: s, routine_id: s.routine_id || null,
          series: series.map(function (x) {
            return { charge_kg: x.charge_kg, reps: x.reps, type_serie: x.type_serie, hors_calcul: x.hors_calcul === true,
                     rpe: x.rpe === undefined ? null : x.rpe, ressenti: x.ressenti === undefined ? null : x.ressenti };
          })
        });
      }
    }
    return sortie;
  }

  // Ce qui s'affiche en gris dans un champ vide. DEUX sources, toutes deux
  // FACTUELLES — rien n'est prédit ici, le moteur parlera au chantier 5 :
  //
  //   1. la dernière charge saisie sur CET exercice dans CETTE séance. « Tu
  //      viens de mettre 100 » est un fait, pas une suggestion ;
  //   2. à défaut, ce qui a été fait au même rang la dernière fois.
  //
  // Les reps visées de la routine servent de fantôme de reps — c'est une
  // intention déclarée, pas un calcul.
  // ══ CE QU'ON VIENT DE TAPER — PAR TYPE, ET SEULEMENT SI ÇA DÉVIE ═════════
  //
  // ⚠️ DÉFAUT CONSTATÉ SUR DEVICE LE 17/09, APRÈS LE CHANTIER 45 : valider une
  // CHAUFFE à 20 kg propageait 20 kg en fantôme sur toutes les séries
  // suivantes, séries de travail comprises — qui étaient pourtant déjà
  // pré-remplies avec la bonne charge.
  //
  // ⚠️ TROISIÈME FOIS QUE LE MÊME DÉFAUT REVIENT. Le chantier 38 a posé la
  // règle « par type » sur le niveau 2 de la cascade (`correspondant`), le
  // chantier 39 l'a étendue à la colonne « précédent » de `rendu.js`. Le
  // niveau 1 ne l'avait JAMAIS reçue : il remontait la dernière valeur saisie
  // quel que soit son type. Une règle appliquée à un endroit sur deux finit
  // toujours par se rappeler à nous — c'est le §2 undecies.
  //
  //   Ce qui est tapé sur une chauffe propage aux CHAUFFES.
  //   Ce qui est tapé sur une série de travail propage au TRAVAIL.
  //
  // ── ET UNE SECONDE RÈGLE, MESURÉE ───────────────────────────────────────
  //
  // 54 % des séance-exercices d'aurel_br portent une charge qui VARIE entre
  // les séries (2 021 sur 3 730) — typiquement `122,5 · 122,5 · 125`. Valider
  // la première série écrasait donc la mémoire par rang plus d'une fois sur
  // deux : la 3ᵉ ligne proposait 122,5 au lieu de 125, et l'utilisateur qui
  // « valide sans rien taper quand c'est juste » (§3 bis.3) perdait sa montée.
  //
  //   `derniereSaisie` ne prime que lorsqu'elle DIFFÈRE de ce que la séance
  //   précédente portait au MÊME RANG. Retaper ce qui était déjà proposé n'est
  //   pas une déviation : il n'y a rien à propager.
  //
  // ⚠️ ON NE DÉCALE PAS LA RAMPE de l'écart constaté (130 → 130 → 132,5) :
  // écarté explicitement au chantier 46. Reporter un écart sur des séries
  // qu'on n'a pas faites est une PRESCRIPTION, donc le territoire du moteur.
  // Ici, tout reste factuel — 130 tapé propage 130, à plat.
  //
  // ⚠️ SANS SÉANCE PRÉCÉDENTE, tout ce qu'on tape dévie : il n'y a rien à quoi
  // être égal. Le premier jour sur un exercice, la propagation est donc pleine
  // — c'est le seul fait dont on dispose.
  function memeValeur(a, b) {
    if (a === null || a === undefined || b === null || b === undefined) return false;
    var na = Number(a), nb = Number(b);
    if (isFinite(na) && isFinite(nb)) return na === nb;
    return a === b;
  }

  // ⚠️ CE QUE LA LIGNE PROPOSAIT (§7 unvicies, précisé le 19/09/2026) : le
  // plan du moteur là où il couvre la ligne, la dernière séance ailleurs. C'est
  // la RÉFÉRENCE de la déviation, et rien d'autre. Sans elle, valider 125 sur
  // la 1re série quand la dernière séance y portait 122,5 « déviait », donc
  // propageait 125 sur la ligne du test — qui perdait ses 130.
  //
  // Une charge NULLE dans le plan (« le cran au-dessus ») ne propose rien :
  // la référence retombe sur la dernière séance, comme pour un champ que le
  // plan ne porte pas (durée, distance).
  function proposition(liste, k, champ, prec, plan) {
    var p = plan && plan[k];
    if (p && p[champ] !== null && p[champ] !== undefined) return p[champ];
    var ref = correspondant(liste, k, prec);
    return ref && ref[champ] !== undefined ? ref[champ] : null;
  }

  // Remonte la dernière valeur saisie pour CE champ, sur CET exercice, dans
  // CETTE séance — sur une série du MÊME TYPE, et seulement si elle dévie.
  function derniereSaisie(exo, iSerie, champ, prec, plan) {
    var liste = (exo && exo.series) || [];
    var type = typeDe(liste[iSerie]);
    for (var k = iSerie - 1; k >= 0; k--) {
      if (!liste[k] || typeDe(liste[k]) !== type) continue;
      // 256 (D11) — LA DURÉE D'UNE SÉRIE NON VALIDÉE NE DÉPLACE PAS LA VISÉE DE LA SUIVANTE : « Stop » du chrono de tenue écrit la durée
      // dans la case sans valider, et la série 2 passait de 1:00 (la cible de la routine) à 1:05. La durée ne se reporte qu'une fois la série
      // validée ; la charge et les reps tapés gardent leur règle (« ta saisie fait foi »).
      if (champ === 'duree_s' && !partEnBase(liste[k])) continue;
      var v = liste[k][champ];
      if (v === null || v === undefined) continue;
      // ⚠️ LA COMPARAISON SE FAIT AU RANG DE LA SÉRIE SOURCE, pas à celui de
      // la série qu'on remplit : la question est « ce qui a été tapé là
      // dévie-t-il ? », et `proposition` répond déjà, par type, pour n'importe
      // quel rang. Une seule règle d'alignement dans tout le fichier.
      var ref = proposition(liste, k, champ, prec, plan);
      if (ref !== null && memeValeur(ref, v)) return null;
      if (champ === 'charge_kg' && plan && accepteLaProposition(plan[k], v)) return null;
      return v;
    }
    return null;
  }

  // ⚠️ LE FANTÔME S'ALIGNE PAR TYPE, JAMAIS PAR POSITION (chantier 38, D9).
  //
  // Il lisait `prec.series[iSerie]` — la série de MÊME INDICE la fois
  // précédente, chauffes comprises. Séance d'avant `40(W) · 70(W) · 120 · 120 ·
  // 120`, séance d'aujourd'hui sans chauffe : le fantôme de la PREMIÈRE SÉRIE
  // DE TRAVAIL valait 40 kg. Et comme le §3 bis.3 vend explicitement « valider
  // sans rien taper quand c'est juste », l'utilisateur faisait exactement ce que
  // l'app lui proposait — et écrivait une charge d'échauffement comme charge de
  // travail, qui nourrit ensuite le palier et le volume.
  //
  // Mesuré en base le 15/09 sur 7 458 enchaînements d'un même exercice d'une
  // séance à la suivante : 197 ont MOINS d'échauffements que la fois d'avant,
  // dont 128 aucun du tout. 2,6 % — pas un cas de bord : ça arrive chaque fois
  // qu'on s'échauffe moins parce qu'on a déjà travaillé le même muscle avant.
  //
  // ⚠️ AVEC LE MÊME NOMBRE DE CHAUFFES DES DEUX CÔTÉS, aligner par indice et
  // aligner par type donnent EXACTEMENT le même fantôme. C'est le seul cas
  // qu'on teste spontanément, et c'est ce qui a laissé passer le défaut.
  //
  // La règle : la Nᵉ série d'un type s'aligne sur la Nᵉ série du MÊME type. Elle
  // vaut pour les quatre — une dégressive ne propose pas une charge de travail,
  // et une série d'échec ne propose pas une dégressive.
  // La série de travail et le type par défaut : UNE définition, dans
  // `THModele` (PR 6 de la consolidation). Lue à l'appel.
  function typeDe(serie) { return racine.THModele.typeDe(serie); }
  function estTravail(serie) { return racine.THModele.estTravail(serie); }

  // ── « L'EXERCICE EST FINI » : UNE SEULE DÉFINITION (relevé du 01/10/2026, PR 2) ──
  //
  // Toutes les séries de TRAVAIL de l'exercice, dans toute la séance (un
  // exercice présent deux fois compte ses deux occurrences), sont en base. Le
  // plan la lit pour ouvrir le constat ; l'app, pour calculer la suite et pour
  // l'afficher. Elles le décidaient chacune de leur côté : le plan sur les
  // lignes qu'il couvre, l'app sur toutes les séries de travail — d'accord
  // seulement parce que les deux conditions s'ajoutaient. Pure.
  function exerciceFini(seance, slug) {
    var travail = [];
    ((seance && seance.exercices) || []).forEach(function (exo) {
      if (!exo || exo.exercise_slug !== slug) return;
      (exo.series || []).forEach(function (s) { if (estTravail(s)) travail.push(s); });
    });
    return travail.length > 0 && travail.every(function (s) { return partEnBase(s); });
  }

  // §3.9 (48b-6b-2) — LE BLOC : un superset est UN bloc, et son constat attend
  // la fin du bloc. Le bloc, c'est `groupe_superset` : deux exercices le
  // partagent, ou chacun est seul. ⚠️ `null` NE GROUPE PAS — deux exercices
  // hors superset ont tous deux `null` et ne forment pas un bloc à eux deux.
  function slugsDuBloc(seance, slug) {
    var exos = (seance && seance.exercices) || [];
    var groupe, trouve = false;
    exos.forEach(function (exo) {
      if (!exo || exo.exercise_slug !== slug) return;
      groupe = exo.groupe_superset === undefined ? null : exo.groupe_superset;
      trouve = true;
    });
    if (!trouve) return [];
    if (groupe === null) return [slug];
    var sortie = [];
    exos.forEach(function (exo) {
      if (!exo || exo.groupe_superset !== groupe) return;
      if (sortie.indexOf(exo.exercise_slug) < 0) sortie.push(exo.exercise_slug);
    });
    return sortie;
  }

  // Le bloc est fini quand CHACUN de ses exercices l'est — la même définition.
  function blocFini(seance, slug) {
    var liste = slugsDuBloc(seance, slug);
    return liste.length > 0 && liste.every(function (s) { return exerciceFini(seance, s); });
  }

  // ⚠️ ELLE PREND LA LISTE DES SÉRIES, PAS L'EXERCICE (chantier 39). Deux
  // appelants la partagent désormais : `fantome`, qui a le modèle, et la colonne
  // « précédent » de `rendu.js`, qui n'a que le bloc d'affichage. Une seule règle,
  // un seul code — c'est ce qui garantit que les deux ne se contrediront plus.
  function correspondant(series, iSerie, prec) {
    if (!prec || !prec.series) return null;
    var liste = series || [];
    var type = typeDe(liste[iSerie]);

    // Le rang de cette série DANS SON TYPE, aujourd'hui.
    var rang = 0;
    for (var k = 0; k < iSerie; k++) {
      if (typeDe(liste[k]) === type) rang++;
    }

    // La série de même rang, dans le même type, la fois précédente.
    var vus = 0;
    for (var j = 0; j < prec.series.length; j++) {
      if (typeDe(prec.series[j]) !== type) continue;
      if (vus === rang) return prec.series[j];
      vus++;
    }
    // ⚠️ PAS DE CORRESPONDANT, PAS DE FANTÔME. Les trois cas — plus de séries
    // qu'avant, aucune série de ce type la fois d'avant, première fois sur
    // l'exercice — se répondent d'une seule règle. Reporter la dernière valeur
    // connue serait une PRÉDICTION, et c'est exactement ce qui a créé ce défaut :
    // une valeur qu'on n'a pas mesurée, proposée comme si on l'avait mesurée.
    // Rien n'est prédit ici ; le moteur parlera au chantier 5.
    return null;
  }

  // Lot 4 (n° 1, décision 70) — LA BANDE « Mardi : 90 kg × 8, 8, 8 » : la séance d'avant, dite UNE fois, quand ses séries de
  // TRAVAIL (jamais les chauffes, toujours à des charges différentes) avaient toutes la même charge. La condition porte sur la
  // CHARGE seule : des reps différentes (9, 8, 7) restent sur la bande. Sinon `null` et la colonne PRÉC. reste, ligne à ligne
  // (`correspondant`). Le jour se lit sur `debut` (le champ réel d'une séance ; il n'existe pas de `date`). C'est toujours « la dernière fois » (décision 49), lue sur `prec` seul, jamais sur la saisie en cours.
  // Rend le texte et ses deux morceaux (le jour, la phrase en gras) ; l'écran n'écrit rien d'autre.
  // 09/12/2026 (décision 183) — `periodes` : les périodes allégées (`periodesAllegees()`) ; la séance qui y tombe se dit « (décharge) » : « Mardi 1er déc. (décharge) : 81,3 kg × 10, 10 »
  // (le coach repart de la dernière séance non allégée, le gris le dit). Aucun chiffre ne change ; sans période, la bande est celle d'avant.
  function bandeDePrecedent(prec, maintenant, periodes) {
    if (!prec || !prec.series || !prec.seance) return null;
    var M = racine.THModele;
    var travail = prec.series.filter(function (x) { return estTravail(x); });
    if (!travail.length) return null;
    var charge = travail[0].charge_kg;
    var reps = [];
    for (var i = 0; i < travail.length; i++) {
      var x = travail[i];
      if (x.elastique !== null && x.elastique !== undefined) return null;
      if (typeof x.charge_kg !== 'number' || !isFinite(x.charge_kg) || x.charge_kg <= 0 || x.charge_kg !== charge) return null;
      if (typeof x.reps !== 'number' || !isFinite(x.reps) || x.reps < 0) return null;
      reps.push(x.reps);
    }
    var jour = M.jourDeLaBande(prec.seance.debut, maintenant);
    if (!jour) return null;
    var decharge = dansUnePeriodeAllegee(prec.seance, periodes);
    if (decharge) jour += ' (d\u00e9charge)';
    var phrase = M.phraseDeLaBande(charge, reps);
    return { jour: jour, phrase: phrase, texte: jour + ' : ' + phrase, decharge: decharge };
  }

  // ── §7 septendecies.3 — LE PLAN : ce que le moteur propose, série par série ──
  //
  // Un tableau aligné sur `exo.series` : `null` là où le moteur ne dit rien,
  // `{ charge_kg, reps }` là où il couvre.
  //
  // ⚠️ LE PLAN VIT À CÔTÉ DE LA SÉANCE, JAMAIS DEDANS. Il se dérive à chaque
  // rendu depuis la consigne (mémoïsée dans `app.js`) et la liste actuelle
  // des séries ; il ne devient JAMAIS une propriété d'une série — ni en
  // mémoire, ni dans IndexedDB, ni dans la file. `COLONNES_SET` ne change pas.
  // Une intention n'est pas une observation.
  //
  // Une charge NULLE (« le cran au-dessus ») reste nulle dans le plan : la
  // charge retombe au rang suivant de la cascade, les reps restent proposées.
  //
  // ══ §9.13 (49-C, 26/09/2026) — LA SÉANCE EN COURS FAIT FOI ═══════════════
  //
  // La consigne couvre TOUTES les séries de travail de la séance, telles
  // qu'elles sont à chaque instant — celles de la routine, celles qu'on ajoute
  // ou retire, celles de « + Série ». `n` n'est plus qu'une proposition de
  // départ (`THPlan.seriesDeDepart`). L'alignement « sur les n dernières » du 19/09
  // laissait une série de la routine hors consigne quand la routine en
  // comptait plus que la dernière séance (constaté sur l'appareil le 26/09 :
  // aucune réaction même à 20 reps), écrivait un pari pour une série
  // inexistante quand elle en comptait moins, et faisait glisser les paris à
  // chaque ajout ou retrait.
  //
  // Trois règles, et leur ordre compte :
  //   1. UNE SÉRIE VALIDÉE EST FIGÉE. Son rang et sa ligne (ligne, test,
  //      proposition du coach, retour) sont ceux qu'elle affichait à sa
  //      validation — relus dans SON pari (`figeesDe`), donc identiques après
  //      un rechargement de l'app.
  //   2. PARMI LES AUTRES, les `k` dernières reçoivent `haut`, moins les
  //      tests déjà faits : ajouter une série non validée déplace le test sur
  //      la nouvelle dernière ; une série ajoutée APRÈS le test fait reçoit la
  //      ligne. Retirer une série non validée ne touche à rien de ce qui est fait.
  //   3. LE RANG d'une série non figée est le plus petit entier libre à partir
  //      de sa position : jamais celui d'une série figée, même après le retrait
  //      d'une série faite plus haut. C'est le rang que portera son pari.
  //
  // Une montée en charge se déclare en échauffement (§9.13) : une série plus
  // légère notée en travail reçoit la consigne comme les autres.
  //
  // Rend, pour chaque série : `null`, ou `{ position, rang, role, charge_kg,
  // reps, figee }` — `position` est son index dans le plan de la réaction
  // (les séries couvertes, dans l'ordre), `figee` la ligne figée ou `null`.
  var ROLES_FIGES = { ligne: true, haut: true, coach: true, retour: true, elan: true };

  // `reserves` (122) : les rangs qu'aucune série libre ne prend (`rangsQuittes` de l'exercice, I8).
  //
  // 251 (D2, MOTEUR §9.39) — `o.sansTest` : LA PORTE DU CRAN EST FERMÉE (une série de travail du jour ratée sous la zone, ou « Ajuster la fin »).
  // Aucune ligne libre ne reçoit plus le rôle `haut` (`reste` = 0) : le test part, en-tête, paris, réaction et réserve visée suivent d'eux-mêmes — la
  // source des rôles est ICI, une seule fois. Les séries figées gardent leur rôle (un test déjà fait reste un test).
  function couvertureSeance(series, consigne, figees, reserves, o) {
    var liste = series || [];
    var sortie = liste.map(function () { return null; });
    if (!consigne || !consigne.n) return sortie;
    var gel = figees || {};
    var travail = [];
    // 193-1 (MOTEUR §9.28) — LA SÉRIE DE RECUL N'EST PAS COUVERTE : sa charge suit la grosse série du jour (`THPlan`, étape des reculs),
    // jamais la ligne ou le test de la consigne. Elle reste une série de travail pour tout le reste (`estTravail`).
    // 27/12/2026 — l'essai POSÉ par le coach (`test_pose` : semaine de mesure, « Je tente mon max ») non plus : sa charge et sa seule rep sont celles du test. Couvert, il recevait
    // la visée du jour (« 3 reps »), une réaction de série ratée et un pari faux.
    liste.forEach(function (s, i) { if (racine.THModele.estTravailHorsRecul(s) && !(s.test_pose === true && racine.THModele.estTest(s))) travail.push(i); });
    var figeeDe = function (i) {
      var s = liste[i];
      return s && s.id && partEnBase(s) && gel[s.id] ? gel[s.id] : null;
    };
    var k = consigne.haut ? (Number(consigne.haut.k) || 0) : 0;
    var couvre = typeof consigne.couvre === 'number' && consigne.couvre >= 1 ? consigne.couvre : null;
    var testsFaits = travail.filter(function (i) {
      var f = figeeDe(i);
      return !!f && f.role === 'haut';
    }).length;
    var libres = travail.filter(function (i) { return !figeeDe(i); });
    var reste = o && o.sansTest === true ? 0 : Math.max(0, k - testsFaits);
    var roles = {};
    // §14.7 (49-U17) — LA SÉRIE DE PLUS : la routine compte `routine` séries ;
    // les séries de travail AU-DELÀ (la ligne en plus, et ce qu'on ajoute
    // ensuite) suivent les lignes de la routine, à la charge et à la visée de
    // la ligne, JAMAIS un test (I24). Le test reste sur la routine.
    var plus = consigne.serieDePlus && typeof consigne.serieDePlus.routine === 'number'
      ? consigne.serieDePlus.routine : null;
    var ajoutee = function (i) { return plus !== null && travail.indexOf(i) >= plus; };
    var libresRoutine = libres.filter(function (i) { return !ajoutee(i); });
    libres.forEach(function (i) { roles[i] = 'ligne'; });
    libresRoutine.forEach(function (i, j) { roles[i] = j >= libresRoutine.length - reste ? 'haut' : 'ligne'; });

    // Les rangs figés d'abord : aucun rang libre ne peut les reprendre.
    var pris = {};
    travail.forEach(function (i) { var f = figeeDe(i); if (f) pris[f.rang] = true; });
    (reserves || []).forEach(function (r) { pris[r] = true; });
    var position = 0;
    travail.forEach(function (i) {
      var f = figeeDe(i);
      var role = f ? f.role : roles[i];
      var ligne = f ? f.ligne : null;
      var source = role === 'haut' ? consigne.haut : consigne.ligne;
      // §9.13 (49-U18, 01/10/2026) — UNE LIGNE DE TRAVAIL QUE LA CONSIGNE NE
      // COUVRE PAS PREND LA CHARGE DU COACH, JAMAIS UNE VALEUR D'UNE ANCIENNE
      // SÉANCE : sans ligne basse (« rejoint », « tout passe »), la ligne prend
      // la charge et la visée de la ligne haute, sans en être un test ; sans
      // ligne haute, l'inverse. Laissée hors plan, elle reprenait la 1re série
      // de la séance d'avant (le couché du 01/10 à 88 kg, le hip thrust du
      // 30/09 à 52,7), sans pari. La ligne en plus de la série de plus en est
      // un cas (§14.7).
      if (!f && !source) source = role === 'haut' ? consigne.ligne : consigne.haut;
      // Une consigne sans aucune ligne ne couvre pas cette série : on
      // n'invente pas une valeur pour remplir un rang.
      if (!f && !source) return;
      // §14.4 (49-U14) — LA SEMAINE ALLÉGÉE ne couvre que les premières séries
      // (`couvre` : 60 % de la routine) ; les autres ne sont pas proposées.
      if (!f && couvre !== null && position >= couvre) return;
      var rang;
      if (f) {
        rang = f.rang;
      } else {
        rang = position + 1;
        while (pris[rang]) rang++;
        pris[rang] = true;
      }
      var charge = f ? ligne.charge : source.charge;
      var vise = f ? ligne.vise : racine.THMoteur.viseDeLaSerie(source, position);
      sortie[i] = {
        position: position,
        rang: rang,
        role: role,
        charge_kg: charge === null || charge === undefined ? null : charge,
        reps: vise === null || vise === undefined ? null : vise,
        figee: f ? ligne : null,
        ajoutee: ajoutee(i)
      };
      position++;
    });
    return sortie;
  }

  // ⚠️ LES LIGNES FIGÉES SE RELISENT DANS LES PARIS (§9.11, 49-C). Chaque
  // série couverte écrit son pari à sa validation, avec ce que sa ligne
  // affichait : c'est la seule mémoire qui survit à un rechargement — elle est
  // dans IndexedDB et en base, pas dans la mémoire de la page. Une série
  // validée est figée par le pari qui la désigne (`set_observe`).
  //
  // `paris` : ceux de CETTE séance et de CET exercice. Plusieurs paris sur une
  // même série (une séance ouverte avant 49-C : le pari de l'ouverture et celui
  // du coach) : la plus haute révision dit ce que la ligne affichait.
  //
  // Un pari d'avant 49-C ne porte pas `role` : on le relit par l'ancienne
  // règle, celle qui l'avait écrit — les `k` derniers rangs au haut.
  // ── L'OCCURRENCE COACHÉE ET LES PARIS D'UNE OCCURRENCE ──────────────────
  //
  // Le coach suit UNE occurrence d'un exercice dans la séance ; les autres sont
  // libres — ni ligne du coach, ni pari, ni message —, leurs séries comptent
  // comme d'habitude pour le volume et l'historique. Laquelle : la PREMIÈRE
  // dans l'ordre de la séance, tant qu'aucune n'a de pari ; dès qu'une
  // occurrence porte des paris de la séance, c'est ELLE, où qu'elle soit. Sans
  // cette seconde moitié, poser le même exercice au-dessus de celui qu'on
  // vient de commencer (ou l'y déplacer) passait le coach à l'autre : ses
  // lignes figées se défigeaient (I4) et ses paris observés restaient sans
  // ligne (I7). Rend l'indice, ou -1.
  function occurrenceCoachee(seance, slug, paris) {
    var exos = (seance && seance.exercices) || [];
    var premiere = -1;
    for (var i = 0; i < exos.length; i++) {
      if (!exos[i] || exos[i].exercise_slug !== slug) continue;
      if (premiere < 0) premiere = i;
      if (parisDeLOccurrence(paris, seance, i).length) return i;
    }
    return premiere;
  }

  // La première dans l'ordre : celle à qui revient un pari d'avant la règle.
  function premiereOccurrence(exercices, slug) {
    var exos = exercices || [];
    for (var i = 0; i < exos.length; i++) if (exos[i] && exos[i].exercise_slug === slug) return i;
    return -1;
  }

  // Les paris de l'occurrence `iExo`, parmi ceux de la séance. Un pari porte
  // l'occurrence qui l'a écrit (`fondement.occurrence`) :
  //   · connue de la séance → il est à elle, et à elle seule ;
  //   · inconnue (séance reprise depuis la base : ses occurrences ont un
  //     identifiant neuf) ou absente (pari écrit avant cette règle) → la série
  //     qu'il observe dit à qui il est ;
  //   · sans série observée : un pari d'avant la règle appartient à la
  //     première occurrence (il n'y en avait qu'une à coacher) ; un pari d'une
  //     occurrence qui n'est plus dans la séance n'appartient à personne — il
  //     ne doit pas figer les lignes d'une autre.
  function parisDeLOccurrence(paris, seance, iExo) {
    var exos = (seance && seance.exercices) || [];
    var exo = exos[iExo];
    if (!exo) return [];
    var slug = exo.exercise_slug;
    var connues = {}, serieA = {};
    exos.forEach(function (e, k) {
      if (!e) return;
      if (e.occurrence) connues[e.occurrence] = true;
      (e.series || []).forEach(function (s) { if (s && s.id) serieA[s.id] = k; });
    });
    var premiere = premiereOccurrence(exos, slug);
    return (paris || []).filter(function (l) {
      if (!l || l.exercise_slug !== slug || !l.fondement || l.fondement.seance !== seance.id) return false;
      var o = l.fondement.occurrence;
      if (o && connues[o]) return o === exo.occurrence;
      if (l.set_observe && Object.prototype.hasOwnProperty.call(serieA, l.set_observe)) return serieA[l.set_observe] === iExo;
      return !o && iExo === premiere;
    });
  }

  function figeesDe(paris, series, consigne) {
    var parSerie = {};
    (paris || []).forEach(function (l) {
      // 23/12/2026 (PLA1-8) — un pari écrit et pas encore observé fige déjà sa série (`_serie`, local) : la ligne garde ce qu'elle affichait.
      var sid = l ? l.set_observe || l._serie : null;
      if (!sid || !l.fondement) return;
      var avant = parSerie[sid];
      var rev = Number(l.fondement.revision) || 0;
      if (!avant || rev > (Number(avant.fondement.revision) || 0)) parSerie[sid] = l;
    });
    var sortie = {};
    (series || []).forEach(function (s) {
      if (!s || !s.id || !partEnBase(s) || !parSerie[s.id]) return;
      var l = parSerie[s.id];
      var f = l.fondement;
      var rang = Number(f.rang);
      if (!isFinite(rang) || rang < 1) return;
      var rev = Number(f.revision) || 0;
      var role = ROLES_FIGES[f.role] === true ? f.role : null;
      if (role === null) {
        if (rev >= 1) {
          role = 'coach';
        } else {
          var n = consigne ? Number(consigne.n) || 0 : 0;
          var k = consigne && consigne.haut ? Number(consigne.haut.k) || 0 : 0;
          role = rang > n - k ? 'haut' : 'ligne';
        }
      }
      var charge = f.charge === undefined ? null : f.charge;
      var bornes = l.borne_basse !== null && l.borne_basse !== undefined &&
        l.borne_haute !== null && l.borne_haute !== undefined ? [l.borne_basse, l.borne_haute] : null;
      sortie[s.id] = {
        rang: rang,
        role: role,
        ligne: {
          charge: charge,
          vise: l.valeur_predite === undefined ? null : l.valeur_predite,
          // §9.14 bis (68A) — une ligne d'élan se fige comme une ligne du coach :
          // sa charge, la fourchette de la zone, sa source.
          zone: role === 'coach' || role === 'elan' ? bornes : null,
          // §9.14 ter (68B) — une ligne « à fond » se fige avec sa source, son
          // rôle gardé (`ligne`, `haut`, `retour`) : elle n'est plus la consigne.
          source: f.source === 'a_fond' && role !== 'coach' && role !== 'elan' ? 'a_fond'
            : (role === 'coach' || role === 'elan' || role === 'retour' ? role : 'consigne'),
          sourceAvant: f.source === 'a_fond' && role !== 'coach' && role !== 'elan'
            ? (role === 'retour' ? 'retour' : 'consigne') : undefined,
          charges: role === 'coach'
            ? (Array.isArray(f.charges) && f.charges.length ? f.charges.slice() : [charge]) : null,
          sourceHaut: role === 'coach' && f.source !== undefined ? f.source : null
        }
      };
    });
    return sortie;
  }

  // §9.13 (49-C) — le nombre de séries proposé au départ, hors routine, vit
  // désormais dans le plan (`THPlan.seriesDeDepart`, 49-U6) : il lit la consigne.

  // ══ §9.11 (49-8) — UNE OBSERVATION NE CHANGE JAMAIS DE SÉRIE ═════════════
  //
  // `couvertureSeance` recalcule les rangs sur la liste ACTUELLE, alignée par la
  // fin : une série ajoutée (« + Série ») ou supprimée plus haut les fait
  // glisser. Sans garde, la série qui prend un rang remplaçait l'observation
  // déjà faite par une autre — un test tenu devenait « autre chose tenté »,
  // ou un test raté (diagnostic du 26/09/2026). La table qui doit dire si le
  // moteur a eu raison gardait un fait faux.
  //
  // Deux règles, et le rang n'est toujours pas figé (§9.13, piste 2, à
  // trancher avant l'escalier isolé) :
  //   · une ligne observée reste sur SA série tant que celle-ci existe et
  //     reste en base — corriger ou dévalider LA MÊME série refait le calcul ;
  //   · une série n'observe qu'UN rang : déjà reliée à un pari d'un autre
  //     rang, elle ne s'attache pas au rang qu'elle vient de prendre.
  // Mieux vaut un pari non observé qu'un pari faux.
  function observationTenue(setObserve, series) {
    if (!setObserve) return false;
    return (series || []).some(function (s) {
      return !!s && s.id === setObserve && partEnBase(s);
    });
  }

  function peutObserver(ligne, serie, series) {
    var sienne = ligne && ligne.set_observe;
    if (!sienne || (serie && sienne === serie.id)) return true;
    return !observationTenue(sienne, series);
  }

  // Les paris qu'une série doit (re)lire : les siens d'abord, quel que soit
  // leur rang aujourd'hui ; puis ceux du rang qu'elle porte, si elle n'en sert
  // pas déjà un autre et si leur observation n'appartient pas à une autre
  // série encore en base. `rang` vaut null quand la série n'est plus couverte.
  function parisAObserver(paris, serie, rang, series) {
    var id = serie && serie.id;
    var liste = (paris || []).filter(function (l) { return l && l.fondement; });
    var siens = id ? liste.filter(function (l) { return l.set_observe === id; }) : [];
    var ailleurs = siens.some(function (l) { return l.fondement.rang !== rang; });
    if (rang === null || rang === undefined || ailleurs) return siens;
    return siens.concat(liste.filter(function (l) {
      return l.fondement.rang === rang && siens.indexOf(l) < 0 && peutObserver(l, serie, series);
    }));
  }

  // §9.11 (27/09/2026) — LE RATTRAPAGE À « TERMINER » : les paris de CETTE
  // séance dont la copie locale porte une observation (`set_observe`) sur une
  // série qui y est encore validée. Ils seront renvoyés, tels quels — l'envoi
  // est idempotent. Pur : les paris et la séance en entrée, une liste en sortie
  // (les lignes elles-mêmes), rien d'autre.
  function observationsARenvoyer(paris, seance) {
    if (!seance || !seance.id) return [];
    var enBase = {};
    (seance.exercices || []).forEach(function (exo) {
      ((exo && exo.series) || []).forEach(function (s) {
        if (s && s.id && partEnBase(s)) enBase[s.id] = true;
      });
    });
    return (paris || []).filter(function (l) {
      return !!l && !!l.id && !!l.fondement && l.fondement.seance === seance.id &&
        !!l.set_observe && enBase[l.set_observe] === true;
    });
  }

  // §9.14 (49-R2) — LE PLAN COURANT, quand la réaction est branchée. `reaction`
  // est `reactionPour(...).plan` : une ligne par série couverte, dans l'ordre,
  // validées comprises (49-C : par POSITION, plus par rang). La couverture dit
  // QUELLE série est à quelle position ; la réaction dit ce que cette position
  // propose MAINTENANT. `figees` : les lignes figées (`figeesDe`).
  //
  // ⚠️ LA LIGNE PROPOSÉE N'A PAS DE FANTÔME DE REPS (ECRAN §3.2, 25/09/2026).
  // `reps: null`, `proposee: true` et la fourchette pour l'indication : valider
  // à vide enregistrerait le bas de la zone, la montée « tiendrait » toujours
  // et le pari serait jugé exact d'office.
  function planDe(series, consigne, reaction, figees) {
    var palier = consigne && consigne.ligne && consigne.ligne.charge !== null &&
      consigne.ligne.charge !== undefined ? consigne.ligne.charge
      : (consigne ? consigne.palier : null);
    return couvertureSeance(series, consigne, figees).map(function (c) {
      if (!c) return null;
      var p = reaction && reaction[c.position];
      if (!p) return { charge_kg: c.charge_kg, reps: c.reps };
      if (p.source === 'coach') {
        return { charge_kg: p.charge === undefined ? null : p.charge, reps: null,
                 proposee: true, fourchette: p.zone ? p.zone.slice() : null,
                 palier: palier === undefined ? null : palier };
      }
      // §9.14 bis (68A) — une ligne d'élan : la charge, les reps à taper.
      if (p.source === 'elan') {
        return { charge_kg: p.charge === undefined ? null : p.charge, reps: null,
                 fourchette: p.zone ? p.zone.slice() : null };
      }
      return { charge_kg: p.charge === undefined ? null : p.charge,
               reps: p.vise === undefined ? null : p.vise };
    });
  }

  // §9.14 (P3, P10) — une charge tapée sur la ligne proposée, ÉGALE OU
  // SUPÉRIEURE à la charge proposée (au-dessus du palier quand le cran n'a pas
  // de chiffre), est une ACCEPTATION : la réaction fixe la suite, le rang 1 ne
  // la propage pas. Inférieure, c'est un refus, et elle se propage comme
  // n'importe quelle déviation.
  function accepteLaProposition(p, v) {
    var n = Number(v);
    if (!p || !p.proposee || v === null || v === undefined || !isFinite(n)) return false;
    if (p.charge_kg !== null && p.charge_kg !== undefined) return n >= Number(p.charge_kg);
    return p.palier !== null && p.palier !== undefined && n > Number(p.palier);
  }

  // ECRAN §3 bis.3 bis (prompts 100 puis 105, 15/10/2026) — AUCUNE SÉRIE NE SE
  // VALIDE AVEC UNE CASE OBLIGATOIRE VIDE. Une seule règle pour toutes les
  // cases : au ✓, chaque case du gabarit (charge, reps, durée, distance, selon
  // la mesure) vaut ce qui est tapé, sinon le chiffre gris du coach (le
  // fantôme) ; ni l'un ni l'autre, elle MANQUE et la série ne se valide pas.
  // Rend les cases manquantes, dans l'ordre de la ligne (`g.champs`) — la
  // première est celle où le clavier s'ouvre ; `[]` : rien ne manque.
  // Tous types de série (une chauffe ou une dégressive attend aussi ses
  // chiffres). Exemptés : le lest et l'aide (vide = sans lest, sans aide — la
  // case de charge seule ; les reps restent dues), et le gabarit inconnu (on ne
  // sait pas ce que l'exercice mesure : on n'empêche rien).
  //
  // ⚠️ DURÉE OU DISTANCE (ECRAN §3 bis.3 bis, décision du 17/10/2026, codée au prompt
  // 131 — audit 130 n°2). Sur `distance_temps`, une série se valide avec L'UNE des
  // deux : une natation en durée seule, une course en distance seule. Les deux
  // vides, les deux passent au rouge (la durée d'abord : le clavier va sur elle).
  // Exiger les deux bloquait en rouge toute série de vélo sans distance passée, dès
  // que le vélo passe en `distance_temps` (v2_101).
  function videDeSaisie(v) { return v === null || v === undefined || v === '' || !isFinite(Number(v)); }

  // ⚠️ LE CHIFFRE GRIS EN CARDIO (ECRAN §3 ter.5, décidé le 21/10/2026 — audit 130 n°3).
  // Sur `temps` et `distance_temps`, le gris de la fois d'avant n'est validé que si
  // TOUTES les cases de la série sont vides : « ✓ sans rien taper » = comme la
  // dernière fois. Dès qu'une case est tapée, une case vide reste vide (« durée ou
  // distance ») : on n'écrit jamais la distance de la randonnée d'avant sur celle du
  // jour — un record possible, une médaille, pour une distance jamais faite. Le gris
  // reste affiché : il n'est plus qu'un souvenir.
  //
  // `charge_reps` et `reps` ne changent pas : leur gris est une consigne du coach,
  // validée case par case (§3 bis.3). Rend le fantôme à valider : `f`, ou `{}`.
  function grisValide(g, serie, f) {
    if (!g || (g.mesure !== 'temps' && g.mesure !== 'distance_temps' && g.mesure !== 'charge_distance' && g.mesure !== 'charge_temps')) return f || {};   // 268 : une charge portée se valide comme le cardio
    // Toutes les cases : celles de la mesure ET les champs en plus (un D+ tapé compte) —
    // les colonnes de mesure de la série (`THModele.colonnesDeSerie()`).
    var tapee = colonnesDeMesure().some(function (cle) { return !videDeSaisie(serie && serie[cle]); });
    return tapee ? {} : (f || {});
  }

  function casesManquantes(g, serie, f) {
    if (!g || g.inconnue || !g.champs) return [];
    f = grisValide(g, serie, f);
    var vide = videDeSaisie;
    var manquent = g.champs.filter(function (nom) {
      if (nom === 'charge_kg' && g.nature) return false;
      var c = racine.THModele.champDeMesure(nom);
      var cle = c ? c.cle : nom;
      // 132 (ECRAN-SAISIE §3 ter.6) — la case « ÉLASTIQUE » porte un NOM : elle est vide sans nom.
      if (c && c.saisie === 'elastique') {
        var sansNom = function (v) { return typeof v !== 'string' || v === ''; };
        return sansNom(serie && serie[cle]) && sansNom(f && f[cle]);
      }
      // Audit 130 n°9 — une durée ou une distance à 0 (ou hors borne) est une case vide.
      var absente = function (v) { return vide(v) || racine.THModele.borneDeColonne(cle, v) === null; };
      return absente(serie && serie[cle]) && absente(f && f[cle]);
    });
    if (g.mesure === 'distance_temps' &&
        !(manquent.indexOf('duree') >= 0 && manquent.indexOf('distance_km') >= 0)) {
      return manquent.filter(function (nom) { return nom !== 'duree' && nom !== 'distance_km'; });
    }
    return manquent;
  }

  // UNE SÉRIE VALIDÉE NE PERD JAMAIS UNE CASE OBLIGATOIRE (26/12/2026). La validation l'exige, la correction aussi : une case vidée puis
  // quittée n'est pas une valeur, la série garde la sienne ; pour la retirer, on la décoche. Rend les cases remplies dans `avant` et vides
  // dans `apres` (une case déjà vide, un import, n'y est pas).
  function casesPerdues(g, avant, apres) {
    var deja = casesManquantes(g, avant, null);
    return casesManquantes(g, apres, null).filter(function (nom) { return deja.indexOf(nom) < 0; });
  }

  function fantome(seance, iExo, iSerie, prec, plan) {
    var exo = seance.exercices[iExo];
    var ligne = correspondant(exo.series, iSerie, prec);

    var propre = exo.series[iSerie];
    var propose = (plan && plan[iSerie]) || null;

    // ⚠️ LE FANTÔME EST UNE CASCADE À QUATRE NIVEAUX (§7 septendecies.3), et
    // l'ordre est la décision :
    //
    //   1. ce qu'on vient de taper dans la séance — MÊME TYPE, et seulement
    //      si ça DÉVIE de ce que la ligne proposait (chantier 46, puis 48b)
    //   2. LE PLAN du moteur, là où il couvre la ligne (48b-5b-2)
    //   3. la dernière séance, même type, même rang (chantier 38)
    //   4. `charge_cible_kg` — la charge de départ, sur un exercice JAMAIS FAIT
    //      seulement (§7 quindecies.3, chantier 52)
    //
    // Le moteur se place AU-DESSUS de la dernière séance et EN DESSOUS de la
    // saisie : ce qu'on vient de taper reste souverain — « ta saisie fait
    // foi » —, mais entre une proposition et un souvenir, c'est la proposition
    // qui parle. La colonne « précédent », elle, ne lit toujours que le passé.
    var charge = derniereSaisie(exo, iSerie, 'charge_kg', prec, plan);
    if (charge === null && propose && propose.charge_kg !== null) charge = propose.charge_kg;
    // §9.15.3 (49-U18, 01/10/2026) — UNE DÉGRESSIVE NE REPREND JAMAIS LA
    // CHARGE D'UNE ANCIENNE SÉANCE : sa charge vient du coach (`THPlan`), et
    // à la barre il la laisse vide (« Pas de dégressive à la barre »). Le
    // curl EZ du 01/10 reprenait les 15 kg de la fois d'avant là où le plan ne
    // plaçait pas la dégressive.
    if (charge === null && ligne && typeDe(propre) !== 'degressive' && typeDe(propre) !== 'recul') charge = ligne.charge_kg;
    // §7 quindecies.3 (52-1) — « jamais fait » : aucune séance de l'historique
    // ne porte cet exercice (`prec` nul). Déjà fait, la charge de départ se tait,
    // même sans séance au même rang : c'est le coach qui décide.
    if ((charge === null || charge === undefined) && propre && !prec) {
      charge = propre.charge_cible_kg;
    }

    // ⚠️ LES REPS SUIVENT LE MÊME ORDRE : le plan d'abord (48b-5b-2, tranché
    // le 20/09/2026), puis l'INTENTION DE **CETTE** LIGNE (ch. 43), puis la
    // fois d'avant. « Vise 5 » en jaune et un fantôme à 8 sur la même ligne
    // seraient deux voix ; `reps_visees` est le pendant de `charge_cible_kg`,
    // une intention de routine qui parle quand le moteur se tait.
    var reps = propose ? propose.reps : null;
    // La ligne proposée : AUCUN repli, ni la routine ni la fois d'avant — ses
    // reps se tapent (§9.14, ECRAN §3.2).
    var aTaper = !!(propose && propose.proposee);
    if (!aTaper && (reps === null || reps === undefined) && propre) reps = propre.reps_visees;
    if (!aTaper && (reps === null || reps === undefined) && ligne) reps = ligne.reps;

    // La durée et la distance suivent les reps (ECRAN-SAISIE §7 septendecies.3,
    // 54-1) : ce qu'on vient de taper dans la séance, puis LA ROUTINE
    // (`duree_cible_s`, `distance_cible_m`, descendues par
    // `exerciceDepuisRoutine`), puis ce qu'on a fait au même rang la dernière
    // fois. « Les reps, c'est la routine » : la durée d'un cardio est de même nature.
    var duree = derniereSaisie(exo, iSerie, 'duree_s', prec);
    if (duree === null && propre && propre.duree_cible_s !== null && propre.duree_cible_s !== undefined) {
      duree = propre.duree_cible_s;
    }
    if (duree === null && ligne) duree = ligne.duree_s;
    var distance = derniereSaisie(exo, iSerie, 'distance_m', prec);
    if (distance === null && propre && propre.distance_cible_m !== null && propre.distance_cible_m !== undefined) {
      distance = propre.distance_cible_m;
    }
    if (distance === null && ligne) distance = ligne.distance_m;

    return {
      charge_kg: charge === undefined ? null : charge,
      reps: reps === undefined ? null : reps,
      duree_s: duree === undefined ? null : duree,
      distance_m: distance === undefined ? null : distance
    };
  }

  // ── Le repos : la cible et son échéance ─────────────────────────────────
  //
  // La cible vient de la routine (`repos_cible_s`), et une cible mal réglée est
  // le cas courant : on l'ajuste par pas de 15 s, en séance, sans rien
  // enregistrer. Le réglage vaut pour le repos en cours, pas pour la routine —
  // corriger la routine depuis la salle serait une décision prise en trois
  // secondes et gardée pour toujours.
  var PAS_REPOS = 15;

  // ⚠️ LA BORNE BASSE EST ZÉRO, ET ELLE VEUT DIRE « FINI » (§7 tervicies, ch. 49).
  //
  // Le chantier 47 refusait de descendre sous la borne. C'était la bonne règle
  // sur le MAUVAIS OBJET : elle protège le repos PRESCRIT — une consigne, qui
  // ne se règle qu'à la molette et dont la désactivation est un geste explicite
  // (§7 sexdecies.3) — et elle avait été posée sur le repos EN COURS, qui est
  // un décompte. Quatre appuis sur « −15 » pendant un repos de 60 s veulent
  // dire « arrête-toi maintenant », pas « refuse-moi ». C'est ce que fait
  // n'importe quel minuteur.
  //
  // Cette fonction redevient donc de l'ARITHMÉTIQUE BORNÉE, et rien d'autre :
  // elle rend une valeur dans [0, REPOS_MAX]. C'est `reposTermine` qui dit ce
  // que zéro signifie, et `rendreChrono` qui en tire la conséquence — au même
  // endroit, exactement, que pour un décompte arrivé à zéro tout seul.
  function ajusterCible(cible, delta) {
    var base = Number(cible) || 0;
    var n = base + (Number(delta) || 0);
    if (n < 0) n = 0;
    if (n > bornesDeRepos().mesureMax) n = bornesDeRepos().mesureMax;
    return n;
  }

  // À l'échéance : UNE SEULE FOIS. Pas de décompte qui presse, pas d'alarme au
  // dépassement, rien qui se répète — le chronomètre informe, il ne commande
  // pas (§7 ter.3). Une cible à zéro ne sonne jamais : zéro veut dire
  // « pas de cible », pas « tout de suite ».
  // ══ CE QUI ARME LE CHRONOMÈTRE (§7 novodecies) ═══════════════════════════
  //
  // ⚠️ DÉFAUT CONSTATÉ SUR DEVICE LE 17/09, APRÈS LE CHANTIER 44 : un repos
  // désactivé faisait quand même partir le chronomètre, qui comptait sans but.
  //
  // La cause n'était PAS la confusion `NULL`/zéro soupçonnée — le branchement
  // lisait bien `null`, et l'affichait (« cible — »). Il armait quand même :
  // l'armement n'était conditionné par RIEN. `chrono` devenait un objet non
  // nul, donc la barre s'affichait ; et comme le prédicat d'arrêt d'alors
  // (`reposFige`, fondue depuis dans `reposTermine`) rendait faux sans cible,
  // l'intervalle d'une seconde ne s'arrêtait jamais.
  //
  // La décision vit donc ICI, en une fonction pure, plutôt que dans une
  // condition au point d'appel : c'est la seule forme qu'une mutation peut
  // tuer, et le test du chantier 44 n'en tuait aucune — il vérifiait le
  // STOCKAGE de `null` et prétendait dans son nom vérifier l'armement.
  //
  // Zéro n'arme pas non plus : `routine_exos_repos_borne` commence à 5 s, donc
  // un zéro ne peut venir que d'un défaut — et « 0:00 de repos » serait une
  // prescription, pas une absence.
  // ⚠️ L'EXTINCTION N'EST PAS L'ARMEMENT (§7 tervicies, toujours vrai) — mais
  // l'extinction, elle, n'a qu'UNE forme : voir `reposTermine` plus bas.
  //
  //   · `cibleArmable` répond « ce repos doit-il COMMENCER ? » — un repos JAMAIS
  //     PRESCRIT (`null`) n'arme rien, et c'est le défaut que le chantier 45 a
  //     fermé ;
  //   · `reposTermine` répond « ce repos est-il FINI ? », et elle couvre les DEUX
  //     façons d'y arriver — le décompte arrivé à zéro tout seul comme le
  //     « −15 » qui l'y pousse.
  //
  // ⚠️ `reposEcoule(cible)` A DISPARU AU CHANTIER 51. Elle ne regardait que la
  // cible, donc elle ne voyait qu'UN des deux chemins vers zéro — celui du
  // geste. C'est exactement le défaut que ce chantier ferme.

  function cibleArmable(cible) {
    var n = nombreOuNul(cible);
    if (n === null || !(n > 0)) return null;
    return n;
  }

  function echeanceAtteinte(cible, secondes, dejaSonne) {
    if (dejaSonne) return false;
    var c = Number(cible) || 0;
    if (c <= 0) return false;
    return (Number(secondes) || 0) >= c;
  }

  // ══ LE REPOS FINI — UNE RÈGLE, UN ENDROIT (§7 quinvicies, ch. 51) ════════
  //
  // ⚠️ DÉFAUT CONSTATÉ SUR DEVICE APRÈS LA PR #290 : « −15 » jusqu'à zéro faisait
  // disparaître la barre, mais un décompte qui arrivait à zéro TOUT SEUL la
  // laissait figée. Deux chemins vers le même état, un seul l'éteignait —
  // parce que l'extinction était branchée sur le GESTE (`ajusterRepos`) et non
  // sur l'ÉTAT. Même maladie que le fantôme au 39, le volume au 40,
  // `derniereSaisie` au 46 et `cibleArmable` au 47 : une règle appliquée à un
  // endroit sur deux (CADRAGE-V2 §2 undecies).
  //
  // La règle juste est UNE : LE DÉCOMPTE À ZÉRO ÉTEINT LA BARRE, QUELLE QUE SOIT
  // LA FAÇON D'Y ARRIVER. Un « −15 » n'est qu'un moyen d'y arriver plus vite ;
  // ce n'est pas un second comportement.
  //
  // Elle se LIT donc du restant, et de rien d'autre — `secondesRestantes` couvre
  // déjà les deux chemins : `s >= c` (arrivé seul) comme `c <= 0` (raccourci à
  // zéro, ou repos désactivé en cours de route). Deux prédicats se sont fondus
  // ici, et chacun ne voyait qu'un chemin.
  //
  // ⚠️ CE QUI FINIT EST L'AFFICHAGE, JAMAIS LA MESURE. `repos_s` se calcule à la
  // validation suivante, depuis l'écart entre deux `validee_a` (`valider`
  // ci-dessus) : il porte le repos RÉEL, même s'il a duré trois fois la cible.
  // La barre s'en va, l'observation continue.
  function reposTermine(cible, secondes) {
    return secondesRestantes(cible, secondes) === 0;
  }

  // ══ UN COMPTE À REBOURS, PAS UN CHRONOMÈTRE (§7 quatervicies, ch. 50) ═══
  //
  // Le grand nombre de la barre était le temps ÉCOULÉ : il montait de 0:00 vers
  // la cible, écrite en petit à côté. Entre deux séries, personne ne se demande
  // depuis combien de temps il souffle — il se demande COMBIEN IL LUI RESTE. Le
  // montant faisait faire la soustraction de tête.
  //
  // ⚠️ ET ÇA REND LE §7 TERVICIES LISIBLE : « −15 » fait maintenant DESCENDRE le
  // grand nombre, et la barre s'en va quand il atteint zéro. Avant, le même
  // geste faisait MONTER le nombre vers une cible qui, elle, descendait — deux
  // mouvements opposés pour un seul appui.
  //
  // ⚠️ LA MESURE N'EST PAS TOUCHÉE, ET C'EST LE POINT. `repos_s` se calcule à la
  // validation suivante, depuis l'écart entre deux `validee_a` (`valider`) : il
  // porte le repos RÉEL, même s'il a duré trois fois la cible. On change ce
  // qu'on MONTRE, jamais ce qu'on observe.
  //
  // Sans cible, il ne reste rien à décompter : zéro. Le cas ne se produit plus
  // depuis le chantier 45 — `demarrerChrono` passe par `cibleArmable`, donc tout
  // chronomètre vivant a une cible > 0 — mais la fonction reste TOTALE : elle
  // répond pour toute entrée plutôt que de rendre un nombre qui n'a pas de sens.
  function secondesRestantes(cible, secondes) {
    var c = Number(cible) || 0;
    if (c <= 0) return 0;
    var s = Number(secondes) || 0;
    return s >= c ? 0 : c - s;
  }

  // ══ 136 (audit du 16/10, E13 ; audit iPhone I-06) — LE REPOS SURVIT AU RECHARGEMENT ══
  //
  // Le chronomètre vivait en mémoire seulement : une page rechargée pendant un repos (ou une app qu'iOS ferme en
  // arrière-plan) rouvrait la séance SANS son repos. Il ne s'écrit pourtant nulle part, et il n'a pas à l'être : le
  // repos en cours est celui qui suit la DERNIÈRE série validée, et son départ EST son `validee_a`. On le relit donc,
  // par le même calcul « depuis » que l'affichage (`secondesDeRepos` : maintenant − départ) — jamais un compteur
  // gardé, qui dériverait du temps réel dès que la page dort.
  //
  //   · `cibleDe(iExo, iSerie)` : la cible du repos APRÈS cette série, la règle de la validation (`Plan.reposApres`) —
  //     passée par `cibleArmable`, comme à la validation : un repos jamais prescrit ne revient pas ;
  //   · un repos DÉJÀ ÉCHU ne revient pas (`secondesRestantes` à zéro) : rien à décompter, et l'échéance ne se
  //     rejoue pas ;
  //   · rend `{ depuis, cible, iExo, iSerie }` (`depuis` en ms : l'instant de la validation), ou `null`.
  //
  // À égalité d'instant, la première série dans l'ordre de la séance (celle de `derniereValidation`).
  // La dernière série validée de la séance (la plus récente `validee_a`) : `{ t, iExo, iSerie }` ou `null`. UNE lecture, pour le
  // repos à reprendre et pour l'endroit où reprendre la séance (carnet, 10/12/2026).
  function derniereValidee(seance) {
    var derniere = null;
    toutesLesSeries(seance || {}).forEach(function (x) {
      var t = x.serie && x.serie.validee_a ? Date.parse(x.serie.validee_a) : NaN;
      if (isNaN(t)) return;
      if (!derniere || t > derniere.t) derniere = { t: t, iExo: x.iExo, iSerie: x.iSerie };
    });
    return derniere;
  }

  // Carnet (10/12/2026, relevé D8) — OÙ REPRENDRE UNE SÉANCE : la première série pas encore faite après la dernière validée, dans
  // son exercice puis dans les suivants ; à défaut, la première pas encore faite de toute la séance. `{ iExo, iSerie }` ou `null`
  // (rien de validé, ou tout est fait : la séance s'ouvre en haut). Pure : une position, aucune décision du coach.
  // 23/12/2026 — `ordre` (facultatif) : les séries dans l'ordre de l'ÉCRAN, `[{ iExo, iSerie }]`. Un superset s'y lit par tours : après A1
  // vient B1. Sans lui, l'ordre des exercices (après A1 venait A2 : « Ensuite » et la reprise se trompaient d'exercice).
  function serieOuReprendre(seance, ordre) {
    return derniereValidee(seance) ? prochaineSerie(seance, ordre) : null;
  }
  // La série à faire maintenant : la même lecture, et la toute première tant que rien n'est validé. `null` : tout est fait.
  function prochaineSerie(seance, ordre) {
    var derniere = derniereValidee(seance);
    var plat = (ordre || toutesLesSeries(seance)).map(function (x) { return { iExo: x.iExo, iSerie: x.iSerie }; });
    var rang = -1;
    if (derniere) plat.forEach(function (x, i) { if (x.iExo === derniere.iExo && x.iSerie === derniere.iSerie) rang = i; });
    var aFaire = function (x) { return !partEnBase(seance.exercices[x.iExo].series[x.iSerie]); };
    return plat.slice(rang + 1).filter(aFaire)[0] || plat.filter(aFaire)[0] || null;
  }

  // 27/12/2026 — « UN EXERCICE À LA FOIS » : lequel est ouvert. Un superset se fait d'un bloc : ses exercices comptent ensemble.
  function exercicesEnsemble(seance, i) {
    var exos = (seance && seance.exercices) || [], g = exos[i] && exos[i].groupe_superset;
    if (g === null || g === undefined) return exos[i] ? [i] : [];
    return exos.map(function (e, k) { return e.groupe_superset === g ? k : -1; }).filter(function (k) { return k >= 0; });
  }
  // Toutes ses séries sont cochées (une chauffe laissée de côté ne retient personne) ; un exercice sans série n'est pas fini.
  function toutEstFaitIci(seance, i) {
    var series = [].concat.apply([], exercicesEnsemble(seance, i).map(function (k) { return seance.exercices[k].series || []; }))
      .filter(function (s) { return typeDe(s) !== 'echauffement'; });
    return series.length > 0 && series.every(partEnBase);
  }
  // `avant` : ce que cette fonction a rendu la fois d'avant, `{ iExo, slug, fini, avance }` (`avance` : il vient de s'ouvrir tout seul), ou `null` (l'app choisit : la série qui attend). L'exercice ouvert le reste
  // jusqu'à ce qu'il se FINISSE sous les yeux de la personne (`attend(iExo)` : une question à son sujet attend sa réponse) ; le suivant pas fini s'ouvre alors.
  // Un exercice déjà fini, ouvert pour le relire, ne se referme pas. `null` : tout est coché, tout est replié. Pure : rien du coach ne se décide ici.
  function exerciceOuvert(seance, avant, ordre, attend) {
    var exos = (seance && seance.exercices) || [], i = -1;
    var ouvrir = function (k) { return { iExo: k, slug: exos[k].exercise_slug, fini: toutEstFaitIci(seance, k) }; };
    if (avant) {
      if (exos[avant.iExo] && exos[avant.iExo].exercise_slug === avant.slug) i = avant.iExo;
      else {
        i = exos.map(function (e) { return e.exercise_slug; }).indexOf(avant.slug);   // déplacé
        if (i < 0 && exos[avant.iExo]) i = avant.iExo;   // remplacé ou retiré : sa place
      }
    }
    if (i >= 0) {
      if (avant.fini || !toutEstFaitIci(seance, i)) return ouvrir(i);
      if (exercicesEnsemble(seance, i).some(function (k) { return attend && attend(k); })) return Object.assign(ouvrir(i), { fini: false });
      var rangs = exos.map(function (e, k) { return k; }), dernier = exercicesEnsemble(seance, i).pop();
      var suivant = rangs.slice(dernier + 1).concat(rangs.slice(0, dernier)).filter(function (k) { return !toutEstFaitIci(seance, k); })[0];
      return suivant === undefined ? null : Object.assign(ouvrir(suivant), { avance: true });
    }
    var p = prochaineSerie(seance, ordre);
    return p ? ouvrir(p.iExo) : null;
  }

  function reposAReprendre(seance, cibleDe, maintenant) {
    if (!seance || seance.statut !== EN_COURS || typeof cibleDe !== 'function') return null;
    var derniere = derniereValidee(seance);
    if (!derniere) return null;
    var c = cibleArmable(cibleDe(derniere.iExo, derniere.iSerie));
    if (c === null) return null;
    var m = maintenant instanceof Date ? maintenant.getTime() : Number(maintenant);
    if (!isFinite(m)) return null;
    var ecoule = Math.max(0, Math.round((m - derniere.t) / 1000));
    if (secondesRestantes(c, ecoule) === 0) return null;
    return { depuis: derniere.t, cible: c, iExo: derniere.iExo, iSerie: derniere.iSerie };
  }

  // ══ 84 (12/10/2026) — UNE SÉANCE VIVANTE D'UN AUTRE APPAREIL ═══════════
  //
  // ECRAN-SAISIE §7 duovicies.1 ter. Une séance `en_cours` d'un autre appareil
  // est VIVANTE si sa dernière série validée (`validee_a`), à défaut son début,
  // date de MOINS de 45 minutes : on ne la ferme ni ne la reprend sans demander.
  // Au-delà, elle est ABANDONNÉE (plantage, téléphone éteint) et se traite comme
  // avant. Pourquoi 45 : sur les vraies séances, 99 % des repos entre deux
  // séries validées durent moins de 21 minutes, le plus long 31.
  //
  // Pures : « maintenant » est un PARAMÈTRE, jamais l'horloge.
  var MINUTES_VIVANTE = 45;

  // L'instant de la dernière activité : la plus récente `validee_a` des séries,
  // sinon le début de la séance. `null` si rien n'est lisible.
  function derniereActivite(ligne, series) {
    var t = null;
    (series || []).forEach(function (s) {
      var v = s ? Date.parse(s.validee_a) : NaN;
      if (!isNaN(v) && (t === null || v > t)) t = v;
    });
    if (t === null && ligne) {
      var d = Date.parse(ligne.debut);
      if (!isNaN(d)) t = d;
    }
    return t === null ? null : new Date(t).toISOString();
  }

  // Vivante : `en_cours`, et une activité de moins de 45 minutes (strict).
  function estVivante(ligne, series, maintenantIso) {
    if (!ligne || ligne.statut !== 'en_cours') return false;
    var a = derniereActivite(ligne, series);
    var m = Date.parse(maintenantIso);
    if (a === null || isNaN(m)) return false;
    return m - Date.parse(a) < MINUTES_VIVANTE * 60 * 1000;
  }

  // Les mots des deux feuilles (la maquette 84, au mot près). `cas` : 'reprendre'
  // (j'ouvre l'app, pas de séance ici) ou 'commencer' (je commence une séance).
  // L'heure, à l'heure du téléphone (`THModele.heureMinute`).
  function feuilleAutreAppareil(ligne, series, cas) {
    var aSerie = (series || []).some(function (s) { return s && !isNaN(Date.parse(s.validee_a)); });
    var heure = racine.THModele.heureMinute(derniereActivite(ligne, series));
    var titreSeance = ligne && ligne.titre ? ligne.titre : 'Séance';
    var fait = titreSeance + ' · ' + (aSerie ? 'dernière série à ' : 'commencée à ') + heure + '.';
    if (cas === 'commencer') {
      return { titre: 'Une séance est en cours sur un autre appareil',
               aide: fait + ' Une seule séance à la fois : la terminer pour commencer celle-ci ?',
               libelle: 'La terminer et commencer', libelleAnnuler: 'Annuler' };
    }
    return { titre: 'Une séance est en cours sur un autre appareil', aide: fait,
             libelle: 'La continuer ici', libelleAnnuler: 'Pas maintenant' };
  }

  var api = {
    MINUTES_VIVANTE: MINUTES_VIVANTE,
    derniereActivite: derniereActivite,
    estVivante: estVivante,
    feuilleAutreAppareil: feuilleAutreAppareil,
    TYPES: TYPES, RESSENTIS: RESSENTIS,
    PAS_REPOS: PAS_REPOS,
    ajusterCible: ajusterCible,
    cibleArmable: cibleArmable,
    echeanceAtteinte: echeanceAtteinte,
    reposTermine: reposTermine,
    secondesRestantes: secondesRestantes,
    reposAReprendre: reposAReprendre,
    derniereValidee: derniereValidee,
    serieOuReprendre: serieOuReprendre, prochaineSerie: prochaineSerie, exerciceOuvert: exerciceOuvert, toutEstFaitIci: toutEstFaitIci, exercicesEnsemble: exercicesEnsemble, videDeSaisie: videDeSaisie,
    EN_COURS: EN_COURS, TERMINEE: TERMINEE, get REPOS_MAX() { return bornesDeRepos().mesureMax; },
    get REPOS_CIBLE_MIN() { return bornesDeRepos().cibleMin; }, get REPOS_CIBLE_MAX() { return bornesDeRepos().cibleMax; },
    SALLE_MAX: SALLE_MAX,
    TITRE_MAX: TITRE_MAX,
    LEGENDE_MAX: LEGENDE_MAX,
    creer: creer,
    serieVide: serieVide,
    ajouterExercice: ajouterExercice,
    insererMobilite: insererMobilite,
    ajouterSerie: ajouterSerie,
    ajouterDegressive: ajouterDegressive,
    insererChauffes: insererChauffes,
    retirerLignesDeTest: retirerLignesDeTest,
    retirerChauffesNonFaites: retirerChauffesNonFaites,
    retirerSerie: retirerSerie,
    modifierSerie: modifierSerie,
    changerType: changerType,
    marquerManquee: marquerManquee,
    typerSelonLePlan: typerSelonLePlan,
    reculsEnSeriesEgales: reculsEnSeriesEgales,
    seriesEnReculsDeNouveau: seriesEnReculsDeNouveau,
    marquerHorsCalcul: marquerHorsCalcul,
    definirEffort: definirEffort,
    definirNoteExercice: definirNoteExercice,
    definirNoteSerie: definirNoteSerie,
    definirReposCible: definirReposCible, poserLeReposDeLEssai: poserLeReposDeLEssai,
    decrire: decrire,
    salleDeFin: salleDeFin,
    avecSalleDeFin: avecSalleDeFin,
    ecartsRoutine: ecartsRoutine,
    relueDeLaBase: relueDeLaBase,
    routineEtSeance: routineEtSeance,
    poserZoneDePlan: poserZoneDePlan,
    activite: activite,
    avancerTours: avancerTours,
    tourAtteint: tourAtteint,
    normaliserGroupes: normaliserGroupes,
    reprendre: reprendre,
    marquerLeBrouillonDAvant: marquerLeBrouillonDAvant,
    refaire: refaire,
    deplacerVers: deplacerVers,
    deplacerExercice: deplacerExercice,
    reordonnerBlocs: reordonnerBlocs,
    grouperBlocs: grouperBlocs,
    degrouperExercice: degrouperExercice,
    plusTard: plusTard,
    occurrenceSansCoach: occurrenceSansCoach,
    occurrenceSansCoachChoisie: occurrenceSansCoachChoisie,
    marquerSansCoach: marquerSansCoach,
    retirerSansCoach: retirerSansCoach,
    occurrenceAutreMachine: occurrenceAutreMachine, marquerAutreMachine: marquerAutreMachine, oublierGestes: oublierGestes, GESTES_SALLE: GESTES_SALLE,
    poserHabituelle: poserHabituelle,
    uuidDOccurrence: uuidDOccurrence,
    freresProposes: freresProposes, CHOISI_AU_MOINS: CHOISI_AU_MOINS, foisChoisi: foisChoisi, phraseDeLHabitude: phraseDeLHabitude,
    exercicesProposes: exercicesProposes,
    COUSINS_PROPOSES: COUSINS_PROPOSES,
    remplacerExercice: remplacerExercice, gesteDesChauffes: gesteDesChauffes, marqueDesChauffes: marqueDesChauffes, jourHorsHabitude: jourHorsHabitude, marqueDeLaMobilite: marqueDeLaMobilite, gesteDeLaChauffeRetiree: gesteDeLaChauffeRetiree, chauffesPoseesParLeCoach: chauffesPoseesParLeCoach,
    insererExercice: insererExercice, essaiRemis: essaiRemis,
    essayerMarche: essayerMarche, finirEnPlusFacile: finirEnPlusFacile,
    annulerEssaiMarche: annulerEssaiMarche,
    remettreDepartApresMarche: remettreDepartApresMarche,
    continuerMarche: continuerMarche,
    exercicesPourLaRoutine: exercicesPourLaRoutine, defaireLeRemplacement: defaireLeRemplacement,
    essayerUneRep: essayerUneRep,
    retirerExercices: retirerExercices, remettreExercices: remettreExercices,
    compterAEffacer: compterAEffacer,
    valider: valider,
    devalider: devalider,
    derniereValidation: derniereValidation,
    terminer: terminer,
    alerteDeDuree: alerteDeDuree,
    dureeDite: dureeDite,
    get SEUIL_SEANCE_LONGUE_MS() { return seuilSeanceLongue(); },
    SEUIL_DERNIERE_SERIE_MS: SEUIL_DERNIERE_SERIE_MS,
    SEUIL_FIN_OUBLIEE_MS: SEUIL_FIN_OUBLIEE_MS,
    finOubliee: finOubliee, garderOuverte: garderOuverte, pausesMesurees: pausesMesurees, debutSansPause: debutSansPause, exercicesPasFaits: exercicesPasFaits,
    COLONNES_SET: COLONNES_SET,
    COLONNES_SET_EN_PLUS: COLONNES_SET_EN_PLUS,
    COLONNES_SESSION: COLONNES_SESSION,
    COLONNES_SESSION_EN_PLUS: COLONNES_SESSION_EN_PLUS,
    verifierColonnes: verifierColonnes,
    ecartDeColonnes: ecartDeColonnes,
    provenanceIncomplete: provenanceIncomplete,
    seriesIncompletes: seriesIncompletes,
    partEnBase: partEnBase,
    exerciceFini: exerciceFini,
    blocFini: blocFini,
    slugsDuBloc: slugsDuBloc,
    REPS_MAX_SERIE: REPS_MAX_SERIE,
    plafonne: plafonne,
    repsBornees: repsBornees,
    dureeBornee: dureeBornee,
    bornerLigne: bornerLigne,
    oublierRangsOrigine: oublierRangsOrigine,
    idsRetires: idsRetires,
    semerIdentifiants: semerIdentifiants,
    toutesLesSeries: toutesLesSeries,
    seancesAReculs: seancesAReculs,
    sansPeriodesAllegees: sansPeriodesAllegees,
    compter: compter, toutEstCoche: toutEstCoche,
    rempliesNonValidees: rempliesNonValidees,
    resteAFaire: resteAFaire,
    appliquerLeRaccourci: appliquerLeRaccourci,
    nombreDeSeriesAFaire: nombreDeSeriesAFaire,
    remettreSerie: remettreSerie,
    allegerSeries: allegerSeries, rendreSeriesAllegees: rendreSeriesAllegees,
    quitterRang: quitterRang,
    rendreRang: rendreRang,
    minutesEcoulees: minutesEcoulees,
    delaiProchaineMinute: delaiProchaineMinute,
    lignes: lignes,
    ligneSession: ligneSession,
    noterGeste: noterGeste, tentativeDeMax: tentativeDeMax, rangerLesPrevues: rangerLesPrevues, quitterLaTentative: quitterLaTentative, ajusterLEssaiPose: ajusterLEssaiPose, estDesEtirements: estDesEtirements, leCoachSeTait: leCoachSeTait, remettreLeCoach: remettreLeCoach,
    choixDeLaTenueMax: choixDeLaTenueMax, choisirLaTenueMax: choisirLaTenueMax,
    repriseDeFigure: repriseDeFigure, figuresRemplaceesPourLaReprise: figuresRemplaceesPourLaReprise, poserLaRepriseDeFigure: poserLaRepriseDeFigure, reprendreSaFigure: reprendreSaFigure,
    gestesPropres: gestesPropres,
    GESTES: GESTES,
    GESTES_DU_COACH: GESTES_DU_COACH,
    GESTES_NOTES: GESTES_NOTES,
    precedent: precedent,
    precedentDeLOccurrence: precedentDeLOccurrence,
    correspondant: correspondant,
    bandeDePrecedent: bandeDePrecedent,
    dansUnePeriodeAllegee: dansUnePeriodeAllegee,
    derniereSaisie: derniereSaisie,
    fantome: fantome,
    casesManquantes: casesManquantes,
    casesPerdues: casesPerdues,
    grisValide: grisValide,
    donneeFacultativeVide: donneeFacultativeVide,
    planDe: planDe,
    couvertureSeance: couvertureSeance,
    typeDe: typeDe,
    figeesDe: figeesDe,
    occurrenceCoachee: occurrenceCoachee,
    parisDeLOccurrence: parisDeLOccurrence,
    observationTenue: observationTenue,
    peutObserver: peutObserver,
    parisAObserver: parisAObserver,
    observationsARenvoyer: observationsARenvoyer
  };

  racine.THSeance = api;
  if (typeof module !== 'undefined' && module.exports) module.exports = api;
})(typeof self !== 'undefined' ? self : globalThis);
