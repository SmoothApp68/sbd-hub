#!/usr/bin/env node
// v2-atelier/animations/outils/mesures.js — LES ANGLES ARTICULAIRES D'UNE ANIMATION, lus dans son JSON (aucun rendu).
//
// Le format est celui que lit v2/js/mouvement.js (relu, pas deviné) :
//   - `os` : les noms des os posés ; `images[i][k]`, `depart[k]`, `fin[k]` = [qx, qy, qz, qw, tx, ty, tz] de l'os `os[k]` ;
//   - le corps (v2/mouvements/corps-glb.json) a TOUS ses os à plat sous `corps`, au repos à l'identité : la valeur d'une image
//     est donc la transformation de l'os dans le repère du corps (p' = q·p + t, `Commun.appliquer`), appliquée à la peau au repos ;
//   - repère du corps : x vers l'avant, y vers le haut, z vers la DROITE (`mouvement.js`, `colorer` : z > 0 = droit) ; cm.
//
// LES CENTRES ARTICULAIRES ne sont écrits nulle part (la fabrique est perdue) : ils se RETROUVENT. Pour deux os voisins A et B,
// le centre c est le point du corps au repos que les deux os portent au même endroit à chaque image : qA·c + tA = qB·c + tB.
// Moindres carrés sur toutes les images de toutes les animations du dossier ; le résidu (≈ 0,01 cm) dit que la chaîne est
// rigide. Une image où le résidu d'un couple dépasse 0,5 cm est signalée (« articulation disjointe »).
//
// Les angles (degrés), par image, par côté :
//   hanche   : la cuisse (hanche → genou) dans le repère du TRONC (le bassin) ; flexion = 180° − angle (axe haut du tronc,
//              cuisse), en 3D, sans signe (≈ 4° debout) — de cinq définitions essayées, la plus proche des 137 valeurs de hanche
//              des bilans de la fabrique (écart moyen 7°, biais +2°) ; `hanche_flexion_sagittale` = la même, projetée dans le plan
//              sagittal du tronc, signée (< 0 = extension) ; abduction = angle de la cuisse hors du plan sagittal, moins le repos ;
//   genou    : flexion = angle entre la cuisse et la jambe (0 = tendue) ;
//   cheville : flexion dorsale = (angle jambe-pied au repos) − (angle jambe-pied), le pied pris selon l'axe x de l'os pied ;
//              positive = le pied remonte vers le tibia ; `appui` = le centre de la cheville à moins de 12 cm du sol (y) ;
//   coude    : flexion = angle entre le bras (épaule → coude) et l'avant-bras (coude → poignet) ; ~12° au repos ;
//   épaule   : le bras (épaule → coude) dans le repère du THORAX ; élévation = angle avec la verticale basse ;
//              flexion = angle dans le plan sagittal du thorax (signé), abduction = angle hors du plan sagittal (dehors > 0) ;
//   poignet  : la rotation main / avant-bras distal (avbd) en vecteur de rotation, projeté sur deux axes perpendiculaires à
//              l'avant-bras au repos ; flexion (+ = vers la paume) et inclinaison (+ = radiale, vers le pouce ; − = cubitale) ;
//              les axes et les signes sont CALIBRÉS sur les bilans des JSON (`poignet_flexion_deg`, `poignet_inclinaison_deg`),
//              voir `--calibrer` (55 bilans : la flexion tourne autour de l'axe B ; « curl des poignets » : < 0 = extension) ;
//              la main d'appui à plat (« P ») est modelée pliée au repos : elle est ramenée de 90° (16 bilans de pompes, écart 1,6°) ;
//   rachis   : le thorax dans le repère du tronc ; flexion (+ = en avant), inclinaison latérale, rotation, et l'angle total.
//
// Les seuils (leçon 7, juge de l'audit du 27/11/2026) : hanche ≤ 130° de flexion (125 pour un exercice repris), cheville ≤ 55°
// en charge / 30° sans appui, coude ≤ 152°, poignet inclinaison radiale 25° / cubitale 35°.
//
//   node v2-atelier/animations/outils/mesures.js [--sortie /home/claude/anim/mesures.json] [--slugs a,b] [--sans-images]
//   Par animation : les angles de CHAQUE image (`parImage` : i0…iN-1 de la boucle, puis « depart » et « fin »), et par angle
//   départ, fin, min et max avec l'image où ils tombent ; les seuils dépassés (`seuils`, avec l'instant t en s) ; les
//   articulations disjointes. `--sans-images` retire `parImage` (≈ 20 Mo → 1 Mo).
//   node v2-atelier/animations/outils/mesures.js --calibrer   → la correspondance du poignet avec les bilans des JSON
'use strict';
const fs = require('fs');
const path = require('path');
const R = path.join(__dirname, '../../..');
const DOSSIER = path.join(R, 'v2/mouvements');
const C = require(path.join(R, 'v2/js/mouvement.js')).commun;

