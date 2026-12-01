#!/usr/bin/env node
// v2-atelier/animations/outils/planche.js — UNE PLANCHE DE REVUE PAR EXERCICE : une seule image, 5 instants × 2 angles,
// rendus par le vrai code de l'app (capturer.js), légendée avec le slug, le nom et les muscles affichés.
//
//   colonnes : Départ · 25 % · Milieu · 75 % · Fin (les instants de `capturer.instants`), plus « Pire » si `--mesures` est
//              donné et que mesures.json signale un seuil dépassé à un instant de la boucle (la colonne dit lequel) ;
//   lignes   : profil, face (`--angles` pour en choisir d'autres, parmi profil, face, troisQuarts, dos) ;
//   tuiles   : 380 px de large, la hauteur de l'app (hauteurVue).
//
//   node v2-atelier/animations/outils/planche.js [--slugs a,b | --lot familles.json:N] [--sortie /home/claude/anim/planches]
//        [--paralleles 2] [--budget 24] [--reprendre] [--mesures /home/claude/anim/mesures.json] [--catalogue muscles.json]
//   Sans --slugs ni --lot : les 481 fichiers de v2/mouvements/ (475 slugs du CATALOGUE + 6 versions `<slug>--<version>`).
//   --reprendre : saute une planche déjà écrite ; --budget N : ne lance plus de nouvelle planche après N minutes (une passe
//   tient sous les 30 min d'une commande) ; relancer la même commande avec --reprendre continue là où la passe s'est arrêtée.
//   Sortie : <sortie>/<fichier>.png et <sortie>/index.json (une entrée par planche : durée, source des muscles, pire instant).
'use strict';
const fs = require('fs');
const path = require('path');
const R = path.join(__dirname, '../../..');
const Cap = require('./capturer.js');
const Mouvement = require(path.join(R, 'v2/js/mouvement.js'));

const GOUTTIERE = 8, ENTETE = 84, TITRE_COL = 26;
const ROLES = [['primaires', 'Travaille'], ['secondaires', 'Aide'], ['stabilisateurs', 'Stabilise']];
const NOM_ANGLE = { profil: 'Profil', face: 'Face', troisQuarts: 'Trois-quarts', dos: 'Dos' };

function tousLesFichiers() { return fs.readdirSync(path.join(R, 'v2/mouvements')).filter((f) => f.endsWith('.json') && f !== 'corps-glb.json').sort(); }

// le pire instant d'après mesures.json : le seuil le plus dépassé (en degrés au-delà du seuil) qui tombe dans la boucle
function pireDe(mesures, fichier) {
  if (!mesures) return null;
  const m = mesures.get(fichier); if (!m || !m.seuils || !m.seuils.length) return null;
  const s = m.seuils.filter((x) => typeof x.t === 'number').sort((a, b) => Math.abs(b.valeur - b.seuil) - Math.abs(a.valeur - a.seuil))[0];
  return s ? { t: s.t, note: s.articulation + ' ' + s.cote + ' ' + s.valeur + '° (' + s.note + ')' } : null;
}

async function faire(atelier, fichier, o) {
  const pire = pireDe(o.mesures, fichier);
  const r = await atelier.capturer(fichier, { angles: o.angles, echelles: [1], pire: pire ? pire.t : undefined, catalogue: o.catalogue });
  const cols = r.instants, w = r.images[0].largeur, h = r.images[0].hauteur;
  const largeur = GOUTTIERE + cols.length * (w + GOUTTIERE), hauteur = ENTETE + o.angles.length * (TITRE_COL + h + GOUTTIERE) + GOUTTIERE;
  const textes = [], cases = [], traits = [];
  const lib = Mouvement.commun.LIBELLES;
  const ligneMuscles = ROLES.map((x) => { const c = (r.muscles[x[0]] || []).filter((k) => lib[k]); return c.length ? x[1] + ' : ' + c.map((k) => lib[k]).join(', ') : null; })
    .filter(Boolean).join('   ·   ') || '(aucun muscle reconnu)';
  textes.push({ texte: r.fichier.replace(/\.json$/, '') + (r.cote ? '   (un bras : ' + r.cote + ')' : ''), x: GOUTTIERE, y: 8, police: 'bold 22px sans-serif', couleur: '#ffffff' });
  textes.push({ texte: r.nom, x: GOUTTIERE, y: 36, police: '18px sans-serif', couleur: '#c9d4e3' });
  textes.push({ texte: 'Muscles (' + r.musclesSource + ') — ' + ligneMuscles, x: GOUTTIERE, y: 60, police: '15px sans-serif', couleur: '#5cb8ff', max: largeur - 2 * GOUTTIERE });
  o.angles.forEach((an, li) => {
    const y0 = ENTETE + li * (TITRE_COL + h + GOUTTIERE);
    cols.forEach((c, ci) => {
      const x0 = GOUTTIERE + ci * (w + GOUTTIERE), im = r.images.find((x) => x.instant === c.nom && x.angle === an);
      const titre = (NOM_ANGLE[an] || an) + ' · ' + c.libelle + (c.nom === 'depart' || c.nom === 'fin' ? '' : ' · t = ' + c.t + ' s');
      textes.push({ texte: titre, x: x0 + 2, y: y0 + 5, police: '14px sans-serif', couleur: c.nom === 'pire' ? '#ffb938' : '#9aa8bb', max: w - 4 });
      cases.push({ src: 'data:image/png;base64,' + im.png.toString('base64'), x: x0, y: y0 + TITRE_COL, w, h });
      if (c.nom === 'pire') traits.push({ x: x0, y: y0 + TITRE_COL, w, h, couleur: '#ffb938' });
    });
  });
  if (pire) textes.push({ texte: 'Pire : ' + pire.note, x: largeur - 2 * GOUTTIERE - (w + GOUTTIERE) + GOUTTIERE, y: 36, police: '14px sans-serif', couleur: '#ffb938', max: w + GOUTTIERE });
  const png = await atelier.composer({ largeur, hauteur, textes, cases, traits });
  fs.writeFileSync(path.join(o.sortie, r.fichier.replace(/\.json$/, '') + '.png'), png);
  return { fichier: r.fichier, slug: r.slug, nom: r.nom, cote: r.cote, musclesSource: r.musclesSource, muscles: r.muscles, repartition: r.repartition,
    instants: r.instants.map((c) => ({ nom: c.nom, t: c.t })), pire: pire || null, ms: r.ms, octets: png.length };
}

