/* THRendu — kit commun de rendu « pub produit » pour les écrans du bilan (three r160, script classique).
   Renderer (sRGB, ACES, exposition), environnement PMREM (RoomEnvironment de three@0.160.0, adapté), lumières de studio,
   ombres douces et ombres de contact, matériaux (chrome, acier moleté, caoutchouc bumper, fonte peinte, or),
   géométries aux vraies cotes (barre olympique, disques, collier, haltère, plaque de pile de machine).
   Unités : le mètre. Les disques sont tournés autour de l'axe Y (faces à ±Y), comme LatheGeometry. */
(function(){
'use strict';
if (typeof THREE === 'undefined') return;
var T = THREE, R = {};

/* ---------- renderer ---------- */
R.reglerRenderer = function(renderer, o){
  o = o || {};
  renderer.outputColorSpace = T.SRGBColorSpace;
  renderer.toneMapping = o.agx && T.AgXToneMapping ? T.AgXToneMapping : T.ACESFilmicToneMapping;
  renderer.toneMappingExposure = o.exposition != null ? o.exposition : 1.15;
  renderer.shadowMap.enabled = true;
  renderer.shadowMap.type = T.PCFSoftShadowMap;
  return renderer;
};

/* ---------- environnement : RoomEnvironment (three@0.160.0, examples/jsm/environments) en script classique ---------- */
/* sombre : 0 = pièce grise d'origine, 1 = studio noir (seules les sources éclairent) ; neons : filets fins pour le chrome */
function RoomEnvironment(renderer, o){
  o = o || {};
  var scene = new T.Scene();
  var geometry = new T.BoxGeometry(); geometry.deleteAttribute('uv');
  var roomMaterial = new T.MeshStandardMaterial({side:T.BackSide});
  var boxMaterial = new T.MeshStandardMaterial();
  var k = 1 - 0.85*(o.sombre != null ? o.sombre : 0.6);
  roomMaterial.color.setScalar(k); boxMaterial.color.setScalar(k);
  var intensity = 5;
  if (renderer && renderer._useLegacyLights === false) intensity = 900;
  var mainLight = new T.PointLight(0xffffff, intensity, 28, 2); mainLight.position.set(0.418, 16.199, 0.300); scene.add(mainLight);
  function boite(mat, p, r, s){ var m = new T.Mesh(geometry, mat); m.position.set(p[0],p[1],p[2]); if (r) m.rotation.set(0,r,0); m.scale.set(s[0],s[1],s[2]); scene.add(m); return m; }
  boite(roomMaterial, [-0.757,13.219,0.717], 0, [31.713,28.305,28.591]);
  boite(boxMaterial, [-10.906,2.009,1.846], -0.195, [2.328,7.905,4.651]);
  boite(boxMaterial, [-5.607,-0.754,-0.758], 0.994, [1.970,1.534,3.955]);
  boite(boxMaterial, [6.167,0.857,7.803], 0.561, [3.927,6.285,3.687]);
  boite(boxMaterial, [-2.017,0.018,6.124], 0.333, [2.002,4.566,2.064]);
  boite(boxMaterial, [2.291,-0.756,-2.621], -0.286, [1.546,1.552,1.496]);
  boite(boxMaterial, [-2.193,-0.369,-5.547], 0.516, [3.875,3.487,2.986]);
  function aire(i, col){ var m = new T.MeshBasicMaterial(); m.color.set(col || 0xffffff).multiplyScalar(i); return m; }
  var chaud = o.chaud || 0xfff1e0, froid = o.froid || 0xdfe9ff;
  boite(aire(50, chaud), [-16.116,14.37,8.208], 0, [0.1,2.428,2.739]);
  boite(aire(50, chaud), [-16.109,18.021,-8.207], 0, [0.1,2.425,2.751]);
  boite(aire(17, froid), [14.904,12.198,-1.832], 0, [0.15,4.265,6.331]);
  boite(aire(43), [-0.462,8.89,14.520], 0, [4.38,5.441,0.088]);
  boite(aire(20, froid), [3.235,11.486,-12.541], 0, [2.5,2.0,0.1]);
  boite(aire(100), [0,20,0], 0, [1.0,0.1,1.0]);
  /* néons longs et fins : ils tracent les filets de lumière le long des pièces chromées */
  if (o.neons !== false){
    [[-6,9,7,0.35,30],[7,6,9,0.3,24],[0,14,-6,0.25,18],[-12,3,-3,0.3,14]].forEach(function(n){
      var m = new T.Mesh(geometry, aire(n[4], n[0] < 0 ? chaud : froid)); m.position.set(n[0],n[1],n[2]); m.scale.set(26, n[3], n[3]); scene.add(m);
    });
  }
  scene.dispose = function(){ var s = new Set(); scene.traverse(function(x){ if (x.isMesh){ s.add(x.geometry); s.add(x.material); } }); s.forEach(function(r){ r.dispose(); }); };
  return scene;
}
R.RoomEnvironment = RoomEnvironment;
var envCache = {};
R.environnement = function(renderer, o){
  o = o || {};
  var cle = JSON.stringify(o);
  if (envCache[cle]) return envCache[cle];
  var pm = new T.PMREMGenerator(renderer), room = RoomEnvironment(renderer, o);
  var tex = pm.fromScene(room, o.flou != null ? o.flou : 0.035).texture;
  room.dispose(); pm.dispose();
  envCache[cle] = tex; return tex;
};
R.oublierEnvironnement = function(){ envCache = {}; };

/* ---------- lumières de studio : clé chaude douce (ombres), contre-jour froid rasant, très peu d'ambiante ---------- */
R.lumieres = function(scene, o){
  o = o || {};
  var c = o.cible || new T.Vector3(0,0,0), taille = o.taille || 2, f = o.force != null ? o.force : 1;
  var cle = new T.DirectionalLight(0xffe7cc, 2.4*f);
  var d = o.cle || [2.5, 5, 3.5];
  cle.position.set(c.x+d[0], c.y+d[1], c.z+d[2]); cle.target.position.copy(c);
  if (o.ombres !== false){
    cle.castShadow = true; cle.shadow.mapSize.set(2048, 2048);
    var sc = cle.shadow.camera; sc.left = sc.bottom = -taille; sc.right = sc.top = taille; sc.near = 0.1; sc.far = 30;
    cle.shadow.bias = -0.0008; cle.shadow.normalBias = 0.03; cle.shadow.radius = 3;
  }
  scene.add(cle); scene.add(cle.target);
  var r = o.contre || [-3.5, 2.5, -4];
  var contre = new T.DirectionalLight(0xbcd2ff, 2.6*f); contre.position.set(c.x+r[0], c.y+r[1], c.z+r[2]); contre.target.position.copy(c); scene.add(contre); scene.add(contre.target);
  var lis = new T.DirectionalLight(0xffffff, 1.2*f); lis.position.set(c.x+4, c.y+1.5, c.z-2.5); lis.target.position.copy(c); scene.add(lis); scene.add(lis.target);
  var amb = new T.HemisphereLight(0x9aa6b4, 0x0d0f12, 0.35*f); scene.add(amb);
  return {cle:cle, contre:contre, liseret:lis, ambiante:amb};
};

/* ---------- ombres : récepteur d'ombre portée + ombre de contact (dégradé radial) ---------- */
function texRadiale(stops, n){
  n = n || 256; var cv = document.createElement('canvas'); cv.width = cv.height = n; var x = cv.getContext('2d');
  var g = x.createRadialGradient(n/2,n/2,0,n/2,n/2,n/2); stops.forEach(function(s){ g.addColorStop(s[0], s[1]); });
  x.fillStyle = g; x.fillRect(0,0,n,n); return new T.CanvasTexture(cv);
}
var texContact = null;
R.ombreContact = function(scene, w, d, x, y, z, force){
  if (!texContact) texContact = texRadiale([[0,'#fff'],[0.35,'#9a9a9a'],[0.7,'#2a2a2a'],[1,'#000']]);
  var m = new T.Mesh(new T.PlaneGeometry(w, d), new T.MeshBasicMaterial({color:0x000000, transparent:true, opacity:force != null ? force : 0.6,
    depthWrite:false, toneMapped:false, alphaMap:texContact, polygonOffset:true, polygonOffsetFactor:-1}));
  m.rotation.x = -Math.PI/2; m.position.set(x, y, z); m.renderOrder = 1; scene.add(m); return m;
};
R.recepteurOmbre = function(scene, y, taille, force){
  var m = new T.Mesh(new T.PlaneGeometry(taille || 20, taille || 20), new T.ShadowMaterial({opacity:force != null ? force : 0.45}));
  m.rotation.x = -Math.PI/2; m.position.y = y || 0; m.receiveShadow = true; scene.add(m); return m;
};
/* sol sombre qui se perd dans le noir (studio) */
R.solStudio = function(scene, y, w, d, couleur){
  var m = new T.Mesh(new T.PlaneGeometry(w || 8, d || 5), new T.MeshBasicMaterial({color:couleur || 0x1c2127, transparent:true, depthWrite:false, toneMapped:false,
    alphaMap:texRadiale([[0,'#fff'],[0.35,'#9a9a9a'],[0.7,'#2a2a2a'],[1,'#000']], 512)}));
  m.rotation.x = -Math.PI/2; m.position.y = (y || 0) - 0.001; scene.add(m); return m;
};

/* ---------- textures procédurales (normalMap, rugosité) ---------- */
function canvas(n){ var c = document.createElement('canvas'); c.width = c.height = n; return c; }
/* hauteur h(x,y) ∈ [0,1] → normal map (tuile répétable) */
function normaleDe(n, h, force){
  var c = canvas(n), x = c.getContext('2d'), id = x.createImageData(n, n), H = new Float32Array(n*n), i, j;
  for (j=0;j<n;j++) for (i=0;i<n;i++) H[j*n+i] = h(i, j);
  for (j=0;j<n;j++) for (i=0;i<n;i++){
    var dx = (H[j*n+(i+1)%n] - H[j*n+(i-1+n)%n]) * force, dy = (H[((j+1)%n)*n+i] - H[((j-1+n)%n)*n+i]) * force;
    var l = Math.sqrt(dx*dx + dy*dy + 1), p = (j*n+i)*4;
    id.data[p] = (-dx/l*0.5+0.5)*255; id.data[p+1] = (dy/l*0.5+0.5)*255; id.data[p+2] = (1/l*0.5+0.5)*255; id.data[p+3] = 255;
  }
  x.putImageData(id, 0, 0);
  var t = new T.CanvasTexture(c); t.wrapS = t.wrapT = T.RepeatWrapping; t.colorSpace = T.NoColorSpace; return t;
}
var gr = 12345; function alea(){ gr = (gr*16807) % 2147483647; return (gr-1)/2147483646; }
function bruitValeur(n, cell){ /* bruit lissé répétable */
  var k = Math.max(2, Math.round(n/cell)), G = [], i; for (i=0;i<k*k;i++) G.push(alea());
  function g(a, b){ return G[((b%k+k)%k)*k + ((a%k+k)%k)]; }
  return function(x, y){ var fx = x/cell, fy = y/cell, ix = Math.floor(fx), iy = Math.floor(fy), u = fx-ix, v = fy-iy;
    u = u*u*(3-2*u); v = v*v*(3-2*v);
    return g(ix,iy)*(1-u)*(1-v) + g(ix+1,iy)*u*(1-v) + g(ix,iy+1)*(1-u)*v + g(ix+1,iy+1)*u*v; };
}
var cacheTex = {};
function tex(nom, fab){ var t = cacheTex[nom]; if (!t || !t.image) t = cacheTex[nom] = fab(); return t; }
/* moletage : pointes de diamant (deux réseaux de stries croisées) */
R.texMoletage = function(){ return tex('molet', function(){
  var n = 128, P = 8;
  return normaleDe(n, function(x, y){ var a = Math.abs(((x+y)/P)%1 - 0.5), b = Math.abs(((x-y+n*4)/P)%1 - 0.5); return Math.min(a, b)*2; }, 2.2);
}); };
R.texGrain = function(){ return tex('grain', function(){ /* grain fin du caoutchouc */
  var a = bruitValeur(256, 2), b = bruitValeur(256, 9);
  return normaleDe(256, function(x, y){ return a(x, y)*0.6 + b(x, y)*0.4; }, 1.6);
}); };
R.texMartele = function(){ return tex('martele', function(){ /* fonte martelée / peinture granuleuse */
  var a = bruitValeur(256, 16), b = bruitValeur(256, 5), c = bruitValeur(256, 1.5);
  return normaleDe(256, function(x, y){ return a(x, y)*0.55 + b(x, y)*0.3 + c(x, y)*0.15; }, 2.4);
}); };
R.texBrosse = function(){ return tex('brosse', function(){ /* acier brossé : stries fines le long de l'axe (v) */
  var rows = []; for (var i=0;i<256;i++) rows.push(alea());
  var b = bruitValeur(256, 1.2);
  return normaleDe(256, function(x, y){ return rows[x]*0.7 + b(x, y*0.02)*0.3; }, 0.9);
}); };
R.texBois = function(){ return tex('bois', function(){
  var W = 1024, H = 256, c = document.createElement('canvas'); c.width = W; c.height = H; var x = c.getContext('2d'), n = bruitValeur(1024, 60), f = bruitValeur(1024, 3);
  var id = x.createImageData(W, H);
  for (var j=0;j<H;j++) for (var i=0;i<W;i++){
    var v = Math.sin(j*0.35 + n(i*0.25, j)*5) * 0.5 + 0.5, w = 0.72 + 0.2*Math.pow(v, 3) + 0.08*f(i, j*4), p = (j*W+i)*4;
    id.data[p] = 92*w; id.data[p+1] = 60*w; id.data[p+2] = 38*w; id.data[p+3] = 255;
  }
  x.putImageData(id, 0, 0);
  var t = new T.CanvasTexture(c); t.wrapS = t.wrapT = T.RepeatWrapping; t.colorSpace = T.SRGBColorSpace; t.anisotropy = 4; return t;
}); };

/* ---------- matériaux ---------- */
R.chrome = function(o){ o = o || {}; return new T.MeshStandardMaterial({color:o.couleur || 0xe6e9ec, roughness:o.rugosite != null ? o.rugosite : 0.1, metalness:1, envMapIntensity:o.env || 1.4}); };
R.acier = function(o){ o = o || {}; var m = new T.MeshStandardMaterial({color:o.couleur || 0xb4b9bf, roughness:o.rugosite != null ? o.rugosite : 0.3, metalness:1, envMapIntensity:1.2,
  normalMap:R.texBrosse(), normalScale:new T.Vector2(0.25, 0.25)}); return m; };
R.acierMolete = function(o){ o = o || {}; var n = R.texMoletage().clone(); n.needsUpdate = true; n.repeat.set(o.tour || 10, o.long || 40);
  return new T.MeshStandardMaterial({color:o.couleur || 0xa9aeb4, roughness:0.38, metalness:1, envMapIntensity:1.1, normalMap:n, normalScale:new T.Vector2(0.9, 0.9)}); };
R.caoutchouc = function(couleur, o){ o = o || {}; var n = R.texGrain().clone(); n.needsUpdate = true; n.repeat.set(o.rep || 6, o.repV || 2);
  return new T.MeshPhysicalMaterial({color:couleur != null ? couleur : 0x1c1d20, roughness:o.rugosite != null ? o.rugosite : 0.78, metalness:0,
    normalMap:n, normalScale:new T.Vector2(0.35, 0.35), envMapIntensity:o.env || 0.7, sheen:0.25, sheenRoughness:0.8, sheenColor:new T.Color(0x808890)}); };
R.fontePeinte = function(couleur, o){ o = o || {}; var n = R.texMartele().clone(); n.needsUpdate = true; n.repeat.set(o.rep || 3, o.repV || 3);
  return new T.MeshPhysicalMaterial({color:couleur != null ? couleur : 0x2a2f36, roughness:o.rugosite != null ? o.rugosite : 0.45, metalness:o.metal != null ? o.metal : 0.15,
    clearcoat:o.vernis != null ? o.vernis : 0.35, clearcoatRoughness:0.35, normalMap:n, normalScale:new T.Vector2(o.relief || 0.45, o.relief || 0.45), envMapIntensity:o.env || 1}); };
/* peinture époxy / poudre (cadres, plaques de machine) : grain fin et discret */
R.peintureEpoxy = function(couleur, o){ o = o || {}; return R.fontePeinte(couleur || 0x1d2228, {rugosite:o.rugosite || 0.55, metal:o.metal != null ? o.metal : 0.1, vernis:o.vernis != null ? o.vernis : 0.15, rep:o.rep || 30, repV:o.rep || 30, relief:o.relief || 0.12}); };
R.or = function(o){ o = o || {}; return new T.MeshPhysicalMaterial({color:o.couleur || 0xf2c66b, roughness:o.rugosite != null ? o.rugosite : 0.24, metalness:1,
  clearcoat:0.6, clearcoatRoughness:0.15, envMapIntensity:o.env || 1.5}); };
R.tissu = function(map){ return new T.MeshPhysicalMaterial({map:map, roughness:0.85, metalness:0, sheen:1, sheenRoughness:0.5, sheenColor:new T.Color(0xffffff), side:T.DoubleSide, envMapIntensity:0.6}); };
R.bois = function(){ var m = R.texBois().clone(); m.needsUpdate = true; m.repeat.set(0.8, 4); return new T.MeshPhysicalMaterial({map:m, roughness:0.55, metalness:0, clearcoat:0.35, clearcoatRoughness:0.4, envMapIntensity:0.6}); };

/* ---------- géométries ---------- */
function V2(a){ return a.map(function(p){ return new T.Vector2(p[0], p[1]); }); }
/* arrondi d'un coin dans un profil : remplace le point par un petit arc */
function arrondir(pts, rayon, seg){
  seg = seg || 4; var out = [];
  for (var i=0;i<pts.length;i++){
    var p = pts[i], r = Array.isArray(p[2]) ? 0 : (p[2] || 0);
    if (!r || i === 0 || i === pts.length-1){ out.push([p[0], p[1]]); continue; }
    var a = pts[i-1], b = pts[i+1];
    var da = [a[0]-p[0], a[1]-p[1]], db = [b[0]-p[0], b[1]-p[1]], la = Math.hypot(da[0], da[1]), lb = Math.hypot(db[0], db[1]);
    var rr = Math.min(r, la*0.45, lb*0.45), A = [p[0]+da[0]/la*rr, p[1]+da[1]/la*rr], B = [p[0]+db[0]/lb*rr, p[1]+db[1]/lb*rr];
    for (var k=0;k<=seg;k++){ var u = k/seg, w0 = (1-u)*(1-u), w1 = 2*u*(1-u), w2 = u*u; out.push([A[0]*w0+p[0]*w1+B[0]*w2, A[1]*w0+p[1]*w1+B[1]*w2]); }
  }
  return out;
}
R.tour = function(profil, seg){ return new T.LatheGeometry(V2(arrondir(profil)), seg || 72); };

/* boîte aux arêtes arrondies (cadres, montants, plaques) */
R.boiteArrondie = function(w, h, d, r, seg){
  r = Math.min(r || 0.01, w/2-1e-4, h/2-1e-4, d/2-1e-4);
  var s = new T.Shape(), x = w/2 - r, y = h/2 - r;
  s.moveTo(-x, -h/2); s.lineTo(x, -h/2); s.quadraticCurveTo(w/2, -h/2, w/2, -y); s.lineTo(w/2, y); s.quadraticCurveTo(w/2, h/2, x, h/2);
  s.lineTo(-x, h/2); s.quadraticCurveTo(-w/2, h/2, -w/2, y); s.lineTo(-w/2, -y); s.quadraticCurveTo(-w/2, -h/2, -x, -h/2);
  var g = new T.ExtrudeGeometry(s, {depth:Math.max(1e-4, d-2*r), bevelEnabled:true, bevelThickness:r, bevelSize:r*0.999, bevelSegments:seg || 3, curveSegments:seg || 3});
  g.translate(0, 0, -(d-2*r)/2); g.computeVertexNormals(); return g;
};

/* ---- disques : cotes par masse (Ø, épaisseur), couleurs IWF ---- */
/* ≥ 10 kg : bumper Ø 450 mm caoutchouc (moyeu acier) ; 5 kg et moins : disques de change, fonte peinte, plus petits */
R.DISQUES = {
  25:{R:0.225, th:0.067, c:0xa8372f, type:'bumper'},
  20:{R:0.225, th:0.056, c:0x2b5890, type:'bumper'},
  15:{R:0.225, th:0.046, c:0xcfa431, type:'bumper'},
  10:{R:0.225, th:0.036, c:0x2f6b47, type:'bumper'},
  5:{R:0.114, th:0.027, c:0xe6e3da, type:'change'},
  2.5:{R:0.095, th:0.020, c:0xb8423a, type:'change'},
  1.25:{R:0.08, th:0.016, c:0xc9ccd0, type:'change', chrome:true},
  1:{R:0.076, th:0.015, c:0x2f6b47, type:'change'},
  0.5:{R:0.067, th:0.013, c:0xe6e3da, type:'change'},
  0.25:{R:0.056, th:0.011, c:0xc9ccd0, type:'change', chrome:true}
};
/* profil d'un bumper (rayon, hauteur) : moyeu 25,5 mm, jante arrondie, face légèrement en creux */
R.geoBumper = function(Rr, th, r0){
  r0 = r0 || 0.0255; var h = th/2, cr = Math.min(0.012, h*0.45);
  return R.tour([[0.065,-h+0.003],[Rr*0.8,-h+0.003,0.004],[Rr-0.03,-h,0.01],[Rr,-h+cr*0.2,cr],[Rr,h-cr*0.2,cr],[Rr-0.03,h,0.01],[Rr*0.8,h-0.003,0.004],[0.065,h-0.003]], 96);
};
/* moyeu acier (bague chromée sertie) */
R.geoMoyeu = function(th, r0, rh){ r0 = r0 || 0.0255; rh = rh || 0.065; var h = th/2;
  return R.tour([[r0,-h-0.001],[rh-0.004,-h-0.001,0.002],[rh,-h+0.004],[rh,h-0.004],[rh-0.004,h+0.001,0.002],[r0,h+0.001],[r0,-h-0.001]], 72); };
/* disque fonte (change / pile) : jante en relief, face en creux, collet autour du trou */
R.geoFonte = function(Rr, th, r0){
  r0 = r0 || 0.0255; var h = th/2, j = Math.min(0.012, Rr*0.12), c = Math.min(th*0.18, 0.004), m = Math.max(r0+0.012, Rr*0.36);
  return R.tour([[r0,-h],[m,-h,0.003],[m+0.006,-h+c],[Rr-j,-h+c,0.003],[Rr-j*0.6,-h,0.003],[Rr,-h+0.003,0.004],[Rr,h-0.003,0.004],[Rr-j*0.6,h,0.003],[Rr-j,h-c,0.003],[m+0.006,h-c],[m,h,0.003],[r0,h],[r0,-h]], 96);
};
/* lettrage en relief (bump) sur la face : anneau à UV planes */
function texLettrage(kg, coul, clair){
  var S = 512, c = canvas(S), x = c.getContext('2d');
  x.fillStyle = '#000'; x.fillRect(0,0,S,S);
  x.fillStyle = '#fff'; x.textAlign = 'center'; x.textBaseline = 'middle';
  var lab = THModele.nombreTexte(kg, 2);
  x.font = '800 64px Archivo, "Arial Narrow", Arial, sans-serif'; x.fillText(lab + ' KG', S/2, 92);
  x.save(); x.translate(S/2, S-92); x.rotate(Math.PI); x.fillText(lab + ' KG', 0, 0); x.restore();
  x.font = '700 26px Archivo, Arial, sans-serif';
  x.save(); x.translate(92, S/2); x.rotate(-Math.PI/2); x.fillText('TRAINBASE', 0, 0); x.restore();
  x.save(); x.translate(S-92, S/2); x.rotate(Math.PI/2); x.fillText('TRAINBASE', 0, 0); x.restore();
  x.lineWidth = 3; x.strokeStyle = '#fff'; x.beginPath(); x.arc(S/2, S/2, S*0.43, 0, 7); x.stroke();
  /* couleur : fond = couleur du disque, lettres un peu plus claires (caoutchouc moulé) */
  var col = canvas(S), y = col.getContext('2d'); y.fillStyle = coul; y.fillRect(0,0,S,S);
  y.globalAlpha = clair ? 0.55 : 0.32; y.drawImage(c, 0, 0);
  var tb = new T.CanvasTexture(c), tc = new T.CanvasTexture(col); tc.colorSpace = T.SRGBColorSpace; tc.anisotropy = tb.anisotropy = 4;
  return {bump:tb, map:tc};
}
function hex(c){ return '#' + new T.Color(c).getHexString(); }
/* disque(kg) → {groupe, materiaux, R, th} ; axe Y ; o.couleur pour imposer une teinte */
R.disque = function(kg, o){
  o = o || {}; var s = R.DISQUES[kg] || {R:0.2, th:0.03, c:0x2f62a6, type:'bumper'};
  var Rr = o.R || s.R, th = o.th || s.th, coul = o.couleur != null ? o.couleur : s.c;
  var g = new T.Group(), mats = [], m;
  if (s.type === 'bumper' && !o.fonte){
    var mc = R.caoutchouc(coul, {rugosite:0.82, rep:10, repV:3, env:0.4}); mats.push(mc);
    var body = new T.Mesh(R.geoBumper(Rr, th), mc); g.add(body);
    var L = texLettrage(kg, hex(coul), coul === 0xe6e3da);
    var ml = new T.MeshPhysicalMaterial({map:L.map, bumpMap:L.bump, bumpScale:3, roughness:0.75, metalness:0, envMapIntensity:0.7, transparent:true, polygonOffset:true, polygonOffsetFactor:-2});
    mats.push(ml);
    [1, -1].forEach(function(sd){ var f = new T.Mesh(new T.RingGeometry(0.066, Rr*0.79, 96, 1), ml); f.rotation.x = -sd*Math.PI/2; f.position.y = sd*(th/2-0.003+0.0003); g.add(f); });
    var ma = R.chrome({rugosite:0.18}); mats.push(ma);
    g.add(new T.Mesh(R.geoMoyeu(th+0.002), ma));
  } else {
    var mf = s.chrome && !o.couleur ? R.chrome({rugosite:0.22, couleur:0xd6d9dc}) : R.fontePeinte(coul, {rugosite:0.42, vernis:0.5}); mats.push(mf);
    g.add(new T.Mesh(R.geoFonte(Rr, th), mf));
    var L2 = texLettrage(kg, hex(coul), false);
    var ml2 = new T.MeshPhysicalMaterial({map:s.chrome && !o.couleur ? null : L2.map, color:s.chrome && !o.couleur ? 0xd6d9dc : 0xffffff, bumpMap:L2.bump, bumpScale:2, roughness:0.45,
      metalness:s.chrome && !o.couleur ? 1 : 0.15, transparent:true, polygonOffset:true, polygonOffsetFactor:-2, clearcoat:0.4});
    mats.push(ml2);
    var j = Math.min(0.012, Rr*0.12), c = Math.min(th*0.18, 0.004), mm = Math.max(0.0255+0.012, Rr*0.36);
    [1, -1].forEach(function(sd){ var f = new T.Mesh(new T.RingGeometry(mm+0.008, Rr-j-0.004, 96, 1), ml2); f.rotation.x = -sd*Math.PI/2; f.position.y = sd*(th/2-c+0.0002); g.add(f); });
  }
  g.traverse(function(x){ if (x.isMesh){ x.castShadow = true; x.receiveShadow = true; } });
  return {groupe:g, materiaux:mats, R:Rr, th:th};
};
R.opacite = function(mats, op){ mats.forEach(function(m){ m.transparent = true; m.opacity = op; m.depthWrite = op > 0.98; }); };

/* ---- barre olympique 20 kg : 2,2 m, fût Ø 28 mm moleté, bagues, manchons Ø 50 mm ; axe X, centrée ----
   o.bague = abscisse de la face extérieure de la bague (là où se pose le premier disque), défaut 0,715 */
R.barreOlympique = function(o){
  o = o || {}; var XB = o.bague || 0.715, L = 1.1, W = 0.03;
  var g = new T.Group(), fut = new T.Group(), manchons = [];
  var acier = R.acier({rugosite:0.26}), molete = R.acierMolete({tour:6, long:30}), chrome = R.chrome({rugosite:0.08}), chromeB = R.acier({rugosite:0.2, couleur:0xc7cbcf});
  function cyl(r, x0, x1, mat, seg){ var m = new T.Mesh(new T.CylinderGeometry(r, r, x1-x0, seg || 40, 1, true), mat); m.rotation.z = Math.PI/2; m.position.x = (x0+x1)/2; m.castShadow = true; return m; }
  var r = 0.014, xi = XB - W;
  /* fût : moletage central, lisse, moletage de prise ; repères */
  [-1, 1].forEach(function(s){
    function seg(a, b, mat){ var m = cyl(r, a, b, mat); m.position.x *= s; fut.add(m); }
    seg(0, 0.06, molete); seg(0.06, 0.21, acier); seg(0.21, 0.45, molete); seg(0.45, 0.455, acier); seg(0.455, xi-0.035, molete); seg(xi-0.035, xi, acier);
    /* bague (collet intérieur) */
    var b = new T.Mesh(R.tour([[0.0139,-W/2],[0.031,-W/2,0.002],[0.036,-W/2+0.004,0.003],[0.036,W/2-0.004,0.003],[0.031,W/2,0.002],[0.0255,W/2],[0.0255,W/2+0.003]], 64), chromeB);
    b.rotation.z = -s*Math.PI/2; b.position.x = s*(xi + W/2);
    var m = new T.Group(); m.add(b);
    /* manchon : tube Ø 50, rainures, embout chanfreiné, bouchon */
    var ls = L - XB, prof = [[0.0,0],[0.0215,0],[0.0215,0.004],[0.025,0.006,0.002],[0.025,ls*0.33],[0.0243,ls*0.33+0.002],[0.025,ls*0.33+0.004],[0.025,ls-0.006,0.002],[0.0235,ls,0.002],[0.02,ls],[0.02,ls-0.004],[0.0,ls-0.004]];
    var sl = new T.Mesh(R.tour(prof, 72), chrome); sl.rotation.z = -s*Math.PI/2; sl.position.x = s*XB; sl.castShadow = true;
    var bouchon = new T.Mesh(new T.CircleGeometry(0.0195, 40), R.acier({rugosite:0.4, couleur:0x8d9298}));
    bouchon.rotation.y = s*Math.PI/2; bouchon.position.x = s*(L-0.0039);
    m.add(sl); m.add(bouchon); g.add(m); manchons.push(m);
  });
  g.add(fut);
  g.traverse(function(x){ if (x.isMesh){ x.castShadow = true; x.receiveShadow = true; } });
  return {groupe:g, fut:fut, manchons:manchons, xBague:XB, longueur:2*L};
};

/* ---- collier de compétition (chromé, levier) ; axe Y comme les disques ---- */
R.collier = function(o){
  o = o || {}; var w = o.largeur || 0.04, Rc = o.R || 0.045, g = new T.Group(), h = w/2;
  var chrome = R.chrome({rugosite:0.12}), noir = R.caoutchouc(0x16181b, {rugosite:0.55});
  var corps = new T.Mesh(R.tour([[0.0255,-h],[Rc-0.004,-h,0.003],[Rc,-h+0.004,0.003],[Rc,h-0.004,0.003],[Rc-0.004,h,0.003],[0.0255,h],[0.0255,-h]], 72), chrome);
  g.add(corps);
  var gorge = new T.Mesh(new T.TorusGeometry(Rc-0.001, 0.0025, 8, 64), noir); gorge.rotation.x = Math.PI/2; g.add(gorge);
  /* levier */
  var lev = new T.Mesh(R.boiteArrondie(0.014, w*0.7, 0.06, 0.004), chrome); lev.position.set(Rc+0.004, 0, 0.012); lev.rotation.y = 0.25; g.add(lev);
  var axe = new T.Mesh(new T.CylinderGeometry(0.006, 0.006, w*0.9, 16), chrome); axe.position.set(Rc, 0, -0.01); g.add(axe);
  g.traverse(function(x){ if (x.isMesh){ x.castShadow = true; x.receiveShadow = true; } });
  return {groupe:g, materiaux:[chrome, noir]};
};

/* ---- haltère rond (têtes caoutchouc, poignée moletée) ; axe Z ---- */
R.haltere = function(o){
  o = o || {}; var Rr = o.R || 0.075, th = o.th || 0.07, ga = o.poignee || 0.13, g = new T.Group();
  var mt = o.materiau || R.caoutchouc(o.couleur != null ? o.couleur : 0x1b1d21, {rugosite:0.6});
  var geo = R.tour([[0.018,-th/2],[Rr-0.012,-th/2,0.01],[Rr,-th/2+0.012,0.012],[Rr,th/2-0.012,0.012],[Rr-0.012,th/2,0.01],[0.018,th/2]], 64);
  var chrome = R.chrome({rugosite:0.14});
  [-1, 1].forEach(function(s){
    var t = new T.Mesh(geo, mt); t.rotation.x = Math.PI/2; t.position.z = s*(ga/2+th/2); g.add(t);
    var e = new T.Mesh(R.tour([[0,-0.004],[0.03,-0.004,0.003],[0.033,0,0.002],[0.03,0.004],[0,0.004]], 48), chrome); e.rotation.x = Math.PI/2; e.position.z = s*(ga/2+th+0.003); g.add(e);
  });
  var p = new T.Mesh(new T.CylinderGeometry(0.0165, 0.0165, ga+0.01, 32), R.acierMolete({tour:5, long:5})); p.rotation.x = Math.PI/2; g.add(p);
  g.traverse(function(x){ if (x.isMesh){ x.castShadow = true; x.receiveShadow = true; } });
  return {groupe:g, materiaux:[mt]};
};

/* ---- plaque de pile de machine : fonte arrondie, trous de guides et de tige, fente de goupille ----
   centrée, largeur w (X), hauteur h (Y), profondeur d (Z) ; face avant à +Z */
R.geoPlaquePile = function(w, h, d, guides){
  var b = Math.min(0.004, h*0.12), r = Math.min(0.03, d*0.12), s = new T.Shape(), x = w/2 - b, z = d/2 - b;
  s.moveTo(-x+r, -z); s.lineTo(x-r, -z); s.quadraticCurveTo(x, -z, x, -z+r); s.lineTo(x, z-r); s.quadraticCurveTo(x, z, x-r, z);
  s.lineTo(0.012, z); s.lineTo(0.012, 0.016); s.lineTo(-0.012, 0.016); s.lineTo(-0.012, z); /* fente de goupille */
  s.lineTo(-x+r, z); s.quadraticCurveTo(-x, z, -x, z-r); s.lineTo(-x, -z+r); s.quadraticCurveTo(-x, -z, -x+r, -z);
  (guides || []).forEach(function(gx){ var hp = new T.Path(); hp.absarc(gx, 0, 0.016, 0, Math.PI*2, true); s.holes.push(hp); });
  var g = new T.ExtrudeGeometry(s, {depth:h-2*b, bevelEnabled:true, bevelThickness:b, bevelSize:b, bevelSegments:2, curveSegments:16});
  g.rotateX(Math.PI/2); g.translate(0, (h-2*b)/2, 0); g.computeVertexNormals();
  return g;
};
/* étiquette peinte (chiffre) pour la face avant d'une plaque */
R.texChiffrePlaque = function(n, fond){
  var c = canvas(512); c.height = 64; var x = c.getContext('2d');
  x.clearRect(0,0,256,64); x.fillStyle = 'rgba(236,232,223,.92)'; x.font = '800 40px Archivo, Arial, sans-serif'; x.textAlign = 'left'; x.textBaseline = 'middle';
  x.fillText(String(n), 14, 34);
  var t = new T.CanvasTexture(c); t.colorSpace = T.SRGBColorSpace; t.anisotropy = 4; return t;
};

/* ---- médaille : disque tourné, listel en relief, champ en creux ; axe Z (face +Z) ---- */
R.geoMedailleCorps = function(Rr, th, champ, plein){
  var h = th/2, k = Math.min(Rr*0.018, th*0.2), c = champ || Rr*0.86, r1 = Rr*0.025;
  var pts = [[plein ? 0 : c, -h+k],[c, -h+k],[c+k, -h, r1*0.5],[Rr-2*r1, -h, r1],[Rr, -h+2*r1, r1],[Rr, h-2*r1, r1],[Rr-2*r1, h, r1],[c+k, h, r1*0.5],[c, h-k],[plein ? 0 : c, h-k]];
  var g = R.tour(pts, 96); g.rotateX(Math.PI/2); return g;
};

/* recadre les lumières de studio sur une autre cible / taille d'ombre */
R.viserLumieres = function(L, cible, taille){
  if (!L) return;
  [L.cle, L.contre, L.liseret].forEach(function(l){ var d = l.position.clone().sub(l.target.position); l.target.position.copy(cible); l.position.copy(cible).add(d); l.target.updateMatrixWorld(); });
  if (taille){ var sc = L.cle.shadow.camera; sc.left = sc.bottom = -taille; sc.right = sc.top = taille; sc.updateProjectionMatrix(); }
};

/* LA CADENCE d'un geste répété `n` fois : `pas` secondes chacun, plus serré quand il y en a beaucoup, pour que tous tiennent en `max` secondes.
   Une scène ne se coupe jamais avant son dernier geste : c'est la cadence qui s'adapte, pas la durée. */
R.cadence = function(n, pas, max){ return n > 0 ? Math.min(pas, max/n) : pas; };
/* tenue de la chronologie après le dernier geste (la dernière mention apparaît en 0,5 s) : `dur` = fin des gestes + R.FIN, jamais un nombre fixe */
R.FIN = 0.6;

/* la charge écrite → la pile de plaques d'une machine, de `a` à `b` (kg) au pas `pas`, `nb` plaques connues.
   UNE lecture pour les deux écrans : `i0` et `i1` sont des rangs ENTIERS, toujours dans la pile, et le chiffre peint sur ces deux plaques est la
   charge notée (une pile commence souvent à 10 kg puis monte de 7 en 7 : 45 kg n'est pas un multiple de 7).
   → {i0, i1, kg:[le chiffre de chaque plaque, de la plus légère à la plus lourde]} */
R.pile = function(a, b, pas, nb){
  if (!(pas > 0)) pas = b > a ? b - a : 5;
  var i0 = Math.max(0, Math.floor(a/pas + 1e-9) - 1), i1 = i0 + (b > a ? Math.max(1, Math.round((b - a)/pas)) : 0), kg = [], k;
  for (k = 0; k < Math.max(nb || 0, i1 + 1); k++) kg.push(Math.round((k < i1 ? a + (k - i0)*pas : b + (k - i1)*pas)*100)/100);
  return {i0:i0, i1:i1, kg:kg};
};

/* des charges (kg) → les disques, du plus lourd au plus léger, au plus près de ce que `disques` permet (gros d'abord) */
function centiemes(disques){ return (disques || Object.keys(R.DISQUES)).map(function(x){ return Math.round(Number(x)*100); })
  .filter(function(x){ return x > 0 && R.DISQUES[x/100]; }).sort(function(x, y){ return y - x; }); }
/* m[t] = le plus petit nombre de disques qui font EXACTEMENT t centièmes de kg (Infinity : impossible), pour tout t jusqu'à `max` */
function comptes(D, max){
  var m = [0], i, j;
  for (i = 1; i <= max; i++){ m[i] = Infinity; for (j = 0; j < D.length; j++) if (D[j] <= i && m[i-D[j]] + 1 < m[i]) m[i] = m[i-D[j]] + 1; }
  return m;
}
/* le total composable le plus proche de t (à égalité, le plus léger) : une charge convertie de livres ne se compose pas, son dessin s'en approche */
function composable(m, t){ for (var e = 0; e < m.length; e++){ if (t-e >= 0 && m[t-e] < Infinity) return t-e; if (m[t+e] < Infinity) return t+e; } return 0; }
/* les disques d'une charge portée d'un seul tenant (ceinture lestée) : `t` kg → la liste, gros d'abord ; vide si aucun disque ne s'en approche */
R.disquesPour = function(kg, disques){
  var D = centiemes(disques), t = Math.max(0, Math.round(kg*100)), m = comptes(D, t + (D[0] || 0)), out = [];
  t = composable(m, t);
  while (t > 0){ for (var j = 0; j < D.length; j++) if (D[j] <= t && m[t-D[j]] === m[t] - 1){ out.push(D[j]/100); t -= D[j]; break; } }
  return out;
};

/* plan de chargement « à la salle » : de la charge a (kg, barre comprise) à la charge b, par côté.
   0. chaque charge est ramenée au total composable le plus proche avec les disques de la salle (le chiffre écrit, lui, reste la vraie charge) ;
   1. priorité : la barre FINALE la plus propre = le minimum de disques (parmi `disques` = ceux de la salle ; défaut : tout `R.DISQUES`) ; les gestes ne servent qu'à départager ;
   2. parmi ces états finaux : garder les disques de l'intérieur (ceux de a), retirer ceux qui gênent en commençant par l'extérieur,
      puis enfiler les autres du plus gros (intérieur) au plus petit ; jamais un disque plus lourd que le dernier gardé ; moins de gestes d'abord ;
   → {a:[disques de a, intérieur → extérieur], b:[état final], keep:[…], off:[…, intérieur → extérieur], add:[…]} (par côté).
   Exemples (barre 20) : 140 → 145 : keep 25,25,10 + add 2,5 ; 47,5 → 57,5 : off 10,2,5,1,25 (extérieur d'abord), add 15,2,5,1,25 ; 47,5 → 80 : off tout, add 25,5 ; 140 → 160 : keep 25,25, off 10, add 20. */
R.planCharge = function(a, b, barre, disques){
  var D = centiemes(disques);
  barre = barre == null ? 20 : barre;
  var tA = Math.max(0, Math.round((a-barre)/2*100)), tB = Math.max(0, Math.round((b-barre)/2*100));
  var m = comptes(D, Math.max(tA, tB) + (D[0] || 0));
  tA = composable(m, tA); tB = composable(m, tB);
  /* toutes les façons de faire t avec m[t] disques, gros d'abord ; `m` coupe une branche dès qu'elle ne peut plus finir dans le compte */
  function enumer(t){ var out = [], N = m[t]; (function rec(i, rest, cur){
    if (rest === 0){ out.push(cur); return; } if (i >= D.length || m[rest] > N - cur.length) return;
    for (var c = Math.min(Math.floor(rest/D[i]), N - cur.length); c >= 0; c--) rec(i+1, rest - c*D[i], cur.concat(new Array(c).fill(D[i])));
  })(0, t, []); return out; }
  var cnt = function(x){ return x.map(function(v){ return v/100; }); };
  var A = enumer(tA)[0] || [], best = null;
  enumer(tB).forEach(function(B){
    for(var k=0;k<=A.length;k++){
      var rest=B.slice(),ok=true,i;
      for(i=0;i<k;i++){var p=rest.indexOf(A[i]);if(p<0){ok=false;break;}rest.splice(p,1);}
      if(!ok)break;
      var off=A.slice(k),add=rest,last=k?A[k-1]:Infinity,inv=0;
      add.forEach(function(w){if(w>last)inv++;});
      if(inv)continue; /* règle : le plus gros à l'intérieur, on n'enfile jamais un disque plus lourd que celui qu'on garde */
      var cost=off.length+add.length;
      if(!best||cost<best.cost-1e-9||(Math.abs(cost-best.cost)<1e-9&&k>best.k))best={cost:cost,k:k,B:B,off:off,add:add};
    }
  });
  return {a:cnt(A),b:cnt(best.B),keep:cnt(A.slice(0,best.k)),off:cnt(best.off),add:cnt(best.add)};
};
R.version = '1.0';
window.THRendu = R;
})();