const SEUILS = { hanche: 130, hancheRepris: 125, chevilleCharge: 55, chevilleSansAppui: 30, coude: 152, poignetRadial: 25, poignetCubital: 35 };
const DISJOINT_CM = 0.5, APPUI_Y_CM = 12;
const deg = (r) => r * 180 / Math.PI;
const angleEntre = (a, b) => deg(Math.acos(Math.max(-1, Math.min(1, C.dot(C.norm(a), C.norm(b))))));

function fichiers() { return fs.readdirSync(DOSSIER).filter((f) => f.endsWith('.json') && f !== 'corps-glb.json').sort(); }
function lire(f) { return JSON.parse(fs.readFileSync(path.join(DOSSIER, f), 'utf8')); }
// les images d'une animation : la boucle, puis la pose de départ et la pose de fin (les boutons « Départ » et « Fin » de l'app)
function poses(A) {
  const L = A.images.map((im, i) => ({ nom: 'i' + i, t: +(A.boucle.dur * i / A.boucle.N).toFixed(4), im }));
  L.push({ nom: 'depart', t: null, im: A.depart }, { nom: 'fin', t: null, im: A.fin });
  return L;
}
const T = (A, im, n) => { const k = A.os.indexOf(n); if (k < 0) return null; const v = im[k]; return { q: v.slice(0, 4), t: v.slice(4, 7) }; };

// ── les centres articulaires, retrouvés ──
const COUPLES = { hanche: ['tronc', 'cuisse'], genou: ['cuisse', 'tibia'], cheville: ['tibia', 'pied'], epaule: ['omoplate', 'bras'],
  coude: ['bras', 'avbp'], poignet: ['avbd', 'main'], rachis: ['tronc', 'thorax'] };
