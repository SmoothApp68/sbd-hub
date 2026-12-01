'use strict';
// controles.js — les juges d'une animation. Chacun rend { nom, valeur, min?, max?, ok, ou } ; `controler(J, options)` les joue
// sur un JSON au format 8 (fabriqué OU importé de l'app) et rend { controles, ok, echecs }.
// Les seuils et leurs sources sont dans CONCEPTION.md §4. Aucune dérogation ≥ 3 cm (leçon 2). Chaque contrôle a un test qui
// plante un défaut et prouve qu'il l'attrape (tests/unit/anim-controles.test.js) ; les mesures de profondeur passent le TÉMOIN
// (leçon 1).
const C = require('./corps.js');
const M = require('./maths.js');
const S = require('./squelette.js');
const P = require('./pose.js');
const Pe = require('./peau.js');
const X = require('./voxels.js');
const Cn = require('./communs.js');

const SEUILS = {
  contact_cm: 0.5,                   // leçons 1-2 : un membre dans le corps
  materiel_cm: 0.5, materiel_mou_cm: 1.0,
  hanche_flexion_deg: 130, hanche_flexion_reprise_deg: 125,     // leçon 7 (juge de l'audit, 27/11)
  cheville_charge_deg: 55, cheville_libre_deg: 30,               // leçon 7
  coude_flexion_deg: 152,                                        // leçon 7
  poignet_radial_deg: 25, poignet_cubital_deg: 35,               // leçon 7
  sol_cm: -0.5,
  prise_cm: 1.5,                     // les JSON de l'app : mains_barre ≤ 1,45
  saut_deg: 25, saut_cm: 8,          // relevé sur les 481 : max 17,2° et 6,7 cm (CONCEPTION §7)
 jonction_cm: 12,                   // la peau à moins de 12 cm de l'épaule / de la hanche (au repos) ne juge pas un contact
  articulation_cm: 0.2               // le modèle articulé : résidu de l'import ≤ 0,06 cm sur les fichiers sains
};

const CHAINE = {
  bras_d: ['bras_d', 'avbp_d', 'avbd_d', 'main_d', 'coude_mi_d', 'epaule_mi_d'], bras_g: ['bras_g', 'avbp_g', 'avbd_g', 'main_g', 'coude_mi_g', 'epaule_mi_g'],
  jambe_d: ['cuisse_d', 'tibia_d', 'pied_d', 'genou_mi_d', 'cheville_mi_d', 'hanche_mi_d'], jambe_g: ['cuisse_g', 'tibia_g', 'pied_g', 'genou_mi_g', 'cheville_mi_g', 'hanche_mi_g']
};
const RADIAL = [-0.1489, 0.1619, 0.9755];   // le côté du pouce de la main droite au repos (position anatomique : paumes devant)

// ── les points qui jugent un contact : les sommets (muscles + noyau + main dessinée) dominés par les os de `chaine`,
//    sauf ceux qui sont DÉJÀ dans les `cibles` au repos (la jonction : l'épaule dans le tronc, la hanche dans le bassin) ──
const repos = () => { const r = {}; S.OS.forEach((o) => { r[o] = { q: [0, 0, 0, 1], t: [0, 0, 0] }; }); return r; };
const memoPoints = new Map();
// `jonction` : { centre, rayon } — les sommets à moins de `rayon` du centre de l'articulation racine (au repos) ne jugent pas :
// c'est la peau de la jonction (le deltoïde sur l'omoplate, l'aine), qui glisse sur le tronc quand le membre bouge.
function pointsDe(chaine, cibles, mains, jonction) {
  const cle = chaine.join() + '|' + cibles.join() + '|' + mains.join() + '|' + (jonction ? jonction.centre.join() + jonction.rayon : '');
  if (memoPoints.has(cle)) return memoPoints.get(cle);
  const corps = C.lireCorps(), V = X.corpsPlein(), R = repos(), out = [];
  for (const nm of ['muscles', 'noyau'].concat(mains)) {
    const m = corps.maillages[nm], pts = Pe.poser(corps, m, R);
    m.sommets.forEach((_, i) => {
      if (!chaine.includes(corps.os[C.osDominant(m, i)])) return;
      if (jonction && M.len(M.sub(m.sommets[i], jonction.centre)) < jonction.rayon) return;
      if (X.profondeurPosee(V, R, pts[i], cibles) > 0) return;
      out.push([nm, i]);
    });
  }
  memoPoints.set(cle, out);
  return out;
}

