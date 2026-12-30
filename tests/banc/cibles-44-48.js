#!/usr/bin/env node
// tests/banc/cibles-44-48.js — ECR-08 (L11, Q79, 03/12/2026) : LES CIBLES AU POUCE, MESURÉES dans la vraie app (`v2/`), navigateur réel,
// faux Supabase en mémoire, colonne de 360 px. Le banc échoue si une cible de saisie fait moins de 44 px, ou si une ligne qui ouvre une fiche
// fait moins de 48 px (Android : 48 dp).
//
// Les cases kg et reps se mesurent par leur CADRE (`.ch-serie`, `.rp-serie` : 44 × 44, liseré compris) : le champ qu'il contient est rogné d'un pixel de chaque
// côté (260-a), et le liseré de 1 px ne reçoit pas le toucher du champ lui-même, ce que la sonde lirait comme 42 px.
//
// La zone touchable n'est pas lue sur le rectangle de l'élément (un pseudo-élément invisible l'agrandit sans le changer) : elle est SONDÉE.
// Une grille de points, au pas de 2 px, autour de l'élément ; la zone est la boîte des points où `elementFromPoint` rend l'élément (ou un de ses
// descendants). Un voisin qui recouvre la zone la rogne : ce que le pouce touche vraiment, pas ce que la feuille de style annonce.
//
//   node tests/banc/cibles-44-48.js                         # contrôles + tableau
//   CAPTURES=<dossier> node tests/banc/cibles-44-48.js      # + captures à 360 px, zones sondées dessinées (rouge < seuil, vert ≥ seuil)
//   node tests/banc/cibles-44-48.js --racine <v2> --avant   # MESURE d'un autre v2/ (l'état d'avant) : le tableau, sans échec ; captures « avant-… »

'use strict';
const path = require('path');
const fs = require('fs');
const R = path.join(__dirname, '../..');
const LARGEUR = +(process.env.LARGEUR || 360);
const { chromium } = require(path.join(R, 'node_modules/playwright-core'));
const Garde = require(path.join(R, 'tests/banc/garde-reseau.js'));
const { FINI } = require('./premier-chargement.js');
const { creer } = require(path.join(R, 'v2-atelier/banc/serveur-pages.js'));
const Verrou = require(path.join(R, 'tests/banc/verrou.js'));
const Horloge = require(path.join(R, 'tests/banc/horloge.js'));
const CHROME = process.env.CHROME_BIN || '/opt/pw-browsers/chromium-1194/chrome-linux/chrome';
const arg = (n, d) => { const i = process.argv.indexOf('--' + n); return i >= 0 ? process.argv[i + 1] : d; };
const RACINE = arg('racine', path.join(R, 'v2'));
const AVANT = process.argv.indexOf('--avant') >= 0;
const CAPTURES = process.env.CAPTURES || null;
if (CAPTURES) fs.mkdirSync(CAPTURES, { recursive: true });

const GESTE = 44, LIGNE = 48;
let ko = 0;
const verifier = (c, m, d) => { console.log((c ? '   ✅ ' : '   ❌ ') + m + (c || d === undefined ? '' : '  → ' + d)); if (!c) ko++; };

// ── données : un historique de « Haut A », comme le banc de la tête (3 exercices, 3 séries, dix séances) ──────────────────────────────────────
const U = 'u-cibles';
const uuid = (p, n) => p + '-0000-4000-8000-' + String(n).padStart(12, '0');
const fiche = (slug, nom, equipement, muscles, extra) => Object.assign({ slug, nom, mesure: 'charge_reps', charge: 'externe', parent: null,
  equipement, muscles_primaires: muscles, muscles_secondaires: [], mouvement: null, barre_charge_fixe: false, actif: true, proprietaire: null }, extra || {});