function rot(q) { const x = C.qRot(q, [1, 0, 0]), y = C.qRot(q, [0, 1, 0]), z = C.qRot(q, [0, 0, 1]); return [[x[0], y[0], z[0]], [x[1], y[1], z[1]], [x[2], y[2], z[2]]]; }
function resoudre(A, b) {
  const m = A.map((r, i) => r.concat([b[i]]));
  for (let i = 0; i < 3; i++) { let p = i; for (let r = i + 1; r < 3; r++) if (Math.abs(m[r][i]) > Math.abs(m[p][i])) p = r; [m[i], m[p]] = [m[p], m[i]];
    for (let r = 0; r < 3; r++) if (r !== i) { const f = m[r][i] / m[i][i]; for (let k = i; k < 4; k++) m[r][k] -= f * m[i][k]; } }
  return m.map((r, i) => r[3] / r[i]);
}
function centres(toutes) {
  const acc = {};
  const couples = [];
  for (const j in COUPLES) { const [a, b] = COUPLES[j]; if (j === 'rachis') couples.push([j, a, b]); else ['d', 'g'].forEach((s) => couples.push([j + '_' + s, a === 'tronc' ? a : a + '_' + s, b + '_' + s])); }
  couples.forEach((c) => { acc[c[0]] = { A: [[0, 0, 0], [0, 0, 0], [0, 0, 0]], b: [0, 0, 0], a: c[1], o: c[2] }; });
  for (const A of toutes) for (const p of poses(A)) for (const c of couples) {
    const a = T(A, p.im, c[1]), b = T(A, p.im, c[2]); if (!a || !b) continue;
    const R1 = rot(a.q), R2 = rot(b.q), M = R1.map((r, i) => r.map((v, k) => v - R2[i][k])), rhs = C.sub(b.t, a.t), S = acc[c[0]];
    for (let i = 0; i < 3; i++) { for (let k = 0; k < 3; k++) for (let r = 0; r < 3; r++) S.A[i][k] += M[r][i] * M[r][k]; for (let r = 0; r < 3; r++) S.b[i] += M[r][i] * rhs[r]; }
  }
  const out = {}; for (const k in acc) out[k] = { centre: resoudre(acc[k].A, acc[k].b), a: acc[k].a, b: acc[k].o };
  return out;
}

