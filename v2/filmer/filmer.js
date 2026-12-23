// ONGLET « FILMER » À L'ESSAI (23/12/2026) — filmer une série, revoir la première et la dernière rép côte à côte.
// Page à part, ouverte depuis la fiche d'un exercice quand l'essai est allumé sur ce téléphone (`CLE_ESSAI`). Rien ne part : ni vidéo, ni
// point du corps, ni réponse ; tout vit dans SA base locale, effacée avec le compte (`app.js`, `viderEtatDuCompte`).
// Des faits (rép, durée, trajet), jamais un jugement du geste. Le coach ne lit rien de cette page.
(function () {
  'use strict';
  var L = window.THLecture, P = window.THPlacements, $ = function (i) { return document.getElementById(i); };
  var CLE_ESSAI = 'th-v2-essai-filmer', CLE_EXO = 'th-v2-filmer-exercice', BASE = 'trainbase-filmer';
  var LIMITE_S = 180, STABLE_S = 1.5, DEPART_S = 5, MORCEAU_MS = 3000, IMAGES_PAR_S = 8;
  var OS = [[11, 12], [11, 13], [13, 15], [12, 14], [14, 16], [11, 23], [12, 24], [23, 24], [23, 25], [25, 27], [24, 26], [26, 28], [27, 31], [28, 32]];
  var exo = lireExo(), vue = P.de(exo), courant = null;

  function lireExo() {
    try { var e = JSON.parse(sessionStorage.getItem(CLE_EXO) || 'null'); return e && e.slug ? e : null; } catch (x) { return null; }
  }
  function essaiAllume() { try { return localStorage.getItem(CLE_ESSAI) === '1'; } catch (e) { return false; } }
  function dire(texte) { $('info').textContent = texte || ''; }
  function montrer(id) { ['accueil', 'scene', 'bilan'].forEach(function (n) { $(n).hidden = n !== id; }); window.scrollTo(0, 0); }
  function fr(n, d) { return n.toLocaleString('fr-FR', { maximumFractionDigits: d === undefined ? 0 : d, minimumFractionDigits: d || 0 }); }
  function el(nom, texte) { var n = document.createElement(nom); if (texte) n.textContent = texte; return n; }

  // ── La base locale ──────────────────────────────────────────────────────────
  // `series` : une vidéo, ce que l'app a lu, la réponse. `morceaux` : la vidéo en train de se filmer, au fur et à mesure (app fermée
  // pendant la série : ce qui est filmé reste).
  var base = null;
  function ouvrir() {
    return base || (base = new Promise(function (ok, ko) {
      var r = indexedDB.open(BASE, 1);
      r.onupgradeneeded = function () { r.result.createObjectStore('series', { keyPath: 'id' }); r.result.createObjectStore('morceaux', { autoIncrement: true }); };
      r.onsuccess = function () { r.result.onversionchange = function () { r.result.close(); base = null; }; ok(r.result); };
      r.onerror = function () { base = null; ko(r.error); };
    }));
  }
  async function dans(magasin, mode, geste) {
    var b = await ouvrir();
    return new Promise(function (ok, ko) {
      var t = b.transaction(magasin, mode), r = geste(t.objectStore(magasin));
      t.oncomplete = function () { ok(r && r.result); };
      t.onabort = t.onerror = function () { ko(t.error || new Error('base')); };
    });
  }
  function toutes() { return dans('series', 'readonly', function (m) { return m.getAll(); }); }
  async function ranger(s) {
    try { await dans('series', 'readwrite', function (m) { return m.put(s); }); return true; } catch (e) { console.warn('Série non gardée :', e); return false; }
  }

  // ── Le modèle qui place les points du corps ─────────────────────────────────
  var modele = null, enCharge = null;
  async function telecharger(adresse, total, suivi) {
    var r = await fetch(adresse);
    if (!r.ok) throw new Error('chargement ' + r.status);
    var lecteur = r.body.getReader(), bouts = [], n = 0;
    for (;;) {
      var x = await lecteur.read();
      if (x.done) break;
      bouts.push(x.value); n += x.value.length; suivi(Math.min(1, n / total));
    }
    return new Blob(bouts);
  }
  function charger() {
    if (modele) return Promise.resolve(modele);
    return enCharge || (enCharge = (async function () {
      var a = 0, b = 0, suivre = function () { $('avance').value = (a * 0.6 + b * 0.4); };
      $('avance').hidden = false;
      try {
        var outil = await import('/filmer/vision.mjs');
        var paires = await Promise.all([
          telecharger('/filmer/moteur.wasm', 13793926, function (x) { a = x; suivre(); }),
          telecharger('/filmer/modele.task', 9398198, function (x) { b = x; suivre(); })]);
        var octets = new Uint8Array(await paires[1].arrayBuffer()), moteur = URL.createObjectURL(new Blob([paires[0]], { type: 'application/wasm' }));
        var essais = ['GPU', 'CPU'];
        for (var i = 0; i < essais.length && !modele; i++) {
          try {
            modele = await outil.PoseLandmarker.createFromOptions({ wasmLoaderPath: '/filmer/moteur.js', wasmBinaryPath: moteur },
              { baseOptions: { modelAssetBuffer: octets.slice(), delegate: essais[i] }, runningMode: 'VIDEO', numPoses: 1 });
          } catch (e) { if (i === essais.length - 1) throw e; }
        }
        URL.revokeObjectURL(moteur);
        return modele;
      } finally { enCharge = null; $('avance').hidden = true; }
    })());
  }
  var dernierTemps = 0;
  function points(source) {
    dernierTemps = Math.max(dernierTemps + 1, Math.round(performance.now()));
    var p = modele.detectForVideo(source, dernierTemps).landmarks[0];
    return p ? p.map(function (q) { return { x: +q.x.toFixed(4), y: +q.y.toFixed(4), visibility: +(q.visibility || 0).toFixed(2) }; }) : null;
  }

  // ── Dire, à l'écran et à voix haute : le téléphone est à deux ou trois mètres, parfois dans le dos ───────────────
  var son = null, ditA = 0, ditQuoi = '';
  function bip(f, d) {
    try { var o = son.createOscillator(), g = son.createGain(); o.frequency.value = f; g.gain.value = 0.3; o.connect(g).connect(son.destination); o.start(); o.stop(son.currentTime + d); } catch (e) { /* pas de son : l'écran le dit */ }
  }
  function parler(texte, tout) {
    var t = performance.now();
    if (!$('voix').checked || !window.speechSynthesis || (!tout && (texte === ditQuoi ? t - ditA < 7000 : t - ditA < 2500))) return;
    ditA = t; ditQuoi = texte;
    try { speechSynthesis.cancel(); var u = new SpeechSynthesisUtterance(texte); u.lang = 'fr-FR'; speechSynthesis.speak(u); } catch (e) { /* idem */ }
  }

  // ── Dessiner : le squelette, et le trajet du point suivi depuis le début de la rép ───────────────
  function dessiner(toile, p, trace, w, h) {
    if (toile.width !== w || toile.height !== h) { toile.width = w; toile.height = h; }
    var c = toile.getContext('2d'), e = Math.max(3, Math.min(w, h) / 130);
    c.clearRect(0, 0, w, h);
    c.lineCap = c.lineJoin = 'round';
    if (p) {
      c.lineWidth = e; c.strokeStyle = 'rgba(242,244,247,.85)';
      OS.forEach(function (o) {
        if (p[o[0]].visibility < 0.5 || p[o[1]].visibility < 0.5) return;
        c.beginPath(); c.moveTo(p[o[0]].x * w, p[o[0]].y * h); c.lineTo(p[o[1]].x * w, p[o[1]].y * h); c.stroke();
      });
    }
    if (trace && trace.length > 1) {
      c.lineWidth = e * 1.6; c.strokeStyle = '#FFB938'; c.beginPath();
      trace.forEach(function (q, i) { c[i ? 'lineTo' : 'moveTo'](q.x * w, q.y * h); });
      c.stroke();
    }
  }

  // ── Filmer ──────────────────────────────────────────────────────────────────
  var prise = null;   // { flux, etat: 'cadrage' | 'compte' | 'film', images, t0, bonDepuis, enreg, morceaux, type }
  var verrou = null;
  async function filmer() {
    try { son = son || new (window.AudioContext || window.webkitAudioContext)(); son.resume(); } catch (e) { son = null; }
    parler('Je regarde.', true);   // le premier mot part du toucher : sans lui, Android peut taire la voix
    $('filmer').disabled = true; dire('Je prépare la caméra.');
    var flux = null;
    try {
      if (!navigator.mediaDevices || !window.MediaRecorder) throw Object.assign(new Error('absente'), { name: 'NotFoundError' });
      flux = await navigator.mediaDevices.getUserMedia({ audio: false, video: { facingMode: 'user', width: { ideal: 1280 }, height: { ideal: 720 }, frameRate: { ideal: 30, max: 30 } } });
      var video = $('camera');
      video.srcObject = flux; await video.play();
      prise = { flux: flux, etat: 'cadrage', images: [], depuis: performance.now() };
      flux.getVideoTracks()[0].addEventListener('ended', function () { if (prise && prise.flux === flux) arreter(); });
      $('compte').textContent = ''; $('fin').textContent = 'Annuler'; $('quandmeme').hidden = false;
      $('dire').textContent = vue.lecture ? 'Je charge de quoi te voir…' : vue.ou; $('dire').className = '';
      $('scene').className = 'face';
      montrer('scene'); dire('');
      try { verrou = await navigator.wakeLock.request('screen'); } catch (e) { verrou = null; }
      if (vue.lecture) { try { await charger(); } catch (e) { console.warn('Lecture absente :', e); $('dire').textContent = 'Je ne peux pas vérifier le cadrage. ' + vue.ou; } }
      if (prise && prise.flux === flux) requestAnimationFrame(tour);
    } catch (e) {
      if (flux) flux.getTracks().forEach(function (t) { t.stop(); });
      prise = null; montrer('accueil');
      dire(e && e.name === 'NotAllowedError'
        ? 'La caméra est refusée. Filme avec l’appareil photo du téléphone, puis touche « Choisir une vidéo déjà filmée ». Pour l’autoriser : réglages du site, Caméra.'
        : 'La caméra ne s’ouvre pas ici. Filme avec l’appareil photo du téléphone, puis touche « Choisir une vidéo déjà filmée ».');
    }
    $('filmer').disabled = false;
  }

  function tour() {
    var a = prise;
    if (!a) return;
    var v = $('camera'), t = performance.now();
    if (v.readyState >= 2 && v.videoWidth && v.currentTime !== a.vu) {
      a.vu = v.currentTime;
      var p = null, f = v.videoWidth / v.videoHeight;
      if (modele && vue.lecture) { try { p = points(v); } catch (e) { console.warn('Image non lue :', e); } }
      if (a.etat === 'cadrage' && modele && vue.lecture) cadrer(a, p, f, t);
      if (a.etat === 'film') {
        a.images.push({ t: (t - a.t0) / 1000, p: p });
        if (t - (a.verif || a.t0) > 2000) {
          a.verif = t;
          if (L.finie(vue.lecture, a.images, f)) { arreter(); return; }
        }
      }
      dessiner($('dessin'), p, null, v.videoWidth, v.videoHeight);
    }
    if (a.etat === 'compte') {
      var reste = Math.ceil(DEPART_S - (performance.now() - a.compte) / 1000);
      if (reste <= 0) { enregistrer(a); } else if (String(reste) !== $('compte').textContent) { $('compte').textContent = reste; bip(660, 0.08); }
    }
    if (a.etat === 'film') {
      var s = Math.max(0, Math.floor((performance.now() - a.t0) / 1000));
      $('dire').textContent = 'Je filme · ' + s + ' s';
      if (s >= LIMITE_S) { arreter(); return; }
    }
    requestAnimationFrame(tour);
  }
  // Une consigne à la fois ; elle change seulement si elle tient une demi-seconde, pour rester lisible.
  function cadrer(a, p, f, t) {
    var r = L.placement(p, f, vue);
    if (r.cle !== a.cle) { a.cle = r.cle; a.cleDepuis = t; }
    if (t - a.cleDepuis < 500) return;
    var texte = P.phrase(r.cle, vue);
    $('dire').textContent = texte; $('dire').className = r.ok ? 'ok' : '';
    if (!r.ok) parler(texte);
    else if (t - a.cleDepuis > STABLE_S * 1000) compter(a);
  }
  function compter(a) {
    if (a.etat !== 'cadrage') return;
    a.etat = 'compte'; a.compte = performance.now();
    $('quandmeme').hidden = true; $('dire').textContent = 'Prépare-toi'; $('dire').className = 'ok';
    parler('Je te vois. Je filme dans cinq secondes.', true);
  }
  function enregistrer(a) {
    var type = ['video/mp4;codecs=avc1.42E01F', 'video/mp4', 'video/webm;codecs=vp9', 'video/webm'].filter(function (x) { return MediaRecorder.isTypeSupported(x); })[0] || '';
    try { a.enreg = new MediaRecorder(a.flux, type ? { mimeType: type, videoBitsPerSecond: 3000000 } : {}); }
    catch (e) { console.warn(e); fermerCamera(); montrer('accueil'); dire('Ce téléphone ne sait pas enregistrer ici. Filme avec l’appareil photo, puis choisis la vidéo.'); return; }
    a.etat = 'film'; a.morceaux = []; a.type = a.enreg.mimeType || type;
    var gardes = dans('morceaux', 'readwrite', function (m) { return m.clear(); }).catch(function () { a.sansBase = true; });
    a.enreg.ondataavailable = function (ev) {
      if (!ev.data || !ev.data.size) return;
      a.morceaux.push(ev.data);
      gardes = gardes.then(function () { return a.sansBase ? null : dans('morceaux', 'readwrite', function (m) { return m.add({ exo: exo, type: a.type, blob: ev.data }); }); }).catch(function () { a.sansBase = true; });
    };
    a.enreg.onstop = function () { gardes.then(function () { finir(a); }); };
    a.enreg.onerror = function () { arreter(); };
    a.enreg.start(MORCEAU_MS); a.t0 = performance.now(); a.le = new Date().toISOString();
    $('compte').textContent = ''; $('dire').className = ''; $('fin').textContent = 'J’ai fini';
    bip(990, 0.35); parler('C’est parti.', true);
  }
  function fermerCamera() {
    if (prise) prise.flux.getTracks().forEach(function (t) { t.stop(); });
    prise = null; $('camera').srcObject = null;
    if (verrou) { try { verrou.release(); } catch (e) { /* déjà rendu */ } verrou = null; }
  }
  function arreter() {
    var a = prise;
    if (!a) return;
    if (a.etat !== 'film') { fermerCamera(); try { speechSynthesis.cancel(); } catch (e) { /* rien */ } montrer('accueil'); return; }
    var f = $('camera').videoWidth / $('camera').videoHeight;
    a.f = f;
    try { a.enreg.stop(); } catch (e) { a.enreg.onstop(); }
    fermerCamera();
    bip(520, 0.2); setTimeout(function () { bip(520, 0.2); }, 300); parler('C’est filmé.', true);
  }
  async function finir(a) {
    if (!a.morceaux.length) { montrer('accueil'); dire('La vidéo est vide : le téléphone n’a rien enregistré. Filme avec l’appareil photo, puis choisis la vidéo.'); return; }
    var s = nouvelle(new Blob(a.morceaux, { type: a.type.split(';')[0] }), a.le);
    s.images = a.images.some(function (im) { return im.p; }) ? a.images : null;
    s.f = a.f;
    // Un téléphone trop lent pour lire en filmant (moins de `IMAGES_PAR_S`) : la vidéo se relit ensuite, à son rythme.
    var fin = a.images.length ? a.images[a.images.length - 1].t : 0;
    if (vue.lecture && modele && a.images.length < IMAGES_PAR_S * fin) { await ranger(s); await relire(s, 'Je lis la vidéo, elle est gardée. Tu peux retourner à ta séance et la regarder plus tard.'); return; }
    await conclure(s);
  }
  function nouvelle(blob, le) {
    return { id: 'f' + Date.now(), le: le || new Date().toISOString(), slug: exo ? exo.slug : '', nom: exo ? exo.nom : 'Série filmée', cle: vue.lecture, blob: blob, images: null, f: 1, lu: null, compte: null, avis: null };
  }
  async function conclure(s) {
    s.lu = s.images ? L.lire(s.cle, s.images, s.f) : { lu: false, raison: 'absente', reps: [], cotes: [0] };
    var garde = await ranger(s);
    if (garde) await dans('morceaux', 'readwrite', function (m) { return m.clear(); }).catch(function () {});
    ouvrirBilan(s);
    if (!garde) $('note').textContent = 'La mémoire du téléphone est pleine : la vidéo n’est pas gardée. Touche « Garder la vidéo dans mes fichiers » si tu y tiens.';
  }

  // ── Une vidéo déjà filmée : lue d'un bout à l'autre, au rythme du téléphone ───────────────
  function importer(blob, le) { return relire(nouvelle(blob, le)); }
  async function relire(s, mot) {
    montrer('accueil'); dire(mot || 'Je lis la vidéo.'); $('filmer').disabled = true;
    var blob = s.blob, v = document.createElement('video'), url = URL.createObjectURL(blob);
    v.muted = true; v.playsInline = true; v.preload = 'auto'; v.src = url;
    try {
      await pret(v);
      s.f = v.videoWidth / v.videoHeight;
      if (vue.lecture) {
        var ok = true;
        try { await charger(); } catch (e) { ok = false; console.warn('Lecture absente :', e); }
        if (ok) { $('avance').hidden = false; s.images = await parcourir(v); $('avance').hidden = true; }
      }
      dire(''); await conclure(s);
    } catch (e) {
      console.warn('Vidéo illisible :', e);
      montrer('accueil'); $('avance').hidden = true;
      dire('Je n’arrive pas à lire cette vidéo. Elle reste dans ton téléphone. Essaie avec une vidéo de l’appareil photo, en qualité normale.');
    }
    v.removeAttribute('src'); v.load(); URL.revokeObjectURL(url); $('filmer').disabled = false;
  }
  function attendre(v, nom, ms) {
    return new Promise(function (ok, ko) {
      var fini = function (g, x) { clearTimeout(h); v.removeEventListener(nom, bon); v.removeEventListener('error', mal); g(x); };
      var bon = function () { fini(ok); }, mal = function () { fini(ko, v.error || new Error('vidéo')); }, h = setTimeout(function () { fini(ko, new Error('trop long')); }, ms);
      v.addEventListener(nom, bon); v.addEventListener('error', mal);
    });
  }
  // Une vidéo enregistrée par la page n'annonce pas toujours sa durée : aller loin devant l'oblige à la trouver.
  async function pret(v) {
    if (v.readyState < 2) await attendre(v, 'loadeddata', 20000);
    if (!v.videoWidth) throw new Error('sans image');
    if (!isFinite(v.duration)) { v.currentTime = 1e9; await attendre(v, 'seeked', 10000).catch(function () {}); v.currentTime = 0; await attendre(v, 'seeked', 5000).catch(function () {}); }
  }
  function duree(v) { return isFinite(v.duration) && v.duration > 0 ? v.duration : (v.seekable.length ? v.seekable.end(0) : 0); }
  async function parcourir(v) {
    var images = [], vu = -1, mesures = [];
    v.playbackRate = 0.5; await v.play();
    return new Promise(function (ok, ko) {
      var bouge = performance.now();
      (function suite() {
        try {
          if (v.currentTime !== vu && v.readyState >= 2) {
            vu = v.currentTime; bouge = performance.now();
            var p = points(v);
            images.push({ t: vu, p: p }); mesures.push(performance.now() - bouge);
            // On ralentit la vidéo plutôt que d'en sauter des images : il en faut une dizaine par seconde filmée.
            if (mesures.length % 5 === 0) v.playbackRate = Math.max(0.1, Math.min(2, 80 / (Math.max.apply(null, mesures.slice(-5)) + 15)));
            $('avance').value = vu / (duree(v) || 1);
          }
          if (v.ended || (duree(v) && vu >= duree(v) - 0.05)) { v.pause(); ok(images); return; }
          if (performance.now() - bouge > 15000) { v.pause(); if (images.length) ok(images); else ko(new Error('bloquée')); return; }
          requestAnimationFrame(suite);
        } catch (e) { v.pause(); ko(e); }
      })();
    });
  }

  // ── Les deux moments côte à côte ─────────────────────────────────────────────
  var lecture = null;
  function fermerLecture() { if (lecture) { lecture.fini = true; URL.revokeObjectURL(lecture.url); ['va', 'vb'].forEach(function (i) { $(i).pause(); $(i).removeAttribute('src'); $(i).load(); }); lecture = null; } }
  async function ouvrirBilan(s) {
    fermerLecture(); courant = s;
    var r = s.lu.reps, n = r.length, url = URL.createObjectURL(s.blob), c = lecture = { url: url, fini: false, pause: false, vitesse: 1 };
    $('nom').textContent = s.nom; $('note').textContent = ''; $('vrai').value = s.compte === null ? '' : s.compte;
    $('garder').href = url; $('garder').download = 'serie-' + s.le.slice(0, 10) + (/mp4|quicktime/.test(s.blob.type) ? '.mp4' : '.webm');
    $('pause').textContent = 'Pause'; $('lent').setAttribute('aria-pressed', 'false');
    marquerAvis(); montrer('bilan');
    var a = $('va'), b = $('vb'); a.src = b.src = url;
    try { await Promise.all([pret(a), pret(b)]); } catch (e) { if (!c.fini) $('note').textContent = 'La vidéo ne se relit pas ici. Tu peux la garder dans tes fichiers.'; return; }
    if (c.fini) return;
    var d = duree(a);
    c.plages = s.lu.lu && n ? [plage(r[0]), plage(r[n - 1])]
      : s.lu.tenue ? [[s.lu.debut, Math.min(s.lu.fin, s.lu.debut + 3)], [Math.max(s.lu.debut, s.lu.fin - 3), s.lu.fin]]
        : [[0, Math.min(3, d)], [Math.max(0, d - 3), d]];
    ['a', 'b'].forEach(function (k, i) { $('r' + k).max = Math.max(0, d - 0.5).toFixed(1); $('r' + k).value = c.plages[i][0]; });
    // Rien de lu : le réglage à la main s'ouvre tout seul.
    $('regler').open = !s.lu.lu;
    ecrireFaits(s);
    lancer(c, a, $('ca'), 0, s); lancer(c, b, $('cb'), 1, s);
  }
  function plage(r) { return [Math.max(0, r.debut - 0.2), r.fin + 0.2]; }
  function lancer(c, v, toile, i, s) {
    v.currentTime = c.plages[i][0];
    v.play().catch(function () {});
    (function suite() {
      if (c.fini) return;
      var p = c.plages[i], t = v.currentTime;
      if (!v.seeking && (t >= p[1] || t < p[0] - 0.3 || v.ended)) { v.currentTime = p[0]; if (!c.pause) v.play().catch(function () {}); }
      v.playbackRate = c.vitesse;
      if (s.images && v.videoWidth) {
        var im = null, trace = [];
        s.images.forEach(function (x) {
          if (x.t > t + 0.02) return;
          if (x.p && t - x.t < 0.25) im = x.p;
          if (x.t >= p[0] && s.lu.lu) { var q = L.point(s.cle, x.p, s.lu.cotes); if (q) trace.push(q); }
        });
        dessiner(toile, s.lu.lu ? im : null, trace, v.videoWidth, v.videoHeight);
      }
      requestAnimationFrame(suite);
    })();
  }
  function ecrireFaits(s) {
    var r = s.lu.reps, n = r.length, z = $('faits');
    z.textContent = '';
    $('la').textContent = s.lu.lu ? (n ? '1re rép' : 'Au début') : 'À gauche'; $('lb').textContent = s.lu.lu ? (n ? 'Rép ' + n : 'À la fin') : 'À droite';
    if (s.lu.tenue) { $('resume').textContent = 'Le début et la fin de ta tenue.'; return; }
    if (!s.lu.lu) {
      $('resume').textContent = 'Pas lu sur cette série' + ({ cache: ' : une partie de ton corps est restée cachée.', personne: ' : je ne t’ai presque pas vu.', reps: ' : je n’ai pas trouvé assez de rép nettes.', exercice: ' : l’app ne lit pas encore ce mouvement.' }[s.lu.raison] || '.') + ' Règle les deux moments à la main.';
      return;
    }
    $('resume').textContent = n + ' rép lues. Voici la première et la dernière.';
    var t = el('table'), ligne = function (nom, x, y, tete) { var l = el('tr'); l.append(el('th', nom), el(tete ? 'th' : 'td', x), el(tete ? 'th' : 'td', y)); t.append(l); };
    ligne('', '1re rép', 'Rép ' + n, true);
    ligne('Durée', fr(r[0].fin - r[0].debut, 1) + ' s', fr(r[n - 1].fin - r[n - 1].debut, 1) + ' s');
    ligne('Trajet, par rapport à la 1re', '100 %', 'environ ' + fr(Math.round(r[n - 1].aller / r[0].aller * 20) * 5) + ' %');
    z.append(t, Object.assign(el('p', 'Lu sur l’image, à l’essai : ce sont tes yeux qui jugent.'), { className: 'petit' }));
  }
  function marquerAvis() { document.querySelectorAll('[data-avis]').forEach(function (b) { b.setAttribute('aria-pressed', String(!!courant && courant.avis === b.dataset.avis)); }); }
  async function noter() { marquerAvis(); var s = courant; $('note').textContent = await ranger(s) ? 'Noté.' : 'Pas gardé : la mémoire du téléphone est pleine.'; }

  // ── L'accueil de la page ─────────────────────────────────────────────────────
  async function accueil() {
    fermerLecture(); courant = null; montrer('accueil');
    var allume = essaiAllume();
    $('titre').textContent = exo ? exo.nom : 'Filmer mes séries';
    $('pose').hidden = !exo; $('reglage').hidden = !!exo; $('eteindre').hidden = !allume;
    if (exo) { $('schema').replaceChildren(P.schema(vue)); $('ou').textContent = vue.ou; $('pourquoi').textContent = vue.pourquoi; }
    else {
      $('etat-essai').textContent = allume ? 'L’essai est allumé sur ce téléphone. Ouvre un exercice : l’onglet « Filmer » est à côté de « Comment faire ».'
        : 'Un onglet « Filmer » s’ajoute à la fiche de chaque exercice, sur ce téléphone seulement. Le premier chargement pèse environ 15 Mo : fais-le en wifi.';
      $('allumer').hidden = allume;
    }
    var l = [], m = [];
    try { l = await toutes(); m = await dans('morceaux', 'readonly', function (x) { return x.getAll(); }); } catch (e) { /* pas de base : rien à montrer */ }
    $('coupee').hidden = !m.length;
    $('reprendre').onclick = function () {
      exo = m[0].exo || exo; vue = P.de(exo);
      importer(new Blob(m.map(function (x) { return x.blob; }), { type: String(m[0].type).split(';')[0] }));
    };
    $('gardees').hidden = !l.length;
    $('liste').replaceChildren.apply($('liste'), l.sort(function (a, b) { return a.le < b.le ? 1 : -1; }).map(function (s) {
      var li = el('li'), v = el('button'), o = el('button', 'Supprimer');
      v.className = 'voir'; o.className = 'oter'; v.type = o.type = 'button';
      v.append(el('b', s.nom), new Date(s.le).toLocaleDateString('fr-FR', { weekday: 'long', day: 'numeric', month: 'long' }) + ' · ' + fr(s.blob.size / 1e6) + ' Mo' + (s.avis ? ' · ' + s.avis : ''));
      // Partie avant la fin de la lecture : elle se lit maintenant.
      v.onclick = function () { if (s.lu) ouvrirBilan(s); else { vue = { ...vue, lecture: s.cle }; relire(s); } };
      o.onclick = async function () {
        if (o.textContent === 'Supprimer') { o.textContent = 'Sûr ?'; return; }
        await dans('series', 'readwrite', function (x) { return x.delete(s.id); }).catch(function () {}); accueil();
      };
      li.append(v, o); return li;
    }));
    $('copier').onclick = async function () {
      var texte = l.map(function (s) {
        if (!s.lu) return s.nom + ' · ' + s.le.slice(0, 16).replace('T', ' ') + ' · pas encore lue';
        var r = s.lu.reps;
        return [s.nom, s.le.slice(0, 16).replace('T', ' '), s.lu.lu ? (s.lu.tenue ? 'tenue lue' : r.length + ' rép lues') : 'pas lu (' + s.lu.raison + ')', 'vraies : ' + (s.compte === null ? '?' : s.compte), s.avis || 'sans avis',
          r.map(function (x) { return fr(x.fin - x.debut, 1) + 's/' + fr(x.aller, 2); }).join(' '), s.images ? fr(s.images.length / Math.max(1, s.images[s.images.length - 1].t)) + ' images par s' : ''].join(' · ');
      }).join('\n');
      try { await navigator.clipboard.writeText(texte); dire('Copié. Colle-le dans la conversation.'); } catch (e) { dire(texte); }
    };
  }
  async function allumer() {
    $('allumer').disabled = true;
    try { localStorage.setItem(CLE_ESSAI, '1'); } catch (e) { dire('Ce téléphone refuse de garder le réglage.'); $('allumer').disabled = false; return; }
    dire('Je charge de quoi lire le mouvement.');
    // La caméra se demande ICI, au calme, plutôt qu'à la salle entre deux séries.
    var camera = 'La caméra marche.';
    try { var f = await navigator.mediaDevices.getUserMedia({ video: { facingMode: 'user' }, audio: false }); f.getTracks().forEach(function (t) { t.stop(); }); }
    catch (e) { camera = 'La caméra ne s’ouvre pas ici : tu filmeras avec l’appareil photo, puis tu choisiras la vidéo.'; }
    var lire = 'La lecture du mouvement est prête.';
    try { await charger(); } catch (e) { console.warn(e); lire = 'La lecture du mouvement ne se charge pas : la vidéo et la comparaison marchent quand même.'; }
    $('allumer').disabled = false;
    await accueil(); dire(camera + ' ' + lire);
  }
  function quitter() { fermerCamera(); fermerLecture(); location.href = exo && exo.retour ? exo.retour : '/'; }

  $('filmer').onclick = filmer;
  $('fichier').onchange = function (e) { var f = e.target.files[0]; e.target.value = ''; if (f) importer(f, new Date(f.lastModified || Date.now()).toISOString()); };
  $('quandmeme').onclick = function () { if (prise) compter(prise); };
  $('fin').onclick = arreter;
  $('allumer').onclick = allumer;
  $('retour').onclick = $('seance').onclick = quitter;
  $('autre').onclick = accueil;
  $('pause').onclick = function () { var c = lecture; if (!c) return; c.pause = !c.pause; ['va', 'vb'].forEach(function (i) { if (c.pause) $(i).pause(); else $(i).play().catch(function () {}); }); $('pause').textContent = c.pause ? 'Lire' : 'Pause'; };
  $('lent').onclick = function () { if (!lecture) return; lecture.vitesse = lecture.vitesse === 1 ? 0.4 : 1; $('lent').setAttribute('aria-pressed', String(lecture.vitesse !== 1)); };
  ['a', 'b'].forEach(function (k, i) { $('r' + k).oninput = function () { if (!lecture || !lecture.plages) return; var p = lecture.plages[i], l = p[1] - p[0], x = +$('r' + k).value; lecture.plages[i] = [x, x + l]; $('v' + k).currentTime = x; }; });
  $('avis').onsubmit = function (e) { e.preventDefault(); $('vrai').blur(); };
  $('vrai').onchange = function () { courant.compte = $('vrai').value === '' ? null : +$('vrai').value; noter(); };
  document.querySelectorAll('[data-avis]').forEach(function (b) { b.onclick = function () { courant.avis = courant.avis === b.dataset.avis ? null : b.dataset.avis; noter(); }; });
  $('eteindre').onclick = async function () {
    if ($('eteindre').textContent !== 'Sûr ? Touche encore pour tout supprimer') { $('eteindre').textContent = 'Sûr ? Touche encore pour tout supprimer'; return; }
    try { localStorage.removeItem(CLE_ESSAI); sessionStorage.removeItem(CLE_EXO); } catch (e) { /* rien */ }
    try { (await ouvrir()).close(); } catch (e) { /* rien */ }
    base = null; indexedDB.deleteDatabase(BASE);
    location.href = '/';
  };
  // Un appel, l'écran qui s'éteint, une autre app : la caméra se coupe, ce qui est filmé est gardé.
  document.addEventListener('visibilitychange', function () { if (document.hidden && prise && prise.etat === 'film') arreter(); });
  window.addEventListener('pagehide', function () { fermerLecture(); if (prise && prise.etat !== 'film') fermerCamera(); });
  accueil();
})();
