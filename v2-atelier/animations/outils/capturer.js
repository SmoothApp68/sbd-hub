#!/usr/bin/env node
// v2-atelier/animations/outils/capturer.js — UNE ANIMATION RENDUE PAR LE VRAI CODE DE L'APP, en PNG, à des instants choisis.
//
// Rien n'est réimplémenté : la page de capture charge `v2/js/mouvement.js` tel qu'il est servi, et `THMouvement.monter` y
// injecte three.js et GLTFLoader depuis `/vendor/`, lit le corps (`/mouvements/corps-glb.json`) et l'exercice, comme sur la
// fiche « Comment faire ». La seule chose posée par l'outil est l'état de la carte avant un rendu (instant, angle de vue) :
// `carte.t`, `carte.az`, `carte.el`, puis `atelier.pose(carte, mode)` — le chemin des boutons « Départ », « Fin » de l'app.
//
// Aucun réseau extérieur : navigateur ouvert par `Garde.lancer` (tests/banc/garde-reseau.js), fichiers servis par le serveur
// de banc (`v2-atelier/banc/serveur-pages.js`, qui imite Cloudflare Pages) sur un port local ; la page de capture elle-même
// est servie par interception (`/__capture/`), jamais écrite dans `v2/`.
//
// LES INSTANTS (`instants(A)`) :
//   depart  : la pose « Départ » de l'app (`A.depart`, mode 'depart') ;
//   p25, milieu, p75 : 25, 50 et 75 % du trajet de l'instant de départ à l'instant de fin de la boucle
//             (`boucle.instants[boucle.depart].t` → `boucle.instants[boucle.fin].t`, en avançant dans la boucle) ; si les
//             deux tombent au même temps, 25, 50 et 75 % de la boucle entière ;
//   fin     : la pose « Fin » de l'app (`A.fin`, mode 'fin') ;
//   pire    : si `--pire <t>` est donné (secondes dans la boucle, celles de mesures.json), cet instant-là.
// LES ANGLES : profil, face, troisQuarts = `Commun.vuesDe(A)` (les vues de l'app, celles du JSON les remplacent) ; aussi dos.
// LA TAILLE : 380 px de large (1×), et 760 px (2×, le même cadrage à deux fois plus de pixels) ; la hauteur suit
//   `hauteurVue` comme dans l'app (largeur × hauteurVue / 356). Le rendu se fait à devicePixelRatio 1 : le PNG a exactement
//   ces pixels. (Sur téléphone, l'app plafonne son pixelRatio à 1,5 : le 1× est donc un peu moins fin que l'écran.)
// LES MUSCLES : ceux du catalogue de l'app (table `exercises`) ne sont PAS dans le dépôt et la base ne se lit pas d'ici.
//   `--catalogue <fichier.json>` ({ slug: { primaires, secondaires, stabilisateurs } }, clés de `Semaine.LIBELLES_MUSCLE`)
//   les donne ; sans lui, les primaires sont relues dans `sousTitre` du JSON (« Quadriceps · Adducteurs · Fessiers ») par les
//   libellés de l'app, et la planche le dit (« muscles : sous-titre du JSON »).
//
//   node v2-atelier/animations/outils/capturer.js <slug|fichier.json> [--sortie dossier] [--pire 1.25]
//        [--angles profil,face,troisQuarts] [--echelles 1,2] [--catalogue muscles.json]
//   → <sortie>/<fichier>/<instant>-<angle>-<échelle>x.png   (sortie par défaut : /home/claude/anim/captures)
//
// En module : const Cap = require('./capturer.js'); const atelier = await Cap.ouvrir(); await atelier.capturer(...);
//   await atelier.fermer();  — `planche.js` s'en sert.
'use strict';
const fs = require('fs');
const path = require('path');
const R = path.join(__dirname, '../../..');
const { chromium } = require(path.join(R, 'node_modules/playwright-core'));
const Garde = require(path.join(R, 'tests/banc/garde-reseau.js'));
const { creer } = require(path.join(R, 'v2-atelier/banc/serveur-pages.js'));
const Verrou = require(path.join(R, 'tests/banc/verrou.js'));
const Mouvement = require(path.join(R, 'v2/js/mouvement.js'));
const DOSSIER = path.join(R, 'v2/mouvements');

