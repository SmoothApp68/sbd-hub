
THBilanEcran.surDonnees(function(D){
'use strict';
(function(h){var q=new DOMParser().parseFromString(h,"text/html");while(q.body.firstChild)document.body.appendChild(document.adoptNode(q.body.firstChild));})("<div class=\"tel\" id=\"tel\">\n  <div class=\"prog\"><i id=\"barre\"><\/i><\/div>\n  <div class=\"pastille\" id=\"pastille\"><\/div>\n  <div class=\"txt\"><div class=\"titre\">Ton année<\/div><\/div>\n  <div class=\"pied\">TRAINBASE<\/div>\n  <div class=\"repli\" id=\"repli\"><span class=\"an or\" id=\"ran\"><\/span><span class=\"ra\" id=\"ra\"><\/span><span class=\"rb\" id=\"rb\"><\/span><span class=\"trou\"><\/span><span class=\"rc\" id=\"rc\"><\/span><span class=\"rd\" id=\"rd\"><\/span><span class=\"re or\" id=\"re\"><\/span><\/div>\n<\/div>");
// Les faits, TOUS FAITS par l'hôte (`D.faits` : a = tonnes, b = leur objet, c/d = l'exercice et sa charge ou le muscle, e = médailles ; un fait absent : vide).
var TIRAGES = [{nom:'Ton année', pseudo:D.pseudo || '', f:D.faits}];
var PARTAGE = false, Q = new URLSearchParams('');   // aucun réglage de test dans l'app

var DUREE = 3.4;          // jusqu'au plan fixe (environ 4 s avec la tenue)
// Le geste, vu du côté extérieur (celui de la face marquée) : le disque s'enfile et glisse jusqu'à la bague, le
// collier suit sur le manchon, levier ouvert, puis le levier se rabat à plat d'un coup sec (petit rebond).
// La caméra reste du même côté : elle se rapproche du moyeu pendant le verrouillage puis recule sur la face.
var T_DISQUE = [0.0, 0.95], T_COLLIER = [0.75, 1.45], T_LEVIER = [1.5, 1.95], T_CAM = [0.0, 2.7];
var Z_DEPART = 1.95, OUV = 0.36;   // départ du disque (au bout du manchon), ouverture du levier (rad)
var tel = document.getElementById('tel');
var barre = document.getElementById('barre');
var pastille = document.getElementById('pastille');
var idx = 0, t = 0, enPause = false, dernier = 0;
var EMB = window.top!==window, attente = EMB, finDite = false, jouerDemande = false, HOLD = 2.6;
function dire(m, x){ if (!EMB) return; var o = {bilan:m}; if (x) for (var k in x) o[k] = x[k]; try{ top.postMessage(o, '*'); }catch(e){} }
var reduit = window.matchMedia && matchMedia('(prefers-reduced-motion: reduce)').matches;

function majRepli(){
  var f = TIRAGES[idx].f;
  ['a','b','c','d','e'].forEach(function(k){ document.getElementById('r'+k).textContent = f[k] || ''; });
  document.getElementById('ran').textContent = D.an;
}
function majPastille(){
  pastille.textContent = gl ? (D.pastille || '') : D.sans3d;
}

/* ---------- WebGL ---------- */
var gl = false, renderer;
try{
  var c = document.createElement('canvas');
  gl = !!(window.THREE && window.WebGLRenderingContext && (c.getContext('webgl2') || c.getContext('webgl')));
}catch(e){ gl = false; }
if (gl){
  try{ renderer = new THREE.WebGLRenderer({antialias:true, alpha:true, preserveDrawingBuffer:true}); }
  catch(e){ gl = false; }
}
majRepli();
// Les faits à plat : pas de WebGL, ou une scène qui ne se construit pas (`demarrer`). L'écran répond toujours `pret`.
function aPlat(){
  gl = false;
  document.body.classList.add('sans3d');
  majPastille();
  barre.style.width = '100%';
  window.__play = function(){ majRepli(); majPastille(); };
  window.addEventListener('message', function(ev){ var d = ev.data || {}; if (d.bilan === 'photo') THBilanEcran.dire('photo', {png:null}); });
  THBilanEcran.dire('pret', {sans3d:true});
}
if (!gl){ aPlat(); return; }

renderer.setPixelRatio(Math.min(window.devicePixelRatio || 1, PARTAGE ? 3 : 2));
renderer.outputColorSpace = THREE.SRGBColorSpace;
renderer.toneMapping = THREE.ACESFilmicToneMapping;
renderer.toneMappingExposure = 1.3;
renderer.setClearColor(0x000000, 0);
tel.insertBefore(renderer.domElement, tel.firstChild);

var scene = new THREE.Scene();
var camera = new THREE.PerspectiveCamera(parseFloat(Q.get('fov')) || 34, 1, 0.1, 80);

var envChrome = null;
/* Environnement : quelques panneaux lumineux → PMREM (les bandes fines font les reflets du chrome) */
(function(){
  var env = new THREE.Scene();
  env.background = new THREE.Color(0x0b0d10);
  function panneau(w,h,col,int,pos,look){
    var m = new THREE.Mesh(new THREE.PlaneGeometry(w,h), new THREE.MeshBasicMaterial({color:new THREE.Color(col).multiplyScalar(int), side:THREE.DoubleSide}));
    m.position.set(pos[0],pos[1],pos[2]); m.lookAt(look[0],look[1],look[2]); env.add(m);
  }
  panneau(6,2,0xffe2bf,2.4,[-6,7,6],[0,0,0]);    // clé chaude
  panneau(3,6,0x9cc0ff,1.4,[8,2,-6],[0,0,0]);    // contre bleutée
  panneau(0.6,14,0xffffff,3.0,[0,8,1],[0,0,0]);  // néon de plafond, le long de la barre
  panneau(0.5,10,0xfff0dc,1.6,[7,4,4],[0,0,0]);  // néon latéral
  panneau(12,3,0x30353c,1,[0,-4,0],[0,0,0]);     // sol
  var pm = new THREE.PMREMGenerator(renderer);
  scene.environment = pm.fromScene(env, 0.02).texture;
  // le chrome voit une salle plus claire (murs gris, néons) : sinon il reflète le noir et paraît noir
  var salle = new THREE.Scene();
  var mur = new THREE.Mesh(new THREE.SphereGeometry(30, 32, 16), new THREE.MeshBasicMaterial({side:THREE.BackSide, vertexColors:true}));
  var pos = mur.geometry.attributes.position, cols = [];
  for (var i=0;i<pos.count;i++){ var h = pos.getY(i)*0.03333; var v = h > 0 ? 0.05 + h*0.06 : 0.025 + (h+1)*0.03; cols.push(v*0.95, v, v*1.06); }
  mur.geometry.setAttribute('color', new THREE.Float32BufferAttribute(cols, 3));
  salle.add(mur);
  env.children.slice().forEach(function(m){ salle.add(m.clone()); });
  // néons longs parallèles à la barre : ils dessinent des filets de lumière le long du manchon
  [[-2.5,7,5],[2,7.5,6],[7,3,3],[-7,1.5,1.5],[4,-5,0.6]].forEach(function(p){
    var m = new THREE.Mesh(new THREE.BoxGeometry(0.45,0.45,40), new THREE.MeshBasicMaterial({color:new THREE.Color(0xfff6ea).multiplyScalar(p[2])}));
    m.position.set(p[0],p[1],0); salle.add(m);
  });
  envChrome = pm.fromScene(salle, 0.01).texture;
  pm.dispose();
})();

/* ---------- Bruit et petites textures ---------- */
var graine = 7;
function alea(){ graine = (graine * 16807) % 2147483647; return (graine - 1) / 2147483646; }
function canvasBruit(n, cellule){
  var cv = document.createElement('canvas'); cv.width = cv.height = n;
  var x = cv.getContext('2d',{willReadFrequently:true});
  var p = document.createElement('canvas'); var k = Math.max(2, Math.round(n / cellule)); p.width = p.height = k;
  var px = p.getContext('2d',{willReadFrequently:true}), id = px.createImageData(k,k);
  for (var i=0;i<k*k;i++){ var v = 110 + alea()*90; id.data[i*4]=id.data[i*4+1]=id.data[i*4+2]=v; id.data[i*4+3]=255; }
  px.putImageData(id,0,0);
  x.imageSmoothingEnabled = true; x.imageSmoothingQuality = 'high';
  x.drawImage(p,0,0,n,n);
  return cv;
}
function tourner(points, seg){ // profil [rayon, z] → solide de révolution autour de l'axe z
  var g = new THREE.LatheGeometry(points.map(function(p){ return new THREE.Vector2(p[0], p[1]); }), seg || 96);
  g.rotateX(Math.PI/2);
  return g;
}

/* ---------- Le disque ---------- */
var R = 1; // rayon du disque (225 mm)
var plaque = new THREE.Group();
plaque.position.set(0, 1, 0);
scene.add(plaque);

// Corps : profil tourné (moyeu, face en creux, rebord large qui porte les inscriptions du fabricant)
var profil = [
  [0.115,-0.085],[0.115,0.085],[0.125,0.095],[0.205,0.095],[0.245,0.052],[0.26,0.045],
  [0.805,0.045],[0.819,0.058],[0.83,0.085],[0.975,0.085],[0.993,0.072],[1.0,0.05],
  [1.0,-0.05],[0.993,-0.072],[0.975,-0.085],[0.83,-0.085],[0.805,-0.045],
  [0.26,-0.045],[0.205,-0.095],[0.125,-0.095],[0.115,-0.085]
].reverse();
var latheGeo = tourner(profil, 160);
// fonte du corps : grain et usure procéduraux (bruit 3D lissé, en coordonnées objet : aucun texel, aucun bloc)
var matCorps = new THREE.MeshStandardMaterial({color:new THREE.Color('#222327'), roughness:0.62, metalness:0.55, envMapIntensity:1.0});
matCorps.onBeforeCompile = function(sh){
  sh.vertexShader = 'varying vec3 vPo;\n' + sh.vertexShader.replace('#include <begin_vertex>', '#include <begin_vertex>\n vPo = position;');
  sh.fragmentShader = 'varying vec3 vPo;\n' +
    'float hs(vec3 p){ p = fract(p*0.3183099+0.1); p *= 17.0; return fract(p.x*p.y*p.z*(p.x+p.y+p.z)); }\n' +
    'float vn(vec3 x){ vec3 i = floor(x), f = fract(x); f = f*f*f*(f*(f*6.0-15.0)+10.0);\n' +
    ' return mix(mix(mix(hs(i),hs(i+vec3(1,0,0)),f.x),mix(hs(i+vec3(0,1,0)),hs(i+vec3(1,1,0)),f.x),f.y),\n' +
    '            mix(mix(hs(i+vec3(0,0,1)),hs(i+vec3(1,0,1)),f.x),mix(hs(i+vec3(0,1,1)),hs(i+vec3(1,1,1)),f.x),f.y),f.z); }\n' +
    'float fbm(vec3 p){ return 0.5*vn(p) + 0.25*vn(p*2.03+3.1) + 0.125*vn(p*4.07+7.7) + 0.125*vn(p*8.1+1.3); }\n' +
    sh.fragmentShader
      .replace('#include <map_fragment>', '#include <map_fragment>\n' +
        ' float nG = fbm(vPo*7.0), nF = fbm(vPo*55.0);\n' +
        ' float rr = length(vPo.xy), az = abs(vPo.z);\n' +
        // usure : arêtes du rebord (tranche et chanfreins) un peu plus claires, par plaques douces
        ' float usure = smoothstep(0.955,0.995,rr) * smoothstep(0.045,0.08,az) * smoothstep(0.42,0.7,nG);\n' +
        ' diffuseColor.rgb *= 0.86 + 0.28*nG + 0.12*(nF-0.5);\n' +
        ' diffuseColor.rgb = mix(diffuseColor.rgb, vec3(0.2,0.205,0.215), usure*0.55);')
      .replace('#include <roughnessmap_fragment>', '#include <roughnessmap_fragment>\n roughnessFactor = clamp(roughnessFactor + (nF-0.5)*0.16 + (nG-0.5)*0.12 - usure*0.22, 0.2, 1.0);');
};
var corps = new THREE.Mesh(latheGeo, matCorps);
plaque.add(corps);

// Faces texturées (relief moulé + peinture) : anneaux avec UV planes communes (rayon 1)
function anneau(r0, r1, z){
  var g = new THREE.RingGeometry(r0, r1, 160, 6);
  var pos = g.attributes.position, uv = g.attributes.uv;
  for (var i=0;i<pos.count;i++){ uv.setXY(i, pos.getX(i)/(2*R)+0.5, pos.getY(i)/(2*R)+0.5); }
  g.translate(0,0,z);
  return g;
}
var TX = 2048;
var cvCouleur = document.createElement('canvas'), cvNormale = document.createElement('canvas'), cvRugo = document.createElement('canvas');
[cvCouleur,cvNormale,cvRugo].forEach(function(c){ c.width = c.height = TX; });
var texCouleur = new THREE.CanvasTexture(cvCouleur); texCouleur.colorSpace = THREE.SRGBColorSpace;
var texNormale = new THREE.CanvasTexture(cvNormale);
var texRugo = new THREE.CanvasTexture(cvRugo);   // vert = rugosité, bleu = métal
[texCouleur,texNormale,texRugo].forEach(function(tx){ tx.anisotropy = renderer.capabilities.getMaxAnisotropy(); });
var matFace = new THREE.MeshStandardMaterial({map:texCouleur, normalMap:texNormale, normalScale:new THREE.Vector2(1.4,1.4),
  roughnessMap:texRugo, roughness:1, metalnessMap:texRugo, metalness:1, envMapIntensity:0.9,
  polygonOffset:true, polygonOffsetFactor:-1, polygonOffsetUnits:-1});
var face = new THREE.Mesh(anneau(0.26, 0.805, 0.0452), matFace);
var rebord = new THREE.Mesh(anneau(0.83, 0.975, 0.0852), matFace);
plaque.add(face); plaque.add(rebord);

/* ---------- Barre : manchon chromé, collier à came ---------- */
var matAcier = new THREE.MeshStandardMaterial({color:0xb9bdc2, roughness:0.28, metalness:1, envMap:envChrome, envMapIntensity:1.2});
var matChrome = new THREE.MeshStandardMaterial({color:0xe4e7ea, roughness:0.08, metalness:1, envMap:envChrome, envMapIntensity:1.6});
function axe(geo, mat){ var m = new THREE.Mesh(geo, mat); m.position.set(0,1,0); scene.add(m); return m; }
// manchon : chanfrein de bout, bouchon en retrait, deux gorges près du bout, gorge au ras du collier
var ZB = parseFloat(Q.get('zb')) || 0.3;
var manchon = axe(tourner([
  [0,-1.55],[0.111,-1.55],
  [0.111,0.235],[0.106,0.24],[0.106,0.25],[0.111,0.255],
  [0.111,ZB-0.15],[0.104,ZB-0.145],[0.104,ZB-0.132],[0.111,ZB-0.127],
  [0.111,ZB-0.098],[0.104,ZB-0.093],[0.104,ZB-0.08],[0.111,ZB-0.075],
  [0.111,ZB-0.014],[0.099,ZB-0.001],[0,ZB-0.001]
], 96), matChrome);
// bouchon du manchon : disque plat satiné (un creux chromé renvoyait un reflet en « c »)
var bouchon = new THREE.Mesh(new THREE.CircleGeometry(0.084, 48), new THREE.MeshStandardMaterial({color:0x9a9ea4, roughness:0.45, metalness:1, envMap:envChrome, envMapIntensity:1.0}));
bouchon.position.set(0, 1, ZB); scene.add(bouchon);
var bague = axe(tourner([[0,-1.72],[0.19,-1.72],[0.2,-1.71],[0.2,-1.56],[0.19,-1.55],[0,-1.55]], 64), matAcier); // bague
// fût : 1,31 m entre les bagues (5,82 unités), l'autre bout de la barre est chargé pareil
var LFUT = 5.82, ZMIL = -1.72 - LFUT/2;
var fut = new THREE.Mesh(new THREE.CylinderGeometry(0.064, 0.064, LFUT, 32), matAcier);
fut.rotation.x = Math.PI/2; fut.position.set(0,1,ZMIL); scene.add(fut);
// collier à levier : anneau en nylon bleu, oreilles de charnière, long levier chromé qui épouse l'anneau
// (ouvert, il pivote sur l'axe de la charnière et son bout se soulève ; fermé, il est à plat contre l'anneau)
var matNylon = new THREE.MeshStandardMaterial({color:0x2f6fb5, roughness:0.5, metalness:0, envMapIntensity:1.1});
var matLevier = new THREE.MeshStandardMaterial({color:0xd4d8dd, roughness:0.22, metalness:1, envMap:envChrome, envMapIntensity:1.3});
var collier = new THREE.Group(); collier.position.set(0,1,0); scene.add(collier);
var z0 = 0.098, z1 = 0.222, zm = (z0+z1)/2;
var RA = 0.197;   // rayon extérieur de l'anneau
var anneauC = new THREE.Mesh(tourner([[0.113,z0],[0.178,z0],[0.193,z0+0.012],[RA,z0+0.03],[RA,z1-0.03],[0.193,z1-0.012],[0.178,z1],[0.113,z1]], 96), matNylon);
collier.add(anneauC);
// levier à came : une lame cintrée qui épouse l'anneau (même centre), articulée sur une charnière à droite.
// Fermé, il se couche sur le pourtour de l'anneau, de la charnière jusqu'au-dessus du moyeu, côté gauche ;
// ouvert, il pivote sur l'axe de la charnière et sa prise s'écarte de l'anneau.
var LZ = z1 - z0, zL = 0.07;                 // largeur de l'anneau, largeur du levier (entre les deux oreilles)
var TH_A = 12*Math.PI/180, TH_B = 138*Math.PI/180;         // la lame va de la charnière (à droite) jusqu'en haut à gauche
var RL0 = RA + 0.004, RL1 = RA + 0.03;       // la lame, plaquée sur l'anneau
var RH = RA + 0.022;                         // axe de la charnière
var CH = new THREE.Vector3(Math.cos(TH_A)*RH, Math.sin(TH_A)*RH, 0);
// chape de charnière : un bloc bleu moulé avec l'anneau, deux oreilles de part et d'autre du levier
var chape = new THREE.Mesh(new THREE.BoxGeometry(0.05, 0.06, LZ - 0.012), matNylon);
chape.position.set(Math.cos(TH_A)*(RA+0.004), Math.sin(TH_A)*(RA+0.004), zm); chape.rotation.z = TH_A; collier.add(chape);
[zm + zL/2 + 0.012, zm - zL/2 - 0.012].forEach(function(z){
  var bout = new THREE.Mesh(new THREE.CylinderGeometry(0.03, 0.03, 0.02, 28), matNylon);
  bout.rotation.x = Math.PI/2; bout.position.set(CH.x, CH.y, z); collier.add(bout);
});
var axeL = new THREE.Mesh(new THREE.CylinderGeometry(0.011, 0.011, LZ + 0.004, 16), matLevier);
axeL.rotation.x = Math.PI/2; axeL.position.set(CH.x, CH.y, zm); collier.add(axeL);
var levierG = new THREE.Group(); levierG.position.set(CH.x, CH.y, zm); collier.add(levierG);
var oeil = new THREE.Mesh(new THREE.CylinderGeometry(0.024, 0.024, zL, 24), matLevier);
oeil.rotation.x = Math.PI/2; levierG.add(oeil);
var formeL = new THREE.Shape();
formeL.absarc(0, 0, RL1, TH_A + 0.05, TH_B, false);
formeL.absarc(0, 0, RL0, TH_B, TH_A + 0.05, true);
var lameGeo = new THREE.ExtrudeGeometry(formeL, {depth:zL - 0.01, bevelEnabled:true, bevelThickness:0.005, bevelSize:0.004, bevelSegments:2, curveSegments:48});
lameGeo.translate(-CH.x, -CH.y, -(zL - 0.01)/2);
var lame = new THREE.Mesh(lameGeo, matLevier); levierG.add(lame);
// prise : le bout de la lame se relève un peu, juste ce qu'il faut pour y glisser le pouce
var prise = new THREE.Mesh(new THREE.BoxGeometry(0.022, 0.045, zL), matLevier);
var rp = RL1 + 0.012;
prise.position.set(Math.cos(TH_B)*rp - CH.x, Math.sin(TH_B)*rp - CH.y, 0); prise.rotation.z = TH_B - Math.PI/2 - 0.35; levierG.add(prise);

/* ---------- L'autre bout de la barre : symétrique (miroir autour du milieu du fût) ---------- */
var loin = new THREE.Group(); loin.position.z = 2*ZMIL; loin.scale.z = -1; scene.add(loin);
[manchon, bague, bouchon].forEach(function(m){ loin.add(m.clone()); });
var collierLoin = collier.clone(); loin.add(collierLoin);
var corpsLoin = corps.clone(); corpsLoin.position.set(0,1,0); loin.add(corpsLoin);

/* ---------- Sol : lisse, qui se fond dans le fond, ombre de contact douce ---------- */
function texRadiale(w, h, stops){
  var cv = document.createElement('canvas'); cv.width = w; cv.height = h;
  var x = cv.getContext('2d');
  x.save(); x.translate(w/2, h/2); x.scale(1, h/w);
  var g = x.createRadialGradient(0,0,0,0,0,w/2);
  stops.forEach(function(s){ g.addColorStop(s[0], s[1]); });
  x.fillStyle = g; x.fillRect(-w/2, -w/2, w, w); x.restore();
  return new THREE.CanvasTexture(cv);
}
var sol = new THREE.Mesh(new THREE.PlaneGeometry(14, 8), new THREE.MeshBasicMaterial({
  color:0x20252b, transparent:true, depthWrite:false, toneMapped:false,
  alphaMap:texRadiale(512, 292, [[0,'#fff'],[0.35,'#a0a0a0'],[0.7,'#303030'],[1,'#000']])}));
sol.rotation.x = -Math.PI/2; sol.position.set(0, 0, -0.6); scene.add(sol);
function ombre(w, d, x, z, force){
  var m = new THREE.Mesh(new THREE.PlaneGeometry(w, d), new THREE.MeshBasicMaterial({
    color:0x000000, transparent:true, opacity:force, depthWrite:false, toneMapped:false,
    alphaMap:texRadiale(256, 256, [[0,'#fff'],[0.4,'#9a9a9a'],[0.75,'#2a2a2a'],[1,'#000']])}));
  m.rotation.x = -Math.PI/2; m.position.set(x, 0.002, z); scene.add(m); return m;
}
var oP1 = ombre(2.6, 0.9, 0.05, 0.02, 0.55);   // ombre portée large et douce
var oP2 = ombre(1.1, 0.26, 0, 0, 0.8);         // contact du disque
var oB = ombre(0.9, LFUT+2.6, 0.25, ZMIL, 0.16);   // la barre
var oL = ombre(2.4, 0.8, 0.05, 2*ZMIL + 1.455, 0.45);     // l'autre disque
var barreG = new THREE.Group(); scene.add(barreG);
[manchon, bague, bouchon, fut, collier, loin, oB, oL].forEach(function(m){ barreG.add(m); });
// la face marquée (+z) regarde l'extérieur : le manchon dépasse vers la caméra, le collier serre le disque de ce
// côté-là, le fût et l'autre disque partent derrière (côté -z), comme on charge une barre en salle
var DECAL = 1.55 - 0.095;
barreG.position.z = DECAL; collier.position.z = collierLoin.position.z = corpsLoin.position.z = -DECAL;

/* ---------- Lumières ---------- */
var cle = new THREE.DirectionalLight(0xffe4c4, 3.4);
scene.add(cle); scene.add(cle.target); cle.target.position.set(0,1,0);
var contre = new THREE.DirectionalLight(0x8fb4ff, 2.2); contre.position.set(5,6,-6); scene.add(contre);
// liseré : lumière froide rasante, presque dans le dos, qui dessine la tranche du disque
var lisere = new THREE.DirectionalLight(0xd6e4ff, 5.5); lisere.position.set(7, 4.5, -1.2); scene.add(lisere);
var lisere2 = new THREE.DirectionalLight(0xffe6c8, 2.2); lisere2.position.set(-4, 7, -2); scene.add(lisere2);
var douce = new THREE.HemisphereLight(0x9aa3ad, 0x101215, 0.6); scene.add(douce);

/* ---------- Inscriptions moulées : carte de hauteur → normale, couleur, rugosité ---------- */
var POLICE = 'Archivo, "Arial Narrow", Arial, sans-serif';
function fonte(x, poids, taille, etroit){
  x.font = poids + ' ' + taille + 'px ' + POLICE;
  try{ x.fontStretch = etroit || 'normal'; }catch(e){}
}
function largeur(x, s){ return x.measureText(s).width; }

// place une ligne centrée à la hauteur y (unités disque) en tenant dans la corde
function ligne(x, s, y, taille, poids, rMax, espace){
  var S = TX/2; // px par unité
  var demi = taille*0.36;
  var yy = Math.max(Math.abs(y - demi), Math.abs(y + demi));
  var corde = 2*Math.sqrt(Math.max(0, rMax*rMax - yy*yy)) * 0.94;
  var tPx = taille*S, etroit = 'normal';
  x.letterSpacing = (espace||0)*tPx + 'px';
  fonte(x, poids, tPx, etroit);
  if (largeur(x,s) > corde*S){ etroit = 'semi-condensed'; fonte(x, poids, tPx, etroit); }
  if (largeur(x,s) > corde*S){ etroit = 'condensed'; fonte(x, poids, tPx, etroit); }
  while (largeur(x,s) > corde*S && tPx > 20){ tPx *= 0.97; fonte(x, poids, tPx, etroit); }
  x.textAlign = 'center'; x.textBaseline = 'middle';
  x.fillText(s, S, S - y*S + tPx*0.04);
  x.letterSpacing = '0px';
  return tPx / S;
}
function arc(x, s, r, centre, taille, poids, espace, dessous, angMax){
  var S = TX/2, ws, tot, sp, i;
  function mesurer(){
    fonte(x, poids, taille*S, 'normal');
    ws = []; tot = 0; sp = espace*taille*S;
    for (i=0;i<s.length;i++){ var w = largeur(x, s[i]) + sp; ws.push(w); tot += w; }
    tot -= sp;
  }
  mesurer();
  // texte long : on resserre l'espacement, puis on réduit la taille (jamais de coupe)
  if (angMax){
    while (tot/(r*S) > angMax && espace > 0.04){ espace -= 0.02; mesurer(); }
    while (tot/(r*S) > angMax && taille > 0.05){ taille *= 0.96; mesurer(); }
  }
  x.textAlign = 'center'; x.textBaseline = 'middle';
  var a = centre + (dessous ? -1 : 1) * (tot/2)/(r*S);
  for (i=0;i<s.length;i++){
    var am = a + (dessous ? 1 : -1) * ((ws[i]-sp)/2)/(r*S);
    x.save();
    x.translate(S + Math.cos(am)*r*S, S - Math.sin(am)*r*S);
    x.rotate(dessous ? (Math.PI*1.5 - am) : (Math.PI/2 - am));
    x.fillText(s[i], 0, 0);
    x.restore();
    a += (dessous ? 1 : -1) * ws[i]/(r*S);
  }
}
var hCv = document.createElement('canvas'); hCv.width = hCv.height = TX;
var bruitGros = canvasBruit(TX, 90), bruitFin = canvasBruit(TX, 6), bruitMoyen = canvasBruit(TX, 22);

// Grille fixe (unités disque, rayon 1) : mêmes hauteurs de lignes pour tous les tirages
var GRILLE = {
  an:{r:0.655, taille:0.14},
  a:{y:0.485, taille:0.16, poids:850},
  b:{y:0.345, taille:0.11, poids:750},
  c:{y:-0.382, taille:0.11, poids:750, rmax:0.68},   // plus étroite : la barre passe juste au-dessus, à droite
  d:{y:-0.497, taille:0.15, poids:850},
  e:{y:-0.647, taille:0.11, poids:800},
  rmax:0.8
};

function graverFaits(f){
  graine = 11 + idx*97;
  var S = TX/2;
  // 1) masques nets : lettres peintes craie (L) et dorées (O)
  function calque(){ var c = document.createElement('canvas'); c.width = c.height = TX; var x = c.getContext('2d',{willReadFrequently:true}); x.fillStyle = '#fff'; return x; }
  var L = calque(), O = calque();
  var G = GRILLE;
  arc(O, D.an, G.an.r, Math.PI/2, G.an.taille, 900, 0.12, false);
  if (f.a) ligne(L, f.a, G.a.y, G.a.taille, G.a.poids, G.rmax, 0.01);
  if (f.b) ligne(L, f.b, G.b.y, G.b.taille, G.b.poids, G.rmax, 0.02);
  if (f.c) ligne(L, f.c, G.c.y, G.c.taille, G.c.poids, G.c.rmax, 0.01);
  if (f.d) ligne(L, f.d, G.d.y, G.d.taille, G.d.poids, G.rmax, 0.01);
  if (f.e) ligne(O, f.e, G.e.y, G.e.taille, G.e.poids, G.rmax, 0.02);
  // inscriptions du fabricant, en relief sur le rebord
  arc(L, 'TRAINBASE', 0.9, Math.PI/2, 0.1, 800, 0.22, false);
  // en bas du rebord : le pseudo de l'utilisateur, lisible de gauche à droite
  arc(L, TIRAGES[idx].pseudo || '', 0.9, Math.PI*1.5, 0.1, 800, 0.22, true, 1.25);

  var nL = L.getImageData(0,0,TX,TX).data, nO = O.getImageData(0,0,TX,TX).data;
  // relief : union adoucie des deux calques
  var hx = hCv.getContext('2d',{willReadFrequently:true});
  hx.fillStyle = '#000'; hx.fillRect(0,0,TX,TX);
  hx.filter = 'blur(3px)'; hx.drawImage(L.canvas,0,0); hx.drawImage(O.canvas,0,0); hx.filter = 'none';
  var douceH = hx.getImageData(0,0,TX,TX).data;
  var gros = bruitGros.getContext('2d',{willReadFrequently:true}).getImageData(0,0,TX,TX).data;
  var moyen = bruitMoyen.getContext('2d',{willReadFrequently:true}).getImageData(0,0,TX,TX).data;
  var fin = bruitFin.getContext('2d',{willReadFrequently:true}).getImageData(0,0,TX,TX).data;

  var H = new Float32Array(TX*TX);
  for (var i=0, n=TX*TX; i<n; i++){
    var j = i*4;
    H[i] = douceH[j]/255 + (gros[j]-160)/255*0.10 + (fin[j]-160)/255*0.06 + (alea()-0.5)*0.03;
  }
  // 2) normale (Sobel) + couleur + rugosité/métal
  var nX = cvNormale.getContext('2d',{willReadFrequently:true}), nImg = nX.createImageData(TX,TX), nd = nImg.data;
  var cX = cvCouleur.getContext('2d',{willReadFrequently:true}), cImg = cX.createImageData(TX,TX), cd = cImg.data;
  var rX = cvRugo.getContext('2d',{willReadFrequently:true}), rImg = rX.createImageData(TX,TX), rd = rImg.data;
  var force = 5.0;
  // craie #ece8df et or #d9b45a (sRGB)
  var CR = [236,232,223], OR = [217,180,90];
  for (var y=0; y<TX; y++){
    var ym = y>0? y-1 : y, yp = y<TX-1? y+1 : y;
    for (var x=0; x<TX; x++){
      var xm = x>0? x-1 : x, xp = x<TX-1? x+1 : x;
      var o = y*TX + x;
      var dx = (H[y*TX+xp] - H[y*TX+xm]) * force;
      var dy = (H[yp*TX+x] - H[ym*TX+x]) * force;
      var nx = -dx, ny = dy, nz = 1, l = Math.sqrt(nx*nx+ny*ny+nz*nz);
      var q = o*4;
      nd[q] = (nx/l*0.5+0.5)*255; nd[q+1] = (ny/l*0.5+0.5)*255; nd[q+2] = (nz/l*0.5+0.5)*255; nd[q+3] = 255;
      var g = (gros[q]-160)/255, mo = (moyen[q]-160)/255, fi = (fin[q]-160)/255;
      // fonte nue
      var base = 34 + g*18 + fi*8;
      var cr = base, cg = base*1.01, cb = base*1.06, ru = 0.78 + fi*0.1, me = 0.55;
      // peinture : un peu usée (écaillures fines, voile là où les mains frottent)
      var mL = nL[q]/255, mO = nO[q]/255, m = Math.max(mL, mO);
      if (m > 0){
        var ecaille = Math.max(0, Math.min(1, (fi + mo*0.8 - 0.17) * 7));   // éclats
        var voile = 0.9 + g*0.35;                                          // salissure douce
        var a = m * (1 - 0.85*ecaille);
        var P = mO >= mL ? OR : CR;
        var k = Math.max(0.55, Math.min(1, voile));
        cr = mix(cr, P[0]*k, a); cg = mix(cg, P[1]*k, a); cb = mix(cb, P[2]*k, a);
        ru = mix(ru, mO >= mL ? 0.42 : 0.62, a); me = mix(me, mO >= mL ? 0.35 : 0.0, a);
      }
      cd[q] = cr; cd[q+1] = cg; cd[q+2] = cb; cd[q+3] = 255;
      rd[q] = 0; rd[q+1] = Math.max(0, Math.min(255, ru*255)); rd[q+2] = Math.max(0, Math.min(255, me*255)); rd[q+3] = 255;
    }
  }
  nX.putImageData(nImg,0,0); cX.putImageData(cImg,0,0); rX.putImageData(rImg,0,0);
  texNormale.needsUpdate = texCouleur.needsUpdate = texRugo.needsUpdate = true;
}

/* ---------- Mise en scène (fonction pure du temps) ---------- */
function lisse(a){ a = Math.max(0, Math.min(1, a)); return a*a*a*(a*(a*6-15)+10); }
function mix(a,b,k){ return a + (b-a)*k; }
var largeurVue = 1, hauteurVue = 1;
function deg(x){ return THREE.MathUtils.degToRad(x); }
function reglage(k, v){ var x = parseFloat(Q.get(k)); return isFinite(x) ? x : v; } // réglages de test (?az=…)
// Plan final : trois-quarts sur la face extérieure, un peu au-dessus. Le manchon sort du moyeu (collier verrouillé)
// vers la droite en légère diagonale descendante, entre les lignes de texte ; le disque remplit la hauteur entre le
// titre et le bas, sans jamais passer sous le titre (le cadrage est recalculé à chaque image).
var AZ_FIN = deg(reglage('az', -35)), EL_FIN = deg(reglage('el', 13.5));
var AZ_0 = deg(reglage('az0', -58)), EL_0 = deg(reglage('el0', 8));
var MARGE_X = reglage('mx', 0.03);                    // marge latérale du disque
var MARGE_D = reglage('mxr', 0.03);
var BAS = reglage('bas', 0.9);                           // part de l'espace libre laissée au-dessus du disque
var cadre = {x0:MARGE_X, x1:1-MARGE_D, y0:0.16, y1:0.9};
var cible = new THREE.Vector3(0, 1, 0);
var ROLL = deg(reglage('roll', 10));   // redresse le texte gravé (lecture presque à l'horizontale)
function placer(az, el, d){
  camera.position.set(cible.x + Math.sin(az)*Math.cos(el)*d, cible.y + Math.sin(el)*d, cible.z + Math.cos(az)*Math.cos(el)*d);
  camera.up.set(Math.sin(ROLL), Math.cos(ROLL), 0);
  camera.lookAt(cible);
}
// points qui doivent tenir dans le cadre à tout instant : contour du disque (deux faces) ; la barre, elle, peut sortir du cadre
function cercle(r, z, n){ var o = []; for (var i=0;i<n;i++){ var a = i/n*Math.PI*2; o.push(new THREE.Vector3(r*Math.cos(a), 1+r*Math.sin(a), z)); } return o; }
var aCadrer = cercle(1, 0.085, 72).concat(cercle(1, -0.085, 72));                 // plan final : le disque seul
var cadreLarge = aCadrer.concat(cercle(1, Z_DEPART+0.085, 48), cercle(0.12, 1.76, 16));  // l'enfilage : disque au départ, bout du manchon
var cadreCollier = cercle(0.9, 0.09, 48).concat(cercle(0.12, 0.7, 16)); // le verrouillage, de plus près : moyeu, collier, face autour
// image partagée : on cadre la couronne des inscriptions (rayon 0,95) et non le bord du disque : le disque est plus
// grand, sa tranche peut frôler les bords de l'image, et tout le texte moulé reste dans la zone sûre d'Instagram
var cadrePartage = cercle(0.95, 0.085, 72).concat(cercle(0.95, 0.045, 72));
var JEUX = {f:PARTAGE ? cadrePartage : aCadrer, l:cadreLarge, c:cadreCollier};
function mesurerCadre(){
  var r = tel.getBoundingClientRect();
  var tb = document.querySelector('.titre').getBoundingClientRect();
  cadre.y0 = (tb.bottom - r.top + Math.max(14, r.height*0.025)) / r.height;   // sous le titre, avec une marge
  if (PARTAGE){
    // zone sûre en 1080×1920 : rien de moulé au-dessus de 250 px ni sous 1600 px (barre de réponse) ; marge de 15 px
    cadre.y0 = Math.max((tb.bottom - r.top + r.height*0.006) / r.height, 265/1920); cadre.y1 = 1585/1920;
    cadre.x0 = 0.015; cadre.x1 = 0.985;
  }
  else { cadre.y1 = 0.9; cadre.x0 = MARGE_X; cadre.x1 = 1 - MARGE_D; }
}
// Cadrage : pour un angle donné, la distance la plus courte qui fait tenir le disque dans le cadre, puis un décalage
// de l'image qui centre le disque dans ce cadre. Le décalage n'est qu'une translation de l'image : la taille ne dépend
// que de la distance.
var vTmp = new THREE.Vector3(), boite = {x0:0, x1:0, y0:0, y1:0};
function mesurer(pts){
  boite.x0 = boite.y0 = 9; boite.x1 = boite.y1 = -9;
  for (var i=0;i<pts.length;i++){
    vTmp.copy(pts[i]).project(camera);
    var sx = (vTmp.x+1)/2, sy = (1-vTmp.y)/2;
    if (sx < boite.x0) boite.x0 = sx; if (sx > boite.x1) boite.x1 = sx;
    if (sy < boite.y0) boite.y0 = sy; if (sy > boite.y1) boite.y1 = sy;
  }
}
var dCache = {};
function cadrer(az, el, jeu){
  jeu = jeu || 'f'; var pts = JEUX[jeu];
  var cle_ = jeu + largeurVue + 'x' + hauteurVue + ':' + az.toFixed(4) + ':' + el.toFixed(4);
  var c = dCache[cle_];
  if (!c){
    camera.clearViewOffset();
    var bas = 1.5, haut = 60, lw = cadre.x1 - cadre.x0, lh = cadre.y1 - cadre.y0;
    for (var it=0; it<26; it++){
      var d = (bas+haut)/2;
      placer(az, el, d); camera.updateMatrixWorld(); mesurer(pts);
      if (boite.x1 - boite.x0 <= lw && boite.y1 - boite.y0 <= lh) haut = d; else bas = d;
    }
    placer(az, el, haut); camera.updateMatrixWorld(); mesurer(pts);
    // l'espace vertical qui reste va surtout au-dessus du disque : la scène est posée en bas, la barre traverse le bas
    var libre = (cadre.y1 - cadre.y0) - (boite.y1 - boite.y0);
    c = dCache[cle_] = {d:haut, ox:((boite.x0+boite.x1)/2 - (cadre.x0+cadre.x1)/2), oy:(boite.y0 - (cadre.y0 + libre*(jeu === 'f' ? (PARTAGE ? 0.35 : BAS) : 0.5)))};
  }
  return c;
}
function phase(tt, T){ return Math.max(0, Math.min(1, (tt - T[0]) / (T[1] - T[0]))); }
var vCle = new THREE.Vector3();
function poser(tt){
  // 1) le disque glisse sur le manchon jusqu'à la bague (léger tassement au contact)
  var kD = phase(tt, T_DISQUE);
  var zD = mix(Z_DEPART, 0, lisse(kD));
  plaque.position.z = zD; oP1.position.z = zD + 0.02; oP2.position.z = zD;
  // 2) le collier arrive par le bout du manchon, levier ouvert, et vient au contact du disque
  var kC = phase(tt, T_COLLIER);
  var off = mix(2.6, 0, 1 - Math.pow(1 - kC, 3));
  collier.visible = kC > 0;   // il arrive du bord de l'image, le long du manchon
  collier.position.z = -DECAL + off;
  // 3) le levier se rabat d'un coup sec (il accélère, tape l'anneau, rebondit un peu, se pose à plat)
  var kL = phase(tt, T_LEVIER), ang;
  if (kL < 0.5) ang = OUV * (1 - Math.pow(kL/0.5, 2.4));
  else { var kb = (kL - 0.5)/0.5; ang = OUV * 0.1 * Math.sin(Math.PI*kb) * (1 - kb*0.4); }
  levierG.rotation.z = -ang;
  // 4) la caméra reste du côté extérieur : large sur l'enfilage, plus près pendant le verrouillage, puis le plan fixe
  var kA = lisse(phase(tt, T_CAM));
  var az = mix(AZ_0, AZ_FIN, kA), el = mix(EL_0, EL_FIN, kA);
  var wC = lisse(phase(tt, [0.45, 1.4])), wF = lisse(phase(tt, [1.95, T_CAM[1]]));
  cible.set(0, 1, 0);
  var cL = cadrer(az, el, 'l'), cC = cadrer(az, el, 'c'), cF = cadrer(az, el, 'f');
  var d = mix(mix(cL.d, cC.d, wC), cF.d, wF), ox = mix(mix(cL.ox, cC.ox, wC), cF.ox, wF), oy = mix(mix(cL.oy, cC.oy, wC), cF.oy, wF);
  camera.setViewOffset(largeurVue, hauteurVue, ox*largeurVue, oy*hauteurVue, largeurVue, hauteurVue);
  placer(az, el, d);
  // lumière : clé chaude rasante qui glisse un peu sur la face marquée et s'arrête pour le plan fixe
  var k = lisse(phase(tt, [0, DUREE]));
  var phi = deg(mix(112, 132, k)), beta = deg(mix(24, 30, k)), D = 12;
  vCle.set(-Math.cos(phi)*Math.cos(beta)*D, 1 + Math.max(0.4, Math.sin(phi)*Math.cos(beta)*D), Math.sin(beta)*D);
  cle.position.copy(vCle);
  cle.intensity = 3.2;
  barre.style.width = (Math.min(1, t/(DUREE + HOLD))*100).toFixed(1) + '%';
}

function redimensionner(){
  var r = tel.getBoundingClientRect();
  largeurVue = Math.max(1, r.width); hauteurVue = Math.max(1, r.height);
  renderer.setSize(largeurVue, hauteurVue, false);
  camera.aspect = largeurVue / hauteurVue;
  camera.updateProjectionMatrix();
  mesurerCadre();
  dCache = {};
}
var enPanne = false;
window.addEventListener('resize', function(){ if (enPanne) return; redimensionner(); poser(t); renderer.render(scene, camera); });

function choisir(n){
  idx = (n + TIRAGES.length) % TIRAGES.length;
  majRepli(); majPastille();
  graverFaits(TIRAGES[idx].f);
  t = reduit ? DUREE : 0;
}

function boucle(now){
  var dt = dernier ? Math.min(0.05, (now - dernier)/1000) : 0; dernier = now;
  if (!enPause && !attente && t < DUREE + HOLD){ t = Math.min(DUREE + HOLD, t + dt); poser(Math.min(t, DUREE)); renderer.render(scene, camera); }
  if (!attente) dire('t', {t:t, d:DUREE + HOLD});
  if (!attente && t >= DUREE + HOLD && !finDite){ finDite = true; dire('fin'); }
  requestAnimationFrame(boucle);
}

window.__play = function(tirage, secondes){
  var n = Math.max(1, Math.min(TIRAGES.length, tirage|0 || 1)) - 1;
  if (n !== idx || !window.__pret) { idx = n; majRepli(); majPastille(); graverFaits(TIRAGES[idx].f); }
  enPause = true; attente = false; t = Math.max(0, +secondes || 0);
  redimensionner(); poser(Math.min(t, DUREE)); renderer.render(scene, camera);
  return true;
};

brancherUI(function(){ enPause=false; finDite=false; choisir(0); }, function(){ enPause=false; finDite=false; choisir(0); });
window.addEventListener('message', function(ev){ var d = ev.data || {}; if (!d.bilan || enPanne) return;
  if (d.bilan === 'jouer'){ if (!window.__pret){ jouerDemande = true; return; } attente = false; enPause = false; finDite = false; t = reduit ? DUREE : 0; poser(Math.min(t, DUREE)); renderer.render(scene, camera); }
  else if (d.bilan === 'pause') enPause = true;
  else if (d.bilan === 'reprendre') enPause = false;
  else if (d.bilan === 'arret'){ attente = true; enPause = false; finDite = false; t = 0; poser(0); renderer.render(scene, camera); }
  else if (d.bilan === 'photo'){ attente = true; enPause = true; t = DUREE; poser(DUREE); renderer.render(scene, camera); THBilanEcran.photo(tel, renderer.domElement); }
  else if (d.bilan === 'cadre'){ THBilanEcran.cadre(tel, renderer.domElement); }
});

function demarrer(){
  try{
    redimensionner();
    choisir(0);
    if (PARTAGE) t = DUREE;
    poser(Math.min(t,DUREE)); renderer.render(scene, camera);
  }catch(e){ enPanne = true; renderer.domElement.style.display = 'none'; window.__pret = true; aPlat(); return; }
  window.__pret = true; if (jouerDemande) attente = false; dire('pret');
  requestAnimationFrame(boucle);
}
var polices = document.fonts ? Promise.all([
  document.fonts.load('900 100px Archivo'), document.fonts.load('800 100px Archivo'), document.fonts.load('700 100px Archivo')
]) : Promise.resolve();
Promise.race([polices, new Promise(function(r){ setTimeout(r, 2500); })]).then(demarrer, demarrer);

/* ---------- Interaction ---------- */
function brancherUI(suivant, precedent){
  var minuteur = null, long = false;
  tel.addEventListener('pointerdown', function(){
    long = false;
    minuteur = setTimeout(function(){ long = true; enPause = true; }, 380);
  });
  tel.addEventListener('pointerup', function(ev){
    clearTimeout(minuteur);
    if (long){ enPause = false; long = false; return; }
    suivant();
  });
  tel.addEventListener('pointercancel', function(){ clearTimeout(minuteur); if (long){ enPause = false; long = false; } });
}
});