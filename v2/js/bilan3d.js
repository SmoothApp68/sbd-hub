// v2/js/bilan3d.js — LA SÉQUENCE 3D DE « TON ANNÉE » (BILANS-V2 §8 et §9) : l'hôte.
//
// Chargé À LA DEMANDE par `annee.js` (jamais dans la coquille du service worker : un premier chargement manqué, hors ligne, retombe sur le
// lecteur 2D). Il ne calcule rien : il joue la liste d'écrans que `Annee.ecrans3D` lui donne, chacun `{ cle, donnees, image }`.
//
//   · « ouverture » : « 2026 » gravé dans une plaque d'acier brossé (un canevas 2D de l'hôte, 3,2 s, un toucher passe) ;
//   · les autres écrans : UN DOCUMENT PAR ÉCRAN, `iframe.srcdoc` bâti ici — des scripts EXTERNES (`/js/bilan-<ecran>.js`), une feuille de style
//     servie (`/bilan/<ecran>.css`), aucun style ni script en ligne (la CSP les refuse), three r160 chargé DANS le document (le `THREE` r128 de
//     `mouvement.js` n'est jamais touché). Un `srcdoc` n'est pas une navigation : ni `X-Frame-Options`, ni le service worker (`servirCoquille`)
//     ne le voient ; ses sous-ressources passent par `servirRessource` (cache à la demande).
//   · protocole `postMessage` (jamais d'autre canal) : hôte → écran `donnees` (au `load`), `jouer`, `arret` (l'écran revient à l'image 0),
//     `pause`, `reprendre`, `photo` ; écran → hôte `pret` (`sans3d`), `t`, `fin`, `photo`.
//   · toucher à droite = suivant, à gauche = précédent, appui long = pause ; barre de progression segmentée ; un écran qui ne répond plus est
//     repris à l'horloge (`SECOURS`) — AUCUN `await` sans issue : tout attend avec un délai.
//   · la photo d'un écran : l'hôte demande `photo` à l'écran affiché (son dernier plan), puis `opts.partager(image, fond)` compose l'image
//     1080 × 1920 (`Annee.partager`) : le fond 3D, le texte par-dessus.
(function (racine) {
  'use strict';
  var doc = racine.document;
  var DUREE_OUVERTURE = 3.2, SECOURS = 6, ATTENTE_MAX = 12, SILENCE_MAX = 5000, DELAI_PHOTO = 3000;
  // LA VIDÉO (16/12/2026, décision d'Aurélien : un clip par écran, jamais tout le bilan) : la durée PROPRE de l'écran (`d` de ses messages `t`) + ARRET_SUR_IMAGE
  // (17/12/2026 : l'écran va jusqu'au bout), au plus DUREE_CLIP_MAX ; 720 × 1280 (la moitié des points de la photo : un téléphone moyen tient 30
  // images/s) ; le texte est celui de l'écran, rendu par lui (`texte`), jamais refait.
  var DUREE_CLIP = 8, DUREE_CLIP_MAX = 12, ARRET_SUR_IMAGE = 1.2, FPS_CLIP = 30, LARGEUR_CLIP = 720, HAUTEUR_CLIP = 1280, DEBIT_CLIP = 4000000;
  // Une vidéo figée ne se partage pas (23/12/2026, mesures dans specs/deltas/2026-12-23-video-qui-se-fige.md) : ATTENTE_CLIP, la première image de l'écran 3D
  // n'arrive pas ; GEL_CLIP, plus aucune ne vient ; IMAGES_PAR_SECONDE_MIN, il en est venu trop peu (figée : 0 à 5 par clip ; lente mais regardable : 6 et plus).
  var ATTENTE_CLIP = 20000, GEL_CLIP = 4000, IMAGES_PAR_SECONDE_MIN = 0.75;
  var FORMATS_VIDEO = ['video/mp4;codecs=avc1.42E01E', 'video/mp4', 'video/webm;codecs=vp9', 'video/webm;codecs=vp8', 'video/webm'];
  function formatVideo() {
    var M = racine.MediaRecorder;
    if (!M || typeof M.isTypeSupported !== 'function' || !racine.HTMLCanvasElement || !racine.HTMLCanvasElement.prototype.captureStream) return null;
    for (var i = 0; i < FORMATS_VIDEO.length; i++) { try { if (M.isTypeSupported(FORMATS_VIDEO[i])) return FORMATS_VIDEO[i]; } catch (x) { /* suivant */ } }
    return null;
  }
  var BIBLIOTHEQUES = '/vendor/three-r160.min.js';
  // Les scripts de chaque document-écran, dans l'ordre : three r160, (le GLTFLoader pour les objets), `Modele` (les formateurs), le socle, le kit de rendu, l'écran.
  var SCRIPTS = {
    tonnes: [BIBLIOTHEQUES, '/vendor/GLTFLoader-r160.js', '/js/modele.js', '/js/bilan-socle.js', '/js/bilan-rendu.js', '/js/bilan-tonnes.js'],
    muscle: [BIBLIOTHEQUES, '/js/modele.js', '/js/bilan-socle.js', '/js/bilan-rendu.js', '/js/bilan-muscle.js'],
    avance: [BIBLIOTHEQUES, '/js/modele.js', '/js/bilan-socle.js', '/js/bilan-rendu.js', '/js/bilan-avance.js'],
    medailles: [BIBLIOTHEQUES, '/js/modele.js', '/js/bilan-socle.js', '/js/bilan-rendu.js', '/js/bilan-medailles.js'],
    charge: [BIBLIOTHEQUES, '/js/modele.js', '/js/bilan-socle.js', '/js/bilan-rendu.js', '/js/bilan-charge.js'],
    // Les écrans de texte, sans three ni WebGL (ils disent `pret` avec `sans3d`) : Winter Arc (12/12/2026), les reps enchaînées (23/12/2026).
    winter: ['/js/bilan-socle.js', '/js/bilan-texte.js'],
    reps: ['/js/bilan-socle.js', '/js/bilan-texte.js'],
    // « Ton corps » (17/12/2026) : le poids = la courbe en 3D ; les mensurations = la silhouette de l'appli (`THSilhouettes`), sans WebGL.
    poids: [BIBLIOTHEQUES, '/js/bilan-socle.js', '/js/bilan-rendu.js', '/js/bilan-poids.js'],
    mensurations: ['/js/bilan-socle.js', '/js/silhouettes.js', '/js/bilan-mensurations.js'],
    plaque: [BIBLIOTHEQUES, '/js/bilan-socle.js', '/js/bilan-plaque.js']
  };
  var FEUILLES = { winter: 'texte', reps: 'texte' };   // les autres : la feuille du nom de l'écran
  // Le document d'un écran : `lang`, `emb` (le cadre plein écran), sa feuille de style, ses scripts. Le corps est bâti par le script de l'écran.
  function documentDe(cle) {
    var h = '<!DOCTYPE html><html lang="fr" class="emb"><head><meta charset="utf-8">' +
      '<meta name="viewport" content="width=device-width,initial-scale=1,viewport-fit=cover">' +
      '<link rel="stylesheet" href="/bilan/' + (FEUILLES[cle] || cle) + '.css"></head><body>';
    (SCRIPTS[cle] || []).forEach(function (src) { h += '<script src="' + src + '"><\/script>'; });
    return h + '</body></html>';
  }
  function el(balise, classe, texte) {
    var n = doc.createElement(balise);
    if (classe) n.className = classe;
    if (texte !== undefined && texte !== null) n.textContent = String(texte);
    return n;
  }

  function ouvrir(hote, opts) {
    var sequence = opts.sequence, N = sequence.length;
    var reduce = racine.matchMedia ? racine.matchMedia('(prefers-reduced-motion: reduce)').matches : false;
    var AN = opts.annee;
    while (hote.firstChild) hote.removeChild(hote.firstChild);
    hote.hidden = false;
    var tel = el('div', 'tel');
    var bar = el('div', 'bar');
    tel.appendChild(bar);
    var ouv = el('div', 'ouv');
    var cv = el('canvas');
    cv.setAttribute('aria-label', AN);
    ouv.appendChild(cv);
    if (sequence[0] && sequence[0].cle === 'ouverture') {
      var phrase = el('div', 'phrase');
      phrase.textContent = sequence[0].donnees.phrase || '';
      ouv.appendChild(phrase);
    }
    tel.appendChild(ouv);
    var repos = el('div', 'repos', 'Chargement…');
    repos.hidden = true;
    tel.appendChild(repos);
    var zone = el('div', 'toucher');
    tel.appendChild(zone);
    var fermer = el('button', 'fermer', '×');
    fermer.type = 'button'; fermer.setAttribute('aria-label', 'Fermer');
    var bPartage = el('button', 'partage', 'Partager');
    bPartage.type = 'button'; bPartage.setAttribute('aria-label', 'Partager cet écran');
    tel.appendChild(fermer); tel.appendChild(bPartage);
    // Le choix sous « Partager » : Image (la photo) · Vidéo (un clip de l'écran affiché).
    var menu = el('div', 'menu-partage');
    var bImage = el('button', null, 'Image'), bVideo = el('button', null, 'Vidéo');
    bImage.type = 'button'; bVideo.type = 'button';
    menu.appendChild(bImage); menu.appendChild(bVideo); menu.hidden = true;
    tel.appendChild(menu);
    hote.appendChild(tel);

    var frames = [], pret = [], sans3d = [], bs = [], duree = [], photoAttendue = null, cadreAttendu = null, texteAttendu = null, arreterLeClip = null;
    sequence.forEach(function (e, k) {
      var i = el('i'), b = el('b');
      i.appendChild(b); bar.appendChild(i); bs.push(b);
      if (e.cle !== 'ouverture') {
        frames[k] = cadre(e, false);
        tel.insertBefore(frames[k], ouv);
      }
    });
    // Le cadre d'un écran, avec ou sans son document. Un cadre ne se renavigue JAMAIS : chaque navigation d'un cadre déjà chargé ajoute une page à
    // l'historique du téléphone, et la touche retour ne fait alors plus rien (24/12/2026, L36). On en pose un neuf à sa place (`remplacer`).
    function cadre(e, plein) {
      var f = el('iframe');
      f.title = e.cle; f.setAttribute('aria-hidden', 'true'); f.tabIndex = -1;
      if (plein) {
        f.setAttribute('srcdoc', documentDe(e.cle));
        f.addEventListener('load', function () {
          if (!f.contentWindow) return;
          try { f.contentWindow.postMessage({ bilan: 'donnees', ecran: e.cle, donnees: e.donnees }, '*'); } catch (x) { /* l'écran est parti */ }
        });
      }
      return f;
    }
    function remplacer(n, plein) { var f = cadre(sequence[n], plein); f.className = frames[n].className; tel.replaceChild(f, frames[n]); frames[n] = f; }
    var porteur = opts.porteur(bPartage, 'Partager');
    var cur = -1, prog = 0, paused = false, attend = false, horloge = false, tEcran = 0, dernierT = 0, fini = false, ferme = false, raf = null, partageEnCours = false;
    function dire(n, m, plus) { var f = frames[n]; if (f && f.contentWindow) { var o = { bilan: m }; if (plus) for (var k in plus) o[k] = plus[k]; try { f.contentWindow.postMessage(o, '*'); } catch (x) { /* l'écran est parti */ } } }
    function charger(n) { if (n >= 0 && n < N && frames[n] && !frames[n].getAttribute('srcdoc')) remplacer(n, true); }
    function liberer(n) {   // un contexte WebGL libéré en quittant un écran lointain : un cadre vide prend sa place
      var f = frames[n];
      if (f && f.getAttribute('srcdoc') && Math.abs(n - cur) > 2) { remplacer(n, false); pret[n] = false; sans3d[n] = false; }
    }
    function aller(n) {
      if (arreterLeClip) arreterLeClip(true);   // on quitte l'écran qu'on filme : le clip s'abandonne, il ne se partage pas
      n = Math.max(0, Math.min(N - 1, n));
      if (n !== cur) porteur.oublier();   // un fichier en attente, un mot du bouton : ceux de l'écran QUITTÉ. Le même écran qui repart après un partage les garde.
      if (cur >= 0 && frames[cur]) { if (n !== cur) dire(cur, 'arret'); frames[cur].classList.remove('on'); }   // le même écran qui repart : « jouer » suffit, « arret » construirait la scène pour rien
      cur = n; prog = 0; tEcran = 0; paused = false; fini = false;
      tel.classList.remove('hold');
      charger(n); charger(n + 1); charger(n + 2);
      for (var j = 0; j < N; j++) liberer(j);
      var ou = sequence[n].cle === 'ouverture';
      ouv.classList.toggle('on', ou);
      bPartage.hidden = false; menu.hidden = true;
      if (ou) { attend = false; horloge = true; repos.hidden = true; }
      else {
        frames[n].classList.add('on');
        horloge = reduce || !!sans3d[n]; attend = !pret[n] && !horloge; repos.hidden = !attend;
        if (pret[n] && !horloge) dire(n, 'jouer');
        dernierT = racine.performance.now();
      }
      hote.dataset.ecran = sequence[n].cle;
      hote.dataset.periode = opts.annee;
      barres();
    }
    function suivant() { if (cur < N - 1) aller(cur + 1); }
    function precedent() { aller(cur > 0 ? cur - 1 : 0); }
    function barres() { bs.forEach(function (b, j) { b.style.width = (j < cur ? 100 : j > cur ? 0 : Math.max(0, Math.min(1, prog)) * 100) + '%'; }); }
    function indice(src) { for (var j = 0; j < N; j++) if (frames[j] && frames[j].contentWindow === src) return j; return -1; }
    function surMessage(e) {
      var d = e.data || {};
      if (!d.bilan) return;
      var n = indice(e.source);
      if (n < 0) return;
      if (d.bilan === 'cadre') { if (cadreAttendu && cadreAttendu.n === n) cadreAttendu.recu(d); else if (d.bmp && d.bmp.close) d.bmp.close(); return; }
      if (d.bilan === 'texte') { if (texteAttendu && texteAttendu.n === n) texteAttendu.recu(d); else if (d.bmp && d.bmp.close) d.bmp.close(); return; }
      if (d.bilan === 'photo') { if (photoAttendue && photoAttendue.n === n) photoAttendue.ok(d); return; }
      if (d.bilan === 'pret') {
        pret[n] = true; if (d.sans3d) sans3d[n] = true;
        if (n === cur && attend) {
          attend = false; repos.hidden = true;
          if (sans3d[n] || reduce) horloge = true; else { dire(n, 'jouer'); dernierT = racine.performance.now(); }
        }
      } else if (n === cur && !horloge) {
        if (d.bilan === 't' && d.d > 0) { duree[n] = d.d; prog = d.t / d.d; dernierT = racine.performance.now(); }
        else if (d.bilan === 'fin' && !paused) { prog = 1; fini = true; if (cur < N - 1) suivant(); }
      }
    }
    racine.addEventListener('message', surMessage);

    // ── ouverture : « 2026 » gravé dans une plaque d'acier brossé, reflet qui la traverse (sans 3D) ──
    var g = cv.getContext('2d');
    /* ---------- ouverture : « 2026 » gravé dans une plaque d'acier brossé, reflet qui la traverse, sans 3D ---------- */
    var grain=null,grav=null,gw=0,gh=0,PL=null;
    function graine(a){var x=Math.sin(a*127.1+311.7)*43758.5453;return x-Math.floor(x);}
    function rr(c,x,y,w,h,r){c.beginPath();c.moveTo(x+r,y);c.lineTo(x+w-r,y);c.quadraticCurveTo(x+w,y,x+w,y+r);c.lineTo(x+w,y+h-r);c.quadraticCurveTo(x+w,y+h,x+w-r,y+h);
      c.lineTo(x+r,y+h);c.quadraticCurveTo(x,y+h,x,y+h-r);c.lineTo(x,y+r);c.quadraticCurveTo(x,y,x+r,y);c.closePath();}
    function calque(){var c=document.createElement('canvas');c.width=gw;c.height=gh;return c;}
    function preparer(){
      var r=tel.getBoundingClientRect(),dpr=Math.min(window.devicePixelRatio||1,2);
      cv.width=Math.round(r.width*dpr);cv.height=Math.round(r.height*dpr);gw=cv.width;gh=cv.height;
      var pw=gw*0.88,ph=gw*0.5,px=(gw-pw)/2,py=gh*0.47-ph/2,rad=gw*0.04,u=dpr;PL={x:px,y:py,w:pw,h:ph,r:rad};
      /* la plaque : dégradé métallique, stries de brossage très fines, biseau */
      var m=calque(),x=m.getContext('2d'),q;
      x.save();x.shadowColor='rgba(0,0,0,.6)';x.shadowBlur=gw*0.06;x.shadowOffsetY=gw*0.025;x.fillStyle='#2b3036';rr(x,px,py,pw,ph,rad);x.fill();x.restore();
      var lg=x.createLinearGradient(px,py,px+pw*0.45,py+ph);
      lg.addColorStop(0,'#59606a');lg.addColorStop(0.2,'#8a919a');lg.addColorStop(0.38,'#3c4249');lg.addColorStop(0.58,'#6a7179');lg.addColorStop(0.8,'#30353b');lg.addColorStop(1,'#464c53');
      x.fillStyle=lg;rr(x,px,py,pw,ph,rad);x.fill();
      x.save();rr(x,px,py,pw,ph,rad);x.clip();
      for(q=0;q<ph;q+=u){var a=graine(q*0.37);x.fillStyle=a>0.5?'rgba(255,255,255,'+(0.025+0.035*a).toFixed(3)+')':'rgba(0,0,0,'+(0.04*(1-a)+0.01).toFixed(3)+')';x.fillRect(px,py+q,pw,u);}
      var vg=x.createRadialGradient(gw/2,py+ph*0.5,pw*0.2,gw/2,py+ph*0.5,pw*0.62);vg.addColorStop(0,'rgba(0,0,0,0)');vg.addColorStop(1,'rgba(0,0,0,.35)');x.fillStyle=vg;x.fillRect(px,py,pw,ph);
      x.restore();
      var bg=x.createLinearGradient(0,py,0,py+ph);bg.addColorStop(0,'rgba(255,255,255,.42)');bg.addColorStop(0.5,'rgba(255,255,255,.08)');bg.addColorStop(1,'rgba(0,0,0,.55)');
      x.lineWidth=1.6*u;x.strokeStyle=bg;rr(x,px+u,py+u,pw-2*u,ph-2*u,rad);x.stroke();
      grain=m;
      /* la gravure : creux sombre, lèvre basse éclairée, ombre intérieure en haut */
      var fs=Math.round(gw*0.36),T=AN,cx=gw/2,cy=py+ph*0.53;
      var e=calque(),y=e.getContext('2d');
      function txt(c,dx,dy){c.font='800 '+fs+'px Archivo,system-ui,sans-serif';if('fontStretch' in c)try{c.fontStretch='condensed';}catch(_){}
        c.textAlign='center';c.textBaseline='middle';c.fillText(T,cx+dx,cy+dy);}
      var tw=(y.font='800 '+fs+'px Archivo,system-ui,sans-serif',y.measureText(T).width);if(tw>pw*0.8)fs=Math.round(fs*pw*0.8/tw);
      y.fillStyle='rgba(255,255,255,.45)';txt(y,0,2.2*u);
      var cg=y.createLinearGradient(0,cy-fs*0.4,0,cy+fs*0.4);cg.addColorStop(0,'#06080a');cg.addColorStop(1,'#242a31');y.fillStyle=cg;txt(y,0,0);
      var s2=calque(),z=s2.getContext('2d');z.fillStyle='rgba(0,0,0,.85)';z.fillRect(0,0,gw,gh);z.globalCompositeOperation='destination-out';
      z.shadowColor='#000';z.shadowBlur=5*u;z.shadowOffsetX=gw*3;z.fillStyle='#000';z.font='800 '+fs+'px Archivo,system-ui,sans-serif';
      if('fontStretch' in z)try{z.fontStretch='condensed';}catch(_){}
      z.textAlign='center';z.textBaseline='middle';z.fillText(T,cx-gw*3,cy+5*u);
      z.shadowColor='transparent';z.globalCompositeOperation='destination-in';z.fillStyle='#000';z.fillText(T,cx,cy);
      y.drawImage(s2,0,0);grav=e;
    }
    function dessinerCraie(t){
      if(!grain||gw!==Math.round(tel.getBoundingClientRect().width*Math.min(window.devicePixelRatio||1,2)))preparer();
      g.clearRect(0,0,gw,gh);
      var ap=reduce?1:clamp01(t/0.3),gr=reduce?1:clamp01((t-0.2)/0.5),k=reduce?0.5:clamp01((t-0.3)/1.1),ek=k*k*(3-2*k);
      var sc=reduce?1:1.025-0.025*(1-Math.pow(1-clamp01(t/0.6),3));
      g.save();g.translate(gw/2,gh*0.47);g.scale(sc,sc);g.translate(-gw/2,-gh*0.47);
      g.globalAlpha=ap;g.drawImage(grain,0,0);g.globalAlpha=ap*gr;g.drawImage(grav,0,0);g.globalAlpha=ap;
      /* reflet : bande lumineuse oblique qui traverse la plaque, plus vive que sur le fond dans la gravure */
      g.save();rr(g,PL.x,PL.y,PL.w,PL.h,PL.r);g.clip();
      var cx=PL.x-PL.w*0.25+PL.w*1.5*ek,hw=PL.w*0.16,gl=g.createLinearGradient(cx-hw,PL.y,cx+hw,PL.y+PL.h*0.55);
      gl.addColorStop(0,'rgba(255,255,255,0)');gl.addColorStop(0.5,'rgba(255,255,255,.34)');gl.addColorStop(1,'rgba(255,255,255,0)');
      g.fillStyle=gl;g.fillRect(PL.x,PL.y,PL.w,PL.h);g.restore();
      g.restore();
    }
    function clamp01(v){return Math.max(0,Math.min(1,v));}

    var avant = racine.performance.now();
    function boucle(now) {
      if (ferme) return;
      var dt = Math.min(0.1, (now - avant) / 1000); avant = now;
      if (!paused && !fini) {
        if (sequence[cur].cle === 'ouverture') {
          tEcran += dt; prog = tEcran / DUREE_OUVERTURE;
          dessinerCraie(Math.min(tEcran / 1.7, DUREE_OUVERTURE));
          if (tEcran >= DUREE_OUVERTURE) suivant();
        } else if (horloge) {
          tEcran += dt; prog = tEcran / (reduce ? 5 : SECOURS);
          if (prog >= 1) { prog = 1; if (cur < N - 1) suivant(); else fini = true; }
        } else if (attend) {
          tEcran += dt;
          if (tEcran > ATTENTE_MAX) { attend = false; horloge = true; tEcran = 0; repos.hidden = true; }
        } else if (now - dernierT > SILENCE_MAX) { horloge = true; tEcran = prog * SECOURS; }   // l'écran ne répond plus : l'horloge reprend
      }
      barres();
      raf = racine.requestAnimationFrame(boucle);
    }

    // ── toucher : droite = suivant, gauche = précédent, appui long = pause ──
    var minut = null, long = false, sx = 0, bouge = false;
    // L'écran repart, sauf si un partage ou le menu « Image / Vidéo » le retient encore : UNE fonction pour l'appui long et pour le menu.
    function relacher() {
      long = false; tel.classList.remove('hold');
      paused = partageEnCours || porteur.enAttente() || !menu.hidden;
      if (menu.hidden && frames[cur]) dire(cur, 'reprendre');
      dernierT = racine.performance.now();
    }
    zone.addEventListener('pointerdown', function (e) {
      long = false; bouge = false; sx = e.clientX;
      minut = setTimeout(function () { long = true; paused = true; tel.classList.add('hold'); if (frames[cur]) dire(cur, 'pause'); }, 260);
    });
    zone.addEventListener('pointermove', function (e) { if (Math.abs(e.clientX - sx) > 12) bouge = true; });
    zone.addEventListener('pointerup', function (e) {
      clearTimeout(minut);
      if (long) { relacher(); return; }
      if (bouge) return;
      var r = tel.getBoundingClientRect();
      if (e.clientX - r.left < r.width * 0.35) precedent(); else suivant();
    });
    zone.addEventListener('pointercancel', function () { clearTimeout(minut); if (long) relacher(); });
    zone.addEventListener('contextmenu', function (e) { e.preventDefault(); });
    function clavier(e) {
      if (e.key === 'ArrowRight') suivant();
      if (e.key === 'ArrowLeft') precedent();
      if (e.key === 'Escape') sortir();
    }
    doc.addEventListener('keydown', clavier);

    // ── la photo de l'écran affiché : son dernier plan (l'écran le rend), puis l'image 1080 × 1920 ──
    function photoDe(n) {
      var e = sequence[n];
      if (e.cle === 'ouverture') {
        var r = tel.getBoundingClientRect(), png = null;
        dessinerCraie(DUREE_OUVERTURE);
        try { png = cv.toDataURL('image/png'); } catch (x) { png = null; }
        return Promise.resolve({ png: png, w: r.width, h: r.height, x: 0, y: 0, cw: r.width, ch: r.height });
      }
      return new Promise(function (ok) {
        var minuteur = setTimeout(function () { photoAttendue = null; ok(null); }, DELAI_PHOTO);
        photoAttendue = { n: n, ok: function (d) { clearTimeout(minuteur); photoAttendue = null; ok(d && d.png ? d : null); } };
        dire(n, 'photo');
      });
    }
    function photoPartagee() {
      menu.hidden = true;
      if (partageEnCours) return;
      partageEnCours = true; paused = true;
      var n = cur;
      conduire(n, function () {
        return photoDe(n).then(function (fond) { return ferme ? null : opts.partager(sequence[n].image, fond); });   // fermé entre-temps : rien ne part
      });
    }
    // Un partage, du premier toucher à la suite : tant que le fichier attend un toucher, l'écran reste sur son dernier plan ; ensuite il repart de son
    // image 0 (la photo et le clip l'ont posé sur son dernier plan), sauf si la personne est déjà ailleurs.
    function conduire(n, faire, mots) {
      return porteur.lancer(faire, mots).then(function () {
        partageEnCours = false;
        if (ferme) return;
        if (cur !== n) { porteur.oublier(); return; }
        paused = porteur.enAttente();
        if (!paused && frames[n]) aller(n);
      });
    }
    // Le clip : l'écran rejoue depuis son image 0 ; à chaque image de l'hôte, UN cadre 3D est demandé à l'écran (`cadre`, transféré), posé sous le
    // texte rendu par l’écran lui-même (`texte`), le tout enregistré (MediaRecorder sur un canevas `captureStream`). Rien ne s'écrit en base.
    function peutFilmer(n) {
      return !!(opts.poserLeFond && opts.partagerVideo && frames[n] && sequence[n].cle !== 'ouverture' && pret[n] && !sans3d[n] && !reduce && formatVideo());
    }
    function clipPartage() {
      menu.hidden = true;
      if (partageEnCours) return;
      var n = cur, e = sequence[n], mime = formatVideo();
      var dureeClip = Math.min(DUREE_CLIP_MAX, (duree[n] > 0 ? duree[n] : DUREE_CLIP) + ARRET_SUR_IMAGE);
      partageEnCours = true;
      conduire(n, function () {
        return filmer(n, mime, dureeClip).then(function (blob) { return blob === ABANDON ? { issue: 'annule' } : blob ? opts.partagerVideo(e.image, blob) : { issue: 'rien' }; });
      }, opts.motsVideo);
    }
    var ABANDON = {};
    // Filmer l'écran `n` : une promesse du `Blob`, de `null` (l'appareil n'y arrive pas), ou d'`ABANDON` (la personne a quitté l'écran ou le bilan).
    function filmer(n, mime, dureeClip) { return new Promise(function (rendre) {
      var abandon = false;
      var fin = function (blob) { arreterLeClip = null; cadreAttendu = null; texteAttendu = null; rendre(abandon ? ABANDON : blob); };
      var c = doc.createElement('canvas'); c.width = LARGEUR_CLIP; c.height = HAUTEUR_CLIP;
      var ctx = c.getContext('2d'), rec, morceaux = [], dernier = null, texte = null, t0 = null, enAttente = false, fini = false, rafClip = null, veille = null;
      try { rec = new racine.MediaRecorder(c.captureStream(FPS_CLIP), { mimeType: mime, videoBitsPerSecond: DEBIT_CLIP }); } catch (x) { return fin(null); }
      var fermerBmp = function (o) { if (o && o.bmp && o.bmp.close) { try { o.bmp.close(); } catch (x) { /* déjà libéré */ } } };
      var liberer = function () { fermerBmp(dernier); dernier = null; fermerBmp(texte); texte = null; };
      rec.ondataavailable = function (ev) { if (ev.data && ev.data.size) morceaux.push(ev.data); };
      rec.onstop = function () { liberer(); fin(!fige && morceaux.length ? new Blob(morceaux, { type: mime.split(';')[0] }) : null); };
      var arreter = function (quitte) { if (fini) return; fini = true; abandon = quitte === true; clearTimeout(veille); racine.cancelAnimationFrame(rafClip); dire(n, 'texteFin');
        if (rec.state === 'inactive') { liberer(); fin(null); return; }   // rien n'a été enregistré : `stop()` ne préviendrait personne
        try { rec.stop(); } catch (x) { liberer(); fin(null); } };
      // LA VEILLE : une seule garde, réarmée à chaque image reçue. Elle sonne : l'appareil est figé, le clip s'arrête et ne se partage pas.
      var fige = false, images = 0, veiller = function (ms) { clearTimeout(veille); veille = setTimeout(function () { fige = true; arreter(); }, ms); };
      cadreAttendu = { n: n, recu: function (d) { enAttente = false; fermerBmp(dernier); dernier = d; if (fini) return; veiller(GEL_CLIP); if (t0 === null) commencer(); else images++; } };
      texteAttendu = { n: n, recu: function (d) { fermerBmp(texte); texte = d.bmp ? d : null; } };
      aller(n); dire(n, 'pause'); paused = true; arreterLeClip = arreter;   // l'écran repart de son image 0 et y attend ; l'hôte ne passe pas au suivant pendant le clip
      // La première image se demande AVANT d'enregistrer : l'écran qui repart reconstruit sa scène (1,5 s sur un ordinateur), et le clip commençait sans la 3D.
      veiller(ATTENTE_CLIP); enAttente = true; dire(n, 'cadre');
      var commencer = function () {
        // Une image reçue n'est pas une image dessinée : la carte graphique la prépare encore (jusqu'à 9 s relevées sur une machine sans carte). Lire un point
        // attend qu'elle le soit ; sinon l'enregistreur part devant une page figée et ne rend rien.
        opts.poserLeFond(ctx, LARGEUR_CLIP, HAUTEUR_CLIP, dernier, null); ctx.getImageData(0, 0, 1, 1); veiller(GEL_CLIP);
        dire(n, 'reprendre');   // jamais « jouer » : il reconstruirait la scène pendant l'enregistrement
        // l'échelle du texte : celle de l'image posée (l'écran entier tient dans la hauteur), pour qu'il reste net
        var f = frames[n], lg = f ? f.getBoundingClientRect() : null;
        dire(n, 'texteDebut', { echelle: lg && lg.width && lg.height ? Math.min(3, Math.min(LARGEUR_CLIP / lg.width, HAUTEUR_CLIP / lg.height)) : 1.5 });
        t0 = racine.performance.now();
        try { rec.start(); } catch (x) { arreter(); return; }
        rafClip = racine.requestAnimationFrame(image);
      };
      var image = function () {
        if (fini) return;
        if (ferme) { arreter(true); return; }
        if (!enAttente) { enAttente = true; dire(n, 'cadre'); }
        opts.poserLeFond(ctx, LARGEUR_CLIP, HAUTEUR_CLIP, dernier, texte ? texte.bmp : null);
        if ((racine.performance.now() - t0) / 1000 >= dureeClip) { fige = images < Math.floor(dureeClip * IMAGES_PAR_SECONDE_MIN); arreter(); return; }
        rafClip = racine.requestAnimationFrame(image);
      };
    }); }
    // F18 (23/12/2026) — un bouton agit sur « click », jamais au relâchement du doigt : le bilan fermé au `pointerup`, le clic qui suit tombait sur la page dessous.
    bPartage.addEventListener('click', function () {
      if (partageEnCours) return;
      if (porteur.enAttente()) { partageEnCours = true; conduire(cur); return; }   // « Vidéo prête : envoyer » : la feuille s'ouvre dans CE toucher
      if (!peutFilmer(cur)) { photoPartagee(); return; }   // sans vidéo possible, la photo d'avant, directement
      // Le choix Image / Vidéo. L'écran ATTEND la réponse : il passait au suivant en refermant le menu, parfois sous le doigt.
      menu.hidden = !menu.hidden;
      if (menu.hidden) { relacher(); return; }
      paused = true; dire(cur, 'pause');
    });
    bImage.addEventListener('click', photoPartagee);
    bVideo.addEventListener('click', clipPartage);
    fermer.addEventListener('click', function () { sortir(); });

    function sortir(ailleurs) {
      if (ferme) return;
      ferme = true;
      if (arreterLeClip) arreterLeClip(true);
      if (raf) racine.cancelAnimationFrame(raf);
      racine.removeEventListener('message', surMessage);
      doc.removeEventListener('keydown', clavier);
      clearTimeout(minut);
      hote.hidden = true;
      while (hote.firstChild) hote.removeChild(hote.firstChild);   // les contextes WebGL partent avec leurs cadres
      if (opts.surFermer) opts.surFermer(ailleurs);
    }

    // ── départ : la plaque d'ouverture (ou le premier écran) dès les polices, l'horloge ensuite ──
    var go = function () { if (ferme) return; aller(opts.depart || 0); avant = racine.performance.now(); raf = racine.requestAnimationFrame(boucle); };
    if (doc.fonts && doc.fonts.load) Promise.race([doc.fonts.load('800 100px Archivo'), new Promise(function (r) { setTimeout(r, 1500); })]).then(go, go); else go();
    return { fermer: sortir, aller: aller, partages: [], suivant: suivant, precedent: precedent,
             etat: function () { return { cur: cur, prog: prog, pret: pret.slice(), attend: attend, horloge: horloge, paused: paused }; } };
  }

  var api = { ouvrir: ouvrir, documentDe: documentDe, SCRIPTS: SCRIPTS };
  racine.THBilan3D = api;
  if (typeof module !== 'undefined' && module.exports) module.exports = api;
})(typeof self !== 'undefined' ? self : globalThis);
