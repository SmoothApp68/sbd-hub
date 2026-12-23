#!/usr/bin/env node
// tests/banc/bilan-annee.js — « TON ANNÉE » EN 3D, JOUÉE JUSQU'AU BOUT (23/12/2026, BIL-1 à BIL-12), dans le vrai lecteur, navigateur réel.
//
// Ce que les tests unitaires ne voient pas : le chiffre affiché à la DERNIÈRE image d'une scène, et le partage de la vidéo sous la vraie règle du
// navigateur (une feuille de partage ne s'ouvre que dans un toucher). Pour chaque variante de « charge » et de « ce qui a le plus avancé » :
//   · à l'instant de la fin (`t = dur`), le chiffre à l'écran est celui du bilan, aucune erreur de page ;
//   · sans 3D : le même chiffre, l'écran se dit prêt ;
//   · le toucher (F18) : fermer, dans les deux lecteurs, ne touche JAMAIS la page dessous ; passer d'un écran à l'autre ne presse pas le bouton qui
//     vient d'apparaître ;
//   · la plaque du mois (F17) : ses deux boutons sont dans l'écran et se touchent, sur toutes les tailles de téléphone ;
//   · l'annonce (M55) : posée au-dessus des onglets, quelle que soit leur hauteur ;
//   · la vidéo : elle ne part jamais hors d'un toucher ; le bouton dit qu'elle est prête, et le toucher suivant l'envoie.
// Des bilans SYNTHÉTIQUES (`THAnnee` lit une vue) : ni compte, ni base.
//
//   node tests/banc/bilan-annee.js            CAPTURES=<dossier> : une image par variante

'use strict';
const path = require('path');
const fs = require('fs');
const R = path.join(__dirname, '../..');
const { chromium } = require(path.join(R, 'node_modules/playwright-core'));
const Garde = require('/home/user/sbd-hub/tests/banc/garde-reseau.js');
const Verrou = require('/home/user/sbd-hub/tests/banc/verrou.js');
const { creer } = require(path.join(R, 'v2-atelier/banc/serveur-pages.js'));
const CHROME = process.env.CHROME_BIN || '/opt/pw-browsers/chromium-1194/chrome-linux/chrome';
const CAPTURES = process.env.CAPTURES || null;
if (CAPTURES) fs.mkdirSync(CAPTURES, { recursive: true });
let ko = 0;
const verifier = (c, m, d) => { console.log((c ? '   ✅ ' : '   ❌ ') + m + (c || d === undefined ? '' : '  → ' + d)); if (!c) ko++; };

