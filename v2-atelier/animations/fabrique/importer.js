'use strict';
// importer.js — un JSON de l'app devient le point de départ d'une variante.
//   importer(texte)            → { meta (toutes les clés, dans leur ordre), os, depart, fin, images : poses « monde » }
//   articuler(travail)         → ajoute art.depart / art.fin / art.images (modèle articulé) et les résidus de la décomposition
//   exporter(travail, options) → le texte du JSON. Sans modification : le texte d'origine, octet pour octet.
//                                 { articule: true } : chaque pose repasse par le modèle articulé (cinématique directe).
//   ecart(a, b)                → l'écart entre deux JSON (même os, même N) : degrés et cm, par os, au pire
const fs = require('fs');
const path = require('path');
const { DOSSIER_MOUVEMENTS } = require('./corps.js');
const P = require('./pose.js');
const M = require('./maths.js');

function importer(texte) {
  const meta = JSON.parse(texte);
  if (meta.format !== 'trainhub-mouvement/8') throw new Error('format inconnu : ' + meta.format);
  return { meta, os: meta.os.slice(), depart: P.depuisImage(meta.depart, meta.os), fin: P.depuisImage(meta.fin, meta.os),
    images: meta.images.map((im) => P.depuisImage(im, meta.os)) };
}
function importerFichier(slug, dossier) {
  const f = path.join(dossier || DOSSIER_MOUVEMENTS, slug.endsWith('.json') ? slug : slug + '.json');
  return importer(fs.readFileSync(f, 'utf8'));
}

function articuler(tr) {
  const pire = { centre_cm: 0, mi_deg: 0, mi_cm: 0, torsion_deg: 0 };
  const dec = (m) => { const d = P.decomposer(m); for (const k in pire) pire[k] = Math.max(pire[k], d.residus[k]); return d.art; };
  tr.art = { depart: dec(tr.depart), fin: dec(tr.fin), images: tr.images.map(dec) };
  tr.residus = pire;
  return tr;
}

function exporter(tr, options) {
  options = options || {};
  const meta = Object.assign({}, tr.meta);   // l'ordre des clés est gardé
  if (options.articule) {
    if (!tr.art) articuler(tr);
    meta.depart = P.versImage(P.cinematique(tr.art.depart), tr.os, tr.meta.depart);
    meta.fin = P.versImage(P.cinematique(tr.art.fin), tr.os, tr.meta.fin);
    meta.images = tr.art.images.map((a, k) => P.versImage(P.cinematique(a), tr.os, tr.meta.images[k]));
  } else if (tr.modifie) {
    meta.depart = P.versImage(tr.depart, tr.os); meta.fin = P.versImage(tr.fin, tr.os);
    let prec = null; meta.images = tr.images.map((m) => (prec = P.versImage(m, tr.os, prec)));
  }
  return JSON.stringify(meta);
}

// l'écart entre deux animations au même format (os dans le même ordre)
function ecart(a, b) {
  const A = typeof a === 'string' ? JSON.parse(a) : a, B = typeof b === 'string' ? JSON.parse(b) : b;
  if (A.os.join() !== B.os.join()) throw new Error('écart : os différents');
  const r = { deg: 0, cm: 0, ou: null, valeursDifferentes: 0, valeurs: 0 };
  const cmp = (ia, ib, lieu) => ia.forEach((x, i) => {
    const y = ib[i], d = M.qAngle(x.slice(0, 4), y.slice(0, 4)), c = M.len(M.sub(x.slice(4), y.slice(4)));
    for (let k = 0; k < 7; k++) { r.valeurs++; if (x[k] !== y[k]) r.valeursDifferentes++; }
    if (d > r.deg) { r.deg = d; r.ou = lieu + ' · ' + A.os[i]; } if (c > r.cm) r.cm = c;
  });
  cmp(A.depart, B.depart, 'depart'); cmp(A.fin, B.fin, 'fin');
  const n = Math.min(A.images.length, B.images.length);
  for (let k = 0; k < n; k++) cmp(A.images[k], B.images[k], 'image ' + k);
  return r;
}

module.exports = { importer, importerFichier, articuler, exporter, ecart };