async function main() {
  const a = process.argv.slice(2), opt = (n) => { const i = a.indexOf(n); return i >= 0 ? a[i + 1] : null; };
  const sortie = opt('--sortie') || '/home/claude/anim/planches';
  let liste;
  if (opt('--slugs')) liste = opt('--slugs').split(',').map((s) => Cap.fichierDe(s));
  else if (opt('--lot')) { const [f, n] = opt('--lot').split(':'); liste = JSON.parse(fs.readFileSync(f, 'utf8')).lots[+n].slugs.map((s) => Cap.fichierDe(s)); }
  else liste = tousLesFichiers();
  const o = { sortie, angles: opt('--angles') ? opt('--angles').split(',') : ['profil', 'face'],
    catalogue: opt('--catalogue') ? JSON.parse(fs.readFileSync(opt('--catalogue'), 'utf8')) : null, mesures: null };
  if (opt('--mesures')) { const M = JSON.parse(fs.readFileSync(opt('--mesures'), 'utf8')); o.mesures = new Map(M.animations.map((x) => [x.fichier, x])); }
  fs.mkdirSync(sortie, { recursive: true });
  const fIndex = path.join(sortie, 'index.json');
  const index = fs.existsSync(fIndex) ? JSON.parse(fs.readFileSync(fIndex, 'utf8')) : { planches: {} };
  if (a.includes('--reprendre')) liste = liste.filter((f) => !fs.existsSync(path.join(sortie, f.replace(/\.json$/, '') + '.png')));
  const paralleles = Math.max(1, parseInt(opt('--paralleles') || '2', 10)), budget = parseFloat(opt('--budget') || '0') * 60000, debut = Date.now();
  console.log('planches à faire : ' + liste.length + ' · ' + paralleles + ' en parallèle' + (budget ? ' · budget ' + budget / 60000 + ' min' : ''));
  const atelier = await Cap.ouvrir({ sansVerrou: a.includes('--sans-verrou') });
  let k = 0, faites = 0, echecs = 0, arret = false;
  const ecrireIndex = () => { index.genere = new Date().toISOString(); fs.writeFileSync(fIndex, JSON.stringify(index, null, 1)); };
  async function ouvrier() {
    while (!arret && k < liste.length) {
      if (budget && Date.now() - debut > budget) { arret = true; break; }
      const f = liste[k++];
      try { const e = await faire(atelier, f, o); index.planches[f] = e; faites++;
        if (faites % 10 === 0) { ecrireIndex(); console.log('  ' + faites + ' / ' + liste.length + ' · ' + ((Date.now() - debut) / 1000).toFixed(0) + ' s'); } }
      catch (err) { echecs++; index.planches[f] = { fichier: f, erreur: String(err && err.message || err).slice(0, 300) }; console.error('  ÉCHEC ' + f + ' : ' + (err && err.message)); }
    }
  }
  try { await Promise.all(Array.from({ length: paralleles }, ouvrier)); }
  finally { ecrireIndex(); await atelier.fermer(); }
  const reste = liste.length - faites - echecs;
  console.log('faites : ' + faites + ' · échecs : ' + echecs + ' · restent : ' + reste + ' · ' + ((Date.now() - debut) / 1000).toFixed(0) + ' s' +
    (faites ? ' · ' + ((Date.now() - debut) / 1000 / faites * paralleles).toFixed(1) + ' s par planche et par ouvrier' : ''));
  if (atelier.erreurs.length) console.error('erreurs de page (' + atelier.erreurs.length + ') :\n  ' + atelier.erreurs.slice(0, 20).join('\n  '));
  process.exit(echecs || atelier.erreurs.length ? 1 : 0);
}
if (require.main === module) main();
module.exports = { faire, pireDe };
