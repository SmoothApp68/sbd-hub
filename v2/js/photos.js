// Carnet corporel, étape 3 — les photos de progression, SUR CE TÉLÉPHONE SEULEMENT (décision d'Aurélien, 17/12/2026).
//
// Une photo de soi est une donnée sensible : elle n'est JAMAIS envoyée (aucune colonne, aucune requête, aucun partage).
// Elle vit dans sa propre base IndexedDB, une par compte (`trainhub-photos-<id>`), à part de la base de l'app : ni la
// synchronisation, ni le changement de compte, ni une mise à jour ne la touchent. Elle ne part que sur un geste de la
// personne : « Supprimer », ou « Tout effacer » en quittant.
//
// Ce module ne décide rien du coach (le coach n'en dit rien) et ne touche à aucun DOM : l'écran lit, `app.js` câble.
(function (racine) {
  'use strict';

  var POSES = [
    { cle: 'face', libelle: 'Face' },
    { cle: 'profil', libelle: 'Profil' },
    { cle: 'dos', libelle: 'Dos' }
  ];
  // Assez pour juger une silhouette, assez petit pour qu'une centaine de photos tienne sur un téléphone (~150 Ko l'une).
  var COTE_MAX = 1080;
  var QUALITE = 0.85;
  var STOCK = 'photos';

  function poseValide(cle) { return POSES.some(function (p) { return p.cle === cle; }); }
  function libelleDePose(cle) {
    var p = POSES.filter(function (x) { return x.cle === cle; })[0];
    return p ? p.libelle : '';
  }
  function nomDeLaBase(idCompte) { return 'trainhub-photos-' + String(idCompte); }

  // Le jour et la pose d'une photo : refus en une phrase, jamais ignoré en silence.
  function saisie(entree, aujourdhui) {
    var e = entree || {};
    if (!/^\d{4}-\d{2}-\d{2}$/.test(String(e.jour || ''))) return { erreur: 'Choisis le jour de la photo.' };
    if (aujourdhui && e.jour > aujourdhui) return { erreur: 'Le jour de la photo ne peut pas être dans le futur.' };
    if (!poseValide(e.pose)) return { erreur: 'Choisis face, profil ou dos.' };
    return { jour: e.jour, pose: e.pose };
  }

  // Les dimensions après réduction : le grand côté ne dépasse jamais `max`, jamais d'agrandissement.
  function dimensionsMax(largeur, hauteur, max) {
    var m = max || COTE_MAX;
    var l = Math.max(1, Math.floor(largeur)), h = Math.max(1, Math.floor(hauteur));
    var grand = Math.max(l, h);
    if (grand <= m) return { largeur: l, hauteur: h };
    var f = m / grand;
    return { largeur: Math.max(1, Math.round(l * f)), hauteur: Math.max(1, Math.round(h * f)) };
  }

  // Les plus récentes d'abord ; à jour égal, la dernière ajoutée d'abord.
  function trier(photos) {
    return (photos || []).slice().sort(function (a, b) {
      if (a.jour !== b.jour) return a.jour < b.jour ? 1 : -1;
      return String(b.ajoutee_a || '') < String(a.ajoutee_a || '') ? -1 : (String(b.ajoutee_a || '') > String(a.ajoutee_a || '') ? 1 : 0);
    });
  }

  // La photo à mettre en regard : la plus proche AVANT celle-ci, de la même pose ; à défaut, aucune.
  function precedente(photos, photo) {
    if (!photo) return null;
    var avant = trier(photos).filter(function (p) {
      return p.id !== photo.id && p.pose === photo.pose && (p.jour < photo.jour || (p.jour === photo.jour && String(p.ajoutee_a || '') < String(photo.ajoutee_a || '')));
    });
    return avant.length ? avant[0] : null;
  }

  // Un identifiant sans dépendance : le jour, l'instant et un aléa.
  function identifiant(jour, maintenant, alea) {
    return 'ph-' + jour + '-' + String(maintenant) + '-' + String(alea);
  }

  // ── La réduction : un canevas ré-encode l'image, ce qui RETIRE toute métadonnée (position GPS, appareil, date) ──
  // `env` : { createImageBitmap, creerCanevas } (injectés pour les tests ; l'écran passe le navigateur).
  async function reduire(fichier, env) {
    var e = env || {};
    var creer = e.createImageBitmap || (racine.createImageBitmap && racine.createImageBitmap.bind(racine));
    if (!creer) throw new Error('Ce navigateur ne sait pas lire cette photo.');
    // `from-image` : l'orientation de la photo est appliquée AVANT que les métadonnées tombent.
    var bitmap = await creer(fichier, { imageOrientation: 'from-image' });
    var d = dimensionsMax(bitmap.width, bitmap.height, COTE_MAX);
    var canevas = e.creerCanevas ? e.creerCanevas(d.largeur, d.hauteur) : (function () {
      var c = racine.document.createElement('canvas'); c.width = d.largeur; c.height = d.hauteur; return c;
    })();
    var ctx = canevas.getContext('2d');
    ctx.drawImage(bitmap, 0, 0, d.largeur, d.hauteur);
    if (bitmap.close) bitmap.close();
    var blob = await new Promise(function (ok) {
      if (canevas.toBlob) canevas.toBlob(ok, 'image/jpeg', QUALITE);
      else if (canevas.convertToBlob) canevas.convertToBlob({ type: 'image/jpeg', quality: QUALITE }).then(ok);
      else ok(null);
    });
    if (!blob) throw new Error('La photo n’a pas pu être préparée.');
    return { blob: blob, largeur: d.largeur, hauteur: d.hauteur };
  }

  // ── Le stockage (IndexedDB, une base par compte) ───────────────────────
  function ouvrir(idb, idCompte) {
    return new Promise(function (ok, ko) {
      var req = idb.open(nomDeLaBase(idCompte), 1);
      req.onupgradeneeded = function () {
        var db = req.result;
        if (!db.objectStoreNames.contains(STOCK)) db.createObjectStore(STOCK, { keyPath: 'id' });
      };
      req.onsuccess = function () { ok(req.result); };
      req.onerror = function () { ko(req.error); };
      req.onblocked = function () { ko(new Error('Les photos sont utilisées dans un autre onglet.')); };
    });
  }
  function transaction(db, mode, travail) {
    return new Promise(function (ok, ko) {
      var tx = db.transaction(STOCK, mode);
      var sortie;
      tx.oncomplete = function () { ok(sortie); };
      tx.onerror = function () { ko(tx.error); };
      tx.onabort = function () { ko(tx.error || new Error('Opération annulée.')); };
      var r = travail(tx.objectStore(STOCK));
      if (r) r.onsuccess = function () { sortie = r.result; };
    });
  }
  function ajouter(db, photo) { return transaction(db, 'readwrite', function (s) { return s.put(photo); }); }
  function supprimer(db, id) { return transaction(db, 'readwrite', function (s) { return s.delete(id); }); }
  function lister(db) { return transaction(db, 'readonly', function (s) { return s.getAll(); }).then(function (l) { return trier(l || []); }); }
  // « Tout effacer » : la base entière, pas ses lignes une à une.
  function toutEffacer(idb, idCompte) {
    return new Promise(function (ok, ko) {
      var req = idb.deleteDatabase(nomDeLaBase(idCompte));
      req.onsuccess = function () { ok(); };
      req.onerror = function () { ko(req.error); };
      req.onblocked = function () { ok(); };
    });
  }

  racine.THPhotos = {
    POSES: POSES, COTE_MAX: COTE_MAX,
    poseValide: poseValide, libelleDePose: libelleDePose, nomDeLaBase: nomDeLaBase,
    saisie: saisie, dimensionsMax: dimensionsMax, trier: trier, precedente: precedente, identifiant: identifiant,
    reduire: reduire, ouvrir: ouvrir, ajouter: ajouter, supprimer: supprimer, lister: lister, toutEffacer: toutEffacer
  };
  if (typeof module !== 'undefined' && module.exports) module.exports = racine.THPhotos;
})(typeof window !== 'undefined' ? window : globalThis);
