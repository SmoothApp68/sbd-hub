
THBilanEcran.surDonnees(function(D){
'use strict';
(function(h){var q=new DOMParser().parseFromString(h,"text/html");while(q.body.firstChild)document.body.appendChild(document.adoptNode(q.body.firstChild));})("<div class=\"tel\" id=\"tel\">\n  <canvas id=\"c\" aria-hidden=\"true\"><\/canvas>\n  <div class=\"bar\"><i><b id=\"pb\"><\/b><\/i><\/div>\n  <div class=\"ex\" id=\"ex\"><\/div>\n  <section class=\"s\">\n    <div class=\"haut\">\n      <p class=\"lab\" id=\"lab\"><\/p>\n      <p class=\"exo\" id=\"exo\"><\/p>\n      <p class=\"big\" id=\"big\"><span class=\"av\" id=\"av\"><\/span><span id=\"n\"><\/span><small id=\"u\"><\/small><\/p>\n      <div class=\"ligne\"><span class=\"reps\" id=\"reps\"><\/span><span class=\"pill\" id=\"pill\"><\/span><\/div>\n    <\/div>\n    <p class=\"bas\" id=\"bas\"><span id=\"dates\"><\/span><small id=\"egal\"><\/small><\/p>\n  <\/section>\n<\/div>");
var $=function(s){return document.querySelector(s);};
var PAST=D.pastille||'',M=THModele,SCENES=['barre','halteres','machine','lest'];
var tel=$('#tel'),cv=$('#c'),ex=$('#ex');
var ERR='';function oops(where,e){ERR='Souci '+where+' : '+String(e&&e.message||e).slice(0,60);ex.textContent=ERR;ex.style.color='#e8a090';}
window.addEventListener('error',function(ev){oops('page',ev.message);});
var reduce=matchMedia('(prefers-reduced-motion: reduce)').matches;

/* ---------- les tirages : même nombre de répétitions, l'an dernier puis cette année ---------- */
/* Les données arrivent TOUTES FAITES (`D`, de l'hôte : le gain `faits.bilanDePeriode` → `avance.choisi` et la salle `faits.salleDeLaScene`) :
   l'exercice, le type de scène (barre, haltères, machine, lest), de `a` à `b` à `reps` reps, le pas de la salle (`pas`, `nb`), la barre et les disques PRÉSENTS. */
var TIRAGES=[{exo:D.exo,kind:D.kind,a:D.a,b:D.b,barre:D.barre,reps:D.reps,pas:D.pas,nb:D.nb,lest:D.kind==='lest'}];
var DISQ=D.disques||[];
/* cotes réelles par masse (lib/rendu.js) : Ø 450 mm dès 10 kg, épaisseurs IWF, petits disques de change */
var SPEC=window.THRendu?THRendu.DISQUES:{};
function sum(a){return a.reduce(function(x,y){return x+y;},0);}
/* plan de chargement d'une barre : ce qu'on garde, ce qu'on retire, ce qu'on enfile (par côté) */
function planBarre(V){return THRendu.planCharge(V.a,V.b,V.barre,DISQ);}
/* la ceinture lestée : les disques de l'avant, puis ceux qui s'ajoutent */
function planLest(V){return {have:THRendu.disquesPour(V.a,DISQ),add:THRendu.disquesPour(V.b-V.a,DISQ)};}
/* un exercice sans scène, ou dont aucun disque de la salle ne s'approche de la charge (1 kg de lest, une barre nue) : le texte seul */
var SANS_SCENE=SCENES.indexOf(D.kind)<0||!window.THRendu||(function(){var V=TIRAGES[0],p;
  if(V.kind==='barre'){p=planBarre(V);return !p.a.length&&!p.b.length;}
  if(V.kind==='lest'){p=planLest(V);return !p.have.length&&!p.add.length;}
  return false;})();
/* toutes les valeurs que prend le compteur, de a à b */
function paliers(V){
  var L=[V.a],v;
  if(SANS_SCENE)return [V.a,V.b];
  if(V.kind==='halteres'){for(v=V.a+V.pas;v<V.b-1e-6;v+=V.pas)L.push(v);}
  else if(V.kind==='barre'){var P=planBarre(V);v=V.barre+2*sum(P.keep);P.add.forEach(function(w){v+=2*w;if(v>V.a&&v<V.b)L.push(v);});}
  else if(V.kind==='machine'){var PI=THRendu.pile(V.a,V.b,V.pas,V.nb);L=L.concat(PI.kg.slice(PI.i0+1,PI.i1));}
  else if(V.kind==='lest'){v=V.a;planLest(V).add.forEach(function(w){v+=w;if(v<V.b)L.push(v);});}
  L.push(V.b);return L;
}
var idx=0;
function kg(v){return M.nombreTexte(v);}
function val(V,v){return (V.lest?'+':'')+kg(v);}

/* ---------- textes ---------- */
var elN=$('#n'),elAv=$('#av'),elU=$('#u'),elBig=$('#big'),elPill=$('#pill'),elReps=$('#reps'),elBas=$('#bas');
function textes(){
  var V=TIRAGES[idx];
  $('#lab').textContent=D.lab;$('#exo').textContent=V.exo;
  elAv.textContent=D.av;
  elU.textContent=D.unite;
  elReps.textContent=D.repsTxt;
  elPill.textContent=D.pill;
  $('#dates').textContent=D.dates;
  $('#egal').textContent=D.egal;
  /* le gros chiffre tient sur une ligne : on mesure la valeur la plus large du défilé */
  elBig.style.fontSize='';
  var w=0,maxW=tel.clientWidth-52;
  paliers(V).forEach(function(v){elN.textContent=val(V,v);w=Math.max(w,elBig.scrollWidth);});
  if(w>maxW){var fs=parseFloat(getComputedStyle(elBig).fontSize);elBig.style.fontSize=Math.floor(fs*maxW/w)+'px';}
  elN.textContent=val(V,V.b);
  ex.textContent=ERR||(renderer?PAST:(SANS_SCENE?PAST:D.sans3d));
}

/* le texte final, tout entier et sans la scène : pas de scène, pas de WebGL, ou une scène qui ne se construit pas */
function texteFinal(){
  textes();ex.textContent=SANS_SCENE?PAST:D.sans3d;elBig.style.transform='none';
  [$('#exo'),elAv,elN,elU,elReps,elPill,elBas].forEach(function(x){x.style.opacity=1;});
}
var renderer=null;
if(!SANS_SCENE&&THBilanEcran.webgl()&&typeof THREE!=='undefined')try{renderer=new THREE.WebGLRenderer({canvas:cv,alpha:true,antialias:true,preserveDrawingBuffer:true});}catch(e){renderer=null;}
if(!renderer){
  cv.style.display='none';
  texteFinal();$('#pb').style.width='100%';
  window.addEventListener('message',function(ev){var d=ev.data||{};if(d.bilan==='photo')THBilanEcran.dire('photo',{png:null});});
  THBilanEcran.dire('pret',{sans3d:true});
  window.__play=function(){texteFinal();return true;};
  return;
}
renderer.setPixelRatio(Math.min(window.devicePixelRatio||1,2));
THRendu.reglerRenderer(renderer,{exposition:1.05});
renderer.setClearColor(0x000000,0);
var scene=new THREE.Scene();
var camera=new THREE.PerspectiveCamera(32,1,0.05,60);
function size(){var w=cv.clientWidth||400,h=cv.clientHeight||400;renderer.setSize(w,h,false);camera.aspect=w/h;camera.updateProjectionMatrix();}
function clamp(x,a,b){a=a===undefined?0:a;b=b===undefined?1:b;return Math.min(b,Math.max(a,x));}
function easeOut(u){return 1-Math.pow(1-u,3);}
function smooth(u){u=clamp(u);return u*u*(3-2*u);}

/* éclairage par environnement : petite pièce de studio (panneaux lumineux) cuite en reflets — comme les écrans validés */
var ENV=null,LUM=null;
function makeEnv(){try{ENV=THRendu.environnement(renderer,{sombre:0.88});}catch(e){ENV=null;oops('reflets',e);}}
function lights(){
  if(ENV)scene.environment=ENV;
  LUM=THRendu.lumieres(scene,{cible:new THREE.Vector3(0,0.2,0),taille:2.6});
}

/* ---------- objets ---------- */
function plateGeo(R,h,r0){
  var b=Math.min(0.02*R/0.225,h*0.35),p=[];
  p.push(new THREE.Vector2(r0,-h/2),new THREE.Vector2(R-b,-h/2),new THREE.Vector2(R,-h/2+b),new THREE.Vector2(R,h/2-b),new THREE.Vector2(R-b,h/2),new THREE.Vector2(r0,h/2),new THREE.Vector2(r0,-h/2));
  return new THREE.LatheGeometry(p,64);
}
/* chiffre peint sur la face : grand nombre, « KG » dessous */
function numTex(str,col,disque){
  var S=512,c=document.createElement('canvas');c.width=c.height=S;var g=c.getContext('2d');
  g.fillStyle=col;g.textAlign='center';g.textBaseline='middle';
  /* disque : chiffre au-dessus du moyeu, « KG » dessous ; haltère : chiffre au centre de l'embout */
  var fs=disque?170:210,maxW=disque?360:300,y=disque?118:S/2+8;
  g.font='800 '+fs+'px Archivo,system-ui,sans-serif';
  var w=g.measureText(str).width;if(w>maxW){fs=Math.floor(fs*maxW/w);g.font='800 '+fs+'px Archivo,system-ui,sans-serif';}
  g.fillText(str,S/2,y);
  if(disque){g.font='700 56px Archivo,system-ui,sans-serif';g.globalAlpha=0.8;g.fillText('KG',S/2,410);}
  var t=new THREE.CanvasTexture(c);t.anisotropy=renderer.capabilities.getMaxAnisotropy();t.colorSpace=THREE.SRGBColorSpace;return t;
}
var _v=new THREE.Vector3();
var C_BLEU=new THREE.Color(0x2f6fb5),C_OR=new THREE.Color(0xd9b45a),C_FONTE=new THREE.Color(0x2c323a);

function buildRack(){
  var V=TIRAGES[idx],H=V.kind==='halteres',i;
  var n=Math.round((V.b-V.a)/V.pas),PRE=Math.min(2,Math.max(0,Math.ceil(V.a/V.pas-1e-9)-1)),POST=2,N=PRE+n+1+POST;
  var S=H?0.40:0.52;                 /* entraxe */
  var R=H?0.145:0.225,TH=H?0.085:0.06; /* rayon : tête d'haltère / disque de 450 mm */
  var YC=H?0.62:0.72;                /* hauteur du centre */
  var steel=new THREE.MeshStandardMaterial({color:0xc4cad2,roughness:0.3,metalness:0.8});
  var frame=new THREE.MeshStandardMaterial({color:0x2a3038,roughness:0.5,metalness:0.6});
  var grp=new THREE.Group();scene.add(grp);
  var items=[],ZF=0;
  var x0=-PRE*S,xEnd=(N-1-PRE)*S;
  for(i=0;i<N;i++){
    var v=V.a+(i-PRE)*V.pas,x=(i-PRE)*S;
    var st=(i<=PRE)?'fait':(i<=PRE+n?'cran':'loin');   /* fait : déjà atteint l'an dernier ; cran : franchi cette année ; loin : pas encore */
    var mat=new THREE.MeshStandardMaterial({color:(st==='fait'?C_BLEU:C_FONTE).clone(),roughness:H?0.55:0.45,metalness:H?0.15:0.2});
    var g=new THREE.Group();g.position.set(x,YC,0);grp.add(g);
    var label=val(V,v).replace('+','');
    var tA=numTex(V.lest?'+'+label:label,'#ece8df',!H),tB=numTex(V.lest?'+'+label:label,'#3a2f12',!H);
    var dA=new THREE.MeshBasicMaterial({map:tA,transparent:true,depthWrite:false,polygonOffset:true,polygonOffsetFactor:-2}),dB=dA.clone();dB.map=tB;dB.opacity=0;
    var zFace;ZF=H?0.13/2+0.085:0.03;
    if(H){
      /* haltère rond : deux têtes, poignée moletée, embout chromé côté caméra */
      var hg=new THREE.CylinderGeometry(R,R,TH,48);hg.rotateX(Math.PI/2);
      var gap=0.13;
      [-1,1].forEach(function(s){var h=new THREE.Mesh(hg,mat);h.position.z=s*(gap/2+TH/2);h.castShadow=true;g.add(h);
        var ring=new THREE.Mesh(new THREE.TorusGeometry(R-0.004,0.006,8,48),steel);ring.position.z=s*(gap/2+TH);g.add(ring);});
      var hd=new THREE.Mesh(new THREE.CylinderGeometry(0.017,0.017,gap+0.02,20),steel);hd.rotation.x=Math.PI/2;g.add(hd);
      zFace=gap/2+TH+0.001;
    }else{
      var p=new THREE.Mesh(plateGeo(R,TH,0.026),mat);p.rotation.x=Math.PI/2;p.castShadow=true;p.receiveShadow=true;g.add(p);
      var hub=new THREE.Mesh(new THREE.CylinderGeometry(0.045,0.045,TH+0.006,32,1,true),steel);hub.rotation.x=Math.PI/2;g.add(hub);
      var hubR=new THREE.Mesh(new THREE.RingGeometry(0.026,0.045,32),steel);hubR.position.z=TH/2+0.003;g.add(hubR);
      /* tenon du rack : le disque y est accroché */
      var peg=new THREE.Mesh(new THREE.CylinderGeometry(0.024,0.024,0.2,20),steel);peg.rotation.x=Math.PI/2;peg.position.z=-0.13;g.add(peg);
      var trou=new THREE.Mesh(new THREE.CircleGeometry(0.026,24),new THREE.MeshBasicMaterial({color:0x0c0e11}));trou.position.z=TH/2+0.001;g.add(trou);
      zFace=TH/2+0.002;
    }
    var dec=new THREE.Mesh(new THREE.CircleGeometry(R*0.9,48),dA);dec.position.z=zFace;
    var dec2=new THREE.Mesh(new THREE.CircleGeometry(R*0.9,48),dB);dec2.position.z=zFace+0.0005;
    if(!H){/* chiffre sur la couronne du disque : on l'écarte un peu du moyeu */}
    g.add(dec);g.add(dec2);
    dA.opacity=st==='loin'?0.35:(st==='fait'?0.95:0.45);
    items.push({g:g,m:mat,dA:dA,dB:dB,x:x,v:v,st:st,i:i});
  }
  /* le rack : longeron d'acier derrière, montants jusqu'au sol, pieds */
  var L=xEnd-x0+S*1.4,xm=(x0+xEnd)/2;
  if(H){
    [-1,1].forEach(function(s){var r=new THREE.Mesh(new THREE.BoxGeometry(L,0.035,0.05),frame);r.position.set(xm,YC-R-0.018,s*(0.13/2+0.085/2));r.receiveShadow=true;r.castShadow=true;grp.add(r);});
    var shelfY=YC-R-0.036;
    for(var u=x0-S*0.6;u<=xEnd+S*0.7;u+=S*2.5){[-1,1].forEach(function(s){var lg=new THREE.Mesh(new THREE.BoxGeometry(0.045,shelfY,0.045),frame);lg.position.set(u,shelfY/2,s*0.11);lg.castShadow=true;grp.add(lg);});}
  }else{
    var beam=new THREE.Mesh(new THREE.BoxGeometry(L,0.07,0.07),frame);beam.position.set(xm,YC,-0.23);beam.castShadow=true;grp.add(beam);
    for(var u2=x0-S*0.6;u2<=xEnd+S*0.7;u2+=S*3){var up=new THREE.Mesh(new THREE.BoxGeometry(0.07,YC+0.5,0.07),frame);up.position.set(u2,(YC+0.5)/2,-0.23);up.castShadow=true;grp.add(up);
      var ft=new THREE.Mesh(new THREE.BoxGeometry(0.08,0.03,0.5),frame);ft.position.set(u2,0.015,-0.12);grp.add(ft);}
  }
  /* sol : ombres + halo bleuté, comme les écrans validés */
  var sun=new THREE.DirectionalLight(0xfff0d6,0.6);sun.castShadow=true;sun.shadow.mapSize.set(2048,1024);
  var sc=sun.shadow.camera;sc.left=-L/2-1;sc.right=L/2+1;sc.top=2;sc.bottom=-2;sc.near=0.5;sc.far=20;sun.shadow.radius=4;sun.shadow.bias=-0.0015;
  sun.position.set(xm+1.5,5,4);sun.target.position.set(xm,0,0);scene.add(sun);scene.add(sun.target);
  var rcv=new THREE.Mesh(new THREE.PlaneGeometry(40,20),new THREE.ShadowMaterial({opacity:0.4}));rcv.rotation.x=-Math.PI/2;rcv.receiveShadow=true;scene.add(rcv);
  var gc=document.createElement('canvas');gc.width=gc.height=128;var gg=gc.getContext('2d');
  var gr=gg.createRadialGradient(64,64,0,64,64,64);gr.addColorStop(0,'rgba(95,143,191,.28)');gr.addColorStop(0.55,'rgba(95,143,191,.08)');gr.addColorStop(1,'rgba(95,143,191,0)');gg.fillStyle=gr;gg.fillRect(0,0,128,128);
  var halo=new THREE.Mesh(new THREE.PlaneGeometry(3.2,3.2),new THREE.MeshBasicMaterial({map:new THREE.CanvasTexture(gc),transparent:true,depthWrite:false}));halo.rotation.x=-Math.PI/2;halo.position.y=0.002;scene.add(halo);
  /* lumière chaude sur la nouvelle charge */
  var spot=new THREE.PointLight(0xffd68a,0,2.2,1.6);scene.add(spot);
  scene.fog=new THREE.Fog(0x161a1f,2.6,6.5);

  /* ---------- temps ---------- */
  var xA=0,xB=n*S;
  var T0=0.55,DM=1.15+Math.min(0.2*n,3.2),T1=T0+DM,TG=T1+0.05,TP0=T1+0.25,TP1=TP0+1.35,DUR=TP1+0.45;
  var tgtGold=items[PRE+n];
  /* cadrages */
  var dirC=new THREE.Vector3(0.36,0.16,1).normalize(),distC=H?1.25:1.55;
  var dirF=new THREE.Vector3(0.95,0.32,1).normalize(),distF=H?1.7:2.1;
  var lastIdx=-1,lastHit=-9;
  return {dur:DUR,update:function(t){
    /* la caméra longe la rangée, de l'ancienne charge à la nouvelle (accélère puis se pose) */
    var u=clamp((t-T0)/DM);var e=u<0.5?4*u*u*u:1-Math.pow(-2*u+2,3)/2;
    var fx=xA+(xB-xA)*e;
    /* caméra : gros plan qui longe, puis recul de trois quarts pour voir le chemin parcouru */
    var p=reduce?1:smooth((t-TP0)/(TP1-TP0));
    var tgtC=new THREE.Vector3(fx,YC,0);
    var posC=tgtC.clone().addScaledVector(dirC,distC);
    var tgtF=new THREE.Vector3(xB-S*0.9,YC-0.05,0);
    var posF=new THREE.Vector3(xB,YC,0).addScaledVector(dirF,distF);
    camera.position.copy(posC).lerp(posF,p);
    var sh=t-lastHit<0.25?0.004*Math.exp(-(t-lastHit)*14)*Math.sin((t-lastHit)*60):0;camera.position.y+=sh;
    camera.lookAt(tgtC.lerp(tgtF,p));
    /* cran franchi = le chiffre du disque arrive au milieu de l'image */
    var k=0;camera.updateMatrixWorld();
    if(reduce||t>=T1)k=n;else for(var j=1;j<=n;j++){_v.set(items[PRE+j].x,YC,ZF).project(camera);if(_v.z<1&&_v.x<0.1)k=j;else break;}
    if(k!==lastIdx){if(k>lastIdx&&k>0)lastHit=t;lastIdx=k;}
    items.forEach(function(it){
      var j=it.i-PRE;
      if(it.st==='cran'){var on=j<k?1:(j===k?(reduce?1:clamp((t-lastHit)/0.18)):0);
        it.m.color.copy(C_FONTE).lerp(C_BLEU,on);it.dA.opacity=0.45+0.5*on;}
    });
    var gT=reduce?1:smooth((t-TG)/0.3);
    tgtGold.m.color.copy(C_BLEU).lerp(C_OR,gT);tgtGold.m.metalness=0.2+0.65*gT;tgtGold.m.roughness=0.45-0.17*gT;
    tgtGold.dA.opacity=0.95*clamp(1-gT*2);tgtGold.dB.opacity=clamp(gT*1.6);
    spot.intensity=2.2*gT;spot.position.set(xB+0.35,YC+0.45,0.7);
    halo.position.x=fx;

    /* textes : « 120 → » d'abord, puis le compteur au premier cran franchi */
    var vNow=V.a+k*V.pas;
    elN.textContent=val(V,vNow);
    var aIn=reduce?1:clamp((t-0.15)/0.4);
    elAv.style.opacity=aIn.toFixed(3);
    var nIn=reduce?1:(k>0?1:0);elN.style.opacity=nIn;elU.style.opacity=nIn;
    var pk=!reduce&&t-lastHit<0.22?1+0.02*Math.sin((t-lastHit)/0.22*Math.PI):1;
    if(!reduce&&t>=T1&&t-T1<0.35)pk=1+0.035*Math.sin((t-T1)/0.35*Math.PI);
    elBig.style.transform='scale('+pk.toFixed(4)+')';
    $('#exo').style.opacity=(reduce?1:clamp((t-0.05)/0.4)).toFixed(3);
    elReps.style.opacity=(reduce?1:clamp((t-0.35)/0.4)).toFixed(3);
    elPill.style.opacity=(reduce?1:smooth((t-TG-0.25)/0.4)).toFixed(3);
    elBas.style.opacity=(reduce?1:clamp((t-TP0-0.2)/0.5)).toFixed(3);

  }};
}

/* ---------- outils communs aux scènes barre / machine / lest ---------- */
/* cadre la caméra pour que tous les points tiennent dans l'image, vue depuis la direction dir (repris de l'écran validé) */
function fitCam(pts,dir,tgt,mx,my){
  var lo=0.3,hi=80;
  for(var it=0;it<26;it++){var mid=(lo+hi)/2,ok=true;
    camera.position.copy(tgt).addScaledVector(dir,mid);camera.lookAt(tgt);camera.updateMatrixWorld();
    for(var i=0;i<pts.length&&ok;i++){_v.copy(pts[i]).project(camera);if(Math.abs(_v.x)>mx||Math.abs(_v.y)>my||_v.z>1)ok=false;}
    if(ok)hi=mid;else lo=mid;}
  camera.position.copy(tgt).addScaledVector(dir,hi);camera.lookAt(tgt);
  return camera.position.clone();
}
/* les textes, au même rythme que la version haltères : « 120 → » d'abord, le compteur au premier cran, la pastille or à l'arrivée */
function texteAnim(t,V,v,on,lastHit,tLand,tBas){
  elN.textContent=val(V,v);
  elAv.style.opacity=(reduce?1:clamp((t-0.15)/0.4)).toFixed(3);
  var nIn=reduce?1:(on?1:0);elN.style.opacity=nIn;elU.style.opacity=nIn;
  var pk=!reduce&&t-lastHit<0.22?1+0.02*Math.sin((t-lastHit)/0.22*Math.PI):1;
  if(!reduce&&t>=tLand&&t-tLand<0.35)pk=1+0.035*Math.sin((t-tLand)/0.35*Math.PI);
  elBig.style.transform='scale('+pk.toFixed(4)+')';
  $('#exo').style.opacity=(reduce?1:clamp((t-0.05)/0.4)).toFixed(3);
  elReps.style.opacity=(reduce?1:clamp((t-0.35)/0.4)).toFixed(3);
  elPill.style.opacity=(reduce?1:smooth((t-tLand-0.3)/0.4)).toFixed(3);
  elBas.style.opacity=(reduce?1:clamp((t-tBas-0.2)/0.5)).toFixed(3);
}
var BLEU_DISQUE=0x5f8fbf;
function halo(x,y,z,taille){
  var gc=document.createElement('canvas');gc.width=gc.height=128;var gg=gc.getContext('2d');
  var gr=gg.createRadialGradient(64,64,0,64,64,64);gr.addColorStop(0,'rgba(95,143,191,.26)');gr.addColorStop(0.55,'rgba(95,143,191,.08)');gr.addColorStop(1,'rgba(95,143,191,0)');gg.fillStyle=gr;gg.fillRect(0,0,128,128);
  var m=new THREE.Mesh(new THREE.PlaneGeometry(taille,taille),new THREE.MeshBasicMaterial({map:new THREE.CanvasTexture(gc),transparent:true,depthWrite:false}));m.rotation.x=-Math.PI/2;m.position.set(x,y,z);scene.add(m);
}

/* ---------- barre : le geste de l'écran « charge » validé ---------- */
/* gros plan de profil sur le manchon chargé comme l'an dernier ; les disques en plus s'enfilent des deux côtés, un à la fois ;
   le chiffre saute au contact de chaque disque ; collier ; recul de trois quarts */
function buildBarre(){
  var V=TIRAGES[idx],P=planBarre(V),keep=P.keep,off=P.off,add=P.add;
  var T_OFF=0.9,D_OFF=0.6,STEP_OFF=THRendu.cadence(off.length,0.3,1.2),T_ADD=T_OFF+(off.length?(off.length-1)*STEP_OFF+D_OFF+0.2:0),GAP=THRendu.cadence(add.length,0.8,3.2),D_IN=0.65;
  var tLast=add.length?T_ADD+(add.length-1)*GAP+D_IN:T_ADD,T_COL=tLast+0.15,T_DOLLY0=tLast+0.4,T_DOLLY1=T_DOLLY0+1.3,DUR=T_DOLLY1+THRendu.FIN;
  /* barre olympique 20 kg aux vraies cotes, posée sur ses disques : sol, ombre portée et ombres de contact */
  var B=THRendu.barreOlympique({bague:0.715});scene.add(B.groupe);
  var cols=[],sleeves=B.manchons;
  [-1,1].forEach(function(s){
    var C=THRendu.collier(),cl=new THREE.Group();C.groupe.rotation.z=-s*Math.PI/2;cl.add(C.groupe);cl.visible=false;scene.add(cl);cols.push({o:cl,s:s});
  });
  var SOL=-0.2262;THRendu.viserLumieres(LUM,new THREE.Vector3(0,-0.1,0),1.5);
  THRendu.solStudio(scene,SOL,7,4);THRendu.recepteurOmbre(scene,SOL,12,0.5);
  [-1,1].forEach(function(s){THRendu.ombreContact(scene,0.34,0.95,s*0.8,SOL+0.001,0,0.55);THRendu.ombreContact(scene,0.16,0.22,s*0.76,SOL+0.0015,0,0.8);});
  var plates=[],x0=0.715;
  function mk(w,role,j){
    var sp=SPEC[w],xc=x0+sp.th/2;x0+=sp.th+0.002;
    var ms=[];
    [-1,1].forEach(function(s){var g=new THREE.Group(),D=THRendu.disque(w),inner=D.groupe;ms=ms.concat(D.materiaux);inner.rotation.z=-s*Math.PI/2;g.add(inner);scene.add(g);
      plates.push({o:g,ms:D.materiaux,s:s,xc:xc,w:w,role:role,idx:j,R:sp.R});});
    return xc+sp.th/2;
  }
  keep.forEach(function(w){mk(w,'keep',0);});
  var xKeep=x0;off.forEach(function(w,j){mk(w,'off',j);});
  x0=xKeep;var outerX=xKeep;add.forEach(function(w,j){outerX=mk(w,'add',j);});
  var colX=Math.max(outerX,x0)+0.022;
  /* valeur au contact de chaque disque (les deux côtés à la fois) */
  var base=V.barre+2*sum(keep),vals=[],acc=base;add.forEach(function(w){acc+=2*w;vals.push(acc);});
  var hits=add.map(function(w,j){return T_ADD+j*GAP+D_IN;});
  var dirClose=new THREE.Vector3(0.3,0.2,1).normalize(),addR=add.length?Math.max.apply(null,add.map(function(w){return SPEC[w].R;})):0.2,xmC=(xKeep+outerX)/2+0.12,tgtClose=new THREE.Vector3(xmC,0,0),posClose=tgtClose.clone().addScaledVector(dirClose,Math.min(1.1,Math.max(0.62,addR*5.2)));
  var ptsBar=[];[-1.12,1.12].forEach(function(x){[-0.24,0.24].forEach(function(y){[-0.24,0.24].forEach(function(z){ptsBar.push(new THREE.Vector3(x,y,z));});});});
  var tgtFar=new THREE.Vector3(0,0,0),dirFar=new THREE.Vector3(0.5,0.5,1).normalize();
  var posFar=fitCam(ptsBar,dirFar,tgtFar,0.99,0.8);
  return {dur:DUR,update:function(t){
    var tw=t-tLast,whip=tw>0&&tw<1.2&&!reduce?-0.022*Math.exp(-tw*4)*Math.cos(tw*26):0;
    sleeves.forEach(function(o){o.position.y=whip;});
    plates.forEach(function(p){
      var x=p.xc,vis=true,op=1;
      if(p.role==='off'){/* les petits disques coulissent vers l'extérieur, l'extérieur d'abord, quittent le manchon et sortent du cadre */var u=clamp((t-T_OFF-(off.length-1-p.idx)*STEP_OFF)/D_OFF),ue=u*u;x=p.xc+ue*1.9;op=clamp((1-u)/0.3);vis=u<1;}
      else if(p.role==='add'){var t0=T_ADD+p.idx*GAP,v=clamp((t-t0)/D_IN),a1=easeOut(clamp(v/0.35)),a2=clamp((v-0.6)/0.4);a2=a2*a2;vis=t>t0;x=p.xc+0.3*(1-a2)+0.25*(1-a1);op=clamp(v/0.2);p.o.rotation.y=-p.s*0.45*(1-a2);}
      if(reduce){x=p.xc;vis=p.role!=='off';op=1;p.o.rotation.y=0;}
      p.o.visible=vis;p.o.position.x=p.s*x;p.o.position.y=whip;if(p.op!==op){THRendu.opacite(p.ms,op);p.op=op;}
    });
    var v=V.a,on=false,lastHit=-9;
    hits.forEach(function(h,j){if(t>=h){v=Math.min(V.b,Math.max(V.a,vals[j]));on=true;lastHit=h;}});
    if(t>=tLast||reduce){v=V.b;on=true;}
    cols.forEach(function(c){var u=reduce?1:clamp((t-T_COL)/0.25);c.o.visible=reduce||t>T_COL;c.o.position.x=c.s*(colX+(1-u)*0.25);c.o.position.y=whip;});
    var e=reduce?1:smooth((t-T_DOLLY0)/(T_DOLLY1-T_DOLLY0));
    var tg=tgtClose.clone().lerp(tgtFar,e);camera.position.copy(posClose).lerp(posFar,e);
    camera.position.addScaledVector(dirClose,-0.05*clamp(t/T_DOLLY0)*(1-e));
    var sh=t-lastHit<0.3?0.006*Math.exp(-(t-lastHit)*12)*Math.sin((t-lastHit)*70):0;camera.position.y+=sh;
    camera.lookAt(tg);
    texteAnim(t,V,v,on,lastHit,tLast,T_DOLLY0);
  }};
}

/* ---------- machine guidée : la pile de plaques de l'écran « charge » validé ---------- */
/* plaques numérotées au pas de la salle, la plus légère en haut ; la goupille part du trou de l'an dernier et descend plaque par plaque ;
   la pile se lit par `THRendu.pile`, la même que l'écran « charge » : le chiffre peint sur la plaque visée est la charge notée */
function buildMachine(){
  var V=TIRAGES[idx],PILE=THRendu.pile(V.a,V.b,V.pas,V.nb),i0=PILE.i0,i1=PILE.i1,NB=PILE.kg.length;
  var W=0.62,H=0.05,Dp=0.3,GAPY=0.006,y0=0.04,i;
  var frame=new THREE.MeshStandardMaterial({color:0x2a3038,roughness:0.5,metalness:0.6}),chrome=new THREE.MeshStandardMaterial({color:0xd0d6dd,roughness:0.18,metalness:1});
  var plateM=new THREE.MeshStandardMaterial({color:0x3a4048,roughness:0.42,metalness:0.55});
  var grp=new THREE.Group();scene.add(grp);
  var totalH=y0+NB*(H+GAPY);
  [-1,1].forEach(function(s){var p=new THREE.Mesh(new THREE.BoxGeometry(0.06,totalH+0.9,0.08),frame);p.position.set(s*(W/2+0.12),(totalH+0.9)/2,-0.05);grp.add(p);
    var r=new THREE.Mesh(new THREE.CylinderGeometry(0.012,0.012,totalH+0.6,16),chrome);r.position.set(s*(W/2-0.08),(totalH+0.6)/2,0);grp.add(r);});
  var top=new THREE.Mesh(new THREE.BoxGeometry(W+0.36,0.07,0.14),frame);top.position.set(0,totalH+0.9,-0.05);grp.add(top);
  var base=new THREE.Mesh(new THREE.BoxGeometry(W+0.4,0.04,0.5),frame);base.position.set(0,0.02,0);grp.add(base);
  var plates=[],geo=new THREE.BoxGeometry(W,H,Dp);
  function lab(n){var c=document.createElement('canvas');c.width=256;c.height=32;var g=c.getContext('2d');g.fillStyle='#3a4048';g.fillRect(0,0,256,32);g.fillStyle='rgba(236,232,223,.85)';g.font='700 22px Archivo,system-ui,sans-serif';g.textAlign='left';g.textBaseline='middle';g.fillText(String(n),12,17);var tx=new THREE.CanvasTexture(c);tx.anisotropy=4;tx.colorSpace=THREE.SRGBColorSpace;return tx;}
  for(i=0;i<NB;i++){var mats=[plateM,plateM,plateM,plateM,new THREE.MeshStandardMaterial({map:lab(kg(PILE.kg[NB-1-i])),roughness:0.45,metalness:0.4}),plateM];
    var m=new THREE.Mesh(geo,mats);m.position.set(0,y0+H/2+i*(H+GAPY),0);grp.add(m);plates.push(m);}
  plates.reverse();plates.forEach(function(p){p.userData.y=p.position.y;});
  var stem=new THREE.Mesh(new THREE.CylinderGeometry(0.01,0.01,totalH+0.3,12),chrome);stem.position.set(0,(totalH+0.3)/2+0.02,0);grp.add(stem);
  var cable=new THREE.Mesh(new THREE.CylinderGeometry(0.004,0.004,0.6,8),new THREE.MeshStandardMaterial({color:0x111111,roughness:0.6}));cable.position.set(0,totalH+0.62,0);grp.add(cable);
  var pin=new THREE.Group(),rod=new THREE.Mesh(new THREE.CylinderGeometry(0.008,0.008,0.22,12),chrome);rod.rotation.x=Math.PI/2;rod.position.z=0.04;pin.add(rod);
  var knob=new THREE.Mesh(new THREE.SphereGeometry(0.024,20,14),new THREE.MeshStandardMaterial({color:0xb8574a,roughness:0.35,metalness:0.1}));knob.position.z=0.15;pin.add(knob);grp.add(pin);
  var yOf=function(k){return plates[k].userData.y;};
  var T_OUT=0.9,T_DOWN=1.25,T_PILE=(i1-i0)*THRendu.cadence(i1-i0,0.45,2.4),T_IN=T_DOWN+T_PILE+0.05,T_LIFT=T_IN+0.35,T_DROP=T_LIFT+0.7,T_DOLLY0=T_DROP+0.25,T_DOLLY1=T_DOLLY0+1.3,DUR=T_DOLLY1+THRendu.FIN;
  var dirC=new THREE.Vector3(0.55,0,1).normalize(),tgtC=new THREE.Vector3(-0.05,(yOf(i0)+yOf(i1))/2+0.05,0.05),posC=tgtC.clone().addScaledVector(dirC,1.9);
  var pts=[];[-0.42,0.42].forEach(function(x){[0,totalH+0.95].forEach(function(y){[-0.3,0.3].forEach(function(z){pts.push(new THREE.Vector3(x,y,z));});});});
  var dirF=new THREE.Vector3(0.55,0.25,1).normalize(),tgtF=new THREE.Vector3(0,(totalH+0.95)/2,0),posF=fitCam(pts,dirF,tgtF,1.0,0.95);
  var selM=new THREE.MeshStandardMaterial({color:0x5f8fbf,roughness:0.4,metalness:0.35});
  plates.forEach(function(p){p.userData.mats=p.material.slice();p.userData.sel=p.material.map(function(mm,ix){return ix===4?mm:selM;});});
  var kgPrev=V.a,lastHit=-9;
  return {dur:DUR,update:function(t){
    var out=clamp((t-T_OUT)/0.3),inn=clamp((t-T_IN)/0.25);
    var dn=reduce?1:clamp((t-T_DOWN)/Math.max(T_PILE,0.01)),kf=i0+(i1-i0)*dn,k=Math.floor(kf+1e-6);
    var py=yOf(i0)+(yOf(i1)-yOf(i0))*dn;
    var z=reduce?0:0.12*out*(1-inn);
    var v=t>=T_IN||reduce?V.b:t<T_DOWN?V.a:PILE.kg[k];
    if(v!==kgPrev&&t>T_DOWN)lastHit=t;kgPrev=v;
    var lift=0;if(!reduce&&t>T_LIFT&&t<T_DROP){var u=(t-T_LIFT)/(T_DROP-T_LIFT);lift=0.22*Math.sin(u*Math.PI);}
    var td=t-T_DROP,clank=!reduce&&td>0&&td<0.5?0.008*Math.exp(-td*12)*Math.sin(td*80):0;
    var up=t>T_IN?lift+clank:0;
    var kSel=t<T_DOWN&&!reduce?i0:(t>=T_IN||reduce?i1:k);
    plates.forEach(function(p,j){p.position.y=p.userData.y+(j<=i1?up:0);p.material=j<=kSel?p.userData.sel:p.userData.mats;});
    stem.position.y=(totalH+0.3)/2+0.02+up;cable.position.y=totalH+0.62+(t>T_IN?lift:0);
    pin.position.set(0,py+up,Dp/2+z);
    var e=reduce?1:smooth((t-T_DOLLY0)/(T_DOLLY1-T_DOLLY0));
    camera.position.copy(posC).lerp(posF,e);camera.position.y+=clank*0.5;
    var sh=t-lastHit<0.25?0.004*Math.exp(-(t-lastHit)*14)*Math.sin((t-lastHit)*60):0;camera.position.y+=sh;
    camera.lookAt(tgtC.clone().lerp(tgtF,e));
    texteAnim(t,V,v,v!==V.a||t>=T_IN||reduce,lastHit,T_IN,T_DOLLY0);
  }};
}

/* ---------- lest : ceinture à chaîne ; les disques de l'an dernier y sont déjà, ceux en plus s'enfilent un à un ---------- */
/* chiffre sous le moyeu (le haut du disque est traversé par la chaîne) */
function lestTex(str){
  var S=512,c=document.createElement('canvas');c.width=c.height=S;var g=c.getContext('2d');
  g.fillStyle='#ece8df';g.textAlign='center';g.textBaseline='middle';
  g.font='800 150px Archivo,system-ui,sans-serif';g.fillText(str,S/2,385);
  g.font='700 48px Archivo,system-ui,sans-serif';g.globalAlpha=0.8;g.fillText('KG',S/2,470-0);
  var t=new THREE.CanvasTexture(c);t.anisotropy=renderer.capabilities.getMaxAnisotropy();t.colorSpace=THREE.SRGBColorSpace;return t;
}
function buildLest(){
  var V=TIRAGES[idx],PL=planLest(V),have=PL.have,add=PL.add,all=have.concat(add);
  var BY=0.62,ZC=0.2,GAPP=0.003,TH=function(w){return SPEC[w].th*1.15;};
  var leather=new THREE.MeshStandardMaterial({color:0x22262c,roughness:0.85,metalness:0.05,side:THREE.DoubleSide});
  var steel=new THREE.MeshStandardMaterial({color:0xc4cad2,roughness:0.28,metalness:0.85});
  /* la ceinture : bande ovale, ses deux bouts ramenés devant par deux anneaux en D */
  var belt=new THREE.Mesh(new THREE.CylinderGeometry(1,1,0.1,64,1,true,0.35,Math.PI*2-0.7),leather);belt.scale.set(0.2,1,0.17);belt.rotation.y=Math.PI/2;belt.position.y=BY;scene.add(belt);
  var piping=new THREE.MeshStandardMaterial({color:0x5f8fbf,roughness:0.6,metalness:0.1});
  [-0.05,0.05].forEach(function(dy){var tr=new THREE.Mesh(new THREE.TorusGeometry(1,0.012,6,64,Math.PI*2-0.7),piping);tr.rotation.x=Math.PI/2;tr.rotation.z=-Math.PI/2+0.35;tr.scale.set(0.2,0.17,1);tr.position.y=BY+dy;scene.add(tr);});
  var DX=0.11,dPts=[];
  [-1,1].forEach(function(s){var d=new THREE.Mesh(new THREE.TorusGeometry(0.022,0.005,8,24),steel);d.position.set(s*DX,BY-0.03,ZC-0.035);scene.add(d);dPts.push(new THREE.Vector3(s*DX,BY-0.052,ZC-0.03));});
  /* disques en fonte peinte (même bleu que la barre), chiffre sur la face extérieure */
  var plates=[];
  function mkPlate(w,role,j){
    var sp=SPEC[w],th=TH(w),g=new THREE.Group();
    var mat=new THREE.MeshStandardMaterial({color:BLEU_DISQUE,roughness:0.42,metalness:0.2});
    var inner=new THREE.Mesh(plateGeo(sp.R,th,0.03),mat);inner.rotation.z=Math.PI/2;g.add(inner);
    var tex=lestTex(kg(w)),dm=new THREE.MeshBasicMaterial({map:tex,transparent:true,depthWrite:false,polygonOffset:true,polygonOffsetFactor:-2,opacity:0.92});
    var dec=new THREE.Mesh(new THREE.CircleGeometry(sp.R*0.9,48),dm);dec.rotation.y=Math.PI/2;dec.position.x=th/2+0.0015;g.add(dec);
    var hub=new THREE.Mesh(new THREE.RingGeometry(0.03,0.05,32),steel);hub.rotation.y=Math.PI/2;hub.position.x=th/2+0.001;g.add(hub);
    scene.add(g);plates.push({o:g,w:w,th:th,R:sp.R,role:role,idx:j});
  }
  have.forEach(function(w,j){mkPlate(w,'have',j);});add.forEach(function(w,j){mkPlate(w,'add',j);});
  /* empilement centré sous la ceinture : positions finales pour n disques posés */
  function layout(n){var wtot=0,j,xs=[];for(j=0;j<n;j++)wtot+=plates[j].th+(j?GAPP:0);var x=-wtot/2;for(j=0;j<n;j++){xs.push(x+plates[j].th/2);x+=plates[j].th+GAPP;}return {xs:xs,hw:wtot/2};}
  /* la chaîne : maillons instanciés le long d'un tracé */
  var linkGeo=new THREE.TorusGeometry(0.0105,0.0032,6,14),MAXL=260,links=new THREE.InstancedMesh(linkGeo,steel,MAXL);links.frustumCulled=false;scene.add(links);
  var M4=new THREE.Matrix4(),Q=new THREE.Quaternion(),Q2=new THREE.Quaternion(),SC=new THREE.Vector3(1.45,1,1),XA=new THREE.Vector3(1,0,0),D=new THREE.Vector3(),PP=new THREE.Vector3();
  function chain(path){
    var n=0,carry=0,STEP=0.018;
    for(var s=0;s<path.length-1&&n<MAXL;s++){var a=path[s],b=path[s+1];D.subVectors(b,a);var L=D.length();if(L<1e-5)continue;D.divideScalar(L);
      for(var d=carry;d<L&&n<MAXL;d+=STEP){PP.copy(a).addScaledVector(D,d);Q.setFromUnitVectors(XA,D);Q2.setFromAxisAngle(D,(n%2)*Math.PI/2+0.3);Q.premultiply(Q2);M4.compose(PP,Q,SC);links.setMatrixAt(n++,M4);}
      carry=Math.max(0,STEP-((L-carry)%STEP));if(carry>=STEP)carry=0;}
    links.count=n;links.instanceMatrix.needsUpdate=true;
  }
  var nH=have.length,N=all.length,T_ADD=0.9,GAP=THRendu.cadence(add.length,0.85,3.4),D_IN=0.7;
  var tLast=add.length?T_ADD+(add.length-1)*GAP+D_IN:T_ADD,T_DOLLY0=tLast+0.4,T_DOLLY1=T_DOLLY0+1.3,DUR=T_DOLLY1+THRendu.FIN;
  var hits=add.map(function(w,j){return T_ADD+j*GAP+D_IN;}),vals=[],acc=V.a;add.forEach(function(w){acc+=w;vals.push(acc);});
  /* cadrages : de près sur les disques, de trois quarts ; puis recul sur ceinture + chaîne + disques */
  var Rmax=Math.max.apply(null,all.map(function(w){return SPEC[w].R;}));
  var dirC=new THREE.Vector3(0.95,0.22,1).normalize(),tgtC=new THREE.Vector3(0.02,0.05,ZC),posC=tgtC.clone().addScaledVector(dirC,1.35);
  var pts=[];[-0.24,0.24].forEach(function(x){[-Rmax-0.02,BY+0.08].forEach(function(y){[-0.2,ZC+0.2].forEach(function(z){pts.push(new THREE.Vector3(x,y,z));});});});
  var dirF=new THREE.Vector3(0.75,0.35,1).normalize(),tgtF=new THREE.Vector3(0,(BY-Rmax)/2+0.02,ZC*0.6),posF=fitCam(pts,dirF,tgtF,0.92,0.9);
  halo(0,-Rmax-0.06,ZC,2.2);
  var path=[];
  return {dur:DUR,update:function(t){
    /* combien de disques sont posés ; le suivant glisse le long du brin droit de la chaîne */
    var posed=nH,cur=-1,v=0,j;
    for(j=0;j<add.length;j++){var t0=T_ADD+j*GAP;if(reduce||t>=t0+D_IN)posed=nH+j+1;else if(t>t0){cur=nH+j;v=(t-t0)/D_IN;}}
    var Lp=layout(posed),Lf=layout(cur>=0?cur+1:posed);
    /* le tas se recentre en douceur pendant que le nouveau arrive */
    var mix=cur>=0?smooth((v-0.55)/0.45):0;
    for(j=0;j<N;j++){var p=plates[j];
      if(j<posed){var xa=Lp.xs[j],xb=cur>=0?Lf.xs[j]:xa;p.o.visible=true;p.o.position.set(xa+(xb-xa)*mix,0,ZC);p.o.rotation.set(0,0,0);}
      else if(j===cur){var xe=Lf.xs[j],a1=easeOut(clamp(v/0.55)),a2=clamp((v-0.55)/0.45);a2=a2*a2;
        /* arrivée par le haut à droite, enfilé sur la chaîne, puis glisse contre le tas */
        var sx=xe+0.32,sy=0.36;var x=sx+(xe+0.05-sx)*a1+(-0.05)*a2,y=sy*(1-a1);
        p.o.visible=true;p.o.position.set(x,y,ZC);p.o.rotation.set(0,0,0.55*(1-a1));}
      else p.o.visible=false;}
    var lastHit=-9,val_=V.a,on=false;
    hits.forEach(function(h,j2){if(reduce||t>=h){val_=Math.min(V.b,vals[j2]);on=true;lastHit=h;}});
    if(reduce||t>=tLast){val_=V.b;on=true;}
    var sway=t-lastHit<0.9&&!reduce?0.03*Math.exp(-(t-lastHit)*4)*Math.sin((t-lastHit)*14):0;
    /* tracé : anneau gauche → bord gauche du tas → à travers les disques → (disque qui arrive) → anneau droit */
    var hwL=(cur>=0?Lp.hw+(Lf.hw-Lp.hw)*mix:Lp.hw)+0.012;var g0=Lp.xs.length?Lp.xs[0]-plates[0].th/2:0,g1=cur>=0?Lf.xs[0]-plates[0].th/2:g0,leftX=g0+(g1-g0)*mix-0.012;   /* bord gauche du tas (une chaîne nue : son milieu) */
    var rightX=leftX+2*(hwL-0.012)+0.024;
    path.length=0;path.push(dPts[0],new THREE.Vector3(leftX,0.012,ZC),new THREE.Vector3(Math.min(rightX,cur>=0?plates[cur].o.position.x:rightX),0.012,ZC));
    if(cur>=0&&plates[cur].o.position.x>rightX)path.push(new THREE.Vector3(plates[cur].o.position.x,plates[cur].o.position.y+0.012,ZC));
    else path.push(new THREE.Vector3(rightX,0.012,ZC));
    path.push(dPts[1]);
    chain(path);
    plates.forEach(function(p){p.o.rotation.x=sway*0.4;});
    var e=reduce?1:smooth((t-T_DOLLY0)/(T_DOLLY1-T_DOLLY0));
    camera.position.copy(posC).lerp(posF,e);
    var sh=t-lastHit<0.3?0.005*Math.exp(-(t-lastHit)*12)*Math.sin((t-lastHit)*70):0;camera.position.y+=sh;
    camera.lookAt(tgtC.clone().lerp(tgtF,e));
    texteAnim(t,V,val_,on,lastHit,tLast,T_DOLLY0);
  }};
}

function build(){
  var k=TIRAGES[idx].kind;
  if(k==='barre')return buildBarre();
  if(k==='machine')return buildMachine();
  if(k==='lest')return buildLest();
  return buildRack();
}

/* ---------- lecture ---------- */
function clearScene(){
  scene.traverse(function(o){
    if(o.geometry)o.geometry.dispose();
    var m=o.material;if(m){(Array.isArray(m)?m:[m]).forEach(function(x){if(x.map)x.map.dispose();x.dispose();});}
    if(o.isLight&&o.shadow&&o.shadow.map){o.shadow.map.dispose();o.shadow.map=null;}
  });
  while(scene.children.length)scene.remove(scene.children[0]);scene.fog=null;
}
/* ---------- le défilement : un seul tirage (tes données), la fin signalée à index.html ---------- */
var HOLD=2.4,EMB=window.top!==window,attente=EMB,finDite=false,jouerDemande=false;
function dire(m,x){if(!EMB)return;var o={bilan:m};if(x)for(var k in x)o[k]=x[k];try{top.postMessage(o,'*');}catch(e){}}
var t=0,paused=false,sc=null,idle=true,last=performance.now(),prog=$('#pb');
function total(){return sc.dur+HOLD;}
function go(k,at){
  idx=0;t=at||0;finDite=false;clearScene();lights();size();textes();
  try{sc=build();}catch(e){enPanne(e);}
  if(reduce)t=sc.dur;
  draw();wake();
}
/* la scène ne se construit pas, ou ne se dessine pas : le texte final à sa place, et l'écran continue (`pret`, le défilement, la photo) */
function enPanne(e){oops('scène',e);sc={dur:2,texte:true,update:texteFinal};}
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
window.addEventListener('resize',function(){size();textes();if(sc)draw();});
cv.addEventListener('webglcontextrestored',function(){ENV=null;makeEnv();go(0,t);});
/* test : window.__play(1, secondes) fige la scène à cet instant */
window.__play=function(k,s){paused=true;attente=false;go(0,0);t=reduce?sc.dur:Math.max(0,+s||0);
  /* on rejoue depuis 0 pour que les crans franchis soient datés comme en lecture */
  var tt=0;while(tt<Math.min(t,sc.dur)){tt=Math.min(t,sc.dur,tt+0.03333);sc.update(tt);}draw();return sc.dur;};
ex.textContent='Chargement de la 3D…';
var started=false;function start(){if(started)return;started=true;try{makeEnv();}catch(e){oops('reflets',e);}if(jouerDemande)attente=false;go(0);window.__pret=true;dire('pret',sc.texte?{sans3d:true}:null);}
var polices=document.fonts&&document.fonts.load?Promise.all([document.fonts.load('800 84px Archivo'),document.fonts.load('700 20px Archivo')]):Promise.resolve();
Promise.race([polices,new Promise(function(r){setTimeout(r,2500);})]).then(start,start);
});