// ── les angles d'une pose ──
function repos(CT) {
  const r = {};
  ['d', 'g'].forEach((s) => {
    const h = CT['hanche_' + s].centre, g = CT['genou_' + s].centre, c = CT['cheville_' + s].centre, e = CT['epaule_' + s].centre, co = CT['coude_' + s].centre, p = CT['poignet_' + s].centre;
    const cuisse = C.sub(g, h), sg = s === 'd' ? 1 : -1;
    const L = C.norm(C.sub(p, co)), A = C.norm(C.sub([1, 0, 0], C.mul(L, L[0]))), B = C.cross(L, A);
    r[s] = { hAbd: deg(Math.asin(sg * C.norm(cuisse)[2])),
      cheville: angleEntre(C.sub(g, c), [1, 0, 0]), poignetAxes: { A, B } };
  });
  return r;
}
function anglesPose(A, im, CT, RP, calib) {
  const o = {};
  const P = (j, s) => { const c = CT[j + '_' + s] || CT[j]; const t = T(A, im, c.a); return t ? C.appliquer(t, c.centre) : null; };
  const tronc = T(A, im, 'tronc'), thorax = T(A, im, 'thorax');
  const dansLeRepere = (os, v) => C.qRot(C.qInv(os.q), v);
  ['d', 'g'].forEach((s) => {
    const sg = s === 'd' ? 1 : -1, h = P('hanche', s), g = P('genou', s), c = P('cheville', s), e = P('epaule', s), co = P('coude', s), p = P('poignet', s);
    if (h && g && tronc) { const d = dansLeRepere(tronc, C.sub(g, h));
      o['hanche_flexion_' + s] = 180 - angleEntre([0, 1, 0], d); o['hanche_flexion_sagittale_' + s] = deg(Math.atan2(d[0], -d[1]));
      o['hanche_abduction_' + s] = deg(Math.asin(Math.max(-1, Math.min(1, sg * C.norm(d)[2])))) - RP[s].hAbd; }
    if (h && g && c) o['genou_flexion_' + s] = angleEntre(C.sub(g, h), C.sub(c, g));
    const pied = T(A, im, 'pied_' + s);
    if (g && c && pied) { o['cheville_flexion_dorsale_' + s] = RP[s].cheville - angleEntre(C.sub(g, c), C.qRot(pied.q, [1, 0, 0])); o['cheville_appui_' + s] = c[1] < APPUI_Y_CM; }
    if (e && co && p) o['coude_flexion_' + s] = angleEntre(C.sub(co, e), C.sub(p, co));
    if (e && co && thorax) { const d = dansLeRepere(thorax, C.sub(co, e));
      o['epaule_elevation_' + s] = angleEntre(d, [0, -1, 0]); o['epaule_flexion_' + s] = deg(Math.atan2(d[0], -d[1])); o['epaule_abduction_' + s] = deg(Math.asin(Math.max(-1, Math.min(1, sg * C.norm(d)[2])))); }
    const avbd = T(A, im, 'avbd_' + s), main = T(A, im, 'main_' + s);
    if (avbd && main) { let qr = C.qMul(C.qInv(avbd.q), main.q);
      // la main d'appui à plat (« P », v10) est modelée pliée au repos : on la ramène à la main neutre (calibration, voir plus haut)
      const plate = (s === 'd' ? A.mainD : A.mainG) === 'P'; if (plate) qr = C.qMul(qr, C.qAxe(RP[s].poignetAxes.B, MAIN_PLATE_DEG));
      o['poignet_main_plate_' + s] = plate;
      const w = Math.max(-1, Math.min(1, Math.abs(qr[3]))), an = 2 * Math.acos(w), sn = Math.sqrt(Math.max(0, 1 - w * w));
      const v = sn < 1e-6 ? [0, 0, 0] : C.mul([qr[0], qr[1], qr[2]], (qr[3] < 0 ? -1 : 1) * deg(an) / sn);
      const ax = RP[s].poignetAxes, cA = C.dot(v, ax.A), cB = C.dot(v, ax.B);
      // calibration (voir --calibrer) : quel axe porte la flexion, et les signes, par côté
      const k = calib[s]; o['poignet_flexion_' + s] = k.flexion === 'A' ? k.sf * cA : k.sf * cB; o['poignet_inclinaison_' + s] = k.flexion === 'A' ? k.si * cB : k.si * cA; }
  });
  if (tronc && thorax) { const qr = C.qMul(C.qInv(tronc.q), thorax.q), u = C.qRot(qr, [0, 1, 0]), f = C.qRot(qr, [1, 0, 0]);
    o.rachis_flexion = deg(Math.atan2(u[0], u[1])); o.rachis_inclinaison = deg(Math.atan2(u[2], u[1])); o.rachis_rotation = deg(Math.atan2(-f[2], f[0]));
    o.rachis_total = deg(2 * Math.acos(Math.min(1, Math.abs(qr[3])))); }
  return o;
}
// La calibration du poignet. Le corps au repos a les bras le long du corps ; quel axe perpendiculaire à l'avant-bras porte la
// flexion dépend de l'orientation de la paume, que le JSON ne dit pas. Elle se lit sur les bilans de la fabrique.
const CALIB = { d: { flexion: 'B', sf: 1, si: 1 }, g: { flexion: 'B', sf: 1, si: -1 } };
let MAIN_PLATE_DEG = -90;   // calibré sur 16 bilans de mains plates (pompes, dips au banc, planche inversée…) : écart moyen 1,6° sur départ et fin