const CATALOGUE = [
  fiche('developpe-couche', 'Développé couché (Barre)', 'barre', ['pectoraux'], { mouvement: 'poussee_horizontale' }),
  fiche('developpe-militaire', 'Développé militaire (Barre)', 'barre', ['deltoide_anterieur'], { mouvement: 'poussee_verticale' }),
  fiche('elevation-laterale', 'Élévation latérale (Haltères)', 'haltere', ['deltoide_lateral'])
];
const T0 = '2026-09-01T10:00:00.000Z';
const HAUT_A = [{ slug: 'developpe-couche', series: 3, reps: 8, repos: 180 }, { slug: 'developpe-militaire', series: 3, reps: 8, repos: 150 }, { slug: 'elevation-laterale', series: 3, reps: 12, repos: 90 }];
const rs = (reId, k, reps) => ({ id: reId + '-s' + k, routine_exercise_id: reId, user_id: U, rang: k, type_serie: 'travail', reps_visees: reps,
  charge_cible_kg: null, duree_cible_s: null, distance_cible_m: null, au_max: false, created_at: T0 });
// `lignes` : les exercices de la routine (et de l'historique). Un banc qui a besoin d'un autre décor en ajoute (`fauxSupabase({ exercices, lignes })`) ; une ligne
// `duree: [s, s, s]` est un exercice en secondes (une figure) ; `fait: [[kg, reps, effort] × 3]` : ce que l'historique en a fait, quand ce n'est pas la routine.
const routinesDe = (lignes) => { const rid = uuid('0a000000', 1);
  return [{ id: rid, user_id: U, nom: 'Haut A', note: null, archivee_a: null, rang: 0, dossier: null, jours: null, created_at: T0, modifiee_a: T0,
    routine_exercises: lignes.map((d, j) => { const reId = uuid('0b000000', j); const sets = []; for (let k = 0; k < d.series; k++) sets.push(rs(reId, k, d.reps));
      return { id: reId, routine_id: rid, exercise_slug: d.slug, rang: j, groupe_superset: null, note: null, repos_cible_s: d.repos, zone: null, created_at: T0, routine_sets: sets }; }) }]; };
function historique(n, lignes) {
  const seances = [], series = []; let s = 0; const fin = Date.now() - 3 * 86400000;
  for (let k = 0; k < n; k++) {
    const t = fin - (n - 1 - k) * 3.5 * 86400000, id = uuid('5e55e000', k), debut = new Date(t).toISOString();
    seances.push({ id, user_id: U, titre: 'Haut A', debut, fin: new Date(t + 70 * 60000).toISOString(), statut: 'terminee', note: null, salle: null, routine_id: uuid('0a000000', 1), source: 'app', created_at: debut });
    let rang = 0;
    for (const d of lignes) for (let q = 0; q < 3; q++) series.push({ id: uuid('5e7e0000', s++), session_id: id, user_id: U, exercise_slug: d.slug, charge_kg: d.duree ? null : d.fait ? d.fait[q][0] : d.charge || (d.slug === 'developpe-couche' ? 80 : 40),
      reps: d.fait ? d.fait[q][1] : d.reps, duree_s: d.duree ? d.duree[q] : null, distance_m: null, type_serie: 'travail', rang: ++rang, groupe_superset: null, validee_a: new Date(t + rang * 180000).toISOString(), rpe: null,
      ressenti: d.fait ? d.fait[q][2] : 'reste_2', repos_s: 120, note: null, source: 'app', created_at: debut, modifie_a: null, tempo: null, elastique: null, douleur: null, occurrence: null, hors_calcul: false });
  }
  return { seances, series, fin };
}
// Des séances de RETOUR, après la dernière de l'historique (`retours` : `[{ jours, sans }]`, `jours` après elle, `sans` : les exercices pas refaits ce jour-là) : les
// mêmes lignes, aux mêmes charges. Pour un banc dont l'horloge du navigateur est avancée (la reprise après une coupure).
function retoursDe(retours, lignes, fin) {
  const seances = [], series = []; let s = 0;
  (retours || []).forEach((r, k) => {
    const t = fin + r.jours * 86400000, id = uuid('5e55e100', k), debut = new Date(t).toISOString();
    seances.push({ id, user_id: U, titre: 'Haut A', debut, fin: new Date(t + 70 * 60000).toISOString(), statut: 'terminee', note: null, salle: null, routine_id: uuid('0a000000', 1), source: 'app', created_at: debut });
    let rang = 0;
    for (const d of lignes.filter((l) => (r.sans || []).indexOf(l.slug) < 0)) for (let q = 0; q < 3; q++) series.push({ id: uuid('5e7e0100', s++), session_id: id, user_id: U, exercise_slug: d.slug,
      charge_kg: d.duree ? null : d.charge || (d.slug === 'developpe-couche' ? 80 : 40), reps: d.reps, duree_s: d.duree ? d.duree[q] : null, distance_m: null, type_serie: 'travail', rang: ++rang, groupe_superset: null,
      validee_a: new Date(t + rang * 180000).toISOString(), rpe: null, ressenti: 'reste_2', repos_s: 120, note: null, source: 'app', created_at: debut, modifie_a: null, tempo: null, elastique: null, douleur: null,
      occurrence: null, hors_calcul: false });
  });
  return { seances, series };
}
const PROFIL = { id: U, username: 'cibles', onboarding_completed: true, intention: 'progresser', rythme_progression: 'normal', objectif: 'les_deux',
  questionnaire_fait_le: '2026-10-01T08:00:00.000Z', sexe: 'homme', jeu_actif: true, compte_prive: true, date_naissance: '1997-11-10', anciennete: 'plus_3_ans' };