// la plus grande profondeur des points de `chaine` dans les os `cibles`, sur toutes les poses
// la peau posée d'un maillage à une pose, calculée une fois par pose (`monde._peau`)
function peauDe(monde, nm) { const c = monde._peau || Object.defineProperty(monde, '_peau', { value: {} })._peau; return c[nm] || (c[nm] = Pe.poser(C.lireCorps(), nm, monde)); }
function contact(poses, chaine, cibles, mains, jonction, filtre) {
  const V = X.corpsPlein(), pts = pointsDe(chaine, cibles, mains, jonction).filter(([nm, i]) => !filtre || filtre(nm, i));
  let max = 0, ou = null;
  poses.forEach(([lieu, monde]) => {
    for (const [nm, i] of pts) {
      const d = X.profondeurPosee(V, monde, peauDe(monde, nm)[i], cibles);
      if (d > max) { max = d; ou = lieu + ' · ' + nm + '#' + i; }
    }
  });
  return { max, ou };
}

// ── les angles articulaires anatomiques ──
const ctr = (m, os, c, cote) => M.appliquer(m[os], S.centre(c, cote));
function anglesArticulaires(m) {
  const o = {};
  ['d', 'g'].forEach((c) => {
    const E = ctr(m, 'bras_' + c, 'epaule', c), K = ctr(m, 'avbp_' + c, 'coude', c), W = ctr(m, 'main_' + c, 'poignet', c);
    o['coude_' + c] = Math.acos(Math.max(-1, Math.min(1, M.dot(M.norm(M.sub(K, E)), M.norm(M.sub(W, K)))))) * M.DEG;
    const Hh = ctr(m, 'cuisse_' + c, 'hanche', c), G = ctr(m, 'tibia_' + c, 'genou', c), A = ctr(m, 'pied_' + c, 'cheville', c);
    const t = M.qRot(M.qInv(m.tronc.q), M.norm(M.sub(G, Hh)));   // la cuisse dans le repère du bassin
    o['hanche_' + c] = Math.atan2(t[0], -t[1]) * M.DEG;            // flexion dans le plan sagittal du bassin
    const tib = M.norm(M.sub(G, A)), av = M.qRot(m['pied_' + c].q, [1, 0, 0]);
    const tib0 = M.norm(M.sub(S.centre('genou', c), S.centre('cheville', c)));
    o['cheville_' + c] = Math.acos(M.dot(tib0, [1, 0, 0])) * M.DEG - Math.acos(Math.max(-1, Math.min(1, M.dot(tib, av)))) * M.DEG;   // + = flexion dorsale
    // le poignet : la main dans le repère de l'avant-bras distal
    const loc = M.qNorm(M.qMul(M.qInv(m['avbd_' + c].q), m['main_' + c].q)), f = S.axeAvantBras(c), r = c === 'g' ? S.miroirPoint(RADIAL) : RADIAL;
    const f2 = M.qRot(loc, f), n = M.cross(f, r);
    o['poignet_inclinaison_' + c] = Math.asin(Math.max(-1, Math.min(1, M.dot(f2, r)))) * M.DEG;   // + = radiale (la composante vers le pouce, quelle que soit la flexion)
    o['poignet_flexion_' + c] = Math.atan2(M.dot(f2, n), M.dot(f2, f)) * M.DEG;
  });
  return o;
}

