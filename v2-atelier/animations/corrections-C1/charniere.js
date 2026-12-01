'use strict';
// charniere.js — corriger le BAS d'un soulevé (départ au sol ou fin en bas) sans toucher au haut, par la fabrique :
// pour chaque image, k = poids de la correction (1 au bas, 0 en haut, lissé), puis
//   - le tronc (os `tronc` : bassin et lombaires) tourne de (dθ − δ)·k autour du milieu des hanches d'origine et monte / avance
//     de (dx, dy)·k ; le pli du rachis fléchit de δ·k (le thorax garde son angle de dθ·k : le bas du dos s'aplatit au lieu de
//     se creuser, le bassin se redresse et le ventre quitte les cuisses) ;
//   - les jambes sont reposées par l'IK, chevilles et pieds fixes (genou vers son pôle d'origine) ;
//   - les mains sont reposées par l'IK sur leurs points de prise (`prises(i, k, monde)` → { d, g } ou null : bras gardés) ;
//   - `ajusterBras` : la hauteur du bassin est corrigée (bissection) pour que la distance épaule → prise suive celle de
//     l'origine (+ l'écart voulu au bas, × k) : les bras restent aussi tendus qu'avant.
const O = require('./outil.js');
const { M, P, C } = O;

function milieuHanches(m) { const c = O.centres(m); return M.mul(M.add(c.hanche_d, c.hanche_g), 0.5); }
function distBras(m, pts) { const c = O.centres(m); return ['d', 'g'].map((s) => M.len(M.sub(pts[s], c['epaule_' + s]))).reduce((a, b) => a + b) / 2; }

// art : la pose d'origine ; D = { dx, dy, dth, del, dep? } ; k ∈ [0, 1] ; pts : { d, g } points de prise (monde) ou null ;
// main, axe(c) : la prise ; ref : la pose dont on reprend pôles et poignets (art lui-même) ; cibleDist : distance épaule → prise visée
function poser(art, D, k, o) {
  if (k < 1e-6) return art;
  const m0 = P.cinematique(art), Hm = milieuHanches(m0);
  const faire = (dyx) => {
    const a = O.clone(art);
    O.bougerTronc(a, (D.dth - D.del) * k, Hm, [D.dx * k, (D.dy + dyx) * k, 0]);
    a.loc.thorax = M.qNorm(M.qMul(C.rachis({ flexion: D.del * k }), art.loc.thorax));
    if (D.tete) a.loc.tete = M.qNorm(M.qMul(C.tete({ flexion: D.tete * k }), art.loc.tete));
    O.jambesFixes(a, m0);
    let r = null; if (o.pts) r = O.brasSurPrise(a, art, o.main, o.pts, o.axe);
    return { a, r };
  };
  if (!o.pts || o.cibleDist === undefined) return faire(0).a;
  // bissection sur la hauteur du bassin pour tenir la distance épaule → prise visée
  let lo = -15, hi = 15, best = null;
  for (let it = 0; it < 30; it++) {
    const mid = (lo + hi) / 2, e = faire(mid), d = distBras(P.cinematique(e.a), o.pts);
    best = e; if (d > o.cibleDist) hi = mid; else lo = mid;
  }
  return best.a;
}

module.exports = { poser, milieuHanches, distBras };
