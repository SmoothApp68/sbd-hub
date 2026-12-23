// 23/12/2026 — LES PROGRAMMES DE RÉFÉRENCE : ce que `Generateur.generer` et `neVeuxPas` rendent aujourd'hui, pour chaque entrée des fichiers de cas
// `cas-60-6-generateur.json` (gabarit simple, `famille: false`) et `cas-193-2-programmes-force.json` (familles de Force et de Les deux).
// Les fichiers de cas gardent leurs entrées et leur catalogue (octets épinglés) ; leurs sorties `attendu` datent d'octobre et chaque décision depuis ajoutait
// un écart par-dessus (plafond des priorités, huit groupes, séries égales, jours de Force…). Une seule référence les remplace : `programmes-de-reference.json`.
// Une décision qui change un programme se voit dans le DIFF de ce fichier, qu'on relit avant de le commiter :
//   node tests/unit/helpers-programmes-de-reference.js --ecrire
const fs = require('fs');
const path = require('path');
const FICHIER = path.join(__dirname, 'fixtures/programmes-de-reference.json');
// « Pompes en Pic » a été fusionnée en base dans « Pompes Pike » (v2_158, 11/12/2026).
const lire = (f) => JSON.parse(fs.readFileSync(path.join(__dirname, 'fixtures', f), 'utf8').replace(/pompes_pic\b/g, 'pompes_pike'));
const CAS = lire('cas-60-6-generateur.json'), F = lire('cas-193-2-programmes-force.json');

['modele', 'semaine', 'palier', 'moteur', 'profil', 'generateur'].forEach((f) => require('../../v2/js/' + f + '.js'));
const G = globalThis.THGenerateur;
const clone = (o) => JSON.parse(JSON.stringify(o));

const catalogue = (ajouts) => {
  const c = {};
  [CAS.catalogue, ajouts || {}].forEach((t) => Object.keys(t).forEach((slug) => {
    const [equipement, primaires, secondaires, mouvement] = t[slug];
    c[slug] = Object.assign({ equipement, muscles_primaires: primaires.slice(), muscles_secondaires: secondaires.slice() }, mouvement === undefined ? {} : { mouvement });
  }));
  return c;
};
// Une priorité « jambes » du fichier de cas (écrite avant les huit groupes) se lit comme ses trois groupes d'aujourd'hui.
const JAMBES = ['quadriceps', 'fessiers_ischios', 'mollets'];
const entree8 = (e) => (e && Array.isArray(e.priorites)
  ? Object.assign({}, e, { priorites: [].concat.apply([], e.priorites.map((x) => (x === 'jambes' ? JAMBES : [x]))) }) : e);
// La zone à ménager n'existe plus (18/12/2026) : les cas dont l'entrée en porte une décrivent un programme qu'aucun profil ne demande.
const aUneZone = (c) => Array.isArray(c && c.entree && c.entree.menager) && c.entree.menager.length > 0;

const CHAMPS = ['exercise_slug', 'motif', 'role', 'series', 'reps', 'zone', 'reculs', 'lourd', 'lien', 'prioritaire', 'barre_fixe', 'au_max', 'paire', 'duo'];
const ligne = (x) => CHAMPS.reduce((o, k) => { if (x[k] !== undefined && x[k] !== null && x[k] !== false && x[k] !== 0) o[k] = x[k]; return o; }, {});
const vue = (cat, rt) => clone({ nom: rt.nom, pourquoi: G.pourquoi(cat, rt), exercices: rt.exercices.map(ligne) });

const casDuGabarit = CAS.generer.filter((c) => !aUneZone(c));
const casDesFamilles = F.cas.concat(F.reprises_de_60_6).filter((c) => !aUneZone(c));
const gestes = CAS.ne_veux_pas.filter((c) => casDuGabarit.some((x) => x.id === c.programme));
const entreeGabarit = (c) => Object.assign(entree8(clone(c.entree)), { famille: false });

const rejouerGabarit = (c) => { const cat = catalogue(); return G.generer(cat, entreeGabarit(c)).map((rt) => vue(cat, rt)); };
const rejouerFamille = (c) => { const cat = catalogue(F.catalogue_ajouts); return G.generer(cat, entree8(clone(c.entree))).map((rt) => vue(cat, rt)); };
// Un geste « Je n'en veux pas » (deux de suite quand la personne avait changé les séries de la place) : `{ avant, routines, touchee, ecartes }`.
const jouerGeste = (c) => {
  const cat = catalogue(), base = entreeGabarit(casDuGabarit.find((x) => x.id === c.programme)), avant = G.generer(cat, base);
  let rs = clone(avant), p = clone(base), touchee = c.routine;
  if (c.series_avant) rs[c.series_avant.routine].exercices[c.series_avant.exercice].series = c.series_avant.series;
  (c.series_avant ? c.gestes : [[c.routine, c.exercice]]).forEach(([r, k]) => {
    const s = G.neVeuxPas(cat, rs, p, r, k);
    rs = s.routines; p = Object.assign({}, p, { ecartes: s.ecartes }); touchee = r;
  });
  return { avant, routines: rs, touchee, ecartes: p.ecartes, vue: vue(cat, rs[touchee]) };
};
const rejouer = () => ({
  gabarit: casDuGabarit.reduce((o, c) => { o[c.id] = rejouerGabarit(c); return o; }, {}),
  familles: casDesFamilles.reduce((o, c) => { o[c.id] = rejouerFamille(c); return o; }, {}),
  gestes: gestes.reduce((o, c) => { const g = jouerGeste(c); o[c.id] = { routine: g.vue, ecartes: g.ecartes.slice().sort() }; return o; }, {})
});
const reference = () => JSON.parse(fs.readFileSync(FICHIER, 'utf8'));

module.exports = { CAS, F, catalogue, clone, entree8, aUneZone, JAMBES, casDuGabarit, casDesFamilles, gestes, entreeGabarit, rejouerGabarit, rejouerFamille, jouerGeste, reference };

// Une ligne par exercice : le diff d'une décision se relit.
if (require.main === module && process.argv.includes('--ecrire')) {
  const brut = JSON.stringify(rejouer(), null, 1).replace(/\{\n\s+("exercise_slug"[^}]*?)\n\s+\}/g, (m, x) => '{ ' + x.replace(/\n\s+/g, ' ') + ' }');
  fs.writeFileSync(FICHIER, brut + '\n');
}
