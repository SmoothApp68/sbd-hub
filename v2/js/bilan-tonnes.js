
THBilanEcran.surDonnees(function(D){
'use strict';
(function(h){var q=new DOMParser().parseFromString(h,"text/html");while(q.body.firstChild)document.body.appendChild(document.adoptNode(q.body.firstChild));})("<div class=\"tel\" id=\"tel\">\n  <canvas id=\"c\" aria-hidden=\"true\"><\/canvas>\n  <div class=\"bar\"><i><b><\/b><\/i><\/div>\n  <div class=\"ex\"><\/div>\n\n  <section class=\"s\" id=\"s0\">\n    <div class=\"haut\"><p class=\"lab lab0\" id=\"lab0\"><\/p><p class=\"big big0\" id=\"g0\"><span id=\"n0\">0<\/span><small> t<\/small><\/p><p class=\"def0\" id=\"d0\"><\/p><p class=\"def0 prev0\" id=\"p0\"><\/p><\/div>\n    <p class=\"bas bas0\" id=\"b0\"><span id=\"b0a\"><\/span><br><small id=\"b0b\"><\/small><\/p>\n  <\/section>\n\n  <\/div>");
var $=function(s){return document.querySelector(s);};
var tel=$('#tel'),cv=$('#c');
var PAST=D.pastille||'',EMB=window.top!==window,M=THModele,O=D.objet;
var ERR='';function oops(where,e){ERR='Souci '+where+' : '+String(e&&e.message||e).slice(0,60);var x=document.querySelector('.ex');if(x){x.textContent='Souci '+where+' : '+String(e&&e.message||e).slice(0,60);x.style.color='#e8a090';}}
window.addEventListener('error',function(ev){oops('page',ev.message);});
var reduce=matchMedia('(prefers-reduced-motion: reduce)').matches;
var renderer=null;if(THBilanEcran.webgl()&&typeof THREE!=='undefined')try{renderer=new THREE.WebGLRenderer({canvas:cv,alpha:true,antialias:true,preserveDrawingBuffer:true});}catch(e){renderer=null;}
/* le nombre du compteur : `Modele.tonnesTexte`, la seule écriture d'un tonnage (l'unité est à part, plus petite) */
function nombreDeTonnes(t){return M.tonnesTexte(t*1000).replace(/\s*t$/,'');}
/* le texte final, sans la scène (pas de WebGL, ou une scène qui ne se construit pas) : le total et l'objet, tout faits par l'hôte */
function texteFinal(){
  $('.ex').textContent=D.sans3d;$('#n0').textContent=nombreDeTonnes(D.tonnes);$('#p0').textContent=D.note||'';$('#p0').style.display=D.note?'':'none';$('#p0').style.opacity=0.55;
  var ba=$('#b0a');ba.textContent='';var em=document.createElement('em');em.textContent=D.phrase;ba.appendChild(em);ba.style.opacity=1;
  $('#b0b').textContent=O.legende;$('#b0b').style.opacity=0.7;$('#g0').style.opacity=1;$('#g0').style.transform='none';$('#d0').style.opacity=0.72;
}
if(!renderer){cv.style.display='none';texteFinal();
  $('#s0').classList.add('on');document.querySelectorAll('.bar b').forEach(function(b){b.style.width='100%';});
  window.addEventListener('message',function(ev){var d=ev.data||{};if(d.bilan==='photo')THBilanEcran.dire('photo',{png:null});});
  THBilanEcran.dire('pret',{sans3d:true});
  return;}
renderer.shadowMap.enabled=true;renderer.shadowMap.type=THREE.PCFSoftShadowMap;
renderer.setClearColor(0x000000,0);
var scene=new THREE.Scene();
var camera=new THREE.PerspectiveCamera(32,1,0.1,60);
function size(){var w=cv.clientWidth||400,h=cv.clientHeight||400;renderer.setSize(w,h,false);camera.aspect=w/h;camera.updateProjectionMatrix();}
function lights(){
  if(ENV)scene.environment=ENV;
  scene.add(new THREE.HemisphereLight(0xe6edf7,0x20262e,0.7));
  var k=new THREE.DirectionalLight(0xfff0d6,0.85);k.position.set(3,6,4);scene.add(k);
  var r=new THREE.DirectionalLight(0x6fa0d6,0.8);r.position.set(-4,2.5,-3);scene.add(r);
}
function clamp(x,a,b){a=a===undefined?0:a;b=b===undefined?1:b;return Math.min(b,Math.max(a,x));}
function easeOut(u){return 1-Math.pow(1-u,3);}
function easeOutBack(u){var c=1.70158;return 1+(c+1)*Math.pow(u-1,3)+c*Math.pow(u-1,2);}
function plateGeo(R,h,r0){
  var b=Math.min(0.02*R/0.225,h*0.35),p=[];
  p.push(new THREE.Vector2(r0,-h/2),new THREE.Vector2(R-b,-h/2),new THREE.Vector2(R,-h/2+b),new THREE.Vector2(R,h/2-b),new THREE.Vector2(R-b,h/2),new THREE.Vector2(r0,h/2),new THREE.Vector2(r0,-h/2));
  return new THREE.LatheGeometry(p,56);
}
function txtTex(str,col){
  var c=document.createElement('canvas');c.width=c.height=128;var g=c.getContext('2d');
  g.fillStyle=col;g.font='800 30px Archivo,system-ui,sans-serif';g.textAlign='center';g.textBaseline='middle';
  g.fillText(str,64,24);
  g.save();g.translate(64,104);g.rotate(Math.PI);g.fillText(str,0,0);g.restore();
  return new THREE.CanvasTexture(c);
}

/* ---------- écran 1 : les tonnes (un objet réel, 4 à 10 exemplaires, tirage automatique) ---------- */
var variant=0;
/* L'objet de l'échelle (`bilans.js`, BILANS-V2 §1.2) : sa clé dit la scène (la piste, le parking, le dépôt, la marche) ; les nombres et les noms arrivent faits. */
var SCENE_DE={avion:{lay:'piste'},voiture:{lay:'parking'},autocar:{lay:'parking'},tram:{lay:'depot'},loco:{lay:'depot'},cheval:{lay:'marche',pas:'trot'},elephant:{lay:'marche'},hippo:{lay:'marche'}};
var CLE3D={locomotive:'loco',hippopotame:'hippo'}, CLE=CLE3D[O.cle]||O.cle;   /* 13/12/2026 : l'échelle des bilans nomme `locomotive` et `hippopotame`, la scène `loco` et `hippo` */
/* `N` : les objets DESSINÉS (seize au plus) ; `vrai` : le nombre du bilan, celui que dit la légende (le même que sur la plaque) */
var VAR=[{T:D.tonnes,m:O.masse,N:Math.min(O.n,16),vrai:O.n,obj:CLE,nom:O.pluriel.replace(/ /g,'\u00a0'),nom1:O.singulier.replace(/ /g,'\u00a0'),un:O.legende,lay:SCENE_DE[CLE].lay,pas:SCENE_DE[CLE].pas}];
var FILES={};FILES[CLE]=1;
var MODELS={};
function mt(c){return new THREE.MeshStandardMaterial({color:c,roughness:0.55,metalness:0.1,flatShading:true});}
function bx(w,h,d,c,x,y,z){var m=new THREE.Mesh(new THREE.BoxGeometry(w,h,d),mt(c));m.position.set(x,y,z);return m;}
function objGLB(k){var g=new THREE.Group();if(!MODELS[k]){g.add(bx(1,0.3,0.34,0xb8574a,0,0,0));return g;}var inner=MODELS[k].clone(true);inner.rotation.y=Math.PI/2;g.add(inner);return g;}
var OBJ={};Object.keys(FILES).forEach(function(k){OBJ[k]=function(){return objGLB(k);};});
function b64buf(b){var bin=atob(b),n=bin.length,u=new Uint8Array(n);for(var i=0;i<n;i++)u[i]=bin.charCodeAt(i);return u.buffer;}
function loadModels(){
  var keys=Object.keys(FILES);
  return Promise.all(keys.map(function(k){return new Promise(function(ok){
    var mgr=new THREE.LoadingManager();
    if(typeof THREE.GLTFLoader!=='function'){MODELS[k]=null;ok();return;}
    /* le GLB vient du dossier servi, à la demande ; un échec (hors ligne la première fois) = la boîte de secours, sans message */
    fetch('/bilan/'+k+'.glb').then(function(r){if(!r.ok)throw new Error('GLB '+r.status);return r.arrayBuffer();}).then(function(buf){
    try{new THREE.GLTFLoader(mgr).parse(buf,'',function(gl){gl.scene.traverse(function(o){if(o.isMesh&&o.material){o.material.envMapIntensity=0.9;if(k==='avion'){var ms=Array.isArray(o.material)?o.material:[o.material],nms=ms.map(function(m){var cl=new THREE.Color(0xe4e8ee);if(m.color&&!m.map){var L=0.2126*m.color.r+0.7152*m.color.g+0.0722*m.color.b;cl=m.color.clone();if(L<0.6)cl.lerp(new THREE.Color(0xe4e8ee),0.85-L*0.8);}
        var nm=new THREE.MeshStandardMaterial({map:m.map||null,color:m.map?new THREE.Color(1.12,1.1,1.06):cl,roughness:0.5,metalness:0,envMapIntensity:1.0,emissive:m.map?new THREE.Color(0xffffff):cl.clone().multiplyScalar(0.35),emissiveMap:m.map||null,emissiveIntensity:m.map?0.1:1,transparent:m.transparent,opacity:m.opacity,alphaTest:m.alphaTest,side:m.side,name:m.name});return nm;});o.material=Array.isArray(o.material)?nms:nms[0];}if(k==='elephant'||k==='hippo'||k==='cheval'){o.material.metalness=0;o.material.roughness=0.85;o.material.envMapIntensity=k==='hippo'?1.1:0.55;}o.castShadow=true;o.receiveShadow=true;}});MODELS[k]=gl.scene;mgr.onLoad=null;setTimeout(ok,60);},function(e){oops('modèle '+k,e);MODELS[k]=null;ok();});}catch(e){oops('modèle '+k,e);MODELS[k]=null;ok();}
    }).catch(function(e){MODELS[k]=null;ok();});
  });}));
}
/* éclairage par environnement : petite pièce de studio (3 softbox) cuite en reflets, pour que l'or et l'acier brillent */
var ENV=null;
function makeEnv(){
  var es=new THREE.Scene(),room=new THREE.Mesh(new THREE.BoxGeometry(20,20,20),new THREE.MeshBasicMaterial({color:0x3a4350,side:THREE.BackSide}));es.add(room);
  function panel(w,h,c,x,y,z){var m=new THREE.Mesh(new THREE.PlaneGeometry(w,h),new THREE.MeshBasicMaterial({color:c,side:THREE.DoubleSide}));m.position.set(x,y,z);m.lookAt(0,0,0);es.add(m);}
  panel(9,5,0xffffff,4,8,6);panel(3,10,0xfff0d0,-9,2,2);panel(8,3,0x9fc2ee,0,-4,-9);panel(5,5,0xcfd8e6,8,0,-4);
  try{var pm=new THREE.PMREMGenerator(renderer);ENV=pm.fromScene(es,0.04).texture;pm.dispose();}catch(e){ENV=null;oops('reflets',e);}
  es.traverse(function(o){if(o.geometry)o.geometry.dispose();if(o.material)o.material.dispose();});
}
function normalise(g){
  var bb=new THREE.Box3().setFromObject(g),sz=bb.getSize(new THREE.Vector3()),sc=1/sz.x;
  g.position.set(-(bb.min.x+bb.max.x)/2,-bb.min.y,-(bb.min.z+bb.max.z)/2);
  var hold=new THREE.Group();hold.add(g);hold.scale.setScalar(sc);
  var piv=new THREE.Group();piv.add(hold);return {obj:piv,h:sz.y*sc,w:sz.z*sc};
}
/* cadre la caméra pour que tous les points tiennent dans l'image, vue depuis la direction dir */
var _v=new THREE.Vector3();
function fitCam(pts,dir,tgt,mx,my){
  var lo=0.5,hi=80;
  for(var it=0;it<26;it++){var mid=(lo+hi)/2,ok=true;
    camera.position.copy(tgt).addScaledVector(dir,mid);camera.lookAt(tgt);camera.updateMatrixWorld();
    for(var i=0;i<pts.length&&ok;i++){_v.copy(pts[i]).project(camera);if(Math.abs(_v.x)>mx||Math.abs(_v.y)>my||_v.z>1)ok=false;}
    if(ok)hi=mid;else lo=mid;}
  camera.position.copy(tgt).addScaledVector(dir,hi);camera.lookAt(tgt);
}
/* ---------- mise en scène commune de l'écran 1 : fin d'après-midi (heure dorée), ciel dégradé, brume, sol texturé, soleil rasant ----------
   Une seule lumière directrice (soleil bas, chaud) + le ciel cuit en reflets (PMREM) : chaud sur les faces au soleil, froid dans les ombres.
   Tout est procédural (canvas) : aucun fichier à télécharger. Échelle : 1 unité = la longueur d'un objet ; MPU = mètres par unité. */
var SC1={
  zen:0x2f5c9a,mid:0x6f9ad0,hor:0xffc07c,loin:0xc9d0dc,brume:0xe0c9b0,sol:0x7a7266,soleil:0xffe2b4,
  /* soleil : élévation, et azimut compté depuis l'axe de la caméra (positif = à droite de l'image), en degrés */
  elev:22,azim:100,
  MODE:{
    /* dir : direction de la caméra (x, hauteur, z) ; hor : hauteur de l'horizon dans l'image (-1 bas, 1 haut) ; bande : où tiennent les objets */
    piste:{mpu:70,base:'dalle',tuile:24,dir:[0.9,0.12,0.42],hor:0.28,fov:62,bande:[-0.92,0.2],expo:1.4,cam:{p0:[3.4,0.6,4.9],p1:[3.0,0.85,1.7],t0:[-3.0,0.75,-0.3],t1:[-4.0,0.45,-0.3]}},
    parking:{mpu:5,base:'asphalte',tuile:4,dir:[0.5,0.6,1],hor:0.3,bande:[-0.92,0.22],expo:1.35},
    depot:{mpu:25,base:'ballast',tuile:3,dir:[0.6,0.55,1],hor:0.3,bande:[-0.92,0.22],expo:1.35},
    marche:{mpu:6,base:'savane',tuile:6,dir:[0.5,0.4,1],hor:0.3,bande:[-0.92,0.22],expo:1.35}
  }
};
function prng(seed){var a=seed>>>0;return function(){a|=0;a=a+0x6D2B79F5|0;var t=Math.imul(a^a>>>15,1|a);t=t+Math.imul(t^t>>>7,61|t)^t;return ((t^t>>>14)>>>0)/4294967296;};}
/* ciel : dégradé zénith → horizon, horizon plus chaud côté soleil, halo et disque du soleil, raccord exact avec la brume au ras du sol */
function skyMat(sunDir,fogCol,gain){
  return new THREE.ShaderMaterial({side:THREE.BackSide,depthWrite:false,fog:false,
    uniforms:{zen:{value:new THREE.Color(SC1.zen)},mid:{value:new THREE.Color(SC1.mid)},hor:{value:new THREE.Color(SC1.hor)},loin:{value:new THREE.Color(SC1.loin)},
      brume:{value:fogCol.clone()},sol:{value:new THREE.Color(SC1.sol)},sunc:{value:new THREE.Color(SC1.soleil)},sunDir:{value:sunDir.clone()},gain:{value:gain},bas:{value:gain>5?1:0}},
    vertexShader:'varying vec3 vDir;void main(){vDir=(modelMatrix*vec4(position,0.0)).xyz;gl_Position=projectionMatrix*modelViewMatrix*vec4(position,1.0);}',
    fragmentShader:[
      'uniform vec3 zen,mid,hor,loin,brume,sol,sunc,sunDir;uniform float gain,bas;varying vec3 vDir;',
      'void main(){vec3 d=normalize(vDir);float y=d.y;',
      ' vec2 a=normalize(d.xz+1e-5),b=normalize(sunDir.xz);float az=clamp(0.5+0.5*dot(a,b),0.0,1.0);',
      ' vec3 h=mix(loin,hor,pow(az,2.2));',
      ' vec3 c=mix(h,mid,smoothstep(0.015,0.16,y));c=mix(c,zen,smoothstep(0.12,0.45,y));',
      ' c=mix(brume,c,smoothstep(-0.005,0.06,y));',
      ' c=mix(c,sol,bas*(1.0-smoothstep(-0.12,0.0,y)));',
      ' float s=max(dot(d,normalize(sunDir)),0.0);',
      ' c+=sunc*(0.35*pow(s,6.0)+0.9*pow(s,48.0))*smoothstep(-0.08,0.02,y)+sunc*gain*smoothstep(0.99955,0.9998,s);',
      ' c=clamp(c,0.0,60.0);gl_FragColor=vec4(c,1.0);',
      ' #include <tonemapping_fragment>',
      ' #include <colorspace_fragment>',
      '}'].join('\n')});
}
var SKYENV={};
function skyEnv(sunDir,fogCol){
  var key=sunDir.toArray().map(function(v){return v.toFixed(3);}).join(',');
  if(SKYENV[key])return SKYENV[key];
  var es=new THREE.Scene(),m=new THREE.Mesh(new THREE.SphereGeometry(10,48,24),skyMat(sunDir,fogCol,6));es.add(m);
  var tex=null;try{var pm=new THREE.PMREMGenerator(renderer);tex=pm.fromScene(es,0.02).texture;pm.dispose();}catch(e){oops('ciel',e);}
  m.geometry.dispose();m.material.dispose();
  SKYENV[key]=tex;return tex;
}
/* --- textures de sol (canvas) : grain, taches, et la carte de relief tirée du même dessin --- */
function cnv(n){var c=document.createElement('canvas');c.width=c.height=n;return c;}
function grain(g,n,R,cols,cnt,smin,smax){for(var i=0;i<cnt;i++){g.fillStyle=cols[Math.floor(R()*cols.length)];var s=smin+R()*(smax-smin);g.fillRect(R()*n,R()*n,s,s);}}
function taches(g,n,R,col,cnt,rmin,rmax,amax){for(var i=0;i<cnt;i++){var x=R()*n,y=R()*n,r=rmin+R()*(rmax-rmin);
  [[0,0],[n,0],[-n,0],[0,n],[0,-n]].forEach(function(o){var gr=g.createRadialGradient(x+o[0],y+o[1],0,x+o[0],y+o[1],r);gr.addColorStop(0,col.replace('A',(amax*R()).toFixed(3)));gr.addColorStop(1,col.replace('A','0'));g.fillStyle=gr;g.fillRect(x+o[0]-r,y+o[1]-r,2*r,2*r);});}}
var SOLTEX={};
function solTex(kind){
  if(SOLTEX[kind])return SOLTEX[kind];
  var n=512,c=cnv(n),g=c.getContext('2d'),R=prng(kind.length*7919+11);
  if(kind==='asphalte'){g.fillStyle='#a4a39f';g.fillRect(0,0,n,n);taches(g,n,R,'rgba(40,40,44,A)',26,30,120,0.12);taches(g,n,R,'rgba(170,168,162,A)',18,20,90,0.2);
    grain(g,n,R,['#8a8a8a','#b4b2ac','#bdbab3','#7e7f82','#c4c1b9'],26000,1,2.2);}
  else if(kind==='dalle'){/* béton d'aire de stationnement : 2×2 dalles de teintes un peu différentes, joints creusés, taches, grain fin */
    var n2=n*2;c.width=c.height=n2;n=n2;var S=n/2,tint=['#8f8e88','#868580','#97968f','#8b8a84'];
    for(var a=0;a<4;a++){g.fillStyle=tint[a];g.fillRect((a%2)*S,Math.floor(a/2)*S,S,S);}
    taches(g,n,R,'rgba(40,40,44,A)',34,40,150,0.07);taches(g,n,R,'rgba(205,200,190,A)',22,40,140,0.16);
    grain(g,n,R,['#76766f','#a3a29b','#7f7e78','#abaaa3'],40000,1,2.2);
    g.fillStyle='rgba(20,20,22,.22)';for(var f=0;f<60;f++){g.fillRect(R()*n,R()*n,1,8+R()*28);g.fillRect(R()*n,R()*n,8+R()*28,1);}
    for(var q=0;q<=2;q++){var pa=Math.min(q*S,n-7);
      g.fillStyle='rgba(40,40,44,.7)';g.fillRect(pa,0,5,n);g.fillRect(0,pa,n,5);
      g.fillStyle='rgba(255,255,255,.16)';g.fillRect(pa+5,0,2,n);g.fillRect(0,pa+5,n,2);}}
  else if(kind==='herbe'){g.fillStyle='#737a5a';g.fillRect(0,0,n,n);
    for(var i=0;i<6;i++){g.fillStyle=i%2?'rgba(255,240,200,0.035)':'rgba(0,0,0,0.05)';g.fillRect(0,i*n/6,n,n/6);}
    taches(g,n,R,'rgba(130,120,80,A)',30,20,90,0.3);taches(g,n,R,'rgba(40,50,30,A)',30,20,80,0.3);
    for(i=0;i<9000;i++){g.strokeStyle=['#5d6338','#3d4426','#6e6a40','#535a30'][Math.floor(R()*4)];g.lineWidth=1;var x=R()*n,y=R()*n;g.beginPath();g.moveTo(x,y);g.lineTo(x+(R()-0.5)*3,y-2-R()*4);g.stroke();}}
  else if(kind==='savane'){g.fillStyle='#8a6d4a';g.fillRect(0,0,n,n);taches(g,n,R,'rgba(160,128,80,A)',30,20,110,0.5);taches(g,n,R,'rgba(90,70,45,A)',24,15,70,0.4);
    grain(g,n,R,['#7a5f40','#9c7c54','#6b5238','#a88a5e'],16000,1,2.5);
    for(i=0;i<5000;i++){g.strokeStyle=['#b8975a','#a3864c','#c9a96a','#8c7a44'][Math.floor(R()*4)];g.lineWidth=1;x=R()*n;y=R()*n;g.beginPath();g.moveTo(x,y);g.lineTo(x+(R()-0.5)*5,y-3-R()*6);g.stroke();}}
  else if(kind==='ballast'){g.fillStyle='#5a5853';g.fillRect(0,0,n,n);
    for(i=0;i<7000;i++){var v=60+Math.floor(R()*90),s=2+R()*5;g.fillStyle='rgb('+v+','+(v-3)+','+(v-8)+')';g.beginPath();g.ellipse(R()*n,R()*n,s,s*(0.6+R()*0.4),R()*3,0,7);g.fill();}
    taches(g,n,R,'rgba(60,40,25,A)',14,30,100,0.3);}
  var t=new THREE.CanvasTexture(c);t.wrapS=t.wrapT=THREE.RepeatWrapping;t.colorSpace=THREE.SRGBColorSpace;t.anisotropy=renderer.capabilities.getMaxAnisotropy();
  SOLTEX[kind]=t;return t;
}
/* la piste, le parking, les voies ou la piste de terre : un grand dessin posé sur le sol, aux bords fondus */
function infraTex(mode,area,slots,lanes,rows,w,sp,R){
  var W=area.x1-area.x0,H=area.z1-area.z0,CW=mode==='piste'?4096:2048,CH=Math.max(256,Math.min(2048,Math.round(CW*H/W/64)*64));
  var c=document.createElement('canvas');c.width=CW;c.height=CH;var g=c.getContext('2d');
  var kx=CW/W,kz=CH/H;function X(x){return (x-area.x0)*kx;}function Z(z){return (z-area.z0)*kz;}
  function rect(x0,z0,x1,z1,col){g.fillStyle=col;g.fillRect(X(x0),Z(z0),(x1-x0)*kx,(z1-z0)*kz);}
  function noise(cols,cnt,s){for(var i=0;i<cnt;i++){g.fillStyle=cols[Math.floor(R()*cols.length)];g.fillRect(R()*CW,R()*CH,s,s);}}
  function usure(a){/* peinture usée : on gratte au hasard */g.save();g.globalCompositeOperation='destination-out';for(var i=0;i<CW*CH/180;i++){g.fillStyle='rgba(0,0,0,'+(R()*a).toFixed(2)+')';g.fillRect(R()*CW,R()*CH,1+R()*2,1+R()*2);}g.restore();}
  var zl=function(l){return slots[l].z;},zs=slots.map(function(s){return s.z;}),zmin=Math.min.apply(0,zs),zmax=Math.max.apply(0,zs);
  if(mode==='piste'){
    /* aire de stationnement : lignes jaunes de guidage jusqu'aux postes, barres d'arrêt, numéros, gomme au toucher, taches d'huile */
    var pk='rgba(238,190,48,.95)',wh='rgba(236,234,228,.88)';
    slots.forEach(function(s2){for(var q=0;q<26;q++){var xx=s2.x-3.2+(R()-0.3)*1.6,zz=s2.z+(R()-0.5)*0.34;g.fillStyle='rgba(10,10,12,'+(0.07+R()*0.12).toFixed(2)+')';g.fillRect(X(xx),Z(zz),(0.25+R()*0.8)*kx,(0.008+R()*0.02)*kz);}
      var gr=g.createRadialGradient(X(s2.x+0.05),Z(s2.z),0,X(s2.x+0.05),Z(s2.z),0.38*kx);gr.addColorStop(0,'rgba(12,12,14,.34)');gr.addColorStop(1,'rgba(12,12,14,0)');g.fillStyle=gr;g.fillRect(X(s2.x-0.35),Z(s2.z-0.3),0.8*kx,0.6*kz);});
    slots.forEach(function(s2,k){var zc=s2.z,x0=s2.x-9;
      rect(x0,zc-0.017,s2.x+0.5,zc+0.017,pk);
      rect(s2.x+0.53,zc-0.12,s2.x+0.59,zc+0.12,pk);
      g.save();g.translate(X(s2.x+0.78),Z(zc));g.rotate(Math.PI/2);g.fillStyle='rgba(238,190,48,.9)';g.font='700 '+Math.round(0.11*kz)+'px Archivo,system-ui,sans-serif';g.textAlign='center';g.textBaseline='middle';g.fillText(String.fromCharCode(65+(k>>1))+(k%2+1),0,0);g.restore();
      [-1,1].forEach(function(sg){rect(s2.x-3.55,zc+sg*0.13-0.022,s2.x-3.0,zc+sg*0.13+0.022,wh);});});
    rect(area.x0+0.4,zmin-0.97,area.x1-0.5,zmin-0.93,wh);rect(area.x0+0.4,zmax+0.93,area.x1-0.5,zmax+0.97,wh);
    for(var xq=area.x0+0.6;xq<area.x1-0.6;xq+=1.2)rect(xq,zmax+1.5,xq+0.5,zmax+1.53,wh);
    /* axe de la voie de circulation devant les postes : ligne jaune continue, bords blancs en tirets */
    rect(area.x0+0.4,1.12,area.x1-0.4,1.17,pk);
    for(var xd=area.x0+0.6;xd<area.x1-0.6;xd+=0.9){rect(xd,1.62,xd+0.45,1.655,wh);rect(xd,0.64,xd+0.0,0.64,wh);}
    usure(0.4);
  } else if(mode==='parking'){
    var bw=w*1.6+0.1,laneZ=-(lanes/2+0.7)*bw;
    rect(area.x0+0.3,laneZ-0.75,area.x1-0.3,zmax+bw/2+0.45,'#2f3033');
    for(var i2=0;i2<60;i2++){var px=area.x0+R()*W,pz=laneZ+R()*(zmax-laneZ);var rr=0.2+R()*0.8;var gr=g.createRadialGradient(X(px),Z(pz),0,X(px),Z(pz),rr*kx);gr.addColorStop(0,'rgba('+(R()<0.5?'15,15,17':'80,78,74')+','+(0.1+R()*0.15).toFixed(2)+')');gr.addColorStop(1,'rgba(0,0,0,0)');g.fillStyle=gr;g.fillRect(X(px)-rr*kx,Z(pz)-rr*kx,2*rr*kx,2*rr*kx);}
    noise(['rgba(15,15,17,.4)','rgba(120,118,112,.28)','rgba(70,70,72,.3)'],CW*CH/3,1.6);
    var paint='rgba(238,236,228,.9)';
    for(var r3=0;r3<rows;r3++)for(var l3=0;l3<=lanes;l3++){var zb=(l3-lanes/2)*bw;rect(-r3*1.3-0.6,zb-0.012,-r3*1.3+0.6,zb+0.012,paint);}
    for(r3=0;r3<rows;r3++)rect(-r3*1.3-0.6-0.012,-lanes/2*bw,-r3*1.3-0.6+0.012,lanes/2*bw,paint);
    /* allée : axe en tirets, flèches */
    for(var xa=area.x0+0.5;xa<area.x1-0.5;xa+=0.7)rect(xa,laneZ-0.012,xa+0.4,laneZ+0.012,paint);
    [area.x0+2,0.4].forEach(function(ax){g.fillStyle=paint;g.beginPath();g.moveTo(X(ax+0.45),Z(laneZ+0.3));g.lineTo(X(ax+0.15),Z(laneZ+0.15));g.lineTo(X(ax+0.15),Z(laneZ+0.24));g.lineTo(X(ax-0.3),Z(laneZ+0.24));g.lineTo(X(ax-0.3),Z(laneZ+0.36));g.lineTo(X(ax+0.15),Z(laneZ+0.36));g.lineTo(X(ax+0.15),Z(laneZ+0.45));g.closePath();g.fill();});
    usure(0.6);
  } else if(mode==='depot'){
    /* lit de ballast clair sous chaque voie, terre et gravier entre les voies */
    rect(area.x0+0.3,zmin-w,area.x1-0.4,zmax+w,'#4f4a42');noise(['rgba(30,26,22,.4)','rgba(120,110,95,.3)'],CW*CH/3,2);
    for(var l2=0;l2<lanes;l2++){var z2=zl(l2);rect(area.x0+0.3,z2-w*0.62,0.9,z2+w*0.62,'#77736b');
      for(var q2=0;q2<CW*w*1.2*kz/10;q2++){var v=70+Math.floor(R()*110);g.fillStyle='rgb('+v+','+(v-4)+','+(v-10)+')';var bx2=X(area.x0+0.3+R()*(0.6-area.x0)),bz2=Z(z2+(R()-0.5)*w*1.2);g.fillRect(bx2,bz2,1.5+R()*2.5,1.5+R()*2);}
      g.fillStyle='rgba(40,30,22,.35)';g.fillRect(X(area.x0+0.3),Z(z2-w*0.3),X(0.9)-X(area.x0+0.3),w*0.6*kz);}
  } else {
    /* piste de terre battue où passe le troupeau */
    var g2=g.createLinearGradient(0,Z(zmin-1),0,Z(zmax+1));g2.addColorStop(0,'rgba(150,118,80,0)');g2.addColorStop(0.25,'rgba(150,118,80,.75)');g2.addColorStop(0.75,'rgba(150,118,80,.75)');g2.addColorStop(1,'rgba(150,118,80,0)');
    g.fillStyle=g2;g.fillRect(0,0,CW,CH);noise(['rgba(90,68,45,.45)','rgba(190,160,115,.35)'],CW*CH/3,2);
    for(var p=0;p<400;p++){g.fillStyle='rgba(70,52,34,'+(0.15+R()*0.2).toFixed(2)+')';g.beginPath();g.ellipse(R()*CW,Z(zmin-0.5+R()*(zmax-zmin+1)),2+R()*3,1.5+R()*2,R()*3,0,7);g.fill();}
  }
  /* bords fondus vers le sol de fond */
  g.save();g.globalCompositeOperation='destination-in';
  var fx=g.createLinearGradient(0,0,CW,0);fx.addColorStop(0,'rgba(0,0,0,0)');fx.addColorStop(0.08,'#000');fx.addColorStop(0.95,'#000');fx.addColorStop(1,'rgba(0,0,0,0)');g.fillStyle=fx;g.fillRect(0,0,CW,CH);
  var fz=g.createLinearGradient(0,0,0,CH);fz.addColorStop(0,'rgba(0,0,0,0)');fz.addColorStop(0.06,'#000');fz.addColorStop(0.94,'#000');fz.addColorStop(1,'rgba(0,0,0,0)');g.fillStyle=fz;g.fillRect(0,0,CW,CH);g.restore();
  var t=new THREE.CanvasTexture(c);t.colorSpace=THREE.SRGBColorSpace;t.anisotropy=renderer.capabilities.getMaxAnisotropy();return t;
}
var blobTex=null;
function blob(){if(blobTex)return blobTex;var c=cnv(128),g=c.getContext('2d'),gr=g.createRadialGradient(64,64,0,64,64,64);gr.addColorStop(0,'rgba(0,0,0,.85)');gr.addColorStop(0.45,'rgba(0,0,0,.45)');gr.addColorStop(1,'rgba(0,0,0,0)');g.fillStyle=gr;g.fillRect(0,0,128,128);blobTex=new THREE.CanvasTexture(c);return blobTex;}
var glowTex=null;
function glow(){if(glowTex)return glowTex;var c=cnv(64),g=c.getContext('2d'),gr=g.createRadialGradient(32,32,0,32,32,32);gr.addColorStop(0,'rgba(255,250,240,1)');gr.addColorStop(0.18,'rgba(255,225,170,.75)');gr.addColorStop(0.5,'rgba(255,190,120,.12)');gr.addColorStop(1,'rgba(255,190,120,0)');g.fillStyle=gr;g.fillRect(0,0,64,64);glowTex=new THREE.CanvasTexture(c);return glowTex;}
/* matériaux du modèle : ombres portées et reçues, reflets du ciel dosés par famille d'objets ; textures d'un ancien export remises au format attendu par three r160 */
function habille(o,kind){
  var ENVK={avion:1.5,voiture:1.0,autocar:1.0,tram:0.9,loco:0.8,elephant:0.45,hippo:0.8,cheval:0.45};
  o.traverse(function(m){if(!m.isMesh)return;m.castShadow=true;m.receiveShadow=true;
    (Array.isArray(m.material)?m.material:[m.material]).forEach(function(x){if(!x)return;
      if(x.envMapIntensity!==undefined)x.envMapIntensity=ENVK[kind]!=null?ENVK[kind]:0.8;
      ['map','emissiveMap','normalMap','roughnessMap','metalnessMap','aoMap'].forEach(function(k){var t=x[k];if(t&&t.isTexture&&(t.format===undefined||t.format===1022)){t.format=THREE.RGBAFormat;t.needsUpdate=true;}});
      if(x.flatShading){x.flatShading=false;x.needsUpdate=true;}});});
}
/* avion de secours (models.js absent) : silhouette de long-courrier, nez vers +x, longueur 1 */
function avionSecours(){
  var g=new THREE.Group(),blanc=new THREE.MeshPhysicalMaterial({color:0xeeeeec,roughness:0.32,metalness:0.15,clearcoat:0.6,clearcoatRoughness:0.25}),
    gris=new THREE.MeshStandardMaterial({color:0xb9bec5,roughness:0.35,metalness:0.6}),sombre=new THREE.MeshStandardMaterial({color:0x2a2f36,roughness:0.6,metalness:0.2}),
    bleu=new THREE.MeshPhysicalMaterial({color:0x2c4a73,roughness:0.35,metalness:0.1,clearcoat:0.6});
  var p=[],N=24,i;for(i=0;i<=N;i++){var u=i/N,x=-0.5+u,r;
    if(u<0.12)r=0.046*Math.sqrt(1-Math.pow(1-u/0.12,2));else if(u<0.72)r=0.046;else r=0.046*(1-Math.pow((u-0.72)/0.28,1.6)*0.82);p.push(new THREE.Vector2(Math.max(r,0.004),x));}
  var fus=new THREE.Mesh(new THREE.LatheGeometry(p,32),blanc);fus.rotation.z=Math.PI/2;fus.position.y=0.075;fus.scale.set(1,1,1);g.add(fus);
  var bosse=new THREE.Mesh(new THREE.SphereGeometry(1,24,12),blanc);bosse.scale.set(0.16,0.03,0.034);bosse.position.set(0.3,0.115,0);g.add(bosse);
  var cs=new THREE.Mesh(new THREE.BoxGeometry(0.62,0.006,0.094),bleu);cs.position.set(0.0,0.062,0);g.add(cs);
  function aile(span,root,tip,sweep,th,x,y,mat,vert){var s=new THREE.Shape();s.moveTo(0,0);s.lineTo(-sweep,span);s.lineTo(-sweep-tip,span);s.lineTo(-root,0);s.lineTo(0,0);
    var ge=new THREE.ExtrudeGeometry(s,{depth:th,bevelEnabled:true,bevelThickness:th*0.4,bevelSize:th*0.4,bevelSegments:2});ge.translate(0,0,-th/2);var m=new THREE.Mesh(ge,mat);
    if(vert){m.position.set(x,y,0);}else{m.rotation.x=-Math.PI/2;m.position.set(x,y,0);}return m;}
  [-1,1].forEach(function(s){var a=aile(0.44,0.2,0.055,0.3,0.008,0.12,0.055,blanc);if(s<0)a.rotation.x=Math.PI/2;g.add(a);
    var st=aile(0.15,0.08,0.03,0.1,0.005,-0.36,0.09,blanc);if(s<0)st.rotation.x=Math.PI/2;g.add(st);
    [0.13,0.25].forEach(function(d,j){var mo=new THREE.Mesh(new THREE.CylinderGeometry(0.019,0.016,0.075,20),gris);mo.rotation.z=Math.PI/2;mo.position.set(0.12-d*0.68+0.04,0.035-j*0.004,s*d);g.add(mo);
      var en=new THREE.Mesh(new THREE.CircleGeometry(0.016,20),sombre);en.rotation.y=Math.PI/2;en.position.set(0.12-d*0.68+0.078,0.035-j*0.004,s*d);g.add(en);});});
  var fin=aile(0.15,0.13,0.05,0.12,0.006,-0.35,0.11,bleu,true);g.add(fin);
  [[0.38,0],[0.02,0.05],[0.02,-0.05],[-0.02,0.03],[-0.02,-0.03]].forEach(function(t){var w=new THREE.Mesh(new THREE.CylinderGeometry(0.008,0.008,0.012,12),sombre);w.rotation.x=Math.PI/2;w.position.set(t[0],0.008,t[1]);g.add(w);
    var j=new THREE.Mesh(new THREE.CylinderGeometry(0.002,0.002,0.04,6),gris);j.position.set(t[0],0.028,t[1]);g.add(j);});
  return g;
}
function build1(){
  var V=VAR[variant%VAR.length],N=V.N||clamp(Math.round(V.T/V.m),4,10),mode=V.lay,MO=SC1.MODE[mode]||SC1.MODE.piste;
  var src=OBJ[V.obj]();if(!MODELS[V.obj]&&V.obj==='avion'){src=new THREE.Group();src.add(avionSecours());}
  habille(src,V.obj);
  var proto=normalise(src),h=proto.h,w=proto.w,i;
  var grp=new THREE.Group();scene.add(grp);
  function rnd(a){var x=Math.sin(a*12.9898)*43758.5453;return x-Math.floor(x);}
  function sm(x){x=clamp(x);return x*x*(3-2*x);}
  var n0=$('#n0'),p0=$('#p0'),g0=$('#g0'),d0=$('#d0'),b0a=$('#b0a'),b0b=$('#b0b'),units=[],lastHit=-9,cntPrev=0,shake=0;b0b.textContent=V.un;p0.textContent=D.note||'';p0.style.display=D.note?'':'none';
  var dc=document.createElement('canvas');dc.width=dc.height=64;var dg=dc.getContext('2d'),dr=dg.createRadialGradient(32,32,0,32,32,32);dr.addColorStop(0,'rgba(235,228,218,.9)');dr.addColorStop(0.5,'rgba(220,210,198,.35)');dr.addColorStop(1,'rgba(220,210,198,0)');dg.fillStyle=dr;dg.fillRect(0,0,64,64);var dustTex=new THREE.CanvasTexture(dc);
  function puffs(n,seed){var a=[];for(var q=0;q<n;q++){var sp=new THREE.Sprite(new THREE.SpriteMaterial({map:dustTex,transparent:true,depthWrite:false,opacity:0}));grp.add(sp);a.push({s:sp,r:rnd(seed*31+q),r2:rnd(seed*7+q*3)});}return a;}
  function mat(c,r,m){var x=new THREE.MeshStandardMaterial({color:c,roughness:r,metalness:m||0});if(!m)x.envMapIntensity=0.5;return x;}

  /* ---- 1. places finales, selon le mode ---- */
  var rows=N>6?2:1,lanes=Math.ceil(N/rows),slots=[];
  if(mode==='marche'){
    var hc=N>6?3:2,hr=Math.ceil(N/hc);
    for(i=0;i<N;i++){var row=Math.floor(i/hc),col=i%hc,inRow=Math.min(hc,N-row*hc);
      slots.push({x:(col-(inRow-1)/2)*1.2+(row%2?0.3:-0.3)+(rnd(i)-0.5)*0.15,z:(row-(hr-1)/2)*(w*1.7+0.15)});}
    slots.sort(function(a,b){return b.x-a.x;});
  } else if(mode==='piste'){
    /* échelon sur l'aire : l'avion de tête au premier plan, les autres en quinconce derrière lui, qui s'éloignent vers l'horizon */
    var offz=Math.max(0.62,w*0.7),stepX=Math.max(0.6,w*0.62);
    for(i=0;i<N;i++)slots.push({x:-i*stepX,z:(i%2?-1:1)*offz,lane:i%2,row:Math.floor(i/2)});
  } else {
    var sp=mode==='piste'?w*1.12:mode==='parking'?w*1.6+0.1:w*1.5+0.12,back=mode==='piste'?1.25:1.3;
    for(var r2=0;r2<rows;r2++)for(var l=0;l<lanes;l++){if(slots.length<N)slots.push({x:-r2*back,z:(l-(lanes-1)/2)*sp,lane:l,row:r2});}
  }
  var cxz=slots.reduce(function(a,s2){a.x+=s2.x/N;a.z+=s2.z/N;return a;},{x:0,z:0});
  var ext=slots.reduce(function(m,s2){return Math.max(m,Math.abs(s2.x-cxz.x)+0.6,Math.abs(s2.z-cxz.z)+0.6);},1);

  /* ---- 2. décor : rendu, ciel, soleil, sol, brume, et l'infrastructure du mode ---- */
  renderer.toneMapping=THREE.ACESFilmicToneMapping;renderer.toneMappingExposure=MO.expo;
  camera.far=500;camera.near=0.05;camera.fov=MO.fov||40;camera.updateProjectionMatrix();
  scene.children.filter(function(o){return o.isLight;}).forEach(function(o){scene.remove(o);});
  var DIR=MO.dir,dir0=new THREE.Vector3(DIR[0],DIR[1],DIR[2]).normalize();
  var fwd=new THREE.Vector3(-dir0.x,0,-dir0.z).normalize(),az=SC1.azim*Math.PI/180,el=SC1.elev*Math.PI/180;
  var sunH=fwd.clone().applyAxisAngle(new THREE.Vector3(0,1,0),-az),sunDir=new THREE.Vector3(sunH.x*Math.cos(el),Math.sin(el),sunH.z*Math.cos(el)).normalize();
  var fogCol=new THREE.Color(SC1.brume);
  scene.environment=skyEnv(sunDir,fogCol);
  var skyM=skyMat(sunDir,fogCol,4),sky=new THREE.Mesh(new THREE.SphereGeometry(300,48,24),skyM);sky.renderOrder=-1;sky.frustumCulled=false;scene.add(sky);
  var E=ext+1.5,sun=new THREE.DirectionalLight(0xffd8a6,4.4);sun.castShadow=true;sun.shadow.mapSize.set(2048,2048);
  var sc_=sun.shadow.camera;sc_.left=-E-1;sc_.right=E+1;sc_.top=E+1;sc_.bottom=-E-1;sc_.near=0.5;sc_.far=60;sun.shadow.bias=-0.0006;sun.shadow.normalBias=0.01;sun.shadow.radius=6;sun.shadow.intensity=0.6;
  sun.position.set(cxz.x,0,cxz.z).addScaledVector(sunDir,25);sun.target.position.set(cxz.x,0,cxz.z);scene.add(sun);scene.add(sun.target);
  /* contre-jour froid très léger : détache les silhouettes du fond */
  var fill=new THREE.HemisphereLight(0xcbdcf2,0x8a7a64,1.0);scene.add(fill);
  /* sol de fond, très grand, qui file dans la brume jusqu'à l'horizon */
  var gt=solTex(MO.base),rep=MO.base==='dalle'?400/0.9:400*MO.mpu/MO.tuile/ (MO.mpu>30?4:1);gt.repeat.set(rep,rep);
  var ground=new THREE.Mesh(new THREE.PlaneGeometry(400,400),new THREE.MeshStandardMaterial({map:gt,roughness:0.92,metalness:0,envMapIntensity:1.0,bumpMap:gt,bumpScale:MO.base==='dalle'?0.35:0.6}));
  ground.rotation.x=-Math.PI/2;ground.position.set(cxz.x,0,cxz.z);ground.receiveShadow=true;scene.add(ground);
  /* l'infrastructure, dessinée */
  var xs=slots.map(function(s){return s.x;}),zs=slots.map(function(s){return s.z;});
  var area={x0:Math.min.apply(0,xs)-(mode==='piste'?10:mode==='marche'?5.6:7.2),x1:Math.max.apply(0,xs)+(mode==='piste'?1.6:1.2),z0:Math.min.apply(0,zs)-w*1.2-0.6,z1:Math.max.apply(0,zs)+w*1.2+0.6};
  if(mode==='parking')area.z0=Math.min(area.z0,-(lanes/2+0.7)*(w*1.6+0.1)-1.2);
  var it=infraTex(mode,area,slots,lanes,rows,w,mode==='piste'?w*1.12:mode==='parking'?w*1.6+0.1:w*1.5+0.12,prng(N*131+lanes));
  var infra=new THREE.Mesh(new THREE.PlaneGeometry(area.x1-area.x0,area.z1-area.z0),new THREE.MeshStandardMaterial({map:it,transparent:true,roughness:mode==='parking'?0.78:0.85,metalness:0,envMapIntensity:1.0,bumpMap:it,bumpScale:mode==='piste'?0.12:0.4,polygonOffset:true,polygonOffsetFactor:-2,depthWrite:false}));
  infra.rotation.x=-Math.PI/2;infra.position.set((area.x0+area.x1)/2,0.001,(area.z0+area.z1)/2);infra.receiveShadow=true;grp.add(infra);
  if(mode==='depot'){
    var steel=new THREE.MeshStandardMaterial({color:0xb7bcc2,roughness:0.28,metalness:1}),rail=new THREE.MeshStandardMaterial({color:0x5a4a3e,roughness:0.75,metalness:0.4}),beton=mat(0x8d8a84,0.9),stopM=new THREE.MeshPhysicalMaterial({color:0xc9a227,roughness:0.45,clearcoat:0.5});
    var nSl=lanes*60,sl=new THREE.InstancedMesh(new THREE.BoxGeometry(0.06,0.022,w*1.05),beton,nSl),m4=new THREE.Matrix4(),q2=0;
    for(var L2=0;L2<lanes;L2++){var z=slots[L2].z;
      [-1,1].forEach(function(sg){var bod=new THREE.Mesh(new THREE.BoxGeometry(14,0.026,0.02),rail);bod.position.set(-6.4,0.035,z+sg*w*0.32);bod.castShadow=bod.receiveShadow=true;grp.add(bod);
        var top=new THREE.Mesh(new THREE.BoxGeometry(14,0.006,0.024),steel);top.position.set(-6.4,0.051,z+sg*w*0.32);grp.add(top);});
      for(i=0;i<60;i++){m4.makeTranslation(0.6-i*0.22,0.014,z);sl.setMatrixAt(q2++,m4);}
      var bs=new THREE.Mesh(new THREE.BoxGeometry(0.08,0.14,w*0.9),stopM);bs.position.set(0.66,0.07,z);bs.castShadow=bs.receiveShadow=true;grp.add(bs);
      var bf=new THREE.Mesh(new THREE.BoxGeometry(0.06,0.05,w*0.7),mat(0x8c2f25,0.5));bf.position.set(0.6,0.09,z);bf.castShadow=true;grp.add(bf);}
    sl.castShadow=sl.receiveShadow=true;grp.add(sl);
  }
  if(mode==='parking'){
    var stop_=mat(0x9a968e,0.85),bw2=w*1.6+0.1;
    slots.forEach(function(s2){var ws=new THREE.Mesh(new THREE.BoxGeometry(0.05,0.025,w*0.7),stop_);ws.position.set(s2.x+0.56,0.0125,s2.z);ws.castShadow=ws.receiveShadow=true;grp.add(ws);});
  }
  /* balisage lumineux (piste) : feux de bord chauds qui scintillent au crépuscule */
  var lightsPts=null;
  if(mode==='piste'){
    var lp=[],zlo=Math.min.apply(0,zs)-0.95,zhi=Math.max.apply(0,zs)+0.95;
    for(var x5=area.x0+1.2;x5<area.x1-0.8;x5+=0.55){lp.push(x5,0.012,zlo,x5,0.012,zhi);}
    var lg=new THREE.BufferGeometry();lg.setAttribute('position',new THREE.Float32BufferAttribute(lp,3));
    lightsPts=new THREE.Points(lg,new THREE.PointsMaterial({map:glow(),size:0.16,sizeAttenuation:true,transparent:true,depthWrite:false,blending:THREE.AdditiveBlending,color:0xffd29a,opacity:0.9,fog:true}));grp.add(lightsPts);
  }
  scene.fog=new THREE.Fog(fogCol,E*2.2,E*9);

  /* ---- 3. les objets et leur arrivée ---- */
  var MOVE=mode==='piste'?2.4:mode==='marche'?2.1:1.9,gap=Math.min(0.5,3.8/N);
  var bm=new THREE.MeshBasicMaterial({map:blob(),transparent:true,depthWrite:false,opacity:0.5,polygonOffset:true,polygonOffsetFactor:-4});
  var phareM=new THREE.SpriteMaterial({map:glow(),transparent:true,depthWrite:false,blending:THREE.AdditiveBlending,color:0xfff1d6});
  slots.forEach(function(s2,k){var o=proto.obj.clone();grp.add(o);o.visible=false;
    /* ombre de contact (occlusion) sous l'objet : ancre l'objet au sol */
    var bl=new THREE.Mesh(new THREE.PlaneGeometry(1.15,mode==='piste'?w*0.28:w*1.05),bm.clone());bl.rotation.x=-Math.PI/2;bl.visible=false;grp.add(bl);
    /* phares / feux d'atterrissage, allumés tant que l'objet roule */
    var ph=null;if(mode!=='marche'){ph=new THREE.Sprite(phareM.clone());ph.scale.setScalar(mode==='piste'?0.32:0.22);ph.position.set(0.52,h*(mode==='piste'?0.18:0.35),0);o.add(ph);}
    units.push({o:o,bl:bl,x:s2.x,z:s2.z,t0:0.5+k*gap,L:mode==='marche'?4+rnd(k+4)*1.2:6.5,ph0:rnd(k)*6,ph:ph,dust:puffs(mode==='piste'?10:5,k+9),lane:s2.lane});});
  var tEnd=0.5+(N-1)*gap+MOVE;
  var stepF=V.pas==='trot'?9:4.6,bobA=V.pas==='trot'?0.035:0.018;
  function place(u,k,t){
    var p=clamp((t-u.t0)/MOVE);u.o.visible=t>u.t0;
    if(mode==='marche'){
      var e=1-Math.pow(1-p,2.2),x=u.x-u.L*(1-e),dist=u.L*e,spd=p<1?Math.pow(1-p,1.2):0,g=dist*stepF+u.ph0;
      u.o.position.set(x,spd>0.04?bobA*Math.abs(Math.sin(g)):0,u.z+0.06*Math.sin(dist*0.8+k)*(1-e));
      u.o.rotation.set(0,0.07*Math.cos(dist*0.8+k)*(1-e),spd>0.04?0.025*Math.sin(g):0);
      u.dust.forEach(function(f){var ph=(dist*0.9+f.r)%1;f.s.position.set(x-0.4-ph*0.5,0.04+ph*0.22,u.z+(f.r2-0.5)*0.45);var z_=0.16+ph*0.4;f.s.scale.set(z_,z_,1);f.s.material.color.setRGB(1,0.86,0.66);f.s.material.opacity=Math.min(1,spd*1.5)*0.34*(1-ph);});
      return clamp((p-0.45)/0.15);
    } else if(mode==='depot'){
      var e2=1-Math.pow(1-p,2.6),x2=u.x-u.L*(1-e2),spd2=p<1?Math.pow(1-p,1.6):0;
      u.o.position.set(x2,spd2>0.02?0.004*Math.sin(t*40+k):0,u.z);u.o.rotation.set(0,0,0);
      var br=p>0.55&&p<1?1:0;
      u.dust.forEach(function(f){var ph=(t*3.2+f.r)%1;f.s.position.set(x2+0.3-ph*0.45,0.03+ph*0.1,u.z+(f.r2-0.5)*w*0.6);var z_=0.05+ph*0.1;f.s.scale.set(z_,z_,1);f.s.material.color.setRGB(1,0.78,0.42);f.s.material.opacity=br*(1-ph)*0.9;});
      u.spd=spd2;
    } else if(mode==='parking'){
      var e3=1-Math.pow(1-p,2.4),x3=u.x-u.L*(1-e3),laneZ=-(lanes/2+0.7)*(w*1.6+0.1),f3=sm((u.x-1.1-x3)/3.2),z3=u.z+(laneZ-u.z)*f3;
      var dzdx=(laneZ-u.z)*(sm((u.x-1.1-x3+0.05)/3.2)-f3)/0.05;
      var spd3=p<1?Math.pow(1-p,1.4):0,dip=p>0.92&&p<1?0:(p>=1?0.03*Math.exp(-(t-u.t0-MOVE)*8)*Math.sin((t-u.t0-MOVE)*22):0);
      u.o.position.set(x3,0,z3);u.o.rotation.set(0,Math.atan(-dzdx),dip);
      u.dust.forEach(function(f){f.s.material.opacity=0;});
      u.spd=spd3;
    } else {
      /* atterrissage : descente, toucher avec fumée des pneus, roulage puis arrêt */
      var tx=-3.2-u.x*0,e4=1-Math.pow(1-p,1.5),x4=u.x-u.L*(1-e4),alt=x4<u.x+tx?Math.min(2.6,(u.x+tx-x4)*0.32):0;
      var flare=x4<u.x+tx?clamp((u.x+tx-x4)/1.2):0;
      u.o.position.set(x4,alt,u.z);u.o.rotation.set(0,0,alt>0?0.05+0.06*(1-flare):0);
      var td=u.x+tx,since=x4-td;
      u.dust.forEach(function(f,q){if(since<0||since>2.6){f.s.material.opacity=0;return;}var ph=clamp(since/2.6);f.s.position.set(td+ (f.r-0.5)*0.4+ph*0.3,0.05+ph*0.35*f.r2,u.z+(f.r2-0.5)*0.35);var z_=0.12+ph*0.7;f.s.scale.set(z_,z_,1);f.s.material.color.setRGB(0.95,0.9,0.84);f.s.material.opacity=0.55*(1-ph);});
      u.spd=p<1?1-e4*e4:0;
    }
    return clamp((p-0.45)/0.15);
  }

  /* ---- 4. cadrage : tous les objets à leur place finale, + la hauteur ; objectif décentré (bascule) pour garder l'horizon en haut ---- */
  var pts=[];slots.forEach(function(s2){[-0.55,0.55].forEach(function(dx){[-0.5,0.5].forEach(function(dz){[0,h].forEach(function(dy){pts.push(new THREE.Vector3(s2.x+dx,dy,s2.z+dz*w*1.1));});});});});
  var tgt=new THREE.Vector3(cxz.x,h*0.45,cxz.z);
  function shift(s){camera.updateProjectionMatrix();camera.projectionMatrix.elements[9]=s;camera.projectionMatrixInverse.copy(camera.projectionMatrix).invert();}
  /* cadrage « objectif à bascule » : l'orientation est fixée (lacet + plongée), l'horizon placé à la hauteur yH de l'image ;
     on cherche la distance la plus courte où tous les points tiennent dans la bande [lo, hi] et |x| < mx, en recentrant verticalement */
  var _q=new THREE.Quaternion(),_up=new THREE.Vector3();
  function cadre(P,dir,tgt,yH,lo,hi,mx,push){
    camera.position.copy(tgt).add(dir);camera.lookAt(tgt);_q.copy(camera.quaternion);_up.set(0,1,0).applyQuaternion(_q);
    var P5=1/Math.tan(camera.fov*Math.PI/360);shift(P5*Math.tan(Math.asin(clamp(dir.y,-1,1)))-yH);
    var want=(lo+hi)/2,U=0;
    function essai(D){for(var k=0;k<4;k++){camera.position.copy(tgt).addScaledVector(dir,D).addScaledVector(_up,U);camera.quaternion.copy(_q);camera.updateMatrixWorld();
        var a=9,b=-9,xm=0;for(var i=0;i<P.length;i++){_v.copy(P[i]).project(camera);if(_v.z>1)return false;if(_v.y<a)a=_v.y;if(_v.y>b)b=_v.y;if(Math.abs(_v.x)>xm)xm=Math.abs(_v.x);}
        U+=((a+b)/2-want)*D/P5;}
      return b-a<=hi-lo&&xm<=mx;}
    var l0=0.5,h0=120;for(var it=0;it<22;it++){var mid=(l0+h0)/2;if(essai(mid))h0=mid;else l0=mid;}
    essai(h0);var D=h0*push;U*=push;camera.position.copy(tgt).addScaledVector(dir,D).addScaledVector(_up,U);camera.position.y=Math.max(camera.position.y,0.08);camera.quaternion.copy(_q);camera.updateMatrixWorld();
  }
  return {dur:9,update:function(t){
    var c=0;units.forEach(function(u,k){c+=place(u,k,t);
      /* ombre de contact : suit l'objet, s'efface quand il vole */
      var y=u.o.position.y;u.bl.visible=u.o.visible;u.bl.position.set(u.o.position.x,0.003,u.o.position.z);u.bl.rotation.z=u.o.rotation.y;u.bl.material.opacity=0.55*clamp(1-y/(h*1.5));var bs=1+y*0.8;u.bl.scale.set(bs,bs,1);
      if(u.ph)u.ph.material.opacity=u.o.visible?clamp((u.spd||0)*2.2)*0.95:0;});
    var whole=Math.floor(c+1e-6);if(whole>cntPrev)lastHit=t;cntPrev=whole;
    /* le total s'affiche d'emblée (0,3 → 0,9 s), puis ne bouge plus ; ce sont les objets qui donnent le rythme */
    var ge=reduce?1:clamp((t-0.3)/0.9),gee=1-Math.pow(1-ge,3);n0.textContent=nombreDeTonnes(ge>=1?V.T:Math.floor(V.T*gee*10)/10);g0.style.opacity=clamp(ge*4).toFixed(3);
    var bt=t-1.2,bs2=bt>0&&bt<0.35&&!reduce?1+0.03*Math.sin(bt/0.35*Math.PI):1;g0.style.transform='scale('+bs2.toFixed(4)+')';g0.style.transformOrigin='left bottom';
    d0.style.opacity=(0.72*(reduce?1:clamp((t-0.9)/0.5))).toFixed(3);p0.style.opacity=(0.55*(reduce?1:clamp((t-1.5)/0.5))).toFixed(3);
    /* la légende compte les arrivées : « 3 éléphants d'Afrique », puis « ≈ 8 éléphants d'Afrique » et ce que vaut un objet */
    var done=whole>=N;
    b0a.style.opacity=whole>0||reduce?1:0;
    b0a.textContent='';if(!(whole===0&&!reduce)){b0a.appendChild(document.createTextNode('≈ '));var em=document.createElement('em');if(!(done||reduce))em.className='dim';var dits=done||reduce?V.vrai:Math.round(whole/N*V.vrai);em.textContent=dits+' '+(dits===1?V.nom1:V.nom);b0a.appendChild(em);}
    b0b.style.opacity=(done&&t>tEnd-0.3)||reduce?0.7:0;
    if(lightsPts)lightsPts.material.opacity=0.75+0.2*Math.sin(t*2.1);
    /* caméra : lent travelling circulaire + légère avancée (≈ grue de cinéma), cadrée pour tout contenir à la fin */
    if(mode==='piste'){
      /* caméra au ras du tarmac : l'avion de tête tout près, les autres s'éloignent en perspective ; lent rapprochement */
      var cu=reduce?1:sm(t/6),CM=MO.cam;
      camera.position.set(CM.p0[0]+(CM.p1[0]-CM.p0[0])*cu,CM.p0[1]+(CM.p1[1]-CM.p0[1])*cu,CM.p0[2]+(CM.p1[2]-CM.p0[2])*cu);
      camera.lookAt(CM.t0[0]+(CM.t1[0]-CM.t0[0])*cu,CM.t0[1]+(CM.t1[1]-CM.t0[1])*cu,CM.t0[2]+(CM.t1[2]-CM.t0[2])*cu);camera.updateMatrixWorld();
    } else {
    var a=-0.22+0.3*sm(t/9),dir=dir0.clone().applyAxisAngle(new THREE.Vector3(0,1,0),a);
    cadre(pts,dir,tgt,MO.hor,MO.bande[0],MO.bande[1],0.92,reduce?1:1.07-0.07*sm(t/9));}
    var sk=t-lastHit<0.35&&mode!=='marche'?0.012*Math.exp(-(t-lastHit)*10)*Math.sin((t-lastHit)*60):0;camera.position.y+=sk;
    sky.position.copy(camera.position);
    var cd=camera.position.distanceTo(tgt);scene.fog.near=cd*0.85;scene.fog.far=cd*5;
  }};
}

/* ---------- le défilement ---------- */
var bars=document.querySelectorAll('.bar b');
/* tenue après la fin de l'animation, avant de passer à l'écran suivant (dans index.html) */
var HOLD=0.6;
var t=0,paused=false,sc=null,last=performance.now(),attente=EMB,finDite=false,jouerDemande=false;
function dire(m,x){if(!EMB)return;var o={bilan:m};if(x)for(var k in x)o[k]=x[k];try{top.postMessage(o,'*');}catch(e){}}
function clearScene(){
  scene.traverse(function(o){
    if(o.geometry)o.geometry.dispose();
    var m=o.material;if(m){(Array.isArray(m)?m:[m]).forEach(function(x){['map','bumpMap','normalMap','emissiveMap','alphaMap'].forEach(function(k){if(x[k])x[k].dispose();});x.dispose();});}
  });
  scene.traverse(function(o){if(o.isLight&&o.shadow&&o.shadow.map){o.shadow.map.dispose();o.shadow.map=null;}});
  while(scene.children.length)scene.remove(scene.children[0]);scene.fog=null;
}
function go(i,at){
  t=at||0;finDite=false;clearScene();renderer.toneMapping=THREE.NoToneMapping;renderer.toneMappingExposure=1;camera.near=0.1;camera.far=60;camera.fov=32;lights();size();document.querySelector('.ex').textContent=ERR||PAST;
  $('#s0').classList.add('on');
  try{sc=build1();}catch(e){enPanne(e);}
  if(reduce)t=sc.dur;
  draw();wake();
}
function total(){return sc.dur+HOLD;}
/* la scène ne se construit pas, ou ne se dessine pas : le texte final à sa place, et l'écran continue (`pret`, le défilement, la photo) */
function enPanne(e){oops('écran',e);sc={dur:2,texte:true,update:texteFinal};}
function draw(){
  try{sc.update(Math.min(t,sc.dur));if(!sc.texte)renderer.render(scene,camera);}catch(e){enPanne(e);sc.update();}
  cv.style.display=sc.texte?'none':'';
  bars.forEach(function(b){b.style.width=(clamp(t/total())*100)+'%';});
}
function tick(now){
  var dt=Math.min(0.05,(now-last)/1000);last=now;
  if(!paused&&!reduce&&!attente)t=Math.min(total(),t+dt);
  draw();
  dire('t',{t:t,d:total()});
  if(t>=total()&&!finDite){finDite=true;dire('fin');}
  if(reduce||attente||paused||t>=total()){idle=true;return;}
  requestAnimationFrame(tick);
}
var idle=true;function wake(){if(idle&&started){idle=false;last=performance.now();requestAnimationFrame(tick);}}
/* hors index.html : appui long = pause, toucher = rejouer */
var down=0,moved=false,sx=0;
tel.addEventListener('pointerdown',function(e){down=performance.now();moved=false;sx=e.clientX;paused=true;tel.classList.add('hold');});
tel.addEventListener('pointermove',function(e){if(Math.abs(e.clientX-sx)>10)moved=true;});
tel.addEventListener('pointerup',function(e){var short=performance.now()-down<260&&!moved;paused=false;tel.classList.remove('hold');if(short)go(0);else wake();});
tel.addEventListener('pointercancel',function(){paused=false;tel.classList.remove('hold');wake();});
/* pilote : index.html envoie jouer / pause / reprendre / arret */
window.addEventListener('message',function(ev){var d=ev.data||{};if(!d.bilan)return;
  if(d.bilan==='jouer'){if(!started){jouerDemande=true;return;}attente=false;paused=false;go(0);}
  else if(d.bilan==='pause'){paused=true;}
  else if(d.bilan==='reprendre'){paused=false;wake();}
  else if(d.bilan==='arret'){attente=true;paused=false;try{go(0,0);}catch(e){}}
  else if(d.bilan==='photo'){paused=true;attente=true;go(0,0);t=sc.dur;draw();THBilanEcran.photo(tel,cv);}
  else if(d.bilan==='cadre'){THBilanEcran.cadre(tel,cv);}
});
cv.addEventListener('webglcontextrestored',function(){ENV=null;SKYENV={};SOLTEX={};blobTex=glowTex=null;makeEnv();go(0,t);});
window.addEventListener('resize',function(){size();if(sc&&sc.onResize)sc.onResize();if(sc)draw();});
window.__play=function(i,v,until){paused=true;attente=false;go(0,0);for(var k=1;k*0.033<=until;k++){t=k*0.033;sc.update(Math.min(t,sc.dur));}t=until;draw();return sc.dur;};
window.__dur=function(){return sc?sc.dur:0;};

$('.ex').textContent='Chargement de la 3D…';
var started=false;function start(){if(started)return;started=true;try{makeEnv();}catch(e){oops('reflets',e);}if(jouerDemande)attente=false;go(0);window.__pret=true;dire('pret',sc.texte?{sans3d:true}:null);}
Promise.all([document.fonts&&document.fonts.ready?document.fonts.ready:Promise.resolve(),loadModels()]).then(start,function(e){oops('modèles',e);start();});
setTimeout(start,8000);
});