function chrome() {
  if (process.env.CHROME_BIN) return process.env.CHROME_BIN;
  const base = '/opt/pw-browsers';
  const cands = fs.existsSync(base) ? fs.readdirSync(base).filter((d) => /^chromium-\d+$/.test(d)).sort().reverse() : [];
  for (const d of cands) for (const s of ['chrome-linux64/chrome', 'chrome-linux/chrome']) { const p = path.join(base, d, s); if (fs.existsSync(p)) return p; }
  return undefined;   // celui de playwright-core
}
// WebGL logiciel, comme le banc tests/banc/mouvement.js
const ARGS = ['--no-sandbox', '--use-gl=angle', '--use-angle=swiftshader', '--enable-unsafe-swiftshader', '--ignore-gpu-blocklist', '--disable-dev-shm-usage'];
const LARGEUR = 380;
const ANGLES = ['profil', 'face', 'troisQuarts'];

// une cible : un slug du CATALOGUE de l'app, ou un fichier de v2/mouvements/ (les versions : `<slug>--<version>.json`)
function fichierDe(cible) {
  if (/\.json$/.test(cible)) { if (!fs.existsSync(path.join(DOSSIER, cible))) throw new Error('fichier inconnu : ' + cible); return cible; }
  const u = Mouvement.url(cible); if (!u) throw new Error('slug absent du CATALOGUE : ' + cible);
  return u.replace(/^\/mouvements\//, '');
}
function lireJSON(fichier) { return JSON.parse(fs.readFileSync(path.join(DOSSIER, fichier), 'utf8')); }

// les instants d'une animation (voir l'en-tête)
function instants(A, pire) {
  const bo = A.boucle, I = bo.instants || {}, dur = bo.dur;
  const t0 = I[bo.depart] ? I[bo.depart].t : 0, t1 = I[bo.fin] ? I[bo.fin].t : dur / 2;
  let span = ((t1 - t0) % dur + dur) % dur, base = t0, mode = 'trajet';
  if (span < 1e-6) { span = dur; base = 0; mode = 'boucle'; }
  const at = (p) => +(((base + p * span) % dur + dur) % dur).toFixed(4);
  const L = [{ nom: 'depart', mode: 'depart', t: t0, libelle: 'Départ' },
    { nom: 'p25', mode: 'fige', t: at(0.25), libelle: '25 %' }, { nom: 'milieu', mode: 'fige', t: at(0.5), libelle: 'Milieu' },
    { nom: 'p75', mode: 'fige', t: at(0.75), libelle: '75 %' }, { nom: 'fin', mode: 'fin', t: t1, libelle: 'Fin' }];
  if (typeof pire === 'number' && isFinite(pire)) L.push({ nom: 'pire', mode: 'fige', t: +(((pire % dur) + dur) % dur).toFixed(4), libelle: 'Pire' });
  L.repartition = mode;
  return L;
}

// les muscles affichés : le catalogue donné, sinon les primaires relues dans le sous-titre du JSON
function musclesDe(A, slug, catalogue) {
  if (catalogue && catalogue[slug]) return { source: 'catalogue', muscles: catalogue[slug] };
  const inv = {}; Object.keys(Mouvement.commun.LIBELLES).forEach((k) => { inv[Mouvement.commun.LIBELLES[k].toLowerCase()] = k; });
  const prim = String(A.sousTitre || '').split('·').map((x) => x.trim().toLowerCase()).filter(Boolean).map((x) => inv[x]).filter(Boolean);
  return { source: 'sous-titre du JSON', muscles: { primaires: prim, secondaires: [], stabilisateurs: [] } };
}

const PAGE = '<!doctype html><html lang="fr"><head><meta charset="utf-8"><title>capture</title>' +
  '<style>html,body{margin:0;background:#10151c}#hote{display:block}.thm-fige{display:none}canvas{display:block}</style></head>' +
  '<body><div id="hote"></div><canvas id="planche" hidden></canvas><script src="/js/mouvement.js"></script></body></html>';

// ── dans la page : monter, poser, rendre (rien d'autre que l'API de l'app et l'état de sa carte) ──
async function monterDansLaPage(page, url, muscles, largeur) {
  return page.evaluate(async ({ url, muscles, largeur }) => {
    if (window.__h) { window.__h.arreter(); window.__h = null; }
    const hote = document.getElementById('hote'); hote.textContent = ''; hote.style.width = largeur + 'px';
    const h = window.THMouvement.monter(hote, url, { muscles, commandes: false, legende: false, actif: false });
    const r = await h.pret; if (!r) throw new Error('la vue ne s’est pas montée : ' + url);
    window.__h = h;
    return { nom: h.donnees.nom, w: h.carte.w, h: h.carte.h, vues: h.carte.vues, camera: h.carte.camera, cote: h.donnees.cote || null };
  }, { url, muscles, largeur });
}
async function rendreDansLaPage(page, mode, t, az, el) {
  return page.evaluate(({ mode, t, az, el }) => new Promise((ok, ko) => {
    const h = window.__h, c = h.carte, A = h.atelier;
    c.tween = null; c.az = az; c.el = el; c.t = t || 0;
    const garde = setTimeout(() => ko(new Error('aucun rendu en 20 s')), 20000);
    c.surRendu = () => { c.surRendu = null; clearTimeout(garde); ok(A.canevas.toDataURL('image/png')); };
    A.pose(c, mode);
  }), { mode, t, az, el });
}
const versPNG = (dataURL) => Buffer.from(dataURL.replace(/^data:image\/png;base64,/, ''), 'base64');

// ── l'atelier de capture : un serveur, un navigateur, des pages ──
async function ouvrir(options) {
  options = options || {};
  const rendre = options.sansVerrou ? null : await Verrou.prendre();
  const serveur = creer({ racine: path.join(R, 'v2'), gzip: true });
  const port = await Verrou.ecouter(serveur, 0);
  const nav = await Garde.lancer(chromium, { executablePath: chrome(), args: ARGS });
  const ctx = await nav.newContext({ viewport: { width: 1600, height: 1200 }, deviceScaleFactor: 1, reducedMotion: 'no-preference' });
  const base = 'http://127.0.0.1:' + port;
  await ctx.route(base + '/__capture/', (route) => route.fulfill({ status: 200, contentType: 'text/html; charset=utf-8', body: PAGE }));
  await ctx.route(/supabase\.co/, (route) => route.abort());   // jamais appelé par mouvement.js ; ceinture et bretelles
  const erreurs = [];
  async function nouvellePage() {
    const p = await ctx.newPage();
    p.on('pageerror', (e) => erreurs.push('pageerror ' + String(e).slice(0, 200)));
    p.on('console', (m) => { if (m.type() === 'error' && !/GL Driver Message|GPU stall|WebGL/.test(m.text())) erreurs.push('console ' + m.text().slice(0, 200)); });
    await p.goto(base + '/__capture/', { waitUntil: 'load' });
    return p;
  }

  // capturer une animation ; rend { fichier, slug, nom, instants, images: [{ instant, angle, echelle, png }] } ; écrit si `sortie`
  async function capturer(cible, o) {
    o = o || {};
    const fichier = fichierDe(cible), A = lireJSON(fichier), slug = A.cle || fichier.replace(/\.json$/, '');
    const I = instants(A, o.pire), angles = o.angles || ANGLES, echelles = o.echelles || [1, 2];
    const mu = musclesDe(A, slug, o.catalogue);
    // une page neuve par animation : le corps est partagé entre les cartes et garde la pose d'un os que l'animation suivante
    // ne pose pas (leçon 8) ; une page neuve montre chaque animation comme à la première ouverture d'une fiche
    const page = await nouvellePage(), images = [];
    let info = null;
    const t0 = Date.now();
    try {
      for (const e of echelles) {
        info = await monterDansLaPage(page, '/mouvements/' + fichier, mu.muscles, LARGEUR * e);
        for (const an of angles) { const v = info.vues[an]; if (!v) throw new Error('vue inconnue : ' + an);
          for (const i of I) {
            const png = versPNG(await rendreDansLaPage(page, i.mode, i.t, v[0], v[1]));
            images.push({ instant: i.nom, t: i.t, angle: an, echelle: e, largeur: info.w, hauteur: info.h, png });
            if (o.sortie) { const d = path.join(o.sortie, fichier.replace(/\.json$/, '')); fs.mkdirSync(d, { recursive: true });
              fs.writeFileSync(path.join(d, i.nom + '-' + an + '-' + e + 'x.png'), png); }
          } }
      }
    } finally { await page.close(); }
    return { fichier, slug, nom: info.nom, cote: info.cote, musclesSource: mu.source, muscles: mu.muscles, instants: I, repartition: I.repartition, images, ms: Date.now() - t0 };
  }

  // composer une planche dans une page (canevas 2D) : le texte et les images rendus par le navigateur, un seul PNG
  async function composer(spec) {
    const page = await nouvellePage();
    try {
      const url = await page.evaluate(async (spec) => {
        const charger = (src) => new Promise((ok, ko) => { const im = new Image(); im.onload = () => ok(im); im.onerror = ko; im.src = src; });
        const imgs = await Promise.all(spec.cases.map((c) => charger(c.src)));
        const cv = document.getElementById('planche'), g = cv.getContext('2d');
        cv.width = spec.largeur; cv.height = spec.hauteur;
        g.fillStyle = '#0b0f14'; g.fillRect(0, 0, cv.width, cv.height);
        spec.textes.forEach((t) => { g.font = t.police; g.fillStyle = t.couleur; g.textBaseline = 'top'; g.fillText(t.texte, t.x, t.y, t.max || undefined); });
        spec.cases.forEach((c, k) => g.drawImage(imgs[k], c.x, c.y, c.w, c.h));
        (spec.traits || []).forEach((r) => { g.strokeStyle = r.couleur; g.lineWidth = 1; g.strokeRect(r.x + 0.5, r.y + 0.5, r.w - 1, r.h - 1); });
        return cv.toDataURL('image/png');
      }, spec);
      return versPNG(url);
    } finally { await page.close(); }
  }

  async function fermer() {
    try { await ctx.close(); } catch (e) { /* déjà fermé */ }
    try { await nav.close(); } catch (e) { /* déjà fermé */ }
    await new Promise((ok) => serveur.close(ok));
    if (rendre) rendre();
  }
  return { capturer, composer, fermer, erreurs, fuites: Garde.fuites ? Garde.fuites : () => [] };
}

async function main() {
  const a = process.argv.slice(2), opt = (n) => { const i = a.indexOf(n); return i >= 0 ? a[i + 1] : null; };
  const cible = a.find((x, i) => !x.startsWith('--') && (i === 0 || !a[i - 1].startsWith('--')));
  if (!cible) { console.error('usage : capturer.js <slug|fichier.json> [--sortie dossier] [--pire t] [--angles profil,face,troisQuarts] [--echelles 1,2] [--catalogue muscles.json]'); process.exit(2); }
  const sortie = opt('--sortie') || '/home/claude/anim/captures';
  const o = { sortie, pire: opt('--pire') !== null ? parseFloat(opt('--pire')) : undefined,
    angles: opt('--angles') ? opt('--angles').split(',') : undefined, echelles: opt('--echelles') ? opt('--echelles').split(',').map(Number) : undefined,
    catalogue: opt('--catalogue') ? JSON.parse(fs.readFileSync(opt('--catalogue'), 'utf8')) : null };
  const at = await ouvrir({ sansVerrou: a.includes('--sans-verrou') });
  let code = 0;
  try {
    const r = await at.capturer(cible, o);
    console.log(r.fichier + ' : ' + r.images.length + ' PNG en ' + (r.ms / 1000).toFixed(1) + ' s → ' + path.join(sortie, r.fichier.replace(/\.json$/, '')));
    if (at.erreurs.length) { console.error('erreurs de la page :\n  ' + at.erreurs.join('\n  ')); code = 1; }
  } catch (e) { console.error(e && e.stack || e); code = 1; } finally { await at.fermer(); }
  process.exit(code);
}
if (require.main === module) main();
module.exports = { ouvrir, instants, fichierDe, lireJSON, musclesDe, LARGEUR, ANGLES };