// ── le matériel : des points sur la surface de chaque solide qui heurte (collision), dans le monde ──
function pointsSolide(s) {
  const o = [], r = s.rayon;
  if (s.forme === 'boite') { const t = s.taille, pas = 2;
    for (const ax of [0, 1, 2]) for (const sg of [-1, 1]) { const u = (ax + 1) % 3, v = (ax + 2) % 3;
      for (let a = -t[u] / 2; a <= t[u] / 2 + 1e-9; a += Math.max(pas, t[u] / 30)) for (let b = -t[v] / 2; b <= t[v] / 2 + 1e-9; b += Math.max(pas, t[v] / 30)) { const p = [0, 0, 0]; p[ax] = sg * t[ax] / 2; p[u] = a; p[v] = b; o.push(p); } } }
  else if (s.forme === 'cylindre') { for (let y = -s.longueur / 2; y <= s.longueur / 2 + 1e-9; y += Math.max(1, s.longueur / 120)) for (let k = 0; k < 8; k++) o.push([r * Math.cos(k * Math.PI / 4), y, r * Math.sin(k * Math.PI / 4)]); }
  else if (s.forme === 'sphere') { for (let a = 0; a < 8; a++) for (let b = 1; b < 4; b++) { const th = a * Math.PI / 4, ph = b * Math.PI / 4; o.push([r * Math.sin(ph) * Math.cos(th), r * Math.cos(ph), r * Math.sin(ph) * Math.sin(th)]); } o.push([0, r, 0], [0, -r, 0]); }
  else if (s.forme === 'segment') { for (let k = 0; k <= 10; k++) o.push(M.lerp(s.de, s.a, k / 10)); }
  return o;
}
function materielDansLeCorps(J, poses) {
  const Cm = M.Commun, dev = Cm.developper(J.materiel), V = X.corpsPlein(), tous = S.OS;
  let max = 0, maxMou = 0, ou = null, ouMou = null;
  poses.forEach(([lieu, monde]) => {
    const etat = { os: monde, pistes: pistesA(J, lieu) };
    const mains = ['d', 'g'].map((c) => ctr(monde, 'main_' + c, 'poignet', c));
    dev.parties.forEach((p) => {
      const T = Cm.placer(p, etat);
      p.solides.forEach((s) => {
        if (!s.collision || s.style === 'sol') return;
        const Ts = Cm.compose(T, s.forme === 'segment' ? { q: [0, 0, 0, 1], t: [0, 0, 0] } : Cm.repereSolide(s));
        pointsSolide(s).forEach((q) => {
          const w = Cm.appliquer(Ts, q);
          if (s.prise && mains.some((h) => M.len(M.sub(h, w)) < 12)) return;   // une prise TENUE : dans la main, pas un défaut
          if (p.suit && p.suit.os) return;                                       // un objet tenu par un os (haltère) : jugé par la prise
          const d = X.profondeurPosee(V, monde, w, tous);
          if (s.mou) { if (d > maxMou) { maxMou = d; ouMou = lieu + ' · ' + p.id; } } else if (d > max) { max = d; ou = lieu + ' · ' + p.id; }
        });
      });
    });
  });
  return { max, ou, maxMou, ouMou };
}
function pistesA(J, lieu) {
  const o = {}; Object.keys(J.pistes || {}).forEach((n) => { const P2 = J.pistes[n]; o[n] = lieu === 'depart' || lieu === 'fin' ? P2[lieu] : P2.images[+lieu.split(' ')[1]]; });
  return o;
}