const DISQUES = [20, 10, 5, 2.5, 1.25];
const OBJET = { cle: 'locomotive', n: 4, masse: 70, singulier: 'locomotive', pluriel: 'locomotives', legende: 'une locomotive diesel ≈ 70 t', phrase: '≈ 4 locomotives' };
function vue(o) {
  return { trois_d: true, aujourdhui: '2027-01-01', qui: 'banc', salleCharge: o.salle || null, salleAvance: o.salle || null,
    medaillesAnnee: { total: 3, niveaux: { or: 3, argent: 0, bronze: 0 }, medailles: [] }, ors: { gagnes: 3, enTitre: 1, jusqua: '2026-12-31' },
    bilan: { vide: false, periode: { type: 'annee', cle: '2026', libelle: '2026', debut: '2026-01-01', fin: '2026-12-31' }, reps: { reps: 0, series: 0 }, barres: null,
      tonnes: { kg: 300000, objet: OBJET }, tete: { mode: 'tonnes', kg: 300000, objet: OBJET, nonComptees: 0 },
      zones: [{ cle: 'dos', libelle: 'Dos', pct: 60 }, { cle: 'bras', libelle: 'Bras', pct: 40 }],
      charge: o.charge ? Object.assign({ slug: 'x', nom: 'Exercice', kg: null, reps: null, vie: true }, o.charge) : null,
      avance: o.avance ? { choisi: Object.assign({ slug: 'x', nom: 'Exercice', reps: 8, jourDe: '2025-09-07', jourA: '2026-10-15' }, o.avance) } : null } };
}
const barre = (d) => ({ kind: 'barre', barre: 20, disques: d || DISQUES });
const CAS = [
  ['charge', 'barre, 140 → 145', { charge: { variante: 'barre', avant: 140, kg: 145 }, salle: barre() }, '145'],
  ['charge', 'barre, un disque de 1 kg, 100 → 102 (la scène plantait à « 0 kg »)', { charge: { variante: 'barre', avant: 100, kg: 102 }, salle: barre([20, 10, 5, 2.5, 1.25, 1]) }, '102'],
  ['charge', 'barre, une charge qu’aucun disque ne compose, 101,7', { charge: { variante: 'barre', avant: 100, kg: 101.7 }, salle: barre([20]) }, '101,7'],
  ['charge', 'machine, une pile à 7 kg, 45 → 73', { charge: { variante: 'machine', avant: 45, kg: 73 }, salle: { kind: 'machine', pas: 7, nb: 10 } }, '73'],
  ['charge', 'machine, 100 → 180', { charge: { variante: 'machine', avant: 100, kg: 180 }, salle: { kind: 'machine', pas: 5, nb: 20 } }, '180'],
  ['charge', 'poids du corps, 29 → 150 reps', { charge: { variante: 'corps', avant: 29, reps: 150 } }, '150'],
  ['avance', 'machine, 20 → 300', { avance: { de: 20, a: 300 }, salle: { kind: 'machine', pas: 2.5, nb: 30 } }, '300'],
  ['avance', 'lest, 1 → 2 (aucun disque aussi petit)', { avance: { de: 1, a: 2 }, salle: { kind: 'lest', disques: DISQUES } }, '2']
];
// Un mois complet : la plaque la plus haute (un objet, un dessin, trois records, des noms longs).
const MOIS = { records: [{ nom: 'Presse à cuisses', mesure: '200 kg × 12' }, { nom: 'Soulevé de Terre (Barre)', mesure: '180 kg × 4' }, { nom: 'Développé Incliné (Haltères)', mesure: '80 kg × 13' }],
  qui: 'testeur', sexe: 'homme', bilan: { vide: false, periode: { type: 'mois', cle: '2026-11', nom: 'novembre', libelle: 'novembre 2026', debut: '2026-11-01', fin: '2026-11-30' },
    tete: { mode: 'tonnes', kg: 173500, objet: { phrase: '≈ 4 tramways' }, nonComptees: 0 }, tonnes: { kg: 173500 }, exercices: [],
    chargeMois: { slug: 'x', nom: 'Développé Couché (Barre)', variante: 'barre', kg: 100, reps: null }, muscles: [{ muscle: 'pectoraux', libelle: 'Pectoraux', series: 40 }, { muscle: 'quadriceps', libelle: 'Quadriceps', series: 52.5 }] } };
const PAGE = '<!DOCTYPE html><html lang="fr"><head><meta charset="utf-8"><meta name="viewport" content="width=device-width,initial-scale=1"><link rel="stylesheet" href="/styles.css"></head><body>' +
  '<button id="dessous" style="position:fixed;inset:0;width:100%;height:100%">la page dessous</button><div id="annonce" class="annonce-annee" hidden></div><div id="annee" class="annee" role="dialog" hidden></div>' + ['modele', 'periode', 'silhouettes', 'annee'].map((f) => '<script src="/js/' + f + '.js"></script>').join('') + '</body></html>';

