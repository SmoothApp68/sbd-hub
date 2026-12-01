#!/usr/bin/env node
'use strict';
// fabriquer.js — LA commande de la fabrique.
//
//   node v2-atelier/animations/fabrique/fabriquer.js <slug>      construit <slug> depuis sa recette (recettes/<slug>.js), le contrôle,
//                                                                l'écrit dans le dossier de sortie ; sans recette : contrôle le JSON
//                                                                de l'app (v2/mouvements/<slug>.json) tel qu'il est
//   node v2-atelier/animations/fabrique/fabriquer.js --tous      toutes les recettes, puis les 481 JSON de l'app ; un rapport JSON
//   options : --sortie <dossier> (défaut : <tmp>/trainhub-fabrique — JAMAIS v2/), --sans-camera, --recettes-seules,
//             --rapport <fichier>, --comparer (une recette : l'écart image par image avec le JSON de l'app)
// Code de sortie : 0 si tout passe, 1 si un contrôle échoue, 2 si la commande est mal formée.
const fs = require('fs');
const os = require('os');
const path = require('path');
const { assembler } = require('./assembleur.js');
const K = require('./controles.js');
const I = require('./importer.js');
const { DOSSIER_MOUVEMENTS, RACINE } = require('./corps.js');

const RECETTES = path.join(__dirname, 'recettes');
const recettes = () => fs.readdirSync(RECETTES).filter((f) => f.endsWith('.js') && f !== 'textes.js').map((f) => f.slice(0, -3)).sort();
const existants = () => fs.readdirSync(DOSSIER_MOUVEMENTS).filter((f) => f.endsWith('.json') && f !== 'corps-glb.json').map((f) => f.slice(0, -5)).sort();

function optionsDeControle(rec) {
  const prises = [];
  (rec.barres || []).forEach((b) => prises.push({ partie: b.partie, mains: b.mains }));
  (rec.prises || []).forEach((p) => prises.push({ partie: p.partie, mains: [p.os] }));
  return { prises, reprise: !!rec.reprise };
}

function fabriquer(slug, o) {
  const rec = require(path.join(RECETTES, slug + '.js'));
  const tr = assembler(rec, { sansCamera: o.sansCamera, controler: (t) => { const r = K.controler(t.json, optionsDeControle(rec)); return { controles: K.pourLeJson(r), verdict: r }; } });
  const verdict = tr.verdict.verdict;
  if (tr.notes.length) verdict.echecs.push({ nom: 'poseur', valeur: tr.notes.length, ou: tr.notes.slice(0, 3).join(' ; ') });
  const sortie = path.join(o.sortie, slug + '.json');
  if (path.resolve(sortie).startsWith(path.join(RACINE, 'v2') + path.sep)) throw new Error('la fabrique n\'écrit jamais dans v2/');
  fs.mkdirSync(o.sortie, { recursive: true }); fs.writeFileSync(sortie, tr.texte);
  const res = { slug, mode: 'recette', fichier: sortie, ok: verdict.echecs.length === 0, echecs: verdict.echecs, controles: verdict.controles };
  if (o.comparer) { const { comparer } = require('./comparer.js'); const c = comparer(I.importerFichier(slug).meta, tr.json); res.ecart = { pire_deg: +c.pire.toFixed(2), parArticulation: c.parArticulation }; }
  return res;
}

function controlerExistant(slug) {
  const J = I.importerFichier(slug).meta, r = K.controler(J);
  return { slug, mode: 'existant', ok: r.ok, echecs: r.echecs, controles: r.controles };
}

function imprimer(r) {
  console.log((r.ok ? 'OK   ' : 'ÉCHEC') + ' ' + r.slug + ' (' + r.mode + ')' + (r.fichier ? ' → ' + r.fichier : ''));
  r.echecs.forEach((e) => console.log('       ✗ ' + e.nom + ' = ' + e.valeur + (e.max !== undefined ? ' (max ' + e.max + ')' : '') + (e.min !== undefined ? ' (min ' + e.min + ')' : '') + (e.ou ? ' · ' + e.ou : '')));
  if (r.ecart) console.log('       écart avec l\'app : ' + r.ecart.pire_deg + '° au pire');
}

function principal(argv) {
  const o = { sortie: path.join(os.tmpdir(), 'trainhub-fabrique'), sansCamera: false };
  const libres = [];
  for (let i = 0; i < argv.length; i++) {
    const a = argv[i];
    if (a === '--sortie') o.sortie = argv[++i]; else if (a === '--rapport') o.rapport = argv[++i];
    else if (a === '--sans-camera') o.sansCamera = true; else if (a === '--tous') o.tous = true; else if (a === '--recettes-seules') o.recettesSeules = true;
    else if (a === '--comparer') o.comparer = true; else if (a.startsWith('--')) { console.error('option inconnue : ' + a); return 2; } else libres.push(a);
  }
  if (!o.tous && libres.length !== 1) { console.error('usage : fabriquer.js <slug> | --tous [--sortie dossier] [--rapport fichier] [--sans-camera] [--comparer]'); return 2; }
  const res = [];
  const R = recettes();
  if (o.tous) {
    R.forEach((s) => { const r = fabriquer(s, o); imprimer(r); res.push(r); });
    if (!o.recettesSeules) existants().forEach((s) => { const r = controlerExistant(s); imprimer(r); res.push(r); });
  } else {
    const s = libres[0];
    if (R.includes(s)) res.push(fabriquer(s, o));
    else if (existants().includes(s)) res.push(controlerExistant(s));
    else { console.error('ni recette ni animation : ' + s); return 2; }
    imprimer(res[0]);
  }
  const echecs = res.filter((r) => !r.ok);
  if (o.tous) {
    const parControle = {};
    res.forEach((r) => r.echecs.forEach((e) => { parControle[e.nom] = (parControle[e.nom] || 0) + 1; }));
    console.log('\n' + res.length + ' animations, ' + echecs.length + ' en échec. Échecs par contrôle : ' + JSON.stringify(parControle));
    const f = o.rapport || path.join(o.sortie, 'rapport-tous.json'); fs.mkdirSync(path.dirname(f), { recursive: true });
    fs.writeFileSync(f, JSON.stringify({ date: new Date().toISOString(), total: res.length, echecs: echecs.length, parControle, resultats: res }, null, 1));
    console.log('rapport : ' + f);
  }
  return echecs.length ? 1 : 0;
}

if (require.main === module) process.exitCode = principal(process.argv.slice(2));
module.exports = { principal, fabriquer, controlerExistant, recettes, existants };
