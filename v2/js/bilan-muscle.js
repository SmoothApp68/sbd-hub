
THBilanEcran.surDonnees(function(D){
'use strict';
(function(h){var q=new DOMParser().parseFromString(h,"text/html");while(q.body.firstChild)document.body.appendChild(document.adoptNode(q.body.firstChild));})("<div class=\"tel\" id=\"tel\">\n  <canvas id=\"c\" aria-hidden=\"true\"><\/canvas>\n  <div class=\"bar\"><i><b id=\"prog\"><\/b><\/i><\/div>\n  <div class=\"ex\" id=\"ex\"><\/div>\n  <section class=\"s\">\n    <div class=\"haut\" id=\"haut\">\n      <p class=\"lab0\" id=\"lab\"><\/p>\n      <p class=\"titre\" id=\"titre\"><\/p>\n      <p class=\"big\" id=\"g\"><span id=\"n\">0<\/span><small>&nbsp;%<\/small><\/p>\n      <p class=\"def0\" id=\"d\"><\/p>\n    <\/div>\n    <p class=\"bas\" id=\"b\"><\/p>\n  <\/section>\n  <div class=\"repli\" id=\"repli\"><\/div>\n<\/div>");
var $=function(s){return document.querySelector(s);};
var tel=$('#tel'),cv=$('#c'),ex=$('#ex');
var ERR='';function oops(where,e){ERR='Souci '+where+' : '+String(e&&e.message||e).slice(0,60);ex.textContent=ERR;ex.style.color='#e8a090';}
window.addEventListener('error',function(ev){oops('page',ev.message);});
var reduce=matchMedia('(prefers-reduced-motion: reduce)').matches;
var PAST=D.pastille||'';

/* Les familles et leur part des séries de travail : `D.zones` (le bilan : triées de la plus à la moins travaillée, somme = 100). Un disque = 1 %. */
var FAM=D.zones.map(function(z){return z.libelle;}),NZ=FAM.length;
var TIRAGES=[D.zones.map(function(z){return z.pct;})];
var tir=0;
function info(k){
  var p=TIRAGES[k],ord=p.map(function(v,i){return i;}).sort(function(a,b){return p[b]-p[a]||a-b;});
  return {p:p,w:ord[0],o:ord};
}
function textes(){
  $('#lab').textContent=D.lab;$('#titre').textContent=D.titre;$('#d').textContent=D.def;$('#b').textContent=D.suite;
  if(!ERR)ex.textContent=(renderer?PAST:D.sans3d);
}
function clamp(x,a,b){a=a===undefined?0:a;b=b===undefined?1:b;return Math.min(b,Math.max(a,x));}
function sm(x){x=clamp(x);return x*x*(3-2*x);}

/* ---------- sans WebGL : le texte final et un petit graphique plat ---------- */
var renderer=null;
var glOk=false;try{var tc=document.createElement('canvas');glOk=!!(window.WebGLRenderingContext&&(tc.getContext('webgl2')||tc.getContext('webgl')));}catch(e){glOk=false;}
if(glOk&&typeof THREE!=='undefined'){try{renderer=new THREE.WebGLRenderer({canvas:cv,alpha:true,antialias:true,preserveDrawingBuffer:true});}catch(e){renderer=null;}}
/* le texte final et le petit graphique plat : pas de WebGL, ou une scène qui ne se construit pas */
function texteFinal(){
  var rp=$('#repli'),I=info(tir),mx=I.p[I.w];
  tel.classList.add('sans3d');textes();ex.textContent=D.sans3d;
  $('#n').textContent=I.p[I.w];$('#b').style.opacity=1;$('#haut').style.opacity=1;$('#d').style.opacity=0.72;$('#g').style.transform='none';
  document.querySelectorAll('.fam').forEach(function(x){x.style.opacity=0;});
  while(rp.firstChild)rp.removeChild(rp.firstChild);
  FAM.forEach(function(f,i){var c=document.createElement('div'),b=document.createElement('i'),s=document.createElement('span');
    if(i===I.w){b.className='or';s.className='or';}
    b.style.height=(I.p[i]/mx*82).toFixed(1)+'%';s.textContent=f;c.appendChild(b);c.appendChild(s);rp.appendChild(c);});
}
if(!renderer){
  cv.style.display='none';texteFinal();$('#prog').style.width='100%';
  window.__play=function(){texteFinal();return true;};
  window.addEventListener('message',function(ev){var d=ev.data||{};if(d.bilan==='photo')THBilanEcran.dire('photo',{png:null});});
  THBilanEcran.dire('pret',{sans3d:true});
  return;
}

renderer.setPixelRatio(Math.min(window.devicePixelRatio||1,2));
THRendu.reglerRenderer(renderer,{exposition:1.05});
renderer.setClearColor(0x000000,0);
var scene=new THREE.Scene();
var camera=new THREE.PerspectiveCamera(20,1,0.1,80);

/* le canvas occupe la place libre entre le texte du haut et la ligne du bas */
function layout(){
  var th=tel.clientHeight,hb=$('#haut'),top=hb.offsetTop+hb.offsetHeight+10,bot=$('#b').offsetTop-8;
  cv.style.top=top+'px';cv.style.height=Math.max(120,bot-top)+'px';
}
function size(){layout();var w=cv.clientWidth||400,h=cv.clientHeight||400;renderer.setSize(w,h,false);camera.aspect=w/h;camera.updateProjectionMatrix();}

var ENV=null;
function makeEnv(){try{ENV=THRendu.environnement(renderer,{sombre:0.88});}catch(e){ENV=null;oops('reflets',e);}}
var LUM=null;
function lights(){
  if(ENV)scene.environment=ENV;
  LUM=THRendu.lumieres(scene,{cible:new THREE.Vector3(0,0.9,0),taille:2.6,cle:[2.2,5.2,4.5]});
}
function plateGeo(R,h,r0){
  var b=Math.min(0.02*R/0.225,h*0.3),p=[];
  p.push(new THREE.Vector2(r0,-h/2),new THREE.Vector2(R-b,-h/2),new THREE.Vector2(R,-h/2+b),new THREE.Vector2(R,h/2-b),new THREE.Vector2(R-b,h/2),new THREE.Vector2(r0,h/2),new THREE.Vector2(r0,-h/2));
  return new THREE.LatheGeometry(p,56);
}
var _v=new THREE.Vector3();
function fitCam(pts,dir,tgt,mx,my){
  var lo=0.5,hi=80;
  for(var it=0;it<26;it++){var mid=(lo+hi)/2,ok=true;
    camera.position.copy(tgt).addScaledVector(dir,mid);camera.lookAt(tgt);camera.updateMatrixWorld();
    for(var i=0;i<pts.length&&ok;i++){_v.copy(pts[i]).project(camera);if(Math.abs(_v.x)>mx||Math.abs(_v.y)>my||_v.z>1)ok=false;}
    if(ok)hi=mid;else lo=mid;}
  camera.position.copy(tgt).addScaledVector(dir,hi);camera.lookAt(tgt);
  return hi;
}
function clearScene(){
  scene.traverse(function(o){if(o.geometry)o.geometry.dispose();var m=o.material;if(m){(Array.isArray(m)?m:[m]).forEach(function(x){if(x.map)x.map.dispose();x.dispose();});}});
  scene.traverse(function(o){if(o.isLight&&o.shadow&&o.shadow.map){o.shadow.map.dispose();o.shadow.map=null;}});
  while(scene.children.length)scene.remove(scene.children[0]);
}

/* ---------- la scène : six piles de disques, un disque = 1 % des séries de travail de l'année ---------- */
var labs=FAM.map(function(f){var d=document.createElement('div');d.className='fam';d.textContent=f;tel.appendChild(d);return d;});
function build(){
  var I=info(tir),P=I.p,W=I.w,NMAX=P[W],i,j;
  textes();
  var PITCH=0.56,R=0.215,H=clamp(camera.aspect>0?3.1/camera.aspect:2.3,1.9,3.1),TH=H/NMAX,PIN=H+0.34,X=function(i){return (i-(NZ-1)/2)*PITCH;};
  var T0=0.45,D=2.55,FALL=0.11,T_LAST=T0+D,T_GOLD=T_LAST+0.08,T_TXT=T_GOLD+0.55,DUR=5.0;
  /* plaque k (1..n) de n'importe quelle pile se pose au même instant : les piles montent ensemble, la cadence accélère */
  function tLand(k){return T0+D*Math.pow(k/NMAX,0.72);}
  /* disques en fonte peinte (jante en relief, face en creux), tiges chromées, poutre en acier peint */
  var steel=THRendu.chrome({rugosite:0.1});
  var iron=THRendu.peintureEpoxy(0x22272d);
  /* disque bumper du kit (moyeu chromé, jante, face en creux, lettrage en relief « 1 % ») : un seul modèle cloné, matériaux partagés */
  var DQ=THRendu.disque(20,{R:R,th:TH*0.96,couleur:0x3f6d9e});
  (function(){var S=512,c=document.createElement('canvas');c.width=c.height=S;var x=c.getContext('2d');
    x.fillStyle='#000';x.fillRect(0,0,S,S);x.fillStyle='#fff';x.textAlign='center';x.textBaseline='middle';x.font='800 78px Archivo, Arial, sans-serif';
    x.fillText('1 %',S/2,92);x.save();x.translate(S/2,S-92);x.rotate(Math.PI);x.fillText('1 %',0,0);x.restore();
    x.font='700 26px Archivo, Arial, sans-serif';x.save();x.translate(92,S/2);x.rotate(-Math.PI/2);x.fillText('TRAINBASE',0,0);x.restore();
    x.save();x.translate(S-92,S/2);x.rotate(Math.PI/2);x.fillText('TRAINBASE',0,0);x.restore();
    x.lineWidth=3;x.strokeStyle='#fff';x.beginPath();x.arc(S/2,S/2,S*0.43,0,7);x.stroke();
    var col=document.createElement('canvas');col.width=col.height=S;var y=col.getContext('2d');y.fillStyle='#3f6d9e';y.fillRect(0,0,S,S);y.globalAlpha=0.34;y.drawImage(c,0,0);
    var tb=new THREE.CanvasTexture(c),tc=new THREE.CanvasTexture(col);tc.colorSpace=THREE.SRGBColorSpace;tc.anisotropy=tb.anisotropy=4;
    var ml=DQ.materiaux[1];ml.map=tc;ml.bumpMap=tb;ml.needsUpdate=true;})();
  /* teintes compensées pour le tone mapping filmique : même bleu perçu que la maquette */
  var cBlue=new THREE.Color(0x3f6d9e),cDim=new THREE.Color(0x2d4b6b),cGold=new THREE.Color(0xd9b45a);
  /* sol : ombres + halo bleuté (comme l'écran des tonnes) */
  THRendu.recepteurOmbre(scene,0.001,30,0.42);THRendu.ombreContact(scene,NZ*PITCH+0.5,0.95,0,0.002,0,0.7);
  var gc=document.createElement('canvas');gc.width=gc.height=128;var gg=gc.getContext('2d'),gr=gg.createRadialGradient(64,64,0,64,64,64);
  gr.addColorStop(0,'rgba(95,143,191,.30)');gr.addColorStop(0.55,'rgba(95,143,191,.09)');gr.addColorStop(1,'rgba(95,143,191,0)');gg.fillStyle=gr;gg.fillRect(0,0,128,128);
  var floor=new THREE.Mesh(new THREE.PlaneGeometry(7,4.4),new THREE.MeshBasicMaterial({map:new THREE.CanvasTexture(gc),transparent:true,depthWrite:false}));floor.rotation.x=-Math.PI/2;floor.position.set(0,-0.004,-0.2);scene.add(floor);
  /* support : une poutre de fonte au sol, six tiges d'acier */
  var beam=new THREE.Mesh(THRendu.boiteArrondie(NZ*PITCH+0.1,0.05,0.56,0.01),iron);beam.position.set(0,0.025,0);beam.castShadow=beam.receiveShadow=true;scene.add(beam);
  var stacks=[];
  for(i=0;i<NZ;i++){
    var pin=new THREE.Mesh(new THREE.CylinderGeometry(0.022,0.022,PIN,32),steel);pin.position.set(X(i),0.05+PIN/2,0);pin.castShadow=true;scene.add(pin);
    var cap=new THREE.Mesh(THRendu.tour([[0,-0.004],[0.024,-0.004,0.003],[0.026,0.004,0.006],[0.014,0.016,0.006],[0,0.018]],40),steel);cap.position.set(X(i),0.05+PIN,0);scene.add(cap);
    var collar=new THREE.Mesh(THRendu.tour([[0.022,-0.015],[0.048,-0.015,0.004],[0.05,-0.01,0.003],[0.05,0.012,0.003],[0.044,0.015,0.003],[0.022,0.015]],48),steel);collar.castShadow=true;collar.position.set(X(i),0.065,0);scene.add(collar);
    var st={plates:[],n:P[i]};
    for(j=0;j<P[i];j++){
      var pl=DQ.groupe.clone();pl.visible=false;
      pl.position.set(X(i),0.08+TH*(j+0.5),0);pl.userData.y=pl.position.y;pl.rotation.y=(j*1.7+i)%6.28;scene.add(pl);st.plates.push(pl);
    }
    stacks.push(st);
  }
  /* cadrage : toutes les tiges, de la poutre au sommet, plus la place des noms dessous */
  var pts=[];[-1,1].forEach(function(s){var x=s*((NZ-1)/2*PITCH+R);[0,PIN+0.08].forEach(function(y){[-R,R].forEach(function(z){pts.push(new THREE.Vector3(x,y,z));});});pts.push(new THREE.Vector3(x,-0.05,0.3));});
  var tgt=new THREE.Vector3(0,PIN*0.48,0);
  function camAt(t){
    var u=reduce?1:sm(t/DUR),yaw=(-9+7*u)*Math.PI/180,el=(4+6*u)*Math.PI/180;
    var dir=new THREE.Vector3(Math.sin(yaw)*Math.cos(el),Math.sin(el),Math.cos(yaw)*Math.cos(el));
    fitCam(pts,dir,tgt,0.975,0.9);
    camera.position.addScaledVector(dir,0.25*(1-u));
    camera.lookAt(tgt);camera.updateMatrixWorld();
  }
  var n=$('#n'),g=$('#g'),d=$('#d'),b=$('#b'),haut=$('#haut');
  labs.forEach(function(l,i){l.classList.toggle('or',false);});
  return {dur:DUR,update:function(t){
    var landed=0;
    stacks.forEach(function(st,i){
      st.plates.forEach(function(pl,j){
        var tl=tLand(j+1),u=(t-(tl-FALL))/FALL;
        if(reduce)u=1;
        pl.visible=u>0;
        if(u>0){var y0=Math.min(0.05+PIN-TH*1.2,pl.userData.y+0.28),uu=clamp(u);pl.position.y=pl.userData.y+(y0-pl.userData.y)*(1-uu*uu);
          /* petit tassement de la pile quand le disque touche */
          var tb=t-tl;pl.position.y+=tb>0&&tb<0.12&&!reduce?-0.006*Math.sin(tb/0.12*Math.PI):0;}
        if(i===W&&u>=1)landed=j+1;
      });
    });
    /* le chiffre = la hauteur de la plus haute pile, un cran par disque posé */
    var lead=0;stacks.forEach(function(st,i){var c=0;st.plates.forEach(function(pl,j){if(reduce||t>=tLand(j+1))c=j+1;});lead=Math.max(lead,c);});
    n.textContent=reduce?NMAX:lead;
    haut.style.opacity=reduce?1:clamp(t/0.4).toFixed(3);
    var pk=t>T_GOLD&&t<T_GOLD+0.32&&!reduce?1+0.04*Math.sin((t-T_GOLD)/0.32*Math.PI):1;g.style.transform='scale('+pk.toFixed(4)+')';g.style.transformOrigin='left bottom';
    d.style.opacity=(0.72*(reduce?1:clamp((t-0.6)/0.5))).toFixed(3);
    b.style.opacity=reduce?1:clamp((t-T_TXT)/0.45).toFixed(3);
    camAt(t);
    /* noms des familles sous chaque tige ; au-delà de six, un nom sur deux descend d'une ligne (huit noms ne tiennent pas côte à côte) */
    var cw=cv.clientWidth,ch=cv.clientHeight,ct=cv.offsetTop,cl=cv.offsetLeft;
    labs.forEach(function(l,i){
      _v.set(X(i),0,0.3).project(camera);
      l.style.left=(cl+(_v.x+1)/2*cw).toFixed(1)+'px';l.style.top=(ct+(1-_v.y)/2*ch+8+(NZ>6&&i%2?15:0)).toFixed(1)+'px';
      l.style.opacity=(reduce?1:clamp((t-0.25)/0.4)).toFixed(3);
      l.classList.toggle('or',i===W&&(reduce||t>T_GOLD+0.2));
    });
  }};
}

/* ---------- le défilement : un seul tirage (tes données), la fin signalée à index.html ---------- */
var HOLD=1.8,EMB=window.top!==window,attente=EMB,finDite=false,jouerDemande=false;
function dire(m,x){if(!EMB)return;var o={bilan:m};if(x)for(var k in x)o[k]=x[k];try{top.postMessage(o,'*');}catch(e){}}
var t=0,paused=false,sc=null,idle=true,last=performance.now(),prog=$('#prog');
function total(){return sc.dur+HOLD;}
function go(k,at){
  tir=0;t=at||0;finDite=false;tel.classList.remove('sans3d');clearScene();lights();size();
  try{sc=build();}catch(e){enPanne(e);}
  if(reduce)t=sc.dur;
  draw();wake();
}
/* la scène ne se construit pas, ou ne se dessine pas : le texte final à sa place, et l'écran continue (`pret`, le défilement, la photo) */
function enPanne(e){oops('écran',e);sc={dur:2,texte:true,update:texteFinal};}
function draw(){
  try{sc.update(Math.min(t,sc.dur));if(!sc.texte)renderer.render(scene,camera);}catch(e){enPanne(e);sc.update();}
  cv.style.display=sc.texte?'none':'';
  prog.style.width=(clamp(t/total())*100).toFixed(1)+'%';
}
function tick(now){
  var dt=Math.min(0.05,(now-last)/1000);last=now;
  if(!paused&&!reduce&&!attente){t=Math.min(total(),t+dt);}
  draw();
  dire('t',{t:t,d:total()});
  if(t>=total()&&!finDite){finDite=true;dire('fin');}
  if(reduce||attente||paused||t>=total()){idle=true;return;}
  requestAnimationFrame(tick);
}
function wake(){if(idle&&started&&!reduce){idle=false;last=performance.now();requestAnimationFrame(tick);}}
var down=0,moved=false,sx=0;
tel.addEventListener('pointerdown',function(e){down=performance.now();moved=false;sx=e.clientX;paused=true;tel.classList.add('hold');});
tel.addEventListener('pointermove',function(e){if(Math.abs(e.clientX-sx)>10)moved=true;});
tel.addEventListener('pointerup',function(e){
  var short=performance.now()-down<260&&!moved;paused=false;tel.classList.remove('hold');
  if(short)go(0);else wake();
});
tel.addEventListener('pointercancel',function(){paused=false;tel.classList.remove('hold');wake();});
window.addEventListener('message',function(ev){var d=ev.data||{};if(!d.bilan)return;
  if(d.bilan==='jouer'){if(!started){jouerDemande=true;return;}attente=false;paused=false;go(0);}
  else if(d.bilan==='pause'){paused=true;}
  else if(d.bilan==='reprendre'){paused=false;wake();}
  else if(d.bilan==='arret'){attente=true;paused=false;try{go(0,0);}catch(e){}}
  else if(d.bilan==='photo'){paused=true;attente=true;go(0,0);t=sc.dur;draw();THBilanEcran.photo(tel,cv);}
  else if(d.bilan==='cadre'){THBilanEcran.cadre(tel,cv);}
});
window.addEventListener('resize',function(){size();if(sc)draw();});
cv.addEventListener('webglcontextrestored',function(){ENV=null;makeEnv();go(0,t);});
/* test : window.__play(1, secondes) fige la scène à cet instant */
window.__play=function(k,s){paused=true;attente=false;go(0,0);t=reduce?sc.dur:Math.max(0,+s||0);draw();return sc.dur;};
ex.textContent='Chargement de la 3D…';
var started=false;function start(){if(started)return;started=true;try{makeEnv();}catch(e){oops('reflets',e);}if(jouerDemande)attente=false;go(0);window.__pret=true;dire('pret',sc.texte?{sans3d:true}:null);}
var polices=document.fonts?Promise.all([document.fonts.load('800 84px Archivo'),document.fonts.load('600 13px Archivo'),document.fonts.ready]):Promise.resolve();
Promise.race([polices,new Promise(function(r){setTimeout(r,2500);})]).then(start,start);
});