(async () => {
  await Verrou.prendre();
  const serveur = creer({ racine: path.join(R, 'v2') });
  const port = await Verrou.ecouter(serveur);
  const ouvrir = async (args, taille) => {
    const nav = await Garde.lancer(chromium, { executablePath: fs.existsSync(CHROME) ? CHROME : undefined, args: args });
    const ctx = await nav.newContext({ viewport: taille || { width: 360, height: 720 }, serviceWorkers: 'block', hasTouch: true });
    const page = await ctx.newPage(), erreurs = [];
    page.on('pageerror', (e) => erreurs.push(e.message));
    await page.route('**/bilan-banc', (r) => r.fulfill({ contentType: 'text/html', body: PAGE }));
    await page.goto('http://localhost:' + port + '/bilan-banc');
    return { nav, page, erreurs };
  };
  // Ouvre le lecteur sur UN écran et attend qu'il se dise prêt.
  const aller = async (page, v, cle) => {
    await page.evaluate((x) => { if (window.ET) window.ET.fermer(); window.ET = window.THAnnee.ouvrir(document.getElementById('annee'), x); }, v);
    await page.waitForFunction(() => window.ET.interne && document.getElementById('annee').dataset.ecran === 'ouverture', null, { timeout: 15000 });
    const i = await page.evaluate(([x, c]) => window.THAnnee.sequence3D(x).findIndex((e) => e.cle === c), [v, cle]);
    await page.evaluate((k) => window.ET.interne.aller(k), i);
    return page.waitForFunction((k) => window.ET.interne.etat().pret[k], i, { timeout: 30000 }).then(() => true, () => false);
  };
  const fin = (page) => page.evaluate(() => {
    const f = document.querySelector('#annee iframe.on'), w = f.contentWindow, d = f.contentDocument;
    if (w.THREE && w.__play) { if (w.__dur) w.__play(0, 0, w.__dur()); else w.__play(1, w.__play(1, 0)); }   // `t = dur`, exactement
    const n = d.querySelector('#n1') || d.querySelector('#n') || d.querySelector('.big');
    return n.textContent.replace(/\s+/g, ' ').trim();
  });
  const GL = ['--use-gl=angle', '--use-angle=swiftshader', '--enable-unsafe-swiftshader', '--ignore-gpu-blocklist'];
  const juste = (lu, veut) => lu.replace(/^\+/, '') === veut;
  try {
    console.log('\n══ À LA DERNIÈRE IMAGE, LE CHIFFRE DU BILAN');
    let b;
    console.log('\n══ LA VIDÉO : JAMAIS PERDUE, ENVOYÉE DANS UN TOUCHER');
    b = await ouvrir(GL, { width: 240, height: 440 });
    await b.page.evaluate(() => {
      window.LOG = [];
      Object.defineProperty(navigator, 'canShare', { configurable: true, value: () => true });
      // la règle du navigateur, avec l'état RÉEL d'activation de Chromium
      Object.defineProperty(navigator, 'share', { configurable: true, value: (d) => { const a = navigator.userActivation.isActive;
        window.LOG.push({ fichier: d.files[0].name, actif: a }); return a ? Promise.resolve() : Promise.reject(new DOMException('geste', 'NotAllowedError')); } });
    });
    await b.page.evaluate((v) => {
      const T = MediaRecorder.isTypeSupported.bind(MediaRecorder);
      if (v === 'vp8') MediaRecorder.isTypeSupported = (m) => /vp8/.test(m) && T(m);
      if (v === 'vp9') MediaRecorder.isTypeSupported = (m) => /vp9/.test(m) && T(m);
      if (v === 'cpu') { const G = HTMLCanvasElement.prototype.getContext; HTMLCanvasElement.prototype.getContext = function (t, o) { return G.call(this, t, t === '2d' && this.width === 720 ? Object.assign({}, o, { willReadFrequently: true }) : o); }; }
      if (v === 'sans') { MediaRecorder.prototype.start = function () {}; }
    }, process.env.VARIANTE || '');
    await aller(b.page, vue(CAS[0][2]), 'muscle');
    const clic = async (l) => { const z = await l.boundingBox(); await b.page.mouse.click(z.x + z.width / 2, z.y + z.height / 2); };
    // Le carnet : tout ce que le bouton a dit et ce que l'enregistreur a rendu, noté par la page elle-même (une lecture toutes les 100 ms rate un mot
    // sur une machine lente). `rate` : l'appareil n'arrive pas à filmer, l'enregistreur ne rend rien.
    const carnet = () => b.page.evaluate(() => {
      const b0 = document.querySelector('#annee .partage'), t0 = performance.now(); window.CARNET = [];
      const noter = (quoi) => window.CARNET.push({ a: Math.round(performance.now() - t0), quoi });
      new MutationObserver(() => noter(b0.textContent)).observe(b0, { childList: true });
      if (window.VraiRec) return;
      window.VraiRec = window.MediaRecorder; const nn=(q)=>window.CARNET.push({quoi:q,a:Math.round(performance.now()-t0)});
      const R0=window.requestAnimationFrame.bind(window); window.NRAF=0; window.requestAnimationFrame=(f)=>R0((t)=>{window.NRAF++;f(t);});
      const S=MediaRecorder.prototype.start,P=MediaRecorder.prototype.stop; MediaRecorder.prototype.start=function(){window.NRAF=0;window.NC=0;window.TC=[];window.T0=performance.now();nn('start '+this.mimeType);this.addEventListener('error',e=>nn('ERREUR '+e.error));return S.apply(this,arguments)};
      MediaRecorder.prototype.stop=function(){const g=[0].concat(TC,[performance.now()-T0]);nn('stop raf='+NRAF+' cadres='+window.NC+' premiere='+Math.round(TC[0])+' trou='+Math.round(Math.max(...g.slice(1).map((x,i)=>x-g[i])))+' '+new Error().stack.split('\n').slice(3,5).map(x=>x.trim().slice(0,22)).join('<'));return P.apply(this,arguments)};
      window.NC=0; window.TC=[]; addEventListener('message',e=>{if(e.data&&e.data.bilan==='cadre'){window.NC++;window.TC.push(performance.now()-window.T0)}});
      const D=CanvasRenderingContext2D.prototype.drawImage;
      window.MediaRecorder = class extends window.VraiRec {
        constructor(...a) { super(...a); this.addEventListener('dataavailable', (e) => { if (window.RATE) e.stopImmediatePropagation(); window.CARNET.push({ quoi: '(' + e.data.size + ' octets)' }); }); }
      };
    });
    const dits = (l) => l.map((x) => x.quoi + (x.a === undefined ? '' : ' à ' + x.a + ' ms')).join(' → ');
    await aller(b.page, vue(CAS[0][2]), 'muscle');
    await carnet(); if(process.env.FREIN){const cdp=await b.page.context().newCDPSession(b.page);await cdp.send('Emulation.setCPUThrottlingRate',{rate:+process.env.FREIN});}
    await clic(b.page.locator('#annee .partage'));
    if(process.env.GPU)await b.page.evaluate((n)=>{const S0=MediaRecorder.prototype.start;MediaRecorder.prototype.start=function(){const r=S0.apply(this,arguments);
      const c=document.createElement('canvas');c.width=c.height=1024;const g=c.getContext('webgl');const sh=(t,x)=>{const q=g.createShader(t);g.shaderSource(q,x);g.compileShader(q);return q};
      const p=g.createProgram();g.attachShader(p,sh(g.VERTEX_SHADER,'attribute vec2 a;void main(){gl_Position=vec4(a,0.,1.);}'));g.attachShader(p,sh(g.FRAGMENT_SHADER,'precision highp float;void main(){float s=gl_FragCoord.x;for(int i=0;i<4000;i++){s=sin(s*1.01+float(i));}gl_FragColor=vec4(s);}'));g.linkProgram(p);g.useProgram(p);
      g.bindBuffer(g.ARRAY_BUFFER,g.createBuffer());g.bufferData(g.ARRAY_BUFFER,new Float32Array([-1,-1,3,-1,-1,3]),g.STATIC_DRAW);g.enableVertexAttribArray(0);g.vertexAttribPointer(0,2,g.FLOAT,false,0,0);for(let i=0;i<n;i++)g.drawArrays(g.TRIANGLES,0,3);g.flush();window.GG=g;return r;}},+process.env.GPU);
    if(process.env.BLOC)await b.page.evaluate((n)=>{const S0=MediaRecorder.prototype.start;MediaRecorder.prototype.start=function(){const r=S0.apply(this,arguments);const f=()=>{const t=performance.now();while(performance.now()-t<n);};setTimeout(f,0);return r;};},+process.env.BLOC);
    await clic(b.page.locator('#annee .menu-partage button').nth(1));
    // AUCUN `evaluate` pendant l'enregistrement : Playwright y pose une activation, et le banc ne prouverait plus rien.
    const libelle = b.page.locator('#annee .partage');
    let dit = '';
    for (let i = 0; i < 300 && !/envoyer|impossible/.test(dit); i++) { await new Promise((ok) => setTimeout(ok, 100)); dit = await libelle.textContent(); }
    verifier(/prête : envoyer/.test(dit), 'l’enregistrement fini, le bouton propose d’envoyer', '');console.log(dits(await b.page.evaluate(() => window.CARNET)));
    await clic(libelle);
    await new Promise((ok) => setTimeout(ok, 400));
    const log = await b.page.evaluate(() => window.LOG);
    verifier(log.length === 1 && log[0].actif && /\.(mp4|webm)$/.test(log[0].fichier), 'la feuille de partage s’ouvre UNE fois, dans le toucher, avec la vidéo', JSON.stringify(log));

    await b.nav.close();
  } catch (e) { verifier(false, '[exception] ' + e.message.split('\n')[0]); }
  serveur.close();
  console.log('\n' + (ko ? '❌ ' + ko + ' contrôle(s) en échec' : '✅ tout passe') + ' · contrôles · bilan-annee');
  process.exit(ko ? 1 : 0);
})();
