// v2/js/bilan-socle.js — le socle des six documents-écrans de « Ton année » en 3D (BILANS-V2 §8 et §9).
//
// Chaque écran (`bilan-<ecran>.js`) vit dans un `iframe.srcdoc` bâti par `bilan3d.js` : un document à part, three r160 à lui, sans conflit avec
// le `THREE` r128 de `mouvement.js`. Il ne calcule RIEN : il lit `donnees` (les mots et les nombres arrivent TOUT FAITS de l'hôte, qui les lit
// du bilan : `faits.bilanDePeriode`, `faits.medaillesDeLAnnee`, `faits.salleDeLaScene`). Ce fichier : la porte du protocole `postMessage`.
//
//   hôte → écran : { bilan: 'donnees', ecran, donnees } · 'jouer' · 'arret' · 'pause' · 'reprendre' · 'photo' · 'cadre' · 'texteDebut' · 'texteFin'
//   écran → hôte : { bilan: 'pret', sans3d? } · { bilan: 't', t, d } · { bilan: 'fin' } · { bilan: 'photo', ... texte } · { bilan: 'cadre', bmp, … } · { bilan: 'texte', bmp, w, h }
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
  // LE TEXTE TEL QU'ON LE VOIT (17/12/2026, retour d'Aurélien : « la photo, ça doit être l'image finale de l'écran ») : le DOM de l'écran (tout ce
  // qui n'est pas le canevas 3D : chiffres, étiquettes, légende), ses feuilles de style et sa police EMBARQUÉES, rendu en image par un SVG
  // `foreignObject` (aucune ressource externe : l'image n'est pas « tainted », la CSP `img-src data:` suffit). Les animations sont coupées :
  // on rend l'ÉTAT COURANT. Rend `null` au moindre souci : l'hôte garde alors le 3D seul, jamais un texte refait.
  var XML_SVG = 'http://www.w3.org/2000/svg', POLICE_ECRAN = null, FEUILLES_ECRAN = null;
  function policeEmbarquee() {
    if (POLICE_ECRAN) return POLICE_ECRAN;
    if (typeof racine.fetch !== 'function' || typeof racine.FileReader !== 'function') return Promise.resolve('');
    POLICE_ECRAN = racine.fetch('/fonts/archivo-variable.woff2').then(function (r) { return r.ok ? r.blob() : null; }).then(function (b) {
      if (!b) return '';
      return new Promise(function (ok) { var f = new racine.FileReader(); f.onload = function () { ok(String(f.result)); }; f.onerror = function () { ok(''); }; f.readAsDataURL(b); });
    }).then(function (url) {
      return url ? '@font-face{font-family:"Archivo";font-style:normal;font-weight:100 900;font-stretch:62% 125%;src:url(' + url + ') format("woff2")}' : '';
    }, function () { return ''; });
    return POLICE_ECRAN;
  }
  function feuillesEcran() {
    if (FEUILLES_ECRAN !== null) return FEUILLES_ECRAN;
    var t = '';
    Array.prototype.forEach.call(doc.styleSheets, function (ss) {
      try { Array.prototype.forEach.call(ss.cssRules, function (r) { if (r.type !== 5 && r.type !== 7) t += r.cssText; }); } catch (e) { /* feuille illisible */ }
    });
    FEUILLES_ECRAN = t;
    return t;
  }
  function echapper(t) { return String(t).replace(/&/g, '&amp;').replace(/</g, '&lt;'); }
  function texteEnImage(tel, echelle) {
    var r = tel.getBoundingClientRect(), W = Math.round(r.width), H = Math.round(r.height);
    if (!W || !H || typeof racine.XMLSerializer !== 'function' || typeof racine.Image !== 'function') return Promise.resolve(null);
    return policeEmbarquee().then(function (police) {
      var copie = tel.cloneNode(true);
      Array.prototype.forEach.call(copie.querySelectorAll('canvas,.bar,.ex,script'), function (n) { n.parentNode.removeChild(n); });
      var cs = racine.getComputedStyle(doc.body), cadre = doc.createElement('div');
      cadre.className = doc.documentElement.className;
      cadre.style.width = W + 'px'; cadre.style.height = H + 'px'; cadre.style.position = 'relative'; cadre.style.overflow = 'hidden';   // jamais un attribut style posé en texte : la CSP
      cadre.style.color = cs.color; cadre.style.fontFamily = cs.fontFamily;
      cadre.appendChild(copie);
      var css = police + feuillesEcran() + '*{animation:none!important;transition:none!important}.tel{width:' + W + 'px!important;height:' + H + 'px!important;background:none!important;border-radius:0!important}';
      var svg = '<svg xmlns="' + XML_SVG + '" width="' + W + '" height="' + H + '"><style>' + echapper(css) + '</style><foreignObject x="0" y="0" width="' + W + '" height="' + H + '">' +
        new racine.XMLSerializer().serializeToString(cadre) + '</foreignObject></svg>';
      return new Promise(function (ok) {
        var im = new racine.Image();
        im.onload = function () {
          try {
            var k = echelle || 1, c = doc.createElement('canvas');
            c.width = Math.round(W * k); c.height = Math.round(H * k);
            c.getContext('2d').drawImage(im, 0, 0, c.width, c.height);
            ok({ canvas: c, w: W, h: H });
          } catch (e) { ok(null); }
        };
        im.onerror = function () { ok(null); };
        im.src = 'data:image/svg+xml;charset=utf-8,' + encodeURIComponent(svg);
      });
    }, function () { return null; });
  }
  // Le canevas 3D tel qu'on le voit : l'écran le fond en haut et en bas par un `mask-image` CSS (`#c`) ; on rend la même chose (le gradient lu
  // sur le style calculé) pour la photo et la vidéo. Sans masque lisible, le canevas lui-même.
  function masque(cv) {
    var m = '';
    try { var cs = racine.getComputedStyle(cv); m = cs.webkitMaskImage || cs.maskImage || ''; } catch (e) { m = ''; }
    var arrets = [], re = /rgba?\(([^)]*)\)\s*([\d.]+)(%|px)/g, x, lisible = true;
    while ((x = re.exec(m))) {   // le style calculé écrit « 0px » pour le premier arrêt : seul 0 est lisible en px
      var q = x[1].split(','), v = parseFloat(x[2]);
      if (x[3] === 'px' && v !== 0) lisible = false;
      arrets.push([x[3] === 'px' ? 0 : v / 100, q.length > 3 ? parseFloat(q[3]) : 1]);
    }
    if (!lisible || arrets.length < 2 || !cv.width) return cv;
    try {
      var c = doc.createElement('canvas'); c.width = cv.width; c.height = cv.height;
      var g = c.getContext('2d'), gr = g.createLinearGradient(0, 0, 0, c.height);
      g.drawImage(cv, 0, 0);
      arrets.forEach(function (a) { gr.addColorStop(Math.max(0, Math.min(1, a[0])), 'rgba(0,0,0,' + a[1] + ')'); });
      g.globalCompositeOperation = 'destination-in'; g.fillStyle = gr; g.fillRect(0, 0, c.width, c.height);
      return c;
    } catch (e) { return cv; }
  }
  // La photo d'un écran (§9) : le DERNIER plan, rendu par l'appelant dans le canevas 3D (`preserveDrawingBuffer`), rendu en PNG avec sa
  // place dans l'écran, et le texte de l'écran tel qu'il s'affiche (`texte`, un PNG, ou `null`) ; l'hôte compose l'image 1080 × 1920.
  function photo(tel, cv) {
    var r = tel.getBoundingClientRect(), c = cv.getBoundingClientRect(), png = null;
    try { png = cv.width && cv.style.display !== 'none' ? masque(cv).toDataURL('image/png') : null; } catch (e) { png = null; }
    var geo = { png: png, w: r.width, h: r.height, x: c.left - r.left, y: c.top - r.top, cw: c.width, ch: c.height };
    var envoyee = false, envoyer = function (texte) { if (envoyee) return; envoyee = true; geo.texte = texte; dire('photo', geo); };
    var garde = racine.setTimeout(function () { envoyer(null); }, 2500);
    texteEnImage(tel, Math.min(3, Math.max(1080 / Math.max(r.width, 1), 1920 / Math.max(r.height, 1)))).then(function (t) {
      racine.clearTimeout(garde);
      var url = null;
      try { url = t ? t.canvas.toDataURL('image/png') : null; } catch (e) { url = null; }
      envoyer(url);
    }, function () { racine.clearTimeout(garde); envoyer(null); });
  }
  // La vidéo : tant que l'hôte filme (`texteDebut`), l'écran renvoie son texte rafraîchi (`texte`, un `ImageBitmap` transféré), le plus vite que
  // le téléphone le tient, jamais plus de 6 par seconde ; `texteFin` l'arrête.
  var texteEnCours = false;
  function boucleDuTexte(tel, echelle) {
    if (!texteEnCours) return;
    var t0 = racine.performance.now();
    texteEnImage(tel, echelle).then(function (t) {
      if (!texteEnCours) return;
      var suite = function () { racine.setTimeout(function () { boucleDuTexte(tel, echelle); }, Math.max(0, 160 - (racine.performance.now() - t0))); };
      if (!t || typeof racine.createImageBitmap !== 'function') { dire('texte', { bmp: null }); suite(); return; }
      racine.createImageBitmap(t.canvas).then(function (b) {
        try { racine.top.postMessage({ bilan: 'texte', bmp: b, w: t.w, h: t.h }, '*', [b]); } catch (e) { if (b.close) b.close(); }
        suite();
      }, function () { suite(); });
    });
  }
  racine.addEventListener('message', function (ev) {
    var d = ev.data || {};
    if (d.bilan === 'texteDebut') {
      var tel = doc.getElementById('tel');
      if (!tel || texteEnCours) return;
      texteEnCours = true; boucleDuTexte(tel, d.echelle || 1);
    } else if (d.bilan === 'texteFin') texteEnCours = false;
  });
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
    racine.createImageBitmap(masque(cv)).then(envoyer, function () { envoyer(null); });
  }
  racine.THBilanEcran = { surDonnees: surDonnees, dire: dire, webgl: webgl, photo: photo, cadre: cadre, texteEnImage: texteEnImage };
})(typeof self !== 'undefined' ? self : globalThis);
