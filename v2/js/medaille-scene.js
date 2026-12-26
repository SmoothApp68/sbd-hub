// v2/js/medaille-scene.js — la médaille en 3D, DANS son document à part (`medaille.js`, `iframe.srcdoc`) : three r160 et le kit d'or des bilans
// (`bilan-rendu.js`, lu sans rien y changer). Glisser la tourne, la toucher la retourne. ⚠️ La boucle s'arrête dès qu'elle est immobile.
(function () {
  'use strict';
  var T = window.THREE, K = window.THRendu;
  if (!T || !K) return;
  var RAYON = 0.46, EPAISSEUR = 0.075, CHAMP = 0.4, REPOS = -0.3, TOUR = 2 * Math.PI, RECUL = 2.15;

  // `faces` : [devant, derrière], chacune { couleur, relief } (des canevas gravés par l'app). `null` sans WebGL.
  function creer(faces, arriere) {
    var ren;
    try { ren = new T.WebGLRenderer({ antialias: true, alpha: true }); } catch (e) { return null; }
    var corps = document.body, st = corps.style, cv = ren.domElement;
    st.margin = '0';
    st.height = '100vh';
    st.overflow = 'hidden';
    st.touchAction = 'pan-y';
    st.cursor = 'grab';
    cv.style.width = cv.style.height = '100%';
    cv.style.display = 'block';
    corps.appendChild(cv);
    ren.setPixelRatio(Math.min(window.devicePixelRatio || 1, 2));
    K.reglerRenderer(ren, { exposition: 1.05 });
    var scene = new T.Scene(), cam = new T.PerspectiveCamera(30, 1, 0.1, 20), m = new T.Group();
    scene.environment = K.environnement(ren, { sombre: 0.88 });
    K.lumieres(scene, { ombres: false, taille: 1 });
    m.add(new T.Mesh(K.geoMedailleCorps(RAYON, EPAISSEUR, CHAMP, true), K.or({ rugosite: 0.22 })));
    var z = EPAISSEUR / 2 - Math.min(RAYON * 0.018, 0.015) + 0.0006;
    var texture = function (c) { var t = new T.CanvasTexture(c); t.anisotropy = 8; return t; };
    faces.forEach(function (f, k) {
      var q = new T.MeshPhysicalMaterial({ map: texture(f.couleur), bumpMap: texture(f.relief), bumpScale: 3, roughness: 0.32, metalness: 1,
        clearcoat: 0.4, clearcoatRoughness: 0.25, envMapIntensity: 1.5 });
      q.map.colorSpace = T.SRGBColorSpace;
      var a = new T.Mesh(new T.CircleGeometry(CHAMP, 96), q);
      a.position.z = k ? -z : z;
      a.rotation.y = k ? Math.PI : 0;
      m.add(a);
    });
    scene.add(m);

    var calme = window.matchMedia('(prefers-reduced-motion: reduce)').matches;
    var repos = REPOS + (arriere ? Math.PI : 0), y = calme ? repos : repos - 2.1, but = repos, v = 0, x0 = 0, depart = 0, tenu = false, tourne = false, fini = false;
    function peindre() { m.rotation.set(0.08, y, 0); ren.render(scene, cam); }
    function pas() {
      tourne = false;
      if (fini) return;
      if (but !== null) {
        var d = but - y;
        y += calme ? d : d * 0.14;
        if (Math.abs(d) < 0.004) { y = but; but = null; }
      } else if (!tenu) { y += v; v *= 0.95; }
      peindre();
      if (tenu || but !== null || Math.abs(v) > 0.0008) demander();
    }
    function demander() { if (!tourne && !fini) { tourne = true; window.requestAnimationFrame(pas); } }
    function tailler() {
      var w = corps.clientWidth, h = corps.clientHeight;
      if (!w || !h || fini) return;
      ren.setSize(w, h, false);
      cam.aspect = w / h;
      cam.position.z = w < h ? RECUL * h / w : RECUL;
      cam.updateProjectionMatrix();
      peindre();
    }
    function tourner() {
      v = 0;
      but = Math.cos(y) < 0 ? (Math.floor(y / TOUR) + 1) * TOUR + REPOS : Math.round(y / TOUR) * TOUR + Math.PI + REPOS;
      demander();
    }
    corps.addEventListener('pointerdown', function (e) { tenu = true; but = null; v = 0; x0 = depart = e.clientX; corps.setPointerCapture(e.pointerId); demander(); });
    corps.addEventListener('pointermove', function (e) { if (!tenu) return; v = (e.clientX - x0) * 0.011; y += v; x0 = e.clientX; });
    corps.addEventListener('pointerup', function (e) { if (!tenu) return; tenu = false; if (Math.abs(e.clientX - depart) < 8) tourner(); else if (calme) v = 0; });
    corps.addEventListener('pointercancel', function () { tenu = false; v = 0; });
    window.addEventListener('resize', tailler);
    tailler();
    demander();
    return { tourner: tourner, immobile: function () { return !tourne; },
      arreter: function () { fini = true; ren.dispose(); ren.forceContextLoss(); } };
  }
  window.THMedailleScene = { creer: creer };
})();
