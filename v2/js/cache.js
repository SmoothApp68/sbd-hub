// v2/js/cache.js — magasin local des données, sur IndexedDB.
//
// Pourquoi IndexedDB et pas localStorage. Mesuré sur le plus gros compte :
// 28 103 séries pèsent 15 Mo, les 1 221 séances 545 Ko. localStorage plafonne
// autour de 5 Mo, ne stocke que des chaînes — il faudrait sérialiser tout le
// corpus en un seul JSON, le reparser à chaque ouverture et le réécrire en
// entier à chaque synchronisation — et le v1 a déjà heurté ce mur (« plafond
// localStorage ~2700 séances », CLAUDE.md). IndexedDB écrit enregistrement par
// enregistrement, s'interroge par index, et son quota se compte en centaines
// de mégaoctets.
//
// Ce n'est pas un cache de requêtes : le service worker n'a rien à voir ici et
// ne met AUCUNE réponse Supabase en cache. Celui-ci est explicite, interrogeable,
// et on sait toujours ce qu'il contient.

(function (racine) {
  'use strict';

  var NOM = 'trainhub-v2';
  // VERSION 2 : ajout du magasin `pesees`.
  // VERSION 3 : ajout de `brouillon` (la séance en cours) et `attente` (la file
  //   d'écriture). La montée de version est la seule façon de créer un magasin —
  //   et elle est sans perte, les magasins existants ne sont pas touchés.
  // VERSION 4 : ajout de `zones` (les corrections de zone, §9.1.1).
  // VERSION 5 : ajout de `predictions` (§9.11).
  // VERSION 6 : ajout de `modes` (le mode de chaque exercice, §9.17 — Progresser
  //   ou Entretenir ; `modes_exercice` en base). Sans perte, comme les autres.
  // VERSION 7 : ajout de `records` (le journal des records, 58-2 ; MOTEUR
  //   §9.23, `v2_061`). Sans perte, comme les autres.
  // VERSION 8 : ajout de `alias` (les noms alternatifs communs, `exercise_alias`,
  //   126 — la recherche d'exercice les cherche hors ligne). Sans perte : un
  //   cache d'avant s'ouvre, le magasin naît vide et se remplit à la
  //   synchronisation suivante.
  // VERSION 9 : ajout de `routines` (la copie des routines AVEC leurs exercices et séries, telles que `Donnees.mesRoutines` les rend :
  //   à froid sans réseau, on démarre depuis elle). Sans perte : un cache d'avant s'ouvre, le magasin naît vide et se remplit à la
  //   première lecture réussie. Rafraîchi en entier (`remplacerTout`) ; l'ÉCRITURE d'une routine reste en ligne.
  var VERSION = 10;
  // Les magasins que cette version CRÉE. Depuis P0 (28/11/2026), « Quitter » (`viderTout`) et le changement de
  // compte (`changerDeCompte`) ne vident plus cette liste : ils PARCOURENT les magasins de la base
  // (`nomsDesMagasins`), si bien qu'un magasin oublié ici serait vidé quand même. Elle reste la référence :
  // `records` (58-2) y est ; `predictions` y manquait (relevé de sécurité 59-0)
  // et y est depuis 59-2. Tout magasin créé plus bas doit y figurer — le test
  // `v2-cache-integrite` le vérifie, magasin par magasin.
  var MAGASINS = ['seances', 'series', 'exercices', 'pesees', 'meta', 'zones', 'modes',
                  'brouillon', 'attente', 'records', 'predictions', 'alias', 'routines', 'medias'];
  var LOT = 500;
  var _db = null;
  // ⚠️ 117 (audit du 16/10, 06 #7) — UNE AUTRE PAGE QUI GARDE L'ANCIENNE VERSION OUVERTE.
  //
  // Le jour où `VERSION` monte, une page restée ouverte avec l'ancienne (un second onglet, une page en arrière-plan)
  // garde sa connexion : l'ouverture de la nouvelle passe en `blocked` et ATTEND sans fin — `entrerVraiment`
  // attendait avec elle, et l'app ne posait aucun écran. Deux gestionnaires :
  //   · `onversionchange` sur CHAQUE connexion ouverte ici : une autre page demande une version plus haute (ou la
  //     trappe `/__sw-off` efface la base) → on ferme la nôtre, tout de suite. Une page à jour ne bloque donc plus
  //     personne ; la suivante rouvrira si elle en a besoin.
  //   · `onblocked` : passé `DELAI_BLOQUE_MS`, l'ouverture est REJETÉE (les `try/catch` de l'app prennent le
  //     relais : elle démarre sur le réseau et le DIT, `estBloquee`), et la base locale reste HORS SERVICE pour
  //     cette page — une connexion qui arriverait après coup est refermée : une page qui a démarré sans son cache
  //     n'y écrit pas plus tard sans que son propriétaire ait été vérifié.
  var DELAI_BLOQUE_MS = 3000;
  var _ouverture = null;
  var _horsService = null;

  function ouvrir() {
    if (_db) return Promise.resolve(_db);
    if (_horsService) return Promise.reject(_horsService);
    if (_ouverture) return _ouverture;
    _ouverture = new Promise(function (resoudre, rejeter) {
      if (!racine.indexedDB) { _ouverture = null; return rejeter(new Error('IndexedDB indisponible')); }
      var req = racine.indexedDB.open(NOM, VERSION);
      var minuteur = null, abandonnee = false;
      req.onblocked = function () {
        if (minuteur || abandonnee) return;
        minuteur = setTimeout(function () {
          abandonnee = true;
          _horsService = new Error('Base locale bloquée par une autre page de l’app restée ouverte');
          _horsService.code = 'IDB_BLOQUEE';
          _ouverture = null;
          rejeter(_horsService);
        }, DELAI_BLOQUE_MS);
      };
      req.onupgradeneeded = function (e) {
        var db = e.target.result;
        if (!db.objectStoreNames.contains('seances')) {
          db.createObjectStore('seances', { keyPath: 'id' }).createIndex('debut', 'debut');
        }
        if (!db.objectStoreNames.contains('series')) {
          db.createObjectStore('series', { keyPath: 'id' }).createIndex('session_id', 'session_id');
        }
        if (!db.objectStoreNames.contains('exercices')) db.createObjectStore('exercices', { keyPath: 'slug' });
        if (!db.objectStoreNames.contains('pesees')) db.createObjectStore('pesees', { keyPath: 'id' });
        if (!db.objectStoreNames.contains('meta')) db.createObjectStore('meta', { keyPath: 'cle' });
        // La séance en cours. UN seul enregistrement, réécrit en entier à chaque
        // geste : une séance pèse quelques kilo-octets, et une écriture complète
        // dans une transaction unique ne peut pas laisser un état à moitié écrit.
        // C'est ce qui la fait survivre à une app tuée en pleine saisie.
        if (!db.objectStoreNames.contains('brouillon')) db.createObjectStore('brouillon', { keyPath: 'cle' });
        // La file d'écriture. Elle vit ICI et pas en mémoire : une séance saisie
        // hors ligne doit retrouver sa file au redémarrage, sinon elle ne
        // monterait jamais.
        if (!db.objectStoreNames.contains('attente')) db.createObjectStore('attente', { keyPath: 'cle' });
        // §9.1.1 — les corrections de zone. UN HISTORIQUE EN AJOUT SEUL : une
        // ligne par choix, la plus récente fait foi. Il grandit, il vient de
        // DEUX sources — l'appareil et le serveur — et les deux se fondent par
        // `id`, donc `ecrireLot` (un `put` par ligne) et jamais
        // `remplacerTout`, qui vide avant d'écrire.
        //
        // ⚠️ AUCUN CODE DE MIGRATION ICI, ET C'EST VOULU. Chaque magasin se
        // crée s'il manque : une montée depuis la version 1, 2 ou 3 passe par
        // ce même bloc et ne touche à aucun magasin existant. Les séances, les
        // séries, le profil et la file traversent la montée intacts — c'est ce
        // que `tests/unit/v2-cache-montee.test.js` prouve.
        if (!db.objectStoreNames.contains('zones')) {
          db.createObjectStore('zones', { keyPath: 'id' }).createIndex('exercise_slug', 'exercise_slug');
        }
        // §9.17 (50-1) — le mode de chaque exercice : le MÊME patron que les
        // zones, pour la même raison — un historique en ajout seul, de deux
        // sources (l'appareil et le serveur), fondu par `id`. Le choix se fait
        // en salle, sans réseau : il vit ici d'abord.
        if (!db.objectStoreNames.contains('modes')) {
          db.createObjectStore('modes', { keyPath: 'id' }).createIndex('exercise_slug', 'exercise_slug');
        }
        // §9.11 (48c) — LES PRÉDICTIONS, sur l'appareil aussi. Elles y sont
        // pour deux raisons, et la seconde n'est pas du confort : elles disent
        // ce qui a DÉJÀ été noté — fermer l'app au milieu d'une séance et la
        // rouvrir ne doit pas réécrire la consigne qu'on a lue —, et c'est en
        // elles que l'observation retrouve la ligne à compléter.
        if (!db.objectStoreNames.contains('predictions')) {
          // La ligne stockée est CELLE QUI PART EN BASE, sans un champ de
          // plus : un champ local voyagerait et la base le refuserait (42703,
          // code définitif). L'index lit donc dans le fondement.
          db.createObjectStore('predictions', { keyPath: 'id' })
            .createIndex('seance', 'fondement.seance');
        }
        // 58-2 — LE JOURNAL DES RECORDS. La clé est celle de l'unicité en base,
        // (`set_id`, `type`) — pas `id` : une ligne écrite ici à « Terminer »
        // n'a pas encore d'identifiant (la base le tire), et la même ligne
        // revenue du serveur doit tomber sur elle, pas à côté.
        if (!db.objectStoreNames.contains('records')) {
          db.createObjectStore('records', { keyPath: ['set_id', 'type'] })
            .createIndex('session_id', 'session_id');
        }
        // 126 — LES NOMS ALTERNATIFS COMMUNS (`exercise_alias`), la clé de la base (`alias`, le nom tel quel). Partagés
        // comme le catalogue, rafraîchis en entier comme lui (`remplacerTout`).
        if (!db.objectStoreNames.contains('alias')) db.createObjectStore('alias', { keyPath: 'alias' });
        // 28/11/2026 — LA COPIE DES ROUTINES (compte-dépendante : elle est dans `MAGASINS`, donc vidée par « Quitter » et par le changement
        // de compte). Clé : l'identifiant de la routine ; exercices et séries restent imbriqués dans l'enregistrement.
        if (!db.objectStoreNames.contains('routines')) db.createObjectStore('routines', { keyPath: 'id' });
        // 23/12/2026 — LA FILE DES MÉDIAS (photos, puis vidéos) : un fichier de séance part de l'app quand le réseau le permet, et il est
        // GARDÉ ici d'ici là (avant : en mémoire seulement, perdu si l'app se fermait). Compte-dépendante (`MAGASINS`) : vidée par
        // « Quitter » et le changement de compte. Clé : l'identifiant du média, qui fait aussi son nom dans le stockage (un renvoi est idempotent).
        if (!db.objectStoreNames.contains('medias')) db.createObjectStore('medias', { keyPath: 'id' });
      };
      req.onsuccess = function () {
        if (minuteur) clearTimeout(minuteur);
        var db = req.result;
        if (abandonnee) { try { db.close(); } catch (e) { /* déjà fermée */ } return; }
        db.onversionchange = function () {
          try { db.close(); } catch (e) { /* déjà fermée */ }
          if (_db === db) _db = null;
        };
        // 134 (I-02, audit iPhone) — WebKit peut tuer le processus d'IndexedDB quand l'app passe en arrière-plan :
        // la connexion se ferme ANORMALEMENT (`close`). Sans ce gestionnaire, `_db` gardait la connexion morte et
        // chaque écriture échouait jusqu'au prochain lancement. On l'oublie : la suivante rouvrira.
        db.onclose = function () { if (_db === db) _db = null; };
        _db = db;
        _ouverture = null;
        resoudre(db);
      };
      req.onerror = function () {
        if (minuteur) clearTimeout(minuteur);
        _ouverture = null;
        rejeter(req.error);
      };
    });
    return _ouverture;
  }

  function estBloquee() { return !!_horsService; }

  // ⚠️ D1 (lot « aucune perte de séance ») — UN SEUL ONGLET ÉCRIT.
  //
  // La file d'envoi, le brouillon de séance, le profil à envoyer, la file du groupe, la routine en cours d'édition :
  // chacun est UN enregistrement réécrit EN ENTIER depuis la mémoire de la page. Deux onglets ouverts s'écrasent donc
  // l'un l'autre — le dernier qui écrit gagne, et la séance de l'autre disparaît. Un verrou Web Locks, pris pour toute
  // la vie de la page (il tombe seul quand elle meurt, même tuée), désigne l'unique écrivain. Les autres pages
  // LISENT ; toute écriture y est refusée (`code: 'LECTEUR'`), rien n'est écrit par-dessus.
  //   · `_ecrivain === null` : pas encore décidé — les écritures passent (tests, outils). L'app décide à l'entrée.
  //   · Sans `navigator.locks`, on ne peut pas savoir si une autre page écrit : la page ne devient PAS écrivain
  //     (le plus sûr — pas de repli qui ressemblerait à une garantie). Web Locks existe sur Chrome (69), Safari
  //     (15.4) : les deux cibles.
  //   · Un rechargement libère le verrou de l'ancienne page au moment où elle meurt : la nouvelle l'attend un peu
  //     (`ATTENTE_VERROU_MS`, une seule fois, au démarrage — pas dans la file) avant de se déclarer lecteur.
  var NOM_VERROU = 'trainhub-v2-ecrivain';
  var ATTENTE_VERROU_MS = 2000;
  var _ecrivain = null;
  var _demandeVerrou = null;
  var _rendreLeVerrou = null;     // résout la promesse que le verrou tient : le verrou tombe
  var _ecouteurs = [];            // appelés quand la page PERD le verrou (rendu ou pris)
  var _surRefus = [];             // appelés quand une écriture est refusée (LECTEUR)
  var _avantDeRendre = null;      // enregistre ce que la page a en mémoire, avant de rendre le verrou
  var NOM_CANAL = 'trainhub-v2-ecrivain';
  var _canal = null;

  function aPerduLeVerrou() {
    if (_ecrivain !== true) return;
    // ⚠️ D1 + déc. 116 — le verrou est pris (`steal`) ou rendu : le code de cette page CONTINUE de tourner. Elle passe
    // en lecture AU MÊME INSTANT : toute écriture est refusée d'ici là. Sans cela, « Utiliser ici » recréerait deux écrivains.
    _ecrivain = false;
    _rendreLeVerrou = null;
    _ecouteurs.slice().forEach(function (f) { try { f(); } catch (e) { /* un écouteur ne casse rien */ } });
  }

  function repondre(type) { try { _canal.postMessage({ type: type }); } catch (e) { /* canal fermé */ } }
  function rendreLeVerrou() {
    var rendre = _rendreLeVerrou;
    aPerduLeVerrou();
    if (rendre) rendre();
    repondre('verrou-rendu');
  }

  function ouvrirCanal() {
    if (_canal || typeof racine.BroadcastChannel !== 'function') return _canal;
    try { _canal = new racine.BroadcastChannel(NOM_CANAL); } catch (e) { _canal = null; return null; }
    if (typeof _canal.unref === 'function') _canal.unref();   // Node (tests) : le canal ne retient pas le processus
    _canal.onmessage = function (ev) {
      var m = ev && ev.data;
      if (!m || m.type !== 'rends-le-verrou' || _ecrivain !== true) return;
      // 27/12/2026 — SANS FORCER : l'autre fenêtre n'insistera pas. Le verrou ne se rend que si tout est enregistré ET que la demande vaut
      // encore : une page qu'Android réveille après coup le rendrait à personne, et plus aucune fenêtre n'écrirait.
      if (m.sansForcer) {
        Promise.resolve().then(function () { return _avantDeRendre ? _avantDeRendre(true) : true; })
          .then(function (oui) { return oui !== false; }, function () { return false; })
          .then(function (oui) {
            if (_ecrivain !== true || Date.now() > m.avant) return;
            if (oui) rendreLeVerrou(); else repondre('verrou-garde');
          });
        return;
      }
      // L'autre fenêtre demande la main : enregistrer, rendre le verrou, répondre.
      var enregistre = Promise.resolve().then(function () { return _avantDeRendre ? _avantDeRendre() : null; });
      enregistre.catch(function () { /* l'écriture a échoué : le brouillon écrit à chaque geste reste sur le disque */ })
        .then(rendreLeVerrou);
    };
    return _canal;
  }

  // Le verrou : tenu jusqu'à la mort de la page, rendu à la demande de l'autre fenêtre, ou pris (`steal`).
  function demanderLeVerrou(options, delai, surResultat) {
    var ctl = typeof racine.AbortController === 'function' && !options.steal ? new racine.AbortController() : null;
    var opts = ctl ? { signal: ctl.signal } : (options.steal ? { steal: true } : { ifAvailable: true });
    var minuteur = ctl ? setTimeout(function () { ctl.abort(); }, delai) : null;
    var obtenu = false;
    var fini = function (oui) {
      if (minuteur) clearTimeout(minuteur);
      if (oui) obtenu = true;
      surResultat(oui);
    };
    var p;
    try {
      p = racine.navigator.locks.request(NOM_VERROU, opts, function (verrou) {
        if (!verrou) { fini(false); return undefined; }
        fini(true);
        return new Promise(function (rendre) { _rendreLeVerrou = rendre; /* tenu jusqu'à la mort de la page */ });
      });
    } catch (e) { fini(false); return; }
    // Le verrou pris par une autre page (`steal`) rejette cette promesse : c'est le seul signal que la page reçoit.
    if (p && typeof p.catch === 'function') p.catch(function () { if (obtenu) aPerduLeVerrou(); else fini(false); });
  }

  function devenirEcrivain(attenteMs) {
    if (_ecrivain === true) return Promise.resolve(true);
    if (_demandeVerrou) return _demandeVerrou;
    var verrous = racine.navigator && racine.navigator.locks;
    if (!verrous || typeof verrous.request !== 'function') {
      _ecrivain = false;
      return Promise.resolve(false);
    }
    var delai = typeof attenteMs === 'number' ? attenteMs : ATTENTE_VERROU_MS;
    ouvrirCanal();
    _demandeVerrou = new Promise(function (resoudre) {
      demanderLeVerrou({}, delai, function (oui) {
        _ecrivain = oui;
        _demandeVerrou = null;
        resoudre(oui);
      });
    });
    return _demandeVerrou;
  }

  // Déc. 116 — « Utiliser ici ». Demande à l'autre fenêtre d'enregistrer puis de rendre le verrou ; après `attenteMs`
  // (2 s) au plus — une page gelée par Android ne reçoit rien —, prend le verrou avec `steal`. Résout `true` quand cette
  // page écrit ; l'app se recharge alors, pour relire le disque par le démarrage ordinaire.
  function prendreLaMain(attenteMs) {
    var verrous = racine.navigator && racine.navigator.locks;
    if (!verrous || typeof verrous.request !== 'function') return Promise.resolve(false);
    if (_ecrivain === true) return Promise.resolve(true);
    var delai = typeof attenteMs === 'number' ? attenteMs : ATTENTE_VERROU_MS;
    var canal = ouvrirCanal();
    return new Promise(function (resoudre) {
      var pris = false;
      var prendre = function () {
        if (pris) return;
        pris = true;
        demanderLeVerrou({ steal: true }, delai, function (oui) { _ecrivain = oui; resoudre(oui); });
      };
      if (!canal) { prendre(); return; }
      var minuteur = setTimeout(prendre, delai);
      var ecoute = function (ev) {
        if (ev && ev.data && ev.data.type === 'verrou-rendu') {
          clearTimeout(minuteur);
          canal.removeEventListener && canal.removeEventListener('message', ecoute);
          prendre();
        }
      };
      if (canal.addEventListener) canal.addEventListener('message', ecoute);
      try { canal.postMessage({ type: 'rends-le-verrou' }); } catch (e) { clearTimeout(minuteur); prendre(); }
    });
  }
  // 27/12/2026 — LA MAIN DEMANDÉE SANS TOUCHER (un fichier partagé, app déjà ouverte) : jamais `steal`. Pas de réponse, ou l'autre fenêtre a
  // une saisie ouverte : `false`, et la personne décide (« Utiliser ici »).
  var MARGE_MS = 300;             // l'autre fenêtre cesse de répondre avant que celle-ci cesse d'attendre
  function demanderLaMainSansForcer(attenteMs) {
    if (_ecrivain === true) return Promise.resolve(true);
    var canal = peutPrendreLaMain() ? ouvrirCanal() : null;
    if (!canal || !canal.addEventListener) return Promise.resolve(false);
    var delai = typeof attenteMs === 'number' ? attenteMs : ATTENTE_VERROU_MS;
    return new Promise(function (resoudre) {
      var fini = false, minuteur = null;
      var finir = function (gardee) {
        if (fini) return;
        fini = true;
        clearTimeout(minuteur);
        canal.removeEventListener('message', ecoute);
        if (gardee) { resoudre(false); return; }
        // Rendu, ou l'autre fenêtre s'est fermée entre-temps : le verrou se demande comme au démarrage, sans rien prendre à personne.
        demanderLeVerrou({}, MARGE_MS, function (oui) { _ecrivain = oui; resoudre(oui); });
      };
      var ecoute = function (ev) {
        var type = ev && ev.data && ev.data.type;
        if (type === 'verrou-rendu' || type === 'verrou-garde') finir(type === 'verrou-garde');
      };
      minuteur = setTimeout(finir, delai + MARGE_MS);
      canal.addEventListener('message', ecoute);
      try { canal.postMessage({ type: 'rends-le-verrou', sansForcer: true, avant: Date.now() + delai }); } catch (e) { finir(true); }
    });
  }
  function surPerteDuVerrou(f) { if (typeof f === 'function') _ecouteurs.push(f); }
  function surRefusDEcriture(f) { if (typeof f === 'function') _surRefus.push(f); }
  function avantDeRendre(f) { _avantDeRendre = typeof f === 'function' ? f : null; }
  function peutPrendreLaMain() {
    var v = racine.navigator && racine.navigator.locks;
    return !!(v && typeof v.request === 'function');
  }
  function estLecteur() { return _ecrivain === false; }
  // DON-6 (23/12/2026) — UN SEUL ÉCRIVAIN, SUR LE SERVEUR AUSSI. Une page lecteur tient une copie VIEILLE de la file : l'envoyer
  // défait ce que l'autre fenêtre a envoyé. Sans Web Locks, aucune page ne sait s'il y en a une autre : elle envoie, sinon rien ne
  // partirait jamais.
  function peutEnvoyer() { return !(estLecteur() && peutPrendreLaMain()); }

  // 134 (I-02, audit iPhone) — UNE CONNEXION PERDUE SE ROUVRE, UNE FOIS.
  //
  // La connexion peut mourir sans que `close` soit encore arrivé : la transaction échoue alors à l'ouverture
  // (`InvalidStateError`) ou en cours (« Connection to Indexed Database server lost »). `operation` joue le
  // travail sur une transaction ; s'il échoue ainsi, la connexion est oubliée et le travail rejoué UNE fois, sur
  // une connexion neuve. Une transaction est atomique : celle qui a échoué n'a rien écrit, la rejouer ne double
  // rien. Le second échec remonte tel quel — c'est lui, et lui seul, qui fait dire « Sauvegarde impossible ».
  function connexionPerdue(err) {
    if (!err) return false;
    return err.name === 'InvalidStateError' || /Connection to Indexed Database server lost/i.test(String(err.message || ''));
  }
  // P0 (28/11/2026, comptes étanches) — `magasins` à `TOUS` : la transaction porte sur TOUS les magasins que la base
  // contient vraiment (`nomsDesMagasins`), parcourus et non listés à la main — un magasin ajouté demain (une montée
  // de VERSION) est vidé au changement de compte et à « Quitter » sans que personne pense à l'inscrire. `travail`
  // reçoit alors la liste en second argument.
  var TOUS = null;
  function nomsDesMagasins(db) {
    var n = db && db.objectStoreNames;
    if (n && typeof n.length === 'number') {
      var noms = [];
      for (var i = 0; i < n.length; i++) noms.push(n.item ? n.item(i) : n[i]);
      // Les magasins connus d'abord (ils existent toujours après la montée), puis ceux que la liste ignore.
      return MAGASINS.filter(function (m) { return noms.indexOf(m) >= 0; })
        .concat(noms.filter(function (m) { return MAGASINS.indexOf(m) < 0; }));
    }
    return MAGASINS.slice();
  }
  // CPT-2 (23/12/2026) — LE DISQUE D'UN AUTRE COMPTE. Une page LECTEUR (une autre fenêtre écrit) ne peut pas échanger les magasins :
  // ils sont ceux du compte de l'autre fenêtre. Cette page ne lit ni n'écrit alors RIEN du disque et vit sur le réseau. Seul un
  // geste explicite de la personne (`sansVerrou` : « Tout effacer ») passe outre.
  var _disqueDUnAutre = false;
  function ignorerLeDisque(oui) { _disqueDUnAutre = oui === true; }
  function operation(magasins, mode, travail, sansVerrou) {
    if (_disqueDUnAutre && !sansVerrou) {
      var autre = new Error('Le stockage de l\u2019appareil est celui d\u2019un autre compte');
      autre.code = 'AUTRE_COMPTE';
      return Promise.reject(autre);
    }
    // D1 — une page qui n'est pas l'écrivain n'écrit rien (voir `devenirEcrivain`). Seul « Quitter » (`viderTout`),
    // un geste explicite de l'utilisateur, passe outre.
    if (mode === 'readwrite' && _ecrivain === false && !sansVerrou) {
      var refus = new Error('Cette page n\u2019est pas celle qui écrit sur l\u2019appareil');
      refus.code = 'LECTEUR';
      _surRefus.slice().forEach(function (f) { try { f(); } catch (e) { /* un écouteur ne casse rien */ } });
      return Promise.reject(refus);
    }
    var essai = function () {
      var connexion = null;
      return ouvrir().then(function (db) {
        connexion = db;
        var noms = magasins === TOUS ? nomsDesMagasins(db) : magasins;
        return travail(db.transaction(noms, mode), noms);
      }).catch(function (err) {
        if (connexion && connexionPerdue(err)) {
          if (_db === connexion) _db = null;
          try { connexion.close(); } catch (e) { /* déjà fermée */ }
        }
        throw err;
      });
    };
    return essai().catch(function (err) {
      if (!connexionPerdue(err)) throw err;
      return essai();
    });
  }

  function finDe(tx) {
    return new Promise(function (resoudre, rejeter) {
      tx.oncomplete = function () { resoudre(); };
      tx.onerror = function () { rejeter(tx.error); };
      tx.onabort = function () { rejeter(tx.error); };
    });
  }

  function lireTout(magasin) {
    return operation([magasin], 'readonly', function (tx) {
      return new Promise(function (resoudre, rejeter) {
        var req = tx.objectStore(magasin).getAll();
        req.onsuccess = function () { resoudre(req.result || []); };
        req.onerror = function () { rejeter(req.error); };
      });
    });
  }

  // Écriture par lots : 28 000 put() dans une transaction unique tiennent la
  // route, mais les découper garde l'interface réactive pendant la première
  // synchronisation, qui est la seule vraiment volumineuse.
  function ecrireLot(magasin, enregistrements) {
    var liste = enregistrements || [];
    if (!liste.length) return Promise.resolve();
    var tranches = [];
    for (var i = 0; i < liste.length; i += LOT) tranches.push(liste.slice(i, i + LOT));
    return tranches.reduce(function (chaine, tranche) {
      return chaine.then(function () {
        return operation([magasin], 'readwrite', function (tx) {
          var st = tx.objectStore(magasin);
          tranche.forEach(function (e) { st.put(e); });
          return finDe(tx);
        });
      });
    }, Promise.resolve());
  }

  // Vider PUIS écrire, dans UNE SEULE transaction. IndexedDB est atomique par
  // transaction : tout passe, ou rien ne passe. L'ancienne version vidait dans
  // une transaction et réécrivait dans 57 autres — une fermeture pendant ces
  // quelques secondes laissait le magasin à moitié plein, définitivement.
  // Réservé aux magasins PETITS et rafraîchis en entier : 1 221 séances,
  // 237 exercices. Les 28 103 séries ne passent pas par ici.
  function remplacerTout(magasin, enregistrements) {
    var liste = enregistrements || [];
    return operation([magasin], 'readwrite', function (tx) {
      var st = tx.objectStore(magasin);
      st.clear();
      liste.forEach(function (e) { st.put(e); });
      return finDe(tx);
    });
  }

  // Supprime des enregistrements par clé, par lots. C'est ce qui remplace le
  // `clear()` sur les séries : on retire ce qui doit l'être, on ne fait pas
  // table rase en espérant réécrire à temps.
  function supprimer(magasin, cles) {
    var liste = cles || [];
    if (!liste.length) return Promise.resolve();
    var tranches = [];
    for (var i = 0; i < liste.length; i += LOT) tranches.push(liste.slice(i, i + LOT));
    return tranches.reduce(function (chaine, tranche) {
      return chaine.then(function () {
        return operation([magasin], 'readwrite', function (tx) {
          var st = tx.objectStore(magasin);
          tranche.forEach(function (c) { st.delete(c); });
          return finDe(tx);
        });
      });
    }, Promise.resolve());
  }

  // Le compte RÉELLEMENT persisté. Une variable en mémoire ne prouve rien sur
  // ce qui a atteint le disque — et c'est exactement la différence entre
  // constater et autoriser.
  function compterMagasin(magasin) {
    return operation([magasin], 'readonly', function (tx) {
      return new Promise(function (resoudre, rejeter) {
        var req = tx.objectStore(magasin).count();
        req.onsuccess = function () { resoudre(req.result || 0); };
        req.onerror = function () { rejeter(req.error); };
      });
    });
  }

  function lireMeta(cle) {
    return operation(['meta'], 'readonly', function (tx) {
      return new Promise(function (resoudre, rejeter) {
        var req = tx.objectStore('meta').get(cle);
        req.onsuccess = function () { resoudre(req.result ? req.result.valeur : null); };
        req.onerror = function () { rejeter(req.error); };
      });
    });
  }

  function ecrireMeta(cle, valeur) { return ecrireMetas([[cle, valeur]]); }
  // Plusieurs lignes qui n'ont de sens qu'ensemble, en UNE transaction : toutes, ou aucune.
  function ecrireMetas(paires) {
    return operation(['meta'], 'readwrite', function (tx) {
      paires.forEach(function (p) { tx.objectStore('meta').put({ cle: p[0], valeur: p[1] }); });
      return finDe(tx);
    });
  }

  // Purge totale. Appelée à la déconnexion et dès qu'un autre compte se
  // présente : le cloisonnement local doit valoir celui du RLS.
  // P0 (28/11/2026) — tous les magasins de la base, parcourus (`TOUS`), pas seulement ceux de la liste.
  function viderTout() {
    return operation(TOUS, 'readwrite', function (tx, noms) {
      noms.forEach(function (m) { tx.objectStore(m).clear(); });
      return finDe(tx);
    }, true);
  }

  // ⚠️ 117 (audit du 16/10, 06 #6) — UN AUTRE COMPTE ENTRE : tout est vidé, SAUF la file du compte qui part, gardée
  // sous son identifiant (`THAttente.changerDeCompte`) ; et la file gardée pour le compte qui entre lui est rendue.
  // UNE transaction : lire les files gardées et la file en cours, vider, réécrire — une fermeture au milieu ne
  // peut pas perdre la file (tout passe, ou rien). Rend `{ rendue, gardees }`. « Quitter » (`viderTout`) vide tout,
  // les files gardées comprises, après sa fenêtre qui les compte.
  //
  // ⚠️ 118 — ET CE QUI ATTEND HORS DE LA FILE (`autres` : `[{ magasin, cle }]`, dans `meta` ou `brouillon` — la
  // réponse de profil, les messages du groupe), par la même transaction : lu, gardé sous l'identifiant du compte qui
  // part (`THAttente.changerDeCompteAutres`), rendu à sa place quand il revient. `preparer(valeurs)` (facultatif)
  // choisit ce qui se garde, `{ 'magasin:cle': valeur }`. Rend aussi `rendues`.
  var CLE_FILES_GARDEES = 'files-gardees';
  var CLE_GARDES_AUTRES = 'gardes-du-compte';
  // 23/12/2026 — ET LES PHOTOS DE SÉANCE QUI ATTENDENT (`medias`) RESTENT, comme la file : elles ne sont nulle part ailleurs, chaque
  // ligne porte son compte (`user_id`) et l'envoi ne lit que les siennes. Seul un compte SUPPRIMÉ (`supprimeUid`) emporte les siennes.
  function changerDeCompte(ancienUid, nouveauUid, autres, preparer, supprimeUid) {
    var demandes = (autres || []).filter(function (x) { return x && x.magasin && x.cle; });
    // P0 (28/11/2026) — TOUS les magasins de la base, parcourus : un magasin qui manque à `MAGASINS` est vidé quand même.
    return operation(TOUS, 'readwrite', function (tx, noms) {
      var liste = demandes.filter(function (x) { return noms.indexOf(x.magasin) >= 0; });
      var issue = { rendue: [], gardees: {}, rendues: {} };
      var b = tx.objectStore('brouillon'), a = tx.objectStore('attente');
      var lu = b.get(CLE_FILES_GARDEES);
      lu.onsuccess = function () {
        var gardees = lu.result ? lu.result.valeur : null;
        var luAutres = b.get(CLE_GARDES_AUTRES);
        luAutres.onsuccess = function () {
          var gardesAutres = luAutres.result ? luAutres.result.valeur : null;
          var valeurs = {}, reste = liste.length;
          var suite = function () {
            var file = a.getAll();
            file.onsuccess = function () {
              var calc = racine.THAttente.changerDeCompte(gardees, ancienUid, file.result || [], nouveauUid);
              var aGarder = typeof preparer === 'function' ? preparer(valeurs) : valeurs;
              var calcAutres = racine.THAttente.changerDeCompteAutres(gardesAutres, ancienUid, aGarder, nouveauUid);
              noms.forEach(function (m) { if (m !== 'medias') tx.objectStore(m).clear(); });
              if (supprimeUid && noms.indexOf('medias') >= 0) {
                var medias = tx.objectStore('medias'), lus = medias.getAll();
                lus.onsuccess = function () {
                  (lus.result || []).forEach(function (x) { if (x && x.user_id === supprimeUid) medias.delete(x.id); });
                };
              }
              if (Object.keys(calc.gardees).length) b.put({ cle: CLE_FILES_GARDEES, valeur: calc.gardees });
              if (Object.keys(calcAutres.gardes).length) b.put({ cle: CLE_GARDES_AUTRES, valeur: calcAutres.gardes });
              // 30/12/2026 — À QUI EST LE CACHE s'écrit dans la MÊME transaction que l'échange : l'app fermée entre les deux laissait un cache sans
              // propriétaire, et la réouverture vidait la file qu'on venait de rendre.
              if (nouveauUid && noms.indexOf('meta') >= 0) tx.objectStore('meta').put({ cle: 'proprietaire', valeur: { userId: nouveauUid } });
              calc.rendue.forEach(function (e) { a.put(e); });
              Object.keys(calcAutres.rendues).forEach(function (k) {
                var i = k.indexOf(':'), m = k.slice(0, i);
                if (noms.indexOf(m) >= 0) tx.objectStore(m).put({ cle: k.slice(i + 1), valeur: calcAutres.rendues[k] });
              });
              issue = { rendue: calc.rendue, gardees: calc.gardees, rendues: calcAutres.rendues };
            };
          };
          if (!reste) return suite();
          liste.forEach(function (x) {
            var r = tx.objectStore(x.magasin).get(x.cle);
            r.onsuccess = function () {
              valeurs[x.magasin + ':' + x.cle] = r.result ? r.result.valeur : null;
              if (--reste === 0) suite();
            };
          });
        };
      };
      return finDe(tx).then(function () { return issue; });
    });
  }

  function lireFilesGardees() {
    return lireBrouillon(CLE_FILES_GARDEES).then(function (v) { return v || {}; });
  }
  // 118 — ce qui attend hors de la file, gardé pour d'autres comptes (`{ uid: { 'magasin:cle': valeur } }`).
  function lireGardesAutres() {
    return lireBrouillon(CLE_GARDES_AUTRES).then(function (v) { return v || {}; });
  }

  // ── Le brouillon et la file ─────────────────────────────────────────────
  //
  // Deux raccourcis sur les primitives ci-dessus, pour que l'appelant n'ait pas
  // à connaître la forme des enregistrements. `null` efface.
  function lireBrouillon(cle) {
    return operation(['brouillon'], 'readonly', function (tx) {
      return new Promise(function (resoudre, rejeter) {
        var req = tx.objectStore('brouillon').get(cle);
        req.onsuccess = function () { resoudre(req.result ? req.result.valeur : null); };
        req.onerror = function () { rejeter(req.error); };
      });
    });
  }

  function ecrireBrouillon(cle, valeur) {
    return operation(['brouillon'], 'readwrite', function (tx) {
      var st = tx.objectStore('brouillon');
      if (valeur === null || valeur === undefined) st.delete(cle);
      else st.put({ cle: cle, valeur: valeur });
      return finDe(tx);
    });
  }

  // La file entière, remplacée dans UNE transaction. Elle est minuscule
  // (quelques entrées), et l'atomicité vaut mieux qu'un diff : une file à
  // moitié écrite enverrait deux fois ou pas du tout.
  function lireAttente() { return lireTout('attente'); }
  function ecrireAttente(file) { return remplacerTout('attente', file || []); }

  // ⚠️ D1 — UNE LECTURE RATÉE N'EST JAMAIS UNE FILE VIDE. Le brouillon, sa passerelle et la file se lisent chacun
  // pour soi : l'échec de l'un ne vide pas l'autre. `seanceLue` / `fileLue` disent ce qui a VRAIMENT été lu ; tant
  // que `fileLue` est faux, l'appelant n'écrit pas la file (il garde ce qui est sur le disque et relit plus tard).
  // `passerelle` (`marquerLeBrouillonDAvant`) est du JS qui peut lever : alors le brouillon brut est gardé tel quel.
  async function lireLeLocal(passerelle) {
    var r = { seance: null, attente: [], seanceLue: false, fileLue: false, erreur: null, passerelleEnEchec: null };
    try { r.seance = await lireBrouillon('seance'); r.seanceLue = true; }
    catch (e) { r.erreur = e; }
    if (r.seance && typeof passerelle === 'function') {
      try { r.seance = passerelle(r.seance); }
      catch (e) { r.passerelleEnEchec = e; }
    }
    try { r.attente = await lireAttente(); r.fileLue = true; }
    catch (e) { r.erreur = r.erreur || e; }
    return r;
  }

  racine.THCache = {
    devenirEcrivain: devenirEcrivain,
    estLecteur: estLecteur,
    prendreLaMain: prendreLaMain,
    demanderLaMainSansForcer: demanderLaMainSansForcer,
    peutPrendreLaMain: peutPrendreLaMain,
    surPerteDuVerrou: surPerteDuVerrou,
    surRefusDEcriture: surRefusDEcriture,
    avantDeRendre: avantDeRendre,
    lireLeLocal: lireLeLocal,
    ouvrir: ouvrir,
    lireBrouillon: lireBrouillon,
    ecrireBrouillon: ecrireBrouillon,
    lireAttente: lireAttente,
    ecrireAttente: ecrireAttente,
    lireTout: lireTout,
    ecrireLot: ecrireLot,
    remplacerTout: remplacerTout,
    supprimer: supprimer,
    compterMagasin: compterMagasin,
    lireMeta: lireMeta,
    ecrireMeta: ecrireMeta,
    ecrireMetas: ecrireMetas,
    viderTout: viderTout,
    changerDeCompte: changerDeCompte,
    lireFilesGardees: lireFilesGardees,
    lireGardesAutres: lireGardesAutres,
    estBloquee: estBloquee,
    ignorerLeDisque: ignorerLeDisque,
    peutEnvoyer: peutEnvoyer,
    nomsDesMagasins: nomsDesMagasins,
    DELAI_BLOQUE_MS: DELAI_BLOQUE_MS
  };
})(typeof self !== 'undefined' ? self : globalThis);
