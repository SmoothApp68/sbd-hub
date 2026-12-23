// Le pouls d'une séance (23/12/2026) — lu en Bluetooth sur une montre ou une ceinture, gardé SUR CE TÉLÉPHONE, montré à la fin.
//
// Un pouls est une donnée de santé : il n'est JAMAIS envoyé (aucune colonne, aucune requête, aucun partage, aucune IA). Il vit dans sa
// propre base IndexedDB, une par compte (`trainhub-pouls-<id>`), comme les photos du carnet, et part quand la personne le supprime,
// supprime la séance, efface son téléphone ou supprime son compte.
//
// Des faits, jamais un verdict : ni zone, ni « trop haut », ni calories ; le coach ne le lit pas. Ce module ne touche à aucun DOM :
// `app.js` câble, `rendu.js` dessine, `pouls-fin.js` relie les pics aux séries. `creer` tient la montre par le NAVIGATEUR (Web Bluetooth) ;
// dans l'app Android, `montre-native.js` la tient, avec le même visage. Ni l'un ni l'autre (iPhone) : rien n'existe à l'écran.
(function (racine) {
  'use strict';

  // Le profil Bluetooth normalisé « Heart Rate » : le même pour toutes les montres et ceintures qui diffusent leur pouls.
  var SERVICE = 'heart_rate';
  var MESURE = 'heart_rate_measurement';
  var STOCK = 'pouls';
  // Reliée mais muette (la diffusion coupée sur la montre) : la liaison est perdue, on recommence.
  var SILENCE_MS = 30000;
  // Les essais de reconnexion après une coupure (la montre s'éloigne, le téléphone dort), de plus en plus espacés ; le dernier se répète.
  var ATTENTES_MS = [2000, 5000, 15000, 30000];
  // Reliée au téléphone, une montre ne se signale plus : relancer sa diffusion la fait réapparaître (constaté le 23/12/2026, Forerunner 165).
  var RELANCER = 'Coupe puis relance la diffusion du pouls sur ta montre.';
  var ABSENTE = 'Ta montre n’était pas dans la liste ? ' + RELANCER;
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

  // La moyenne, le plus haut, le plus bas : `null` s'il n'y a pas de quoi raconter.
  function resume(points) {
    if (!points || points.length < MESURES_MIN) return null;
    var somme = 0, haut = points[0].bpm, bas = points[0].bpm;
    points.forEach(function (p) { somme += p.bpm; if (p.bpm > haut) haut = p.bpm; if (p.bpm < bas) bas = p.bpm; });
    return { moyenne: Math.round(somme / points.length), haut: haut, bas: bas };
  }

  // La courbe, en tronçons (un trou de mesure la coupe), réduite à ce que l'écran peut montrer : chaque tranche garde son plus bas et son plus
  // haut, dans l'ordre où ils sont venus — une moyenne raboterait les pics, qui sont ce qu'on regarde.
  function troncons(points) {
    if (!points.length) return [];
    var debut = points[0].t, pas = Math.max(1, Math.ceil((points[points.length - 1].t - debut + 1) * 2 / POINTS_DESSINES));
    var sortie = [], courant = null, tranche = null, precedent = null;
    var fermer = function () {
      if (tranche) (tranche.bas === tranche.haut ? [tranche.bas] : tranche.bas.t < tranche.haut.t ? [tranche.bas, tranche.haut] : [tranche.haut, tranche.bas])
        .forEach(function (p) { courant.push(p); });
      tranche = null;
    };
    points.forEach(function (p) {
      if (!precedent || p.t - precedent.t > TROU_S) { fermer(); courant = []; sortie.push(courant); }
      var rang = Math.floor((p.t - debut) / pas);
      if (tranche && tranche.rang !== rang) fermer();
      if (!tranche) tranche = { rang: rang, bas: p, haut: p };
      if (p.bpm < tranche.bas.bpm) tranche.bas = p;
      if (p.bpm > tranche.haut.bpm) tranche.haut = p;
      precedent = p;
    });
    fermer();
    return sortie;
  }

  // ── La montre ─────────────────────────────────────────────────────────
  // `env` : { bluetooth, minuteur(f, ms), arreter(id), maintenant(), surMesures([{ bpm, quand }]), surEtat() }
  // États : 'eteint' · 'connexion' · 'direct' · 'coupe' (la montre est partie, on réessaie).
  function creer(env) {
    var etat = 'eteint', appareil = null, connue = null, seance = null, essai = 0, attente = null, silence = null, tour = 0;
    function poser(e) { if (etat !== e) { etat = e; env.surEtat(); } }
    function calmer(id) { if (id !== null) env.arreter(id); return null; }
    // Toujours couper, reliée ou non : une demande encore en route aboutirait après nous, et tiendrait la montre sans que personne l'écoute.
    function lacher(a) { if (a && a.gatt) { try { a.gatt.disconnect(); } catch (e) { /* déjà partie */ } } }
    function guetterLeSilence() {
      silence = calmer(silence);
      silence = env.minuteur(function () { silence = null; var a = appareil; if (etat === 'direct') { reessayer(tour); lacher(a); } }, SILENCE_MS);
    }
    function surMesure(ev) {
      if (!appareil || !ev || ev.target.service && ev.target.service.device !== appareil) return;
      guetterLeSilence();
      var bpm = lireMesure(ev.target.value);
      if (bpm === null) return;
      essai = 0;
      env.surMesures([{ bpm: bpm, quand: env.maintenant() }]);
    }
    async function ouvrir(moi) {
      var a = appareil, serveur = await a.gatt.connect();
      if (moi !== tour) { if (appareil !== a) lacher(a); return; }
      var service = await serveur.getPrimaryService(SERVICE);
      var mesure = await service.getCharacteristic(MESURE);
      if (moi !== tour) return;
      mesure.addEventListener('characteristicvaluechanged', surMesure);
      await mesure.startNotifications();
      if (moi !== tour) return;
      connue = a;
      guetterLeSilence();
      poser('direct');
    }
    function reessayer(moi) {
      if (moi !== tour) return;
      silence = calmer(silence);
      poser('coupe');
      attente = calmer(attente);
      attente = env.minuteur(function () {
        attente = null;
        if (moi !== tour) return;
        ouvrir(moi).catch(function () { reessayer(moi); });
      }, ATTENTES_MS[Math.min(essai++, ATTENTES_MS.length - 1)]);
    }
    function arreter() {
      tour++;
      attente = calmer(attente); silence = calmer(silence);
      var a = appareil;
      appareil = null; seance = null; essai = 0;
      lacher(a);
      poser('eteint');
    }
    async function relier(choisi, moi) {
      appareil = choisi;
      poser('connexion');
      // Un appareil rechoisi est le MÊME objet : un seul écouteur, qui lit le tour en cours.
      appareil.ongattserverdisconnected = function () { if (appareil === choisi && etat === 'direct') reessayer(tour); };
      await ouvrir(moi);
    }
    return {
      possible: function () { return !!(env.bluetooth && env.bluetooth.requestDevice); },
      etat: function () { return etat; },
      nom: function () { return (appareil && appareil.name) || ''; },
      seance: function () { return seance; },
      // Une montre déjà choisie depuis que l'app est ouverte : le navigateur n'en retient pas plus longtemps.
      connue: function () { return !!connue; },
      raison: function () { return ''; },
      liste: function () { return []; },   // le navigateur montre la sienne
      // Toujours sur un toucher : le navigateur ouvre sa liste d'appareils. Rend '' (connectée), sinon la phrase à dire.
      connecter: async function (idSeance) {
        arreter();
        var moi = tour, choisi;
        try { choisi = await env.bluetooth.requestDevice({ filters: [{ services: [SERVICE] }] }); }
        catch (e) {
          if (e && e.name === 'NotFoundError') return ABSENTE;   // la liste s'est refermée sans choix
          return 'Le Bluetooth n’a pas répondu. Vérifie qu’il est allumé, puis réessaie.';
        }
        if (moi !== tour) return '';
        seance = idSeance;
        try { await relier(choisi, moi); return ''; }
        catch (e) {
          if (moi !== tour) return '';
          arreter();
          return 'Ta montre n’a pas répondu. ' + RELANCER;
        }
      },
      // La même montre, à la séance suivante : ni liste, ni toucher. Elle n'est pas là : on la cherche, comme après une coupure.
      reprendre: async function (idSeance) {
        arreter();
        seance = idSeance;
        var moi = tour;
        try { await relier(connue, moi); } catch (e) { reessayer(moi); }
        return '';
      },
      lire: function () { /* le navigateur donne chaque mesure tout de suite */ },
      finir: function () { arreter(); return Promise.resolve(); },
      arreter: arreter,
      oublier: function () { connue = null; arreter(); }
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

  var api = { SILENCE_MS: SILENCE_MS, RELANCER: RELANCER, ATTENTES_MS: ATTENTES_MS, MESURES_MIN: MESURES_MIN, TROU_S: TROU_S,
    lireMesure: lireMesure, ajouterMesure: ajouterMesure, resume: resume, troncons: troncons,
    creer: creer, nomDeLaBase: nomDeLaBase, garder: garder, lire: lire, supprimer: supprimer, toutEffacer: toutEffacer };
  if (typeof module !== 'undefined' && module.exports) module.exports = api;
  racine.THPouls = api;
})(typeof window !== 'undefined' ? window : globalThis);