// ── la prise : le point de prise de la main (communs.PRISES) sur l'axe du solide tenu ──
function prises(J, poses, decl) {
  const Cm = M.Commun, dev = Cm.developper(J.materiel), main = J.main || 'D';
  if (!Cn.PRISES[main] || !decl || !decl.length) return null;
  let max = 0, ou = null;
  poses.forEach(([lieu, monde]) => {
    const etat = { os: monde, pistes: pistesA(J, lieu) };
    decl.forEach((d) => d.mains.forEach((os) => {
      const c = os.slice(-1), g = M.appliquer(monde[os], Cn.prise(main, c).local);
      const p = dev.parties.find((x) => x.id === d.partie) || dev.parties.find((x) => x.type === d.partie); if (!p) return;
      const T = Cm.placer(p, etat);
      let best = Infinity;
      p.solides.filter((s) => s.prise).forEach((s) => {
        const Ts = Cm.compose(T, Cm.repereSolide(s)), loc = Cm.inverser(Ts, g), h = s.longueur / 2;
        const y = Math.max(-h, Math.min(h, loc[1])); best = Math.min(best, Math.hypot(loc[0], loc[1] - y, loc[2]));
      });
      if (best > max) { max = best; ou = lieu + ' · ' + os + ' sur ' + d.partie; }
    }));
  });
  return { max, ou };
}

// ── les sauts d'os : la plus grande rotation d'un os, et le plus grand déplacement de son CENTRE (le barycentre de ses sommets
//    au repos), entre deux images qui se suivent, boucle comprise ──
let centresOs = null;
function centres() {
  if (centresOs) return centresOs;
  const corps = C.lireCorps(), s = {}, n = {};
  for (const nm of ['muscles', 'noyau']) { const m = corps.maillages[nm]; m.sommets.forEach((p, i) => { const b = corps.os[C.osDominant(m, i)]; s[b] = M.add(s[b] || [0, 0, 0], p); n[b] = (n[b] || 0) + 1; }); }
  centresOs = {}; Object.keys(s).forEach((b) => { centresOs[b] = M.mul(s[b], 1 / n[b]); });
  return centresOs;
}
// un SAUT n'est pas une vitesse (la remontée d'un squat va vite) : c'est l'écart d'une image au milieu de ses deux voisines
// (différence seconde) — l'os qui « saute » s'écarte de la trajectoire que dessinent l'image d'avant et celle d'après.
function sauts(J) {
  let deg = 0, cm = 0, ou = null, ouCm = null; const N = J.images.length, ce = centres();
  for (let k = 0; k < N; k++) {
    const a = J.images[(k - 1 + N) % N], x = J.images[k], b = J.images[(k + 1) % N];
    x.forEach((v, i) => {
      const mi = M.slerp(a[i].slice(0, 4), b[i].slice(0, 4), 0.5), d = M.qAngle(mi, v.slice(0, 4)), c0 = ce[J.os[i]];
      const pa = M.appliquer({ q: a[i].slice(0, 4), t: a[i].slice(4) }, c0), pb = M.appliquer({ q: b[i].slice(0, 4), t: b[i].slice(4) }, c0), px = M.appliquer({ q: v.slice(0, 4), t: v.slice(4) }, c0);
      const t = M.len(M.sub(px, M.mul(M.add(pa, pb), 0.5))), lieu = 'image ' + k + ' · ' + J.os[i];
      if (d > deg) { deg = d; ou = lieu; } if (t > cm) { cm = t; ouCm = lieu; }
    });
  }
  return { deg, cm, ou, ouCm };
}

function c(nom, valeur, lim, ou) {
  const o = { nom, valeur: Math.round(valeur * 100) / 100 };
  if (lim.min !== undefined) o.min = lim.min; if (lim.max !== undefined) o.max = lim.max;
  o.ok = (lim.min === undefined || valeur >= lim.min) && (lim.max === undefined || valeur <= lim.max);
  if (lim.info) { o.info = true; o.horsSeuil = !o.ok; o.ok = true; }   // seuil À CONFIRMER : mesuré, montré, jamais un échec
  if (ou) o.ou = ou;
  return o;
}

