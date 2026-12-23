
THBilanEcran.surDonnees(function(D){
'use strict';
(function(h){var q=new DOMParser().parseFromString(h,"text/html");while(q.body.firstChild)document.body.appendChild(document.adoptNode(q.body.firstChild));})("<div class=\"tel\" id=\"tel\">\n  <canvas id=\"c\" aria-hidden=\"true\"><\/canvas>\n  <div class=\"bar\"><i><b><\/b><\/i><\/div>\n  <div class=\"ex\"><\/div>\n\n  <section class=\"s\" id=\"s2\">\n    <div class=\"haut\"><p class=\"lab\" id=\"lab2\"><\/p><p class=\"big\"><span id=\"n2\">0<\/span><\/p><\/div>\n    <p class=\"bas rev\" id=\"b2\"><span class=\"niv\" id=\"niv\"><\/span><br><small id=\"ors\"><\/small><\/p>\n  <\/section>\n  <\/div>");
var $=function(s){return document.querySelector(s);};
var tel=$('#tel'),cv=$('#c');
var PAST=D.pastille||'',EMB=window.top!==window,M=THModele,PREM=D.premier||[];
var ERR='';function oops(where,e){ERR='Souci '+where+' : '+String(e&&e.message||e).slice(0,60);var x=document.querySelector('.ex');if(x){x.textContent='Souci '+where+' : '+String(e&&e.message||e).slice(0,60);x.style.color='#e8a090';}}
window.addEventListener('error',function(ev){oops('page',ev.message);});
var reduce=matchMedia('(prefers-reduced-motion: reduce)').matches;
var COULEUR_NIVEAU={or:'#e3b94f',argent:'#d5dae0',bronze:'#d49a62'};
/* une étiquette de médaille (nom, « charge × reps », jour, niveau) en DOM : jamais d'attribut style en ligne (la CSP) */
function etiquette(classe,p){
  var d=document.createElement('div');d.className=classe;
  var b=document.createElement('b');b.textContent=p.nom;d.appendChild(b);
  var s1=document.createElement('span');s1.textContent=p.mesure;d.appendChild(s1);
  var s2=document.createElement('span');s2.textContent=p.jour;d.appendChild(s2);
  var i=document.createElement('i');i.textContent=p.niveauLibelle;i.style.color=COULEUR_NIVEAU[p.niveau];d.appendChild(i);
  return d;
}
/* la légende : la règle des médailles (`D.legende`), les ors gagnés et encore en titre (`D.ors`, `faits.orsDeLaPeriode`) */
function remplirLegende(){
  var n=$('#niv');while(n.firstChild)n.removeChild(n.firstChild);
  D.legende.forEach(function(l,i){var b=document.createElement('b');b.textContent=l[0];b.style.setProperty('--c',COULEUR_NIVEAU[l[2]]);n.appendChild(b);n.appendChild(document.createTextNode(' · '+l[1]));if(i<D.legende.length-1)n.appendChild(document.createElement('br'));});
  $('#ors').textContent=D.ors||'';
}
var renderer=null;if(THBilanEcran.webgl()&&typeof THREE!=='undefined')try{renderer=new THREE.WebGLRenderer({canvas:cv,alpha:true,antialias:true,preserveDrawingBuffer:true});}catch(e){renderer=null;}
/* le texte final, sans la scène (pas de WebGL, ou une scène qui ne se construit pas) : le total, les médailles du premier plan, la légende (tout fait par l'hôte) */
function texteFinal(){
  $('.ex').textContent=D.sans3d;$('#lab2').textContent=D.lab;$('#n2').textContent=M.nombreGroupe(D.total);remplirLegende();
  document.querySelectorAll('.tier,.bo,.etiq').forEach(function(x){x.remove();});
  document.querySelectorAll('.rev').forEach(function(x){x.classList.add('v');});
  PREM.forEach(function(p,i){var d=etiquette('etiq rev v',p);d.style.top='52%';d.style.left=(PREM.length===1?50:PREM.length===2?30+i*40:20+i*30)+'%';tel.appendChild(d);});
}
if(!renderer){cv.style.display='none';texteFinal();
  $('#s2').classList.add('on');document.querySelectorAll('.bar b').forEach(function(b){b.style.width='100%';});
  window.addEventListener('message',function(ev){var d=ev.data||{};if(d.bilan==='photo')THBilanEcran.dire('photo',{png:null});});
  THBilanEcran.dire('pret',{sans3d:true});
  return;}
renderer.setPixelRatio(Math.min(window.devicePixelRatio||1,2));
THRendu.reglerRenderer(renderer,{exposition:1.05});
renderer.setClearColor(0x000000,0);
var scene=new THREE.Scene();
var camera=new THREE.PerspectiveCamera(32,1,0.1,60);
function size(){var w=cv.clientWidth||400,h=cv.clientHeight||400;renderer.setSize(w,h,false);camera.aspect=w/h;camera.updateProjectionMatrix();}
var LUM=null;
function lights(){
  if(ENV)scene.environment=ENV;
  LUM=THRendu.lumieres(scene,{cible:new THREE.Vector3(0,0,0),taille:2.6});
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

/* éclairage par environnement : petite pièce de studio (3 softbox) cuite en reflets, pour que l'or et l'acier brillent */
var ENV=null;
function makeEnv(){try{ENV=THRendu.environnement(renderer,{sombre:0.88});}catch(e){ENV=null;oops('reflets',e);}}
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
/* ---------- écran 3 : les médailles ---------- */
var PAL={or:['#f6e3a4','#dcb85c','#a8842f','#7a5a1c','#8a6a22','#6b4d12','#3a2808','rgba(255,240,190,.55)'],argent:['#f4f6f8','#c3c9d1','#8b929c','#5d636c','#6c727c','#4a4f57','#23272d','rgba(255,255,255,.6)'],bronze:['#f0c79a','#c98a52','#8a5428','#5e3515','#6e4219','#4d2c10','#2c1707','rgba(255,214,170,.5)']};
function coinMaps(txt,niv){var P=PAL[niv||'or'];
  var S=512,c=document.createElement('canvas');c.width=c.height=S;var g=c.getContext('2d');
  var h=document.createElement('canvas');h.width=h.height=S;var q=h.getContext('2d');
  var gr=g.createRadialGradient(190,170,20,256,256,290);gr.addColorStop(0,P[0]);gr.addColorStop(0.55,P[1]);gr.addColorStop(1,P[2]);
  g.fillStyle=gr;g.fillRect(0,0,S,S);
  q.fillStyle='#303030';q.fillRect(0,0,S,S);
  /* guilloché : fines stries radiales, en relief léger */
  g.strokeStyle='rgba(120,88,26,.22)';q.strokeStyle='#4a4a4a';g.lineWidth=q.lineWidth=2.6;
  for(var i=0;i<120;i++){var a=i/120*Math.PI*2;[g,q].forEach(function(x){x.beginPath();x.moveTo(256+Math.cos(a)*150,256+Math.sin(a)*150);x.lineTo(256+Math.cos(a)*205,256+Math.sin(a)*205);x.stroke();});}
  g.strokeStyle=P[3];g.lineWidth=10;g.beginPath();g.arc(256,256,226,0,7);g.stroke();
  q.strokeStyle='#ffffff';q.lineWidth=14;q.beginPath();q.arc(256,256,228,0,7);q.stroke();
  q.strokeStyle='#bbbbbb';q.lineWidth=5;q.beginPath();q.arc(256,256,150,0,7);q.stroke();
  g.strokeStyle=P[4];g.lineWidth=4;g.beginPath();g.arc(256,256,150,0,7);g.stroke();
  /* barre + disques, emblème du powerlifting */
  function emb(x,fill){x.fillStyle=fill;x.fillRect(176,114,160,10);x.fillRect(190,98,12,42);x.fillRect(310,98,12,42);x.fillRect(176,104,10,30);x.fillRect(326,104,10,30);}
  emb(g,P[5]);emb(q,'#ffffff');
  var fs=txt.length>2?125:180;
  g.textAlign=q.textAlign='center';g.textBaseline=q.textBaseline='middle';
  g.font=q.font='800 '+fs+'px Archivo,system-ui,sans-serif';
  g.fillStyle=P[7];g.fillText(txt,254,254);g.fillStyle=P[6];g.fillText(txt,256,256);
  q.fillStyle='#fff';q.fillText(txt,256,256);
  g.font=q.font='800 38px Archivo,system-ui,sans-serif';g.fillStyle=P[6];q.fillStyle='#fff';
  g.fillText('RECORD',256,386);q.fillText('RECORD',256,386);
  function T(cv){var t=new THREE.CanvasTexture(cv);t.center.set(0.5,0.5);t.rotation=Math.PI/2;t.anisotropy=4;return t;}
  return {map:T(c),bump:T(h)};
}
function ribbonTex(){
  var c=document.createElement('canvas');c.width=64;c.height=256;var g=c.getContext('2d');
  g.fillStyle='#b8574a';g.fillRect(0,0,64,256);g.fillStyle='#ece8df';g.fillRect(26,0,12,256);g.fillStyle='#8c3f35';g.fillRect(0,0,6,256);g.fillRect(58,0,6,256);
  return new THREE.CanvasTexture(c);
}
function spark(){
  var c=document.createElement('canvas');c.width=c.height=32;var g=c.getContext('2d');
  var gr=g.createRadialGradient(16,16,0,16,16,16);gr.addColorStop(0,'rgba(255,236,170,1)');gr.addColorStop(1,'rgba(217,180,90,0)');
  g.fillStyle=gr;g.fillRect(0,0,32,32);return new THREE.CanvasTexture(c);
}
/* Tes données : Des centaines de médailles (séries de 2026 qui ont battu au moins un record). Plus que les tirages prévus (≤ 60) :
   d'abord le porte-médailles mural qui se remplit (une médaille = une, cadence qui accélère, le compteur suit),
   puis le mur s'assombrit et les trois médailles mises en avant tombent devant, avec leur texte. */
var NIV=[D.niveaux.or,D.niveaux.argent,D.niveaux.bronze],MEDAILLES=NIV[0]+NIV[1]+NIV[2];   /* or, argent, bronze : les niveaux de `faits.medaillesParNiveau` */
function build3(){
  var NAMES=PREM.map(function(p){return p.code;}),NVX=PREM.map(function(p){return p.niveau;}),COUL={or:0xf2c66b,argent:0xd5dae0,bronze:0xe09a5c},XS=PREM.length===3?[-0.96,0,0.96]:PREM.length===2?[-0.5,0.5]:PREM.length?[0]:[],FALL=0.95;
  var sparkTex=spark(),coins=[],bursts=[],rtex=ribbonTex();
  /* médaille frappée : corps tourné (listel en relief, champ en creux), faces gravées en relief (bump), or physique vernis */
  var geo=THRendu.geoMedailleCorps(0.38,0.07,0.33,true),faceG=new THREE.CircleGeometry(0.33,96);
  rtex.colorSpace=THREE.SRGBColorSpace;var ribMat=THRendu.tissu(rtex);
  NAMES.forEach(function(nm,i){
    var mp=coinMaps(nm,NVX[i]);var edge=THRendu.or({rugosite:0.2,couleur:COUL[NVX[i]]}),rimMat=edge;mp.map.rotation=mp.bump.rotation=0;mp.map.colorSpace=THREE.SRGBColorSpace;
    var face=new THREE.MeshPhysicalMaterial({map:mp.map,bumpMap:mp.bump,bumpScale:2.2,roughness:0.3,metalness:1,clearcoat:0.5,clearcoatRoughness:0.2,envMapIntensity:1.6});
    var m=new THREE.Mesh(geo,edge);m.castShadow=true;
    var hz=0.035-Math.min(0.38*0.018,0.07*0.2)+0.0004,f1=new THREE.Mesh(faceG,face);f1.position.z=hz;var f2=new THREE.Mesh(faceG,face);f2.position.z=-hz;f2.rotation.y=Math.PI;
    var holder=new THREE.Group();holder.add(m);holder.add(f1);holder.add(f2);
    var loop=new THREE.Mesh(new THREE.TorusGeometry(0.06,0.018,16,48),rimMat);loop.position.y=0.43;holder.add(loop);
    [-1,1].forEach(function(sd){var rg=new THREE.PlaneGeometry(0.2,0.8);rg.translate(0,0.4,0);var rb=new THREE.Mesh(rg,ribMat);rb.position.set(0,0.47,sd<0?-0.02:-0.034);rb.rotation.z=-sd*0.2;holder.add(rb);});
    var pivot=new THREE.Group();pivot.add(holder);pivot.position.x=XS[i];pivot.visible=false;scene.add(pivot);
    coins.push(pivot);
    var P=26,pos=new Float32Array(P*3),vel=[],k;
    for(k=0;k<P;k++){var an=k/P*Math.PI*2,sp=0.7+((k*13)%5)*0.18;vel.push([Math.cos(an)*sp,Math.abs(Math.sin(an))*sp*0.9+0.4,((k*7)%5-2)*0.15]);}
    var bg=new THREE.BufferGeometry();bg.setAttribute('position',new THREE.BufferAttribute(pos,3));
    var bm=new THREE.PointsMaterial({map:sparkTex,size:0.12,transparent:true,opacity:0,depthWrite:false,blending:THREE.AdditiveBlending});
    var pts=new THREE.Points(bg,bm);pts.visible=false;scene.add(pts);bursts.push({pts:pts,bg:bg,vel:vel,P:P,x:XS[i],y:-0.1});
  });
  camera.position.set(0,0.3,5.3);camera.lookAt(0,0.1,0);camera.updateMatrixWorld();

  /* ---- le porte-médailles mural : barres d'acier à crochets, une petite médaille par crochet ---- */
  var ZW=-1.7,NC=20,LV=[],NR=0;NIV.forEach(function(n,k){var r=Math.ceil(n/NC);LV.push({r0:NR,n:n,k:k});NR+=r;});
  /* largeur visible au plan du mur, pour que le mur remplisse le cadre */
  var dist=camera.position.z-ZW,hv=2*dist*Math.tan(camera.fov*Math.PI/360),wv=hv*camera.aspect;
  var WW=Math.min(wv*0.86,hv*1.2),PX=WW/NC,PY=PX*1.08,GAP=PY*1.0,HW=NR*PY+3*GAP,YTOP=-0.02+HW/2;function RY(r,k){return YTOP-r*PY-(k+1)*GAP;}
  var rM=PX*0.39,steel=THRendu.acier({rugosite:0.22});
  var panel=new THREE.Mesh(THRendu.boiteArrondie(WW+PX*1.2,HW+PY*0.9,0.03,0.012),THRendu.peintureEpoxy(0x1a1e23));panel.receiveShadow=true;panel.position.set(0,YTOP-HW/2-PY*0.25,ZW-0.04);scene.add(panel);
  var r_,c_;
  LV.forEach(function(L){for(var rr=L.r0;rr<L.r0+Math.ceil(L.n/NC);rr++){var rail=new THREE.Mesh(new THREE.CylinderGeometry(PX*0.055,PX*0.055,WW+PX*0.6,20),steel);rail.rotation.z=Math.PI/2;rail.position.set(0,RY(rr,L.k),ZW);rail.castShadow=true;scene.add(rail);}});
  var coinG=THRendu.geoMedailleCorps(rM,rM*0.22,rM*0.78,true);coinG.translate(0,-PY*0.52,0.0);
  var ribG=new THREE.PlaneGeometry(rM*0.62,PY*0.42);ribG.translate(0,-PY*0.2,-0.004);
  var gold=THRendu.or({rugosite:0.26,couleur:0xffffff});
  var ribM=THRendu.tissu(rtex);
  var imC=new THREE.InstancedMesh(coinG,gold,MEDAILLES),imR=new THREE.InstancedMesh(ribG,ribM,MEDAILLES);
  imC.frustumCulled=imR.frustumCulled=false;var LVC=[new THREE.Color(COUL.or),new THREE.Color(COUL.argent),new THREE.Color(COUL.bronze)];imC.castShadow=true;scene.add(imC);scene.add(imR);
  THRendu.viserLumieres(LUM,new THREE.Vector3(0,0,-0.6),2.6);
  var slots=[],q=0;LV.forEach(function(L){for(var a_=0;a_<L.n;a_++){r_=L.r0+Math.floor(a_/NC);c_=a_%NC;var inRow=Math.min(NC,L.n-Math.floor(a_/NC)*NC);
    slots.push({x:(c_-(inRow-1)/2)*PX,y:RY(r_,L.k),ph:(q*2.399)%6.28});imC.setColorAt(q,LVC[L.k]);q++;}});imC.instanceColor.needsUpdate=true;
  /* accrochage : la médaille q se pose à tq ; écarts de plus en plus courts (la cadence accélère) */
  var T0=0.35,DF=Math.min(3.6,0.45*MEDAILLES),DROP=0.16;
  function tq(q){return T0+DF*Math.pow((q+1)/MEDAILLES,0.5);}
  var TFULL=tq(MEDAILLES-1),TDIM=TFULL+0.35,LAND2=[TFULL+0.7,TFULL+1.05,TFULL+1.4].slice(0,PREM.length);
  /* la chronologie s'arrête au dernier geste : la dernière médaille du premier plan, ou le mur plein quand il n'y en a pas */
  var DEVANT=PREM.length>0,TFIN=DEVANT?LAND2[LAND2.length-1]:TFULL;
  /* voile : le mur passe à l'arrière-plan quand les trois médailles arrivent */
  var veil=new THREE.Mesh(new THREE.PlaneGeometry(40,40),new THREE.MeshBasicMaterial({color:0x161a1f,transparent:true,opacity:0,depthWrite:false}));veil.position.z=ZW+0.5;scene.add(veil);
  var M4=new THREE.Matrix4(),Q4=new THREE.Quaternion(),E4=new THREE.Euler(),P4=new THREE.Vector3(),S4=new THREE.Vector3(1,1,1),S0=new THREE.Vector3(0,0,0);

  var n2=$('#n2'),b2=$('#b2');$('#lab2').textContent=D.lab;remplirLegende();document.querySelectorAll('.tier,.bo').forEach(function(e){e.remove();});
  var TC=[COULEUR_NIVEAU.or,COULEUR_NIVEAU.argent,COULEUR_NIVEAU.bronze],TN=D.libellesNiveaux,
  tier=LV.map(function(L,k){var d=document.createElement('div');d.className='tier';var b=document.createElement('b');b.textContent=TN[k];b.style.color=TC[k];d.appendChild(b);d.appendChild(document.createTextNode(' '));var s=document.createElement('span');s.textContent=M.nombreGroupe(L.n);d.appendChild(s);if(!L.n)d.hidden=true;cv.parentNode.appendChild(d);return d;});
  var BO=PREM.map(function(p){var d=etiquette('bo',p);cv.parentNode.appendChild(d);return d;});
  function placeLabels(){
    var h=cv.clientHeight||400,w=cv.clientWidth||400,top=cv.offsetTop;
    LV.forEach(function(L,k){var v=new THREE.Vector3(-WW/2,RY(L.r0,k)+GAP*0.12,ZW).project(camera);tier[k].style.left=((v.x*0.5+0.5)*w)+'px';tier[k].style.top=(top+(-v.y*0.5+0.5)*h)+'px';});
    XS.forEach(function(x,i){var v=new THREE.Vector3(x,-0.62,0).project(camera);BO[i].style.left=((v.x*0.5+0.5)*w)+'px';BO[i].style.top=(top+(-v.y*0.5+0.5)*h)+'px';});
  }
  placeLabels();
  return {dur:TFIN+FALL+1.6,onResize:placeLabels,update:function(t){
    /* le mur */
    var hung=0;
    for(var q=0;q<MEDAILLES;q++){var s=slots[q],u=reduce?1:(t-tq(q)+DROP)/DROP;
      if(u<=0){M4.compose(P4.set(s.x,s.y,ZW),Q4.identity(),S0);}
      else{var uu=clamp(u),tb=Math.max(0,t-tq(q)),sw=reduce?0:0.35*Math.exp(-tb*3.2)*Math.sin(tb*9+s.ph);
        if(u>=1)hung++;
        E4.set(0,0,sw);Q4.setFromEuler(E4);M4.compose(P4.set(s.x,s.y+PY*0.9*(1-uu)*(1-uu),ZW+0.02),Q4,S4);}
      imC.setMatrixAt(q,M4);imR.setMatrixAt(q,M4);}
    imC.instanceMatrix.needsUpdate=true;imR.instanceMatrix.needsUpdate=true;
    n2.textContent=M.nombreGroupe(reduce?MEDAILLES:hung);
    if(DEVANT)veil.material.opacity=0.62*(reduce?1:clamp((t-TFULL-0.2)/0.5));LV.forEach(function(L,k){var i1=0;for(var z=0;z<k;z++)i1+=NIV[z];tier[k].style.opacity=(reduce||t>tq(i1)-0.15?1:0)*(1-(!DEVANT?0:reduce?1:clamp((t-TFULL-0.1)/0.3)));});
    /* le léger recul de la caméra pendant le remplissage */
    var cz=reduce?1:easeOut(clamp(t/TDIM));camera.position.set(0,0.3,4.8+0.5*cz);camera.lookAt(0,0.1,0);
    coins.forEach(function(c,i){
      var u=reduce?2:(t-LAND2[i]+FALL)/FALL;
      if(u<=0){c.visible=false;BO[i].style.opacity=0;return;}
      c.visible=true;var e=easeOut(clamp(u));
      c.position.y=(1-e)*3.2;
      var sw=u>=1?0.2*Math.sin(t*1.5+i*1.3)*Math.min(1,(u-1)*1.5):0;
      c.rotation.y=(1-e)*Math.PI*4+sw;c.rotation.x=(1-e)*0.5;
      if(u>=1){var tw=t-LAND2[i];c.rotation.z=reduce?0:0.2*Math.exp(-tw*2.2)*Math.sin(tw*7+i);}
      var b=bursts[i],tau=t-LAND2[i];
      if(tau>0&&tau<1&&!reduce){b.pts.visible=true;b.pts.material.opacity=0.9*(1-tau);var a=b.bg.attributes.position,k;
        for(k=0;k<b.P;k++){a.setXYZ(k,b.x+b.vel[k][0]*tau*0.8,b.y+b.vel[k][1]*tau-1.4*tau*tau,b.vel[k][2]*tau);}a.needsUpdate=true;}else{b.pts.visible=false;}
      BO[i].style.opacity=(reduce||t>LAND2[i]+0.35)?1:0;
    });
    camera.updateMatrixWorld();
    b2.classList.toggle('v',reduce||t>TFIN+0.5);
  }};
}

/* ---------- le défilement ---------- */
var bars=document.querySelectorAll('.bar b');
/* tenue après la fin de l'animation, avant de passer à l'écran suivant (dans index.html) */
var HOLD=0.8;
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
  t=at||0;finDite=false;clearScene();lights();size();document.querySelector('.ex').textContent=ERR||PAST;
  document.querySelectorAll('.rev').forEach(function(e){e.classList.remove('v');});
  $('#s2').classList.add('on');
  document.querySelectorAll('.etiq').forEach(function(e){e.remove();});
  try{sc=build3();}catch(e){enPanne(e);}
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
cv.addEventListener('webglcontextrestored',function(){ENV=null;makeEnv();go(0,t);});
window.addEventListener('resize',function(){size();if(sc&&sc.onResize)sc.onResize();if(sc)draw();});
window.__play=function(i,v,until){paused=true;attente=false;go(0,0);for(var k=1;k*0.033<=until;k++){t=k*0.033;sc.update(Math.min(t,sc.dur));}t=until;draw();return sc.dur;};
window.__dur=function(){return sc?sc.dur:0;};

$('.ex').textContent='Chargement de la 3D…';
var started=false;function start(){if(started)return;started=true;try{makeEnv();}catch(e){oops('reflets',e);}if(jouerDemande)attente=false;go(0);window.__pret=true;dire('pret',sc.texte?{sans3d:true}:null);}
(document.fonts&&document.fonts.ready?document.fonts.ready:Promise.resolve()).then(start,start);
setTimeout(start,3000);
});