function disjointes(A, CT, poseL) {
  const pire = {};
  for (const p of poseL) for (const k in CT) { const a = T(A, p.im, CT[k].a), b = T(A, p.im, CT[k].b); if (!a || !b) continue;
    const d = C.len(C.sub(C.appliquer(a, CT[k].centre), C.appliquer(b, CT[k].centre)));
    if (d > DISJOINT_CM && (!pire[k] || d > pire[k].cm)) pire[k] = { cm: +d.toFixed(2), image: p.nom }; }
  return pire;
}
const r1 = (x) => typeof x === 'number' ? Math.round(x * 10) / 10 : x;
function seuils(par) {
  const s = [];
  const max = (cle) => par[cle] ? par[cle].max : null, min = (cle) => par[cle] ? par[cle].min : null;
  ['d', 'g'].forEach((c) => {
    const h = par['hanche_flexion_' + c]; if (h && h.max > SEUILS.hancheRepris) s.push({ articulation: 'hanche', cote: c, valeur: h.max, seuil: h.max > SEUILS.hanche ? SEUILS.hanche : SEUILS.hancheRepris, image: h.imageMax, note: h.max > SEUILS.hanche ? 'flexion > 130°' : 'flexion > 125° (seuil d’un exercice repris)' });
    const ch = par['cheville_flexion_dorsale_' + c];
    if (ch) { if (ch.maxAppui !== null && ch.maxAppui > SEUILS.chevilleCharge) s.push({ articulation: 'cheville', cote: c, valeur: ch.maxAppui, seuil: SEUILS.chevilleCharge, image: ch.imageMaxAppui, note: 'flexion dorsale en charge > 55°' });
      if (ch.maxSansAppui !== null && ch.maxSansAppui > SEUILS.chevilleSansAppui) s.push({ articulation: 'cheville', cote: c, valeur: ch.maxSansAppui, seuil: SEUILS.chevilleSansAppui, image: ch.imageMaxSansAppui, note: 'flexion dorsale sans appui > 30° (appui = cheville à moins de 12 cm du sol : un pied sur un plateau compte « sans appui », à relire)' }); }
    const co = par['coude_flexion_' + c]; if (co && co.max > SEUILS.coude) s.push({ articulation: 'coude', cote: c, valeur: co.max, seuil: SEUILS.coude, image: co.imageMax, note: 'flexion > 152°' });
    const pi = par['poignet_inclinaison_' + c];
    if (pi) { if (pi.max > SEUILS.poignetRadial) s.push({ articulation: 'poignet', cote: c, valeur: pi.max, seuil: SEUILS.poignetRadial, image: pi.imageMax, note: 'inclinaison radiale > 25°' });
      if (-pi.min > SEUILS.poignetCubital) s.push({ articulation: 'poignet', cote: c, valeur: pi.min, seuil: -SEUILS.poignetCubital, image: pi.imageMin, note: 'inclinaison cubitale > 35°' }); }
  });
  return s;
}
function mesurer(A, CT, RP, avecImages) {
  const L = poses(A), parImage = L.map((p) => ({ nom: p.nom, t: p.t, a: anglesPose(A, p.im, CT, RP, CALIB) }));
  const par = {};
  parImage.forEach((x) => { for (const k in x.a) { const v = x.a[k]; if (typeof v !== 'number') continue;
    const e = par[k] || (par[k] = { depart: null, fin: null, min: Infinity, max: -Infinity, imageMin: null, imageMax: null });
    if (x.nom === 'depart') e.depart = r1(v); if (x.nom === 'fin') e.fin = r1(v);
    if (v < e.min) { e.min = v; e.imageMin = x.nom; } if (v > e.max) { e.max = v; e.imageMax = x.nom; }
    const m = /^cheville_flexion_dorsale_(d|g)$/.exec(k);
    if (m) { const ap = x.a['cheville_appui_' + m[1]], cle = ap ? 'Appui' : 'SansAppui';
      if (e['max' + cle] === undefined) { e.maxAppui = null; e.maxSansAppui = null; e.imageMaxAppui = null; e.imageMaxSansAppui = null; }
      if (e['max' + cle] === null || v > e['max' + cle]) { e['max' + cle] = v; e['imageMax' + cle] = x.nom; } } } });
  for (const k in par) for (const q in par[k]) par[k][q] = r1(par[k][q]);
  const t = (nom) => { const x = parImage.find((y) => y.nom === nom); return x ? x.t : null; };
  const s = seuils(par).map((x) => Object.assign(x, { t: t(x.image) }));
  const o = { cle: A.cle, nom: A.nom, version: A.version || null, images: A.images.length, dur: A.boucle.dur, angles: par, seuils: s, disjointes: disjointes(A, CT, L) };
  if (avecImages) o.parImage = parImage.map((x) => { const a = {}; for (const k in x.a) a[k] = r1(x.a[k]); return { image: x.nom, t: x.t, angles: a }; });
  return o;
}

