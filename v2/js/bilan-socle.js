// v2/js/bilan-socle.js — le socle des six documents-écrans de « Ton année » en 3D (BILANS-V2 §8 et §9).
//
// Chaque écran (`bilan-<ecran>.js`) vit dans un `iframe.srcdoc` bâti par `bilan3d.js` : un document à part, three r160 à lui, sans conflit avec
// le `THREE` r128 de `mouvement.js`. Il ne calcule RIEN : il lit `donnees` (les mots et les nombres arrivent TOUT FAITS de l'hôte, qui les lit
// du bilan : `faits.bilanDePeriode`, `faits.medaillesDeLAnnee`, `faits.salleDeLaScene`). Ce fichier : la porte du protocole `postMessage`.
//
//   hôte → écran : { bilan: 'donnees', ecran, donnees } · 'jouer' · 'arret' · 'pause' · 'reprendre' · 'photo' · 'cadre'
//   écran → hôte : { bilan: 'pret', sans3d? } · { bilan: 't', t, d } · { bilan: 'fin' } · { bilan: 'photo', ... } · { bilan: 'cadre', bmp, … }
//
// Aucun `await` sans issue : un écran qui ne répond pas est repris à l'horloge par l'hôte (`SECOURS`).
(function (racine) {
  'use strict';
  var doc = racine.document;

  // `surDonnees(fn)` : appelle `fn(donnees)` UNE fois, à la première réception de `donnees` (l'hôte l'envoie au `load` de l'iframe).
  function surDonnees(fn) {
    var fait = false;
    racine.addEventListener('message', function (ev) {
      var d = ev.data || {};
      if (d.bilan !== 'donnees' || fait) return;
      fait = true;
      fn(d.donnees || {});
    });
  }
  // L’hôte : la page. Une page ouverte hors cadre (banc) ne dit rien.
  function dire(m, x) {
    if (racine.top === racine) return;
    var o = { bilan: m };
    if (x) for (var k in x) o[k] = x[k];
    try { racine.top.postMessage(o, '*'); } catch (e) { /* le parent est parti */ }
  }
  // WebGL est-il là ? (le test des maquettes : un contexte jetable)
  function webgl() {
    try { var c = doc.createElement('canvas'); return !!(racine.WebGLRenderingContext && (c.getContext('webgl2') || c.getContext('webgl'))); }
    catch (e) { return false; }
  }
  // La photo d'un écran (§9) : le DERNIER plan, rendu par l'appelant dans le canevas 3D (`preserveDrawingBuffer`), rendu en PNG avec sa
  // place dans l'écran ; l'hôte compose l'image 1080 × 1920 et y pose le texte.
  function photo(tel, cv) {
    var r = tel.getBoundingClientRect(), c = cv.getBoundingClientRect(), png = null;
    try { png = cv.width && cv.style.display !== 'none' ? cv.toDataURL('image/png') : null; } catch (e) { png = null; }
    dire('photo', { png: png, w: r.width, h: r.height, x: c.left - r.left, y: c.top - r.top, cw: c.width, ch: c.height });
  }
  // Le CADRE (la vidéo, 16/12/2026) : l'image courante du canevas 3D, copiée en `ImageBitmap` et TRANSFÉRÉE à l'hôte, avec sa place dans l'écran
  // (comme la photo). Rien ne se met en pause : l'écran joue, l'hôte demande un cadre à chaque image qu'il compose. Sans canevas, `bmp: null`.
  function cadre(tel, cv) {
    var r = tel.getBoundingClientRect(), c = cv.getBoundingClientRect();
    var o = { bilan: 'cadre', bmp: null, w: r.width, h: r.height, x: c.left - r.left, y: c.top - r.top, cw: c.width, ch: c.height };
    var envoyer = function (b) {
      o.bmp = b;
      try { racine.top.postMessage(o, '*', b ? [b] : []); } catch (e) { if (b && b.close) b.close(); }
    };
    if (!cv.width || cv.style.display === 'none' || typeof racine.createImageBitmap !== 'function') { envoyer(null); return; }
    racine.createImageBitmap(cv).then(envoyer, function () { envoyer(null); });
  }
  racine.THBilanEcran = { surDonnees: surDonnees, dire: dire, webgl: webgl, photo: photo, cadre: cadre };
})(typeof self !== 'undefined' ? self : globalThis);
