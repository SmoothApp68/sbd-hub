
THBilanEcran.surDonnees(function(D){
'use strict';
(function(h){var q=new DOMParser().parseFromString(h,"text/html");while(q.body.firstChild)document.body.appendChild(document.adoptNode(q.body.firstChild));})("<div class=\"tel\" id=\"tel\">\n  <canvas id=\"c\" aria-hidden=\"true\"><\/canvas>\n  <div class=\"bar\"><i><b><\/b><\/i><\/div>\n  <div class=\"ex\"><\/div>\n\n  <section class=\"s\" id=\"s1\">\n    <div class=\"haut\"><p class=\"lab lab0\" id=\"h1\"><\/p><p class=\"big big0\" id=\"g1\"><span id=\"n1\">0<\/span><small id=\"u1\"><\/small><\/p><p class=\"def0\" id=\"d1\"><\/p><\/div>\n    <div class=\"etiq1\" id=\"p1\"><\/div>\n    <div class=\"bas bas0\">\n      <p id=\"l25\" class=\"avant\"><\/p>\n      <p id=\"l35\" class=\"vie\"><em id=\"l35t\"><\/em><\/p>\n    <\/div>\n  <\/section>\n\n  <\/div>");
var $=function(s){return document.querySelector(s);};
var tel=$('#tel'),cv=$('#c');
var PAST=D.pastille||'',EMB=window.top!==window,M=THModele;
var ERR='';function oops(where,e){ERR='Souci '+where+' : '+String(e&&e.message||e).slice(0,60);var x=document.querySelector('.ex');if(x){x.textContent='Souci '+where+' : '+String(e&&e.message||e).slice(0,60);x.style.color='#e8a090';}}
window.addEventListener('error',function(ev){oops('page',ev.message);});
var reduce=matchMedia('(prefers-reduced-motion: reduce)').matches;
var renderer=null;if(THBilanEcran.webgl()&&typeof THREE!=='undefined')try{renderer=new THREE.WebGLRenderer({canvas:cv,alpha:true,antialias:true,preserveDrawingBuffer:true});}catch(e){renderer=null;}
function textesEcran2(){
  $('#h1').textContent=D.titre;$('#u1').textContent=D.unite;$('#d1').textContent=D.def;
  $('#l25').textContent=D.avant;$('#l35t').textContent=D.vie;$('#l35').style.display=D.vieVraie?'':'none';
}
/* le texte final, tout entier et sans la scène : sans WebGL, ou quand la scène ne se construit pas (les mêmes mots, tout faits par l'hôte) */
function texteFinal(){
  textesEcran2();$('#n1').textContent=D.final;$('.ex').textContent=D.sans3d;$('#p1').style.opacity=0;
  $('#g1').style.opacity=$('#l25').style.opacity=$('#l35').style.opacity=1;$('#g1').style.transform='none';$('#d1').style.opacity=0.72;
}
if(!renderer){cv.style.display='none';texteFinal();
  $('#s1').classList.add('on');document.querySelectorAll('.bar b').forEach(function(b){b.style.width='100%';});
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
/* éclairage par environnement : petite pièce de studio (3 softbox) cuite en reflets, pour que l'or et l'acier brillent */
var ENV=null;
function makeEnv(){try{ENV=THRendu.environnement(renderer,{sombre:0.88});}catch(e){ENV=null;oops('reflets',e);}}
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
/* ---------- écran 2 : la barre qui se charge, avec les disques de la salle ---------- */
var SALLE={barre:D.salle&&D.salle.barre||20,disques:D.salle&&D.salle.disques||[]};   /* la salle : `faits.salleDeLaScene` (barre, disques PRÉSENTS) */
/* cotes réelles par masse et couleurs IWF (lib/rendu.js) */
var SPEC=THRendu.DISQUES;
function build2barre(){
  var KG0=D.kg0,KG1=D.kg1;
  var PL=THRendu.planCharge(KG0,KG1,SALLE.barre,SALLE.disques),keep=PL.keep,off=PL.off,add=PL.add;
  /* le geste de salle : on retire ce qui ne sert plus, puis on enfile les nouveaux disques, un à la fois, des deux côtés */
  var T_OFF=0.9,D_OFF=0.6,STEP_OFF=THRendu.cadence(off.length,0.3,1.2),T_ADD=T_OFF+(off.length?(off.length-1)*STEP_OFF+D_OFF+0.2:0),GAP=THRendu.cadence(add.length,0.8,3.2),D_IN=0.65;
  var tLast=add.length?T_ADD+(add.length-1)*GAP+D_IN:T_ADD,T_COL=tLast+0.15,T_DOLLY0=tLast+0.4,T_DOLLY1=T_DOLLY0+1.3;
  /* barre olympique 20 kg aux vraies cotes, posée sur ses disques : sol, ombre portée et ombres de contact */
  var B=THRendu.barreOlympique({bague:0.715});scene.add(B.groupe);
  var cols=[],sleeves=B.manchons;
  [-1,1].forEach(function(s){var C=THRendu.collier(),cl=new THREE.Group();C.groupe.rotation.z=-s*Math.PI/2;cl.add(C.groupe);cl.visible=false;scene.add(cl);cols.push({o:cl,s:s});});
  var SOL=-0.2262;THRendu.viserLumieres(LUM,new THREE.Vector3(0,-0.1,0),1.5);
  THRendu.solStudio(scene,SOL,7,4);THRendu.recepteurOmbre(scene,SOL,12,0.5);
  [-1,1].forEach(function(s){THRendu.ombreContact(scene,0.42,0.95,s*0.84,SOL+0.001,0,0.55);THRendu.ombreContact(scene,0.24,0.22,s*0.8,SOL+0.0015,0,0.8);});
  var plates=[],x0=0.715;
  function mk(w,role,idx){
    var sp=SPEC[w],xc=x0+sp.th/2;x0+=sp.th+0.002;
    [-1,1].forEach(function(s){var g=new THREE.Group(),D=THRendu.disque(w),inner=D.groupe;inner.rotation.z=-s*Math.PI/2;g.add(inner);scene.add(g);
      plates.push({o:g,ms:D.materiaux,s:s,xc:xc,w:w,role:role,idx:idx,R:sp.R});});
    return xc+sp.th/2;
  }
  keep.forEach(function(w){mk(w,'keep',0);});
  var xKeep=x0;off.forEach(function(w,j){mk(w,'off',j);});
  x0=xKeep;var outerX=xKeep;add.forEach(function(w,j){outerX=mk(w,'add',j);});
  var colX=Math.max(outerX,x0)+0.022;
  var n1=$('#n1'),g1=$('#g1'),d1=$('#d1'),l25=$('#l25'),l35=$('#l35'),p1=$('#p1');
  textesEcran2();
  /* cadrage : de près sur le manchon droit, puis recul jusqu'à toute la barre (calé pour qu'elle tienne entière) */
  var dirClose=new THREE.Vector3(0.3,0.2,1).normalize(),addR=add.length?Math.max.apply(null,add.map(function(w){return SPEC[w].R;})):0.2,xmC=(xKeep+outerX)/2+0.12,tgtClose=new THREE.Vector3(xmC,0,0),posClose=tgtClose.clone().addScaledVector(dirClose,Math.min(1.1,Math.max(0.62,addR*5.2)));
  var ptsBar=[];[-1.12,1.12].forEach(function(x){[-0.24,0.24].forEach(function(y){[-0.24,0.24].forEach(function(z){ptsBar.push(new THREE.Vector3(x,y,z));});});});
  var tgtFar=new THREE.Vector3(0,0,0),dirFar=new THREE.Vector3(0.5,0.5,1).normalize();
  fitCam(ptsBar,dirFar,tgtFar,0.99,0.8);var posFar=camera.position.clone();
  var lastHit=-9,hits=add.map(function(w,j){return T_ADD+j*GAP+D_IN;});
  return {dur:T_DOLLY1+THRendu.FIN,update:function(t){
    var wt=SALLE.barre,tw=t-tLast,whip=tw>0&&tw<1.2&&!reduce?-0.022*Math.exp(-tw*4)*Math.cos(tw*26):0;
    sleeves.forEach(function(o){o.position.y=whip;});
    plates.forEach(function(p){
      var x=p.xc,vis=true,op=1;
      if(p.role==='off'){var u=clamp((t-T_OFF-(off.length-1-p.idx)*STEP_OFF)/D_OFF),ue=u*u;x=p.xc+ue*1.9;op=clamp((1-u)/0.3);vis=u<1;if(u<1)wt+=p.w;}
      else if(p.role==='add'){var t0=T_ADD+p.idx*GAP,v=clamp((t-t0)/D_IN),a1=easeOut(clamp(v/0.35)),a2=clamp((v-0.6)/0.4);a2=a2*a2;vis=t>t0;x=p.xc+0.3*(1-a2)+0.25*(1-a1);op=clamp(v/0.2);p.o.rotation.y=-p.s*0.45*(1-a2);if(v>=1)wt+=p.w;}
      else wt+=p.w;
      p.cur=x;p.o.visible=vis;p.o.position.x=p.s*x;p.o.position.y=whip;if(p.op!==op){THRendu.opacite(p.ms,op);p.op=op;}
    });
    var shown=t>=tLast?KG1:Math.min(KG1,Math.max(KG0,wt));   /* la fin est la vraie charge, même quand les disques ne font que s'en approcher */
    n1.textContent=fmtKg(shown);
    hits.forEach(function(h){if(t>=h)lastHit=Math.max(lastHit,h);});
    var ge=reduce?1:clamp((t-0.2)/0.4);g1.style.opacity=ge.toFixed(3);
    var pk=t-lastHit<0.3?1+0.035*Math.sin((t-lastHit)/0.3*Math.PI):1;g1.style.transform='scale('+pk.toFixed(4)+')';g1.style.transformOrigin='left bottom';
    d1.style.opacity=(0.72*(reduce?1:clamp((t-0.5)/0.4))).toFixed(3);
    l25.style.opacity=reduce?1:clamp((t-0.5)/0.4).toFixed(3);
    l35.style.opacity=reduce?1:clamp((t-T_DOLLY1-0.1)/0.4).toFixed(3);
    cols.forEach(function(c){var u=clamp((t-T_COL)/0.25);c.o.visible=t>T_COL;c.o.position.x=c.s*(colX+(1-u)*0.25);c.o.position.y=whip;});
    /* caméra : gros plan, puis recul ; petit choc de la barre à chaque disque */
    var e=clamp((t-T_DOLLY0)/(T_DOLLY1-T_DOLLY0));e=e*e*(3-2*e);if(reduce)e=1;
    var tg=tgtClose.clone().lerp(tgtFar,e);camera.position.copy(posClose).lerp(posFar,e);
    camera.position.addScaledVector(dirClose,-0.05*clamp(t/T_DOLLY0)*(1-e));
    var sh=t-lastHit<0.3?0.006*Math.exp(-(t-lastHit)*12)*Math.sin((t-lastHit)*70):0;camera.position.y+=sh;
    camera.lookAt(tg);
    /* pastille du disque qui vient d'être enfilé, au-dessus du manchon droit */
    var pa=null;plates.forEach(function(p){if(p.role==='add'&&p.s===1){var t0=T_ADD+p.idx*GAP;if(t>t0+0.1&&t<t0+D_IN+0.5)pa=p;}});
    if(pa&&e<0.3){_v.set(pa.cur,-pa.R-0.06,0).project(camera);var r=cv.getBoundingClientRect(),tr=tel.getBoundingClientRect();
      p1.style.left=((_v.x+1)/2*r.width+r.left-tr.left)+'px';p1.style.top=((1-_v.y)/2*r.height+r.top-tr.top)+'px';p1.textContent=M.kgTexte(pa.w);p1.style.opacity=1;}
    else p1.style.opacity=0;
  }};
}

/* ---------- écran 2, variantes : qui choisit quoi (priorités → barre la plus faite → exercice chargé le plus fait → poids du corps) ---------- */
function build2(){
  var v={type:D.variante==='machine'?'pile':D.variante==='corps'?'craie':'barre'};
  $('#p1').style.opacity=0;
  if(v.type==='pile')return build2pile();
  if(v.type==='craie')return build2craie();
  return build2barre();
}
function anim2(t,o){
  var g1=$('#g1'),d1=$('#d1'),l25=$('#l25'),l35=$('#l35');
  g1.style.opacity=(reduce?1:clamp((t-0.2)/0.4)).toFixed(3);
  var pk=t-o.lastHit<0.3?1+0.035*Math.sin((t-o.lastHit)/0.3*Math.PI):1;g1.style.transform='scale('+pk.toFixed(4)+')';g1.style.transformOrigin='left bottom';
  d1.style.opacity=(0.72*(reduce?1:clamp((t-0.5)/0.4))).toFixed(3);
  l25.style.opacity=reduce?1:clamp((t-0.5)/0.4).toFixed(3);
  l35.style.opacity=reduce?1:clamp((t-o.tVie)/0.4).toFixed(3);
}

/* Machine guidée : la pile de plaques. Exemple : chest press convergent, 40 kg en 2025 → 55 kg en 2026 (plaques de 5 kg). */
function build2pile(){
  var KG0=D.kg0,KG1=D.kg1,PILE=THRendu.pile(KG0,KG1,D.pas,D.nb),i0=PILE.i0,i1=PILE.i1,NB=PILE.kg.length;
  textesEcran2();
  var W=0.62,H=0.05,Dp=0.3,GAPY=0.006,y0=0.04,i;
  /* machine : cadre en tube peint époxy, guides chromés, plaques en fonte (trous de guides, fente de goupille), chiffres peints */
  var frame=THRendu.peintureEpoxy(0x1e2328),chrome=THRendu.chrome({rugosite:0.08});
  var plateM=THRendu.peintureEpoxy(0x2a2e34,{rugosite:0.55,metal:0.25,vernis:0.2});
  var grp=new THREE.Group();scene.add(grp);
  var totalH=y0+NB*(H+GAPY),GX=W/2-0.08;
  function piece(geo,mat,x,y,z){var m=new THREE.Mesh(geo,mat);m.position.set(x,y,z);m.castShadow=m.receiveShadow=true;grp.add(m);return m;}
  [-1,1].forEach(function(s){piece(THRendu.boiteArrondie(0.06,totalH+0.9,0.08,0.012),frame,s*(W/2+0.12),(totalH+0.9)/2,-0.05);
    piece(new THREE.CylinderGeometry(0.012,0.012,totalH+0.6,32),chrome,s*GX,(totalH+0.6)/2,0);});
  piece(THRendu.boiteArrondie(W+0.36,0.07,0.14,0.014),frame,0,totalH+0.9,-0.05);
  piece(THRendu.boiteArrondie(W+0.4,0.04,0.5,0.01),frame,0,0.02,0);
  /* plaques : le chiffre est peint sur la tranche avant, à gauche, comme sur les vraies machines */
  var plates=[],geo=THRendu.geoPlaquePile(W,H,Dp,[-GX,GX]),labG=new THREE.PlaneGeometry(W*0.42,H*0.62);
  for(i=0;i<NB;i++){var m=piece(geo,plateM,0,y0+H/2+i*(H+GAPY),0);
    var lt=new THREE.Mesh(labG,new THREE.MeshStandardMaterial({map:THRendu.texChiffrePlaque(PILE.kg[NB-1-i]),transparent:true,roughness:0.5,metalness:0,polygonOffset:true,polygonOffsetFactor:-2}));
    lt.position.set(-W/2+W*0.21+0.012,0,Dp/2+0.0008);m.add(lt);plates.push(m);}
  /* la pile se lit du haut vers le bas : la plaque i (depuis le haut) porte `PILE.kg[i]` */
  plates.reverse();plates.forEach(function(p){p.userData.y=p.position.y;});
  var stem=piece(new THREE.CylinderGeometry(0.01,0.01,totalH+0.3,24),chrome,0,(totalH+0.3)/2+0.02,0);
  var cable=piece(new THREE.CylinderGeometry(0.004,0.004,0.6,12),new THREE.MeshPhysicalMaterial({color:0x0e0f11,roughness:0.35,clearcoat:0.6}),0,totalH+0.62,0);
  /* la goupille : tige chromée + bouton rouge, enfoncée dans la fente d'une plaque */
  var pin=new THREE.Group(),rod=new THREE.Mesh(new THREE.CylinderGeometry(0.008,0.008,0.22,20),chrome);rod.rotation.x=Math.PI/2;rod.position.z=0.04;rod.castShadow=true;pin.add(rod);
  var knob=new THREE.Mesh(new THREE.SphereGeometry(0.024,32,20),new THREE.MeshPhysicalMaterial({color:0xb8392e,roughness:0.3,metalness:0,clearcoat:1,clearcoatRoughness:0.1}));knob.scale.z=0.8;knob.position.z=0.15;knob.castShadow=true;pin.add(knob);grp.add(pin);
  THRendu.viserLumieres(LUM,new THREE.Vector3(0,totalH/2,0),1.6);
  THRendu.solStudio(scene,0,5,3.5);THRendu.recepteurOmbre(scene,0.0005,8,0.45);THRendu.ombreContact(scene,1.3,0.9,0,0.001,0,0.7);
  var yOf=function(k){return plates[k].userData.y;};
  var T_OUT=0.9,T_DOWN=1.25,T_PILE=(i1-i0)*THRendu.cadence(i1-i0,0.45,2.4),T_IN=T_DOWN+T_PILE+0.05,T_LIFT=T_IN+0.35,T_DROP=T_LIFT+0.7,T_DOLLY0=T_DROP+0.25,T_DOLLY1=T_DOLLY0+1.3;
  var n1=$('#n1'),p1=$('#p1'),o={lastHit:-9,tVie:T_DOLLY1+0.1};
  var dirC=new THREE.Vector3(0.55,0,1).normalize(),tgtC=new THREE.Vector3(-0.05,(yOf(i0)+yOf(i1))/2+0.1,0.05),posC=tgtC.clone().addScaledVector(dirC,1.9);
  var pts=[];[-0.5,0.5].forEach(function(x){[0,totalH+0.95].forEach(function(y){[-0.3,0.3].forEach(function(z){pts.push(new THREE.Vector3(x,y,z));});});});
  var dirF=new THREE.Vector3(0.55,0.25,1).normalize(),tgtF=new THREE.Vector3(0,(totalH+0.95)/2,0);[-0.42,0.42].forEach(function(x,ix){pts.forEach(function(p){if(Math.abs(p.x)===0.5)p.x=Math.sign(p.x)*0.42;});});fitCam(pts,dirF,tgtF,1.0,0.97);var posF=camera.position.clone();
  var selM=THRendu.peintureEpoxy(0x34618f,{rugosite:0.38,metal:0.3,vernis:0.5});
  plates.forEach(function(p){p.userData.mats=plateM;p.userData.sel=selM;});
  return {dur:T_DOLLY1+THRendu.FIN,update:function(t){
    /* goupille : sort, descend plaque par plaque (le chiffre suit), rentre */
    var out=clamp((t-T_OUT)/0.3),inn=clamp((t-T_IN)/0.25),k=i0;
    var dn=clamp((t-T_DOWN)/Math.max(T_PILE,0.01)),kf=i0+(i1-i0)*dn;k=Math.floor(kf+1e-6);
    var py=yOf(i0)+(yOf(i1)-yOf(i0))*dn;
    var z=0.0+0.12*out*(1-inn);
    var kg=t<T_DOWN?KG0:t>=T_IN?KG1:PILE.kg[k];
    if(kg!==o.kgPrev&&t>T_DOWN){o.lastHit=t;}o.kgPrev=kg;
    /* la charge sélectionnée monte (le câble tire), redescend avec un choc */
    var lift=0;if(t>T_LIFT&&t<T_DROP){var u=(t-T_LIFT)/(T_DROP-T_LIFT);lift=0.22*Math.sin(u*Math.PI);}
    var td=t-T_DROP,clank=td>0&&td<0.5?0.008*Math.exp(-td*12)*Math.sin(td*80):0;
    var kSel=t<T_DOWN?i0:(t>=T_IN?i1:k);plates.forEach(function(p,j){p.position.y=p.userData.y+(j<=i1&&t>T_IN?lift+clank:0);p.material=j<=kSel?p.userData.sel:p.userData.mats;});
    stem.position.y=(totalH+0.3)/2+0.02+(t>T_IN?lift+clank:0);cable.position.y=totalH+0.62+(t>T_IN?lift:0);
    pin.position.set(W*0.0,py+(t>T_IN?lift+clank:0),Dp/2+z);
    n1.textContent=fmtKg(kg);
    anim2(t,o);
    var e=clamp((t-T_DOLLY0)/(T_DOLLY1-T_DOLLY0));e=e*e*(3-2*e);if(reduce)e=1;
    var tg=tgtC.clone().lerp(tgtF,e);camera.position.copy(posC).lerp(posF,e);camera.position.y+=clank*0.5;camera.lookAt(tg);
    /* pastille sur la plaque visée par la goupille */
    if(t>T_DOWN&&t<T_IN+0.6&&e<0.2){_v.set(-W/2,py,Dp/2).project(camera);var r=cv.getBoundingClientRect(),tr=tel.getBoundingClientRect();
      p1.style.left=((_v.x+1)/2*r.width+r.left-tr.left-34)+'px';p1.style.top=((1-_v.y)/2*r.height+r.top-tr.top-16)+'px';p1.textContent=M.kgTexte(kg);p1.style.opacity=1;}
    else p1.style.opacity=0;
  }};
}

/* Poids du corps : le tableau à craie de la salle. Exemple : tractions, 8 d'affilée en 2025 → 14 en 2026. */
function build2craie(){
  var R0=D.r0,R1=D.r1;
  textesEcran2();
  var CW=1024,CH=640,cvs=document.createElement('canvas');cvs.width=CW;cvs.height=CH;var g=cvs.getContext('2d');
  var tex=new THREE.CanvasTexture(cvs);tex.anisotropy=4;
  var board=new THREE.Mesh(new THREE.PlaneGeometry(1.6,1.0),new THREE.MeshStandardMaterial({map:tex,roughness:0.9,metalness:0,envMapIntensity:0.5,normalMap:THRendu.texMartele(),normalScale:new THREE.Vector2(0.12,0.12)}));board.receiveShadow=true;scene.add(board);
  /* cadre en bois verni aux arêtes arrondies, auget, bâton de craie ; ombres douces sur l'ardoise */
  var wood=THRendu.bois();
  [[0,0.53,1.72,0.06],[0,-0.53,1.72,0.06],[-0.83,0,0.06,1.12],[0.83,0,0.06,1.12]].forEach(function(f){var m=new THREE.Mesh(THRendu.boiteArrondie(f[2],f[3],0.05,0.012),wood);m.position.set(f[0],f[1],0.01);m.castShadow=m.receiveShadow=true;scene.add(m);});
  var tray=new THREE.Mesh(THRendu.boiteArrondie(1.5,0.03,0.09,0.008),wood);tray.position.set(0,-0.57,0.05);tray.castShadow=tray.receiveShadow=true;scene.add(tray);
  var chalk=new THREE.Mesh(THRendu.tour([[0,-0.045],[0.011,-0.045,0.004],[0.012,-0.04],[0.012,0.045,0.003],[0,0.045]],24),new THREE.MeshStandardMaterial({color:0xf3f1ea,roughness:0.95,envMapIntensity:0.6}));chalk.rotation.z=Math.PI/2;chalk.position.set(0.45,-0.543,0.06);chalk.castShadow=true;scene.add(chalk);
  THRendu.viserLumieres(LUM,new THREE.Vector3(0,0,0),1.2);
  /* bâtons : 4 verticaux puis 1 en travers ; l'avant en haut (gris), l'année dessous (craie blanche). Une rangée fait 900 px sur 170 ; au-delà, les bâtons
     rapetissent et passent sur plusieurs rangées, à la même échelle en haut et en bas : le tableau les montre TOUS */
  var GR=Math.ceil(Math.max(R0,R1)/5),RANGEES=1,ECH=0,q_;
  for(q_=1;q_<=6;q_++){var e_=Math.min(1,900/(204*Math.ceil(GR/q_)),1/q_);if(e_>ECH+1e-9){ECH=e_;RANGEES=q_;}}
  var PAR=Math.ceil(GR/RANGEES);
  function marks(n,yTop){var L=[];for(var k=0;k<n;k++){var inG=k%5,gr=Math.floor(k/5),x=90+(gr%PAR)*204*ECH,y=yTop+Math.floor(gr/PAR)*170*ECH;
      if(inG<4){var xx=x+inG*36*ECH;L.push([xx,y,xx+4*ECH,y+150*ECH]);}else L.push([x-16*ECH,y+120*ECH,x+136*ECH,y+34*ECH]);}
    return L;}
  var A=marks(R0,110),B=marks(R1,360);
  function seed(a){var x=Math.sin(a*91.7)*1e4;return x-Math.floor(x);}
  function stroke(l,frac,col,w,sd){var x0=l[0],y0=l[1],x1=x0+(l[2]-x0)*frac,y1=y0+(l[3]-y0)*frac;
    for(var p=0;p<4;p++){g.strokeStyle=col.replace('A',(0.35+0.25*seed(sd+p)).toFixed(2));g.lineWidth=w*Math.max(0.45,ECH)*(0.6+0.6*seed(sd*3+p));g.lineCap='round';
      var tr=5*ECH;g.beginPath();g.moveTo(x0+(seed(sd+p*7)-0.5)*tr,y0+(seed(sd+p*5)-0.5)*tr);g.lineTo(x1+(seed(sd+p*11)-0.5)*tr,y1+(seed(sd+p*13)-0.5)*tr);g.stroke();}}
  function bg(){g.fillStyle='#1d2a24';g.fillRect(0,0,CW,CH);for(var q=0;q<900;q++){g.fillStyle='rgba(255,255,255,'+(0.015+0.03*seed(q*3.1)).toFixed(3)+')';g.fillRect(seed(q)*CW,seed(q+.5)*CH,2+seed(q*7)*6,1+seed(q*9)*3);}
    g.fillStyle='rgba(236,232,223,.45)';g.font='700 52px Archivo,system-ui,sans-serif';g.fillText(D.rangAvant,36,86);g.fillStyle='rgba(236,232,223,.85)';g.fillText(D.rangIci,36,336);}
  var T0=0.9,CAD=THRendu.cadence(R1,0.232,4),ST=CAD*0.862,GP=CAD*0.69,times=[],durs=[],tt=T0;for(var k=0;k<R1;k++){var d_=k===R0?0.5:ST;if(k===R0)tt+=0.25;times.push(tt);durs.push(d_);tt+=d_+(k%5===4?GP:0);}
  var tLast=times[R1-1]+durs[R1-1],T_D0=tLast+0.3,T_D1=T_D0+1.2,n1=$('#n1'),o={lastHit:-9,tVie:T_D1+0.1},lastDrawn=-2;
  var dust=[],dc=document.createElement('canvas');dc.width=dc.height=32;var dg=dc.getContext('2d'),dr=dg.createRadialGradient(16,16,0,16,16,16);dr.addColorStop(0,'rgba(240,240,235,.9)');dr.addColorStop(1,'rgba(240,240,235,0)');dg.fillStyle=dr;dg.fillRect(0,0,32,32);var dTex=new THREE.CanvasTexture(dc);
  for(k=0;k<24;k++){var sp=new THREE.Sprite(new THREE.SpriteMaterial({map:dTex,transparent:true,depthWrite:false,opacity:0}));scene.add(sp);dust.push(sp);}
  var dirC=new THREE.Vector3(0.12,0.04,1).normalize(),tgtC=new THREE.Vector3(-0.05,0.02,0),posC=tgtC.clone().addScaledVector(dirC,2.75);
  var pts=[];[-0.86,0.86].forEach(function(x){[-0.6,0.56].forEach(function(y){pts.push(new THREE.Vector3(x,y,0));});});
  var dirF=new THREE.Vector3(0.32,0.08,1).normalize(),tgtF=new THREE.Vector3(0,0,0);fitCam(pts,dirF,tgtF,0.95,0.9);var posF=camera.position.clone();
  return {dur:T_D1+THRendu.FIN,update:function(t){
    var done=0,cur=-1,frac=0;times.forEach(function(s,k){if(t>=s+durs[k])done=k+1;else if(t>=s){cur=k;frac=(t-s)/durs[k];}});
    var key=done*100+Math.round(frac*10);
    if(key!==lastDrawn){lastDrawn=key;bg();A.forEach(function(l,k){stroke(l,1,'rgba(160,170,180,A)',9,k+1);});
      for(var k=0;k<done;k++)stroke(B[k],1,k===R0?'rgba(232,196,104,A)':'rgba(245,243,236,A)',k===R0?14:11,k+50);if(cur>=0)stroke(B[cur],frac,cur===R0?'rgba(232,196,104,A)':'rgba(245,243,236,A)',cur===R0?14:11,cur+50);tex.needsUpdate=true;}
    /* le compteur part de l'avant et ne bouge qu'au premier bâton de plus (l'écran n'existe que si l'année le dépasse) */
    n1.textContent=t>=tLast?D.final:String(Math.max(R0,done));
    if(done>(o.doneP||0)&&done>R0)o.lastHit=t;o.doneP=done;
    /* poussière de craie au bout du trait */
    var lt=cur>=0?B[cur]:null;dust.forEach(function(d,q){if(!lt){d.material.opacity=0;return;}var ph=((t*4)+q/10)%1,xx=lt[0]+(lt[2]-lt[0])*frac,yy=lt[1]+(lt[3]-lt[1])*frac;
      d.position.set(xx/CW*1.6-0.8+(seed(q)-0.5)*0.03,0.5-yy/CH*1.0-ph*0.06,0.02+ph*0.04);var z_=0.008+ph*0.022;d.position.x+=(seed(q*5)-0.5)*0.05*ph;d.scale.set(z_,z_,1);d.material.opacity=0.75*(1-ph);});
    anim2(t,o);
    var e=clamp((t-T_D0)/(T_D1-T_D0));e=e*e*(3-2*e);if(reduce)e=1;
    camera.position.copy(posC).lerp(posF,e);camera.lookAt(tgtC.clone().lerp(tgtF,e));
  }};
}

function fmtKg(v){return M.nombreTexte(v);}

/* ---------- le défilement ---------- */
var bars=document.querySelectorAll('.bar b');
/* tenue après la fin de l'animation, avant de passer à l'écran suivant (dans index.html) */
var HOLD=1.6;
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
  $('#s1').classList.add('on');
  try{sc=build2();}catch(e){enPanne(e);}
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