function calibrer(toutes, CT, RP) {
  // pour chaque choix (axe de flexion, signes), l'écart moyen entre nos valeurs extrêmes et celles des bilans
  const essais = [];
  ['A', 'B'].forEach((fx) => [1, -1].forEach((sf) => [1, -1].forEach((si) => essais.push({ flexion: fx, sf, si }))));
  const cas = toutes.filter((A) => A.bilan && (typeof A.bilan.poignet_flexion_deg === 'number' || typeof A.bilan.poignet_inclinaison_deg === 'number'));
  const res = essais.map((k) => { let e = 0, n = 0;
    cas.forEach((A) => { const L = poses(A).map((p) => anglesPose(A, p.im, CT, RP, { d: k, g: k }));
      const ext = (cle) => { let best = 0; L.forEach((a) => { if (Math.abs(a[cle]) > Math.abs(best)) best = a[cle]; }); return best; };
      if (typeof A.bilan.poignet_flexion_deg === 'number') { e += Math.abs(ext('poignet_flexion_d') - A.bilan.poignet_flexion_deg); n++; }
      if (typeof A.bilan.poignet_inclinaison_deg === 'number') { e += Math.abs(ext('poignet_inclinaison_d') - A.bilan.poignet_inclinaison_deg); n++; } });
    return Object.assign({ ecartMoyen: +(e / n).toFixed(2), n }, k); });
  return { cas: cas.length, essais: res.sort((a, b) => a.ecartMoyen - b.ecartMoyen) };
}

function main() {
  const a = process.argv.slice(2), opt = (n) => { const i = a.indexOf(n); return i >= 0 ? a[i + 1] : null; };
  const sortie = opt('--sortie') || '/home/claude/anim/mesures.json', choix = opt('--slugs'), avecImages = !a.includes('--sans-images');
  const noms = fichiers(), toutes = noms.map(lire), CT = centres(toutes), RP = repos(CT);
  if (a.includes('--calibrer')) { console.log(JSON.stringify(calibrer(toutes, CT, RP), null, 1)); return; }
  const garder = choix ? choix.split(',') : null;
  const animations = [];
  toutes.forEach((A, i) => { const id = noms[i].replace(/\.json$/, ''); if (garder && garder.indexOf(id) < 0 && garder.indexOf(A.cle) < 0) return;
    animations.push(Object.assign({ fichier: noms[i] }, mesurer(A, CT, RP, avecImages))); });
  const centresRond = {}; for (const k in CT) centresRond[k] = { os: [CT[k].a, CT[k].b], centre: CT[k].centre.map((x) => +x.toFixed(2)) };
  const resume = { animations: animations.length, avecSeuilDepasse: animations.filter((x) => x.seuils.length).length,
    parArticulation: {}, avecArticulationDisjointe: animations.filter((x) => Object.keys(x.disjointes).length).length };
  animations.forEach((x) => x.seuils.forEach((s) => { const k = s.articulation + ' · ' + s.note; resume.parArticulation[k] = (resume.parArticulation[k] || 0) + 1; }));
  const doc = { genere: new Date().toISOString(), outil: 'v2-atelier/animations/outils/mesures.js', seuils: SEUILS, appuiYcm: APPUI_Y_CM, disjointeCm: DISJOINT_CM,
    calibrationPoignet: CALIB, centresAuRepos: centresRond, resume, animations };
  fs.mkdirSync(path.dirname(sortie), { recursive: true });
  fs.writeFileSync(sortie, JSON.stringify(doc));
  console.log(JSON.stringify(resume, null, 1)); console.log('→ ' + sortie);
}
if (require.main === module) main();
module.exports = { regler: (k) => { MAIN_PLATE_DEG = k; }, centres, repos, anglesPose, mesurer, poses, SEUILS, fichiers, lire, CALIB };
