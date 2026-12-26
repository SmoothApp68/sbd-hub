// LE LECTEUR DU FILM : l'essai de vitesse, l'horloge, les gestes, le son, la résolution qui s'adapte, l'image et la vidéo. Il parle à l'app par `versLApp` (depart.js).
(function () {
  var $ = function (i) { return document.getElementById(i); }, C = $('c'), zone = $('zone'), cadre = $('cadre'), CH = Film.CHAPITRES, D = Film.DUREE;
  var t = 0, joue = false, lance = false, export_ = false, echelle = Math.min(window.devicePixelRatio || 1, 2), avant = 0, tour = 0, elan = 0, raf = 0;
  var calme = matchMedia('(prefers-reduced-motion: reduce)').matches, ici = -1, traits = [];
  var ctx = null, piste = null, source = null, son = false, gain = null, debut = 0, verrou = null, images = 0, temps = 0, lents = 0, tranche = [], chocs = 0, leger = false, baisse = false, aise = false, vu = 0, fondu = 0, entree = null, nette = 0;
  CH.forEach(function () { var i = document.createElement('i'), b = document.createElement('b'); i.appendChild(b); $('barres').appendChild(i); b.className = 'trait'; traits.push(b); });
  function chapitre(x) { for (var k = CH.length - 1; k > 0; k--) if (x >= CH[k].de) return k; return 0; }
  function tailler() { var r = cadre.getBoundingClientRect(); Signature.boutons = (parseFloat(getComputedStyle($('fin')).paddingBottom) + 54 + 20) / r.height; Film.taille(r.width * echelle, r.height * echelle); }
  // les séries hors du tonnage (`FAITS.tete.note`) : dites par l'écran des tonnes, jamais dans l'image ni la vidéo partagées
  var TONNES = CH.filter(function (c) { return c.cle === 'tonnes'; })[0]; $('note').textContent = FAITS.tete.note || '';
  function traitsDe(x) { $('note').hidden = !FAITS.tete.note || !TONNES || x < TONNES.de + .6 || x >= TONNES.a; CH.forEach(function (c, k) { traits[k].style.transform = 'scaleX(' + Math.max(0, Math.min(1, (x - c.de) / (c.a - c.de))) + ')'; }); }

  // ── L'ESSAI DE VITESSE, toile cachée (film.css) : ses images clignotaient sur le téléphone avant le bouton « Lancer » (Aurélien, 25/12/2026). La toile ne se montre qu'avec la première
  //    image du film (`montrer`). Avant de montrer quoi que ce soit, quelques images des scènes les plus lourdes, vraiment dessinées. Trop lent : l'image se réduit, puis
  //    les disques s'allègent ; toujours trop lent, l'app joue le bilan d'avant (`repli`). En cours de film, la même porte (`mesurer`).
  //    On mesure un DÉBIT, comme pendant le film : plusieurs images de suite, une seule attente à la fin, moins une image seule. Attendre après chaque image laisse la carte graphique s'endormir entre deux : un vrai
  //    téléphone y mettait 48 ms, et jouait le même film à 59 images par seconde (Aurélien, 26/12/2026).
  //    Chaque image rend la main (« Fermer » répond), et un appareil que ni la finesse ni l'allègement ne peuvent sauver s'arrête à la première mesure.
  function montrer() { Film.dessiner(CH[0].photo); C.style.visibility = 'visible'; }
  var ESSAI = REGLAGES.essai === true, PLANCHER = .9, NETTE = 1.3, VISE = 17, LIMITE = 42, lourdes = null, GAIN_ALLEGE = 3, perdu = false, repliDit = false, vitesse = 0;
  function repli(raison) { if (repliDit) return; repliDit = true; joue = false; taire(); versLApp('repli', { raison: raison, cle: lance ? CH[chapitre(t)].cle : null }); }
  function souffler() { return new Promise(function (ok) { setTimeout(ok, 0); }); }
  async function coutDUneImage() {
    var px = new Uint8Array(4), suite = function (de, n) { var h = performance.now(), gl = Film.K.R.getContext(); for (var k = 0; k < n; k++) Film.dessiner(de + k / 60); gl.readPixels(0, 0, 1, 1, gl.RGBA, gl.UNSIGNED_BYTE, px); return performance.now() - h; };
    // une image, réveil compris ; celle d'avant prépare les textures et les programmes de la scène : elle ne compte pas
    var seule = async function (x) { await souffler(); suite(x, 1); await souffler(); return suite(x, 1); };
    if (!lourdes) {   // le premier tour classe les scènes ; les deux plus lourdes suffisent ensuite
      for (var T = Film.ESSAI, s = [], i = 0; i < T.length; i++) { var c = await seule(T[i]); s.push([c, T[i]]);
        // au-delà de tout ce que la finesse et l'allègement peuvent rendre, inutile de mesurer le reste
        if (c > LIMITE * GAIN_ALLEGE * Math.pow(Math.max(1, echelle / PLANCHER), 2)) { perdu = true; return c; } }
      s.sort(function (a, b) { return b[0] - a[0]; }); lourdes = [s[0][1], s[1][1]]; }
    // le débit : la suite moins l'image seule, le réveil ne compte donc plus
    var debits = []; for (var k = 0; k < 2; k++) { var un = await seule(lourdes[k]), n = Math.max(3, Math.min(10, Math.round(300 / un))); await souffler(); debits.push(Math.max(0, suite(lourdes[k], n) - un) / (n - 1)); }
    return Math.min(debits[0], debits[1]);   // le moins lourd des deux : un à-coup sur une seule scène ne décide de rien
  }
  // UN CRAN DE MOINS, le même avant et pendant le film : l'image se réduit tant qu'elle reste nette, puis les disques s'allègent, et la finesse ne descend plus bas qu'en dernier. `false` : plus rien à rendre
  function rendreUnCran(part) {
    var bas = leger ? PLANCHER : NETTE;
    if (echelle > bas) { echelle = Math.max(bas, echelle * part); tailler(); return true; }
    if (!leger) { leger = true; Film.alleger(); return true; }
    return false;
  }
  async function eprouver() {
    if (calme) return true; vitesse = await coutDUneImage();
    while (!perdu && vitesse > VISE && rendreUnCran(Math.max(.6, Math.min(.9, Math.sqrt(VISE / vitesse))))) vitesse = await coutDUneImage();
    if (perdu && ESSAI) { echelle = Math.min(echelle, PLANCHER); tailler(); leger = true; Film.alleger(); }
    return (!perdu && vitesse <= LIMITE) || ESSAI;
  }

  // ── le son suit l'horloge du film ──
  function jouerLeSon() { taire(); if (!son || !piste || !ctx || !joue || calme) return; source = ctx.createBufferSource(); source.buffer = piste; source.connect(gain); debut = ctx.currentTime - Math.min(D - .01, t); if (entree === null) entree = t; source.start(0, Math.min(D - .01, t)); }
  function taire() { if (source) { try { source.stop(); } catch (e) { /* déjà fini */ } source = null; } }
  function allumer() { son = true; $('ondes').style.display = ''; if (!ctx) { ctx = new (window.AudioContext || window.webkitAudioContext)(); gain = ctx.createGain(); gain.connect(ctx.destination); } return Promise.all([Son.fabriquer(), ctx.resume()]).then(function (r) { piste = r[0]; if (son) jouerLeSon(); }).catch(function () { son = false; }); }
  function eteindre() { son = false; $('ondes').style.display = 'none'; taire(); }

  // ── l'horloge ──
  function boucle(n) {
    raf = 0; if (!joue || export_) return; var dt = Math.min(.1, (n - avant) / 1000); avant = n;
    if (calme) { images = 0; t += dt * 1.35; var k = chapitre(t); if (k !== ici) { ici = k; C.style.opacity = 0; fondu = setTimeout(function () { Film.dessiner(CH[k].photo); C.style.opacity = 1; }, 300); } traitsDe(t); if (t >= D) return finir(); return demander(); }
    if (source && ctx.state === 'running') t = Math.max(t, ctx.currentTime - debut); else t += dt; if (Math.abs(elan) > .0005) { tour += elan; elan *= .93; } if (!doigt) tour *= .975; Film.regard.x = tour; Film.regard.y = 0;
    var x = Math.min(t, D); affiner(x); mesurer(dt); Film.dessiner(x); traitsDe(x); vibrer(x); if (t >= D) return finir(); demander();
  }
  function demander() { if (!raf) raf = requestAnimationFrame(boucle); }
  // toujours AVANT le dessin : retailler vide la toile
  function mesurer(dt) {
    images++; temps += dt; tranche.push(dt); if (tranche.length < 45) return; var m = tranche.slice().sort(function (a, b) { return a - b; })[30]; tranche = [];
    if (m > .0215) { baisse = true; if (!rendreUnCran(.84) && m > .045 && ++lents >= 3 && !ESSAI) repli('lent'); }
    else aise = m < .0185;
  }
  // l'essai s'est trompé dans l'autre sens : l'image est floue alors que tout tient. Elle remonte d'un cran au changement d'écran, jamais après une seule baisse
  function affiner(x) { var k = chapitre(x); if (k === vu) return; vu = k; if (aise && !baisse && echelle < NETTE) { echelle = Math.min(NETTE, echelle * 1.25); tailler(); tranche = []; aise = false; } }
  function vibrer(x) { var c = Film.CHOCS[chocs]; if (c && x > c[0]) { chocs++; if (x < c[0] + .2) try { navigator.vibrate && navigator.vibrate(c[1] > .3 ? 45 : 25); } catch (e) { /* refusé par le navigateur */ } } }
  function lire() { if (joue || export_) return; joue = true; avant = performance.now(); veiller(true); demander(); jouerLeSon(); }
  function pause() { joue = false; taire(); clearTimeout(fondu); veiller(false); }
  // l'écran ne s'éteint pas pendant le film ni pendant la vidéo
  function veiller(oui) { if (!oui) { if (verrou) { verrou.release().catch(function () { /* déjà rendu */ }); verrou = null; } return; } if (verrou || !navigator.wakeLock) return; navigator.wakeLock.request('screen').then(function (v) { if (joue || export_) { verrou = v; v.addEventListener('release', function () { verrou = null; }); } else v.release(); }).catch(function () { /* refusé */ }); }
  // LA DERNIÈRE PAGE EN PLEINE TAILLE (26/12/2026) : le film arrêté n'a plus qu'une image à dessiner. Elle prend les points de l'écran, au plus ceux de l'image partagée, et seulement ce que l'appareil
  // dessine en `UNE_IMAGE` ms d'après l'essai de vitesse. Les boutons s'affichent d'abord. Tout ce qui fait rebouger l'image passe par `tailleDuFilm` : la taille du film revient.
  var UNE_IMAGE = 250, PARTAGE = 1080 * 1920;
  function affinerLaFin() {
    cancelAnimationFrame(nette); nette = 0; if (calme || t < D) return;
    nette = requestAnimationFrame(function () { nette = requestAnimationFrame(function () {
      nette = 0; if (joue || export_ || doigt || t < D || !$('feuille').hidden) return;
      var r = cadre.getBoundingClientRect(), e = Math.min(window.devicePixelRatio || 1, Math.sqrt(PARTAGE / (r.width * r.height)), echelle * Math.sqrt(UNE_IMAGE / Math.max(1, vitesse))); if (e <= echelle) return;
      Film.taille(r.width * e, r.height * e); Film.dessiner(D); if (ESSAI) $('mesure').textContent = $('mesure').textContent.replace(/ · fin .*$/, '') + ' · fin ' + Film.L().join(' × '); }); });
  }
  function tailleDuFilm() { cancelAnimationFrame(nette); nette = 0; tailler(); }
  function aller(x) { tailleDuFilm(); t = Math.max(0, Math.min(D - .05, x)); ici = -1; tranche = []; chocs = Film.CHOCS.filter(function (c) { return c[0] < t; }).length; $('fin').hidden = true; $('haut').hidden = false; if (joue) jouerLeSon(); else lire(); }
  function finir() { joue = false; taire(); veiller(false); traitsDe(D); $('haut').hidden = true; $('fin').hidden = false; affinerLaFin();
    if (!ESSAI) return; var ips = temps ? Math.round(images / temps) : 0, L = Film.L(); $('mesure').textContent = ips + ' images/s · ' + L[0] + ' × ' + L[1] + (leger ? ' allégé' : '') + ' · ' + Math.round(vitesse) + ' ms' + (perdu || vitesse > LIMITE || lents >= 3 ? ' · trop lent' : ''); }

  // ── les gestes : toucher, maintenir, glisser ──
  var doigt = null, minuteur = 0;
  zone.addEventListener('pointerdown', function (e) { if (!lance || export_ || !e.isPrimary) return; try { zone.setPointerCapture(e.pointerId); } catch (x) { /* souris */ } doigt = { x: e.clientX, x0: e.clientX, h: performance.now(), glisse: false, tenu: false }; minuteur = setTimeout(function () { if (doigt && !doigt.glisse && joue) { doigt.tenu = true; pause(); cadre.classList.add('muet'); } }, 230); });
  zone.addEventListener('pointermove', function (e) { if (!doigt || !e.isPrimary) return; if (!doigt.glisse && !doigt.tenu && Math.abs(e.clientX - doigt.x0) > 12) doigt.glisse = true;
    if (doigt.glisse || doigt.tenu) { var d = (e.clientX - doigt.x) / cadre.clientWidth * 2.4; tour -= d; elan = -d * .5; if (!joue && !calme && !raf) { raf = requestAnimationFrame(function () { raf = 0; tailleDuFilm(); Film.regard.x = tour; Film.dessiner(Math.min(t, D)); if (joue) demander(); }); } } doigt.x = e.clientX; });
  function lever(e) { if (!e.isPrimary) return; clearTimeout(minuteur); var d = doigt; doigt = null; if (!d) return; cadre.classList.remove('muet'); if (d.tenu) return lire(); if (t >= D) return affinerLaFin(); if (d.glisse || e.type === 'pointercancel') return;
    var r = cadre.getBoundingClientRect(), k = chapitre(t); if (e.clientX - r.left < r.width * .33) aller(t - CH[k].de > 1.5 || !k ? CH[k].de : CH[k - 1].de); else if (k < CH.length - 1) aller(CH[k + 1].de); }
  zone.addEventListener('pointerup', lever); zone.addEventListener('pointercancel', lever); zone.addEventListener('contextmenu', function (e) { e.preventDefault(); });
  document.addEventListener('keydown', function (e) { if (!lance || export_ || !$('feuille').hidden) return; if (e.key === 'ArrowRight' && chapitre(t) < CH.length - 1) aller(CH[chapitre(t) + 1].de); if (e.key === 'ArrowLeft') aller(CH[Math.max(0, chapitre(t) - 1)].de); if (e.key === ' ' && e.target === document.body) { if (joue) pause(); else if (t < D) lire(); } });
  document.addEventListener('visibilitychange', function () { if (document.hidden) { if (joue) { pause(); document.reprendre = true; } } else if (document.reprendre) { document.reprendre = false; lire(); } });
  window.addEventListener('resize', function () { if (!lance || export_) return; tailleDuFilm(); Film.dessiner(calme ? CH[chapitre(t)].photo : Math.min(t, D)); if (!$('fin').hidden) affinerLaFin(); });

  // ── l'image et la vidéo : le même film, rendu en 1080 × 1920, image par image (jamais saccadé, même si l'écran l'était) ──
  var pret = null, stop = false, aFin = false, BASE = 'trainbase-' + (FAITS.genre === 'hiver' ? 'winter-arc' : 'annee') + '-' + FAITS.an + '-', encodeur = null;
  function encoder() { return encodeur || (encodeur = new Promise(function (ok, non) { var s = document.createElement('script'); s.src = '/vendor/mediabunny.js'; s.onload = function () { ok(window.Mediabunny); }; s.onerror = function () { encodeur = null; non(new Error('La vidéo n’a pas pu se préparer. Vérifie ta connexion.')); }; document.body.appendChild(s); })); }
  function ouvrir() { aFin = t >= D; pause(); C.style.opacity = 1; pret = null; $('fin').hidden = true; $('feuille').hidden = false; $('choix').hidden = false; $('envois').hidden = true; $('favance').hidden = true; $('ftitre').textContent = 'Partager'; $('fdit').textContent = 'Écran : ' + CH[chapitre(t)].nom + '.'; $('ferme').textContent = 'Fermer'; }
  function fermer() { if (export_) { stop = true; return; } $('feuille').hidden = true; tailler(); if (aFin) { Film.dessiner(D); finir(); } else lire(); }
  function rendre(quoi) {
    if (export_) return; export_ = true; stop = false; veiller(true); Film.regard.x = 0; tour = elan = 0; $('choix').hidden = true; $('favance').hidden = false; $('ferme').textContent = 'Annuler'; cadre.classList.add('muet'); $('ftitre').textContent = quoi === 'image' ? 'Je prépare ton image' : 'Je filme'; var k = chapitre(t), h0 = performance.now();
    Film.taille(1080, 1920); Signature.partage = true; var trait = $('favance').firstElementChild; trait.style.transform = 'scaleX(0)';
    var travail = quoi === 'image' ? image(k) : video(quoi === 'film' ? 0 : CH[k].de, quoi === 'film' ? D : CH[k].a, quoi === 'film' ? 5e6 : 9e6, function (p) { trait.style.transform = 'scaleX(' + p + ')'; var r = (performance.now() - h0) / 1000 / Math.max(.02, p) * (1 - p); $('fdit').textContent = p > .04 ? 'Encore ' + Math.max(1, Math.round(r)) + ' s environ.' : 'Je calcule chaque image.'; });
    travail.then(function (f) { pret = f; $('ftitre').textContent = quoi === 'image' ? 'Ton image est prête' : 'Ta vidéo est prête'; $('fdit').textContent = '1080 × 1920, ' + (f.data.size / 1048576).toFixed(1).replace('.', ',') + ' Mo, faite en ' + Math.round((performance.now() - h0) / 1000) + ' s.'; $('envois').hidden = false; },
      function (e) { if (stop) { export_ = Signature.partage = false; cadre.classList.remove('muet'); fermer(); return; } $('ftitre').textContent = 'Ça n’a pas marché'; $('fdit').textContent = String(e && e.message || e).slice(0, 160); })
      .then(function () { export_ = Signature.partage = false; veiller(false); $('favance').hidden = true; $('ferme').textContent = 'Fermer'; cadre.classList.remove('muet'); });
  }
  // ce qui se partage : l'image du film, signée. Une seule toile, pour la photo et pour chaque image de la vidéo
  var toileSignee = null, gc;
  function signer(x) { if (!toileSignee) { toileSignee = document.createElement('canvas'); gc = toileSignee.getContext('2d', { alpha: false }); } if (toileSignee.width !== C.width || toileSignee.height !== C.height) { toileSignee.width = C.width; toileSignee.height = C.height; } Signature.force = 0; Film.dessiner(x); gc.drawImage(C, 0, 0); Signature.petite(gc, toileSignee.width, toileSignee.height); return toileSignee; }
  function image(k) { var signee = signer(CH[k].photo); return new Promise(function (ok, non) { signee.toBlob(function (b) { b ? ok({ nom: BASE + CH[k].cle + '.png', data: b }) : non(new Error('image vide')); }, 'image/png'); }); }
  // les encodeurs des téléphones veulent la finesse d'un disque
  function pistePourLaVideo() { return Son.fabriquer().then(function (p) { var O = new (window.OfflineAudioContext || window.webkitOfflineAudioContext)(2, Math.ceil(p.duration * 44100), 44100), s = O.createBufferSource(); s.buffer = p; s.connect(O.destination); s.start(); return O.startRendering(); }); }
  async function video(de, a, debit, dire) {
    var M = await encoder(), ips = 30, dims = { width: 1080, height: 1920, bitrate: debit }, codec = null, mp4 = true;
    if (typeof VideoEncoder === 'undefined') throw new Error('Ce navigateur ne sait pas faire de vidéo.');
    if (await M.canEncodeVideo('avc', dims)) codec = 'avc'; else { mp4 = false; codec = await M.canEncodeVideo('vp9', dims) ? 'vp9' : await M.canEncodeVideo('vp8', dims) ? 'vp8' : null; } if (!codec) throw new Error('Ce navigateur ne sait pas faire de vidéo.');
    var out = new M.Output({ format: mp4 ? new M.Mp4OutputFormat({ fastStart: 'in-memory' }) : new M.WebMOutputFormat(), target: new M.BufferTarget() }), src = new M.CanvasSource(signer(de), { codec: codec, bitrate: debit }); out.addVideoTrack(src, { frameRate: ips });
    var ac = await M.canEncodeAudio('aac') && mp4 ? 'aac' : await M.canEncodeAudio('opus') ? 'opus' : null, as = null, ab = null;
    if (ac) { var p = await pistePourLaVideo(); as = new M.AudioBufferSource({ codec: ac, bitrate: 128000 }); out.addAudioTrack(as); var n0 = Math.floor(de * p.sampleRate), n = Math.floor((a - de) * p.sampleRate); ab = new AudioBuffer({ numberOfChannels: 2, length: n, sampleRate: p.sampleRate }); for (var c = 0; c < 2; c++) { var d = p.getChannelData(c).slice(n0, n0 + n), q = Math.min(8000, n >> 2); for (var i = 0; i < q; i++) { d[i] *= i / q; d[d.length - 1 - i] *= i / q; } ab.copyToChannel(d, c); } }
    await out.start(); if (as) { as.add(ab); as.close(); } var N = Math.round((a - de) * ips);
    for (var k = 0; k < N; k++) { if (stop) { await out.cancel(); throw new Error('arrêt'); } signer(de + k / ips); await src.add(k / ips, 1 / ips); if (k % 6 === 0) { dire(k / N); await new Promise(function (r) { setTimeout(r, 0); }); } }
    src.close(); await out.finalize(); return { nom: BASE + (a - de > 20 ? 'film' : CH[chapitre(de)].cle) + (mp4 ? '.mp4' : '.webm'), data: new Blob([out.target.buffer], { type: mp4 ? 'video/mp4' : 'video/webm' }) };
  }
  // le fichier part par l'app (`Annee.envoyerLeFichier` : la feuille de partage du téléphone, sinon un téléchargement), dans le toucher
  var DITS = { partage: 'C’est parti.', telechargement: 'Enregistré. Tu le trouves dans tes téléchargements.', a_envoyer: 'Touche encore une fois pour envoyer.', annule: 'Pas envoyé. Il est toujours là.', rien: 'Ça n’a pas marché.' };
  function envoyer(pour) { if (pret) versLApp('fichier', { nom: pret.nom, data: pret.data, pour: pour }); }
  $('envoyer').onclick = function () { envoyer('ami'); }; $('publier').onclick = function () { envoyer('tous'); }; $('copier').onclick = function () { versLApp('copier'); };
  function copie(ok) { $('copier').textContent = ok ? 'Lien copié' : 'Copie impossible'; setTimeout(function () { $('copier').textContent = 'Copier le lien'; }, 2500); }
  window.addEventListener('message', function (e) { var m = e.data; if (e.source !== window.parent || !m) return; if (m.film === 'envoye') $('fdit').textContent = (DITS[m.issue] || DITS.rien) + (m.sansInvitation ? ' L’invitation n’a pas pu se faire : c’est le lien général.' : ''); if (m.film === 'copie') copie(m.ok); if (m.film === 'arret') { stop = true; pause(); } });
  $('pimage').onclick = function () { rendre('image'); }; $('pclip').onclick = function () { rendre('clip'); }; $('pfilm').onclick = function () { rendre('film'); };
  $('ferme').onclick = fermer; $('bpart').onclick = $('fpart').onclick = ouvrir; $('revoir').onclick = function () { images = temps = 0; aller(0); };
  $('bson').onclick = function () { if (son) eteindre(); else allumer(); };

  // ── le départ ──
  function partir(avecSon) { lance = true; $('depart').hidden = true; $('barres').hidden = $('haut').hidden = false; t = 0; ici = -1; if (!avecSon) { eteindre(); lire(); return; }
    // l'image attend que le téléphone ouvre le son : les deux partent au même instant. Au-delà d'une seconde et demie, l'image part seule et le son la rejoint
    Promise.race([allumer(), new Promise(function (r) { setTimeout(r, 1500); })]).then(lire); }
  $('go').onclick = function () { partir(true); }; $('gomuet').onclick = function () { partir(false); };
  // la statue, quand la personne n'a rien dit : un toucher la choisit, « Lancer » s'en passe
  if ($('silhouette')) ['homme', 'femme'].forEach(function (x) { $(x).onclick = function () { $('silhouette').hidden = true; versLApp('silhouette', { sexe: x }); }; });
  C.addEventListener('webglcontextlost', function (e) { e.preventDefault(); repli('3D perdue'); });
  Promise.all(['800 20px "Barlow Condensed"', '600 20px "Barlow Condensed"', '500 20px Barlow', '600 20px Barlow'].map(function (f) { return document.fonts.load(f); })).then(function () { return Film.creer(C, function (p) { $('avance').firstElementChild.style.transform = 'scaleX(' + p + ')'; }); }).then(function () {
    tailler(); return eprouver(); }).then(function (assez) {
    if (!assez) { repli('lent'); return; } montrer(); $('avance').hidden = true; if ($('silhouette')) $('silhouette').hidden = false; $('dit').textContent = Math.round(Film.DUREE) + ' secondes. Touche à droite pour avancer, maintiens pour arrêter, glisse pour tourner autour.'; $('go').hidden = calme; $('gomuet').hidden = false; if (calme) { $('gomuet').textContent = 'Lancer'; $('gomuet').className = 'gros'; $('bson').hidden = true; } versLApp('pret', { ms: Math.round(vitesse), echelle: +echelle.toFixed(2), leger: leger });
    // la musique se fabrique avant le départ, jamais pendant le film : le bouton n'attend qu'elle
    if (!calme) { var go = $('go'), mot = go.textContent; go.disabled = true; go.textContent = 'La musique se prépare…'; Son.fabriquer().then(function () { go.disabled = false; go.textContent = mot; }, function () { go.hidden = true; }); }
  }).catch(function (e) { repli(String(e && e.message || e)); });
  // `entree` : où en était l'image quand le son a commencé (0 = ensemble), lu par le banc
  window.LecteurDuFilm = { video: video, signer: signer, etat: function () { return { t: t, joue: joue, lance: lance, ms: vitesse, echelle: echelle, leger: leger, entree: entree }; } };
})();
