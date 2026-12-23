// Le pouls en direct (23/12/2026) — lu en Bluetooth sur une montre ou une ceinture, affiché pendant la séance, gardé SUR CE TÉLÉPHONE.
//
// Un pouls est une donnée de santé : il n'est JAMAIS envoyé (aucune colonne, aucune requête, aucun partage, aucune IA). Il vit dans sa
// propre base IndexedDB, une par compte (`trainhub-pouls-<id>`), comme les photos du carnet, et part quand la personne le supprime,
// supprime la séance, efface son téléphone ou supprime son compte.
//
// Des faits, jamais un verdict : ni zone, ni « trop haut », ni calories ; le coach ne le lit pas. Ce module ne touche à aucun DOM :
// `app.js` câble, `rendu.js` dessine. `env.bluetooth` est injecté : une lecture native pourra le remplacer sans toucher au reste.
// Sans Web Bluetooth (iPhone, Firefox), `possible` est faux et rien n'existe à l'écran.
(function (racine) {
  'use strict';

  // Le profil Bluetooth normalisé « Heart Rate » : le même pour toutes les montres et ceintures qui diffusent leur pouls.
  var SERVICE = 'heart_rate';
  var MESURE = 'heart_rate_measurement';
  var STOCK = 'pouls';
  // Au-delà, la dernière mesure n'est plus « en direct » : l'écran ne l'affiche plus.
  var FRAICHEUR_MS = 8000;
  // Les essais de reconnexion après une coupure (la montre s'éloigne, le téléphone dort), de plus en plus espacés ; le dernier se répète.
  var ATTENTES_MS = [2000, 5000, 15000, 30000];
  // Un trou plus long que ceci coupe la courbe : on ne dessine pas un pouls que personne n'a mesuré.
  var TROU_S = 30;
  // Assez de points pour une courbe lisible sur la largeur d'un téléphone.
  var POINTS_DESSINES = 240;
  // Moins d'une minute de mesures ne raconte pas une séance.
  var MESURES_MIN = 60;

  // La trame « Heart Rate Measurement » : un octet de drapeaux, puis le pouls sur 8 ou 16 bits. `null` : rien de lisible, ou l'appareil dit
  // qu'il ne touche pas la peau.
  function lireMesure(vue) {
    if (!vue || vue.byteLength < 2) return null;
    var drapeaux = vue.getUint8(0);
    if ((drapeaux & 0x06) === 0x04) return null;   // contact détectable, et absent
    if (drapeaux & 0x01) { if (vue.byteLength < 3) return null; }
    var bpm = (drapeaux & 0x01) ? vue.getUint16(1, true) : vue.getUint8(1);
    return bpm > 0 ? bpm : null;
  }

  // Une mesure par seconde au plus : { t: secondes depuis le début de la séance, bpm }.
  function ajouterMesure(points, debutMs, quandMs, bpm) {
    var t = Math.floor((quandMs - debutMs) / 1000);
    if (!(t >= 0)) return false;
    var dernier = points[points.length - 1];
    if (dernier && dernier.t >= t) return false;
    points.push({ t: t, bpm: bpm });
    return true;
  }

  // Le pouls au début du repos : la mesure la plus proche de cet instant, dans la fraîcheur admise. `null` : on ne sait pas, donc on ne dit rien.
  function auMoment(points, t) {
    var choisi = null, ecart = FRAICHEUR_MS / 1000;
    for (var i = points.length - 1; i >= 0; i--) {
      var e = Math.abs(points[i].t - t);
      if (e <= ecart && (choisi === null || e < Math.abs(choisi.t - t))) choisi = points[i];
      if (points[i].t < t - ecart) break;
    }
    return choisi ? choisi.bpm : null;
  }

  // La moyenne, le plus haut, le plus bas : `null` s'il n'y a pas de quoi raconter.
  function resume(points) {
    if (!points || points.length < MESURES_MIN) return null;
    var somme = 0, haut = points[0].bpm, bas = points[0].bpm;
    points.forEach(function (p) { somme += p.bpm; if (p.bpm > haut) haut = p.bpm; if (p.bpm < bas) bas = p.bpm; });
    return { moyenne: Math.round(somme / points.length), haut: haut, bas: bas };
  }

  // Les instants où l'exercice change, lus sur les séries faites : { t, slug }. Un superset qui alterne ne marque que l'entrée de chaque exercice.
  function changements(series, debutMs) {
    var vus = {};
    return (series || []).filter(function (s) { return s && s.validee_a && s.exercise_slug; })
      .map(function (s) { return { t: Math.round((new Date(s.validee_a).getTime() - debutMs) / 1000), slug: s.exercise_slug }; })
      .filter(function (s) { return s.t >= 0; })
      .sort(function (a, b) { return a.t - b.t; })
      .filter(function (s) { if (vus[s.slug]) return false; vus[s.slug] = true; return true; });
  }

  // La courbe, en tronçons (un trou de mesure la coupe), réduite à ce que l'écran peut montrer : chaque point est la moyenne de sa tranche.
  function troncons(points) {
    if (!points.length) return [];
    var debut = points[0].t, pas = Math.max(1, Math.ceil((points[points.length - 1].t - debut + 1) / POINTS_DESSINES));
    var sortie = [], courant = null, tranche = null, precedent = null;
    var fermer = function () { if (tranche) courant.push({ t: tranche.t / tranche.n, bpm: tranche.somme / tranche.n }); tranche = null; };
    points.forEach(function (p) {
      if (!precedent || p.t - precedent.t > TROU_S) { fermer(); courant = []; sortie.push(courant); }
      var rang = Math.floor((p.t - debut) / pas);
      if (tranche && tranche.rang !== rang) fermer();
      if (!tranche) tranche = { rang: rang, t: 0, somme: 0, n: 0 };
      tranche.t += p.t; tranche.somme += p.bpm; tranche.n++;
      precedent = p;
    });
    fermer();
    return sortie;
  }

  // ── La montre ─────────────────────────────────────────────────────────
  // `env` : { bluetooth, minuteur(f, ms), arreter(id), maintenant(), surMesure(bpm, quandMs), surEtat() }
  // États : 'eteint' · 'connexion' · 'direct' · 'coupe' (la montre est partie, on réessaie).
  function creer(env) {
    var etat = 'eteint', appareil = null, essai = 0, attente = null, derniere = null, tour = 0;
    function poser(e) { if (etat !== e) { etat = e; env.surEtat(); } }
    function surMesure(ev) {
      var bpm = lireMesure(ev && ev.target && ev.target.value);
      if (bpm === null) return;
      derniere = { bpm: bpm, quand: env.maintenant() };
      essai = 0;
      env.surMesure(bpm, derniere.quand);
    }
    async function ouvrir(moi) {
      var serveur = await appareil.gatt.connect();
      var service = await serveur.getPrimaryService(SERVICE);
      var mesure = await service.getCharacteristic(MESURE);
      if (moi !== tour) return;
      mesure.addEventListener('characteristicvaluechanged', surMesure);
      await mesure.startNotifications();
      if (moi === tour) poser('direct');
    }
    function reessayer(moi) {
      if (moi !== tour) return;
      poser('coupe');
      if (attente !== null) env.arreter(attente);
      attente = env.minuteur(function () {
        attente = null;
        if (moi !== tour) return;
        ouvrir(moi).catch(function () { reessayer(moi); });
      }, ATTENTES_MS[Math.min(essai++, ATTENTES_MS.length - 1)]);
    }
    function arreter() {
      tour++;
      if (attente !== null) { env.arreter(attente); attente = null; }
      var a = appareil;
      appareil = null; derniere = null; essai = 0;
      if (a && a.gatt && a.gatt.connected) { try { a.gatt.disconnect(); } catch (e) { /* déjà partie */ } }
      poser('eteint');
    }
    return {
      possible: function () { return !!(env.bluetooth && env.bluetooth.requestDevice); },
      etat: function () { return etat; },
      nom: function () { return (appareil && appareil.name) || ''; },
      // Le pouls d'à présent, ou `null` s'il a vieilli.
      bpm: function () { return derniere && env.maintenant() - derniere.quand <= FRAICHEUR_MS ? derniere.bpm : null; },
      // Toujours sur un toucher : le navigateur ouvre sa liste d'appareils. Rend '' (connectée ou liste fermée), sinon la phrase à dire.
      connecter: async function () {
        arreter();
        var moi = tour, choisi;
        try { choisi = await env.bluetooth.requestDevice({ filters: [{ services: [SERVICE] }] }); }
        catch (e) {
          if (e && e.name === 'NotFoundError') return '';   // la personne a refermé la liste
          return 'Le Bluetooth n’a pas répondu. Vérifie qu’il est allumé, puis réessaie.';
        }
        if (moi !== tour) return '';
        appareil = choisi;
        poser('connexion');
        // Un appareil rechoisi est le MÊME objet : un seul écouteur, qui lit le tour en cours.
        appareil.ongattserverdisconnected = function () { if (appareil === choisi && etat === 'direct') reessayer(tour); };
        try { await ouvrir(moi); return ''; }
        catch (e) {
          if (moi !== tour) return '';
          arreter();
          return 'Ta montre n’a pas répondu. Vérifie qu’elle diffuse sa fréquence cardiaque, puis réessaie.';
        }
      },
      arreter: arreter
    };
  }

  // ── Le stockage : une base par compte, une ligne par séance { id, debut, points } ─────
  function nomDeLaBase(idCompte) { return 'trainhub-pouls-' + String(idCompte); }
  function ouvrirBase(idb, idCompte) {
    return new Promise(function (ok, ko) {
      var req = idb.open(nomDeLaBase(idCompte), 1);
      req.onupgradeneeded = function () { req.result.createObjectStore(STOCK, { keyPath: 'id' }); };
      req.onsuccess = function () { ok(req.result); };
      req.onerror = function () { ko(req.error); };
    });
  }
  async function surLaBase(idb, idCompte, mode, travail) {
    var db = await ouvrirBase(idb, idCompte);
    try {
      return await new Promise(function (ok, ko) {
        var tx = db.transaction(STOCK, mode), r = travail(tx.objectStore(STOCK));
        tx.oncomplete = function () { ok(r.result); };
        tx.onerror = tx.onabort = function () { ko(tx.error || new Error('Opération annulée.')); };
      });
    } finally { db.close(); }
  }
  function garder(idb, idCompte, ligne) { return surLaBase(idb, idCompte, 'readwrite', function (s) { return s.put(ligne); }); }
  function lire(idb, idCompte, id) { return surLaBase(idb, idCompte, 'readonly', function (s) { return s.get(id); }).then(function (l) { return l || null; }); }
  function supprimer(idb, idCompte, id) { return surLaBase(idb, idCompte, 'readwrite', function (s) { return s.delete(id); }); }
  function toutEffacer(idb, idCompte) {
    return new Promise(function (ok, ko) {
      var req = idb.deleteDatabase(nomDeLaBase(idCompte));
      req.onsuccess = req.onblocked = function () { ok(); };
      req.onerror = function () { ko(req.error); };
    });
  }

  var api = { FRAICHEUR_MS: FRAICHEUR_MS, ATTENTES_MS: ATTENTES_MS, MESURES_MIN: MESURES_MIN, TROU_S: TROU_S,
    lireMesure: lireMesure, ajouterMesure: ajouterMesure, auMoment: auMoment, resume: resume, changements: changements, troncons: troncons,
    creer: creer, nomDeLaBase: nomDeLaBase, garder: garder, lire: lire, supprimer: supprimer, toutEffacer: toutEffacer };
  if (typeof module !== 'undefined' && module.exports) module.exports = api;
  racine.THPouls = api;
})(typeof window !== 'undefined' ? window : globalThis);