// `decor` (facultatif) : `exercices` (des fiches de plus au catalogue), `lignes` (des exercices de plus dans la routine et l'historique), `profilTenu` (le profil garde ses
// écritures et se rend en entier, comme la vraie base : sans cela une réponse écrite dans `cartes_semaine` est perdue à la lecture suivante), `profil` (des champs de
// plus sur la ligne du profil ; `routine` remplace les exercices de « Haut A », `seances` le nombre de séances passées (0 : une vraie première séance) ; une fonction reçoit l'instant de la dernière séance de l'historique), `catalogue` (à la place du petit catalogue), `film` (la carte « Ton film arrive » pas encore répondue), `sansRoutine`, `retours` (des séances après elle, `retoursDe`).
function fauxSupabase(decor) {
  const D = decor || {}, lignesDuDecor = (D.routine || HAUT_A).concat(D.lignes || []), catalogue = D.catalogue || CATALOGUE.concat(D.exercices || []), routines = D.sansRoutine ? [] : routinesDe(lignesDuDecor);
  const h = historique(D.seances === undefined ? 10 : D.seances, lignesDuDecor), r = retoursDe(D.retours, lignesDuDecor, h.fin);
  if (D.gestes && h.seances.length) h.seances[h.seances.length - 1].gestes = D.gestes;   // les gestes notés dans la dernière séance
  const base = { sessions: h.seances.concat(r.seances), sets: h.series.concat(r.series), blocs: [], predictions: [],
    profiles: [Object.assign({}, PROFIL, typeof D.profil === 'function' ? D.profil(h.fin) : D.profil || {})] };
  if (D.film) base.profiles[0].cartes_semaine = base.profiles[0].cartes_semaine || {};
  else if (base.profiles[0].cartes_semaine) base.profiles[0].cartes_semaine = Object.assign(Horloge.filmRepondu(), base.profiles[0].cartes_semaine);
  const decouper = (t) => { const b = []; let p = 0, c = ''; for (const ch of t) { if (ch === '(') p++; if (ch === ')') p--; if (ch === ',' && !p) { b.push(c); c = ''; continue; } c += ch; } if (c.trim()) b.push(c); return b.map((x) => x.trim()).filter(Boolean); };
  const une = (l, ch) => { if (ch.indexOf('*') >= 0) return Object.assign({}, l); const o = {}; for (const c of ch) { const m = /^([A-Za-z_]\w*)\s*\((.*)\)$/.exec(c); if (m) { const im = l[m[1]]; o[m[1]] = Array.isArray(im) ? im.map((x) => une(x, decouper(m[2]))) : im; continue; }
    const j = /^(\w+):(\w+)->(\w+)$/.exec(c); if (j) { const ob = l[j[2]]; o[j[1]] = ob && j[3] in ob ? ob[j[3]] : null; continue; } if (c in l) o[c] = l[c]; } return o; };
  const projeter = (d, url) => { const s = url.searchParams.get('select'); return !s || !Array.isArray(d) ? d : d.map((l) => une(l, decouper(s))); };
  const upsert = (liste, lignes) => { for (const l of lignes) { const i = liste.findIndex((x) => x.id === l.id); if (i >= 0) liste[i] = Object.assign({}, liste[i], l); else liste.push(Object.assign({}, l)); } };
  // `repondre.base` : les lignes de la fausse base, pour jouer l'écriture d'un autre appareil.
  return Object.assign(async (route) => {
    const req = route.request(), url = new URL(req.url()), table = url.pathname.split('/').pop();
    const unSeul = /vnd\.pgrst\.object/.test(req.headers()['accept'] || '');
    const json = (d, st) => route.fulfill({ status: st || 200, contentType: 'application/json', body: JSON.stringify(unSeul && Array.isArray(d) ? (d[0] || null) : d) });
    if (url.pathname.startsWith('/auth/')) return json({ error: 'x' }, 400);
    if (/\/rpc\//.test(url.pathname)) return json(null);
    if (url.pathname.startsWith('/functions/')) return json({ erreur: 'indisponible' }, 503);
    if (/count=exact/.test(req.headers()['prefer'] || '')) { const n = (base[table] || []).length;
      return route.fulfill({ status: 200, headers: { 'content-type': 'application/json', 'content-range': '0-' + Math.max(0, n - 1) + '/' + n, 'access-control-expose-headers': 'content-range, content-length' }, body: '' }); }
    if (req.method() === 'POST' || req.method() === 'PATCH') {
      let b = null; try { b = req.postDataJSON(); } catch (e) { b = null; }
      const lignes = Array.isArray(b) ? b : (b ? [b] : []);
      if (D.profilTenu && table === 'profiles') { base.profiles[0] = Object.assign({}, base.profiles[0], lignes[0] || {}); return json([base.profiles[0]], 201); }
      if (req.method() === 'POST' && (table === 'sessions' || table === 'sets')) upsert(base[table], lignes);
      if (req.method() === 'PATCH' && table === 'sessions') { const id = (url.searchParams.get('id') || '').replace('eq.', ''); const s = base.sessions.find((x) => x.id === id); if (s) Object.assign(s, b); }
      return json(lignes, 201);
    }
    if (req.method() === 'DELETE') return json([], 200);
    if (req.method() !== 'GET') return json([]);
    const filtrer = (l) => { for (const [k, v] of url.searchParams) { if (k === 'select' || k === 'limit' || k === 'order' || k === 'offset') continue;
      if (v.startsWith('eq.')) l = l.filter((x) => String(x[k]) === v.slice(3)); else if (v.startsWith('gt.')) l = l.filter((x) => String(x[k]) > v.slice(3));
      else if (v.startsWith('in.(')) { const ids = v.slice(4, -1).split(',').map((q) => q.replace(/"/g, '')); l = l.filter((x) => ids.indexOf(String(x[k])) >= 0); } }
      l = l.slice().sort((a, b) => String(a.id || a.slug).localeCompare(String(b.id || b.slug)));
      const lim = Number(url.searchParams.get('limit') || 0); return lim ? l.slice(0, lim) : l; };
    if (table === 'exercises') return json(projeter(filtrer(catalogue), url));
    if (table === 'routines') return json(projeter(routines, url));
    if (table === 'sessions' || table === 'sets' || table === 'blocs' || table === 'profiles' || table === 'predictions') return json(projeter(filtrer(base[table]), url));
    return json([]);
  }, { base });
}

const calme = (page) => page.evaluate(() => new Promise((ok) => { let n = 0, prec = performance.now();
  const tour = (t) => { n = (t - prec) < 60 ? n + 1 : 0; prec = t; if (n >= 15) ok(true); else requestAnimationFrame(tour); }; requestAnimationFrame(tour); }));
const PLAFOND_MS = 30000;
const jusqua = async (page, nom, cond, arg) => {
  const t0 = Date.now();
  for (;;) {
    let v = false;
    try { v = await page.evaluate(cond, arg); } catch (x) { v = false; }
    if (v) return true;
    if (Date.now() - t0 >= PLAFOND_MS) { ko++; console.log('   ❌ attente plafonnée (' + (PLAFOND_MS / 1000) + ' s) : ' + nom); return false; }
    await new Promise((r) => setTimeout(r, 50));
  }
};

// ── la sonde : la zone touchable de CHAQUE élément qui répond au sélecteur (visibles seulement) ──────────────────────────────────────────────
// Rend [{ sel, i, texte, rect: [l, t, w, h], zone: [w, h] }]. `dessiner` pose un cadre par zone (captures).
const SONDER = (a) => {
  const { cibles, dessiner } = a;
  const vis = (e) => { const r = e.getBoundingClientRect(); const s = getComputedStyle(e); return r.width > 0 && r.height > 0 && !e.hidden && s.display !== 'none' && s.visibility !== 'hidden'; };
  const out = [];
  document.querySelectorAll('.banc-zone').forEach((n) => n.remove());
  for (const c of cibles) {
    Array.from(document.querySelectorAll(c.sel)).filter(vis).slice(0, c.max || 2).forEach((e, i) => {
      e.scrollIntoView({ block: 'center', inline: 'nearest' });
      const r = e.getBoundingClientRect(), M = 26, pas = 2;
      let x0 = 1e9, y0 = 1e9, x1 = -1e9, y1 = -1e9;
      for (let y = Math.max(0, r.top - M); y <= Math.min(innerHeight - 1, r.bottom + M); y += pas)
        for (let x = Math.max(0, r.left - M); x <= Math.min(innerWidth - 1, r.right + M); x += pas) {
          const z = document.elementFromPoint(x, y);
          if (z && (z === e || e.contains(z))) { if (x < x0) x0 = x; if (x > x1) x1 = x; if (y < y0) y0 = y; if (y > y1) y1 = y; }
        }
      const w = x1 >= x0 ? x1 - x0 + pas : 0, h = y1 >= y0 ? y1 - y0 + pas : 0;
      out.push({ nom: c.nom, sel: c.sel, i, seuil: c.seuil, texte: (e.innerText || e.getAttribute('aria-label') || e.value || '').replace(/\s+/g, ' ').trim().slice(0, 24),
        rect: [Math.round(r.left), Math.round(r.top), Math.round(r.width), Math.round(r.height)], zone: [w, h], docW: document.documentElement.scrollWidth, x0, y0 });
      if (dessiner) { const d = document.createElement('div'); d.className = 'banc-zone';
        const bon = Math.min(w, h) >= c.seuil;
        d.style.cssText = 'position:fixed;pointer-events:none;z-index:99999;box-sizing:border-box;border:2px solid ' + (bon ? '#2ecc71' : '#ff3b30') + ';background:' + (bon ? 'rgba(46,204,113,.12)' : 'rgba(255,59,48,.18)') +
          ';left:' + x0 + 'px;top:' + y0 + 'px;width:' + w + 'px;height:' + h + 'px';
        document.body.appendChild(d); }
    });
  }
  return out;
};

// Les cibles. `max` : combien d'éléments du même sélecteur on mesure (le premier suffit à voir la règle ; deux pour une ligne et sa voisine).
const GESTES = [
  { nom: 'valider une série (✓)', sel: '#vue-seance .ok-serie', seuil: GESTE },
  { nom: 'kg (zone de saisie)', sel: '#vue-seance .ch-serie', seuil: GESTE },
  { nom: 'reps (zone de saisie)', sel: '#vue-seance .rp-serie', seuil: GESTE },
  { nom: '⋯ de l\'exercice', sel: '#vue-seance .menu-pts', seuil: GESTE },
  { nom: '⋯ de la séance', sel: '#vue-seance .bandeau-menu, .bandeau-menu', seuil: GESTE },
  { nom: 'Pourquoi ?', sel: '#vue-seance .lien-pourquoi', seuil: GESTE },
  { nom: '+ Série', sel: '#vue-seance .ajout-serie button', seuil: GESTE },
  { nom: 'nom de l\'exercice (ouvre la fiche)', sel: '#vue-seance .nom-exo.lien', seuil: GESTE }
];
const REPOS = [
  { nom: 'repos : −15 s', sel: '.repos-h .repos-b[aria-label^="Réduire"]', seuil: GESTE },
  { nom: 'repos : +15 s', sel: '.repos-h .repos-b[aria-label^="Allonger"]', seuil: GESTE },
  { nom: 'repos : Son', sel: '.repos-h .repos-b[aria-label$="son du repos"]', seuil: GESTE },
  { nom: 'repos : Passer', sel: '.repos-h button.discret', seuil: GESTE },
  { nom: 'repos : Passer (question de réserve)', sel: '.repos-q button.passer', seuil: GESTE },
  { nom: 'repos : réponse de réserve (0 · 1 · 2 · 3 ou +)', sel: '.repos-q-b button[data-ressenti]', seuil: GESTE, max: 4 }
];
const ACCUEIL = [{ nom: 'Démarrer', sel: 'button.demarrer', seuil: GESTE }];
const LIGNES = [{ nom: 'ligne d\'exercice (ouvre la fiche)', sel: '.exo-ligne', seuil: LIGNE, max: 3 }];
const MUSCLES = [{ nom: 'ligne de muscle (ouvre la fiche)', sel: '.muscle-ligne', seuil: LIGNE, max: 3 }];

// Le banc du pouls (`pouls.js`) joue sur le même décor.
module.exports = { U, CATALOGUE, fauxSupabase, fiche, calme };
if (require.main === module) (async () => {
  const rendre = await Verrou.prendre();
  const serveur = creer({ racine: RACINE, gzip: true });
  const port = await Verrou.ecouter(serveur, 0);
  const nav = await Garde.lancer(chromium, { executablePath: CHROME, args: ['--no-sandbox'] });
  const errs = [], tout = [];
  const prefixe = AVANT ? 'avant' : 'apres';
  try {
    const ctx = await nav.newContext({ viewport: { width: LARGEUR, height: 800 }, deviceScaleFactor: 2, serviceWorkers: 'block', locale: 'fr-FR', timezoneId: 'Europe/Paris' });
    if (Horloge.DECALAGE) await ctx.addInitScript(Horloge.scriptNavigateur(Horloge.DECALAGE));
    await ctx.addInitScript((u) => {
      const J = JSON.stringify({ access_token: 'faux', refresh_token: 'faux', expires_at: 4102444800, token_type: 'bearer', user: { id: u, email: 'cibles@test' } });
      localStorage.setItem('th-v2-auth', J);
      const vr = Storage.prototype.removeItem; Storage.prototype.removeItem = function (c) { if (c === 'th-v2-auth') return; return vr.call(this, c); };
      const vs = Storage.prototype.setItem; Storage.prototype.setItem = function (c, v) { return vs.call(this, c, c === 'th-v2-auth' ? J : v); };
    }, U);
    await ctx.route(/supabase\.co/, fauxSupabase());
    const page = await ctx.newPage();
    page.on('pageerror', (e) => errs.push(String(e).slice(0, 300)));
    const base = 'http://127.0.0.1:' + port;
    const sonder = async (etape, cibles, attendre) => {
      if (attendre) await jusqua(page, etape + ' : ' + attendre, (s) => !!document.querySelector(s), attendre);
      await calme(page);
      const m = await page.evaluate(SONDER, { cibles, dessiner: false });
      for (const c of cibles) if (!m.some((x) => x.sel === c.sel)) { ko++; console.log('   ❌ [' + etape + '] cible introuvable à l\'écran : ' + c.nom + ' (' + c.sel + ')'); }
      m.forEach((x) => { x.etape = etape; tout.push(x); });
      if (CAPTURES) { await page.evaluate(SONDER, { cibles, dessiner: true });
        await page.screenshot({ path: path.join(CAPTURES, prefixe + '-' + etape + '.png') });
        await page.evaluate(() => document.querySelectorAll('.banc-zone').forEach((n) => n.remove())); }
      return m;
    };

    await page.goto(base + '/', { waitUntil: 'load' });
    await page.waitForSelector('#vue-liste:not([hidden])', { timeout: 60000 }).catch(() => {});
    await calme(page);
    await jusqua(page, 'le premier chargement est fini', FINI);
    // 1. « Démarrer » (la carte de la routine, sur Saisie)
    await page.goto(base + '/saisie', { waitUntil: 'load' });
    await page.waitForSelector('button.demarrer', { timeout: 60000 });
    await sonder('1-demarrer', ACCUEIL);
    await page.evaluate(() => document.querySelector('button.demarrer').click());
    await page.waitForFunction(() => document.querySelectorAll('#vue-seance .ligne-serie').length > 0, null, { timeout: 30000 });
    // 2. la séance, avant la première série
    await sonder('2-seance', GESTES);
    // 3. la barre de repos : les trois séries du 1er exercice validées (la question de réserve se pose sur la dernière), puis les boutons de la barre
    const lignes = page.locator('#vue-seance .bloc-seance').first().locator('.ligne-serie');
    for (let k = 0; k < 3; k++) {
      const champs = lignes.nth(k).locator('input');
      await champs.nth(0).fill('80');
      await champs.nth((await champs.count()) - 1).fill('8');
      await lignes.nth(k).locator('.ok-serie').click();
      await calme(page);
    }
    await sonder('3-repos', REPOS, '.repos-h .repos-b');
    // 4. les lignes qui ouvrent une fiche : tous mes exercices, puis un muscle de Progression
    await page.goto(base + '/profil/exercices', { waitUntil: 'load' });
    await sonder('4-exercices', LIGNES, '.exo-ligne');
    await page.goto(base + '/progression/volume', { waitUntil: 'load' });
    // La semaine affichée peut être vide (la dernière séance date de 3 jours) : on recule jusqu'à une semaine qui a des zones.
    await jusqua(page, 'la barre de semaine', () => !!document.querySelector('.barre-fl'));
    for (let k = 0; k < 4 && !(await page.$('.zone-tete')); k++) { await page.evaluate(() => document.querySelector('.barre-fl[aria-label="Semaine précédente"]').click()); await calme(page); }
    await jusqua(page, 'une zone de muscles', () => !!document.querySelector('.zone-tete'));
    await page.evaluate(() => { const z = document.querySelector('.zone-tete'); if (z) z.click(); });
    await sonder('5-muscles', MUSCLES, '.muscle-ligne');
  } finally { await nav.close(); await new Promise((r) => serveur.close(r)); rendre(); }

  console.log('\n══ Cibles à ' + LARGEUR + ' px' + (AVANT ? ' — AVANT (mesure seule)' : '') + ' — zone sondée (largeur × hauteur, px) ══');
  const pad = (s, n) => String(s).padEnd(n);
  for (const x of tout) {
    const mini = Math.min(x.zone[0], x.zone[1]), bon = mini >= x.seuil;
    console.log('   ' + (bon ? '✅' : '❌') + ' ' + pad(x.nom + (x.i ? ' #' + (x.i + 1) : ''), 52) + pad(x.zone[0] + ' × ' + x.zone[1], 11) + '(seuil ' + x.seuil + ')  « ' + x.texte + ' »');
    if (!AVANT) verifier(bon, '[' + x.etape + '] ' + x.nom + (x.i ? ' #' + (x.i + 1) : '') + ' ≥ ' + x.seuil + ' px', x.zone[0] + ' × ' + x.zone[1]);
  }
  if (!AVANT) {
    const larges = tout.filter((x) => x.docW > LARGEUR);
    verifier(!larges.length, 'rien ne déborde à ' + LARGEUR + ' px (scrollWidth ≤ largeur)', larges.map((x) => x.etape + ':' + x.docW).join(' '));
  }
  verifier(!errs.length, 'aucune erreur de page', errs.join(' | '));
  if (AVANT) { console.log('\n' + tout.filter((x) => Math.min(x.zone[0], x.zone[1]) < x.seuil).length + ' cible(s) sous le seuil (mesure seule, aucun échec).'); process.exit(0); }
  console.log(ko ? '\n❌ ' + ko + ' échec(s)' : '\n✅ toutes les cibles tiennent');
  process.exit(ko ? 1 : 0);
})().catch((e) => { console.error(e); process.exit(2); });