// options : { reprise (exercice repris : hanche ≤ 125), prises: [{ partie, mains: ['main_d', …] }], seulement: [noms] }
// les sommets d'une main que l'app NE dessine PAS : du côté d'une main d'appui à plat (`mainG`/`mainD` = 'P'), le maillage
// B, D ou O est coupé (mouvement.js, `mainsPlates`) ; c'est la main P de ce côté qui est dessinée
function mainCachee(J, nm, i) {
  if (!/^mains_[BDO]$/.test(nm)) return false;
  const corps = C.lireCorps(), b = corps.os[C.osDominant(corps.maillages[nm], i)];
  return (J.mainG === 'P' && /_g$/.test(b)) || (J.mainD === 'P' && /_d$/.test(b));
}

function controler(J, options) {
  options = options || {};
  const os = J.os, mains = Pe.visibles(J).filter((n) => /^mains_/.test(n));
  const poses = [['depart', P.depuisImage(J.depart, os)], ['fin', P.depuisImage(J.fin, os)]].concat(J.images.map((im, k) => ['image ' + k, P.depuisImage(im, os)]));
  const veut = (n) => !options.seulement || options.seulement.includes(n);
  const out = [], corps = C.lireCorps();
  const autres = (ch) => S.OS.filter((o) => !ch.includes(o));
  if (veut('bras_dans_corps_cm')) {
    let r = { max: 0 }; ['bras_d', 'bras_g'].forEach((b) => { const x = contact(poses, CHAINE[b], autres(CHAINE[b]), mains, { centre: S.centre('epaule', b.slice(-1)), rayon: SEUILS.jonction_cm }, (nm, i) => !mainCachee(J, nm, i)); if (x.max >= r.max) r = x; });
    out.push(c('bras_dans_corps_cm', r.max, { max: SEUILS.contact_cm }, r.ou));
  }
  if (veut('jambe_dans_jambe_cm')) {
    const jd = { centre: S.centre('hanche', 'd'), rayon: SEUILS.jonction_cm }, jg = { centre: S.centre('hanche', 'g'), rayon: SEUILS.jonction_cm };
    const a = contact(poses, CHAINE.jambe_d, CHAINE.jambe_g, [], jd), b = contact(poses, CHAINE.jambe_g, CHAINE.jambe_d, [], jg), r = a.max >= b.max ? a : b;
    out.push(c('jambe_dans_jambe_cm', r.max, { max: SEUILS.contact_cm }, r.ou));
  }
  if (veut('pli_coude_cm') || veut('pli_genou_cm')) {
    let pc = { max: 0 }, pg = { max: 0 };
    ['d', 'g'].forEach((s) => {
      const x = contact(poses, ['avbd_' + s, 'main_' + s], ['bras_' + s], mains, null, (nm, i) => !mainCachee(J, nm, i)); if (x.max >= pc.max) pc = x;
      const y = contact(poses, ['tibia_' + s, 'pied_' + s, 'cheville_mi_' + s], ['cuisse_' + s], []); if (y.max >= pg.max) pg = y;
    });
    if (veut('pli_coude_cm')) out.push(c('pli_coude_cm', pc.max, { max: SEUILS.contact_cm }, pc.ou));
    if (veut('pli_genou_cm')) out.push(c('pli_genou_cm', pg.max, { max: SEUILS.contact_cm, info: true }, pg.ou));   // le mollet contre la cuisse : à confirmer
  }
  if (veut('materiel_sous_la_peau_cm')) {
    const r = materielDansLeCorps(J, poses);
    out.push(c('materiel_sous_la_peau_cm', r.max, { max: SEUILS.materiel_cm }, r.ou));
    out.push(c('materiel_mou_sous_la_peau_cm', r.maxMou, { max: SEUILS.materiel_mou_cm, info: true }, r.ouMou));   // le dos dans le coussin : à confirmer
  }
  // bornes articulaires et sol
  const pire = {}, ouA = {}, garder = (k, v, lieu) => { if (pire[k] === undefined || v > pire[k]) { pire[k] = v; ouA[k] = lieu; } };
  let sol = Infinity, ouSol = null;
  poses.forEach(([lieu, m]) => {
    const a = anglesArticulaires(m), basPied = {};
    const peau = {}; Pe.visibles(J).forEach((nm) => { peau[nm] = peauDe(m, nm); peau[nm].forEach((p, i) => { if (mainCachee(J, nm, i)) return; if (p[1] < sol) { sol = p[1]; ouSol = lieu + ' · ' + nm; } }); });
    ['d', 'g'].forEach((s) => {
      basPied[s] = Math.min(...corps.maillages.noyau.sommets.map((_, i) => i).filter((i) => corps.os[C.osDominant(corps.maillages.noyau, i)] === 'pied_' + s).map((i) => peau.noyau[i][1]));
      garder('coude', a['coude_' + s], lieu + ' · ' + s); garder('hanche', a['hanche_' + s], lieu + ' · ' + s);
      garder(basPied[s] < 1.5 ? 'cheville_charge' : 'cheville_libre', a['cheville_' + s], lieu + ' · ' + s);
      garder('poignet_radial', a['poignet_inclinaison_' + s], lieu + ' · ' + s); garder('poignet_cubital', -a['poignet_inclinaison_' + s], lieu + ' · ' + s);
    });
  });
  if (veut('bornes')) {
    out.push(c('hanche_flexion_max_deg', pire.hanche, { max: options.reprise ? SEUILS.hanche_flexion_reprise_deg : SEUILS.hanche_flexion_deg }, ouA.hanche));
    if (pire.cheville_charge !== undefined) out.push(c('cheville_dorsiflexion_en_charge_max_deg', pire.cheville_charge, { max: SEUILS.cheville_charge_deg }, ouA.cheville_charge));
    if (pire.cheville_libre !== undefined) out.push(c('cheville_dorsiflexion_sans_appui_max_deg', pire.cheville_libre, { max: SEUILS.cheville_libre_deg }, ouA.cheville_libre));
    out.push(c('coude_flexion_max_deg', pire.coude, { max: SEUILS.coude_flexion_deg }, ouA.coude));
    out.push(c('poignet_inclinaison_radiale_max_deg', pire.poignet_radial, { max: SEUILS.poignet_radial_deg }, ouA.poignet_radial));
    out.push(c('poignet_inclinaison_cubitale_max_deg', pire.poignet_cubital, { max: SEUILS.poignet_cubital_deg }, ouA.poignet_cubital));
  }
  if (veut('sol_min_cm')) out.push(c('sol_min_cm', sol, { min: SEUILS.sol_cm }, ouSol));
  if (veut('prise_ecart_max_cm')) { const r = prises(J, poses, options.prises); if (r) out.push(c('prise_ecart_max_cm', r.max, { max: SEUILS.prise_cm }, r.ou)); }
  if (veut('saut_os_max_deg')) { const r = sauts(J); out.push(c('saut_os_max_deg', r.deg, { max: SEUILS.saut_deg }, r.ou)); out.push(c('saut_os_max_cm', r.cm, { max: SEUILS.saut_cm }, r.ouCm)); }
  if (veut('articulations_disjointes_cm')) {
    let r = 0, ou = null; poses.forEach(([lieu, m]) => { const d = P.decomposer(m).residus; if (d.centre_cm > r) { r = d.centre_cm; ou = lieu + ' · ' + d.pire; } });
    out.push(c('articulations_disjointes_cm', r, { max: SEUILS.articulation_cm }, ou));
  }
  const echecs = out.filter((x) => !x.ok);
  return { controles: out, ok: echecs.length === 0, echecs };
}

// pour le JSON : sans `ok` ni `ou` (le format des contrôles de l'app : { nom, valeur, min?, max? })
function pourLeJson(r) { return r.controles.map((x) => { const o = { nom: x.nom, valeur: x.valeur }; if (x.min !== undefined) o.min = x.min; if (x.max !== undefined) o.max = x.max; return o; }); }

module.exports = { controler, pourLeJson, contact, pointsDe, anglesArticulaires, sauts, SEUILS, CHAINE };
