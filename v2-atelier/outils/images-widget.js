// L'image du widget Android pour chaque exercice animé (`v2/widget/<slug>.webp`, 384 px, fond transparent), rendue depuis la MÊME animation
// que l'onglet « Comment faire » (THMouvement) : le corps vient de Z-Anatomy, donc CC BY-SA 4.0 comme elle.
//   node v2-atelier/outils/images-widget.js <muscles.json> [part] [sur] [motif]
// `muscles.json` : { slug: [muscles_primaires, muscles_secondaires] }, lu dans le catalogue `exercises` (jamais choisi à la main).
// La pose est celle où l'on reconnaît le geste : la fin, sauf les mouvements dont la fin est debout bras le long du corps, ou bras pliés
// sur la barre (couché et pompes : bras tendus, choisi sur les essais validés le 17/12/2026).
const DEPART = /^(developpe_couche_|developpe_decline|developpe_incline|spoto_bench|presse_au_sol|pompes|step_up|squat_pin|souleve_de_terre_(barre|deficit|prise_arrache|rack_pull|sumo$)|souleve_terre_(chaines|epaule|kettlebell|sumo_kettlebell))/;
// De profil, la barre de traction se réduit à un point.
const TROIS_QUARTS = /^(traction|suspension_barre)/;
// Le sol est vidé, jamais retiré : les parties du matériel portent leur rang (« poulie1 »).
// La vue est agrandie en hauteur : la caméra recule d'autant (le cadrage reste celui de la fiche), plus une marge pour les bouts de barre.
const http=require('http'),fs=require('fs'),path=require('path');
const {chromium}=require('playwright'),Garde=require('../../tests/banc/garde-reseau.js');
const ROOT=path.join(__dirname,'../../v2'),MU=JSON.parse(fs.readFileSync(process.argv[2]));const part=Number(process.argv[3]||0),sur=Number(process.argv[4]||1),motif=new RegExp(process.argv[5]||'');
let L=fs.readdirSync(ROOT+'/mouvements').filter(f=>f.endsWith('.json')).map(f=>f.slice(0,-5)).filter(s=>{const j=JSON.parse(fs.readFileSync(ROOT+'/mouvements/'+s+'.json'));return !!j.images&&!s.includes('--')&&motif.test(s)}).filter((s,i)=>i%sur===part);
const srv=http.createServer((q,r)=>{const p=decodeURIComponent(q.url.split('?')[0]);
 if(p==='/r.html'){r.setHeader('content-type','text/html');return r.end(`<!doctype html><body style="margin:0"><div id=h style="width:760px"></div><script src="/vendor/three.min.js"></script><script src="/vendor/GLTFLoader.js"></script><script>
var W=THREE.WebGLRenderer;THREE.WebGLRenderer=function(o){o=o||{};o.alpha=true;o.premultipliedAlpha=false;o.preserveDrawingBuffer=true;var r=new W(o);r.setClearColor(0,0);return r;};THREE.WebGLRenderer.prototype=W.prototype;
Object.defineProperty(THREE.Scene.prototype,'background',{get:function(){return null},set:function(){}});
function rogner(){const c=document.querySelector('canvas.thm-canevas');const g=document.createElement('canvas');g.width=c.width;g.height=c.height;const x=g.getContext('2d');x.drawImage(c,0,0);const d=x.getImageData(0,0,c.width,c.height).data;let a=1e9,b=1e9,e=-1,f=-1;for(let y=0;y<c.height;y++)for(let i=0;i<c.width;i++)if(d[(y*c.width+i)*4+3]>8){if(i<a)a=i;if(i>e)e=i;if(y<b)b=y;if(y>f)f=y;}window.bord=a<=0||b<=0||e>=c.width-1||f>=c.height-1;const w=e-a+1,h=f-b+1,s=Math.min(368/w,368/h);const o=document.createElement('canvas');o.width=o.height=384;const q=o.getContext('2d');q.imageSmoothingQuality='high';q.drawImage(c,a,b,w,h,(384-w*s)/2,(384-h*s)/2,w*s,h*s);return o.toDataURL('image/webp',.88)}
<\/script><script src="/js/mouvement.js"></script>`)}
 fs.readFile(path.join(ROOT,p),(e,d)=>{if(e){r.statusCode=404;return r.end()}
  if(p.startsWith('/mouvements/')&&p.endsWith('.json')){const j=JSON.parse(d);if(j.materiel)j.materiel=j.materiel.map(x=>x.type!=='sol'&&x.type!=='repere'?x:{type:'machine',pieces:[]});if(TROIS_QUARTS.test(j.cle))j.vueInitiale='troisQuarts';const h0=j.hauteurVue||320;j.hauteurVue=Math.max(460,h0);if(j.camera)j.camera.dist*=j.hauteurVue/h0*(Number(new URL(q.url,'http://x').searchParams.get('recul'))||1.18);d=JSON.stringify(j)}r.end(d)})}).listen(0,async()=>{
 const b=await Garde.lancer(chromium,{executablePath:process.env.CHROMIUM||undefined,args:['--use-gl=swiftshader','--enable-unsafe-swiftshader','--ignore-gpu-blocklist']});const pg=await b.newPage({viewport:{width:800,height:1200},deviceScaleFactor:1});pg.on('pageerror',e=>console.log('ERR',e.message));pg.on('console',m=>{if(m.type()==='error'&&/monter/.test(m.text()))console.log(m.text())});
 await pg.goto('http://localhost:'+srv.address().port+'/r.html');
 for(const slug of L){const t=Date.now();try{const mu=MU[slug]||[[],[]];if(!MU[slug]){console.log('SANS CATALOGUE',slug);continue};
  let r;for(const recul of [1.18,1.5,2]){r=await pg.evaluate(async([slug,mu,p,recul])=>{const H=document.getElementById('h');H.innerHTML='';const h=THMouvement.monter(H,THMouvement.url(slug)+'?recul='+recul,{surErreur:e=>console.error('monter',e&&e.stack),commandes:false,legende:false,muscles:{primaires:mu[0],secondaires:mu[1],stabilisateurs:[]}});await h.pret;if(!h.carte)return null;const deux=()=>new Promise(r=>requestAnimationFrame(()=>requestAnimationFrame(()=>requestAnimationFrame(r))));
   h.pose(p);await deux();const o=rogner();h.arreter();return o},[slug,mu,DEPART.test(slug)?'depart':'fin',recul]);if(!r||!await pg.evaluate(()=>window.bord))break}
  if(!r){console.log('KO',slug,await pg.evaluate(()=>document.getElementById('h').textContent));continue}fs.writeFileSync(ROOT+'/widget/'+slug+'.webp',Buffer.from(r.split(',')[1],'base64'));console.log(slug,Date.now()-t,await pg.evaluate(()=>window.bord)?'COUPÉ':'')}catch(e){console.log('KO',slug,e.message.slice(0,150))}}
 await b.close();srv.close()});
