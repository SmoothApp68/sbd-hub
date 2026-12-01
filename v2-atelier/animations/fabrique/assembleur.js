'use strict';
// assembleur.js — une RECETTE → le JSON « trainhub-mouvement/8 » que lit l'app.
//
// recette = { cle, nom, main, [mainG, mainD, cote], dur, N, instants: { nom: {p, t} }, etapes: [{de, a, t0, t1}], annonces,
//             cibles(p) → cibles du poseur, pistes?(p, monde) → { nom: valeur }, materiel, effacer, sousTitre, points,
//             [vues, vueInitiale, hauteurVue, camera], bilan?(travail) → {}, aisance?(u) }
// Une image k est à t = k·dur/N ; dans l'étape qui la contient, u = (t − t0)/(t1 − t0), p = p(de) + (p(a) − p(de))·aisance(u) ;
// la pose est REPOSÉE à chaque image (poseur + IK), jamais interpolée entre deux poses clés.
const M = require('./maths.js');
const P = require('./pose.js');
const { poser } = require('./poseur.js');
const { lireCorps } = require('./corps.js');
const { camera } = require('./cadrage.js');

const AISANCE = (u) => 0.5 - 0.5 * Math.cos(Math.PI * u);
const OS = require('./squelette.js').OS;

function pDeT(rec, t) {
  const e = rec.etapes.find((x) => t >= x.t0 - 1e-9 && t < x.t1 - 1e-9) || rec.etapes[rec.etapes.length - 1];
  const u = Math.min(1, Math.max(0, (t - e.t0) / (e.t1 - e.t0))), a = rec.instants[e.de].p, b = rec.instants[e.a].p;
  return a + (b - a) * (rec.aisance || AISANCE)(u);
}

function arrondirPiste(v) { return typeof v === 'number' ? M.r2(v) : v.map(M.r2); }

function assembler(rec, options) {
  options = options || {};
  const notes = [];
  const poseA = (p) => { const r = poser(rec.cibles(p)); r.notes.forEach((n) => notes.push('p=' + p.toFixed(3) + ' ' + n)); return r.art; };
  const art = { depart: poseA(rec.instants.depart.p), fin: poseA(rec.instants.fin.p), images: [], p: [] };
  for (let k = 0; k < rec.N; k++) { const p = pDeT(rec, k * rec.dur / rec.N); art.p.push(p); art.images.push(poseA(p)); }
  const monde = { depart: P.cinematique(art.depart), fin: P.cinematique(art.fin), images: art.images.map(P.cinematique) };

  const J = { format: 'trainhub-mouvement/8', cle: rec.cle, nom: rec.nom, main: rec.main || 'D' };
  if (rec.mainG) J.mainG = rec.mainG; if (rec.mainD) J.mainD = rec.mainD; if (rec.cote) J.cote = rec.cote;
  J.os = OS.slice();
  J.boucle = { dur: rec.dur, N: rec.N, instants: rec.instants, depart: 'depart', fin: 'fin', etapes: rec.etapes, annonces: rec.annonces || [] };
  J.depart = P.versImage(monde.depart);
  let prec = J.depart; J.images = monde.images.map((m) => (prec = P.versImage(m, OS, prec)));
  J.fin = P.versImage(monde.fin, OS, J.images[J.images.length - 1]);
  // l'ordre d'écriture des clés de l'app : images avant depart
  const ordre = { format: J.format, cle: J.cle, nom: J.nom, main: J.main };
  ['mainG', 'mainD', 'cote'].forEach((k) => { if (J[k]) ordre[k] = J[k]; });
  Object.assign(ordre, { os: J.os, boucle: J.boucle, images: J.images, depart: J.depart, fin: J.fin });
  const pistes = {};
  if (rec.pistes) {
    const de = rec.pistes(rec.instants.depart.p, monde.depart), fi = rec.pistes(rec.instants.fin.p, monde.fin), im = art.p.map((p, k) => rec.pistes(p, monde.images[k]));
    Object.keys(de).forEach((n) => { pistes[n] = { images: im.map((x) => arrondirPiste(x[n])), depart: arrondirPiste(de[n]), fin: arrondirPiste(fi[n]) }; });
  }
  ordre.pistes = pistes;
  ordre.materiel = rec.materiel || [];
  ordre.effacer = rec.effacer || [];
  ordre.sousTitre = rec.sousTitre || '';
  ordre.points = rec.points || [];
  ['vues', 'vueInitiale', 'hauteurVue'].forEach((k) => { if (rec[k] !== undefined) ordre[k] = rec[k]; });
  const travail = { recette: rec, art, monde, json: ordre, notes };
  if (options.controler) { const c = options.controler(travail); ordre.controles = c.controles; if (c.derogations && c.derogations.length) ordre.derogations = c.derogations; travail.verdict = c; }
  ordre.bilan = rec.bilan ? rec.bilan(travail) : {};
  ordre.camera = rec.camera || (options.sansCamera ? { cible: [0, 90, 0], dist: 600, auto: true } : camera(lireCorps(), ordre));
  travail.texte = JSON.stringify(ordre);
  return travail;
}

module.exports = { assembler, pDeT, AISANCE };
